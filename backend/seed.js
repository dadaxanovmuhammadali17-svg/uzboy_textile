const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });
const bcrypt = require("bcryptjs");
const {
  sequelize,
  User,
  Customer,
  Service,
  Payment,
  Employee,
  Attendance,
  Expense,
  CashSession,
  Setting,
} = require("./models");
const { getTodayISO } = require("./utils/helpers");
const { calculateAndSyncEmployeeSalary } = require("./utils/salaryCalculator");

const seedDatabase = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();

    const existingSettings = await Setting.findOne();
    if (!existingSettings) {
      await Setting.create({
        companyName: "Uzboy Textile",
        companyPhone: "+998 90 123 45 67",
        currency: "O‘zbek so‘mi (so‘m)",
        workingDaysPerMonth: 26,
        workSchedule: "Dushanba – Shanba",
        restDays: "Yakshanba",
        standardWorkHours: "09:00 – 18:00",
        dailySalaryMethod: "Oylik maosh / Oylik ish kunlari soni",
        overtimeMultiplier: 1,
        lateMultiplier: 1,
        halfDayRatio: 0.5,
      });
    }

    const defaultUsers = [
      {
        fullName: "Sardorbek Karimov",
        username: "sardor_boshliq",
        phone: "+998 90 111 22 33",
        password: await bcrypt.hash("admin123", 10),
        role: "SuperAdmin",
        isActive: true,
        permissions: ["all"],
      },
      {
        fullName: "Dilshodbek Toshmatov",
        username: "dilshod_admin",
        phone: "+998 91 234 56 78",
        password: await bcrypt.hash("admin123", 10),
        role: "Admin",
        isActive: true,
        permissions: [
          "customers",
          "services",
          "payments",
          "employees",
          "attendance",
          "expenses",
          "cash",
          "reports",
        ],
      },
    ];

    for (const userData of defaultUsers) {
      const exists = await User.findOne({ where: { username: userData.username } });
      if (!exists) {
        await User.create(userData);
      }
    }

    const adminUser = await User.findOne({ where: { username: "dilshod_admin" } });
    const superUser = await User.findOne({ where: { username: "sardor_boshliq" } });
    const creatorId = (adminUser && adminUser.id) || (superUser && superUser.id);
    const today = getTodayISO();

    const customerCount = await Customer.count();
    if (customerCount === 0) {
      const c1 = await Customer.create({
        fullName: "Alisher Valiyev",
        phone: "+998 90 321 44 55",
        companyName: "Nur Textile Savdo",
        address: "Toshkent sh., Chilonzor tumani",
        notes: "Doimiy ulgurji mijoz",
        isActive: true,
      });

      const c2 = await Customer.create({
        fullName: "Bahodir Usmonov",
        phone: "+998 93 777 12 34",
        companyName: "Comfort Wear",
        address: "Namangan sh., Markaziy ko‘cha 12",
        notes: "Futbolka va xudi buyurtmalari",
        isActive: true,
      });

      const year = new Date().getFullYear();
      const deadlineDate = new Date();
      deadlineDate.setDate(deadlineDate.getDate() + 5);
      const deadlineISO = deadlineDate.toISOString().slice(0, 10);

      const s1 = await Service.create({
        orderNumber: `XB-${year}-001`,
        customerId: c1.id,
        clothingType: "Futbolka (oversize)",
        brandName: "Uzboy Classic",
        quantity: 200,
        unitPrice: 28000,
        discount: 200000,
        totalAmount: 5400000,
        paidAmount: 2400000,
        remainingAmount: 3000000,
        deadline: deadlineISO,
        status: "jarayonda",
        notes: "100% paxta mato",
        timeline: [{ status: "yangi", date: new Date().toISOString(), by: "Seed" }],
        createdBy: creatorId,
      });

      await Service.create({
        orderNumber: `XB-${year}-002`,
        customerId: c2.id,
        clothingType: "Xudi (qalin)",
        brandName: "Comfort Line",
        quantity: 100,
        unitPrice: 65000,
        discount: 0,
        totalAmount: 6500000,
        paidAmount: 0,
        remainingAmount: 6500000,
        deadline: deadlineISO,
        status: "yangi",
        notes: "Qora va kulrang ranglarda",
        timeline: [{ status: "yangi", date: new Date().toISOString(), by: "Seed" }],
        createdBy: creatorId,
      });

      await Payment.create({
        paymentNumber: `TL-${year}-001`,
        customerId: c1.id,
        serviceId: s1.id,
        amount: 2400000,
        paymentMethod: "naqd",
        paymentDate: today,
        notes: "Oldindan to‘lov",
        createdBy: creatorId,
      });

      await CashSession.create({
        date: today,
        openingBalance: 1000000,
        cashIn: 2400000,
        cashOut: 250000,
        cardIn: 0,
        bankIn: 0,
        expectedBalance: 3150000,
        openedAt: new Date(),
        openedBy: creatorId,
        status: "ochiq",
        notes: "Boshlang‘ich kassa smenasi",
      });
    }

    const employeeCount = await Employee.count();
    if (employeeCount === 0) {
      const e1 = await Employee.create({
        fullName: "Zuhra Karimova",
        phone: "+998 90 555 01 01",
        position: "Bosh tikuvchi",
        startDate: "2025-03-01",
        monthlySalary: 5200000,
        isActive: true,
      });
      const e2 = await Employee.create({
        fullName: "Javohir Qodirov",
        phone: "+998 91 555 02 02",
        position: "Bichuvchi (zakroyshik)",
        startDate: "2025-05-15",
        monthlySalary: 4680000,
        isActive: true,
      });

      await Attendance.create({
        employeeId: e1.id,
        date: today,
        status: "keldi",
        notes: "",
        createdBy: creatorId,
      });
      await Attendance.create({
        employeeId: e2.id,
        date: today,
        status: "keldi",
        notes: "",
        createdBy: creatorId,
      });

      const currentMonth = today.slice(0, 7);
      await calculateAndSyncEmployeeSalary(e1, currentMonth);
      await calculateAndSyncEmployeeSalary(e2, currentMonth);
    }

    const expenseCount = await Expense.count();
    if (expenseCount === 0) {
      await Expense.create({
        category: "ovqatlanish",
        amount: 250000,
        recipient: "Oshxona",
        reason: "Xodimlar tushligi",
        paymentMethod: "naqd",
        expenseDate: today,
        notes: "",
        createdBy: creatorId,
      });
    }

    console.log("Seed completed successfully.");
    process.exit(0);
  } catch (err) {
    console.error("Seed failed:", err.message);
    process.exit(1);
  }
};

seedDatabase();
