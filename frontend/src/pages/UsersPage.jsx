import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Plus, ShieldCheck, Edit2, Power } from 'lucide-react';
import { userApi } from '../api/userApi';
import { showToast } from '../store/slices/uiSlice';
import { formatDateTime } from '../utils/formatters';
import { USER_ROLES } from '../utils/constants';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { EmptyState } from '../components/ui/EmptyState';

const INITIAL_FORM = {
  username: '',
  fullName: '',
  phone: '',
  role: 'Admin',
  password: '',
};

export const UsersPage = () => {
  const dispatch = useDispatch();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userApi.getAll();
      setItems(res.items || []);
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm(INITIAL_FORM);
    setFormOpen(true);
  };

  const openEdit = (user) => {
    setEditing(user);
    setForm({
      username: user.username,
      fullName: user.fullName,
      phone: user.phone,
      role: user.role,
      password: '',
    });
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        await userApi.update(editing.id, payload);
        showToast(dispatch, {
          type: 'success',
          title: 'Yangilandi',
          message: 'Foydalanuvchi ma’lumotlari saqlandi.',
        });
      } else {
        await userApi.create(form);
        showToast(dispatch, {
          type: 'success',
          title: 'Qo‘shildi',
          message: 'Yangi foydalanuvchi yaratildi.',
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

  const handleToggle = async (u) => {
    try {
      await userApi.toggleStatus(u.id);
      showToast(dispatch, {
        type: 'success',
        title: 'Yangilandi',
        message: `${u.fullName} holati o‘zgartirildi.`,
      });
      loadData();
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Foydalanuvchilar"
        subtitle="Tizim administratorlari, rollar va ruxsatlarni boshqarish"
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white"
          >
            <Plus className="w-4 h-4" />
            Yangi foydalanuvchi
          </button>
        }
      />

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="Foydalanuvchilar topilmadi" />
      ) : (
        <div className="bg-[#171B25] border border-[#252B38] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#252B38] bg-[#11141C] text-xs font-medium text-slate-400">
                  <th className="py-3.5 px-4">F.I.O</th>
                  <th className="py-3.5 px-4">Login</th>
                  <th className="py-3.5 px-4">Telefon</th>
                  <th className="py-3.5 px-4">Rol</th>
                  <th className="py-3.5 px-4">Oxirgi kirish</th>
                  <th className="py-3.5 px-4">Holat</th>
                  <th className="py-3.5 px-4 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252B38] text-sm">
                {items.map((u) => (
                  <tr key={u.id} className="hover:bg-[#1A1F2B]/50">
                    <td className="py-3.5 px-4 font-medium text-white">{u.fullName}</td>
                    <td className="py-3.5 px-4 text-indigo-300">@{u.username}</td>
                    <td className="py-3.5 px-4 text-slate-300">{u.phone}</td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={u.role} />
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 text-xs">
                      {formatDateTime(u.lastLoginAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={u.status} />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-[#252B38]"
                          title="Tahrirlash"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggle(u)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-[#252B38]"
                          title="Holatni almashtirish"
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
        </div>
      )}

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Foydalanuvchini tahrirlash' : 'Yangi foydalanuvchi'}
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
              <label className="block text-xs font-medium text-slate-300 mb-1">Login *</label>
              <input
                type="text"
                required
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Rol *</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                {USER_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              {editing ? 'Yangi parol (ixtiyoriy)' : 'Parol *'}
            </label>
            <input
              type="password"
              required={!editing}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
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
