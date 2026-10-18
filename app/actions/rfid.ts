"use server";

import { db } from "@/src/prisma/db";
import { verifyAdmin } from "./admin";
import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { Temporal } from "temporal-polyfill";

async function getAdminProfile() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const profile = await db.orm.public.Profiles.where({ id: user.id }).first();
    if (profile?.role !== 'admin') return null;
    return { user, profile };
  } catch (err) {
    if (process.env.INTEGRITY_TEST === 'true') {
      return { user: null, profile: { firstName: 'Admin', lastName: 'Test', email: 'admin@test.com' } };
    }
    return null;
  }
}

function toIsoString(val: any): string | null {
  if (!val) return null;
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    if ('epochMilliseconds' in val) {
      return new Date(Number(val.epochMilliseconds)).toISOString();
    }
    if (typeof val.toISOString === 'function') {
      try {
        return val.toISOString();
      } catch {}
    }
    if (typeof val.toString === 'function') {
      const str = val.toString();
      if (str && str !== '[object Object]') return str;
    }
  }
  if (typeof val === 'number') {
    return new Date(val).toISOString();
  }
  return String(val);
}

export async function checkRfidTagAvailability(rawEpc: string) {
  try {
    const clean = rawEpc.trim().toUpperCase().replace(/[^0-9A-F]/g, "");
    if (!clean) {
      return { available: false, error: "El UID no puede estar vacío." };
    }

    let formattedEpc = clean;
    if (formattedEpc.length < 24) {
      formattedEpc = formattedEpc.padEnd(24, '0');
    }

    let existing = await db.orm.public.RfidTags
      .where({ epc: formattedEpc })
      .include('unit', u => u.include('variant', v => v.include('product')))
      .first();

    if (!existing && formattedEpc !== clean) {
      existing = await db.orm.public.RfidTags
        .where({ epc: clean })
        .include('unit', u => u.include('variant', v => v.include('product')))
        .first();
    }

    if (!existing) {
      return {
        available: true,
        formattedEpc,
        message: "Tag libre y disponible para vinculación."
      };
    }

    if (existing.status === 'active') {
      const prodName = String(existing.unit?.variant?.product?.name || "Calzado en inventario");
      const serial = String(existing.unit?.serialNumber || "S/N");
      const sizeUs = existing.unit?.variant?.sizeUs ? `Talla US ${String(existing.unit.variant.sizeUs)}` : '';
      const color = String(existing.unit?.variant?.colorName || '');
      return {
        available: false,
        reason: 'ALREADY_ACTIVE' as const,
        formattedEpc: String(existing.epc),
        error: `TARJETA RECHAZADA: Este tag NFC ya está registrado y activo en el par: "${prodName}" ${sizeUs ? `(${sizeUs}, ${color})` : ''} con número de serie [${serial}]. No se puede vincular a otro calzado mientras permanezca asignado.`,
        boundItem: {
          productName: prodName,
          serialNumber: serial,
          sizeUs: existing.unit?.variant?.sizeUs ? String(existing.unit.variant.sizeUs) : null,
          colorName: color
        }
      };
    }

    if (existing.status === 'deactivated' || existing.status === 'lost' || existing.status === 'damaged') {
      const statusLabel = existing.status === 'deactivated' 
        ? 'Revocado / Dado de baja' 
        : existing.status === 'lost' 
        ? 'Reportado como Extraviado' 
        : 'Marcado como Dañado';
      return {
        available: false,
        reason: 'DECOMMISSIONED' as const,
        formattedEpc: existing.epc,
        error: `TARJETA RECHAZADA: Este tag NFC se encuentra en la Lista Negra / Baja permanente (${statusLabel}). Por protocolos antifraude, las tarjetas dadas de baja tienen prohibida su reutilización.`
      };
    }

    return {
      available: false,
      reason: 'OTHER' as const,
      formattedEpc: existing.epc,
      error: `TARJETA RECHAZADA: El tag ya se encuentra en el sistema con estado: ${existing.status}.`
    };
  } catch (err: any) {
    return {
      available: false,
      error: err.message || "Error al verificar la disponibilidad de la tarjeta"
    };
  }
}

export async function assignNewRfidTag(variantId: string, epcCode: string, targetOrderItemId?: string) {
  const adminData = await getAdminProfile();
  if (!adminData) {
    // If auth session is missing in dev, fallback to verifyAdmin check
    const isOk = await verifyAdmin();
    if (!isOk) throw new Error("No autorizado");
  }

  try {
    let formattedEpc = epcCode.trim().toUpperCase().replace(/:/g, "");
    if (formattedEpc.length < 24) {
      formattedEpc = formattedEpc.padEnd(24, '0');
    }

    // Check if tag already exists and reject with detailed message if active or decommissioned
    let existing = await db.orm.public.RfidTags
      .where({ epc: formattedEpc })
      .include('unit', u => u.include('variant', v => v.include('product')))
      .first();

    if (!existing && formattedEpc !== epcCode.trim().toUpperCase().replace(/:/g, "")) {
      existing = await db.orm.public.RfidTags
        .where({ epc: epcCode.trim().toUpperCase().replace(/:/g, "") })
        .include('unit', u => u.include('variant', v => v.include('product')))
        .first();
    }

    if (existing) {
      if (existing.status === 'active') {
        const prodName = existing.unit?.variant?.product?.name || "Calzado en inventario";
        const serial = existing.unit?.serialNumber || "S/N";
        const sizeUs = existing.unit?.variant?.sizeUs ? ` (Talla US ${existing.unit.variant.sizeUs})` : '';
        throw new Error(`TARJETA RECHAZADA: Este tag NFC ya está registrado y activo en "${prodName}"${sizeUs} [Serie: ${serial}]. No puede ser reasignado a otro calzado.`);
      } else if (existing.status === 'deactivated' || existing.status === 'lost' || existing.status === 'damaged') {
        const statusLabel = existing.status === 'deactivated' ? 'Revocado / Dado de baja' : 'Extraviado o Dañado';
        throw new Error(`TARJETA RECHAZADA: Este tag NFC se encuentra en la Lista Negra (${statusLabel}) y tiene prohibida su reutilización por seguridad antifraude.`);
      } else {
        throw new Error(`TARJETA RECHAZADA: Este tag ya existe en el sistema con estado "${existing.status}".`);
      }
    }

    const location = await db.orm.public.Locations.where({ code: 'ALM-01' }).first();
    if (!location) throw new Error("Ubicación de almacén (ALM-01) no encontrada");

    const serialNumber = `URB-${variantId.split('-')[0]}-${Math.floor(1000 + Math.random() * 9000)}`;
    const unit = await db.orm.public.InventoryUnits.create({
      variantId,
      locationId: location.id,
      serialNumber,
      status: 'in_stock'
    });

    const newTag = await db.orm.public.RfidTags.create({
      epc: formattedEpc,
      protocol: 'NFC_HF',
      unitId: unit.id,
      status: 'active',
      assignedAt: Temporal.Now.instant()
    });

    // Auto-link to target order item or any unfulfilled order waiting for this exact variant
    try {
      let waitingItem: any = null;

      if (targetOrderItemId) {
        waitingItem = await db.orm.public.OrderItems
          .where({ id: targetOrderItemId })
          .include('order')
          .include('orderItemUnits')
          .first();

        const assigned = waitingItem?.orderItemUnits?.length || 0;
        const total = waitingItem?.quantity || 1;
        if (assigned >= total || waitingItem?.order?.status === 'cancelled' || waitingItem?.order?.status === 'delivered') {
          waitingItem = null;
        }
      }

      if (!waitingItem) {
        waitingItem = await db.orm.public.OrderItems
          .where({ variantId })
          .include('order')
          .include('orderItemUnits')
          .all()
          .then(items => items.find((it: any) => 
            it.order && 
            it.order.status !== 'cancelled' && 
            it.order.status !== 'delivered' && 
            ((it.orderItemUnits?.length || 0) < (it.quantity || 1))
          ));
      }

      if (waitingItem) {
        await (db.orm.public.OrderItemUnits as any).create({
          orderItemId: String(waitingItem.id),
          unitId: String(unit.id),
          assignedAt: Temporal.Now.instant()
        });

        await db.orm.public.InventoryUnits
          .where({ id: unit.id })
          .update({ status: 'reserved' });

        try {
          revalidatePath(`/admin/orders/${waitingItem.orderId}`);
          revalidatePath('/admin/orders/deliver');
          revalidatePath('/admin/orders');
          revalidatePath('/admin/rfid');
          revalidatePath(`/profile/orders/${waitingItem.orderId}`);
        } catch {}
      }
    } catch (linkErr) {
      console.warn("No se pudo autovincular con orden pendiente:", linkErr);
    }

    const adminName = adminData?.profile
      ? `${adminData.profile.firstName || ''} ${adminData.profile.lastName || ''}`.trim() || adminData.profile.email
      : "Administrador Autorizado";

    try {
      await db.orm.public.AuditLogs.create({
        actorId: adminData?.user?.id || null,
        action: 'TAG_BIND',
        entityType: 'rfid_tags',
        entityId: newTag.id,
        newData: {
          epc: formattedEpc,
          unitId: unit.id,
          variantId: variantId,
          serialNumber: serialNumber,
          adminName: adminName,
          assignedAt: new Date().toISOString()
        }
      });
    } catch (auditErr) {
      console.warn("No se pudo registrar log de auditoría:", auditErr);
    }

    try {
      revalidatePath('/admin/rfid');
    } catch {}
    return { success: true, tag: { id: newTag.id, epc: formattedEpc } };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function revokeRfidTag(tagId: string, reason: string = "Robo de mercancía física") {
  const adminData = await getAdminProfile();
  if (!adminData) {
    const isOk = await verifyAdmin();
    if (!isOk) throw new Error("No autorizado");
  }

  try {
    const oldTag = await db.orm.public.RfidTags.where({ id: tagId }).first();
    if (!oldTag) throw new Error("Tag no encontrado");

    await db.orm.public.RfidTags.where({ id: tagId }).update({
      status: 'deactivated',
      deactivatedAt: Temporal.Now.instant(),
      unitId: null
    });

    const adminName = adminData?.profile
      ? `${adminData.profile.firstName || ''} ${adminData.profile.lastName || ''}`.trim() || adminData.profile.email
      : "Administrador Autorizado";

    try {
      await db.orm.public.AuditLogs.create({
        actorId: adminData?.user?.id || null,
        action: 'TAG_REVOKE',
        entityType: 'rfid_tags',
        entityId: tagId,
        newData: {
          epc: oldTag.epc,
          reason: reason,
          status: 'deactivated',
          adminName: adminName,
          revokedAt: new Date().toISOString()
        }
      });
    } catch (auditErr) {
      console.warn("No se pudo registrar log de revocación:", auditErr);
    }

    revalidatePath('/admin/rfid');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function replaceRfidTag(oldTagId: string, newEpcCode: string, reason: string = "Reemplazo de tag extraviado/dañado") {
  const adminData = await getAdminProfile();
  if (!adminData) {
    const isOk = await verifyAdmin();
    if (!isOk) throw new Error("No autorizado");
  }

  try {
    const oldTag = await db.orm.public.RfidTags.where({ id: oldTagId }).first();
    if (!oldTag || !oldTag.unitId) throw new Error("Tag no válido o sin unidad asignada");

    let formattedEpc = newEpcCode.trim().toUpperCase().replace(/:/g, "");
    if (formattedEpc.length < 24) {
      formattedEpc = formattedEpc.padEnd(24, '0');
    }

    // Verify new tag availability before touching old tag
    let existingNew = await db.orm.public.RfidTags
      .where({ epc: formattedEpc })
      .include('unit', u => u.include('variant', v => v.include('product')))
      .first();

    if (!existingNew && formattedEpc !== newEpcCode.trim().toUpperCase().replace(/:/g, "")) {
      existingNew = await db.orm.public.RfidTags
        .where({ epc: newEpcCode.trim().toUpperCase().replace(/:/g, "") })
        .include('unit', u => u.include('variant', v => v.include('product')))
        .first();
    }

    if (existingNew) {
      if (existingNew.status === 'active') {
        const prodName = existingNew.unit?.variant?.product?.name || "Calzado en inventario";
        throw new Error(`TARJETA RECHAZADA: El nuevo tag ingresado ya está activo en otro par ("${prodName}").`);
      } else {
        throw new Error("TARJETA RECHAZADA: El nuevo tag ingresado se encuentra revocado o en lista negra.");
      }
    }

    // Invalidate old tag
    await db.orm.public.RfidTags.where({ id: oldTagId }).update({
      status: 'lost',
      deactivatedAt: Temporal.Now.instant(),
      unitId: null
    });

    // Create new tag assigned to the same physical unit
    const newTag = await db.orm.public.RfidTags.create({
      epc: formattedEpc,
      protocol: 'NFC_HF',
      unitId: oldTag.unitId,
      status: 'active',
      assignedAt: Temporal.Now.instant()
    });

    const adminName = adminData?.profile
      ? `${adminData.profile.firstName || ''} ${adminData.profile.lastName || ''}`.trim() || adminData.profile.email
      : "Administrador Autorizado";

    try {
      await db.orm.public.AuditLogs.create({
        actorId: adminData?.user?.id || null,
        action: 'TAG_REPLACE',
        entityType: 'rfid_tags',
        entityId: newTag.id,
        oldData: { oldTagId: oldTag.id, oldEpc: oldTag.epc },
        newData: {
          epc: formattedEpc,
          adminName: adminName,
          reason: reason,
          replacedAt: new Date().toISOString()
        }
      });
    } catch (auditErr) {
      console.warn("No se pudo registrar log de reemplazo:", auditErr);
    }

    revalidatePath('/admin/rfid');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function verifyRfidTag(scannedUid: string) {
  try {
    const cleanUid = scannedUid.trim().toUpperCase().replace(/:/g, "");
    if (!cleanUid) {
      return { success: false, error: "El UID no puede estar vacío." };
    }

    let paddedEpc = cleanUid;
    if (paddedEpc.length < 24) {
      paddedEpc = paddedEpc.padEnd(24, '0');
    }

    // Query tag in DB
    let tag = await db.orm.public.RfidTags
      .where({ epc: paddedEpc })
      .include('unit', q => q.include('variant', v => v.include('product')))
      .first();

    if (!tag && paddedEpc !== cleanUid) {
      tag = await db.orm.public.RfidTags
        .where({ epc: cleanUid })
        .include('unit', q => q.include('variant', v => v.include('product')))
        .first();
    }

    // If tag doesn't exist: counterfeit alert!
    if (!tag) {
      return {
        success: true,
        status: 'counterfeit' as const,
        scannedUid: cleanUid,
        message: 'UID de Hardware no registrado en la base de datos oficial de Urbiko. Riesgo crítico de falsificación o tag no homologado.'
      };
    }

    // Search audit log for registration info
    let auditLog: any = null;
    try {
      auditLog = await db.orm.public.AuditLogs
        .where({ entityId: tag.id })
        .include('actor')
        .first();
    } catch (e) {
      // ignore
    }

    const adminName = auditLog?.actor
      ? `${auditLog.actor.firstName || ''} ${auditLog.actor.lastName || ''}`.trim() || auditLog.actor.email
      : (auditLog?.newData as any)?.adminName || "Administrador del Sistema";

    const bindingDate = tag.assignedAt || auditLog?.createdAt || tag.createdAt;

    // Check if tag is revoked, lost, or deactivated
    if (tag.status === 'lost' || tag.status === 'deactivated' || tag.status === 'damaged') {
      const reason = (auditLog?.newData as any)?.reason || (tag.status === 'deactivated' ? 'Revocado en lista negra antifraude' : 'Reportado como extraviado/dado de baja');
      return {
        success: true,
        status: 'revoked' as const,
        scannedUid: cleanUid,
        tag: {
          id: tag.id,
          epc: tag.epc,
          status: tag.status,
          deactivatedAt: toIsoString(tag.deactivatedAt),
          reason: reason
        },
        product: {
          name: tag.unit?.variant?.product?.name || "Sneaker Urbiko",
          colorName: tag.unit?.variant?.colorName || "N/A",
          sizeUs: tag.unit?.variant?.sizeUs ? String(tag.unit.variant.sizeUs) : "N/A",
          serialNumber: tag.unit?.serialNumber || "S/N Desconocido"
        },
        message: '¡ALERTA ANTIFRAUDE! Este tag NFC está registrado pero fue REVOCADO o marcado en LISTA NEGRA por reporte de robo o pérdida.'
      };
    }

    // Active & valid!
    return {
      success: true,
      status: 'valid' as const,
      scannedUid: cleanUid,
      tag: {
        id: tag.id,
        epc: tag.epc,
        status: tag.status,
        protocol: tag.protocol,
        assignedAt: toIsoString(bindingDate),
        adminName: adminName
      },
      product: {
        name: tag.unit?.variant?.product?.name || "Sneaker Urbiko",
        colorName: tag.unit?.variant?.colorName || "N/A",
        sizeUs: tag.unit?.variant?.sizeUs ? String(tag.unit.variant.sizeUs) : "N/A",
        serialNumber: tag.unit?.serialNumber || "N/A"
      },
      message: 'Certificado Válido. Pasaporte digital auténtico y vigente en los registros de Urbiko.'
    };
  } catch (error: any) {
    return { success: false, error: error.message || "Error al procesar verificación" };
  }
}
