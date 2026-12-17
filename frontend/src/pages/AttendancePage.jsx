import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Plus, CalendarCheck } from 'lucide-react';
import { attendanceApi } from '../api/attendanceApi';
import { employeeApi } from '../api/employeeApi';
import { showToast } from '../store/slices/uiSlice';
import { formatDate, getCurrentMonthISO, getTodayISO } from '../utils/formatters';
import { ATTENDANCE_STATUSES } from '../utils/constants';
import { PageHeader } from '../components/ui/PageHeader';
import { StatisticCard } from '../components/ui/StatisticCard';
import { FilterDropdown } from '../components/ui/FilterDropdown';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { Pagination } from '../components/ui/Pagination';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { EmptyState } from '../components/ui/EmptyState';

export const AttendancePage = () => {
  const dispatch = useDispatch();
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({});
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  const [employeeId, setEmployeeId] = useState('barchasi');
  const [status, setStatus] = useState('barchasi');
  const [month, setMonth] = useState(getCurrentMonthISO());
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    employeeId: '',
    date: getTodayISO(),
    status: 'keldi',
    note: '',
    overwrite: true,
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [attRes, empRes] = await Promise.all([
        attendanceApi.getAll({ employeeId, status, month }),
        employeeApi.getAll({ status: 'faol' }),
      ]);
      setItems(attRes.items || []);
      setStats(attRes.stats || {});
      setEmployees(empRes.items || []);
      setPage(1);
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [employeeId, status, month, dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openModal = () => {
    setForm({
      employeeId: employees[0]?.id ? String(employees[0].id) : '',
      date: getTodayISO(),
      status: 'keldi',
      note: '',
      overwrite: true,
    });
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await attendanceApi.record(form);
      showToast(dispatch, {
        type: 'success',
        title: 'Saqlandi',
        message: 'Davomat yozuvi muvaffaqiyatli kiritildi.',
      });
      setFormOpen(false);
      loadData();
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const pageSize = 12;
  const paginated = items.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Davomat"
        subtitle="Xodimlarning kunlik ishga kelish hisob-kitobi"
        actions={
          <button
            type="button"
            onClick={openModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white"
          >
            <Plus className="w-4 h-4" />
            Davomat belgilash
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatisticCard title="Keldi" value={stats.workedDays ?? 0} tone="green" />
        <StatisticCard title="Kechikdi" value={stats.lateDays ?? 0} tone="amber" />
        <StatisticCard title="Yarim kun" value={stats.halfDays ?? 0} tone="indigo" />
        <StatisticCard title="Kelmadi" value={stats.absentDays ?? 0} tone="red" />
      </div>

      <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-4 flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-400">Oy</label>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
          />
        </div>
        <FilterDropdown
          label="Xodim"
          value={employeeId}
          onChange={setEmployeeId}
          options={employees.map((e) => ({ value: String(e.id), label: e.fullName }))}
        />
        <FilterDropdown
          label="Holat"
          value={status}
          onChange={setStatus}
          options={ATTENDANCE_STATUSES}
        />
      </div>

      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="Davomat yozuvlari topilmadi"
          description="Tanlangan oy yoki filtrlar bo‘yicha davomat ma’lumoti yo‘q."
        />
      ) : (
        <div className="bg-[#171B25] border border-[#252B38] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#252B38] bg-[#11141C] text-xs font-medium text-slate-400">
                  <th className="py-3.5 px-4">Sana</th>
                  <th className="py-3.5 px-4">Xodim</th>
                  <th className="py-3.5 px-4">Lavozim</th>
                  <th className="py-3.5 px-4">Holat</th>
                  <th className="py-3.5 px-4">Izoh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252B38] text-sm">
                {paginated.map((a) => (
                  <tr key={a.id} className="hover:bg-[#1A1F2B]/50">
                    <td className="py-3.5 px-4 text-slate-200 whitespace-nowrap">
                      {formatDate(a.date)}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-white">{a.employeeName}</td>
                    <td className="py-3.5 px-4 text-slate-400">{a.position}</td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">{a.note || '—'}</td>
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
        title="Davomat belgilash"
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
                  {e.fullName} — {e.position}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Sana *</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Holat *</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                {ATTENDANCE_STATUSES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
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
