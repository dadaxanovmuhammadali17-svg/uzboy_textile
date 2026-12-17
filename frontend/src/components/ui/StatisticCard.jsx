import React from 'react';

const TONE_MAP = {
  indigo: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  green: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  red: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  slate: 'bg-slate-500/10 text-slate-300 border-slate-500/20',
};

export const StatisticCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'indigo',
  onClick,
}) => {
  const iconTone = TONE_MAP[tone] || TONE_MAP.indigo;
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left bg-[#171B25] border border-[#252B38] rounded-xl p-5 transition-colors duration-150 ${
        onClick ? 'hover:border-indigo-500/50 cursor-pointer' : 'hover:border-[#323A4B]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-400 truncate">{title}</p>
          <p className="mt-2 text-xl sm:text-2xl font-semibold text-white tracking-tight break-words">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1.5 text-xs text-slate-400 truncate">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`shrink-0 w-10 h-10 rounded-lg border flex items-center justify-center ${iconTone}`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </Wrapper>
  );
};
