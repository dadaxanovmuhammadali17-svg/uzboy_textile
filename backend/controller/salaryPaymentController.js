const { Op } = require("sequelize");
const {
  sequelize,
  Employee,
  SalaryPayment,
  SalaryRequest,
  CashSession,
  User,
} = require("../models");
const { validateSalaryPayment } = require("../validations/salaryValidation");
const {
  PAYMENT_METHOD_MAP,
  SALARY_PAYMENT_TYPE_MAP,
  normalizeEnum,
  getCurrentMonthISO,
  getTodayISO,
  parseMonthParam,
  logActivity,
} = require("../utils/helpers");
const { calculateAndSyncEmployeeSalary } = require("../utils/salaryCalculator");

const formatSalaryPayment = (p) => {
  const plain = p.toJSON ? p.toJSON() : { ...p };
  return {
    ...plain,
    employeeName: plain.employee ? plain.employee.fullName : "Noma’lum",
    method: plain.paymentMethod,
    type: plain.paymentType,
    date: plain.paymentDate,
    note: plain.notes || "",
    approvedBy: plain.creator ? plain.creator.fullName : "Admin",
  };
};

exports.getSalaryPayments = async (req, res) => {
  try {
    const { employeeId, paymentType, dateFrom, dateTo } = req.query;
    const where = { isReversed: false };

    if (employeeId && employeeId !== "barchasi") {
      where.employeeId = Number(employeeId);
    }
    if (paymentType && paymentType !== "barchasi") {
      where.paymentType = normalizeEnum(SALARY_PAYMENT_TYPE_MAP, paymentType);
    }
    if (dateFrom || dateTo) {
      where.paymentDate = {};
      if (dateFrom) where.paymentDate[Op.gte] = dateFrom;
      if (dateTo) where.paymentDate[Op.lte] = dateTo;
    }

    const payments = await SalaryPayment.findAll({
      where,
      include: [
        { model: Employee, as: "employee", attributes: ["id", "fullName", "position"] },
        { model: User, as: "creator", attributes: ["id", "fullName"] },
      ],
      order: [["paymentDate", "DESC"], ["id", "DESC"]],
    });

    return res.status(200).send({
      items: payments.map(formatSalaryPayment),
      total: payments.length,
    });
  } catch (err) {
    return res.status(500).send({ message: "Ish haqi to‘lovlarini olishda xatolik yuz berdi." });
  }
};

exports.getSalaryPaymentById = async (req, res) => {
  try {
    const payment = await SalaryPayment.findByPk(req.params.id, {
      include: [
        { model: Employee, as: "employee", attributes: ["id", "fullName", "position"] },
        { model: User, as: "creator", attributes: ["id", "fullName"] },
      ],
    });
    if (!payment) {
      return res.status(404).send({ message: "Ish haqi to‘lovi topilmadi." });
    }
    return res.status(200).send(formatSalaryPayment(payment));
  } catch (err) {
    return res.status(500).send({ message: "To‘lovni olishda xatolik yuz berdi." });
  }
};

exports.createSalaryPayment = async (req, res) => {
  try {
    const { error, value } = validateSalaryPayment(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const paymentDate = value.paymentDate || value.date || getTodayISO();
    const targetMonth = parseMonthParam(value.month || paymentDate.slice(0, 7)).monthStr;
    const paymentMethod = normalizeEnum(
      PAYMENT_METHOD_MAP,
      value.paymentMethod || value.method || "naqd"
    );
    const requestedType = normalizeEnum(
      SALARY_PAYMENT_TYPE_MAP,
      value.paymentType || value.type || "haftalik"
    );
    const notes = value.notes !== undefined ? value.notes || "" : value.note || "";
    const amount = Number(value.amount);

    const result = await sequelize.transaction(async (t) => {
      const employee = await Employee.findByPk(value.employeeId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!employee) {
        return { status: 404, message: "Xodim topilmadi." };
      }

      const calc = await calculateAndSyncEmployeeSalary(employee, targetMonth, t);

      if (amount > calc.remainingSalary && !value.forceAsRequest) {
        const advanceAmount = Number((amount - calc.remainingSalary).toFixed(2));
        const request = await SalaryRequest.create(
          {
            employeeId: employee.id,
            month: targetMonth,
            requestedAmount: amount,
            earnedSalary: calc.earnedSalary,
            previouslyPaid: calc.previouslyPaid,
            availableBalance: calc.remainingSalary,
            advanceAmount,
            reason: notes || "Ishlab topilgan summadan ortiq to‘lov so‘rovi",
            requestDate: getTodayISO(),
            status: "kutilmoqda",
          },
          { transaction: t }
        );

        await logActivity(
          {
            user: req.user,
            action: `Qo‘shimcha pul so‘rovi yaratdi (${employee.fullName} — ${amount.toLocaleString("ru-RU")} so‘m)`,
            module: "Qo‘shimcha pul so‘rovlari",
          },
          t
        );

        return { requiresApproval: true, request };
      }

      const finalType =
        amount > calc.remainingSalary ? "avans" : requestedType;

      const payment = await SalaryPayment.create(
        {
          employeeId: employee.id,
          amount,
          paymentMethod,
          paymentDate,
          paymentType: finalType,
          notes: notes || "Ish haqi to‘lovi",
          createdBy: req.user.id,
        },
        { transaction: t }
      );

      await calculateAndSyncEmployeeSalary(employee, targetMonth, t);

      if (paymentMethod === "naqd") {
        const openSession = await CashSession.findOne({
          where: { status: "ochiq" },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (openSession) {
          await openSession.update(
            {
              cashOut: Number((Number(openSession.cashOut) + amount).toFixed(2)),
              expectedBalance: Number((Number(openSession.expectedBalance) - amount).toFixed(2)),
            },
            { transaction: t }
          );
        }
      }

      await logActivity(
        {
          user: req.user,
          action: `Ish haqi to‘lovini tasdiqladi (${employee.fullName} — ${amount.toLocaleString("ru-RU")} so‘m)`,
          module: "Ish haqi",
        },
        t
      );

      return { requiresApproval: false, paymentId: payment.id };
    });

    if (result.status) {
      return res.status(result.status).send({ message: result.message });
    }

    if (result.requiresApproval) {
      return res.status(201).send(result);
    }

    const full = await SalaryPayment.findByPk(result.paymentId, {
      include: [
        { model: Employee, as: "employee", attributes: ["id", "fullName", "position"] },
        { model: User, as: "creator", attributes: ["id", "fullName"] },
      ],
    });

    return res.status(201).send({
      requiresApproval: false,
      payment: formatSalaryPayment(full),
    });
  } catch (err) {
    return res.status(500).send({ message: "Ish haqi to‘lovini bajarishda xatolik yuz berdi." });
  }
};

exports.reverseSalaryPayment = async (req, res) => {
  try {
    const reason = (req.body && req.body.reason) || "Admin tomonidan bekor qilindi";

    const result = await sequelize.transaction(async (t) => {
      const payment = await SalaryPayment.findByPk(req.params.id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!payment) {
        return { status: 404, message: "Ish haqi to‘lovi topilmadi." };
      }
      if (payment.isReversed) {
        return { status: 400, message: "Ushbu to‘lov allaqachon bekor qilingan." };
      }

      await payment.update(
        {
          isReversed: true,
          reversedAt: new Date(),
          reversedBy: req.user.id,
          reversalReason: reason,
        },
        { transaction: t }
      );

      const employee = await Employee.findByPk(payment.employeeId, { transaction: t });
      if (employee) {
        await calculateAndSyncEmployeeSalary(
          employee,
          String(payment.paymentDate).slice(0, 7),
          t
        );
      }

      if (payment.paymentMethod === "naqd") {
        const openSession = await CashSession.findOne({
          where: { status: "ochiq" },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (openSession && new Date(payment.createdAt) >= new Date(openSession.openedAt)) {
          const amt = Number(payment.amount);
          await openSession.update(
            {
              cashOut: Number(Math.max(0, Number(openSession.cashOut) - amt).toFixed(2)),
              expectedBalance: Number((Number(openSession.expectedBalance) + amt).toFixed(2)),
            },
            { transaction: t }
          );
        }
      }

      await logActivity(
        {
          user: req.user,
          action: `Ish haqi to‘lovini bekor qildi (#${payment.id} — ${Number(payment.amount).toLocaleString("ru-RU")} so‘m)`,
          module: "Ish haqi",
          description: reason,
        },
        t
      );

      return { payment };
    });

    if (result.status) {
      return res.status(result.status).send({ message: result.message });
    }

    return res.status(200).send({
      message: "Ish haqi to‘lovi bekor qilindi.",
      payment: formatSalaryPayment(result.payment),
    });
  } catch (err) {
    return res.status(500).send({ message: "To‘lovni bekor qilishda xatolik yuz berdi." });
  }
};
