const { Op } = require("sequelize");
const { Employee, Attendance, SalaryPayment, User } = require("../models");
const { validateEmployee } = require("../validations/employeeValidation");
const {
  getCurrentMonthISO,
  getTodayISO,
  logActivity,
} = require("../utils/helpers");
const { calculateAndSyncEmployeeSalary } = require("../utils/salaryCalculator");

const formatEmployeeResponse = (emp, salarySummary = null) => {
  const plain = emp.toJSON ? emp.toJSON() : { ...emp };
  return {
    ...plain,
    hireDate: plain.startDate,
    monthlySalary: Number(plain.monthlySalary || 0),
    status: plain.isActive ? "faol" : "nofaol",
    ...(salarySummary
      ? {
          currentSalarySummary: salarySummary,
          receivedThisMonth: salarySummary.previouslyPaid,
          advanceDebt: salarySummary.advance,
        }
      : {}),
  };
};

exports.getEmployees = async (req, res) => {
  try {
    const { search, status, month } = req.query;
    const where = {};

    if (search) {
      const q = search.trim();
      where[Op.or] = [
        { fullName: { [Op.iLike]: `%${q}%` } },
        { phone: { [Op.iLike]: `%${q}%` } },
        { position: { [Op.iLike]: `%${q}%` } },
      ];
    }

    if (status && status !== "barchasi") {
      where.isActive = status === "faol" || status === "true";
    }

    const employees = await Employee.findAll({
      where,
      order: [["id", "ASC"]],
    });

    const targetMonth = month || getCurrentMonthISO();
    const items = await Promise.all(
      employees.map(async (emp) => {
        const summary = await calculateAndSyncEmployeeSalary(emp, targetMonth);
        return formatEmployeeResponse(emp, summary);
      })
    );

    return res.status(200).send({ items, total: items.length });
  } catch (err) {
    return res.status(500).send({ message: "Xodimlarni olishda xatolik yuz berdi." });
  }
};

exports.getEmployeeById = async (req, res) => {
  try {
    const employee = await Employee.findByPk(req.params.id);
    if (!employee) {
      return res.status(404).send({ message: "Xodim topilmadi." });
    }

    const targetMonth = req.query.month || getCurrentMonthISO();
    const salarySummary = await calculateAndSyncEmployeeSalary(employee, targetMonth);

    const attendanceHistory = await Attendance.findAll({
      where: { employeeId: employee.id },
      order: [["date", "DESC"]],
    });

    const rawPayments = await SalaryPayment.findAll({
      where: { employeeId: employee.id, isReversed: false },
      include: [{ model: User, as: "creator", attributes: ["id", "fullName"] }],
      order: [["paymentDate", "DESC"], ["id", "DESC"]],
    });

    const paymentHistory = rawPayments.map((p) => {
      const plain = p.toJSON();
      return {
        ...plain,
        method: plain.paymentMethod,
        type: plain.paymentType,
        date: plain.paymentDate,
        note: plain.notes || "",
        approvedBy: plain.creator ? plain.creator.fullName : "Admin",
      };
    });

    return res.status(200).send({
      ...formatEmployeeResponse(employee, salarySummary),
      salarySummary,
      attendanceHistory: attendanceHistory.map((a) => ({
        ...a.toJSON(),
        note: a.notes || "",
      })),
      paymentHistory,
    });
  } catch (err) {
    return res.status(500).send({ message: "Xodim profilini olishda xatolik yuz berdi." });
  }
};

exports.createEmployee = async (req, res) => {
  try {
    const { error, value } = validateEmployee(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const isActive =
      value.isActive !== undefined
        ? value.isActive
        : value.status
        ? value.status === "faol"
        : true;

    const created = await Employee.create({
      fullName: value.fullName,
      phone: value.phone,
      position: value.position,
      startDate: value.startDate || value.hireDate || getTodayISO(),
      monthlySalary: Number(value.monthlySalary),
      isActive,
    });

    const summary = await calculateAndSyncEmployeeSalary(created, getCurrentMonthISO());

    await logActivity({
      user: req.user,
      action: `Yangi xodim qo‘shdi (${created.fullName} — ${created.position})`,
      module: "Xodimlar",
    });

    return res.status(201).send(formatEmployeeResponse(created, summary));
  } catch (err) {
    return res.status(500).send({ message: "Xodim qo‘shishda xatolik yuz berdi." });
  }
};

exports.updateEmployee = async (req, res) => {
  try {
    const { error, value } = validateEmployee(req.body, true);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const employee = await Employee.findByPk(req.params.id);
    if (!employee) {
      return res.status(404).send({ message: "Xodim topilmadi." });
    }

    const updateData = {};
    if (value.fullName !== undefined) updateData.fullName = value.fullName;
    if (value.phone !== undefined) updateData.phone = value.phone;
    if (value.position !== undefined) updateData.position = value.position;
    if (value.startDate !== undefined) updateData.startDate = value.startDate;
    else if (value.hireDate !== undefined) updateData.startDate = value.hireDate;
    if (value.monthlySalary !== undefined) {
      updateData.monthlySalary = Number(value.monthlySalary);
    }

    if (value.isActive !== undefined) {
      updateData.isActive = value.isActive;
    } else if (value.status !== undefined) {
      updateData.isActive = value.status === "faol";
    }

    await employee.update(updateData);
    const summary = await calculateAndSyncEmployeeSalary(employee, getCurrentMonthISO());

    await logActivity({
      user: req.user,
      action: `Xodim ma’lumotlarini yangiladi (${employee.fullName})`,
      module: "Xodimlar",
    });

    return res.status(200).send(formatEmployeeResponse(employee, summary));
  } catch (err) {
    return res.status(500).send({ message: "Xodimni yangilashda xatolik yuz berdi." });
  }
};

exports.toggleEmployeeStatus = async (req, res) => {
  try {
    const employee = await Employee.findByPk(req.params.id);
    if (!employee) {
      return res.status(404).send({ message: "Xodim topilmadi." });
    }

    await employee.update({ isActive: !employee.isActive });
    const summary = await calculateAndSyncEmployeeSalary(employee, getCurrentMonthISO());

    await logActivity({
      user: req.user,
      action: `Xodim holatini o‘zgartirdi (${employee.fullName} → ${employee.isActive ? "faol" : "nofaol"})`,
      module: "Xodimlar",
    });

    return res.status(200).send(formatEmployeeResponse(employee, summary));
  } catch (err) {
    return res.status(500).send({ message: "Xodim holatini o‘zgartirishda xatolik yuz berdi." });
  }
};

exports.deleteEmployee = async (req, res) => {
  try {
    const employee = await Employee.findByPk(req.params.id);
    if (!employee) {
      return res.status(404).send({ message: "Xodim topilmadi." });
    }

    await employee.update({ isActive: false });

    await logActivity({
      user: req.user,
      action: `Xodimni faolsizlantirdi (${employee.fullName})`,
      module: "Xodimlar",
    });

    return res.status(200).send({
      message: "Xodim faolsizlantirildi.",
      employee: formatEmployeeResponse(employee),
    });
  } catch (err) {
    return res.status(500).send({ message: "Xodimni o‘chirishda xatolik yuz berdi." });
  }
};
