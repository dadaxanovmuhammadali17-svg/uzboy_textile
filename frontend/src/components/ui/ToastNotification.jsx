import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { removeToast } from '../../store/slices/uiSlice';

const ICON_MAP = {
  success: { icon: CheckCircle2, color: 'text-emerald-400', border: 'border-emerald-500/30' },
  error: { icon: AlertCircle, color: 'text-rose-400', border: 'border-rose-500/30' },
  warning: { icon: AlertTriangle, color: 'text-amber-400', border: 'border-amber-500/30' },
  info: { icon: Info, color: 'text-indigo-400', border: 'border-indigo-500/30' },
};

const ToastItem = ({ toast }) => {
  const dispatch = useDispatch();
  const cfg = ICON_MAP[toast.type] || ICON_MAP.info;
  const Icon = cfg.icon;

  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch(removeToast(toast.id));
    }, toast.duration || 4000);
    return () => clearTimeout(timer);
  }, [dispatch, toast.id, toast.duration]);

  return (
    <div
      className={`flex items-start gap-3 w-full max-w-sm bg-[#171B25] border ${cfg.border} rounded-xl p-3.5 shadow-xl`}
    >
      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${cfg.color}`} />
      <div className="flex-1 min-w-0">
        {toast.title && (
          <p className="text-sm font-medium text-white">{toast.title}</p>
        )}
        {toast.message && (
          <p className="text-xs text-slate-300 mt-0.5 break-words">{toast.message}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => dispatch(removeToast(toast.id))}
        aria-label="Yopish"
        className="text-slate-400 hover:text-white"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export const ToastNotification = () => {
  const toasts = useSelector((state) => state.ui.toasts);
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-[calc(100%-2rem)] sm:w-auto items-end pointer-events-none">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto w-full sm:w-auto">
          <ToastItem toast={t} />
        </div>
      ))}
    </div>
  );
};
