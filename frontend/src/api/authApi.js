import axiosClient from './axiosClient';
import { mockDb } from '../mocks/mockDb';

export const authApi = {
  login: async ({ username, password }) => {
    try {
      const response = await axiosClient.post('/auth/login', { username, password });
      return { ...response, isMockMode: false };
    } catch (error) {
      const isNetworkError = !error.response || error.code === 'ERR_NETWORK';
      if (isNetworkError) {
        const err = new Error(
          'Backend serveriga ulanib bo‘lmadi. Server ishlayotganini tekshiring yoki namuna rejimidan foydalaning.'
        );
        err.isNetworkError = true;
        throw err;
      }
      const message =
        error?.response?.data?.message ||
        'Foydalanuvchi nomi yoki parol noto‘g‘ri kiritildi.';
      throw new Error(message);
    }
  },

  loginMockDemo: async (role = 'SuperAdmin') => {
    const user =
      mockDb.users.find((u) => u.role === role && u.status === 'faol') ||
      mockDb.users[0];
    return {
      token: 'demo-vaqtinchalik-sessiya-tokeni',
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
        permissions: user.permissions,
      },
      isMockMode: true,
    };
  },

  forgotPassword: async ({ username, phone }) => {
    try {
      return await axiosClient.post('/auth/forgot-password', { username, phone });
    } catch (error) {
      const isNetworkError = !error.response || error.code === 'ERR_NETWORK';
      if (isNetworkError) {
        return {
          message:
            'Parolni tiklash so‘rovi qabul qilindi. SuperAdmin tez orada yangi parol taqdim etadi.',
        };
      }
      throw new Error(
        error?.response?.data?.message || 'So‘rovni yuborishda xatolik yuz berdi.'
      );
    }
  },

  getProfile: async () => {
    return axiosClient.get('/auth/me');
  },

  logout: async () => {
    try {
      await axiosClient.post('/auth/logout');
    } catch {
      // Token mahalliy xotiradan tozalanadi
    }
  },
};
