import React from 'react';

export const DateRangePicker = ({
  dateFrom,
  dateTo,
  onDateFromChange,
  onDateToChange,
  onReset,
  className = '',
}) => {
  return (
    <div className={`flex flex-wrap items-end gap-2 ${className}`}>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-slate-400">Sanadan</label>
        <input
          type="date"
          value={dateFrom || ''}
          onChange={(e) => onDateFromChange(e.target.value)}
          className="bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-1.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-slate-400">Sanagacha</label>
        <input
          type="date"
          value={dateTo || ''}
          onChange={(e) => onDateToChange(e.target.value)}
          className="bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-1.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
        />
      </div>
      {onReset && (dateFrom || dateTo) && (
        <button
          type="button"
          onClick={onReset}
          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#252B38] text-slate-300 hover:bg-[#252B38]/60 transition-colors"
        >
          Tozalash
        </button>
      )}
    </div>
  );
};
