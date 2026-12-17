import axiosClient, { withFallback } from './axiosClient';
import { mockDb } from '../mocks/mockDb';
import { getTodayISO, isOverdue } from '../utils/formatters';

const enrichService = (service) => {
  const customer = mockDb.customers.find((c) => c.id === service.customerId);
  return {
    ...service,
    customerName: customer?.fullName || 'Noma’lum mijoz',
    customerPhone: customer?.phone || '',
    customerCompany: customer?.companyName || '',
    isOverdue: isOverdue(service.deadline, service.status),
  };
};

export const serviceApi = {
  getAll: (params = {}) =>
    withFallback(
      () => axiosClient.get('/services', { params }),
      () => {
        let list = mockDb.services.map(enrichService);
        if (params.search) {
          const q = params.search.toLowerCase().trim();
          list = list.filter(
            (s) =>
              s.orderNumber.toLowerCase().includes(q) ||
              s.customerName.toLowerCase().includes(q) ||
              s.clothingType.toLowerCase().includes(q) ||
              s.brandName.toLowerCase().includes(q)
          );
        }
        if (params.customerId && params.customerId !== 'barchasi') {
          list = list.filter((s) => s.customerId === Number(params.customerId));
        }
        if (params.status && params.status !== 'barchasi') {
          list = list.filter((s) => s.status === params.status);
        }
        if (params.debtOnly) {
          list = list.filter((s) => s.remainingDebt > 0 && s.status !== 'bekor_qilindi');
        }
        if (params.overdueOnly) {
          list = list.filter((s) => s.isOverdue);
        }
        if (params.dateFrom) {
          list = list.filter((s) => s.createdAt >= params.dateFrom);
        }
        if (params.dateTo) {
          list = list.filter((s) => s.createdAt <= params.dateTo);
        }
        if (params.deadlineTo) {
          list = list.filter((s) => s.deadline <= params.deadlineTo);
        }
        list.sort((a, b) => b.id - a.id);
        return { items: list, total: list.length };
      }
    ),

  getById: (id) =>
    withFallback(
      () => axiosClient.get(`/services/${id}`),
      () => {
        const service = mockDb.services.find((s) => s.id === Number(id));
        if (!service) throw new Error('Xizmat buyurtmasi topilmadi.');
        const customer = mockDb.customers.find((c) => c.id === service.customerId);
        const payments = mockDb.payments
          .filter((p) => p.serviceId === Number(id))
          .sort((a, b) => b.id - a.id);
        return {
          ...enrichService(service),
          customer,
          payments,
        };
      }
    ),

  create: (data) =>
    withFallback(
      () => axiosClient.post('/services', data),
      () => {
        const nextId = Math.max(0, ...mockDb.services.map((s) => s.id)) + 1;
        const quantity = Number(data.quantity) || 0;
        const unitPrice = Number(data.unitPrice) || 0;
        const discount = Number(data.discount) || 0;
        const totalAmount = Math.max(0, quantity * unitPrice - discount);
        const orderNumber = `XB-2026-${String(nextId).padStart(3, '0')}`;
        const created = {
          id: nextId,
          orderNumber,
          customerId: Number(data.customerId),
          clothingType: data.clothingType,
          brandName: data.brandName,
          quantity,
          unitPrice,
          discount,
          totalAmount,
          paidAmount: 0,
          remainingDebt: totalAmount,
          deadline: data.deadline,
          status: 'yangi',
          note: data.note || '',
          createdAt: getTodayISO(),
          createdBy: 'Joriy admin',
          timeline: [
            { status: 'yangi', date: new Date().toISOString(), by: 'Joriy admin' },
          ],
        };
        mockDb.services.push(created);
        mockDb.activityLogs.unshift({
          id: Date.now(),
          user: 'Joriy admin',
          role: 'Admin',
          action: `Yangi xizmat buyurtmasi ochdi (${orderNumber} — ${created.clothingType})`,
          module: 'Xizmat buyurtmalari',
          createdAt: new Date().toISOString(),
        });
        return enrichService(created);
      }
    ),

  update: (id, data) =>
    withFallback(
      () => axiosClient.put(`/services/${id}`, data),
      () => {
        const idx = mockDb.services.findIndex((s) => s.id === Number(id));
        if (idx === -1) throw new Error('Xizmat buyurtmasi topilmadi.');
        const current = mockDb.services[idx];
        const quantity = Number(data.quantity ?? current.quantity);
        const unitPrice = Number(data.unitPrice ?? current.unitPrice);
        const discount = Number(data.discount ?? current.discount);
        const totalAmount = Math.max(0, quantity * unitPrice - discount);
        const remainingDebt = Math.max(0, totalAmount - current.paidAmount);
        mockDb.services[idx] = {
          ...current,
          ...data,
          customerId: Number(data.customerId ?? current.customerId),
          quantity,
          unitPrice,
          discount,
          totalAmount,
          remainingDebt,
        };
        return enrichService(mockDb.services[idx]);
      }
    ),

  updateStatus: (id, status) =>
    withFallback(
      () => axiosClient.patch(`/services/${id}/status`, { status }),
      () => {
        const idx = mockDb.services.findIndex((s) => s.id === Number(id));
        if (idx === -1) throw new Error('Xizmat buyurtmasi topilmadi.');
        mockDb.services[idx].status = status;
        mockDb.services[idx].timeline.push({
          status,
          date: new Date().toISOString(),
          by: 'Joriy admin',
        });
        mockDb.activityLogs.unshift({
          id: Date.now(),
          user: 'Joriy admin',
          role: 'Admin',
          action: `Buyurtma holatini o‘zgartirdi (${mockDb.services[idx].orderNumber} → ${status})`,
          module: 'Xizmat buyurtmalari',
          createdAt: new Date().toISOString(),
        });
        return enrichService(mockDb.services[idx]);
      }
    ),
};
