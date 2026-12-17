import axiosClient, { withFallback } from './axiosClient';
import { mockDb, computeMockEmployeeSalary } from '../mocks/mockDb';
import { getCurrentMonthISO, getTodayISO } from '../utils/formatters';

export const salaryApi = {
  getMonthlyReport: (params = {}) =>
    withFallback(
      () => axiosClient.get('/salaries', { params }),
      () => {
        const month = params.month || getCurrentMonthISO();
        const items = mockDb.employees
          .filter((e) => e.status === 'faol')
          .map((e) => computeMockEmployeeSalary(e, month));
        const payments = mockDb.salaryPayments
          .map((p) => ({
            ...p,
            employeeName:
              mockDb.employees.find((e) => e.id === p.employeeId)?.fullName || 'Noma’lum',
          }))
          .sort((a, b) => b.date.localeCompare(a.date));
        return { items, payments, month };
      }
    ),

  paySalary: (data) =>
    withFallback(
      () => axiosClient.post('/salaries/pay', data),
      () => {
        const emp = mockDb.employees.find((e) => e.id === Number(data.employeeId));
        if (!emp) throw new Error('Xodim topilmadi.');
        const calc = computeMockEmployeeSalary(emp, data.month || getCurrentMonthISO());
        const amount = Number(data.amount) || 0;
        if (amount <= 0) throw new Error('Summa 0 dan katta bo‘lishi kerak.');

        // Agar ishlab topilgan qoldiqdan oshsa — qo'shimcha pul so'rovi yaratiladi
        if (amount > calc.remainingSalary && !data.forceAsRequest) {
          const advanceAmount = amount - calc.remainingSalary;
          const nextReqId = Math.max(0, ...mockDb.salaryRequests.map((r) => r.id)) + 1;
          const request = {
            id: nextReqId,
            employeeId: emp.id,
            month: data.month || getCurrentMonthISO(),
            requestedAmount: amount,
            earnedSalary: calc.earnedSalary,
            previouslyPaid: calc.previouslyPaid,
            availableBalance: calc.remainingSalary,
            advanceAmount,
            reason: data.note || 'Ishlab topilgan summadan ortiq to‘lov so‘rovi',
            requestDate: getTodayISO(),
            status: 'kutilmoqda',
            reviewedBy: null,
            reviewedAt: null,
          };
          mockDb.salaryRequests.unshift(request);
          return { requiresApproval: true, request };
        }

        emp.receivedThisMonth = (emp.receivedThisMonth || 0) + amount;
        const nextId = Math.max(0, ...mockDb.salaryPayments.map((p) => p.id)) + 1;
        const payment = {
          id: nextId,
          employeeId: emp.id,
          amount,
          type: data.type || 'haftalik',
          method: data.method || 'naqd',
          date: data.date || getTodayISO(),
          note: data.note || 'Ish haqi to‘lovi',
          approvedBy: 'Joriy admin',
        };
        mockDb.salaryPayments.unshift(payment);

        if (payment.method === 'naqd' && mockDb.cashRegister.currentShift?.status === 'ochiq') {
          mockDb.cashRegister.currentShift.cashOut += amount;
          mockDb.cashRegister.currentShift.expectedCashBalance -= amount;
        }

        mockDb.activityLogs.unshift({
          id: Date.now(),
          user: 'Joriy admin',
          role: 'Admin',
          action: `Ish haqi to‘lovini tasdiqladi (${emp.fullName} — ${amount.toLocaleString('ru-RU')} so‘m)`,
          module: 'Ish haqi',
          createdAt: new Date().toISOString(),
        });

        return { requiresApproval: false, payment };
      }
    ),

  getRequests: (params = {}) =>
    withFallback(
      () => axiosClient.get('/salaries/requests', { params }),
      () => {
        let items = mockDb.salaryRequests.map((r) => {
          const emp = mockDb.employees.find((e) => e.id === r.employeeId);
          return {
            ...r,
            employeeName: emp?.fullName || 'Noma’lum xodim',
            position: emp?.position || '',
          };
        });
        if (params.status && params.status !== 'barchasi') {
          items = items.filter((r) => r.status === params.status);
        }
        items.sort((a, b) => b.id - a.id);
        return { items };
      }
    ),

  createRequest: (data) =>
    withFallback(
      () => axiosClient.post('/salaries/requests', data),
      () => {
        const emp = mockDb.employees.find((e) => e.id === Number(data.employeeId));
        if (!emp) throw new Error('Xodim topilmadi.');
        const calc = computeMockEmployeeSalary(emp, data.month || getCurrentMonthISO());
        const requestedAmount = Number(data.requestedAmount) || 0;
        const advanceAmount = Math.max(0, requestedAmount - calc.remainingSalary);
        const nextId = Math.max(0, ...mockDb.salaryRequests.map((r) => r.id)) + 1;
        const created = {
          id: nextId,
          employeeId: emp.id,
          month: data.month || getCurrentMonthISO(),
          requestedAmount,
          earnedSalary: calc.earnedSalary,
          previouslyPaid: calc.previouslyPaid,
          availableBalance: calc.remainingSalary,
          advanceAmount,
          reason: data.reason,
          requestDate: getTodayISO(),
          status: 'kutilmoqda',
          reviewedBy: null,
          reviewedAt: null,
        };
        mockDb.salaryRequests.unshift(created);
        return created;
      }
    ),

  approveRequest: (id) =>
    withFallback(
      () => axiosClient.post(`/salaries/requests/${id}/approve`),
      () => {
        const idx = mockDb.salaryRequests.findIndex((r) => r.id === Number(id));
        if (idx === -1) throw new Error('So‘rov topilmadi.');
        const req = mockDb.salaryRequests[idx];
        if (req.status !== 'kutilmoqda') {
          throw new Error('Bu so‘rov allaqachon ko‘rib chiqilgan.');
        }
        req.status = 'tasdiqlandi';
        req.reviewedBy = 'Joriy admin';
        req.reviewedAt = new Date().toISOString();

        const emp = mockDb.employees.find((e) => e.id === req.employeeId);
        if (emp) {
          emp.receivedThisMonth = (emp.receivedThisMonth || 0) + req.requestedAmount;
          emp.advanceDebt = (emp.advanceDebt || 0) + req.advanceAmount;
        }
        mockDb.salaryPayments.unshift({
          id: Math.max(0, ...mockDb.salaryPayments.map((p) => p.id)) + 1,
          employeeId: req.employeeId,
          amount: req.requestedAmount,
          type: 'avans',
          method: 'naqd',
          date: getTodayISO(),
          note: `Tasdiqlangan qo‘shimcha pul so‘rovi: ${req.reason}`,
          approvedBy: 'Joriy admin',
        });

        if (mockDb.cashRegister.currentShift?.status === 'ochiq') {
          mockDb.cashRegister.currentShift.cashOut += req.requestedAmount;
          mockDb.cashRegister.currentShift.expectedCashBalance -= req.requestedAmount;
        }

        mockDb.activityLogs.unshift({
          id: Date.now(),
          user: 'Joriy admin',
          role: 'Admin',
          action: `Qo‘shimcha pul so‘rovini tasdiqladi (${emp?.fullName || req.employeeId} — ${req.requestedAmount.toLocaleString('ru-RU')} so‘m)`,
          module: 'Qo‘shimcha pul so‘rovlari',
          createdAt: new Date().toISOString(),
        });

        return req;
      }
    ),

  rejectRequest: (id, reason = '') =>
    withFallback(
      () => axiosClient.post(`/salaries/requests/${id}/reject`, { reason }),
      () => {
        const idx = mockDb.salaryRequests.findIndex((r) => r.id === Number(id));
        if (idx === -1) throw new Error('So‘rov topilmadi.');
        const req = mockDb.salaryRequests[idx];
        req.status = 'rad_etildi';
        req.reviewedBy = 'Joriy admin';
        req.reviewedAt = new Date().toISOString();
        return req;
      }
    ),
};
