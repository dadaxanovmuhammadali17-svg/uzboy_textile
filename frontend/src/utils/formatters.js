/**
 * O'zbek so'mi formatlash: 1 500 000 so'm
 */
export const formatCurrency = (amount, withUnit = true) => {
  const num = Number(amount);
  if (Number.isNaN(num)) {
    return withUnit ? '0 so‘m' : '0';
  }
  const rounded = Math.round(num);
  const formatted = rounded
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return withUnit ? `${formatted} so‘m` : formatted;
};

/**
 * Kasrli summa (kunlik ish haqi va h.k.): 115 384,62 so'm
 */
export const formatDecimalCurrency = (amount, withUnit = true) => {
  const num = Number(amount);
  if (Number.isNaN(num)) {
    return withUnit ? '0 so‘m' : '0';
  }
  const fixed = num.toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const value = decPart === '00' ? formattedInt : `${formattedInt},${decPart}`;
  return withUnit ? `${value} so‘m` : value;
};

/**
 * Sana formati: DD.MM.YYYY
 */
export const formatDate = (dateInput) => {
  if (!dateInput) return '—';
  // If already YYYY-MM-DD
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [y, m, d] = dateInput.split('-');
    return `${d}.${m}.${y}`;
  }
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
};

/**
 * 24-soatlik vaqt formati: HH:MM
 */
export const formatTime = (dateInput) => {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

/**
 * Sana va vaqt: DD.MM.YYYY HH:MM
 */
export const formatDateTime = (dateInput) => {
  if (!dateInput) return '—';
  return `${formatDate(dateInput)} ${formatTime(dateInput)}`;
};

/**
 * Bugungi sana YYYY-MM-DD formatda (input[type="date"] uchun)
 */
export const getTodayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * Joriy oy YYYY-MM formatda
 */
export const getCurrentMonthISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

/**
 * Muddat o'tib ketganligini tekshirish
 */
export const isOverdue = (deadlineISO, status) => {
  if (!deadlineISO) return false;
  if (status === 'topshirildi' || status === 'bekor_qilindi') return false;
  const today = getTodayISO();
  return deadlineISO < today;
};

/**
 * Telefon raqamini tartibli ko'rsatish
 */
export const formatPhone = (phone) => {
  if (!phone) return '—';
  return phone;
};

/**
 * O'zbekcha oy nomlari
 */
export const UZBEK_MONTHS = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'Iyun',
  'Iyul',
  'Avgust',
  'Sentabr',
  'Oktabr',
  'Noyabr',
  'Dekabr',
];

export const formatUzbekLongDate = (date = new Date()) => {
  const day = date.getDate();
  const month = UZBEK_MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return `${day}-${month}, ${year}-yil`;
};
