import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Plus, UserCheck, Edit2, Eye } from 'lucide-react';
import { employeeApi } from '../api/employeeApi';
import { showToast } from '../store/slices/uiSlice';
import { formatCurrency, formatDate, getTodayISO } from '../utils/formatters';
import { PageHeader } from '../components/ui/PageHeader';
import { SearchInput } from '../components/ui/SearchInput';
import { FilterDropdown } from '../components/ui/FilterDropdown';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { EmptyState } from '../components/ui/EmptyState';

const INITIAL_FORM = {
  fullName: '',
  phone: '',
  position: '',
  hireDate: getTodayISO(),
  monthlySalary: '',
  status: 'faol',
};

export const EmployeesPage = () => {
  const dispatch = useDispatch();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('barchasi');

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
      const res = await employeeApi.getAll({ search, status });
      setItems(res.items || []);
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [search, status, dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm(INITIAL_FORM);
    setFormOpen(true);
  };

  const openEdit = (emp) => {
    setEditing(emp);
    setForm({
      fullName: emp.fullName,
      phone: emp.phone,
      position: emp.position,
      hireDate: emp.hireDate,
      monthlySalary: emp.monthlySalary,
      status: emp.status,
    });
    setFormOpen(true);
  };

  const openDetails = async (id) => {
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const res = await employeeApi.getById(id);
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
        await employeeApi.update(editing.id, form);
        showToast(dispatch, {
          type: 'success',
          title: 'Yangilandi',
          message: 'Xodim ma’lumotlari saqlandi.',
        });
      } else {
        await employeeApi.create(form);
        showToast(dispatch, {
          type: 'success',
          title: 'Qo‘shildi',
          message: 'Yangi xodim ro‘yxatga olindi.',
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Xodimlar"
        subtitle="Sex xodimlari, lavozimlar va oylik maosh stavkalari"
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white"
          >
            <Plus className="w-4 h-4" />
            Yangi xodim
          </button>
        }
      />

      <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-4 flex flex-col sm:flex-row sm:items-end gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Ism, telefon yoki lavozim..."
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
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="Xodimlar topilmadi"
          description="Qidiruv shartlarini o‘zgartiring yoki yangi xodim qo‘shing."
        />
      ) : (
        <div className="bg-[#171B25] border border-[#252B38] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#252B38] bg-[#11141C] text-xs font-medium text-slate-400">
                  <th className="py-3.5 px-4">F.I.O</th>
                  <th className="py-3.5 px-4">Lavozim</th>
                  <th className="py-3.5 px-4">Oylik maosh</th>
                  <th className="py-3.5 px-4">Joriy oy hisoblangan</th>
                  <th className="py-3.5 px-4">Qoldiq maosh</th>
                  <th className="py-3.5 px-4">Holat</th>
                  <th className="py-3.5 px-4 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252B38] text-sm">
                {items.map((emp) => (
                  <tr key={emp.id} className="hover:bg-[#1A1F2B]/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-white">{emp.fullName}</p>
                      <p className="text-xs text-slate-400">{emp.phone}</p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300">{emp.position}</td>
                    <td className="py-3.5 px-4 text-slate-200 whitespace-nowrap">
                      {formatCurrency(emp.monthlySalary)}
                    </td>
                    <td className="py-3.5 px-4 text-emerald-400 whitespace-nowrap">
                      {formatCurrency(emp.currentSalarySummary?.earnedSalary || 0)}
                    </td>
                    <td className="py-3.5 px-4 text-indigo-300 whitespace-nowrap font-medium">
                      {formatCurrency(emp.currentSalarySummary?.remainingSalary || 0)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={emp.status} />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetails(emp.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#252B38]"
                          title="Batafsil"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(emp)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-[#252B38]"
                          title="Tahrirlash"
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
        </div>
      )}

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Xodimni tahrirlash' : 'Yangi xodim qo‘shish'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">F.I.O *</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Telefon *</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Lavozim *</label>
              <input
                type="text"
                required
                value={form.position}
                onChange={(e) => setForm({ ...form, position: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Oylik maosh (so‘m) *
              </label>
              <input
                type="number"
                min={0}
                required
                value={form.monthlySalary}
                onChange={(e) => setForm({ ...form, monthlySalary: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Ishga kirgan sana
              </label>
              <input
                type="date"
                value={form.hireDate}
                onChange={(e) => setForm({ ...form, hireDate: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Holat</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="faol">Faol</option>
                <option value="nofaol">Nofaol</option>
              </select>
            </div>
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

      <Modal
        isOpen={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detailData?.fullName || 'Xodim profili'}
        subtitle={detailData?.position}
        size="lg"
      >
        {detailLoading ? (
          <LoadingSkeleton rows={4} />
        ) : detailData ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-[#11141C] border border-[#252B38]">
                <p className="text-xs text-slate-400">Ishlagan kun</p>
                <p className="text-base font-semibold text-white mt-1">
                  {detailData.salarySummary?.workedDays ?? 0} kun
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#11141C] border border-[#252B38]">
                <p className="text-xs text-slate-400">Hisoblangan</p>
                <p className="text-base font-semibold text-emerald-400 mt-1">
                  {formatCurrency(detailData.salarySummary?.earnedSalary)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#11141C] border border-[#252B38]">
                <p className="text-xs text-slate-400">Olingan</p>
                <p className="text-base font-semibold text-slate-200 mt-1">
                  {formatCurrency(detailData.salarySummary?.previouslyPaid)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#11141C] border border-[#252B38]">
                <p className="text-xs text-slate-400">Qoldiq</p>
                <p className="text-base font-semibold text-indigo-400 mt-1">
                  {formatCurrency(detailData.salarySummary?.remainingSalary)}
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white mb-2">So‘nggi davomat</h3>
              <div className="space-y-1.5 max-h-52 overflow-y-auto">
                {(detailData.attendanceHistory || []).slice(0, 10).map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-[#11141C] border border-[#252B38] text-xs"
                  >
                    <span className="text-slate-300">{formatDate(a.date)}</span>
                    <StatusBadge status={a.status} />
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
