import axiosClient, { withFallback } from './axiosClient';
import { mockDb } from '../mocks/mockDb';

export const activityApi = {
  getAll: (params = {}) =>
    withFallback(
      () => axiosClient.get('/activity-logs', { params }),
      () => {
        let items = [...mockDb.activityLogs];
        if (params.search) {
          const q = params.search.toLowerCase().trim();
          items = items.filter(
            (l) =>
              l.user.toLowerCase().includes(q) ||
              l.action.toLowerCase().includes(q) ||
              l.module.toLowerCase().includes(q)
          );
        }
        if (params.module && params.module !== 'barchasi') {
          items = items.filter((l) => l.module === params.module);
        }
        return { items, total: items.length };
      }
    ),
};
