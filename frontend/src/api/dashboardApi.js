import axiosClient, { withFallback } from './axiosClient';
import { mockDb, computeMockEmployeeSalary } from '../mocks/mockDb';
import { getTodayISO, isOverdue } from '../utils/formatters';

export const dashboardApi = {
  getOverview: () =>
    withFallback(
      () => axiosClient.get('/dashboard'),
      () => {
        const today = getTodayISO();
        // Faqat tasdiqlangan haqiqiy to'lovlar tushum sifatida hisoblanadi
        const todayPayments = mockDb.payments.filter((p) => p.date === today);
        const todayIncome = todayPayments.reduce((sum, p) => sum + p.amount, 0);

        const todayExpenses = mockDb.expenses
          .filter((e) => e.date === today)
          .reduce((sum, e) => sum + e.amount, 0);

        const cashBalance = mockDb.cashRegister.currentShift
          ? mockDb.cashRegister.currentShift.expectedCashBalance
          : mockDb.cashRegister.history[0]?.actualCashBalance || 0;

        const totalCustomers = mockDb.customers.filter((c) => c.status === 'faol').length;
        const activeOrders = mockDb.services.filter((s) =>
          ['yangi', 'jarayonda', 'tayyor'].includes(s.status)
        ).length;
        const completedOrders = mockDb.services.filter(
          (s) => s.status === 'topshirildi'
        ).length;

        const totalCustomerDebt = mockDb.services
          .filter((s) => s.status !== 'bekor_qilindi')
          .reduce((sum, s) => sum + s.remainingDebt, 0);

        const totalPayableSalary = mockDb.employees
          .filter((e) => e.status === 'faol')
          .reduce((sum, e) => sum + computeMockEmployeeSalary(e).remainingSalary, 0);

        const statusCounts = ['yangi', 'jarayonda', 'tayyor', 'topshirildi', 'bekor_qilindi'].map(
          (status) => ({
            status,
            count: mockDb.services.filter((s) => s.status === status).length,
          })
        );

        const overdueOrders = mockDb.services.filter((s) => isOverdue(s.deadline, s.status));
        const upcomingDeadlines = mockDb.services
          .filter((s) => !['topshirildi', 'bekor_qilindi'].includes(s.status))
          .sort((a, b) => a.deadline.localeCompare(b.deadline))
          .slice(0, 5)
          .map((s) => ({
            ...s,
            customerName:
              mockDb.customers.find((c) => c.id === s.customerId)?.fullName || 'Noma’lum',
          }));

        const recentOrders = [...mockDb.services]
          .slice(-5)
          .reverse()
          .map((s) => ({
            ...s,
            customerName:
              mockDb.customers.find((c) => c.id === s.customerId)?.fullName || 'Noma’lum',
          }));

        const recentPayments = [...mockDb.payments]
          .slice(-5)
          .reverse()
          .map((p) => ({
            ...p,
            customerName:
              mockDb.customers.find((c) => c.id === p.customerId)?.fullName || 'Noma’lum',
            orderNumber:
              mockDb.services.find((s) => s.id === p.serviceId)?.orderNumber || '—',
          }));

        const recentExpenses = [...mockDb.expenses].slice(-5).reverse();

        const todayAttendance = mockDb.employees
          .filter((e) => e.status === 'faol')
          .map((e) => {
            const record = mockDb.attendance.find(
              (a) => a.employeeId === e.id && a.date === today
            );
            return {
              employeeId: e.id,
              fullName: e.fullName,
              position: e.position,
              status: record ? record.status : null,
            };
          });

        const pendingRequestsCount = mockDb.salaryRequests.filter(
          (r) => r.status === 'kutilmoqda'
        ).length;

        const alerts = [];
        if (overdueOrders.length > 0) {
          alerts.push({
            id: 'overdue',
            type: 'danger',
            title: `${overdueOrders.length} ta buyurtmaning muddati o‘tgan`,
            description: 'Zudlik bilan topshirish muddatini tekshiring.',
            link: '/services',
          });
        }
        if (pendingRequestsCount > 0) {
          alerts.push({
            id: 'salary-req',
            type: 'warning',
            title: `${pendingRequestsCount} ta qo‘shimcha pul so‘rovi kutilmoqda`,
            description: 'Xodimlarning avans so‘rovlarini ko‘rib chiqing.',
            link: '/salary-requests',
          });
        }
        if (totalCustomerDebt > 0) {
          alerts.push({
            id: 'debt',
            type: 'info',
            title: 'Mijozlarda qarzdorlik mavjud',
            description: 'Qarzdor buyurtmalar bo‘yicha to‘lovlarni nazorat qiling.',
            link: '/services',
          });
        }

        return {
          stats: {
            todayIncome,
            todayExpenses,
            cashBalance,
            totalCustomers,
            activeOrders,
            completedOrders,
            totalCustomerDebt,
            totalPayableSalary,
          },
          charts: {
            dailyIncomeExpense: [
              { kun: '09.12', tushum: 1450000, xarajat: 320000 },
              { kun: '10.12', tushum: 980000, xarajat: 410000 },
              { kun: '11.12', tushum: 2100000, xarajat: 650000 },
              { kun: '12.12', tushum: 1200000, xarajat: 280000 },
              { kun: '13.12', tushum: 1750000, xarajat: 540000 },
              { kun: '14.12', tushum: 2150000, xarajat: 500000 },
              { kun: '15.12', tushum: todayIncome, xarajat: todayExpenses },
            ],
            weeklySales: [
              { hafta: '1-hafta', tushum: 4800000, buyurtmalar: 8 },
              { hafta: '2-hafta', tushum: 6200000, buyurtmalar: 11 },
              { hafta: '3-hafta', tushum: 5900000, buyurtmalar: 9 },
              { hafta: '4-hafta', tushum: 7450000, buyurtmalar: 13 },
            ],
            monthlyFinancial: [
              { oy: 'Iyul', tushum: 18500000, xarajat: 11200000 },
              { oy: 'Avgust', tushum: 21400000, xarajat: 12800000 },
              { oy: 'Sentabr', tushum: 19800000, xarajat: 12100000 },
              { oy: 'Oktabr', tushum: 24600000, xarajat: 14500000 },
              { oy: 'Noyabr', tushum: 26900000, xarajat: 15200000 },
              { oy: 'Dekabr', tushum: 28400000, xarajat: 14900000 },
            ],
            orderStatuses: statusCounts,
          },
          recentOrders,
          recentPayments,
          recentExpenses,
          upcomingDeadlines,
          todayAttendance,
          alerts,
        };
      }
    ),
};
