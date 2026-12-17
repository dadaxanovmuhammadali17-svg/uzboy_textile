const { Op } = require("sequelize");
const { Attendance, Employee } = require("../models");
const { validateAttendance } = require("../validations/attendanceValidation");
const {
  ATTENDANCE_STATUS_MAP,
  normalizeEnum,
  getCurrentMonthISO,
  getMonthBounds,
  parseMonthParam,
  logActivity,
} = require("../utils/helpers");
const { calculateAndSyncEmployeeSalary } = require("../utils/salaryCalculator");

const formatAttendanceResponse = (record) => {
  const plain = record.toJSON ? record.toJSON() : { ...record };
  return {
    ...plain,
    note: plain.notes || "",
    employeeName: plain.employee ? plain.employee.fullName : "Noma’lum xodim",
    position: plain.employee ? plain.employee.position : "",
  };
};

exports.getAttendance = async (req, res) => {
  try {
    const { employeeId, date, month, status } = req.query;
    const where = {};

    if (employeeId && employeeId !== "barchasi") {
      where.employeeId = Number(employeeId);
    }

    if (date) {
      where.date = date;
    } else if (month) {
      const { year, month: monthNum } = parseMonthParam(month);
      const { startDate, endDate } = getMonthBounds(year, monthNum);
      where.date = { [Op.between]: [startDate, endDate] };
    }

    if (status && status !== "barchasi") {
      where.status = normalizeEnum(ATTENDANCE_STATUS_MAP, status);
    }

    const records = await Attendance.findAll({
      where,
      include: [{ model: Employee, as: "employee", attributes: ["id", "fullName", "position"] }],
      order: [["date", "DESC"], ["id", "DESC"]],
    });

    const statsMonth = parseMonthParam(month || getCurrentMonthISO());
    const bounds = getMonthBounds(statsMonth.year, statsMonth.month);
    const statsWhere = {
      date: { [Op.between]: [bounds.startDate, bounds.endDate] },
    };
    if (employeeId && employeeId !== "barchasi") {
      statsWhere.employeeId = Number(employeeId);
    }

    const statsSource = await Attendance.findAll({ where: statsWhere });
    const stats = {
      workedDays: statsSource.filter((a) => a.status === "keldi").length,
      absentDays: statsSource.filter((a) => a.status === "kelmadi").length,
      lateDays: statsSource.filter((a) => a.status === "kechikdi").length,
      halfDays: statsSource.filter((a) => a.status === "yarim_kun").length,
      dayOffDays: statsSource.filter((a) => a.status === "dam_olish").length,
    };

    return res.status(200).send({
      items: records.map(formatAttendanceResponse),
      stats,
    });
  } catch (err) {
    return res.status(500).send({ message: "Davomat ma’lumotlarini olishda xatolik yuz berdi." });
  }
};

exports.recordAttendance = async (req, res) => {
  try {
    const { error, value } = validateAttendance(req.body);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const employee = await Employee.findByPk(value.employeeId);
    if (!employee) {
      return res.status(404).send({ message: "Xodim topilmadi." });
    }

    const normalizedStatus = normalizeEnum(ATTENDANCE_STATUS_MAP, value.status);
    const notes = value.notes !== undefined ? value.notes || "" : value.note || "";

    const existing = await Attendance.findOne({
      where: {
        employeeId: employee.id,
        date: value.date,
      },
    });

    if (existing && !value.overwrite) {
      return res.status(409).send({
        message: "Ushbu xodim uchun tanlangan sanada davomat allaqachon kiritilgan.",
      });
    }

    let record;
    if (existing && value.overwrite) {
      await existing.update({
        status: normalizedStatus,
        notes,
        createdBy: req.user.id,
      });
      record = existing;
    } else {
      record = await Attendance.create({
        employeeId: employee.id,
        date: value.date,
        status: normalizedStatus,
        notes,
        createdBy: req.user.id,
      });
    }

    await calculateAndSyncEmployeeSalary(employee, value.date.slice(0, 7));

    await logActivity({
      user: req.user,
      action: `Davomat belgiladi (${employee.fullName} — ${value.date}: ${normalizedStatus})`,
      module: "Davomat",
    });

    const full = await Attendance.findByPk(record.id, {
      include: [{ model: Employee, as: "employee", attributes: ["id", "fullName", "position"] }],
    });

    return res.status(existing ? 200 : 201).send(formatAttendanceResponse(full));
  } catch (err) {
    return res.status(500).send({ message: "Davomatni saqlashda xatolik yuz berdi." });
  }
};

exports.updateAttendance = async (req, res) => {
  try {
    const { error, value } = validateAttendance(req.body, true);
    if (error) {
      return res.status(400).send({ message: error.details[0].message });
    }

    const record = await Attendance.findByPk(req.params.id);
    if (!record) {
      return res.status(404).send({ message: "Davomat yozuvi topilmadi." });
    }

    const nextEmployeeId = value.employeeId ?? record.employeeId;
    const nextDate = value.date ?? record.date;

    if (nextEmployeeId !== record.employeeId || nextDate !== record.date) {
      const duplicate = await Attendance.findOne({
        where: {
          employeeId: nextEmployeeId,
          date: nextDate,
          id: { [Op.ne]: record.id },
        },
      });
      if (duplicate) {
        return res.status(409).send({
          message: "Tanlangan sana va xodim uchun davomat allaqachon mavjud.",
        });
      }
    }

    const updateData = {
      employeeId: nextEmployeeId,
      date: nextDate,
    };
    if (value.status !== undefined) {
      updateData.status = normalizeEnum(ATTENDANCE_STATUS_MAP, value.status);
    }
    if (value.notes !== undefined) updateData.notes = value.notes || "";
    else if (value.note !== undefined) updateData.notes = value.note || "";

    await record.update(updateData);

    const employee = await Employee.findByPk(record.employeeId);
    if (employee) {
      await calculateAndSyncEmployeeSalary(employee, String(record.date).slice(0, 7));
    }

    await logActivity({
      user: req.user,
      action: `Davomat yozuvini yangiladi (${employee ? employee.fullName : record.employeeId} — ${record.date})`,
      module: "Davomat",
    });

    const full = await Attendance.findByPk(record.id, {
      include: [{ model: Employee, as: "employee", attributes: ["id", "fullName", "position"] }],
    });

    return res.status(200).send(formatAttendanceResponse(full));
  } catch (err) {
    return res.status(500).send({ message: "Davomatni yangilashda xatolik yuz berdi." });
  }
};

exports.deleteAttendance = async (req, res) => {
  try {
    const record = await Attendance.findByPk(req.params.id);
    if (!record) {
      return res.status(404).send({ message: "Davomat yozuvi topilmadi." });
    }

    const { employeeId, date } = record;
    await record.destroy();

    const employee = await Employee.findByPk(employeeId);
    if (employee) {
      await calculateAndSyncEmployeeSalary(employee, String(date).slice(0, 7));
    }

    await logActivity({
      user: req.user,
      action: `Davomat yozuvini o‘chirdi (${employee ? employee.fullName : employeeId} — ${date})`,
      module: "Davomat",
    });

    return res.status(200).send({ message: "Davomat yozuvi o‘chirildi." });
  } catch (err) {
    return res.status(500).send({ message: "Davomatni o‘chirishda xatolik yuz berdi." });
  }
};
