const { sequelize, CashSession, User } = require("../models");
const {
  validateOpenCashSession,
  validateCloseCashSession,
} = require("../validations/cashSessionValidation");
const {
  CASH_STATUS_MAP,
  normalizeEnum,
  getTodayISO,
  logActivity,
  formatCashSessionResponse,
} = require("../utils/helpers");

exports.getCashState = async (req, res) => {
  try {
    const openShift = await CashSession.findOne({
      where: { status: "ochiq" },
      include: [
        { model: User, as: "opener", attributes: ["id", "fullName"] },
        { model: User, as: "closer", attributes: ["id", "fullName"] },
      ],
      order: [["id", "DESC"]],
    });

    const closedShifts = await CashSession.findAll({
      where: { status: "yopiq" },
      include: [
        { model: User, as: "opener", attributes: ["id", "fullName"] },
        { model: User, as: "closer", attributes: ["id", "fullName"] },
      ],
      order: [["id", "DESC"]],
    });

    return res.status(200).send({
      currentShift: formatCashSessionResponse(openShift),
      history: closedShifts.map(formatCashSessionResponse),
    });
  } catch (err) {
    return res.status(500).send({ message: "Kassa holatini olishda xatolik yuz berdi." });
  }
};

exports.getCashSessions = async (req, res) => {
  try {
    const { status } = req.query;
    const where = {};
    if (status && status !== "barchasi") {
      where.status = normalizeEnum(CASH_STATUS_MAP, status);
    }

    const sessions = await CashSession.findAll({
      where,
      include: [
        { model: User, as: "opener", attributes: ["id", "fullName"] },
        { model: User, as: "closer", attributes: ["id", "fullName"] },
      ],
      order: [["id", "DESC"]],
    });

    return res.status(200).send({
      items: sessions.map(formatCashSessionResponse),
      total: sessions.length,
    });
  } catch (err) {
    return res.status(500).send({ message: "Kassa smenalarini olishda xatolik yuz berdi." });
  }
};

exports.getCashSessionById = async (req, res) => {
  try {
    const session = await CashSession.findByPk(req.params.id, {
      include: [
        { model: User, as: "opener", attributes: ["id", "fullName"] },
        { model: User, as: "closer", attributes: ["id", "fullName"] },
      ],
    });
    if (!session) {
      return res.status(404).send({ message: "Kassa smenasi topilmadi." });
    }
    return res.status(200).send(formatCashSessionResponse(session));
  } catch (err) {
    return res.status(500).send({ message: "Kassa smenasini olishda xatolik yuz berdi." });
  }
};

exports.openCashSession = async (req, res) => {
  try {
    const { error, value } = validateOpenCashSession(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const openingBalance = Number(value.openingBalance);
    const notes = value.notes !== undefined ? value.notes || "" : value.note || "";

    const result = await sequelize.transaction(async (t) => {
      const existingOpen = await CashSession.findOne({
        where: { status: "ochiq" },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (existingOpen) {
        return { status: 400, message: "Kassa smenasi allaqachon ochilgan." };
      }

      const created = await CashSession.create(
        {
          date: getTodayISO(),
          openingBalance,
          cashIn: 0,
          cashOut: 0,
          cardIn: 0,
          bankIn: 0,
          expectedBalance: openingBalance,
          closingBalance: null,
          difference: null,
          openedAt: new Date(),
          closedAt: null,
          openedBy: req.user.id,
          closedBy: null,
          status: "ochiq",
          notes,
        },
        { transaction: t }
      );

      await logActivity(
        {
          user: req.user,
          action: `Kassa smenasini ochdi (Boshlang‘ich qoldiq: ${openingBalance.toLocaleString("ru-RU")} so‘m)`,
          module: "Kassa",
        },
        t
      );

      return { sessionId: created.id };
    });

    if (result.status) {
      return res.status(result.status).send({ message: result.message });
    }

    const full = await CashSession.findByPk(result.sessionId, {
      include: [
        { model: User, as: "opener", attributes: ["id", "fullName"] },
        { model: User, as: "closer", attributes: ["id", "fullName"] },
      ],
    });

    return res.status(201).send(formatCashSessionResponse(full));
  } catch (err) {
    return res.status(500).send({ message: "Kassa smenasini ochishda xatolik yuz berdi." });
  }
};

exports.closeCashSession = async (req, res) => {
  try {
    const { error, value } = validateCloseCashSession(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const actualCash = Number(
      value.closingBalance !== undefined
        ? value.closingBalance
        : value.actualCashBalance
    );
    const notes = value.notes !== undefined ? value.notes || "" : value.note || "";

    const result = await sequelize.transaction(async (t) => {
      const where = { status: "ochiq" };
      if (req.params.id) {
        where.id = Number(req.params.id);
      }

      const shift = await CashSession.findOne({
        where,
        transaction: t,
        lock: t.LOCK.UPDATE,
        order: [["id", "DESC"]],
      });

      if (!shift) {
        return { status: 404, message: "Ochiq kassa smenasi topilmadi." };
      }

      const expectedBalance = Number(
        (
          Number(shift.openingBalance) +
          Number(shift.cashIn) -
          Number(shift.cashOut)
        ).toFixed(2)
      );
      const difference = Number((actualCash - expectedBalance).toFixed(2));

      await shift.update(
        {
          status: "yopiq",
          expectedBalance,
          closingBalance: actualCash,
          difference,
          closedAt: new Date(),
          closedBy: req.user.id,
          notes: notes || shift.notes || "",
        },
        { transaction: t }
      );

      await logActivity(
        {
          user: req.user,
          action: `Kassa smenasini yopdi (Haqiqiy: ${actualCash.toLocaleString("ru-RU")} so‘m, Farq: ${difference.toLocaleString("ru-RU")} so‘m)`,
          module: "Kassa",
        },
        t
      );

      return { sessionId: shift.id };
    });

    if (result.status) {
      return res.status(result.status).send({ message: result.message });
    }

    const full = await CashSession.findByPk(result.sessionId, {
      include: [
        { model: User, as: "opener", attributes: ["id", "fullName"] },
        { model: User, as: "closer", attributes: ["id", "fullName"] },
      ],
    });

    return res.status(200).send(formatCashSessionResponse(full));
  } catch (err) {
    return res.status(500).send({ message: "Kassa smenasini yopishda xatolik yuz berdi." });
  }
};
