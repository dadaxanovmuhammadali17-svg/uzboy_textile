import axiosClient, { withFallback } from './axiosClient';
import { mockDb } from '../mocks/mockDb';
import { getCurrentMonthISO } from '../utils/formatters';

export const attendanceApi = {
  getAll: (params = {}) =>
    withFallback(
      () => axiosClient.get('/attendance', { params }),
      () => {
        let list = mockDb.attendance.map((a) => {
          const emp = mockDb.employees.find((e) => e.id === a.employeeId);
          return {
            ...a,
            employeeName: emp?.fullName || 'Noma’lum xodim',
            position: emp?.position || '',
          };
        });
        if (params.employeeId && params.employeeId !== 'barchasi') {
          list = list.filter((a) => a.employeeId === Number(params.employeeId));
        }
        if (params.date) {
          list = list.filter((a) => a.date === params.date);
        }
        if (params.month) {
          list = list.filter((a) => a.date.startsWith(params.month));
        }
        if (params.status && params.status !== 'barchasi') {
          list = list.filter((a) => a.status === params.status);
        }
        list.sort((a, b) => b.date.localeCompare(a.date));

        const monthPrefix = params.month || getCurrentMonthISO();
        const statsSource = mockDb.attendance.filter((a) => {
          const matchMonth = a.date.startsWith(monthPrefix);
          const matchEmp =
            !params.employeeId ||
            params.employeeId === 'barchasi' ||
            a.employeeId === Number(params.employeeId);
          return matchMonth && matchEmp;
        });

        const stats = {
          workedDays: statsSource.filter((a) => a.status === 'keldi').length,
          absentDays: statsSource.filter((a) => a.status === 'kelmadi').length,
          lateDays: statsSource.filter((a) => a.status === 'kechikdi').length,
          halfDays: statsSource.filter((a) => a.status === 'yarim_kun').length,
        };

        return { items: list, stats };
      }
    ),

  record: (data) =>
    withFallback(
      () => axiosClient.post('/attendance', data),
      () => {
        const employeeId = Number(data.employeeId);
        const duplicate = mockDb.attendance.find(
          (a) => a.employeeId === employeeId && a.date === data.date
        );
        if (duplicate && !data.overwrite) {
          throw new Error(
            'Ushbu xodim uchun tanlangan sanada davomat allaqachon kiritilgan.'
          );
        }
        if (duplicate && data.overwrite) {
          duplicate.status = data.status;
          duplicate.note = data.note || '';
          return duplicate;
        }
        const nextId = Math.max(0, ...mockDb.attendance.map((a) => a.id)) + 1;
        const created = {
          id: nextId,
          employeeId,
          date: data.date,
          status: data.status,
          note: data.note || '',
        };
        mockDb.attendance.unshift(created);
        const emp = mockDb.employees.find((e) => e.id === employeeId);
        mockDb.activityLogs.unshift({
          id: Date.now(),
          user: 'Joriy admin',
          role: 'Admin',
          action: `Davomat belgiladi (${emp?.fullName || employeeId} — ${data.date})`,
          module: 'Davomat',
          createdAt: new Date().toISOString(),
        });
        return created;
      }
    ),

  update: (id, data) =>
    withFallback(
      () => axiosClient.put(`/attendance/${id}`, data),
      () => {
        const idx = mockDb.attendance.findIndex((a) => a.id === Number(id));
        if (idx === -1) throw new Error('Davomat yozuvi topilmadi.');
        mockDb.attendance[idx] = { ...mockDb.attendance[idx], ...data };
        return mockDb.attendance[idx];
      }
    ),
};
