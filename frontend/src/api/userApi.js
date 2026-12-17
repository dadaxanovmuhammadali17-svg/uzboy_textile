import axiosClient, { withFallback } from './axiosClient';
import { mockDb } from '../mocks/mockDb';

export const userApi = {
  getAll: () =>
    withFallback(
      () => axiosClient.get('/users'),
      () => ({ items: [...mockDb.users] })
    ),

  create: (data) =>
    withFallback(
      () => axiosClient.post('/users', data),
      () => {
        const nextId = Math.max(0, ...mockDb.users.map((u) => u.id)) + 1;
        const created = {
          id: nextId,
          username: data.username,
          fullName: data.fullName,
          phone: data.phone,
          role: data.role || 'Admin',
          status: 'faol',
          lastLoginAt: null,
          createdAt: new Date().toISOString(),
          permissions: data.permissions || ['customers', 'services', 'payments'],
        };
        mockDb.users.push(created);
        return created;
      }
    ),

  update: (id, data) =>
    withFallback(
      () => axiosClient.put(`/users/${id}`, data),
      () => {
        const idx = mockDb.users.findIndex((u) => u.id === Number(id));
        if (idx === -1) throw new Error('Foydalanuvchi topilmadi.');
        mockDb.users[idx] = { ...mockDb.users[idx], ...data };
        return mockDb.users[idx];
      }
    ),

  toggleStatus: (id) =>
    withFallback(
      () => axiosClient.patch(`/users/${id}/toggle-status`),
      () => {
        const idx = mockDb.users.findIndex((u) => u.id === Number(id));
        if (idx === -1) throw new Error('Foydalanuvchi topilmadi.');
        mockDb.users[idx].status =
          mockDb.users[idx].status === 'faol' ? 'nofaol' : 'faol';
        return mockDb.users[idx];
      }
    ),
};
