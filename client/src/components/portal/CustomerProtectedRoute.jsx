import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useCustomerAuth } from '../../context/CustomerAuthContext';

export default function CustomerProtectedRoute() {
  const { isCustomerAuthenticated, loading } = useCustomerAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F7FB] flex items-center justify-center">
        <div className="w-9 h-9 rounded-full border-4 border-[#E6EAF0] border-t-[#5367E8] animate-spin" />
      </div>
    );
  }

  if (!isCustomerAuthenticated) {
    return (
      <Navigate to="/portal/login" state={{ from: location }} replace />
    );
  }

  return <Outlet />;
}
