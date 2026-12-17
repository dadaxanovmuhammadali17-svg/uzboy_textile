import axiosClient, { withFallback } from './axiosClient';
import { mockDb } from '../mocks/mockDb';
import { getTodayISO } from '../utils/formatters';

const enrichCustomer = (customer) => {
  const orders = mockDb.services.filter((s) => s.customerId === customer.id);
  const payments = mockDb.payments.filter((p) => p.customerId === customer.id);
  const validOrders = orders.filter((o) => o.status !== 'bekor_qilindi');
  const totalAmount = validOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const remainingDebt = validOrders.reduce((sum, o) => sum + o.remainingDebt, 0);

  return {
    ...customer,
    ordersCount: orders.length,
    totalAmount,
    totalPaid,
    remainingDebt,
  };
};

export const customerApi = {
  getAll: (params = {}) =>
    withFallback(
      () => axiosClient.get('/customers', { params }),
      () => {
        let list = mockDb.customers.map(enrichCustomer);
        if (params.search) {
          const q = params.search.toLowerCase().trim();
          list = list.filter(
            (c) =>
              c.fullName.toLowerCase().includes(q) ||
              c.phone.toLowerCase().includes(q) ||
              (c.companyName && c.companyName.toLowerCase().includes(q))
          );
        }
        if (params.status && params.status !== 'barchasi') {
          list = list.filter((c) => c.status === params.status);
        }
        if (params.debtOnly) {
          list = list.filter((c) => c.remainingDebt > 0);
        }
        if (params.sortBy === 'debt_desc') {
          list.sort((a, b) => b.remainingDebt - a.remainingDebt);
        } else if (params.sortBy === 'name_asc') {
          list.sort((a, b) => a.fullName.localeCompare(b.fullName));
        } else {
          list.sort((a, b) => b.id - a.id);
        }
        return { items: list, total: list.length };
      }
    ),

  getById: (id) =>
    withFallback(
      () => axiosClient.get(`/customers/${id}`),
      () => {
        const customer = mockDb.customers.find((c) => c.id === Number(id));
        if (!customer) throw new Error('Mijoz topilmadi.');
        const enriched = enrichCustomer(customer);
        const orders = mockDb.services
          .filter((s) => s.customerId === Number(id))
          .sort((a, b) => b.id - a.id);
        const payments = mockDb.payments
          .filter((p) => p.customerId === Number(id))
          .map((p) => ({
            ...p,
            orderNumber:
              mockDb.services.find((s) => s.id === p.serviceId)?.orderNumber || '—',
          }))
          .sort((a, b) => b.id - a.id);
        return { ...enriched, orders, payments };
      }
    ),

  create: (data) =>
    withFallback(
      () => axiosClient.post('/customers', data),
      () => {
        const nextId = Math.max(0, ...mockDb.customers.map((c) => c.id)) + 1;
        const created = {
          id: nextId,
          fullName: data.fullName,
          phone: data.phone,
          companyName: data.companyName || '',
          address: data.address || '',
          note: data.note || '',
          status: 'faol',
          createdAt: getTodayISO(),
        };
        mockDb.customers.unshift(created);
        mockDb.activityLogs.unshift({
          id: Date.now(),
          user: 'Joriy admin',
          role: 'Admin',
          action: `Yangi mijoz qo‘shdi (${created.fullName})`,
          module: 'Mijozlar',
          createdAt: new Date().toISOString(),
        });
        return enrichCustomer(created);
      }
    ),

  update: (id, data) =>
    withFallback(
      () => axiosClient.put(`/customers/${id}`, data),
      () => {
        const idx = mockDb.customers.findIndex((c) => c.id === Number(id));
        if (idx === -1) throw new Error('Mijoz topilmadi.');
        mockDb.customers[idx] = { ...mockDb.customers[idx], ...data };
        return enrichCustomer(mockDb.customers[idx]);
      }
    ),

  toggleStatus: (id) =>
    withFallback(
      () => axiosClient.patch(`/customers/${id}/toggle-status`),
      () => {
        const idx = mockDb.customers.findIndex((c) => c.id === Number(id));
        if (idx === -1) throw new Error('Mijoz topilmadi.');
        const nextStatus = mockDb.customers[idx].status === 'faol' ? 'nofaol' : 'faol';
        mockDb.customers[idx].status = nextStatus;
        return enrichCustomer(mockDb.customers[idx]);
      }
    ),
};
