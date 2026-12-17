const { Op } = require("sequelize");
const { Employee, Salary, SalaryPayment, User } = require("../models");
const {
  getCurrentMonthISO,
  getMonthBounds,
  parseMonthParam,
} = require("../utils/helpers");
const { calculateAndSyncEmployeeSalary } = require("../utils/salaryCalculator");

exports.getSalaries = async (req, res) => {
  try {
    const { month, employeeId, includeInactive } = req.query;
    const parsed = parseMonthParam(month || getCurrentMonthISO());
    const { startDate, endDate } = getMonthBounds(parsed.year, parsed.month);

    const empWhere = {};
    if (includeInactive !== "true") {
      empWhere.isActive = true;
    }
    if (employeeId && employeeId !== "barchasi") {
      empWhere.id = Number(employeeId);
    }

    const employees = await Employee.findAll({
      where: empWhere,
      order: [["id", "ASC"]],
    });

    const items = await Promise.all(
      employees.map((emp) => calculateAndSyncEmployeeSalary(emp, parsed.monthStr))
    );

    const paymentWhere = {
      isReversed: false,
      paymentDate: { [Op.between]: [startDate, endDate] },
    };
    if (employeeId && employeeId !== "barchasi") {
      paymentWhere.employeeId = Number(employeeId);
    }

    const rawPayments = await SalaryPayment.findAll({
      where: paymentWhere,
      include: [
        { model: Employee, as: "employee", attributes: ["id", "fullName", "position"] },
        { model: User, as: "creator", attributes: ["id", "fullName"] },
      ],
      order: [["paymentDate", "DESC"], ["id", "DESC"]],
    });

    const payments = rawPayments.map((p) => {
      const plain = p.toJSON();
      return {
        ...plain,
        employeeName: plain.employee ? plain.employee.fullName : "Noma’lum",
        method: plain.paymentMethod,
        type: plain.paymentType,
        date: plain.paymentDate,
        note: plain.notes || "",
        approvedBy: plain.creator ? plain.creator.fullName : "Admin",
      };
    });

    return res.status(200).send({
      items,
      payments,
      month: parsed.monthStr,
    });
  } catch (err) {
    return res.status(500).send({ message: "Ish haqi hisobotini olishda xatolik yuz berdi." });
  }
};

exports.getSalaryById = async (req, res) => {
  try {
    const salary = await Salary.findByPk(req.params.id, {
      include: [{ model: Employee, as: "employee" }],
    });
    if (!salary) {
      return res.status(404).send({ message: "Ish haqi yozuvi topilmadi." });
    }
    return res.status(200).send(salary);
  } catch (err) {
    return res.status(500).send({ message: "Ish haqi yozuvini olishda xatolik yuz berdi." });
  }
};

exports.recalculateSalaries = async (req, res) => {
  try {
    const parsed = parseMonthParam(req.body.month || req.query.month || getCurrentMonthISO());
    const employees = await Employee.findAll({ where: { isActive: true } });

    const items = await Promise.all(
      employees.map((emp) => calculateAndSyncEmployeeSalary(emp, parsed.monthStr))
    );

    return res.status(200).send({
      message: "Ish haqi hisob-kitoblari qayta hisoblandi.",
      month: parsed.monthStr,
      items,
    });
  } catch (err) {
    return res.status(500).send({ message: "Ish haqini qayta hisoblashda xatolik yuz berdi." });
  }
};
