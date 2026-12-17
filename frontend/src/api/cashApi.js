import axiosClient, { withFallback } from './axiosClient';
import { mockDb } from '../mocks/mockDb';
import { getTodayISO } from '../utils/formatters';

export const cashApi = {
  getState: () =>
    withFallback(
      () => axiosClient.get('/cash'),
      () => ({
        currentShift: mockDb.cashRegister.currentShift,
        history: mockDb.cashRegister.history,
      })
    ),

  openShift: (data) =>
    withFallback(
      () => axiosClient.post('/cash/open', data),
      () => {
        if (mockDb.cashRegister.currentShift?.status === 'ochiq') {
          throw new Error('Kassa smenasi allaqachon ochilgan.');
        }
        const openingBalance = Number(data.openingBalance) || 0;
        const nextId =
          Math.max(0, ...mockDb.cashRegister.history.map((h) => h.id)) + 1;
        mockDb.cashRegister.currentShift = {
          id: nextId,
          date: getTodayISO(),
          status: 'ochiq',
          openedAt: new Date().toISOString(),
          openedBy: 'Joriy admin',
          openingBalance,
          cashIn: 0,
          cashOut: 0,
          cardIn: 0,
          bankIn: 0,
          expectedCashBalance: openingBalance,
          actualCashBalance: null,
          discrepancy: null,
          closedAt: null,
          closedBy: null,
        };
        return mockDb.cashRegister.currentShift;
      }
    ),

  closeShift: (data) =>
    withFallback(
      () => axiosClient.post('/cash/close', data),
      () => {
        const shift = mockDb.cashRegister.currentShift;
        if (!shift || shift.status !== 'ochiq') {
          throw new Error('Ochiq kassa smenasi topilmadi.');
        }
        const actualCashBalance = Number(data.actualCashBalance) || 0;
        const discrepancy = actualCashBalance - shift.expectedCashBalance;
        const closedShift = {
          ...shift,
          status: 'yopiq',
          actualCashBalance,
          discrepancy,
          closedAt: new Date().toISOString(),
          closedBy: 'Joriy admin',
          note: data.note || '',
        };
        mockDb.cashRegister.history.unshift(closedShift);
        mockDb.cashRegister.currentShift = null;
        return closedShift;
      }
    ),
};
