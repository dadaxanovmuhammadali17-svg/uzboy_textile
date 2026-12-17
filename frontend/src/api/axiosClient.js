import axios from 'axios';
import { store } from '../store';
import { logout } from '../store/slices/authSlice';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
export const USE_MOCK_FALLBACK = import.meta.env.VITE_USE_MOCK_FALLBACK !== 'false';

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = store.getState().auth.token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error?.response?.status;
    if (status === 401 && !store.getState().auth.isMockMode) {
      store.dispatch(logout());
    }
    return Promise.reject(error);
  }
);

/**
 * Backend mavjud bo'lganda haqiqiy API so'rovini yuboradi.
 * Agar tarmoq xatosi bo'lsa va vaqtinchalik namuna rejimi yoqilgan bo'lsa,
 * alohida ajratilgan mockDb funksiyasidan foydalanadi.
 */
export const withFallback = async (apiCall, mockHandler) => {
  const isMockMode = store.getState().auth.isMockMode;
  if (isMockMode && mockHandler) {
    return mockHandler();
  }
  try {
    return await apiCall();
  } catch (error) {
    const isNetworkOrUnavailable = !error.response || error.code === 'ERR_NETWORK';
    if (isNetworkOrUnavailable && USE_MOCK_FALLBACK && mockHandler) {
      return mockHandler();
    }
    const serverMessage =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      (isNetworkOrUnavailable
        ? 'Server bilan aloqa o‘rnatilmadi. Internet yoki backend holatini tekshiring.'
        : 'So‘rovni bajarishda kutilmagan xatolik yuz berdi.');
    const enrichedError = new Error(serverMessage);
    enrichedError.status = error?.response?.status;
    enrichedError.original = error;
    throw enrichedError;
  }
};

export default axiosClient;
