const {
  sequelize,
  Employee,
  SalaryRequest,
  SalaryPayment,
  CashSession,
  User,
} = require("../models");
const {
  validateSalaryRequest,
  validateApproveSalaryRequest,
  validateRejectSalaryRequest,
} = require("../validations/salaryValidation");
const {
  PAYMENT_METHOD_MAP,
  SALARY_REQUEST_STATUS_MAP,
  normalizeEnum,
  getCurrentMonthISO,
  getTodayISO,
  parseMonthParam,
  logActivity,
} = require("../utils/helpers");
const { calculateAndSyncEmployeeSalary } = require("../utils/salaryCalculator");

const formatSalaryRequest = (r) => {
  const plain = r.toJSON ? r.toJSON() : { ...r };
  return {
    ...plain,
    employeeName: plain.employee ? plain.employee.fullName : "Noma’lum xodim",
    position: plain.employee ? plain.employee.position : "",
    reviewedBy: plain.reviewer ? plain.reviewer.fullName : null,
  };
};

exports.getSalaryRequests = async (req, res) => {
  try {
    const { status, employeeId } = req.query;
    const where = {};

    if (status && status !== "barchasi") {
      where.status = normalizeEnum(SALARY_REQUEST_STATUS_MAP, status);
    }
    if (employeeId && employeeId !== "barchasi") {
      where.employeeId = Number(employeeId);
    }

    const requests = await SalaryRequest.findAll({
      where,
      include: [
        { model: Employee, as: "employee", attributes: ["id", "fullName", "position"] },
        { model: User, as: "reviewer", attributes: ["id", "fullName"] },
      ],
      order: [["id", "DESC"]],
    });

    return res.status(200).send({
      items: requests.map(formatSalaryRequest),
      total: requests.length,
    });
  } catch (err) {
    return res.status(500).send({ message: "So‘rovlarni olishda xatolik yuz berdi." });
  }
};

exports.getSalaryRequestById = async (req, res) => {
  try {
    const request = await SalaryRequest.findByPk(req.params.id, {
      include: [
        { model: Employee, as: "employee", attributes: ["id", "fullName", "position"] },
        { model: User, as: "reviewer", attributes: ["id", "fullName"] },
      ],
    });
    if (!request) {
      return res.status(404).send({ message: "So‘rov topilmadi." });
    }
    return res.status(200).send(formatSalaryRequest(request));
  } catch (err) {
    return res.status(500).send({ message: "So‘rovni olishda xatolik yuz berdi." });
  }
};

exports.createSalaryRequest = async (req, res) => {
  try {
    const { error, value } = validateSalaryRequest(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const employee = await Employee.findByPk(value.employeeId);
    if (!employee) {
      return res.status(404).send({ message: "Xodim topilmadi." });
    }

    const targetMonth = parseMonthParam(value.month || getCurrentMonthISO()).monthStr;
    const calc = await calculateAndSyncEmployeeSalary(employee, targetMonth);
    const requestedAmount = Number(value.requestedAmount);
    const advanceAmount = Number(
      Math.max(0, requestedAmount - calc.remainingSalary).toFixed(2)
    );

    const created = await SalaryRequest.create({
      employeeId: employee.id,
      month: targetMonth,
      requestedAmount,
      earnedSalary: calc.earnedSalary,
      previouslyPaid: calc.previouslyPaid,
      availableBalance: calc.remainingSalary,
      advanceAmount,
      reason: value.reason,
      requestDate: getTodayISO(),
      status: "kutilmoqda",
    });

    await logActivity({
      user: req.user,
      action: `Qo‘shimcha pul so‘rovi yaratdi (${employee.fullName} — ${requestedAmount.toLocaleString("ru-RU")} so‘m)`,
      module: "Qo‘shimcha pul so‘rovlari",
    });

    const full = await SalaryRequest.findByPk(created.id, {
      include: [
        { model: Employee, as: "employee", attributes: ["id", "fullName", "position"] },
      ],
    });

    return res.status(201).send(formatSalaryRequest(full));
  } catch (err) {
    return res.status(500).send({ message: "So‘rov yaratishda xatolik yuz berdi." });
  }
};

exports.approveSalaryRequest = async (req, res) => {
  try {
    const { error, value } = validateApproveSalaryRequest(req.body || {});
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const paymentMethod = normalizeEnum(
      PAYMENT_METHOD_MAP,
      value.paymentMethod || value.method || "naqd"
    );

    const result = await sequelize.transaction(async (t) => {
      const request = await SalaryRequest.findByPk(req.params.id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!request) {
        return { status: 404, message: "So‘rov topilmadi." };
      }
      if (request.status !== "kutilmoqda") {
        return { status: 400, message: "Bu so‘rov allaqachon ko‘rib chiqilgan." };
      }

      const employee = await Employee.findByPk(request.employeeId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      const approvedAmount = Number(
        value.approvedAmount !== undefined
          ? value.approvedAmount
          : request.requestedAmount
      );

      await request.update(
        {
          status: "tasdiqlandi",
          approvedAmount,
          adminId: req.user.id,
          reviewedAt: new Date(),
        },
        { transaction: t }
      );

      const calc = employee
        ? await calculateAndSyncEmployeeSalary(employee, request.month, t)
        : { remainingSalary: 0 };

      const paymentType =
        approvedAmount > calc.remainingSalary ? "avans" : "oylik";

      await SalaryPayment.create(
        {
          employeeId: request.employeeId,
          amount: approvedAmount,
          paymentMethod,
          paymentDate: getTodayISO(),
          paymentType,
          notes: `Tasdiqlangan qo‘shimcha pul so‘rovi: ${request.reason}`,
          createdBy: req.user.id,
        },
        { transaction: t }
      );

      if (employee) {
        await calculateAndSyncEmployeeSalary(employee, request.month, t);
      }

      if (paymentMethod === "naqd") {
        const openSession = await CashSession.findOne({
          where: { status: "ochiq" },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (openSession) {
          await openSession.update(
            {
              cashOut: Number((Number(openSession.cashOut) + approvedAmount).toFixed(2)),
              expectedBalance: Number(
                (Number(openSession.expectedBalance) - approvedAmount).toFixed(2)
              ),
            },
            { transaction: t }
          );
        }
      }

      await logActivity(
        {
          user: req.user,
          action: `Qo‘shimcha pul so‘rovini tasdiqladi (${employee ? employee.fullName : request.employeeId} — ${approvedAmount.toLocaleString("ru-RU")} so‘m)`,
          module: "Qo‘shimcha pul so‘rovlari",
        },
        t
      );

      return { requestId: request.id };
    });

    if (result.status) {
      return res.status(result.status).send({ message: result.message });
    }

    const full = await SalaryRequest.findByPk(result.requestId, {
      include: [
        { model: Employee, as: "employee", attributes: ["id", "fullName", "position"] },
        { model: User, as: "reviewer", attributes: ["id", "fullName"] },
      ],
    });

    return res.status(200).send(formatSalaryRequest(full));
  } catch (err) {
    return res.status(500).send({ message: "So‘rovni tasdiqlashda xatolik yuz berdi." });
  }
};

exports.rejectSalaryRequest = async (req, res) => {
  try {
    const { error, value } = validateRejectSalaryRequest(req.body || {});
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const request = await SalaryRequest.findByPk(req.params.id, {
      include: [
        { model: Employee, as: "employee", attributes: ["id", "fullName", "position"] },
      ],
    });

    if (!request) {
      return res.status(404).send({ message: "So‘rov topilmadi." });
    }
    if (request.status !== "kutilmoqda") {
      return res.status(400).send({ message: "Bu so‘rov allaqachon ko‘rib chiqilgan." });
    }

    await request.update({
      status: "rad_etildi",
      rejectionReason: value.reason || "",
      adminId: req.user.id,
      reviewedAt: new Date(),
    });

    await logActivity({
      user: req.user,
      action: `Qo‘shimcha pul so‘rovini rad etdi (${request.employee ? request.employee.fullName : request.employeeId})`,
      module: "Qo‘shimcha pul so‘rovlari",
      description: value.reason || "",
    });

    const refreshed = await SalaryRequest.findByPk(request.id, {
      include: [
        { model: Employee, as: "employee", attributes: ["id", "fullName", "position"] },
        { model: User, as: "reviewer", attributes: ["id", "fullName"] },
      ],
    });

    return res.status(200).send(formatSalaryRequest(refreshed));
  } catch (err) {
    return res.status(500).send({ message: "So‘rovni rad etishda xatolik yuz berdi." });
  }
};
