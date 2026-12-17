import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { History } from 'lucide-react';
import { activityApi } from '../api/activityApi';
import { showToast } from '../store/slices/uiSlice';
import { formatDateTime } from '../utils/formatters';
import { PageHeader } from '../components/ui/PageHeader';
import { SearchInput } from '../components/ui/SearchInput';
import { FilterDropdown } from '../components/ui/FilterDropdown';
import { StatusBadge } from '../components/ui/StatusBadge';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { EmptyState } from '../components/ui/EmptyState';

const MODULES = [
  { value: 'Mijozlar', label: 'Mijozlar' },
  { value: 'Xizmat buyurtmalari', label: 'Xizmat buyurtmalari' },
  { value: 'To‘lovlar', label: 'To‘lovlar' },
  { value: 'Davomat', label: 'Davomat' },
  { value: 'Ish haqi', label: 'Ish haqi' },
  { value: 'Qo‘shimcha pul so‘rovlari', label: 'Qo‘shimcha pul so‘rovlari' },
  { value: 'Xarajatlar', label: 'Xarajatlar' },
];

export const ActivityLogsPage = () => {
  const dispatch = useDispatch();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [module, setModule] = useState('barchasi');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await activityApi.getAll({ search, module });
      setItems(res.items || []);
    } catch (err) {
      showToast(dispatch, { type: 'error', title: 'Xatolik', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [search, module, dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Faoliyat tarixi"
        subtitle="Foydalanuvchilar tomonidan bajarilgan amallar jurnali"
      />

      <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-4 flex flex-col sm:flex-row sm:items-end gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Foydalanuvchi yoki amal..."
          className="flex-1"
        />
        <FilterDropdown
          label="Bo‘lim"
          value={module}
          onChange={setModule}
          options={MODULES}
        />
      </div>

      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : items.length === 0 ? (
        <EmptyState icon={History} title="Yozuvlar topilmadi" />
      ) : (
        <div className="bg-[#171B25] border border-[#252B38] rounded-xl divide-y divide-[#252B38]">
          {items.map((log) => (
            <div
              key={log.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-white text-sm">{log.user}</span>
                  <StatusBadge status={log.role} />
                  <span className="text-xs px-2 py-0.5 rounded bg-[#11141C] border border-[#252B38] text-slate-300">
                    {log.module}
                  </span>
                </div>
                <p className="text-sm text-slate-300 mt-1">{log.action}</p>
              </div>
              <span className="text-xs text-slate-400 shrink-0">
                {formatDateTime(log.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
