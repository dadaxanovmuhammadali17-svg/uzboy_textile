import React from 'react';
import { STATUS_LABELS } from '../../utils/constants';

const BADGE_STYLES = {
  // Xizmat holatlari
  yangi: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  jarayonda: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  tayyor: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  topshirildi: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  bekor_qilindi: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  // Davomat
  keldi: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  kelmadi: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  kechikdi: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  yarim_kun: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  dam_olish: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  // So'rovlar
  kutilmoqda: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  tasdiqlandi: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  rad_etildi: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  // Umumiy
  faol: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  nofaol: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
  ochiq: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  yopiq: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  // To'lov turlari
  naqd: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  plastik_karta: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  bank_otkazmasi: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  // Maxsus ogohlantirish
  muddati_otgan: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
};

export const StatusBadge = ({ status, label, className = '' }) => {
  const display =
    label ||
    STATUS_LABELS[status] ||
    (status === 'muddati_otgan' ? 'Muddati o‘tgan' : status || '—');
  const style =
    BADGE_STYLES[status] || 'bg-slate-500/15 text-slate-300 border-slate-500/30';

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${style} ${className}`}
    >
      {display}
    </span>
  );
};
