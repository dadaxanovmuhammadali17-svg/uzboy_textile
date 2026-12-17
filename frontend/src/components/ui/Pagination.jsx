import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const Pagination = ({
  currentPage,
  totalItems,
  pageSize = 10,
  onPageChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, currentPage * pageSize);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#252B38] text-xs text-slate-400">
      <span>
        Jami {totalItems} tadan {startItem}–{endItem} ko‘rsatilmoqda
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#252B38] bg-[#11141C] text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:border-indigo-500/50 transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Oldingi
        </button>
        <span className="px-2.5 py-1 text-slate-300 font-medium">
          {currentPage} / {totalPages}
        </span>
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#252B38] bg-[#11141C] text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:border-indigo-500/50 transition-colors"
        >
          Keyingi
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
