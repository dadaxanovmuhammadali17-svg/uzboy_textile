import axiosClient, { withFallback } from './axiosClient';
import { mockDb, computeMockEmployeeSalary } from '../mocks/mockDb';

export const reportApi = {
  getReports: (params = {}) =>
    withFallback(
      () => axiosClient.get('/reports', { params }),
      () => {
        const { dateFrom, dateTo } = params;
        const inRange = (dateStr) => {
          if (!dateStr) return true;
          if (dateFrom && dateStr < dateFrom) return false;
          if (dateTo && dateStr > dateTo) return false;
          return true;
        };

        const payments = mockDb.payments.filter((p) => inRange(p.date));
        const services = mockDb.services.filter((s) => inRange(s.createdAt));
        const expenses = mockDb.expenses.filter((e) => inRange(e.date));
        const attendance = mockDb.attendance.filter((a) => inRange(a.date));

        const debtorCustomers = mockDb.customers
          .map((c) => {
            const orders = mockDb.services.filter(
              (s) => s.customerId === c.id && s.status !== 'bekor_qilindi'
            );
            const totalAmount = orders.reduce((sum, o) => sum + o.totalAmount, 0);
            const paidAmount = orders.reduce((sum, o) => sum + o.paidAmount, 0);
            const remainingDebt = orders.reduce((sum, o) => sum + o.remainingDebt, 0);
            return {
              id: c.id,
              fullName: c.fullName,
              phone: c.phone,
              companyName: c.companyName,
              ordersCount: orders.length,
              totalAmount,
              paidAmount,
              remainingDebt,
            };
          })
          .filter((c) => c.remainingDebt > 0)
          .sort((a, b) => b.remainingDebt - a.remainingDebt);

        const employeeSalaries = mockDb.employees.map((e) =>
          computeMockEmployeeSalary(e)
        );

        const employeeAttendance = mockDb.employees.map((e) => {
          const recs = attendance.filter((a) => a.employeeId === e.id);
          return {
            employeeId: e.id,
            fullName: e.fullName,
            position: e.position,
            worked: recs.filter((r) => r.status === 'keldi').length,
            late: recs.filter((r) => r.status === 'kechikdi').length,
            halfDay: recs.filter((r) => r.status === 'yarim_kun').length,
            absent: recs.filter((r) => r.status === 'kelmadi').length,
          };
        });

        const totalIncome = payments.reduce((sum, p) => sum + p.amount, 0);
        const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
        const netProfit = totalIncome - totalExpense;

        return {
          summary: {
            totalIncome,
            totalExpense,
            netProfit,
            totalOrders: services.length,
            totalDebt: debtorCustomers.reduce((s, d) => s + d.remainingDebt, 0),
          },
          dailySales: [
            { sana: '10.12.2026', tushum: 980000, xarajat: 410000 },
            { sana: '11.12.2026', tushum: 2100000, xarajat: 650000 },
            { sana: '12.12.2026', tushum: 1200000, xarajat: 280000 },
            { sana: '13.12.2026', tushum: 1750000, xarajat: 540000 },
            { sana: '14.12.2026', tushum: 2150000, xarajat: 500000 },
            { sana: '15.12.2026', tushum: 1900000, xarajat: 500000 },
          ],
          weeklySales: [
            { hafta: '1-hafta', tushum: 4800000, xarajat: 2900000 },
            { hafta: '2-hafta', tushum: 6200000, xarajat: 3400000 },
            { hafta: '3-hafta', tushum: 5900000, xarajat: 3100000 },
            { hafta: '4-hafta', tushum: 7450000, xarajat: 3800000 },
          ],
          monthlySales: [
            { oy: 'Sentabr', tushum: 19800000, xarajat: 12100000 },
            { oy: 'Oktabr', tushum: 24600000, xarajat: 14500000 },
            { oy: 'Noyabr', tushum: 26900000, xarajat: 15200000 },
            { oy: 'Dekabr', tushum: 28400000, xarajat: 14900000 },
          ],
          debtorCustomers,
          services: services.map((s) => ({
            ...s,
            customerName:
              mockDb.customers.find((c) => c.id === s.customerId)?.fullName || '—',
          })),
          payments: payments.map((p) => ({
            ...p,
            customerName:
              mockDb.customers.find((c) => c.id === p.customerId)?.fullName || '—',
            orderNumber:
              mockDb.services.find((s) => s.id === p.serviceId)?.orderNumber || '—',
          })),
          expenses,
          employeeAttendance,
          employeeSalaries,
          cashHistory: mockDb.cashRegister.history,
        };
      }
    ),

  exportReport: (params = {}) =>
    withFallback(
      () => axiosClient.get('/reports/export', { params, responseType: 'blob' }),
      () => {
        throw new Error(
          'Backend eksport xizmati hali ulanmagan. Ma’lumotlarni jadval ko‘rinishida ko‘rishingiz mumkin.'
        );
      }
    ),
};
