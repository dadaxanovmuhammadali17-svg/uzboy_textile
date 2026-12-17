import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Vault, LockOpen, Lock } from 'lucide-react';
import { cashApi } from '../api/cashApi';
import { showToast } from '../store/slices/uiSlice';
import { formatCurrency, formatDate, formatDateTime } from '../utils/formatters';
import { PageHeader } from '../components/ui/PageHeader';
import { StatisticCard } from '../components/ui/StatisticCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Modal } from '../components/ui/Modal';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';

export const CashPage = () => {
  const dispatch = useDispatch();
  const [state, setState] = useState({ currentShift: null, history: [] });
  const [loading, setLoading] = useState(true);

  const [openModal, setOpenModal] = useState(false);
  const [openingBalance, setOpeningBalance] = useState('');
  const [closeModal, setCloseModal] = useState(false);
  const [actualCashBalance, setActualCashBalance] = useState('');
  const [closeNote, setCloseNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await cashApi.getState();
      setState(res);
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenShift = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await cashApi.openShift({ openingBalance });
      showToast(dispatch, {
        type: 'success',
        title: 'Smena ochildi',
        message: 'Kassa smenasi muvaffaqiyatli ochildi.',
      });
      setOpenModal(false);
      setOpeningBalance('');
      loadData();
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseShift = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await cashApi.closeShift({ actualCashBalance, note: closeNote });
      showToast(dispatch, {
        type: 'success',
        title: 'Smena yopildi',
        message: 'Kassa hisob-kitobi saqlandi.',
      });
      setCloseModal(false);
      setActualCashBalance('');
      setCloseNote('');
      loadData();
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Kassa" subtitle="Kunlik kassa smenasi va naqd pul nazorati" />
        <LoadingSkeleton variant="cards" rows={4} />
      </div>
    );
  }

  const shift = state.currentShift;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kassa"
        subtitle="Naqd pul qoldig‘i, plastik karta va bank tushumlari nazorati"
        actions={
          shift?.status === 'ochiq' ? (
            <button
              type="button"
              onClick={() => {
                setActualCashBalance(String(shift.expectedCashBalance));
                setCloseModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-medium text-white"
            >
              <Lock className="w-4 h-4" />
              Smenani yopish
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setOpeningBalance(String(state.history[0]?.actualCashBalance || 0));
                setOpenModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-medium text-white"
            >
              <LockOpen className="w-4 h-4" />
              Smena ochish
            </button>
          )
        }
      />

      {shift ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-[#171B25] border border-[#252B38] rounded-xl p-4">
            <div className="flex items-center gap-3">
              <StatusBadge status={shift.status} />
              <span className="text-sm text-slate-300">
                Ochilgan: {formatDateTime(shift.openedAt)} ({shift.openedBy})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatisticCard
              title="Boshlang‘ich qoldiq"
              value={formatCurrency(shift.openingBalance)}
              tone="slate"
              icon={Vault}
            />
            <StatisticCard
              title="Naqd kirim"
              value={formatCurrency(shift.cashIn)}
              tone="green"
            />
            <StatisticCard
              title="Naqd chiqim"
              value={formatCurrency(shift.cashOut)}
              tone="red"
            />
            <StatisticCard
              title="Kutilayotgan naqd qoldiq"
              value={formatCurrency(shift.expectedCashBalance)}
              subtitle={`Karta: ${formatCurrency(shift.cardIn)} • Bank: ${formatCurrency(shift.bankIn)}`}
              tone="indigo"
            />
          </div>
        </div>
      ) : (
        <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-6 text-center">
          <p className="text-sm text-slate-300">
            Hozircha ochiq kassa smenasi mavjud emas. Ishni boshlash uchun smena oching.
          </p>
        </div>
      )}

      <div className="bg-[#171B25] border border-[#252B38] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#252B38]">
          <h2 className="text-base font-semibold text-white">Yopilgan smenalar tarixi</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#252B38] bg-[#11141C] text-xs font-medium text-slate-400">
                <th className="py-3.5 px-4">Sana</th>
                <th className="py-3.5 px-4">Boshlang‘ich</th>
                <th className="py-3.5 px-4">Kirim / Chiqim</th>
                <th className="py-3.5 px-4">Kutilgan</th>
                <th className="py-3.5 px-4">Haqiqiy</th>
                <th className="py-3.5 px-4">Farq</th>
                <th className="py-3.5 px-4">Yopgan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#252B38] text-sm">
              {state.history.map((h) => (
                <tr key={h.id} className="hover:bg-[#1A1F2B]/50">
                  <td className="py-3.5 px-4 text-white whitespace-nowrap">
                    {formatDate(h.date)}
                  </td>
                  <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                    {formatCurrency(h.openingBalance)}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="text-emerald-400">+{formatCurrency(h.cashIn)}</span>
                    {' / '}
                    <span className="text-rose-400">-{formatCurrency(h.cashOut)}</span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-200 whitespace-nowrap">
                    {formatCurrency(h.expectedCashBalance)}
                  </td>
                  <td className="py-3.5 px-4 text-white font-medium whitespace-nowrap">
                    {formatCurrency(h.actualCashBalance)}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={
                        h.discrepancy === 0
                          ? 'text-emerald-400'
                          : 'text-amber-400 font-semibold'
                      }
                    >
                      {formatCurrency(h.discrepancy)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-400">{h.closedBy || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={openModal}
        onClose={() => setOpenModal(false)}
        title="Kassa smenasini ochish"
        size="sm"
      >
        <form onSubmit={handleOpenShift} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Boshlang‘ich naqd qoldiq (so‘m) *
            </label>
            <input
              type="number"
              min={0}
              required
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
              className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpenModal(false)}
              className="px-4 py-2 text-sm rounded-lg border border-[#252B38] text-slate-300"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
            >
              Ochish
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={closeModal}
        onClose={() => setCloseModal(false)}
        title="Kassa smenasini yopish"
        size="sm"
      >
        <form onSubmit={handleCloseShift} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Haqiqiy sanalgan naqd pul (so‘m) *
            </label>
            <input
              type="number"
              min={0}
              required
              value={actualCashBalance}
              onChange={(e) => setActualCashBalance(e.target.value)}
              className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Izoh</label>
            <textarea
              rows={2}
              value={closeNote}
              onChange={(e) => setCloseNote(e.target.value)}
              className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCloseModal(false)}
              className="px-4 py-2 text-sm rounded-lg border border-[#252B38] text-slate-300"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-medium"
            >
              Yopish
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
