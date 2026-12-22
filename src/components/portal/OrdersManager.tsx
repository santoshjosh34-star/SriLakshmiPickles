import { useMemo, useState } from 'react';
import { Download, MessageCircle, Phone, Search } from 'lucide-react';
import {
  buildWhatsAppLink,
  formatCurrencyINR,
  formatIndianPhoneLink,
  generateOrdersCsv,
} from '../../utils/commerce';
import { updateOrderStatusWithStock } from '../../services/firestoreService';
import type { OrderRecord, OrderStatus, StaffRole } from '../../types';

interface OrdersManagerProps {
  role: StaffRole;
  orders: OrderRecord[];
  firebaseAuthorized: boolean;
  t: (key: string) => string;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const STATUS_OPTIONS: OrderStatus[] = [
  'new',
  'pending',
  'confirmed',
  'packed',
  'dispatched',
  'delivered',
  'completed',
  'cancelled',
  'rejected',
];

export function OrdersManager({
  role,
  orders,
  firebaseAuthorized,
  t,
  onNotify,
}: OrdersManagerProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [reasonDraft, setReasonDraft] = useState<Record<string, string>>({});
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  const handleStatusChange = async (order: OrderRecord, nextStatus: OrderStatus) => {
    if (!firebaseAuthorized) {
      onNotify('error', 'Connect your authorized Firebase account to update orders.');
      return;
    }
    const reason = reasonDraft[order.id] || '';
    if ((nextStatus === 'cancelled' || nextStatus === 'rejected') && reason.trim().length < 2) {
      onNotify('error', 'Please enter a short reason before cancelling or rejecting an order.');
      return;
    }
    setBusyOrderId(order.id);
    try {
      await updateOrderStatusWithStock(order.id, nextStatus, reason, role);
      onNotify(
        'success',
        nextStatus === 'confirmed' && !order.stockDeducted
          ? `Order ${order.orderNumber} confirmed and stock deducted safely.`
          : `Order ${order.orderNumber} updated to ${nextStatus}.`
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Order update failed.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const downloadCsv = () => {
    const csv = generateOrdersCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sri-lakshmi-pickles-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const statusTone = (status: OrderStatus) => {
    if (status === 'new') return 'text-[#8e1c1c]';
    if (status === 'confirmed' || status === 'completed' || status === 'delivered') return 'text-[#245c36]';
    if (status === 'cancelled' || status === 'rejected') return 'text-[#6f1414]';
    return 'text-[#c98a1a]';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-3xl font-bold text-[#231810]">{t('tabOrders')}</h2>
        <button
          type="button"
          onClick={downloadCsv}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-[#231810] text-[#231810] rounded-lg hover:bg-[#f5ede0] disabled:opacity-40 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          {t('exportCsvBtn')}
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="h-4 w-4 text-[#7c6653] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, name, phone, city..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by order status"
          className="text-sm border border-[#dcc9aa] rounded-lg px-3 py-2 bg-white"
        >
          <option value="all">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#e4d6be] rounded-xl p-10 text-center text-sm text-[#5c4838]">
          No orders received yet. Customer orders will appear here in real time.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const waText = `Hello ${order.customerName}, regarding your Sri Lakshmi Pickles order ${order.orderNumber} (${formatCurrencyINR(order.total)}).`;
            const isTerminal =
              role !== 'MASTER_ADMIN' &&
              (order.status === 'completed' ||
                order.status === 'cancelled' ||
                order.status === 'rejected');

            return (
              <div
                key={order.id}
                className="bg-white border border-[#e4d6be] rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-mono font-bold text-[#231810]">{order.orderNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold uppercase text-xs ${statusTone(order.status)}`}>
                        {order.status}
                      </span>
                      {order.stockDeducted && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-xs text-[#245c36]">Stock Deducted</span>
                        </>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#231810] mt-1">{order.customerName}</p>
                    <p className="text-xs text-[#5c4838] font-mono">
                      +91 {order.phone} · {order.fulfillment.toUpperCase()} · {order.paymentMethod.toUpperCase()}
                    </p>
                    {order.fulfillment === 'delivery' && (
                      <p className="text-xs text-[#7c6653] mt-0.5">
                        {order.address}, {order.city} — {order.pinCode}
                      </p>
                    )}
                    {order.instructions && (
                      <p className="text-xs text-[#5c4838] mt-1 italic">Note: {order.instructions}</p>
                    )}
                    {order.statusReason && (
                      <p className="text-xs text-[#8e1c1c] mt-1">Reason: {order.statusReason}</p>
                    )}
                  </div>

                  <div className="text-right">
                    <p className="font-mono tabular-nums text-lg font-bold text-[#8e1c1c]">
                      {formatCurrencyINR(order.total)}
                    </p>
                    <div className="flex items-center justify-end gap-2 mt-2">
                      <a
                        href={formatIndianPhoneLink(order.phone)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-[#8e1c1c] text-white rounded-md"
                      >
                        <Phone className="h-3 w-3" aria-hidden="true" />
                        Call
                      </a>
                      <a
                        href={buildWhatsAppLink(order.phone, waText)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-[#245c36] text-white rounded-md"
                      >
                        <MessageCircle className="h-3 w-3" aria-hidden="true" />
                        WhatsApp
                      </a>
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#f0e6d4] pt-3 space-y-1 text-xs">
                  {order.items.map((item) => (
                    <div key={`${item.productId}-${item.sizeId}`} className="flex justify-between">
                      <span>
                        {item.productName} ({item.sizeLabel}) × {item.quantity}
                      </span>
                      <span className="font-mono tabular-nums">{formatCurrencyINR(item.lineTotal)}</span>
                    </div>
                  ))}
                </div>

                {!isTerminal && (
                  <div className="border-t border-[#f0e6d4] pt-3 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      placeholder="Optional note / cancellation reason"
                      value={reasonDraft[order.id] || ''}
                      onChange={(e) => setReasonDraft({ ...reasonDraft, [order.id]: e.target.value })}
                      className="flex-1 min-w-[180px] px-3 py-1.5 text-xs border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
                    />
                    {!order.stockDeducted && order.status === 'new' && (
                      <button
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => handleStatusChange(order, 'confirmed')}
                        className="px-3 py-1.5 text-xs font-semibold bg-[#245c36] text-white rounded-lg hover:bg-[#1a4528] cursor-pointer"
                      >
                        {t('confirmOrderBtn')}
                      </button>
                    )}
                    <select
                      value={order.status}
                      disabled={busyOrderId === order.id}
                      onChange={(e) => handleStatusChange(order, e.target.value as OrderStatus)}
                      aria-label={`Change status for ${order.orderNumber}`}
                      className="text-xs border border-[#dcc9aa] rounded-lg px-2.5 py-1.5 bg-[#fcf9f2]"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s.charAt(0).toUpperCase() + s.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
