const { Op } = require("sequelize");
const {
  Customer,
  Service,
  Payment,
  Employee,
  Attendance,
  Expense,
  CashSession,
  User,
} = require("../models");
const {
  getTodayISO,
  getCurrentMonthISO,
  parseMonthParam,
  formatServiceResponse,
  formatPaymentResponse,
  formatCashSessionResponse,
} = require("../utils/helpers");
const { calculateAndSyncEmployeeSalary } = require("../utils/salaryCalculator");

const UZ_MONTHS = [
  "Yanvar",
  "Fevral",
  "Mart",
  "Aprel",
  "May",
  "Iyun",
  "Iyul",
  "Avgust",
  "Sentabr",
  "Oktabr",
  "Noyabr",
  "Dekabr",
];

const formatShortDate = (isoDate) => {
  const [y, m, d] = String(isoDate).split("-");
  return `${d}.${m}.${y}`;
};

const addDaysISO = (isoDate, deltaDays) => {
  const d = new Date(`${isoDate}T00:00:00`);
  d.setDate(d.getDate() + deltaDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const buildReportPayload = async (query = {}) => {
  const { dateFrom, dateTo, month } = query;

  const paymentWhere = { isReversed: false };
  if (dateFrom || dateTo) {
    paymentWhere.paymentDate = {};
    if (dateFrom) paymentWhere.paymentDate[Op.gte] = dateFrom;
    if (dateTo) paymentWhere.paymentDate[Op.lte] = dateTo;
  }

  const serviceWhere = {};
  if (dateFrom || dateTo) {
    serviceWhere.createdAt = {};
    if (dateFrom) serviceWhere.createdAt[Op.gte] = new Date(`${dateFrom}T00:00:00`);
    if (dateTo) serviceWhere.createdAt[Op.lte] = new Date(`${dateTo}T23:59:59`);
  }

  const expenseWhere = { isCancelled: false };
  if (dateFrom || dateTo) {
    expenseWhere.expenseDate = {};
    if (dateFrom) expenseWhere.expenseDate[Op.gte] = dateFrom;
    if (dateTo) expenseWhere.expenseDate[Op.lte] = dateTo;
  }

  const attendanceWhere = {};
  if (dateFrom || dateTo) {
    attendanceWhere.date = {};
    if (dateFrom) attendanceWhere.date[Op.gte] = dateFrom;
    if (dateTo) attendanceWhere.date[Op.lte] = dateTo;
  }

  const [
    payments,
    services,
    expenses,
    attendances,
    customers,
    employees,
    cashSessions,
    allPaymentsForCharts,
    allExpensesForCharts,
  ] = await Promise.all([
    Payment.findAll({
      where: paymentWhere,
      include: [
        { model: Customer, as: "customer" },
        { model: Service, as: "service" },
        { model: User, as: "creator", attributes: ["id", "fullName"] },
      ],
      order: [["paymentDate", "DESC"], ["id", "DESC"]],
    }),
    Service.findAll({
      where: serviceWhere,
      include: [
        { model: Customer, as: "customer" },
        { model: User, as: "creator", attributes: ["id", "fullName"] },
      ],
      order: [["id", "DESC"]],
    }),
    Expense.findAll({
      where: expenseWhere,
      include: [{ model: User, as: "creator", attributes: ["id", "fullName"] }],
      order: [["expenseDate", "DESC"], ["id", "DESC"]],
    }),
    Attendance.findAll({ where: attendanceWhere }),
    Customer.findAll({
      include: [{ model: Service, as: "services" }],
      order: [["id", "ASC"]],
    }),
    Employee.findAll({
      where: { isActive: true },
      order: [["id", "ASC"]],
    }),
    CashSession.findAll({
      where: { status: "yopiq" },
      include: [
        { model: User, as: "opener", attributes: ["id", "fullName"] },
        { model: User, as: "closer", attributes: ["id", "fullName"] },
      ],
      order: [["id", "DESC"]],
    }),
    Payment.findAll({
      where: { isReversed: false },
      attributes: ["amount", "paymentDate"],
    }),
    Expense.findAll({
      where: { isCancelled: false },
      attributes: ["amount", "expenseDate"],
    }),
  ]);

  const debtorCustomers = customers
    .map((c) => {
      const validOrders = (c.services || []).filter(
        (s) => s.status !== "bekor_qilindi"
      );
      const totalAmount = validOrders.reduce(
        (sum, o) => sum + Number(o.totalAmount || 0),
        0
      );
      const paidAmount = validOrders.reduce(
        (sum, o) => sum + Number(o.paidAmount || 0),
        0
      );
      const remainingDebt = validOrders.reduce(
        (sum, o) => sum + Number(o.remainingAmount || 0),
        0
      );
      return {
        id: c.id,
        fullName: c.fullName,
        phone: c.phone,
        companyName: c.companyName || "",
        ordersCount: validOrders.length,
        totalAmount,
        paidAmount,
        remainingDebt,
      };
    })
    .filter((c) => c.remainingDebt > 0)
    .sort((a, b) => b.remainingDebt - a.remainingDebt);

  const targetMonth = parseMonthParam(month || getCurrentMonthISO()).monthStr;
  const employeeSalaries = await Promise.all(
    employees.map((emp) => calculateAndSyncEmployeeSalary(emp, targetMonth))
  );

  const employeeAttendance = employees.map((emp) => {
    const recs = attendances.filter((a) => a.employeeId === emp.id);
    return {
      employeeId: emp.id,
      fullName: emp.fullName,
      position: emp.position,
      worked: recs.filter((r) => r.status === "keldi").length,
      late: recs.filter((r) => r.status === "kechikdi").length,
      halfDay: recs.filter((r) => r.status === "yarim_kun").length,
      absent: recs.filter((r) => r.status === "kelmadi").length,
      dayOff: recs.filter((r) => r.status === "dam_olish").length,
    };
  });

  const totalIncome = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const totalExpense = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const netProfit = totalIncome - totalExpense;
  const totalDebt = debtorCustomers.reduce((sum, d) => sum + d.remainingDebt, 0);

  const endAnchor = dateTo || getTodayISO();

  const dailySales = [];
  for (let i = 6; i >= 0; i--) {
    const dayISO = addDaysISO(endAnchor, -i);
    const dayIncome = allPaymentsForCharts
      .filter((p) => p.paymentDate === dayISO)
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const dayExpense = allExpensesForCharts
      .filter((e) => e.expenseDate === dayISO)
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);
    dailySales.push({
      sana: formatShortDate(dayISO),
      tushum: dayIncome,
      xarajat: dayExpense,
    });
  }

  const weeklySales = [];
  for (let w = 3; w >= 0; w--) {
    const weekEnd = addDaysISO(endAnchor, -(w * 7));
    const weekStart = addDaysISO(weekEnd, -6);
    const wIncome = allPaymentsForCharts
      .filter((p) => p.paymentDate >= weekStart && p.paymentDate <= weekEnd)
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const wExpense = allExpensesForCharts
      .filter((e) => e.expenseDate >= weekStart && e.expenseDate <= weekEnd)
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);
    weeklySales.push({
      hafta: `${4 - w}-hafta`,
      tushum: wIncome,
      xarajat: wExpense,
    });
  }

  const now = new Date(`${endAnchor}T00:00:00`);
  const monthlySales = [];
  for (let m = 5; m >= 0; m--) {
    const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const mIncome = allPaymentsForCharts
      .filter((p) => String(p.paymentDate).startsWith(ym))
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const mExpense = allExpensesForCharts
      .filter((e) => String(e.expenseDate).startsWith(ym))
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);
    monthlySales.push({
      oy: UZ_MONTHS[d.getMonth()],
      tushum: mIncome,
      xarajat: mExpense,
    });
  }

  return {
    summary: {
      totalIncome,
      totalExpense,
      netProfit,
      totalOrders: services.length,
      totalDebt,
    },
    dailySales,
    weeklySales,
    monthlySales,
    debtorCustomers,
    services: services.map(formatServiceResponse),
    payments: payments.map(formatPaymentResponse),
    expenses: expenses.map((e) => ({
      ...e.toJSON(),
      date: e.expenseDate,
      note: e.notes || "",
      createdByName: e.creator ? e.creator.fullName : "Admin",
    })),
    employeeAttendance,
    employeeSalaries,
    cashHistory: cashSessions.map(formatCashSessionResponse),
  };
};

exports.getReports = async (req, res) => {
  try {
    const payload = await buildReportPayload(req.query);
    return res.status(200).send(payload);
  } catch (err) {
    return res.status(500).send({ message: "Hisobotlarni olishda xatolik yuz berdi." });
  }
};

exports.exportReport = async (req, res) => {
  try {
    const payload = await buildReportPayload(req.query);

    const escapeCsv = (val) => {
      const str = String(val === null || val === undefined ? "" : val);
      return `"${str.replace(/"/g, '""')}"`;
    };

    const lines = [];
    lines.push("UZBOY TEXTILE — MOLIYAVIY HISOBOT");
    lines.push(`Jami tushum,${payload.summary.totalIncome}`);
    lines.push(`Jami xarajat,${payload.summary.totalExpense}`);
    lines.push(`Sof foyda,${payload.summary.netProfit}`);
    lines.push(`Buyurtmalar soni,${payload.summary.totalOrders}`);
    lines.push(`Umumiy qarz,${payload.summary.totalDebt}`);
    lines.push("");

    lines.push("QARZDOR MIJOZLAR");
    lines.push("Mijoz,Telefon,Buyurtmalar soni,Jami summa,To'langan,Qarz");
    for (const c of payload.debtorCustomers) {
      lines.push(
        [
          escapeCsv(c.fullName),
          escapeCsv(c.phone),
          c.ordersCount,
          c.totalAmount,
          c.paidAmount,
          c.remainingDebt,
        ].join(",")
      );
    }
    lines.push("");

    lines.push("ISH HAQI HISOBOTI");
    lines.push("Xodim,Lavozim,Ishlagan kun,Hisoblangan,To'langan,Avans,Qoldiq");
    for (const s of payload.employeeSalaries) {
      lines.push(
        [
          escapeCsv(s.employeeName),
          escapeCsv(s.position),
          s.workedDays,
          s.earnedSalary,
          s.previouslyPaid,
          s.advance,
          s.remainingSalary,
        ].join(",")
      );
    }

    const csvContent = "\uFEFF" + lines.join("\r\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="uzboy-textile-hisobot-${getTodayISO()}.csv"`
    );
    return res.status(200).send(csvContent);
  } catch (err) {
    return res.status(500).send({ message: "Hisobotni eksport qilishda xatolik yuz berdi." });
  }
};
