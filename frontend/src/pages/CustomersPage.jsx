import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Plus, Users, Edit2, Eye, Power, Phone, Building2 } from 'lucide-react';
import { customerApi } from '../api/customerApi';
import { showToast } from '../store/slices/uiSlice';
import { formatCurrency, formatDate } from '../utils/formatters';
import { PageHeader } from '../components/ui/PageHeader';
import { SearchInput } from '../components/ui/SearchInput';
import { FilterDropdown } from '../components/ui/FilterDropdown';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { Pagination } from '../components/ui/Pagination';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { EmptyState } from '../components/ui/EmptyState';

const INITIAL_FORM = {
  fullName: '',
  phone: '',
  companyName: '',
  address: '',
  note: '',
};

export const CustomersPage = () => {
  const dispatch = useDispatch();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('barchasi');
  const [sortBy, setSortBy] = useState('latest');
  const [debtOnly, setDebtOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await customerApi.getAll({
        search,
        status,
        debtOnly,
        sortBy: sortBy === 'latest' ? undefined : sortBy,
      });
      setItems(res.items || []);
      setPage(1);
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [search, status, debtOnly, sortBy, dispatch]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const openCreate = () => {
    setEditing(null);
    setForm(INITIAL_FORM);
    setFormOpen(true);
  };

  const openEdit = (customer) => {
    setEditing(customer);
    setForm({
      fullName: customer.fullName || '',
      phone: customer.phone || '',
      companyName: customer.companyName || '',
      address: customer.address || '',
      note: customer.note || '',
    });
    setFormOpen(true);
  };

  const openDetails = async (id) => {
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const res = await customerApi.getById(id);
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
        await customerApi.update(editing.id, form);
        showToast(dispatch, {
          type: 'success',
          title: 'Yangilandi',
          message: 'Mijoz ma’lumotlari saqlandi.',
        });
      } else {
        await customerApi.create(form);
        showToast(dispatch, {
          type: 'success',
          title: 'Qo‘shildi',
          message: 'Yangi mijoz muvaffaqiyatli ro‘yxatga olindi.',
        });
      }
      setFormOpen(false);
      loadCustomers();
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (customer) => {
    try {
      await customerApi.toggleStatus(customer.id);
      showToast(dispatch, {
        type: 'success',
        title: 'Holat o‘zgartirildi',
        message: `${customer.fullName} holati yangilandi.`,
      });
      loadCustomers();
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    }
  };

  const pageSize = 10;
  const paginated = items.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mijozlar"
        subtitle="Hamkorlar, buyurtmalar soni va umumiy qarzdorlik nazorati"
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white transition-colors"
          >
            <Plus className="w-4 h-4" />
            Yangi mijoz
          </button>
        }
      />

      <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-4 flex flex-col lg:flex-row lg:items-end gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Ism, telefon yoki kompaniya nomi..."
          className="flex-1"
        />
        <FilterDropdown
          label="Holati"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'faol', label: 'Faol' },
            { value: 'nofaol', label: 'Nofaol' },
          ]}
        />
        <FilterDropdown
          label="Saralash"
          value={sortBy}
          onChange={setSortBy}
          allLabel=""
          options={[
            { value: 'latest', label: 'So‘nggi qo‘shilgan' },
            { value: 'debt_desc', label: 'Qarzdorlik (kamayish)' },
            { value: 'name_asc', label: 'Ism (A–Z)' },
          ]}
        />
        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#252B38] bg-[#11141C] text-sm text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={debtOnly}
            onChange={(e) => setDebtOnly(e.target.checked)}
            className="rounded border-[#252B38]"
          />
          <span>Faqat qarzdorlar</span>
        </label>
      </div>

      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Mijozlar topilmadi"
          description="Qidiruv shartlarini o‘zgartiring yoki yangi mijoz qo‘shing."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white"
            >
              + Yangi mijoz
            </button>
          }
        />
      ) : (
        <div className="bg-[#171B25] border border-[#252B38] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#252B38] bg-[#11141C] text-xs font-medium text-slate-400">
                  <th className="py-3.5 px-4">Mijoz</th>
                  <th className="py-3.5 px-4">Telefon</th>
                  <th className="py-3.5 px-4">Buyurtmalar</th>
                  <th className="py-3.5 px-4">Jami summa</th>
                  <th className="py-3.5 px-4">Qarz</th>
                  <th className="py-3.5 px-4">Holat</th>
                  <th className="py-3.5 px-4 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252B38] text-sm">
                {paginated.map((c) => (
                  <tr key={c.id} className="hover:bg-[#1A1F2B]/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-white">{c.fullName}</p>
                      {c.companyName && (
                        <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                          <Building2 className="w-3 h-3" />
                          {c.companyName}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-500" />
                        {c.phone}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300">{c.ordersCount} ta</td>
                    <td className="py-3.5 px-4 text-slate-200 whitespace-nowrap">
                      {formatCurrency(c.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={
                          c.remainingDebt > 0
                            ? 'font-semibold text-amber-400'
                            : 'text-emerald-400'
                        }
                      >
                        {formatCurrency(c.remainingDebt)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetails(c.id)}
                          title="Batafsil"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#252B38]"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          title="Tahrirlash"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-[#252B38]"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(c)}
                          title="Holatni almashtirish"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-[#252B38]"
                        >
                          <Power className="w-4 h-4" />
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

      {/* Mijoz qo'shish / tahrirlash modali */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Mijozni tahrirlash' : 'Yangi mijoz qo‘shish'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                F.I.O *
              </label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Telefon raqami *
              </label>
              <input
                type="text"
                required
                placeholder="+998 90 123 45 67"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Kompaniya / Brend nomi
            </label>
            <input
              type="text"
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Manzil</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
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

      {/* Mijoz tafsilotlari modali */}
      <Modal
        isOpen={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detailData?.fullName || 'Mijoz tafsilotlari'}
        subtitle={detailData?.companyName || detailData?.phone}
        size="lg"
      >
        {detailLoading ? (
          <LoadingSkeleton rows={4} />
        ) : detailData ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[#11141C] border border-[#252B38]">
                <p className="text-xs text-slate-400">Jami buyurtmalar</p>
                <p className="text-base font-semibold text-white mt-1">
                  {formatCurrency(detailData.totalAmount)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#11141C] border border-[#252B38]">
                <p className="text-xs text-slate-400">To‘langan</p>
                <p className="text-base font-semibold text-emerald-400 mt-1">
                  {formatCurrency(detailData.totalPaid)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#11141C] border border-[#252B38]">
                <p className="text-xs text-slate-400">Qolgan qarz</p>
                <p className="text-base font-semibold text-amber-400 mt-1">
                  {formatCurrency(detailData.remainingDebt)}
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white mb-2">Buyurtmalar tarixi</h3>
              {detailData.orders?.length ? (
                <div className="space-y-2">
                  {detailData.orders.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-[#11141C] border border-[#252B38] text-sm"
                    >
                      <div>
                        <p className="font-medium text-white">
                          {o.orderNumber} — {o.clothingType} ({o.quantity} dona)
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Muddat: {formatDate(o.deadline)}
                        </p>
                      </div>
                      <div className="text-right">
                        <StatusBadge status={o.status} />
                        <p className="text-xs text-slate-300 mt-1">
                          {formatCurrency(o.totalAmount)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">Buyurtmalar mavjud emas.</p>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};
