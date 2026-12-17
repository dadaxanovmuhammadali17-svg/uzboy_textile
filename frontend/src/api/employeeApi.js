import axiosClient, { withFallback } from './axiosClient';
import { mockDb, computeMockEmployeeSalary } from '../mocks/mockDb';

export const employeeApi = {
  getAll: (params = {}) =>
    withFallback(
      () => axiosClient.get('/employees', { params }),
      () => {
        let list = [...mockDb.employees];
        if (params.search) {
          const q = params.search.toLowerCase().trim();
          list = list.filter(
            (e) =>
              e.fullName.toLowerCase().includes(q) ||
              e.phone.toLowerCase().includes(q) ||
              e.position.toLowerCase().includes(q)
          );
        }
        if (params.status && params.status !== 'barchasi') {
          list = list.filter((e) => e.status === params.status);
        }
        return {
          items: list.map((e) => ({
            ...e,
            currentSalarySummary: computeMockEmployeeSalary(e),
          })),
          total: list.length,
        };
      }
    ),

  getById: (id) =>
    withFallback(
      () => axiosClient.get(`/employees/${id}`),
      () => {
        const emp = mockDb.employees.find((e) => e.id === Number(id));
        if (!emp) throw new Error('Xodim topilmadi.');
        const attendanceHistory = mockDb.attendance
          .filter((a) => a.employeeId === emp.id)
          .sort((a, b) => b.date.localeCompare(a.date));
        const paymentHistory = mockDb.salaryPayments
          .filter((p) => p.employeeId === emp.id)
          .sort((a, b) => b.date.localeCompare(a.date));
        const salarySummary = computeMockEmployeeSalary(emp);
        return {
          ...emp,
          salarySummary,
          attendanceHistory,
          paymentHistory,
        };
      }
    ),

  create: (data) =>
    withFallback(
      () => axiosClient.post('/employees', data),
      () => {
        const nextId = Math.max(0, ...mockDb.employees.map((e) => e.id)) + 1;
        const created = {
          id: nextId,
          fullName: data.fullName,
          phone: data.phone,
          position: data.position,
          hireDate: data.hireDate,
          monthlySalary: Number(data.monthlySalary) || 0,
          status: data.status || 'faol',
          receivedThisMonth: 0,
          advanceDebt: 0,
        };
        mockDb.employees.push(created);
        return created;
      }
    ),

  update: (id, data) =>
    withFallback(
      () => axiosClient.put(`/employees/${id}`, data),
      () => {
        const idx = mockDb.employees.findIndex((e) => e.id === Number(id));
        if (idx === -1) throw new Error('Xodim topilmadi.');
        mockDb.employees[idx] = {
          ...mockDb.employees[idx],
          ...data,
          monthlySalary: Number(data.monthlySalary ?? mockDb.employees[idx].monthlySalary),
        };
        return mockDb.employees[idx];
      }
    ),
};
