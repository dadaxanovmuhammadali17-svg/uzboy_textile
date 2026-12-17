import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Plus, Scissors, Eye, Edit2, AlertTriangle } from 'lucide-react';
import { serviceApi } from '../api/serviceApi';
import { customerApi } from '../api/customerApi';
import { showToast } from '../store/slices/uiSlice';
import { formatCurrency, formatDate, formatDateTime, getTodayISO } from '../utils/formatters';
import { CLOTHING_TYPE_SUGGESTIONS, SERVICE_STATUSES } from '../utils/constants';
import { PageHeader } from '../components/ui/PageHeader';
import { SearchInput } from '../components/ui/SearchInput';
import { FilterDropdown } from '../components/ui/FilterDropdown';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { Pagination } from '../components/ui/Pagination';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { EmptyState } from '../components/ui/EmptyState';

const INITIAL_FORM = {
  customerId: '',
  clothingType: '',
  brandName: '',
  quantity: 1,
  unitPrice: 0,
  discount: 0,
  deadline: getTodayISO(),
  note: '',
};

export const ServicesPage = () => {
  const dispatch = useDispatch();
  const [items, setItems] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('barchasi');
  const [debtOnly, setDebtOnly] = useState(false);
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [srvRes, custRes] = await Promise.all([
        serviceApi.getAll({ search, status, debtOnly, overdueOnly }),
        customerApi.getAll(),
      ]);
      setItems(srvRes.items || []);
      setCustomers(custRes.items || []);
      setPage(1);
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [search, status, debtOnly, overdueOnly, dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...INITIAL_FORM,
      customerId: customers[0]?.id ? String(customers[0].id) : '',
    });
    setFormOpen(true);
  };

  const openEdit = (srv) => {
    setEditing(srv);
    setForm({
      customerId: String(srv.customerId),
      clothingType: srv.clothingType,
      brandName: srv.brandName,
      quantity: srv.quantity,
      unitPrice: srv.unitPrice,
      discount: srv.discount || 0,
      deadline: srv.deadline,
      note: srv.note || '',
    });
    setFormOpen(true);
  };

  const openDetails = async (id) => {
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const res = await serviceApi.getById(id);
      setDetailData(res);
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) {
        await serviceApi.update(editing.id, form);
        showToast(dispatch, {
          type: 'success',
          title: 'Yangilandi',
          message: 'Buyurtma ma’lumotlari saqlandi.',
        });
      } else {
        await serviceApi.create(form);
        showToast(dispatch, {
          type: 'success',
          title: 'Yaratildi',
          message: 'Yangi xizmat buyurtmasi ochildi.',
        });
      }
      setFormOpen(false);
      loadData();
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id, nextStatus) => {
    try {
      await serviceApi.updateStatus(id, nextStatus);
      showToast(dispatch, {
        type: 'success',
        title: 'Holat yangilandi',
        message: 'Buyurtma holati muvaffaqiyatli o‘zgartirildi.',
      });
      loadData();
      if (detailData?.id === id) {
        const refreshed = await serviceApi.getById(id);
        setDetailData(refreshed);
      }
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    }
  };

  const calculatedTotal = Math.max(
    0,
    (Number(form.quantity) || 0) * (Number(form.unitPrice) || 0) -
      (Number(form.discount) || 0)
  );

  const pageSize = 10;
  const paginated = items.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Xizmat buyurtmalari"
        subtitle="Kashta va tikuv buyurtmalari, muddatlar va qarzdorlik boshqaruvi"
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white transition-colors"
          >
            <Plus className="w-4 h-4" />
            Yangi buyurtma
          </button>
        }
      />

      <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-4 flex flex-col lg:flex-row lg:items-end gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buyurtma raqami, mijoz, kiyim turi yoki brend..."
          className="flex-1"
        />
        <FilterDropdown
          label="Holat"
          value={status}
          onChange={setStatus}
          options={SERVICE_STATUSES}
        />
        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#252B38] bg-[#11141C] text-sm text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={debtOnly}
            onChange={(e) => setDebtOnly(e.target.checked)}
          />
          <span>Qarzdor</span>
        </label>
        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#252B38] bg-[#11141C] text-sm text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={overdueOnly}
            onChange={(e) => setOverdueOnly(e.target.checked)}
          />
          <span>Muddati o‘tgan</span>
        </label>
      </div>

      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Scissors}
          title="Buyurtmalar topilmadi"
          description="Filtrlarni o‘zgartiring yoki yangi xizmat buyurtmasini yarating."
        />
      ) : (
        <div className="bg-[#171B25] border border-[#252B38] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#252B38] bg-[#11141C] text-xs font-medium text-slate-400">
                  <th className="py-3.5 px-4">Buyurtma</th>
                  <th className="py-3.5 px-4">Mijoz</th>
                  <th className="py-3.5 px-4">Kiyim / Brend</th>
                  <th className="py-3.5 px-4">Jami / Qarz</th>
                  <th className="py-3.5 px-4">Muddat</th>
                  <th className="py-3.5 px-4">Holat</th>
                  <th className="py-3.5 px-4 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252B38] text-sm">
                {paginated.map((s) => (
                  <tr key={s.id} className="hover:bg-[#1A1F2B]/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-indigo-300">{s.orderNumber}</span>
                      <p className="text-xs text-slate-400 mt-0.5">{s.quantity} dona</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-white">{s.customerName}</p>
                      <p className="text-xs text-slate-400">{s.customerPhone}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-slate-200">{s.clothingType}</p>
                      <p className="text-xs text-slate-400">{s.brandName}</p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-medium text-white">{formatCurrency(s.totalAmount)}</p>
                      <p
                        className={`text-xs mt-0.5 ${
                          s.remainingDebt > 0 ? 'text-amber-400' : 'text-emerald-400'
                        }`}
                      >
                        Qarz: {formatCurrency(s.remainingDebt)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-300">{formatDate(s.deadline)}</span>
                        {s.isOverdue && (
                          <AlertTriangle
                            className="w-4 h-4 text-rose-400"
                            title="Muddati o‘tgan"
                          />
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={s.status}
                        onChange={(e) => handleStatusChange(s.id, e.target.value)}
                        className="bg-[#11141C] border border-[#252B38] rounded-lg px-2.5 py-1 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                      >
                        {SERVICE_STATUSES.map((st) => (
                          <option key={st.value} value={st.value}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetails(s.id)}
                          title="Batafsil"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#252B38]"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          title="Tahrirlash"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-[#252B38]"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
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

      {/* Buyurtma yaratish / tahrirlash modali */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Buyurtmani tahrirlash' : 'Yangi xizmat buyurtmasi'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Mijoz *
              </label>
              <select
                required
                value={form.customerId}
                onChange={(e) => setForm({ ...form, customerId: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="">Tanlang...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} {c.companyName ? `(${c.companyName})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Kiyim turi *
              </label>
              <input
                type="text"
                required
                list="clothing-suggestions"
                value={form.clothingType}
                onChange={(e) => setForm({ ...form, clothingType: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
              <datalist id="clothing-suggestions">
                {CLOTHING_TYPE_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Brend / Logotip nomi *
              </label>
              <input
                type="text"
                required
                value={form.brandName}
                onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Topshirish muddati *
              </label>
              <input
                type="date"
                required
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Soni *</label>
              <input
                type="number"
                min={1}
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Dona narxi (so‘m) *
              </label>
              <input
                type="number"
                min={0}
                required
                value={form.unitPrice}
                onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Chegirma (so‘m)
              </label>
              <input
                type="number"
                min={0}
                value={form.discount}
                onChange={(e) => setForm({ ...form, discount: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#11141C] border border-[#252B38] flex items-center justify-between">
            <span className="text-xs text-slate-400">Hisoblangan jami summa:</span>
            <span className="text-base font-semibold text-emerald-400">
              {formatCurrency(calculatedTotal)}
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Izoh</label>
            <textarea
              rows={2}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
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

      {/* Buyurtma tafsilotlari modali */}
      <Modal
        isOpen={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detailData?.orderNumber || 'Buyurtma tafsilotlari'}
        subtitle={detailData ? `${detailData.clothingType} — ${detailData.brandName}` : ''}
        size="lg"
      >
        {detailLoading ? (
          <LoadingSkeleton rows={4} />
        ) : detailData ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[#11141C] border border-[#252B38]">
                <p className="text-xs text-slate-400">Jami summa</p>
                <p className="text-base font-semibold text-white mt-1">
                  {formatCurrency(detailData.totalAmount)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#11141C] border border-[#252B38]">
                <p className="text-xs text-slate-400">To‘langan</p>
                <p className="text-base font-semibold text-emerald-400 mt-1">
                  {formatCurrency(detailData.paidAmount)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#11141C] border border-[#252B38]">
                <p className="text-xs text-slate-400">Qolgan qarz</p>
                <p className="text-base font-semibold text-amber-400 mt-1">
                  {formatCurrency(detailData.remainingDebt)}
                </p>
              </div>
            </div>

            {detailData.note && (
              <div className="p-3 rounded-xl bg-[#11141C] border border-[#252B38] text-xs text-slate-300">
                <span className="font-medium text-white">Izoh:</span> {detailData.note}
              </div>
            )}

            <div>
              <h3 className="text-sm font-semibold text-white mb-2">Holat tarixi</h3>
              <div className="space-y-2">
                {(detailData.timeline || []).map((t, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-[#11141C] border border-[#252B38] text-xs"
                  >
                    <StatusBadge status={t.status} />
                    <span className="text-slate-400">
                      {t.by} • {formatDateTime(t.date)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};
