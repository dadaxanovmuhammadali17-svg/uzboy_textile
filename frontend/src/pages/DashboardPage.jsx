import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  TrendingUp,
  TrendingDown,
  Vault,
  Users,
  Scissors,
  CheckCircle2,
  AlertCircle,
  Wallet,
  ArrowRight,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { dashboardApi } from '../api/dashboardApi';
import { showToast } from '../store/slices/uiSlice';
import { formatCurrency, formatDate } from '../utils/formatters';
import { STATUS_LABELS } from '../utils/constants';
import { PageHeader } from '../components/ui/PageHeader';
import { StatisticCard } from '../components/ui/StatisticCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chartTab, setChartTab] = useState('daily');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await dashboardApi.getOverview();
        setData(res);
      } catch (err) {
        showToast(dispatch, {
          type: 'error',
          title: 'Ma’lumot yuklanmadi',
          message: err.message,
        });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [dispatch]);

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Boshqaruv paneli" subtitle="Sex faoliyatining umumiy ko‘rsatkichlari" />
        <LoadingSkeleton variant="cards" rows={4} />
        <LoadingSkeleton variant="table" rows={5} />
      </div>
    );
  }

  const stats = data?.stats || {};
  const charts = data?.charts || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Boshqaruv paneli"
        subtitle="Bugungi moliyaviy holat, buyurtmalar va xodimlar nazorati"
        actions={
          <button
            type="button"
            onClick={() => navigate('/services')}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white transition-colors"
          >
            + Yangi buyurtma
          </button>
        }
      />

      {/* Ogohlantirishlar */}
      {data?.alerts?.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {data.alerts.map((alert) => {
            const toneMap = {
              danger: 'border-rose-500/30 bg-rose-500/10 text-rose-200',
              warning: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
              info: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-200',
            };
            return (
              <button
                key={alert.id}
                type="button"
                onClick={() => navigate(alert.link)}
                className={`text-left p-4 rounded-xl border transition-opacity hover:opacity-90 ${
                  toneMap[alert.type] || toneMap.info
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{alert.title}</p>
                    <p className="text-xs opacity-80 mt-1">{alert.description}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 shrink-0 mt-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* KPI Kartalar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatisticCard
          title="Bugungi tushum"
          value={formatCurrency(stats.todayIncome)}
          icon={TrendingUp}
          tone="green"
          onClick={() => navigate('/payments')}
        />
        <StatisticCard
          title="Bugungi xarajatlar"
          value={formatCurrency(stats.todayExpenses)}
          icon={TrendingDown}
          tone="red"
          onClick={() => navigate('/expenses')}
        />
        <StatisticCard
          title="Kassa naqd qoldig‘i"
          value={formatCurrency(stats.cashBalance)}
          icon={Vault}
          tone="indigo"
          onClick={() => navigate('/cash')}
        />
        <StatisticCard
          title="Mijozlar qarzdorligi"
          value={formatCurrency(stats.totalCustomerDebt)}
          icon={AlertCircle}
          tone="amber"
          onClick={() => navigate('/services')}
        />
        <StatisticCard
          title="Faol mijozlar"
          value={stats.totalCustomers ?? 0}
          icon={Users}
          tone="slate"
          onClick={() => navigate('/customers')}
        />
        <StatisticCard
          title="Faol buyurtmalar"
          value={stats.activeOrders ?? 0}
          icon={Scissors}
          tone="indigo"
          onClick={() => navigate('/services')}
        />
        <StatisticCard
          title="Topshirilgan buyurtmalar"
          value={stats.completedOrders ?? 0}
          icon={CheckCircle2}
          tone="green"
          onClick={() => navigate('/services')}
        />
        <StatisticCard
          title="To‘lanadigan ish haqi"
          value={formatCurrency(stats.totalPayableSalary)}
          icon={Wallet}
          tone="amber"
          onClick={() => navigate('/salaries')}
        />
      </div>

      {/* Grafiklar va Buyurtma holatlari */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-[#171B25] border border-[#252B38] rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Moliyaviy dinamika</h2>
              <p className="text-xs text-slate-400">Tushum va xarajatlar taqqoslanishi</p>
            </div>
            <div className="flex items-center gap-1 bg-[#11141C] border border-[#252B38] p-1 rounded-lg">
              {[
                { key: 'daily', label: 'Kunlik' },
                { key: 'weekly', label: 'Haftalik' },
                { key: 'monthly', label: 'Oylik' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setChartTab(t.key)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    chartTab === t.key
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              {chartTab === 'daily' ? (
                <AreaChart data={charts.dailyIncomeExpense || []}>
                  <defs>
                    <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#F43F5E" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#252B38" />
                  <XAxis dataKey="kun" stroke="#94A3B8" fontSize={12} />
                  <YAxis stroke="#94A3B8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#11141C',
                      borderColor: '#252B38',
                      borderRadius: '0.75rem',
                      color: '#F8FAFC',
                    }}
                    formatter={(val) => formatCurrency(val)}
                  />
                  <Area
                    type="monotone"
                    dataKey="tushum"
                    name="Tushum"
                    stroke="#10B981"
                    fillOpacity={1}
                    fill="url(#incomeGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="xarajat"
                    name="Xarajat"
                    stroke="#F43F5E"
                    fillOpacity={1}
                    fill="url(#expenseGrad)"
                  />
                </AreaChart>
              ) : chartTab === 'weekly' ? (
                <BarChart data={charts.weeklySales || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#252B38" />
                  <XAxis dataKey="hafta" stroke="#94A3B8" fontSize={12} />
                  <YAxis stroke="#94A3B8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#11141C',
                      borderColor: '#252B38',
                      borderRadius: '0.75rem',
                    }}
                    formatter={(val, name) =>
                      name === 'Tushum' ? formatCurrency(val) : `${val} ta`
                    }
                  />
                  <Bar dataKey="tushum" name="Tushum" fill="#6366F1" radius={[6, 6, 0, 0]} />
                </BarChart>
              ) : (
                <BarChart data={charts.monthlyFinancial || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#252B38" />
                  <XAxis dataKey="oy" stroke="#94A3B8" fontSize={12} />
                  <YAxis stroke="#94A3B8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#11141C',
                      borderColor: '#252B38',
                      borderRadius: '0.75rem',
                    }}
                    formatter={(val) => formatCurrency(val)}
                  />
                  <Bar dataKey="tushum" name="Tushum" fill="#10B981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="xarajat" name="Xarajat" fill="#F43F5E" radius={[6, 6, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Buyurtmalar holati & Bugungi davomat */}
        <div className="space-y-6">
          <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-5">
            <h2 className="text-base font-semibold text-white mb-4">Buyurtmalar holati</h2>
            <div className="space-y-2.5">
              {(charts.orderStatuses || []).map((item) => (
                <div
                  key={item.status}
                  className="flex items-center justify-between py-2 px-3 rounded-lg bg-[#11141C] border border-[#252B38]"
                >
                  <StatusBadge status={item.status} />
                  <span className="text-sm font-semibold text-white">{item.count} ta</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-white">Bugungi davomat</h2>
              <button
                type="button"
                onClick={() => navigate('/attendance')}
                className="text-xs text-indigo-400 hover:text-indigo-300"
              >
                Barchasi
              </button>
            </div>
            <div className="space-y-2">
              {(data?.todayAttendance || []).map((emp) => (
                <div
                  key={emp.employeeId}
                  className="flex items-center justify-between gap-2 py-2 border-b border-[#252B38]/60 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{emp.fullName}</p>
                    <p className="text-xs text-slate-400 truncate">{emp.position}</p>
                  </div>
                  {emp.status ? (
                    <StatusBadge status={emp.status} />
                  ) : (
                    <span className="text-xs text-slate-500">Kiritilmagan</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* So'nggi buyurtmalar va muddatlar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Yaqin muddatli buyurtmalar</h2>
            <button
              type="button"
              onClick={() => navigate('/services')}
              className="text-xs text-indigo-400 hover:text-indigo-300"
            >
              Buyurtmalarga o‘tish
            </button>
          </div>
          <div className="space-y-2.5">
            {(data?.upcomingDeadlines || []).map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#11141C] border border-[#252B38]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-indigo-300">
                      {order.orderNumber}
                    </span>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="text-sm font-medium text-white truncate mt-1">
                    {order.customerName} — {order.clothingType} ({order.quantity} dona)
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="flex items-center gap-1 text-xs text-slate-400 justify-end">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{formatDate(order.deadline)}</span>
                  </div>
                  <p className="text-xs font-medium text-amber-300 mt-1">
                    Qarz: {formatCurrency(order.remainingDebt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">So‘nggi to‘lovlar</h2>
            <button
              type="button"
              onClick={() => navigate('/payments')}
              className="text-xs text-indigo-400 hover:text-indigo-300"
            >
              Barcha to‘lovlar
            </button>
          </div>
          <div className="space-y-2.5">
            {(data?.recentPayments || []).map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#11141C] border border-[#252B38]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {p.customerName}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {p.paymentNumber} • {p.orderNumber} • {STATUS_LABELS[p.method] || p.method}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold text-emerald-400">
                    +{formatCurrency(p.amount)}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">{formatDate(p.date)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
