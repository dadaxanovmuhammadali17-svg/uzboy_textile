import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, User, Sparkles, KeyRound } from 'lucide-react';
import { authApi } from '../api/authApi';
import { loginSuccess } from '../store/slices/authSlice';
import { showToast } from '../store/slices/uiSlice';
import { Modal } from '../components/ui/Modal';

export const LoginPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDemoFallback, setShowDemoFallback] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotForm, setForgotForm] = useState({ username: '', phone: '' });
  const [forgotLoading, setForgotLoading] = useState(false);

  if (isAuthenticated) {
    const from = location.state?.from?.pathname || '/';
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Foydalanuvchi nomi va parolni kiriting.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.login({ username: username.trim(), password });
      dispatch(loginSuccess(res));
      showToast(dispatch, {
        type: 'success',
        title: 'Xush kelibsiz!',
        message: `${res.user?.fullName || username} tizimga muvaffaqiyatli kirdi.`,
      });
      navigate('/');
    } catch (err) {
      setError(err.message || 'Kirishda xatolik yuz berdi.');
      if (err.isNetworkError) {
        setShowDemoFallback(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (role) => {
    setLoading(true);
    try {
      const res = await authApi.loginMockDemo(role);
      dispatch(loginSuccess(res));
      showToast(dispatch, {
        type: 'warning',
        title: 'Namuna rejim faollashtirildi',
        message: `${res.user.fullName} (${res.user.role}) sifatida kirildi.`,
      });
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotLoading(true);
    try {
      const res = await authApi.forgotPassword(forgotForm);
      showToast(dispatch, {
        type: 'success',
        title: 'So‘rov yuborildi',
        message: res.message,
      });
      setForgotOpen(false);
      setForgotForm({ username: '', phone: '' });
    } catch (err) {
      showToast(dispatch, {
        type: 'error',
        title: 'Xatolik',
        message: err.message,
      });
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0D12] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#171B25] border border-[#252B38] rounded-2xl p-6 sm:p-8 shadow-2xl">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 mx-auto flex items-center justify-center text-xl font-bold text-white shadow-lg shadow-indigo-500/25">
            U
          </div>
          <h1 className="mt-4 text-xl font-semibold text-white">Uzboy Textile</h1>
          <p className="mt-1 text-sm text-slate-400">
            Tikuv va kashta sexi boshqaruv tizimi
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Foydalanuvchi nomi
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masalan: sardor_boshliq"
                className="w-full bg-[#11141C] border border-[#252B38] rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-slate-300">Parol</label>
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-xs text-indigo-400 hover:text-indigo-300"
              >
                Parolni unutdingizmi?
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#11141C] border border-[#252B38] rounded-xl pl-9 pr-10 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                aria-label="Parolni ko‘rsatish"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors disabled:opacity-60"
          >
            {loading ? 'Tekshirilmoqda...' : 'Tizimga kirish'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#252B38]">
          <p className="text-xs text-slate-400 text-center mb-3">
            {showDemoFallback
              ? 'Backend ulanmagan — namuna rejimda davom eting:'
              : 'Namuna rejimda tezkor kirish:'}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleDemoLogin('SuperAdmin')}
              disabled={loading}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#252B38] bg-[#11141C] hover:border-indigo-500/50 text-xs font-medium text-slate-200 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              SuperAdmin
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin('Admin')}
              disabled={loading}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#252B38] bg-[#11141C] hover:border-indigo-500/50 text-xs font-medium text-slate-200 transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
              Admin
            </button>
          </div>
        </div>
      </div>

      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Parolni tiklash"
        subtitle="SuperAdmin sizga yangi parol taqdim etadi."
        size="sm"
      >
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Foydalanuvchi nomi
            </label>
            <input
              type="text"
              required
              value={forgotForm.username}
              onChange={(e) =>
                setForgotForm((prev) => ({ ...prev, username: e.target.value }))
              }
              className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Telefon raqami
            </label>
            <input
              type="text"
              required
              placeholder="+998 90 123 45 67"
              value={forgotForm.phone}
              onChange={(e) =>
                setForgotForm((prev) => ({ ...prev, phone: e.target.value }))
              }
              className="w-full bg-[#11141C] border border-[#252B38] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="px-4 py-2 text-sm rounded-lg border border-[#252B38] text-slate-300"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={forgotLoading}
              className="px-4 py-2 text-sm rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium disabled:opacity-60"
            >
              {forgotLoading ? 'Yuborilmoqda...' : 'So‘rov yuborish'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
