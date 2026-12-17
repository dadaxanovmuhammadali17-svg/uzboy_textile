export const NAV_ITEMS = [
  { key: 'dashboard', label: 'Boshqaruv paneli', path: '/', icon: 'LayoutDashboard' },
  { key: 'customers', label: 'Mijozlar', path: '/customers', icon: 'Users' },
  { key: 'services', label: 'Xizmat buyurtmalari', path: '/services', icon: 'Scissors' },
  { key: 'payments', label: 'To‘lovlar', path: '/payments', icon: 'CreditCard' },
  { key: 'employees', label: 'Xodimlar', path: '/employees', icon: 'UserCheck' },
  { key: 'attendance', label: 'Davomat', path: '/attendance', icon: 'CalendarCheck' },
  { key: 'salaries', label: 'Ish haqi', path: '/salaries', icon: 'Wallet' },
  { key: 'salary-requests', label: 'Qo‘shimcha pul so‘rovlari', path: '/salary-requests', icon: 'HandCoins' },
  { key: 'expenses', label: 'Xarajatlar', path: '/expenses', icon: 'Receipt' },
  { key: 'cash', label: 'Kassa', path: '/cash', icon: 'Vault' },
  { key: 'reports', label: 'Hisobotlar', path: '/reports', icon: 'BarChart3' },
  { key: 'activity-logs', label: 'Faoliyat tarixi', path: '/activity-logs', icon: 'History' },
  { key: 'users', label: 'Foydalanuvchilar', path: '/users', icon: 'ShieldCheck', roles: ['SuperAdmin'] },
  { key: 'settings', label: 'Sozlamalar', path: '/settings', icon: 'Settings' },
];

export const SERVICE_STATUSES = [
  { value: 'yangi', label: 'Yangi' },
  { value: 'jarayonda', label: 'Jarayonda' },
  { value: 'tayyor', label: 'Tayyor' },
  { value: 'topshirildi', label: 'Topshirildi' },
  { value: 'bekor_qilindi', label: 'Bekor qilindi' },
];

export const PAYMENT_METHODS = [
  { value: 'naqd', label: 'Naqd' },
  { value: 'plastik_karta', label: 'Plastik karta' },
  { value: 'bank_otkazmasi', label: 'Bank o‘tkazmasi' },
];

export const ATTENDANCE_STATUSES = [
  { value: 'keldi', label: 'Keldi' },
  { value: 'kelmadi', label: 'Kelmadi' },
  { value: 'kechikdi', label: 'Kechikdi' },
  { value: 'yarim_kun', label: 'Yarim kun' },
  { value: 'dam_olish', label: 'Dam olish kuni' },
];

export const SALARY_REQUEST_STATUSES = [
  { value: 'kutilmoqda', label: 'Kutilmoqda' },
  { value: 'tasdiqlandi', label: 'Tasdiqlandi' },
  { value: 'rad_etildi', label: 'Rad etildi' },
];

export const EXPENSE_CATEGORIES = [
  { value: 'ovqatlanish', label: 'Ovqatlanish' },
  { value: 'suv', label: 'Suv' },
  { value: 'elektr_energiyasi', label: 'Elektr energiyasi' },
  { value: 'transport', label: 'Transport' },
  { value: 'ijara', label: 'Ijara' },
  { value: 'jihozlar', label: 'Jihozlar' },
  { value: 'boshqa', label: 'Boshqa xarajatlar' },
];

export const STATUS_LABELS = {
  // Xizmat buyurtmalari
  yangi: 'Yangi',
  jarayonda: 'Jarayonda',
  tayyor: 'Tayyor',
  topshirildi: 'Topshirildi',
  bekor_qilindi: 'Bekor qilindi',
  // Davomat
  keldi: 'Keldi',
  kelmadi: 'Kelmadi',
  kechikdi: 'Kechikdi',
  yarim_kun: 'Yarim kun',
  dam_olish: 'Dam olish kuni',
  // So'rovlar
  kutilmoqda: 'Kutilmoqda',
  tasdiqlandi: 'Tasdiqlandi',
  rad_etildi: 'Rad etildi',
  // Umumiy holatlar
  faol: 'Faol',
  nofaol: 'Nofaol',
  ochiq: 'Ochiq',
  yopiq: 'Yopiq',
  // To'lov turlari
  naqd: 'Naqd',
  plastik_karta: 'Plastik karta',
  bank_otkazmasi: 'Bank o‘tkazmasi',
  // Xarajat turlari
  ovqatlanish: 'Ovqatlanish',
  suv: 'Suv',
  elektr_energiyasi: 'Elektr energiyasi',
  transport: 'Transport',
  ijara: 'Ijara',
  jihozlar: 'Jihozlar',
  boshqa: 'Boshqa xarajatlar',
  // Rollar
  SuperAdmin: 'Bosh administrator',
  Admin: 'Administrator',
};

export const CLOTHING_TYPE_SUGGESTIONS = [
  'Futbolka',
  'Polo ko‘ylak',
  'Xudi (Hoodie)',
  'Svitshot',
  'Kurtka',
  'Kepka',
  'Maxsus ish kiyimi',
  'Xalat',
  'Fartuk',
  'Shim',
];

export const USER_ROLES = [
  { value: 'SuperAdmin', label: 'Bosh administrator (SuperAdmin)' },
  { value: 'Admin', label: 'Administrator (Admin)' },
];
