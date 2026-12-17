import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { BarChart3, Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { reportApi } from '../api/reportApi';
import { showToast } from '../store/slices/uiSlice';
import { formatCurrency } from '../utils/formatters';
import { PageHeader } from '../components/ui/PageHeader';
import { StatisticCard } from '../components/ui/StatisticCard';
import { DateRangePicker } from '../components/ui/DateRangePicker';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';

export const ReportsPage = () => {
  const dispatch = useDispatch();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [activeTab, setActiveTab] = useState('debtors');

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reportApi.getReports({ dateFrom, dateTo });
      setData(res);
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, dispatch]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleExport = async () => {
    try {
      await reportApi.exportReport({ dateFrom, dateTo });
    } catch (err) {
      showToast(dispatch, { type: 'info', title: 'Eksport', message: err.message });
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Hisobotlar" subtitle="Moliyaviy tahlil va qarzdorlik hisobotlari" />
        <LoadingSkeleton variant="cards" rows={4} />
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  const summary = data?.summary || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hisobotlar"
        subtitle="Tushum, xarajat, foyda va xodimlar bo‘yicha umumiy tahlil"
        actions={
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#252B38] bg-[#171B25] hover:border-indigo-500/50 text-sm font-medium text-slate-200"
          >
            <Download className="w-4 h-4" />
            Excel eksport
          </button>
        }
      />

      <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-4">
        <DateRangePicker
          dateFrom={dateFrom}
          dateTo={dateTo}
          onDateFromChange={setDateFrom}
          onDateToChange={setDateTo}
          onReset={() => {
            setDateFrom('');
            setDateTo('');
          }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatisticCard
          title="Jami tushum"
          value={formatCurrency(summary.totalIncome)}
          tone="green"
          icon={BarChart3}
        />
        <StatisticCard
          title="Jami xarajat"
          value={formatCurrency(summary.totalExpense)}
          tone="red"
        />
        <StatisticCard
          title="Sof foyda"
          value={formatCurrency(summary.netProfit)}
          tone="indigo"
        />
        <StatisticCard
          title="Umumiy qarz"
          value={formatCurrency(summary.totalDebt)}
          tone="amber"
        />
      </div>

      <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-5">
        <h2 className="text-base font-semibold text-white mb-4">Oylik tushum va xarajatlar</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.monthlySales || []}>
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
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-[#171B25] border border-[#252B38] rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-[#252B38] flex flex-wrap gap-2">
          {[
            { key: 'debtors', label: 'Qarzdor mijozlar' },
            { key: 'salaries', label: 'Ish haqi hisoboti' },
            { key: 'attendance', label: 'Davomat hisoboti' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeTab === tab.key
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white bg-[#11141C]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          {activeTab === 'debtors' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#252B38] bg-[#11141C] text-xs text-slate-400">
                  <th className="py-3 px-4">Mijoz</th>
                  <th className="py-3 px-4">Telefon</th>
                  <th className="py-3 px-4">Buyurtmalar</th>
                  <th className="py-3 px-4">Jami summa</th>
                  <th className="py-3 px-4 text-right">Qarz</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252B38] text-sm">
                {(data?.debtorCustomers || []).map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4 font-medium text-white">{c.fullName}</td>
                    <td className="py-3 px-4 text-slate-300">{c.phone}</td>
                    <td className="py-3 px-4 text-slate-300">{c.ordersCount} ta</td>
                    <td className="py-3 px-4 text-slate-200">{formatCurrency(c.totalAmount)}</td>
                    <td className="py-3 px-4 text-right font-semibold text-amber-400">
                      {formatCurrency(c.remainingDebt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'salaries' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#252B38] bg-[#11141C] text-xs text-slate-400">
                  <th className="py-3 px-4">Xodim</th>
                  <th className="py-3 px-4">Ishlagan kun</th>
                  <th className="py-3 px-4">Hisoblangan</th>
                  <th className="py-3 px-4">To‘langan</th>
                  <th className="py-3 px-4 text-right">Qoldiq</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252B38] text-sm">
                {(data?.employeeSalaries || []).map((s) => (
                  <tr key={s.employeeId}>
                    <td className="py-3 px-4 font-medium text-white">{s.employeeName}</td>
                    <td className="py-3 px-4 text-slate-300">{s.workedDays} kun</td>
                    <td className="py-3 px-4 text-emerald-400">{formatCurrency(s.earnedSalary)}</td>
                    <td className="py-3 px-4 text-slate-300">{formatCurrency(s.previouslyPaid)}</td>
                    <td className="py-3 px-4 text-right font-semibold text-indigo-300">
                      {formatCurrency(s.remainingSalary)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'attendance' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#252B38] bg-[#11141C] text-xs text-slate-400">
                  <th className="py-3 px-4">Xodim</th>
                  <th className="py-3 px-4">Keldi</th>
                  <th className="py-3 px-4">Kechikdi</th>
                  <th className="py-3 px-4">Yarim kun</th>
                  <th className="py-3 px-4">Kelmadi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252B38] text-sm">
                {(data?.employeeAttendance || []).map((a) => (
                  <tr key={a.employeeId}>
                    <td className="py-3 px-4 font-medium text-white">{a.fullName}</td>
                    <td className="py-3 px-4 text-emerald-400">{a.worked}</td>
                    <td className="py-3 px-4 text-amber-400">{a.late}</td>
                    <td className="py-3 px-4 text-sky-400">{a.halfDay}</td>
                    <td className="py-3 px-4 text-rose-400">{a.absent}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
