import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from './components/layout/MainLayout';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ToastNotification } from './components/ui/ToastNotification';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { CustomersPage } from './pages/CustomersPage';
import { ServicesPage } from './pages/ServicesPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { AttendancePage } from './pages/AttendancePage';
import { SalariesPage } from './pages/SalariesPage';
import { SalaryRequestsPage } from './pages/SalaryRequestsPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { CashPage } from './pages/CashPage';
import { ReportsPage } from './pages/ReportsPage';
import { ActivityLogsPage } from './pages/ActivityLogsPage';
import { UsersPage } from './pages/UsersPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/payments" element={<PaymentsPage />} />
            <Route path="/employees" element={<EmployeesPage />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route path="/salaries" element={<SalariesPage />} />
            <Route path="/salary-requests" element={<SalaryRequestsPage />} />
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/cash" element={<CashPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/activity-logs" element={<ActivityLogsPage />} />
            <Route path="/settings" element={<SettingsPage />} />

            <Route element={<ProtectedRoute allowedRoles={['SuperAdmin']} />}>
              <Route path="/users" element={<UsersPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastNotification />
    </>
  );
}
