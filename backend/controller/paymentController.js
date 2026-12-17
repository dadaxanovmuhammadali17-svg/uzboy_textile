const { Op } = require("sequelize");
const {
  sequelize,
  Payment,
  Service,
  Customer,
  CashSession,
  User,
} = require("../models");
const {
  validatePayment,
  validateReversePayment,
} = require("../validations/paymentValidation");
const {
  PAYMENT_METHOD_MAP,
  normalizeEnum,
  getTodayISO,
  logActivity,
  formatPaymentResponse,
} = require("../utils/helpers");

const generatePaymentNumber = async (transaction) => {
  const year = new Date().getFullYear();
  const maxId = (await Payment.max("id", { transaction })) || 0;
  return `TL-${year}-${String(maxId + 1).padStart(3, "0")}`;
};

exports.getPayments = async (req, res) => {
  try {
    const {
      search,
      method,
      paymentMethod,
      customerId,
      serviceId,
      dateFrom,
      dateTo,
      includeReversed,
      page,
      limit,
    } = req.query;

    const where = {};
    if (includeReversed !== "true") {
      where.isReversed = false;
    }

    const selectedMethod = method || paymentMethod;
    if (selectedMethod && selectedMethod !== "barchasi") {
      where.paymentMethod = normalizeEnum(PAYMENT_METHOD_MAP, selectedMethod);
    }

    if (customerId && customerId !== "barchasi") {
      where.customerId = Number(customerId);
    }

    if (serviceId && serviceId !== "barchasi") {
      where.serviceId = Number(serviceId);
    }

    if (dateFrom || dateTo) {
      where.paymentDate = {};
      if (dateFrom) where.paymentDate[Op.gte] = dateFrom;
      if (dateTo) where.paymentDate[Op.lte] = dateTo;
    }

    const payments = await Payment.findAll({
      where,
      include: [
        { model: Customer, as: "customer" },
        { model: Service, as: "service" },
        { model: User, as: "creator", attributes: ["id", "fullName"] },
      ],
      order: [["id", "DESC"]],
    });

    let list = payments.map(formatPaymentResponse);

    if (search) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.paymentNumber.toLowerCase().includes(q) ||
          p.customerName.toLowerCase().includes(q) ||
          p.orderNumber.toLowerCase().includes(q)
      );
    }

    const total = list.length;
    if (page && limit) {
      const p = Math.max(1, Number(page));
      const l = Math.max(1, Number(limit));
      list = list.slice((p - 1) * l, p * l);
    }

    return res.status(200).send({ items: list, total });
  } catch (err) {
    return res.status(500).send({ message: "To‘lovlarni olishda xatolik yuz berdi." });
  }
};

exports.getPaymentById = async (req, res) => {
  try {
    const payment = await Payment.findByPk(req.params.id, {
      include: [
        { model: Customer, as: "customer" },
        { model: Service, as: "service" },
        { model: User, as: "creator", attributes: ["id", "fullName"] },
      ],
    });

    if (!payment) {
      return res.status(404).send({ message: "To‘lov topilmadi." });
    }

    return res.status(200).send(formatPaymentResponse(payment));
  } catch (err) {
    return res.status(500).send({ message: "To‘lov ma’lumotini olishda xatolik yuz berdi." });
  }
};

exports.createPayment = async (req, res) => {
  try {
    const { error, value } = validatePayment(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const paymentMethod = normalizeEnum(
      PAYMENT_METHOD_MAP,
      value.paymentMethod || value.method
    );
    const paymentDate = value.paymentDate || value.date || getTodayISO();
    const amount = Number(value.amount);
    const notes = value.notes !== undefined ? value.notes || "" : value.note || "";

    const result = await sequelize.transaction(async (t) => {
      if (value.idempotencyKey) {
        const existingKey = await Payment.findOne({
          where: { idempotencyKey: value.idempotencyKey },
          transaction: t,
        });
        if (existingKey) {
          return { duplicate: true, message: "Ushbu to‘lov allaqachon qayta ishlangan." };
        }
      }

      const service = await Service.findByPk(value.serviceId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!service) {
        return { status: 404, message: "Xizmat buyurtmasi topilmadi." };
      }

      if (service.status === "bekor_qilindi") {
        return {
          status: 400,
          message: "Bekor qilingan buyurtma uchun to‘lov qabul qilib bo‘lmaydi.",
        };
      }

      const remaining = Number(service.remainingAmount || 0);
      if (amount > remaining) {
        return {
          status: 400,
          message: "To‘lov summasi qolgan qarzdan oshib ketmasligi kerak.",
        };
      }

      // Duplicate submission protection within 15 seconds for identical payload
      const recentWindow = new Date(Date.now() - 15 * 1000);
      const recentDuplicate = await Payment.findOne({
        where: {
          serviceId: service.id,
          amount,
          paymentMethod,
          paymentDate,
          isReversed: false,
          createdAt: { [Op.gte]: recentWindow },
        },
        transaction: t,
      });

      if (recentDuplicate) {
        return {
          duplicate: true,
          message: "Takroriy to‘lov aniqlandi. Iltimos bir oz kuting.",
        };
      }

      const paymentNumber = await generatePaymentNumber(t);
      const payment = await Payment.create(
        {
          paymentNumber,
          customerId: service.customerId,
          serviceId: service.id,
          amount,
          paymentMethod,
          paymentDate,
          notes,
          idempotencyKey: value.idempotencyKey || null,
          createdBy: req.user.id,
        },
        { transaction: t }
      );

      const newPaidAmount = Number((Number(service.paidAmount) + amount).toFixed(2));
      const newRemaining = Number(
        Math.max(0, Number(service.totalAmount) - newPaidAmount).toFixed(2)
      );

      await service.update(
        {
          paidAmount: newPaidAmount,
          remainingAmount: newRemaining,
        },
        { transaction: t }
      );

      // Update active cash session: only physical cash changes expectedBalance!
      const openSession = await CashSession.findOne({
        where: { status: "ochiq" },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (openSession) {
        if (paymentMethod === "naqd") {
          const newCashIn = Number((Number(openSession.cashIn) + amount).toFixed(2));
          const newExpected = Number(
            (Number(openSession.expectedBalance) + amount).toFixed(2)
          );
          await openSession.update(
            { cashIn: newCashIn, expectedBalance: newExpected },
            { transaction: t }
          );
        } else if (paymentMethod === "plastik_karta") {
          await openSession.update(
            { cardIn: Number((Number(openSession.cardIn) + amount).toFixed(2)) },
            { transaction: t }
          );
        } else if (paymentMethod === "bank_otkazmasi") {
          await openSession.update(
            { bankIn: Number((Number(openSession.bankIn) + amount).toFixed(2)) },
            { transaction: t }
          );
        }
      }

      await logActivity(
        {
          user: req.user,
          action: `To‘lov qabul qildi (${paymentNumber} — ${amount.toLocaleString("ru-RU")} so‘m)`,
          module: "To‘lovlar",
        },
        t
      );

      return { payment };
    });

    if (result.duplicate) {
      return res.status(409).send({ message: result.message });
    }
    if (result.status) {
      return res.status(result.status).send({ message: result.message });
    }

    const fullPayment = await Payment.findByPk(result.payment.id, {
      include: [
        { model: Customer, as: "customer" },
        { model: Service, as: "service" },
        { model: User, as: "creator", attributes: ["id", "fullName"] },
      ],
    });

    return res.status(201).send(formatPaymentResponse(fullPayment));
  } catch (err) {
    return res.status(500).send({ message: "To‘lovni qabul qilishda xatolik yuz berdi." });
  }
};

exports.reversePayment = async (req, res) => {
  try {
    const reasonInput = req.body && req.body.reason ? req.body : { reason: "Admin tomonidan bekor qilindi" };
    const { error, value } = validateReversePayment(reasonInput);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const result = await sequelize.transaction(async (t) => {
      const payment = await Payment.findByPk(req.params.id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!payment) {
        return { status: 404, message: "To‘lov topilmadi." };
      }

      if (payment.isReversed) {
        return { status: 400, message: "Ushbu to‘lov allaqachon bekor qilingan." };
      }

      const service = await Service.findByPk(payment.serviceId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      const amount = Number(payment.amount);
      if (service) {
        const newPaid = Number(Math.max(0, Number(service.paidAmount) - amount).toFixed(2));
        const newRemaining = Number(
          Math.max(0, Number(service.totalAmount) - newPaid).toFixed(2)
        );
        await service.update(
          { paidAmount: newPaid, remainingAmount: newRemaining },
          { transaction: t }
        );
      }

      const openSession = await CashSession.findOne({
        where: { status: "ochiq" },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (openSession && new Date(payment.createdAt) >= new Date(openSession.openedAt)) {
        if (payment.paymentMethod === "naqd") {
          await openSession.update(
            {
              cashIn: Number(Math.max(0, Number(openSession.cashIn) - amount).toFixed(2)),
              expectedBalance: Number((Number(openSession.expectedBalance) - amount).toFixed(2)),
            },
            { transaction: t }
          );
        } else if (payment.paymentMethod === "plastik_karta") {
          await openSession.update(
            { cardIn: Number(Math.max(0, Number(openSession.cardIn) - amount).toFixed(2)) },
            { transaction: t }
          );
        } else if (payment.paymentMethod === "bank_otkazmasi") {
          await openSession.update(
            { bankIn: Number(Math.max(0, Number(openSession.bankIn) - amount).toFixed(2)) },
            { transaction: t }
          );
        }
      }

      await payment.update(
        {
          isReversed: true,
          reversedAt: new Date(),
          reversedBy: req.user.id,
          reversalReason: value.reason,
        },
        { transaction: t }
      );

      await logActivity(
        {
          user: req.user,
          action: `To‘lovni bekor qildi (${payment.paymentNumber} — ${amount.toLocaleString("ru-RU")} so‘m)`,
          module: "To‘lovlar",
          description: value.reason,
        },
        t
      );

      return { payment };
    });

    if (result.status) {
      return res.status(result.status).send({ message: result.message });
    }

    return res.status(200).send({
      message: "To‘lov bekor qilindi va tarix saqlandi.",
      payment: formatPaymentResponse(result.payment),
    });
  } catch (err) {
    return res.status(500).send({ message: "To‘lovni bekor qilishda xatolik yuz berdi." });
  }
};
