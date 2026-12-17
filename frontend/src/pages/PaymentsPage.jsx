import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, CreditCard } from 'lucide-react';
import { paymentApi } from '../api/paymentApi';
import { serviceApi } from '../api/serviceApi';
import { showToast } from '../store/slices/uiSlice';
import { formatCurrency, formatDate, getTodayISO } from '../utils/formatters';
import { PAYMENT_METHODS } from '../utils/constants';
import { PageHeader } from '../components/ui/PageHeader';
import { SearchInput } from '../components/ui/SearchInput';
import { FilterDropdown } from '../components/ui/FilterDropdown';
import { DateRangePicker } from '../components/ui/DateRangePicker';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { Pagination } from '../components/ui/Pagination';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { EmptyState } from '../components/ui/EmptyState';

export const PaymentsPage = () => {
  const dispatch = useDispatch();
  const currentUser = useSelector((state) => state.auth.user);
  const [items, setItems] = useState([]);
  const [debtOrders, setDebtOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [method, setMethod] = useState('barchasi');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    serviceId: '',
    amount: '',
    method: 'naqd',
    date: getTodayISO(),
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [payRes, srvRes] = await Promise.all([
        paymentApi.getAll({ search, method, dateFrom, dateTo }),
        serviceApi.getAll({ debtOnly: true }),
      ]);
      setItems(payRes.items || []);
      setDebtOrders(srvRes.items || []);
      setPage(1);
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [search, method, dateFrom, dateTo, dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedOrder = debtOrders.find((o) => o.id === Number(form.serviceId));

  const openModal = () => {
    const first = debtOrders[0];
    setForm({
      serviceId: first ? String(first.id) : '',
      amount: first ? String(first.remainingDebt) : '',
      method: 'naqd',
      date: getTodayISO(),
    });
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await paymentApi.create({
        ...form,
        receivedBy: currentUser?.fullName || 'Joriy admin',
      });
      showToast(dispatch, {
        type: 'success',
        title: 'To‘lov qabul qilindi',
        message: 'To‘lov muvaffaqiyatli qayd etildi.',
      });
      setFormOpen(false);
      loadData();
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const pageSize = 10;
  const paginated = items.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-6">
      <PageHeader
        title="To‘lovlar"
        subtitle="Mijozlardan qabul qilingan to‘lovlar va kassa kirim tarixi"
        actions={
          <button
            type="button"
            onClick={openModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white transition-colors"
          >
            <Plus className="w-4 h-4" />
            To‘lov qabul qilish
          </button>
        }
      />

      <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-4 flex flex-col xl:flex-row xl:items-end gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="To‘lov raqami, mijoz yoki buyurtma..."
          className="flex-1"
        />
        <FilterDropdown
          label="To‘lov turi"
          value={method}
          onChange={setMethod}
          options={PAYMENT_METHODS}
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
        <LoadingSkeleton rows={6} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="To‘lovlar topilmadi"
          description="Hozircha bu mezon bo‘yicha to‘lovlar mavjud emas."
        />
      ) : (
        <div className="bg-[#171B25] border border-[#252B38] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#252B38] bg-[#11141C] text-xs font-medium text-slate-400">
                  <th className="py-3.5 px-4">Raqam</th>
                  <th className="py-3.5 px-4">Mijoz</th>
                  <th className="py-3.5 px-4">Buyurtma</th>
                  <th className="py-3.5 px-4">Summa</th>
                  <th className="py-3.5 px-4">To‘lov turi</th>
                  <th className="py-3.5 px-4">Sana</th>
                  <th className="py-3.5 px-4">Qabul qildi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252B38] text-sm">
                {paginated.map((p) => (
                  <tr key={p.id} className="hover:bg-[#1A1F2B]/50 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-indigo-300">
                      {p.paymentNumber}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-white">{p.customerName}</td>
                    <td className="py-3.5 px-4 text-slate-300">
                      {p.orderNumber}
                      {p.clothingType && (
                        <span className="text-xs text-slate-400 ml-1">({p.clothingType})</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-emerald-400 whitespace-nowrap">
                      +{formatCurrency(p.amount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={p.method} />
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                      {formatDate(p.date)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">{p.receivedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-4">
            <Pagination
              currentPage={page}
              totalItems={items.length}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title="Yangi to‘lov qabul qilish"
      >
        {debtOrders.length === 0 ? (
          <p className="text-sm text-slate-300">
            Hozircha qarzdor buyurtmalar mavjud emas.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Qarzdor buyurtma *
              </label>
              <select
                required
                value={form.serviceId}
                onChange={(e) => {
                  const ord = debtOrders.find((o) => o.id === Number(e.target.value));
                  setForm({
                    ...form,
                    serviceId: e.target.value,
                    amount: ord ? String(ord.remainingDebt) : '',
                  });
                }}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                {debtOrders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} — {o.customerName} (Qarz: {formatCurrency(o.remainingDebt)})
                  </option>
                ))}
              </select>
            </div>

            {selectedOrder && (
              <div className="p-3 rounded-lg bg-[#11141C] border border-[#252B38] text-xs text-slate-300 flex justify-between">
                <span>Qolgan qarz:</span>
                <span className="font-semibold text-amber-400">
                  {formatCurrency(selectedOrder.remainingDebt)}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  To‘lov summasi (so‘m) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={selectedOrder?.remainingDebt || undefined}
                  required
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  To‘lov turi *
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
                {submitting ? 'Saqlanmoqda...' : 'To‘lovni tasdiqlash'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
