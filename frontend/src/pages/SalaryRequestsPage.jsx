import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { HandCoins, Plus, Check, X } from 'lucide-react';
import { salaryApi } from '../api/salaryApi';
import { employeeApi } from '../api/employeeApi';
import { showToast } from '../store/slices/uiSlice';
import { formatCurrency, formatDate } from '../utils/formatters';
import { SALARY_REQUEST_STATUSES } from '../utils/constants';
import { PageHeader } from '../components/ui/PageHeader';
import { FilterDropdown } from '../components/ui/FilterDropdown';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { EmptyState } from '../components/ui/EmptyState';

export const SalaryRequestsPage = () => {
  const dispatch = useDispatch();
  const [items, setItems] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [status, setStatus] = useState('barchasi');
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ employeeId: '', requestedAmount: '', reason: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, empRes] = await Promise.all([
        salaryApi.getRequests({ status }),
        employeeApi.getAll({ status: 'faol' }),
      ]);
      setItems(reqRes.items || []);
      setEmployees(empRes.items || []);
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [status, dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApprove = async (id) => {
    try {
      await salaryApi.approveRequest(id);
      showToast(dispatch, {
        type: 'success',
        title: 'Tasdiqlandi',
        message: 'Qo‘shimcha pul so‘rovi tasdiqlandi.',
      });
      loadData();
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    }
  };

  const handleReject = async (id) => {
    try {
      await salaryApi.rejectRequest(id);
      showToast(dispatch, {
        type: 'info',
        title: 'Rad etildi',
        message: 'So‘rov rad etildi.',
      });
      loadData();
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await salaryApi.createRequest(form);
      showToast(dispatch, {
        type: 'success',
        title: 'Yaratildi',
        message: 'Yangi so‘rov yuborildi.',
      });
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
        title="Qo‘shimcha pul so‘rovlari"
        subtitle="Avans va ishlab topilgan summadan ortiqcha so‘rovlarni ko‘rib chiqish"
        actions={
          <button
            type="button"
            onClick={() => {
              setForm({
                employeeId: employees[0]?.id ? String(employees[0].id) : '',
                requestedAmount: '',
                reason: '',
              });
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white"
          >
            <Plus className="w-4 h-4" />
            Yangi so‘rov
          </button>
        }
      />

      <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-4 flex items-center gap-3">
        <FilterDropdown
          label="Holati"
          value={status}
          onChange={setStatus}
          options={SALARY_REQUEST_STATUSES}
        />
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : items.length === 0 ? (
        <EmptyState icon={HandCoins} title="So‘rovlar topilmadi" />
      ) : (
        <div className="space-y-3">
          {items.map((r) => (
            <div
              key={r.id}
              className="bg-[#171B25] border border-[#252B38] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-white">{r.employeeName}</span>
                  <StatusBadge status={r.status} />
                  <span className="text-xs text-slate-400">{formatDate(r.requestDate)}</span>
                </div>
                <p className="text-sm text-slate-300">{r.reason}</p>
                <p className="text-xs text-slate-400">
                  Mavjud qoldiq: {formatCurrency(r.availableBalance)} • Avans qismi:{' '}
                  <span className="text-amber-400">{formatCurrency(r.advanceAmount)}</span>
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <p className="text-xs text-slate-400">So‘ralgan summa</p>
                  <p className="text-lg font-semibold text-white">
                    {formatCurrency(r.requestedAmount)}
                  </p>
                </div>

                {r.status === 'kutilmoqda' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleApprove(r.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Tasdiqlash
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReject(r.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 text-xs font-medium"
                    >
                      <X className="w-3.5 h-3.5" />
                      Rad etish
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title="Qo‘shimcha pul so‘rovi"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Xodim *</label>
            <select
              required
              value={form.employeeId}
              onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
              className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            >
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.fullName}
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
              value={form.requestedAmount}
              onChange={(e) => setForm({ ...form, requestedAmount: e.target.value })}
              className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Sabab *</label>
            <textarea
              rows={2}
              required
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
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
              {submitting ? 'Yuborilmoqda...' : 'Yuborish'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
