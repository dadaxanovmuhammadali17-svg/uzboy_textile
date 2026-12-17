const { Op } = require("sequelize");
const {
  Customer,
  Service,
  Payment,
  Employee,
  Attendance,
  SalaryRequest,
  Expense,
  CashSession,
  User,
} = require("../models");
const {
  getTodayISO,
  getCurrentMonthISO,
  isServiceOverdue,
  formatServiceResponse,
  formatPaymentResponse,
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

const addDaysISO = (isoDate, deltaDays) => {
  const d = new Date(`${isoDate}T00:00:00`);
  d.setDate(d.getDate() + deltaDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const formatDayMonth = (isoDate) => {
  const [, m, d] = String(isoDate).split("-");
  return `${d}.${m}`;
};

exports.getOverview = async (req, res) => {
  try {
    const today = getTodayISO();
    const currentMonth = getCurrentMonthISO();

    const [
      allServices,
      allPayments,
      allExpenses,
      activeCustomersCount,
      activeEmployees,
      todayAttendances,
      pendingRequestsCount,
      openShift,
      latestClosedShift,
    ] = await Promise.all([
      Service.findAll({
        include: [
          { model: Customer, as: "customer" },
          { model: User, as: "creator", attributes: ["id", "fullName"] },
        ],
        order: [["id", "DESC"]],
      }),
      Payment.findAll({
        where: { isReversed: false },
        include: [
          { model: Customer, as: "customer" },
          { model: Service, as: "service" },
          { model: User, as: "creator", attributes: ["id", "fullName"] },
        ],
        order: [["id", "DESC"]],
      }),
      Expense.findAll({
        where: { isCancelled: false },
        include: [{ model: User, as: "creator", attributes: ["id", "fullName"] }],
        order: [["id", "DESC"]],
      }),
      Customer.count({ where: { isActive: true } }),
      Employee.findAll({
        where: { isActive: true },
        order: [["id", "ASC"]],
      }),
      Attendance.findAll({ where: { date: today } }),
      SalaryRequest.count({ where: { status: "kutilmoqda" } }),
      CashSession.findOne({
        where: { status: "ochiq" },
        order: [["id", "DESC"]],
      }),
      CashSession.findOne({
        where: { status: "yopiq" },
        order: [["id", "DESC"]],
      }),
    ]);

    const todayIncome = allPayments
      .filter((p) => p.paymentDate === today)
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    const todayExpenses = allExpenses
      .filter((e) => e.expenseDate === today)
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);

    const cashBalance = openShift
      ? Number(openShift.expectedBalance || 0)
      : latestClosedShift
      ? Number(latestClosedShift.closingBalance || 0)
      : 0;

    const activeOrders = allServices.filter((s) =>
      ["yangi", "jarayonda", "tayyor"].includes(s.status)
    ).length;

    const completedOrders = allServices.filter(
      (s) => s.status === "topshirildi"
    ).length;

    const totalCustomerDebt = allServices
      .filter((s) => s.status !== "bekor_qilindi")
      .reduce((sum, s) => sum + Number(s.remainingAmount || 0), 0);

    const salarySummaries = await Promise.all(
      activeEmployees.map((emp) =>
        calculateAndSyncEmployeeSalary(emp, currentMonth)
      )
    );
    const totalPayableSalary = salarySummaries.reduce(
      (sum, s) => sum + Number(s.remainingSalary || 0),
      0
    );

    const orderStatuses = [
      "yangi",
      "jarayonda",
      "tayyor",
      "topshirildi",
      "bekor_qilindi",
    ].map((status) => ({
      status,
      count: allServices.filter((s) => s.status === status).length,
    }));

    const dailyIncomeExpense = [];
    for (let i = 6; i >= 0; i--) {
      const dayISO = addDaysISO(today, -i);
      const tushum = allPayments
        .filter((p) => p.paymentDate === dayISO)
        .reduce((sum, p) => sum + Number(p.amount || 0), 0);
      const xarajat = allExpenses
        .filter((e) => e.expenseDate === dayISO)
        .reduce((sum, e) => sum + Number(e.amount || 0), 0);
      dailyIncomeExpense.push({
        kun: formatDayMonth(dayISO),
        tushum,
        xarajat,
      });
    }

    const weeklySales = [];
    for (let w = 3; w >= 0; w--) {
      const weekEnd = addDaysISO(today, -(w * 7));
      const weekStart = addDaysISO(weekEnd, -6);
      const tushum = allPayments
        .filter((p) => p.paymentDate >= weekStart && p.paymentDate <= weekEnd)
        .reduce((sum, p) => sum + Number(p.amount || 0), 0);
      const buyurtmalar = allServices.filter((s) => {
        const created = new Date(s.createdAt).toISOString().slice(0, 10);
        return created >= weekStart && created <= weekEnd;
      }).length;
      weeklySales.push({
        hafta: `${4 - w}-hafta`,
        tushum,
        buyurtmalar,
      });
    }

    const now = new Date(`${today}T00:00:00`);
    const monthlyFinancial = [];
    for (let m = 5; m >= 0; m--) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const tushum = allPayments
        .filter((p) => String(p.paymentDate).startsWith(ym))
        .reduce((sum, p) => sum + Number(p.amount || 0), 0);
      const xarajat = allExpenses
        .filter((e) => String(e.expenseDate).startsWith(ym))
        .reduce((sum, e) => sum + Number(e.amount || 0), 0);
      monthlyFinancial.push({
        oy: UZ_MONTHS[d.getMonth()],
        tushum,
        xarajat,
      });
    }

    const overdueOrders = allServices.filter((s) =>
      isServiceOverdue(s.deadline, s.status)
    );

    const upcomingDeadlines = allServices
      .filter((s) => !["topshirildi", "bekor_qilindi"].includes(s.status))
      .sort((a, b) => String(a.deadline).localeCompare(String(b.deadline)))
      .slice(0, 5)
      .map(formatServiceResponse);

    const recentOrders = allServices.slice(0, 5).map(formatServiceResponse);
    const recentPayments = allPayments.slice(0, 5).map(formatPaymentResponse);
    const recentExpenses = allExpenses.slice(0, 5).map((e) => ({
      ...e.toJSON(),
      date: e.expenseDate,
      note: e.notes || "",
      createdByName: e.creator ? e.creator.fullName : "Admin",
    }));

    const todayAttendance = activeEmployees.map((emp) => {
      const rec = todayAttendances.find((a) => a.employeeId === emp.id);
      return {
        employeeId: emp.id,
        fullName: emp.fullName,
        position: emp.position,
        status: rec ? rec.status : null,
      };
    });

    const alerts = [];
    if (overdueOrders.length > 0) {
      alerts.push({
        id: "overdue",
        type: "danger",
        title: `${overdueOrders.length} ta buyurtmaning muddati o‘tgan`,
        description: "Zudlik bilan topshirish muddatini tekshiring.",
        link: "/services",
      });
    }
    if (pendingRequestsCount > 0) {
      alerts.push({
        id: "salary-req",
        type: "warning",
        title: `${pendingRequestsCount} ta qo‘shimcha pul so‘rovi kutilmoqda`,
        description: "Xodimlarning avans so‘rovlarini ko‘rib chiqing.",
        link: "/salary-requests",
      });
    }
    if (totalCustomerDebt > 0) {
      alerts.push({
        id: "debt",
        type: "info",
        title: "Mijozlarda qarzdorlik mavjud",
        description: "Qarzdor buyurtmalar bo‘yicha to‘lovlarni nazorat qiling.",
        link: "/services",
      });
    }

    return res.status(200).send({
      stats: {
        todayIncome,
        todayExpenses,
        cashBalance,
        totalCustomers: activeCustomersCount,
        activeOrders,
        completedOrders,
        totalCustomerDebt,
        totalPayableSalary,
      },
      charts: {
        dailyIncomeExpense,
        weeklySales,
        monthlyFinancial,
        orderStatuses,
      },
      recentOrders,
      recentPayments,
      recentExpenses,
      upcomingDeadlines,
      todayAttendance,
      alerts,
    });
  } catch (err) {
    return res.status(500).send({ message: "Boshqaruv paneli ma’lumotlarini olishda xatolik yuz berdi." });
  }
};
