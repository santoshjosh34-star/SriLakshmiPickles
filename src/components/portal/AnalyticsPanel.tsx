import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  computeOrderAnalytics,
  formatCurrencyINR,
  getTotalStock,
} from '../../utils/commerce';
import type { OrderRecord, ProductRecord, ReviewRecord } from '../../types';

interface AnalyticsPanelProps {
  mode: 'overview' | 'reports';
  orders: OrderRecord[];
  products: ProductRecord[];
  reviews: ReviewRecord[];
  t: (key: string) => string;
  onOpenOrders: () => void;
}

export function AnalyticsPanel({
  mode,
  orders,
  products,
  reviews,
  t,
  onOpenOrders,
}: AnalyticsPanelProps) {
  const stats = computeOrderAnalytics(orders);
  const availableCount = products.filter((p) => p.isAvailable && getTotalStock(p) > 0).length;
  const outOfStockCount = products.length - availableCount;

  const statusChartData = [
    { name: 'New', value: stats.newOrders, color: '#8e1c1c' },
    { name: 'Confirmed', value: stats.confirmedOrders, color: '#c98a1a' },
    { name: 'Completed', value: stats.completedOrders, color: '#245c36' },
    { name: 'Cancelled', value: stats.cancelledOrders, color: '#5c4838' },
  ];

  const kpis = [
    { label: t('totalOrders'), value: stats.totalOrders },
    { label: t('newOrders'), value: stats.newOrders, accent: 'text-[#8e1c1c]' },
    { label: t('pendingOrders'), value: stats.pendingOrders },
    { label: t('confirmedOrders'), value: stats.confirmedOrders },
    { label: t('completedOrders'), value: stats.completedOrders, accent: 'text-[#245c36]' },
    { label: t('cancelledOrders'), value: stats.cancelledOrders },
    { label: t('totalProducts'), value: products.length },
    { label: t('availableProducts'), value: availableCount, accent: 'text-[#245c36]' },
    { label: t('outOfStockProducts'), value: outOfStockCount, accent: outOfStockCount > 0 ? 'text-[#8e1c1c]' : '' },
    { label: t('navReviews'), value: reviews.length },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#231810]">
            {mode === 'reports' ? t('tabReports') : t('tabOverview')}
          </h2>
          <p className="text-xs text-[#7c6653] mt-1">
            All metrics are calculated strictly from saved Firestore records.
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-[#7c6653]">{t('totalSales')}</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#245c36]">
            {formatCurrencyINR(stats.totalSales)}
          </p>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {kpis.map((item) => (
          <div key={item.label} className="bg-white border border-[#e4d6be] rounded-xl p-4">
            <p className="text-xs text-[#7c6653] truncate">{item.label}</p>
            <p className={`font-mono tabular-nums text-2xl font-bold mt-1 ${item.accent || 'text-[#231810]'}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Time Period Orders */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#f5ede0]/70 border border-[#e4d6be] rounded-xl p-5">
          <p className="text-xs text-[#7c6653]">Today’s Orders</p>
          <p className="font-mono tabular-nums text-3xl font-bold text-[#231810] mt-1">
            {stats.todayOrders}
          </p>
        </div>
        <div className="bg-[#f5ede0]/70 border border-[#e4d6be] rounded-xl p-5">
          <p className="text-xs text-[#7c6653]">Last 7 Days</p>
          <p className="font-mono tabular-nums text-3xl font-bold text-[#231810] mt-1">
            {stats.weekOrders}
          </p>
        </div>
        <div className="bg-[#f5ede0]/70 border border-[#e4d6be] rounded-xl p-5">
          <p className="text-xs text-[#7c6653]">Last 30 Days</p>
          <p className="font-mono tabular-nums text-3xl font-bold text-[#231810] mt-1">
            {stats.monthOrders}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#e4d6be] rounded-xl p-5">
          <h3 className="font-display text-xl font-semibold text-[#231810] mb-4">
            Order Status Breakdown
          </h3>
          {orders.length === 0 ? (
            <p className="text-sm text-[#7c6653] py-12 text-center">
              Chart populates once real customer orders are saved.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#efe5d4" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#5c4838' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#5c4838' }} />
                  <Tooltip />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {statusChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white border border-[#e4d6be] rounded-xl p-5">
          <h3 className="font-display text-xl font-semibold text-[#231810] mb-4">
            Product-Wise Revenue (INR)
          </h3>
          {stats.productSales.length === 0 ? (
            <p className="text-sm text-[#7c6653] py-12 text-center">
              Sales breakdown appears as soon as orders are received.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.productSales.slice(0, 6)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#efe5d4" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#5c4838' }} />
                  <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 11, fill: '#5c4838' }} />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="#8e1c1c" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      {mode === 'overview' && (
        <div className="bg-white border border-[#e4d6be] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-xl font-semibold text-[#231810]">Recent Orders</h3>
            <button
              type="button"
              onClick={onOpenOrders}
              className="text-xs font-semibold text-[#8e1c1c] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          {orders.length === 0 ? (
            <p className="text-sm text-[#7c6653] py-4">No orders received yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-[#7c6653] border-b border-[#e4d6be]">
                  <tr>
                    <th className="py-2 pr-4">Order ID</th>
                    <th className="py-2 pr-4">Customer</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0e6d4]">
                  {orders.slice(0, 6).map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs">{o.orderNumber}</td>
                      <td className="py-2.5 pr-4">{o.customerName}</td>
                      <td className="py-2.5 pr-4 uppercase text-xs font-semibold">{o.status}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-semibold">
                        {formatCurrencyINR(o.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
