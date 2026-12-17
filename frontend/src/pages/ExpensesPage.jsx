import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Plus, Receipt } from 'lucide-react';
import { expenseApi } from '../api/expenseApi';
import { showToast } from '../store/slices/uiSlice';
import { formatCurrency, formatDate, getTodayISO } from '../utils/formatters';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from '../utils/constants';
import { PageHeader } from '../components/ui/PageHeader';
import { StatisticCard } from '../components/ui/StatisticCard';
import { SearchInput } from '../components/ui/SearchInput';
import { FilterDropdown } from '../components/ui/FilterDropdown';
import { DateRangePicker } from '../components/ui/DateRangePicker';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { EmptyState } from '../components/ui/EmptyState';

const INITIAL_FORM = {
  category: 'ovqatlanish',
  amount: '',
  recipient: '',
  reason: '',
  paymentMethod: 'naqd',
  date: getTodayISO(),
  note: '',
};

export const ExpensesPage = () => {
  const dispatch = useDispatch();
  const [items, setItems] = useState([]);
  const [dailyTotal, setDailyTotal] = useState(0);
  const [monthlyTotal, setMonthlyTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('barchasi');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await expenseApi.getAll({ search, category, dateFrom, dateTo });
      setItems(res.items || []);
      setDailyTotal(res.dailyTotal || 0);
      setMonthlyTotal(res.monthlyTotal || 0);
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [search, category, dateFrom, dateTo, dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await expenseApi.create(form);
      showToast(dispatch, {
        type: 'success',
        title: 'Saqlandi',
        message: 'Xarajat muvaffaqiyatli qo‘shildi.',
      });
      setFormOpen(false);
      setForm(INITIAL_FORM);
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
        title="Xarajatlar"
        subtitle="Sex faoliyati bilan bog‘liq barcha chiqimlar hisobi"
        actions={
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white"
          >
            <Plus className="w-4 h-4" />
            Xarajat kiritish
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatisticCard
          title="Bugungi xarajatlar"
          value={formatCurrency(dailyTotal)}
          tone="red"
          icon={Receipt}
        />
        <StatisticCard
          title="Joriy oy xarajatlari"
          value={formatCurrency(monthlyTotal)}
          tone="amber"
          icon={Receipt}
        />
      </div>

      <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-4 flex flex-col xl:flex-row xl:items-end gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Qabul qiluvchi yoki sabab..."
          className="flex-1"
        />
        <FilterDropdown
          label="Kategoriya"
          value={category}
          onChange={setCategory}
          options={EXPENSE_CATEGORIES}
        />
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

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : items.length === 0 ? (
        <EmptyState icon={Receipt} title="Xarajatlar topilmadi" />
      ) : (
        <div className="bg-[#171B25] border border-[#252B38] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#252B38] bg-[#11141C] text-xs font-medium text-slate-400">
                  <th className="py-3.5 px-4">Sana</th>
                  <th className="py-3.5 px-4">Kategoriya</th>
                  <th className="py-3.5 px-4">Sabab</th>
                  <th className="py-3.5 px-4">Qabul qiluvchi</th>
                  <th className="py-3.5 px-4">Usul</th>
                  <th className="py-3.5 px-4 text-right">Summa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252B38] text-sm">
                {items.map((e) => (
                  <tr key={e.id} className="hover:bg-[#1A1F2B]/50">
                    <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                      {formatDate(e.date)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={e.category} />
                    </td>
                    <td className="py-3.5 px-4 text-white">{e.reason}</td>
                    <td className="py-3.5 px-4 text-slate-300">{e.recipient}</td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={e.paymentMethod} />
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-rose-400 whitespace-nowrap">
                      -{formatCurrency(e.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title="Yangi xarajat kiritish"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Kategoriya *
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Kimga / Qayerga *
              </label>
              <input
                type="text"
                required
                value={form.recipient}
                onChange={(e) => setForm({ ...form, recipient: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                To‘lov usuli *
              </label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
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
            <label className="block text-xs font-medium text-slate-300 mb-1">Sabab *</label>
            <input
              type="text"
              required
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Sana</label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-sm rounded-lg border border-[#252B38] text-slate-300"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium disabled:opacity-60"
            >
              {submitting ? 'Saqlanmoqda...' : 'Saqlash'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
