import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Wallet, Plus } from 'lucide-react';
import { salaryApi } from '../api/salaryApi';
import { showToast } from '../store/slices/uiSlice';
import { formatCurrency, formatDate, getCurrentMonthISO, getTodayISO } from '../utils/formatters';
import { PAYMENT_METHODS } from '../utils/constants';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { EmptyState } from '../components/ui/EmptyState';

export const SalariesPage = () => {
  const dispatch = useDispatch();
  const [month, setMonth] = useState(getCurrentMonthISO());
  const [items, setItems] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [payOpen, setPayOpen] = useState(false);
  const [form, setForm] = useState({
    employeeId: '',
    amount: '',
    type: 'haftalik',
    method: 'naqd',
    date: getTodayISO(),
    note: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await salaryApi.getMonthlyReport({ month });
      setItems(res.items || []);
      setPayments(res.payments || []);
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [month, dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openPayModal = (emp = null) => {
    const target = emp || items[0];
    setForm({
      employeeId: target ? String(target.employeeId) : '',
      amount: target ? String(target.remainingSalary) : '',
      type: 'haftalik',
      method: 'naqd',
      date: getTodayISO(),
      note: '',
    });
    setPayOpen(true);
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await salaryApi.paySalary({ ...form, month });
      if (res.requiresApproval) {
        showToast(dispatch, {
          type: 'warning',
          title: 'Tasdiqlash so‘rovi yaratildi',
          message:
            'Summa ishlab topilgan qoldiqdan oshgani uchun qo‘shimcha pul so‘rovi yuborildi.',
        });
      } else {
        showToast(dispatch, {
          type: 'success',
          title: 'Ish haqi to‘landi',
          message: 'To‘lov muvaffaqiyatli amalga oshirildi.',
        });
      }
      setPayOpen(false);
      loadData();
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ish haqi"
        subtitle="Davomat asosida hisoblangan oylik maoshlar va to‘lovlar"
        actions={
          <div className="flex items-center gap-2.5">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="bg-[#171B25] border border-[#252B38] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
            <button
              type="button"
              onClick={() => openPayModal()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white"
            >
              <Plus className="w-4 h-4" />
              Ish haqi berish
            </button>
          </div>
        }
      />

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : items.length === 0 ? (
        <EmptyState icon={Wallet} title="Ma’lumot topilmadi" />
      ) : (
        <div className="bg-[#171B25] border border-[#252B38] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#252B38] bg-[#11141C] text-xs font-medium text-slate-400">
                  <th className="py-3.5 px-4">Xodim</th>
                  <th className="py-3.5 px-4">Ishlagan kun</th>
                  <th className="py-3.5 px-4">Oylik stavka</th>
                  <th className="py-3.5 px-4">Hisoblangan</th>
                  <th className="py-3.5 px-4">Oldin olingan</th>
                  <th className="py-3.5 px-4">Qoldiq</th>
                  <th className="py-3.5 px-4 text-right">Amal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252B38] text-sm">
                {items.map((row) => (
                  <tr key={row.employeeId} className="hover:bg-[#1A1F2B]/50">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-white">{row.employeeName}</p>
                      <p className="text-xs text-slate-400">{row.position}</p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300">
                      {row.workedDays} / {row.workingDays}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                      {formatCurrency(row.monthlySalary)}
                    </td>
                    <td className="py-3.5 px-4 text-emerald-400 whitespace-nowrap">
                      {formatCurrency(row.earnedSalary)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                      {formatCurrency(row.previouslyPaid)}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-indigo-300 whitespace-nowrap">
                      {formatCurrency(row.remainingSalary)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openPayModal(row)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 text-xs font-medium transition-colors"
                      >
                        To‘lash
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* To'lovlar tarixi */}
      <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-5">
        <h2 className="text-base font-semibold text-white mb-4">Ish haqi to‘lovlari tarixi</h2>
        <div className="space-y-2">
          {payments.map((p) => (
            <div
              key={p.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-[#11141C] border border-[#252B38] text-sm"
            >
              <div>
                <p className="font-medium text-white">{p.employeeName}</p>
                <p className="text-xs text-slate-400">
                  {formatDate(p.date)} • {p.note}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={p.method} />
                <span className="font-semibold text-emerald-400">
                  {formatCurrency(p.amount)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Modal isOpen={payOpen} onClose={() => setPayOpen(false)} title="Ish haqi to‘lash">
        <form onSubmit={handlePaySubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Xodim *</label>
            <select
              required
              value={form.employeeId}
              onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
              className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            >
              {items.map((emp) => (
                <option key={emp.employeeId} value={emp.employeeId}>
                  {emp.employeeName} (Qoldiq: {formatCurrency(emp.remainingSalary)})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Summa (so‘m) *
              </label>
              <input
                type="number"
                min={1}
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                To‘lov usuli *
              </label>
              <select
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Izoh</label>
            <input
              type="text"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="Masalan: Haftalik ish haqi"
              className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPayOpen(false)}
              className="px-4 py-2 text-sm rounded-lg border border-[#252B38] text-slate-300"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium disabled:opacity-60"
            >
              {submitting ? 'Bajarilmoqda...' : 'Tasdiqlash'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
