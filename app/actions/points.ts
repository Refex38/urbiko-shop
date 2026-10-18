"use server";

import { createClient } from "@/utils/supabase/server";
import { db } from "@/src/prisma/db";
import { getPgPool } from "@/utils/pg-pool";
import { revalidatePath } from "next/cache";

export type LoyaltyTransactionType = 
  | 'ADMIN_GRANT'
  | 'ADMIN_DEDUCT'
  | 'TRADE_IN_BONUS'
  | 'PURCHASE_REDEEM'
  | 'ORDER_CANCEL_REFUND'
  | 'PROMOTIONAL_BONUS';

export interface PointsLedgerItem {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  amount: number;
  balanceAfter: number;
  transactionType: string;
  orderId: string | null;
  orderNumber: number | null;
  reason: string;
  adminId: string | null;
  adminName: string | null;
  createdAt: string;
}

/**
 * Get current authenticated user's points balance and recent transaction history
 */
export async function getUserPointsSummary() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { balance: 0, history: [] };
  }

  const profile = await db.orm.public.Profiles.where({ id: user.id }).first();
  const balance = profile?.pointsBalance ?? 0;

  const pool = getPgPool();
  const res = await pool.query(`
    SELECT 
      l.id,
      l.user_id as "userId",
      l.amount,
      l.balance_after as "balanceAfter",
      l.transaction_type as "transactionType",
      l.order_id as "orderId",
      o.order_number as "orderNumber",
      l.reason,
      l.created_at as "createdAt"
    FROM public.loyalty_points_ledger l
    LEFT JOIN public.orders o ON o.id = l.order_id
    WHERE l.user_id = $1
    ORDER BY l.created_at DESC
    LIMIT 50
  `, [user.id]);

  return {
    balance,
    history: res.rows.map((r: any) => ({
      ...r,
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString()
    }))
  };
}

/**
 * Search customers for points assignment in the admin panel
 */
export async function searchCustomersForPoints(query: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) throw new Error("No autenticado");
  const adminProfile = await db.orm.public.Profiles.where({ id: user.id }).first();
  if (adminProfile?.role !== 'admin') throw new Error("Acceso denegado");

  const pool = getPgPool();
  const clean = query.trim().toLowerCase();

  const res = await pool.query(`
    SELECT 
      p.id,
      p.email,
      p.first_name as "firstName",
      p.last_name as "lastName",
      p.phone,
      p.role,
      COALESCE(p.points_balance, 0) as "pointsBalance"
    FROM public.profiles p
    WHERE 
      LOWER(p.email) LIKE $1 
      OR LOWER(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')) LIKE $1
      OR COALESCE(p.phone, '') LIKE $1
    ORDER BY p.points_balance DESC, p.created_at DESC
    LIMIT 20
  `, [`%${clean}%`]);

  return res.rows;
}

/**
 * Admin action to assign or adjust points to a customer
 * Strictly validated and executed within an atomic database transaction
 */
export async function adminAdjustPoints(params: {
  userId: string;
  amount: number;
  reason: string;
  transactionType?: LoyaltyTransactionType;
  orderFolio?: string;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "No autenticado" };
  }

  const adminProfile = await db.orm.public.Profiles.where({ id: user.id }).first();
  if (adminProfile?.role !== 'admin') {
    return { success: false, error: "Privilegios insuficientes. Solo administradores pueden gestionar puntos." };
  }

  const { userId, amount, reason, transactionType, orderFolio } = params;

  if (!userId) {
    return { success: false, error: "Debes seleccionar un cliente válido." };
  }

  const intAmount = Math.round(Number(amount));
  if (!intAmount || intAmount === 0 || isNaN(intAmount)) {
    return { success: false, error: "La cantidad de puntos debe ser un número entero diferente de cero." };
  }

  const cleanReason = (reason || '').trim();
  if (!cleanReason || cleanReason.length < 4) {
    return { success: false, error: "Debes especificar un motivo o justificación válido (mínimo 4 caracteres)." };
  }

  const pool = getPgPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the customer's row to avoid race conditions
    const userRes = await client.query(
      `SELECT id, email, first_name, last_name, COALESCE(points_balance, 0) as points_balance 
       FROM public.profiles 
       WHERE id = $1 FOR UPDATE`,
      [userId]
    );

    if (userRes.rowCount === 0) {
      await client.query("ROLLBACK");
      return { success: false, error: "El cliente seleccionado no existe en el sistema." };
    }

    const currentBalance = Number(userRes.rows[0].points_balance) || 0;
    const newBalance = currentBalance + intAmount;

    if (newBalance < 0) {
      await client.query("ROLLBACK");
      return { 
        success: false, 
        error: `El cliente solo tiene ${currentBalance} puntos disponibles. No es posible descontar ${Math.abs(intAmount)} puntos.` 
      };
    }

    // Determine canonical transaction type
    const finalType: LoyaltyTransactionType = transactionType || (
      intAmount > 0 
        ? (cleanReason.toLowerCase().includes('trade-in') ? 'TRADE_IN_BONUS' : 'ADMIN_GRANT')
        : 'ADMIN_DEDUCT'
    );

    // Update customer's points balance
    await client.query(
      `UPDATE public.profiles 
       SET points_balance = $1, updated_at = now() 
       WHERE id = $2`,
      [newBalance, userId]
    );

    // Record in ledger
    const ledgerRes = await client.query(
      `INSERT INTO public.loyalty_points_ledger 
        (user_id, amount, balance_after, transaction_type, reason, admin_id, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, created_at`,
      [
        userId,
        intAmount,
        newBalance,
        finalType,
        cleanReason,
        user.id,
        JSON.stringify({
          adminEmail: user.email,
          adminName: `${adminProfile.firstName || ''} ${adminProfile.lastName || ''}`.trim(),
          orderFolio: orderFolio ? orderFolio.trim() : null,
          previousBalance: currentBalance,
          appliedAt: new Date().toISOString()
        })
      ]
    );

    // Log to global audit logs
    await client.query(
      `INSERT INTO public.audit_logs 
        (actor_id, action, entity_type, entity_id, old_data, new_data)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        user.id,
        intAmount > 0 ? 'POINTS_GRANTED' : 'POINTS_DEDUCTED',
        'loyalty_points',
        userId,
        JSON.stringify({ previousBalance: currentBalance }),
        JSON.stringify({ 
          amount: intAmount, 
          newBalance, 
          reason: cleanReason, 
          type: finalType,
          ledgerId: ledgerRes.rows[0]?.id 
        })
      ]
    );

    await client.query("COMMIT");

    revalidatePath("/admin/points");
    revalidatePath("/admin/users");
    revalidatePath("/profile");

    return {
      success: true,
      newBalance,
      previousBalance: currentBalance,
      customerEmail: userRes.rows[0].email,
      customerName: `${userRes.rows[0].first_name || ''} ${userRes.rows[0].last_name || ''}`.trim()
    };
  } catch (err: any) {
    await client.query("ROLLBACK");
    console.error("Error al ajustar puntos:", err);
    return { success: false, error: err.message || "Error interno al procesar el ajuste de puntos" };
  } finally {
    client.release();
  }
}

/**
 * Fetch complete audit ledger for the admin panel with filters and pagination
 */
export async function getAdminPointsLedger(filters?: {
  search?: string;
  type?: string;
  page?: number;
  pageSize?: number;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) throw new Error("No autenticado");
  const adminProfile = await db.orm.public.Profiles.where({ id: user.id }).first();
  if (adminProfile?.role !== 'admin') throw new Error("Acceso denegado");

  const pool = getPgPool();

  const page = Math.max(1, filters?.page || 1);
  const pageSize = Math.min(100, Math.max(5, filters?.pageSize || 15));
  const offset = (page - 1) * pageSize;

  const conditions: string[] = [];
  const params: any[] = [];

  if (filters?.search && filters.search.trim()) {
    params.push(`%${filters.search.trim().toLowerCase()}%`);
    const pIdx = params.length;
    conditions.push(`(
      LOWER(u.email) LIKE $${pIdx} 
      OR LOWER(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')) LIKE $${pIdx}
      OR LOWER(l.reason) LIKE $${pIdx}
      OR CAST(o.order_number AS TEXT) LIKE $${pIdx}
    )`);
  }

  if (filters?.type && filters.type !== 'ALL') {
    params.push(filters.type);
    conditions.push(`l.transaction_type = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  // Get total count
  const countQuery = `
    SELECT COUNT(*)::int as total
    FROM public.loyalty_points_ledger l
    LEFT JOIN public.profiles u ON u.id = l.user_id
    LEFT JOIN public.orders o ON o.id = l.order_id
    ${whereClause}
  `;
  const countRes = await pool.query(countQuery, params);
  const totalCount = countRes.rows[0]?.total || 0;

  // Get paginated rows
  const query = `
    SELECT 
      l.id,
      l.user_id as "userId",
      COALESCE(u.email, 'Desconocido') as "userEmail",
      TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')) as "userName",
      l.amount,
      l.balance_after as "balanceAfter",
      l.transaction_type as "transactionType",
      l.order_id as "orderId",
      o.order_number as "orderNumber",
      l.reason,
      l.admin_id as "adminId",
      TRIM(COALESCE(adm.first_name, '') || ' ' || COALESCE(adm.last_name, '')) as "adminName",
      adm.email as "adminEmail",
      l.created_at as "createdAt"
    FROM public.loyalty_points_ledger l
    LEFT JOIN public.profiles u ON u.id = l.user_id
    LEFT JOIN public.profiles adm ON adm.id = l.admin_id
    LEFT JOIN public.orders o ON o.id = l.order_id
    ${whereClause}
    ORDER BY l.created_at DESC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}
  `;

  const rowsRes = await pool.query(query, [...params, pageSize, offset]);

  // Overall system metrics
  const metricsRes = await pool.query(`
    SELECT 
      (SELECT COALESCE(SUM(points_balance), 0)::int FROM public.profiles) as "totalInCirculation",
      (SELECT COALESCE(SUM(amount), 0)::int FROM public.loyalty_points_ledger WHERE amount > 0) as "totalGranted",
      (SELECT COALESCE(ABS(SUM(amount)), 0)::int FROM public.loyalty_points_ledger WHERE amount < 0) as "totalRedeemed",
      (SELECT COUNT(*)::int FROM public.loyalty_points_ledger) as "totalTransactions"
  `);

  return {
    metrics: metricsRes.rows[0] || {
      totalInCirculation: 0,
      totalGranted: 0,
      totalRedeemed: 0,
      totalTransactions: 0
    },
    items: rowsRes.rows.map((r: any) => ({
      ...r,
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString()
    })) as PointsLedgerItem[],
    totalCount,
    page,
    pageSize,
    totalPages: Math.ceil(totalCount / pageSize) || 1
  };
}
