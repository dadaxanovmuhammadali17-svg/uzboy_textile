const { ActivityLog, Setting } = require("../models");

const ROLE_MAP = {
  superadmin: "SuperAdmin",
  admin: "Admin",
};

const SERVICE_STATUS_MAP = {
  new: "yangi",
  yangi: "yangi",
  inprogress: "jarayonda",
  in_progress: "jarayonda",
  jarayonda: "jarayonda",
  completed: "tayyor",
  tayyor: "tayyor",
  delivered: "topshirildi",
  topshirildi: "topshirildi",
  cancelled: "bekor_qilindi",
  bekor_qilindi: "bekor_qilindi",
};

const PAYMENT_METHOD_MAP = {
  cash: "naqd",
  naqd: "naqd",
  card: "plastik_karta",
  plastik_karta: "plastik_karta",
  bank: "bank_otkazmasi",
  bank_otkazmasi: "bank_otkazmasi",
};

const ATTENDANCE_STATUS_MAP = {
  came: "keldi",
  keldi: "keldi",
  absent: "kelmadi",
  kelmadi: "kelmadi",
  late: "kechikdi",
  kechikdi: "kechikdi",
  halfday: "yarim_kun",
  half_day: "yarim_kun",
  yarim_kun: "yarim_kun",
  dayoff: "dam_olish",
  day_off: "dam_olish",
  dam_olish: "dam_olish",
};

const SALARY_PAYMENT_TYPE_MAP = {
  salary: "oylik",
  oylik: "oylik",
  weekly: "haftalik",
  haftalik: "haftalik",
  advance: "avans",
  avans: "avans",
};

const SALARY_REQUEST_STATUS_MAP = {
  pending: "kutilmoqda",
  kutilmoqda: "kutilmoqda",
  approved: "tasdiqlandi",
  tasdiqlandi: "tasdiqlandi",
  rejected: "rad_etildi",
  rad_etildi: "rad_etildi",
};

const EXPENSE_CATEGORY_MAP = {
  lunch: "ovqatlanish",
  ovqatlanish: "ovqatlanish",
  water: "suv",
  suv: "suv",
  electricity: "elektr_energiyasi",
  elektr_energiyasi: "elektr_energiyasi",
  transport: "transport",
  rent: "ijara",
  ijara: "ijara",
  equipment: "jihozlar",
  jihozlar: "jihozlar",
  other: "boshqa",
  boshqa: "boshqa",
};

const CASH_STATUS_MAP = {
  open: "ochiq",
  ochiq: "ochiq",
  closed: "yopiq",
  yopiq: "yopiq",
};

const normalizeEnum = (map, value) => {
  if (value === undefined || value === null) return value;
  const key = String(value).trim().toLowerCase();
  return map[key] || value;
};

const getTodayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const getCurrentMonthISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
};

const isServiceOverdue = (deadline, status) => {
  if (!deadline) return false;
  if (status === "topshirildi" || status === "bekor_qilindi") return false;
  return String(deadline).slice(0, 10) < getTodayISO();
};

const parseMonthParam = (monthStr) => {
  const target = monthStr || getCurrentMonthISO();
  const [yearStr, monthNumStr] = String(target).split("-");
  const year = Number(yearStr);
  const month = Number(monthNumStr);
  if (!year || !month || month < 1 || month > 12) {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      monthStr: getCurrentMonthISO(),
    };
  }
  return {
    year,
    month,
    monthStr: `${year}-${String(month).padStart(2, "0")}`,
  };
};

const getMonthBounds = (year, month) => {
  const mm = String(month).padStart(2, "0");
  const lastDay = new Date(year, month, 0).getDate();
  return {
    startDate: `${year}-${mm}-01`,
    endDate: `${year}-${mm}-${String(lastDay).padStart(2, "0")}`,
  };
};

const parseBooleanQuery = (val) => val === true || val === "true" || val === "1";

const getSystemSettings = async (transaction = null) => {
  let settings = await Setting.findOne({ order: [["id", "ASC"]], transaction });
  if (!settings) {
    settings = await Setting.create({}, { transaction });
  }
  return settings;
};

const logActivity = async ({ user, action, module, description = "" }, transaction = null) => {
  try {
    await ActivityLog.create(
      {
        userId: user ? user.id : null,
        userName: user ? user.fullName : "Tizim",
        userRole: user ? user.role : "Admin",
        action,
        module,
        description,
      },
      transaction ? { transaction } : {}
    );
  } catch (err) {
    // Activity log failures must not crash the main request
  }
};

const formatServiceResponse = (service) => {
  const plain = service.toJSON ? service.toJSON() : { ...service };
  const customer = plain.customer || null;
  const createdAtDate = plain.createdAt
    ? new Date(plain.createdAt).toISOString().slice(0, 10)
    : getTodayISO();

  return {
    ...plain,
    note: plain.notes || "",
    remainingDebt: Number(plain.remainingAmount || 0),
    remainingAmount: Number(plain.remainingAmount || 0),
    totalAmount: Number(plain.totalAmount || 0),
    paidAmount: Number(plain.paidAmount || 0),
    unitPrice: Number(plain.unitPrice || 0),
    discount: Number(plain.discount || 0),
    customerName: customer ? customer.fullName : plain.customerName || "Noma’lum mijoz",
    customerPhone: customer ? customer.phone : plain.customerPhone || "",
    customerCompany: customer ? customer.companyName || "" : plain.customerCompany || "",
    createdByName: plain.creator ? plain.creator.fullName : plain.createdByName || "Tizim",
    isOverdue: isServiceOverdue(plain.deadline, plain.status),
    createdAtISO: plain.createdAt,
    createdDate: createdAtDate,
  };
};

const formatPaymentResponse = (payment) => {
  const plain = payment.toJSON ? payment.toJSON() : { ...payment };
  const customer = plain.customer || null;
  const service = plain.service || null;

  return {
    ...plain,
    method: plain.paymentMethod,
    date: plain.paymentDate,
    note: plain.notes || "",
    amount: Number(plain.amount || 0),
    customerName: customer ? customer.fullName : plain.customerName || "Noma’lum mijoz",
    orderNumber: service ? service.orderNumber : plain.orderNumber || "—",
    clothingType: service ? service.clothingType : plain.clothingType || "",
    brandName: service ? service.brandName : plain.brandName || "",
    receivedBy: plain.creator ? plain.creator.fullName : plain.receivedBy || "Tizim",
  };
};

const formatCashSessionResponse = (session) => {
  if (!session) return null;
  const plain = session.toJSON ? session.toJSON() : { ...session };
  return {
    ...plain,
    openingBalance: Number(plain.openingBalance || 0),
    cashIn: Number(plain.cashIn || 0),
    cashOut: Number(plain.cashOut || 0),
    cardIn: Number(plain.cardIn || 0),
    bankIn: Number(plain.bankIn || 0),
    expectedBalance: Number(plain.expectedBalance || 0),
    expectedCashBalance: Number(plain.expectedBalance || 0),
    closingBalance: plain.closingBalance !== null ? Number(plain.closingBalance) : null,
    actualCashBalance: plain.closingBalance !== null ? Number(plain.closingBalance) : null,
    difference: plain.difference !== null ? Number(plain.difference) : null,
    discrepancy: plain.difference !== null ? Number(plain.difference) : null,
    openedBy: plain.opener ? plain.opener.fullName : plain.openedBy,
    openedById: plain.openedBy,
    closedBy: plain.closer ? plain.closer.fullName : plain.closedBy,
    closedById: plain.closedBy,
    note: plain.notes || "",
  };
};

module.exports = {
  ROLE_MAP,
  SERVICE_STATUS_MAP,
  PAYMENT_METHOD_MAP,
  ATTENDANCE_STATUS_MAP,
  SALARY_PAYMENT_TYPE_MAP,
  SALARY_REQUEST_STATUS_MAP,
  EXPENSE_CATEGORY_MAP,
  CASH_STATUS_MAP,
  normalizeEnum,
  getTodayISO,
  getCurrentMonthISO,
  isServiceOverdue,
  parseMonthParam,
  getMonthBounds,
  parseBooleanQuery,
  getSystemSettings,
  logActivity,
  formatServiceResponse,
  formatPaymentResponse,
  formatCashSessionResponse,
};
