import axiosClient, { withFallback } from './axiosClient';
import { mockDb } from '../mocks/mockDb';
import { getTodayISO, getCurrentMonthISO } from '../utils/formatters';

export const expenseApi = {
  getAll: (params = {}) =>
    withFallback(
      () => axiosClient.get('/expenses', { params }),
      () => {
        let items = [...mockDb.expenses];
        if (params.search) {
          const q = params.search.toLowerCase().trim();
          items = items.filter(
            (e) =>
              e.recipient.toLowerCase().includes(q) ||
              e.reason.toLowerCase().includes(q) ||
              (e.note && e.note.toLowerCase().includes(q))
          );
        }
        if (params.category && params.category !== 'barchasi') {
          items = items.filter((e) => e.category === params.category);
        }
        if (params.dateFrom) {
          items = items.filter((e) => e.date >= params.dateFrom);
        }
        if (params.dateTo) {
          items = items.filter((e) => e.date <= params.dateTo);
        }
        items.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

        const today = getTodayISO();
        const currentMonth = getCurrentMonthISO();
        const dailyTotal = mockDb.expenses
          .filter((e) => e.date === today)
          .reduce((sum, e) => sum + e.amount, 0);
        const monthlyTotal = mockDb.expenses
          .filter((e) => e.date.startsWith(currentMonth))
          .reduce((sum, e) => sum + e.amount, 0);

        return { items, dailyTotal, monthlyTotal };
      }
    ),

  create: (data) =>
    withFallback(
      () => axiosClient.post('/expenses', data),
      () => {
        const amount = Number(data.amount) || 0;
        const nextId = Math.max(0, ...mockDb.expenses.map((e) => e.id)) + 1;
        const created = {
          id: nextId,
          category: data.category,
          amount,
          recipient: data.recipient,
          reason: data.reason,
          paymentMethod: data.paymentMethod,
          date: data.date || getTodayISO(),
          note: data.note || '',
          createdBy: 'Joriy admin',
        };
        mockDb.expenses.unshift(created);

        // Faqat naqd xarajat kassa naqd qoldig'ini kamaytiradi
        if (
          created.paymentMethod === 'naqd' &&
          mockDb.cashRegister.currentShift?.status === 'ochiq'
        ) {
          mockDb.cashRegister.currentShift.cashOut += amount;
          mockDb.cashRegister.currentShift.expectedCashBalance -= amount;
        }

        mockDb.activityLogs.unshift({
          id: Date.now(),
          user: 'Joriy admin',
          role: 'Admin',
          action: `Xarajat kiritdi (${created.reason} — ${amount.toLocaleString('ru-RU')} so‘m)`,
          module: 'Xarajatlar',
          createdAt: new Date().toISOString(),
        });

        return created;
      }
    ),
};
