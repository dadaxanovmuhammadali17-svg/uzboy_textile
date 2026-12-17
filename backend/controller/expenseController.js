const { Op } = require("sequelize");
const { sequelize, Expense, CashSession, User } = require("../models");
const { validateExpense } = require("../validations/expenseValidation");
const {
  EXPENSE_CATEGORY_MAP,
  PAYMENT_METHOD_MAP,
  normalizeEnum,
  getTodayISO,
  getCurrentMonthISO,
  logActivity,
} = require("../utils/helpers");

const formatExpenseResponse = (exp) => {
  const plain = exp.toJSON ? exp.toJSON() : { ...exp };
  return {
    ...plain,
    amount: Number(plain.amount || 0),
    date: plain.expenseDate,
    note: plain.notes || "",
    createdByName: plain.creator ? plain.creator.fullName : "Admin",
    createdByDisplay: plain.creator ? plain.creator.fullName : "Admin",
  };
};

exports.getExpenses = async (req, res) => {
  try {
    const { search, category, paymentMethod, dateFrom, dateTo } = req.query;
    const where = { isCancelled: false };

    if (category && category !== "barchasi") {
      where.category = normalizeEnum(EXPENSE_CATEGORY_MAP, category);
    }

    if (paymentMethod && paymentMethod !== "barchasi") {
      where.paymentMethod = normalizeEnum(PAYMENT_METHOD_MAP, paymentMethod);
    }

    if (dateFrom || dateTo) {
      where.expenseDate = {};
      if (dateFrom) where.expenseDate[Op.gte] = dateFrom;
      if (dateTo) where.expenseDate[Op.lte] = dateTo;
    }

    if (search) {
      const q = search.trim();
      where[Op.or] = [
        { recipient: { [Op.iLike]: `%${q}%` } },
        { reason: { [Op.iLike]: `%${q}%` } },
        { notes: { [Op.iLike]: `%${q}%` } },
      ];
    }

    const expenses = await Expense.findAll({
      where,
      include: [{ model: User, as: "creator", attributes: ["id", "fullName"] }],
      order: [["expenseDate", "DESC"], ["id", "DESC"]],
    });

    const today = getTodayISO();
    const currentMonth = getCurrentMonthISO();

    const allActive = await Expense.findAll({
      where: { isCancelled: false },
      attributes: ["amount", "expenseDate"],
    });

    const dailyTotal = allActive
      .filter((e) => e.expenseDate === today)
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);

    const monthlyTotal = allActive
      .filter((e) => String(e.expenseDate).startsWith(currentMonth))
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);

    return res.status(200).send({
      items: expenses.map(formatExpenseResponse),
      dailyTotal,
      monthlyTotal,
      total: expenses.length,
    });
  } catch (err) {
    return res.status(500).send({ message: "Xarajatlarni olishda xatolik yuz berdi." });
  }
};

exports.getExpenseById = async (req, res) => {
  try {
    const expense = await Expense.findByPk(req.params.id, {
      include: [{ model: User, as: "creator", attributes: ["id", "fullName"] }],
    });
    if (!expense) {
      return res.status(404).send({ message: "Xarajat topilmadi." });
    }
    return res.status(200).send(formatExpenseResponse(expense));
  } catch (err) {
    return res.status(500).send({ message: "Xarajatni olishda xatolik yuz berdi." });
  }
};

exports.createExpense = async (req, res) => {
  try {
    const { error, value } = validateExpense(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const category = normalizeEnum(EXPENSE_CATEGORY_MAP, value.category);
    const paymentMethod = normalizeEnum(PAYMENT_METHOD_MAP, value.paymentMethod);
    const expenseDate = value.expenseDate || value.date || getTodayISO();
    const amount = Number(value.amount);
    const notes = value.notes !== undefined ? value.notes || "" : value.note || "";

    const created = await sequelize.transaction(async (t) => {
      const expense = await Expense.create(
        {
          category,
          amount,
          recipient: value.recipient,
          reason: value.reason,
          paymentMethod,
          expenseDate,
          notes,
          createdBy: req.user.id,
        },
        { transaction: t }
      );

      // Only cash expenses reduce physical cash balance!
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
          action: `Xarajat kiritdi (${expense.reason} — ${amount.toLocaleString("ru-RU")} so‘m)`,
          module: "Xarajatlar",
        },
        t
      );

      return expense;
    });

    const full = await Expense.findByPk(created.id, {
      include: [{ model: User, as: "creator", attributes: ["id", "fullName"] }],
    });

    return res.status(201).send(formatExpenseResponse(full));
  } catch (err) {
    return res.status(500).send({ message: "Xarajat kiritishda xatolik yuz berdi." });
  }
};

exports.updateExpense = async (req, res) => {
  try {
    const { error, value } = validateExpense(req.body, true);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const result = await sequelize.transaction(async (t) => {
      const expense = await Expense.findByPk(req.params.id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!expense) {
        return { status: 404, message: "Xarajat topilmadi." };
      }
      if (expense.isCancelled) {
        return { status: 400, message: "Bekor qilingan xarajatni tahrirlab bo‘lmaydi." };
      }

      const oldAmount = Number(expense.amount);
      const oldMethod = expense.paymentMethod;
      const newAmount = value.amount !== undefined ? Number(value.amount) : oldAmount;
      const newMethod = value.paymentMethod
        ? normalizeEnum(PAYMENT_METHOD_MAP, value.paymentMethod)
        : oldMethod;

      const openSession = await CashSession.findOne({
        where: { status: "ochiq" },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (openSession && new Date(expense.createdAt) >= new Date(openSession.openedAt)) {
        const oldCash = oldMethod === "naqd" ? oldAmount : 0;
        const newCash = newMethod === "naqd" ? newAmount : 0;
        const delta = newCash - oldCash;
        if (delta !== 0) {
          await openSession.update(
            {
              cashOut: Number(Math.max(0, Number(openSession.cashOut) + delta).toFixed(2)),
              expectedBalance: Number((Number(openSession.expectedBalance) - delta).toFixed(2)),
            },
            { transaction: t }
          );
        }
      }

      const updateData = {
        category: value.category
          ? normalizeEnum(EXPENSE_CATEGORY_MAP, value.category)
          : expense.category,
        amount: newAmount,
        recipient: value.recipient ?? expense.recipient,
        reason: value.reason ?? expense.reason,
        paymentMethod: newMethod,
        expenseDate: value.expenseDate || value.date || expense.expenseDate,
      };
      if (value.notes !== undefined) updateData.notes = value.notes || "";
      else if (value.note !== undefined) updateData.notes = value.note || "";

      await expense.update(updateData, { transaction: t });

      await logActivity(
        {
          user: req.user,
          action: `Xarajat ma’lumotlarini yangiladi (${expense.reason})`,
          module: "Xarajatlar",
        },
        t
      );

      return { expenseId: expense.id };
    });

    if (result.status) {
      return res.status(result.status).send({ message: result.message });
    }

    const full = await Expense.findByPk(result.expenseId, {
      include: [{ model: User, as: "creator", attributes: ["id", "fullName"] }],
    });

    return res.status(200).send(formatExpenseResponse(full));
  } catch (err) {
    return res.status(500).send({ message: "Xarajatni yangilashda xatolik yuz berdi." });
  }
};

exports.deleteExpense = async (req, res) => {
  try {
    const result = await sequelize.transaction(async (t) => {
      const expense = await Expense.findByPk(req.params.id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!expense) {
        return { status: 404, message: "Xarajat topilmadi." };
      }
      if (expense.isCancelled) {
        return { status: 400, message: "Xarajat allaqachon bekor qilingan." };
      }

      if (expense.paymentMethod === "naqd") {
        const openSession = await CashSession.findOne({
          where: { status: "ochiq" },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (openSession && new Date(expense.createdAt) >= new Date(openSession.openedAt)) {
          const amt = Number(expense.amount);
          await openSession.update(
            {
              cashOut: Number(Math.max(0, Number(openSession.cashOut) - amt).toFixed(2)),
              expectedBalance: Number((Number(openSession.expectedBalance) + amt).toFixed(2)),
            },
            { transaction: t }
          );
        }
      }

      await expense.update(
        {
          isCancelled: true,
          cancelledAt: new Date(),
          cancelledBy: req.user.id,
        },
        { transaction: t }
      );

      await logActivity(
        {
          user: req.user,
          action: `Xarajatni bekor qildi (${expense.reason} — ${Number(expense.amount).toLocaleString("ru-RU")} so‘m)`,
          module: "Xarajatlar",
        },
        t
      );

      return { expense };
    });

    if (result.status) {
      return res.status(result.status).send({ message: result.message });
    }

    return res.status(200).send({
      message: "Xarajat bekor qilindi va tarix saqlandi.",
      expense: formatExpenseResponse(result.expense),
    });
  } catch (err) {
    return res.status(500).send({ message: "Xarajatni bekor qilishda xatolik yuz berdi." });
  }
};
