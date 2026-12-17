import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Save } from 'lucide-react';
import { settingsApi } from '../api/settingsApi';
import { updateCurrentUser } from '../store/slices/authSlice';
import { showToast } from '../store/slices/uiSlice';
import { PageHeader } from '../components/ui/PageHeader';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';

export const SettingsPage = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  const [companySettings, setCompanySettings] = useState(null);
  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
  });
  const [loading, setLoading] = useState(true);
  const [savingCompany, setSavingCompany] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await settingsApi.get();
        setCompanySettings(res);
      } catch (err) {
        showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [dispatch]);

  const handleSaveCompany = async (e) => {
    e.preventDefault();
    setSavingCompany(true);
    try {
      const updated = await settingsApi.update(companySettings);
      setCompanySettings(updated);
      showToast(dispatch, {
        type: 'success',
        title: 'Saqlandi',
        message: 'Sex sozlamalari muvaffaqiyatli yangilandi.',
      });
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setSavingCompany(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await settingsApi.updateProfile(profile);
      dispatch(updateCurrentUser(updated));
      showToast(dispatch, {
        type: 'success',
        title: 'Profil yangilandi',
        message: 'Shaxsiy ma’lumotlaringiz saqlandi.',
      });
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading || !companySettings) {
    return (
      <div className="space-y-6">
        <PageHeader title="Sozlamalar" subtitle="Korxona va foydalanuvchi sozlamalari" />
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sozlamalar"
        subtitle="Korxona parametrlari, ish jadvali va shaxsiy profil"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveCompany}
          className="bg-[#171B25] border border-[#252B38] rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-white">Korxona sozlamalari</h2>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Korxona nomi
            </label>
            <input
              type="text"
              value={companySettings.companyName || ''}
              onChange={(e) =>
                setCompanySettings({ ...companySettings, companyName: e.target.value })
              }
              className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Telefon raqami
              </label>
              <input
                type="text"
                value={companySettings.companyPhone || ''}
                onChange={(e) =>
                  setCompanySettings({ ...companySettings, companyPhone: e.target.value })
                }
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Oylik ish kunlari soni
              </label>
              <input
                type="number"
                min={1}
                max={31}
                value={companySettings.workingDaysPerMonth || 26}
                onChange={(e) =>
                  setCompanySettings({
                    ...companySettings,
                    workingDaysPerMonth: Number(e.target.value),
                  })
                }
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Ish jadvali
              </label>
              <input
                type="text"
                value={companySettings.workSchedule || ''}
                onChange={(e) =>
                  setCompanySettings({ ...companySettings, workSchedule: e.target.value })
                }
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Ish vaqti
              </label>
              <input
                type="text"
                value={companySettings.standardWorkHours || ''}
                onChange={(e) =>
                  setCompanySettings({
                    ...companySettings,
                    standardWorkHours: e.target.value,
                  })
                }
                className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={savingCompany}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {savingCompany ? 'Saqlanmoqda...' : 'Korxona sozlamalarini saqlash'}
            </button>
          </div>
        </form>

        <form
          onSubmit={handleSaveProfile}
          className="bg-[#171B25] border border-[#252B38] rounded-xl p-6 space-y-4 h-fit"
        >
          <h2 className="text-base font-semibold text-white">Shaxsiy profil</h2>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">F.I.O</label>
            <input
              type="text"
              required
              value={profile.fullName}
              onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
              className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Telefon</label>
            <input
              type="text"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-medium text-white disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {savingProfile ? 'Saqlanmoqda...' : 'Profilni saqlash'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
