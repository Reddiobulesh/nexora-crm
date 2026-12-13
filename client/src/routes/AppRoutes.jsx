import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { ROLES, getDashboardPathByRole, useAuth } from '../context/AuthContext';
import ProtectedRoute from './ProtectedRoute';
import AppLayout from '../components/layout/AppLayout';

// Auth pages (Internal Staff)
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
import UnauthorizedPage from '../pages/auth/UnauthorizedPage';

// Role-based Internal Dashboards
import AdminDashboard from '../pages/admin/AdminDashboard';
import SalesDashboard from '../pages/sales/SalesDashboard';
import MarketingDashboard from '../pages/marketing/MarketingDashboard';

// Internal CRM Functional Pages
import LeadsPage from '../pages/leads/LeadsPage';
import LeadDetailsPage from '../pages/leads/LeadDetailsPage';
import CustomersPage from '../pages/customers/CustomersPage';
import CustomerProfilePage from '../pages/customers/CustomerProfilePage';
import PipelinePage from '../pages/pipeline/PipelinePage';
import DealsPage from '../pages/deals/DealsPage';
import DealDetailsPage from '../pages/deals/DealDetailsPage';
import ProductsPage from '../pages/products/ProductsPage';
import FollowupsPage from '../pages/followups/FollowupsPage';
import CampaignsPage from '../pages/campaigns/CampaignsPage';
import ActivitiesPage from '../pages/activities/ActivitiesPage';
import ReportsPage from '../pages/reports/ReportsPage';
import SupportPage from '../pages/support/SupportPage';
import AutomationPage from '../pages/automation/AutomationPage';
import EmployeesPage from '../pages/admin/EmployeesPage';
import NotificationsPage from '../pages/settings/NotificationsPage';
import AnnouncementsPage from '../pages/announcements/AnnouncementsPage';
import SettingsPage from '../pages/settings/SettingsPage';

// Customer Portal (4th Role-Based Dashboard & Portal)
import CustomerProtectedRoute from '../components/portal/CustomerProtectedRoute';
import CustomerLayout from '../components/portal/CustomerLayout';
import CustomerLoginPage from '../pages/portal/CustomerLoginPage';
import CustomerRegisterPage from '../pages/portal/CustomerRegisterPage';
import CustomerForgotPasswordPage from '../pages/portal/CustomerForgotPasswordPage';
import CustomerResetPasswordPage from '../pages/portal/CustomerResetPasswordPage';
import CustomerDashboardPage from '../pages/portal/CustomerDashboardPage';
import CustomerProfilePagePortal from '../pages/portal/CustomerProfilePage';
import CustomerEnquiriesPage from '../pages/portal/CustomerEnquiriesPage';
import CustomerDealsPage from '../pages/portal/CustomerDealsPage';
import CustomerAppointmentsPage from '../pages/portal/CustomerAppointmentsPage';
import CustomerActivitiesPage from '../pages/portal/CustomerActivitiesPage';
import CustomerTicketsPage from '../pages/portal/CustomerTicketsPage';
import CustomerNotificationsPage from '../pages/portal/CustomerNotificationsPage';
import CustomerDocumentsPage from '../pages/portal/CustomerDocumentsPage';
import CustomerSettingsPage from '../pages/portal/CustomerSettingsPage';

function RoleDashboardRedirect() {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={getDashboardPathByRole(user?.role)} replace />;
}

export default function AppRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public Staff Auth Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Public Customer Portal Auth Routes */}
        <Route path="/portal/login" element={<CustomerLoginPage />} />
        <Route path="/portal/register" element={<CustomerRegisterPage />} />
        <Route
          path="/portal/forgot-password"
          element={<CustomerForgotPasswordPage />}
        />
        <Route
          path="/portal/reset-password"
          element={<CustomerResetPasswordPage />}
        />

        {/* Protected Customer Portal Routes (Customer Role Only) */}
        <Route element={<CustomerProtectedRoute />}>
          <Route path="/portal" element={<CustomerLayout />}>
            <Route
              index
              element={<Navigate to="/portal/dashboard" replace />}
            />
            <Route
              path="dashboard"
              element={<CustomerDashboardPage />}
            />
            <Route path="profile" element={<CustomerProfilePagePortal />} />
            <Route path="enquiries" element={<CustomerEnquiriesPage />} />
            <Route path="deals" element={<CustomerDealsPage />} />
            <Route
              path="appointments"
              element={<CustomerAppointmentsPage />}
            />
            <Route path="activities" element={<CustomerActivitiesPage />} />
            <Route path="tickets" element={<CustomerTicketsPage />} />
            <Route
              path="notifications"
              element={<CustomerNotificationsPage />}
            />
            <Route
              path="announcements"
              element={<AnnouncementsPage portalMode />}
            />
            <Route path="documents" element={<CustomerDocumentsPage />} />
            <Route path="settings" element={<CustomerSettingsPage />} />
          </Route>
        </Route>

        {/* Protected Internal CRM Shell */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<RoleDashboardRedirect />} />
            <Route path="/dashboard" element={<RoleDashboardRedirect />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            {/* Admin Only */}
            <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/employees" element={<EmployeesPage />} />
              <Route path="/automation" element={<AutomationPage />} />
            </Route>

            {/* Sales Executive Only */}
            <Route element={<ProtectedRoute allowedRoles={[ROLES.SALES]} />}>
              <Route path="/sales/dashboard" element={<SalesDashboard />} />
            </Route>

            {/* Marketing Manager Only */}
            <Route element={<ProtectedRoute allowedRoles={[ROLES.MARKETING]} />}>
              <Route
                path="/marketing/dashboard"
                element={<MarketingDashboard />}
              />
            </Route>

            {/* Shared CRM Routes (Admin, Sales, Marketing) */}
            <Route
              element={
                <ProtectedRoute
                  allowedRoles={[ROLES.ADMIN, ROLES.SALES, ROLES.MARKETING]}
                />
              }
            >
              <Route path="/leads" element={<LeadsPage />} />
              <Route path="/leads/:id" element={<LeadDetailsPage />} />
              <Route path="/customers" element={<CustomersPage />} />
              <Route path="/customers/:id" element={<CustomerProfilePage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/announcements" element={<AnnouncementsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            {/* Admin + Sales Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.SALES]} />
              }
            >
              <Route path="/pipeline" element={<PipelinePage />} />
              <Route path="/deals" element={<DealsPage />} />
              <Route path="/deals/:id" element={<DealDetailsPage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/followups" element={<FollowupsPage />} />
              <Route path="/activities" element={<ActivitiesPage />} />
              <Route path="/support" element={<SupportPage />} />
            </Route>

            {/* Admin + Marketing Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.MARKETING]} />
              }
            >
              <Route path="/campaigns" element={<CampaignsPage />} />
            </Route>
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<RoleDashboardRedirect />} />
      </Routes>
    </AnimatePresence>
  );
}
