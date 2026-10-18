"use server";

import { db } from "@/src/prisma/db";

export interface PassportHistoryItem {
  id: string;
  title: string;
  subtitle: string;
  date: string | null;
  type: 'REGISTRATION' | 'PURCHASE' | 'TRANSFER' | 'REVOCATION';
  badge: string;
  orderFolio?: string;
}

export interface PassportResult {
  found: boolean;
  status: 'valid' | 'revoked' | 'not_found';
  message: string;
  scannedUid: string;
  tag?: {
    id: string;
    epc: string;
    protocol: string;
    status: string;
    assignedAt: string | null;
    deactivatedAt: string | null;
    reason?: string;
  };
  product?: {
    id: string;
    name: string;
    brand: string;
    category: string;
    description: string;
    sizeUs: string;
    colorName: string;
    serialNumber: string;
    images: Array<{
      url: string;
      isPrimary: boolean;
    }>;
  };
  traceability?: {
    condition: 'NEW_SEALED' | 'TRADE_IN';
    conditionLabel: string;
    transferCount: number;
    ownershipSummary: string;
    purchaseDate: string | null;
    initialRegistrationDate: string | null;
    currentOrderFolio: string | null;
    history: PassportHistoryItem[];
  };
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

function formatCdnImage(storagePath?: string | null): string {
  if (!storagePath) return '/images/sneaker-1.webp';
  if (storagePath.startsWith('http://') || storagePath.startsWith('https://') || storagePath.startsWith('/')) {
    return storagePath;
  }
  return `https://jdteyrwoauxyixnmyeet.supabase.co/storage/v1/object/public/product-images/${storagePath}`;
}

export async function getPassportData(rawUid: string): Promise<PassportResult> {
  try {
    const cleanUid = (rawUid || '').trim().toUpperCase().replace(/[^0-9A-F]/g, '');
    if (!cleanUid) {
      return {
        found: false,
        status: 'not_found',
        scannedUid: rawUid,
        message: 'El UID proporcionado está vacío o contiene caracteres inválidos.'
      };
    }

    let paddedUid = cleanUid;
    if (paddedUid.length < 24) {
      paddedUid = paddedUid.padEnd(24, '0');
    }

    // Search tag by padded UID
    let tag = await db.orm.public.RfidTags
      .where({ epc: paddedUid })
      .include('unit', u =>
        u.include('variant', v =>
          v.include('product', p =>
            p.include('productImages')
             .include('brand')
             .include('category')
          )
        )
      )
      .first();

    // Fallback search by cleanUid if different
    if (!tag && cleanUid !== paddedUid) {
      tag = await db.orm.public.RfidTags
        .where({ epc: cleanUid })
        .include('unit', u =>
          u.include('variant', v =>
            v.include('product', p =>
              p.include('productImages')
               .include('brand')
               .include('category')
            )
          )
        )
        .first();
    }

    if (!tag) {
      return {
        found: false,
        status: 'not_found',
        scannedUid: cleanUid,
        message: 'UID no registrado en la red oficial de Urbiko. Riesgo crítico de tarjeta no homologada o producto no auténtico.'
      };
    }

    // Check if tag is revoked or in blacklist
    const isRevoked = tag.status === 'deactivated' || tag.status === 'lost' || tag.status === 'damaged';

    // Audit logs for extra metadata
    let auditReason: string | undefined = undefined;
    try {
      const audit = await db.orm.public.AuditLogs.where({ entityId: tag.id }).first();
      if (audit && audit.newData && typeof audit.newData === 'object') {
        auditReason = (audit.newData as any).reason;
      }
    } catch {}

    const rawAssignedDate = tag.assignedAt || tag.createdAt;
    const assignedIso = toIsoString(rawAssignedDate);
    const deactivatedIso = toIsoString(tag.deactivatedAt);

    if (isRevoked) {
      return {
        found: true,
        status: 'revoked',
        scannedUid: tag.epc,
        message: '¡ALERTA ANTIFRAUDE! Este chip NFC está REVOCADO en la lista negra oficial de Urbiko por reporte de robo o pérdida física.',
        tag: {
          id: tag.id,
          epc: tag.epc,
          protocol: tag.protocol,
          status: tag.status,
          assignedAt: assignedIso,
          deactivatedAt: deactivatedIso,
          reason: auditReason || (tag.status === 'deactivated' ? 'Revocado por administración antifraude' : 'Reportado como extraviado/dado de baja')
        },
        product: tag.unit?.variant?.product ? {
          id: tag.unit.variant.product.id,
          name: tag.unit.variant.product.name,
          brand: tag.unit.variant.product.brand?.name || 'Urbiko Brand',
          category: tag.unit.variant.product.category?.name || 'Calzado Urbano',
          description: tag.unit.variant.product.description || '',
          sizeUs: tag.unit.variant.sizeUs ? String(tag.unit.variant.sizeUs) : 'N/A',
          colorName: tag.unit.variant.colorName || 'N/A',
          serialNumber: String(tag.unit.serialNumber || 'N/A'),
          images: (tag.unit.variant.product.productImages || []).map((img: any) => ({
            url: formatCdnImage(img.storagePath),
            isPrimary: Boolean(img.isPrimary)
          }))
        } : undefined
      };
    }

    // Active & Valid Tag: Query order items linked to this unit
    let orderLinks: any[] = [];
    if (tag.unitId) {
      orderLinks = await db.orm.public.OrderItemUnits
        .where({ unitId: tag.unitId })
        .include('orderItem', oi => oi.include('order'))
        .all();
    }

    // Sort order links chronologically
    orderLinks.sort((a, b) => {
      const da = toIsoString(a.orderItem?.order?.createdAt) || '';
      const db = toIsoString(b.orderItem?.order?.createdAt) || '';
      return da.localeCompare(db);
    });

    // Only completed, delivered orders count towards official ownership & traceability transfers
    const deliveredOrderLinks = orderLinks.filter(link => link.orderItem?.order?.status === 'delivered');

    const transferCount = deliveredOrderLinks.length;
    const isTradeIn = transferCount > 1;
    const latestOrder = deliveredOrderLinks.length > 0 ? deliveredOrderLinks[deliveredOrderLinks.length - 1].orderItem?.order : null;
    const purchaseDate = latestOrder ? toIsoString(latestOrder.createdAt) : null;
    const currentOrderFolio = latestOrder ? `ORD-${String(latestOrder.orderNumber)}` : null;

    // Build timeline history (privacy-safe: NO personal names or addresses)
    const history: PassportHistoryItem[] = [];

    // Step 1: Initial Cryptographic Registration
    history.push({
      id: 'reg-init',
      title: 'Emisión & Grabado Criptográfico',
      subtitle: 'Chip NFC de 13.56 MHz enlazado físicamente en Almacén Central Urbiko (ALM-01)',
      date: assignedIso,
      type: 'REGISTRATION',
      badge: 'Criptográficamente Sellado'
    });

    // Step 2..N: Completed Order Purchases / Transfers
    deliveredOrderLinks.forEach((link, idx) => {
      const ord = link.orderItem?.order;
      if (!ord) return;
      const orderDate = toIsoString(ord.createdAt);
      const folio = `ORD-${String(ord.orderNumber)}`;
      const isInitialSale = idx === 0;

      history.push({
        id: `ord-${ord.id || idx}`,
        title: isInitialSale ? 'Compra Original en Tienda' : `Transferencia Certificada (Reventa #${idx})`,
        subtitle: isInitialSale 
          ? `Adquirido y entregado oficialmente mediante pedido verificado ${folio}. Garantía de autenticidad transferida al primer comprador.`
          : `Recompra / Trade-In inspeccionado y transferido bajo protocolo Urbiko mediante pedido ${folio}.`,
        date: orderDate,
        type: isInitialSale ? 'PURCHASE' : 'TRANSFER',
        badge: isInitialSale ? '1ª Compra Oficial' : 'Trade-In Verificado',
        orderFolio: folio
      });
    });

    // Product Images
    const rawImages = tag.unit?.variant?.product?.productImages || [];
    const formattedImages = rawImages
      .sort((a: any, b: any) => (a.sortOrder || 0) - (b.sortOrder || 0))
      .map((img: any) => ({
        url: formatCdnImage(img.storagePath),
        isPrimary: Boolean(img.isPrimary)
      }));

    if (formattedImages.length === 0) {
      formattedImages.push({
        url: '/images/sneaker-1.webp',
        isPrimary: true
      });
    }

    return {
      found: true,
      status: 'valid',
      message: 'Certificado de Autenticidad Válido. Producto original verificado en la red Urbiko.',
      scannedUid: tag.epc,
      tag: {
        id: tag.id,
        epc: tag.epc,
        protocol: tag.protocol,
        status: tag.status,
        assignedAt: assignedIso,
        deactivatedAt: deactivatedIso
      },
      product: {
        id: tag.unit?.variant?.product?.id || '',
        name: tag.unit?.variant?.product?.name || 'Sneaker Urbiko',
        brand: tag.unit?.variant?.product?.brand?.name || 'Urbiko Vault',
        category: tag.unit?.variant?.product?.category?.name || 'Calzado Exclusivo',
        description: tag.unit?.variant?.product?.description || tag.unit?.variant?.product?.shortDescription || 'Sin descripción disponible.',
        sizeUs: tag.unit?.variant?.sizeUs ? String(tag.unit.variant.sizeUs) : '9.0',
        colorName: tag.unit?.variant?.colorName || 'Edición Especial',
        serialNumber: String(tag.unit?.serialNumber || 'URB-ORIGINAL-001'),
        images: formattedImages
      },
      traceability: {
        condition: isTradeIn ? 'TRADE_IN' : 'NEW_SEALED',
        conditionLabel: isTradeIn ? 'Trade-In Certificado (Reacondicionado Oficial)' : 'Nuevo / Sellado Original de Fábrica',
        transferCount: Math.max(1, transferCount),
        ownershipSummary: transferCount > 1 
          ? `${transferCount} Propietarios Certificados (Historial Trade-In Urbiko)` 
          : '1er Dueño - Compra Directa Original',
        purchaseDate: purchaseDate,
        initialRegistrationDate: assignedIso,
        currentOrderFolio: currentOrderFolio,
        history: history
      }
    };
  } catch (error: any) {
    console.error('Error fetching passport data:', error);
    return {
      found: false,
      status: 'not_found',
      scannedUid: rawUid,
      message: `Error al consultar el pasaporte digital: ${error.message || 'Error del servidor'}`
    };
  }
}
