import React from 'react';
import { Inbox } from 'lucide-react';

export const EmptyState = ({
  icon: Icon = Inbox,
  title = 'Ma’lumot topilmadi',
  description = 'Hozircha bu bo‘limda hech qanday yozuv mavjud emas.',
  action,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4 bg-[#171B25] border border-[#252B38] rounded-xl">
      <div className="w-12 h-12 rounded-xl bg-[#11141C] border border-[#252B38] flex items-center justify-center text-slate-400 mb-3">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      <p className="mt-1 text-xs text-slate-400 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
