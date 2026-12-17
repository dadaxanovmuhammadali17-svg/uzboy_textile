import axiosClient, { withFallback } from './axiosClient';
import { mockDb } from '../mocks/mockDb';
import { getTodayISO } from '../utils/formatters';

const enrichPayment = (payment) => {
  const customer = mockDb.customers.find((c) => c.id === payment.customerId);
  const service = mockDb.services.find((s) => s.id === payment.serviceId);
  return {
    ...payment,
    customerName: customer?.fullName || 'Noma’lum mijoz',
    orderNumber: service?.orderNumber || '—',
    clothingType: service?.clothingType || '',
    brandName: service?.brandName || '',
  };
};

export const paymentApi = {
  getAll: (params = {}) =>
    withFallback(
      () => axiosClient.get('/payments', { params }),
      () => {
        let list = mockDb.payments.map(enrichPayment);
        if (params.search) {
          const q = params.search.toLowerCase().trim();
          list = list.filter(
            (p) =>
              p.paymentNumber.toLowerCase().includes(q) ||
              p.customerName.toLowerCase().includes(q) ||
              p.orderNumber.toLowerCase().includes(q)
          );
        }
        if (params.method && params.method !== 'barchasi') {
          list = list.filter((p) => p.method === params.method);
        }
        if (params.dateFrom) {
          list = list.filter((p) => p.date >= params.dateFrom);
        }
        if (params.dateTo) {
          list = list.filter((p) => p.date <= params.dateTo);
        }
        list.sort((a, b) => b.id - a.id);
        return { items: list, total: list.length };
      }
    ),

  create: (data) =>
    withFallback(
      () => axiosClient.post('/payments', data),
      () => {
        const serviceIdx = mockDb.services.findIndex(
          (s) => s.id === Number(data.serviceId)
        );
        if (serviceIdx === -1) throw new Error('Xizmat buyurtmasi topilmadi.');
        const service = mockDb.services[serviceIdx];
        const amount = Number(data.amount) || 0;
        if (amount <= 0) throw new Error('To‘lov summasi 0 dan katta bo‘lishi kerak.');
        if (amount > service.remainingDebt) {
          throw new Error('To‘lov summasi qolgan qarzdan oshib ketmasligi kerak.');
        }

        const nextId = Math.max(0, ...mockDb.payments.map((p) => p.id)) + 1;
        const paymentNumber = `TL-2026-${String(nextId).padStart(3, '0')}`;
        const created = {
          id: nextId,
          paymentNumber,
          customerId: service.customerId,
          serviceId: service.id,
          amount,
          method: data.method,
          date: data.date || getTodayISO(),
          createdAt: new Date().toISOString(),
          receivedBy: data.receivedBy || 'Joriy admin',
        };
        mockDb.payments.push(created);

        // Buyurtma to'langan summasini yangilash
        service.paidAmount += amount;
        service.remainingDebt = Math.max(0, service.totalAmount - service.paidAmount);

        // Kassaga ta'sir: faqat Naqd pul jismoniy kassa qoldig'ini oshiradi!
        const shift = mockDb.cashRegister.currentShift;
        if (shift && shift.status === 'ochiq') {
          if (data.method === 'naqd') {
            shift.cashIn += amount;
            shift.expectedCashBalance += amount;
          } else if (data.method === 'plastik_karta') {
            shift.cardIn += amount;
          } else if (data.method === 'bank_otkazmasi') {
            shift.bankIn += amount;
          }
        }

        mockDb.activityLogs.unshift({
          id: Date.now(),
          user: created.receivedBy,
          role: 'Admin',
          action: `To‘lov qabul qildi (${paymentNumber} — ${amount.toLocaleString('ru-RU')} so‘m)`,
          module: 'To‘lovlar',
          createdAt: new Date().toISOString(),
        });

        return enrichPayment(created);
      }
    ),
};
