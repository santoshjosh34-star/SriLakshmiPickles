import type {
  CartItem,
  Language,
  LocalizedText,
  OrderItemSnapshot,
  OrderRecord,
  ProductRecord,
  ProductSize,
} from '../types';

export function getLocalizedText(
  text: LocalizedText | undefined | null,
  lang: Language,
  fallback = ''
): string {
  if (!text) return fallback;
  return text[lang]?.trim() || text.en?.trim() || text.te?.trim() || text.hi?.trim() || fallback;
}

export function sanitizeId(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `item-${Date.now()}`;
}

export function createDocumentId(prefix: string): string {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'doc';
  const rand = Math.random().toString(36).slice(2, 10);
  return `${safePrefix}-${Date.now()}-${rand}`;
}

export function generateOrderNumber(date = new Date()): string {
  const y = String(date.getFullYear()).slice(-2);
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase().replace(/[^A-Z0-9]/g, 'X');
  return `SLP-${y}${m}${d}-${suffix}`;
}

export function isSafeUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/images/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function formatCurrencyINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: safe % 1 === 0 ? 0 : 2,
  }).format(safe);
}

export function formatIndianPhoneLink(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  const local = digits.startsWith('91') && digits.length === 12 ? digits.slice(2) : digits;
  return `tel:+91${local}`;
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  const full = digits.startsWith('91') && digits.length === 12 ? digits : `91${digits}`;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

export function validateIndianPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.startsWith('91') && digits.length === 12 ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(normalized);
}

export function validatePinCode(pin: string): boolean {
  return /^\d{6}$/.test(pin.trim());
}

export interface CartTotals {
  subtotal: number;
  deliveryCharge: number;
  total: number;
  itemCount: number;
  qualifiesForFreeDelivery: boolean;
}

export function calculateCartTotals(
  items: CartItem[],
  fulfillment: 'delivery' | 'pickup',
  configuredDeliveryCharge: number,
  freeDeliveryThreshold: number
): CartTotals {
  const safeDelivery = Math.max(0, Number.isFinite(configuredDeliveryCharge) ? configuredDeliveryCharge : 0);
  const safeThreshold = Math.max(0, Number.isFinite(freeDeliveryThreshold) ? freeDeliveryThreshold : 0);

  let subtotal = 0;
  let itemCount = 0;
  for (const item of items) {
    const qty = Math.max(0, Math.floor(Number.isFinite(item.quantity) ? item.quantity : 0));
    const price = Math.max(0, Number.isFinite(item.unitPrice) ? item.unitPrice : 0);
    subtotal += qty * price;
    itemCount += qty;
  }

  subtotal = Math.round(subtotal * 100) / 100;
  const qualifiesForFreeDelivery =
    fulfillment === 'pickup' || subtotal === 0 || (safeThreshold > 0 && subtotal >= safeThreshold);
  const deliveryCharge = qualifiesForFreeDelivery ? 0 : safeDelivery;
  const total = Math.round((subtotal + deliveryCharge) * 100) / 100;

  return { subtotal, deliveryCharge, total, itemCount, qualifiesForFreeDelivery };
}

export function buildOrderItemSnapshots(items: CartItem[], lang: Language): OrderItemSnapshot[] {
  return items.map((item) => {
    const quantity = Math.max(1, Math.floor(item.quantity));
    const unitPrice = Math.max(0, item.unitPrice);
    return {
      productId: item.productId,
      productName: getLocalizedText(item.productName, lang, item.productId),
      sizeId: item.sizeId,
      sizeLabel: item.sizeLabel,
      unitPrice,
      quantity,
      lineTotal: Math.round(quantity * unitPrice * 100) / 100,
    };
  });
}

export function checkStockAvailability(
  product: ProductRecord,
  sizeId: string,
  requestedQty: number
): { ok: boolean; available: number; reason?: string } {
  if (!product.isEnabled || !product.isAvailable) {
    return { ok: false, available: 0, reason: 'unavailable' };
  }
  const size = product.sizes.find((s) => s.id === sizeId);
  if (!size) {
    return { ok: false, available: 0, reason: 'size_not_found' };
  }
  if (size.stock <= 0) {
    return { ok: false, available: 0, reason: 'out_of_stock' };
  }
  if (requestedQty > size.stock) {
    return { ok: false, available: size.stock, reason: 'insufficient_stock' };
  }
  return { ok: true, available: size.stock };
}

export function deductProductSizesStock(
  sizes: ProductSize[],
  items: { sizeId: string; quantity: number }[]
): { ok: boolean; updatedSizes: ProductSize[]; error?: string } {
  const updated = sizes.map((s) => ({ ...s }));
  for (const item of items) {
    const target = updated.find((s) => s.id === item.sizeId);
    if (!target) {
      return { ok: false, updatedSizes: sizes, error: `Size ${item.sizeId} not found.` };
    }
    if (item.quantity <= 0) continue;
    if (target.stock < item.quantity) {
      return {
        ok: false,
        updatedSizes: sizes,
        error: `Insufficient stock for ${target.label} (available: ${target.stock}, requested: ${item.quantity}).`,
      };
    }
    target.stock -= item.quantity;
  }
  return { ok: true, updatedSizes: updated };
}

export function getStartingPrice(product: ProductRecord): number {
  if (!product.sizes.length) return 0;
  return Math.min(...product.sizes.map((s) => s.price));
}

export function getTotalStock(product: ProductRecord): number {
  return product.sizes.reduce((sum, s) => sum + Math.max(0, s.stock), 0);
}

export function getAverageRating(product: ProductRecord): number {
  if (!product.ratingCount || product.ratingCount <= 0) return 0;
  return Math.round((product.ratingSum / product.ratingCount) * 10) / 10;
}

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateOrdersCsv(orders: OrderRecord[]): string {
  const headers = [
    'Order Number',
    'Customer Name',
    'Phone',
    'Fulfillment',
    'City',
    'PIN Code',
    'Payment Method',
    'Status',
    'Subtotal (INR)',
    'Delivery (INR)',
    'Total (INR)',
    'Items',
  ];
  const rows = orders.map((order) => [
    order.orderNumber,
    order.customerName,
    order.phone,
    order.fulfillment,
    order.city,
    order.pinCode,
    order.paymentMethod.toUpperCase(),
    order.status,
    order.subtotal,
    order.deliveryCharge,
    order.total,
    order.items.map((i) => `${i.productName} (${i.sizeLabel}) x${i.quantity}`).join('; '),
  ]);
  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export interface AnalyticsSummary {
  totalOrders: number;
  newOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  totalSales: number;
  todayOrders: number;
  weekOrders: number;
  monthOrders: number;
  productSales: { name: string; quantity: number; revenue: number }[];
}

function toMillis(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (val instanceof Date) return val.getTime();
  if (typeof val === 'object' && val !== null) {
    if ('toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
      return (val as { toMillis: () => number }).toMillis();
    }
    if ('seconds' in val && typeof (val as { seconds: number }).seconds === 'number') {
      return (val as { seconds: number }).seconds * 1000;
    }
  }
  return 0;
}

export function computeOrderAnalytics(orders: OrderRecord[], nowMs = Date.now()): AnalyticsSummary {
  const dayMs = 24 * 60 * 60 * 1000;
  const startOfToday = new Date(nowMs);
  startOfToday.setHours(0, 0, 0, 0);
  const todayCutoff = startOfToday.getTime();
  const weekCutoff = nowMs - 7 * dayMs;
  const monthCutoff = nowMs - 30 * dayMs;

  let newOrders = 0;
  let pendingOrders = 0;
  let confirmedOrders = 0;
  let completedOrders = 0;
  let cancelledOrders = 0;
  let totalSales = 0;
  let todayOrders = 0;
  let weekOrders = 0;
  let monthOrders = 0;

  const productMap = new Map<string, { name: string; quantity: number; revenue: number }>();

  for (const order of orders) {
    const isCancelled = order.status === 'cancelled' || order.status === 'rejected';
    if (order.status === 'new') newOrders++;
    if (order.status === 'pending' || order.status === 'new') pendingOrders++;
    if (['confirmed', 'packed', 'dispatched', 'delivered'].includes(order.status)) confirmedOrders++;
    if (order.status === 'completed') completedOrders++;
    if (isCancelled) cancelledOrders++;

    if (!isCancelled) {
      totalSales += order.total;
      for (const item of order.items) {
        const current = productMap.get(item.productName) || {
          name: item.productName,
          quantity: 0,
          revenue: 0,
        };
        current.quantity += item.quantity;
        current.revenue += item.lineTotal;
        productMap.set(item.productName, current);
      }
    }

    const createdMs = toMillis(order.createdAt);
    if (createdMs >= todayCutoff) todayOrders++;
    if (createdMs >= weekCutoff) weekOrders++;
    if (createdMs >= monthCutoff) monthOrders++;
  }

  const productSales = Array.from(productMap.values()).sort((a, b) => b.revenue - a.revenue);

  return {
    totalOrders: orders.length,
    newOrders,
    pendingOrders,
    confirmedOrders,
    completedOrders,
    cancelledOrders,
    totalSales: Math.round(totalSales * 100) / 100,
    todayOrders,
    weekOrders,
    monthOrders,
    productSales,
  };
}
