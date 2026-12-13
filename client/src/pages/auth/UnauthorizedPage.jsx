import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { getDashboardPathByRole, useAuth } from '../../context/AuthContext';

export default function UnauthorizedPage() {
  const { user } = useAuth();
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-[#E6EAF0] rounded-2xl p-8 text-center shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-[#202B3C]">Access Restricted</h1>
        <p className="text-sm text-[#778398] mt-2 leading-relaxed">
          Your current role does not have permission to open this workspace
          section.
        </p>
        <Link
          to={getDashboardPathByRole(user?.role)}
          className="mt-6 inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#5367E8] text-white text-sm font-semibold hover:bg-[#4255D6] transition-colors"
        >
          Return to My Dashboard
        </Link>
      </div>
    </div>
  );
}
