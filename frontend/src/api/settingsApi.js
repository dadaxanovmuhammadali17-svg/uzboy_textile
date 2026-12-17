import axiosClient, { withFallback } from './axiosClient';
import { mockDb } from '../mocks/mockDb';

export const settingsApi = {
  get: () =>
    withFallback(
      () => axiosClient.get('/settings'),
      () => ({ ...mockDb.settings })
    ),

  update: (data) =>
    withFallback(
      () => axiosClient.put('/settings', data),
      () => {
        mockDb.settings = { ...mockDb.settings, ...data };
        return { ...mockDb.settings };
      }
    ),

  updateProfile: (data) =>
    withFallback(
      () => axiosClient.put('/auth/profile', data),
      () => ({ ...data })
    ),
};
