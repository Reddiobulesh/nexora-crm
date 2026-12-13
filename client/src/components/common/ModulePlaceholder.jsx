import { Link } from 'react-router-dom';
import { ArrowLeft, Layers } from 'lucide-react';
import PageTransition from './PageTransition';
import { getDashboardPathByRole, useAuth } from '../../context/AuthContext';

export default function ModulePlaceholder({ title, phase, description }) {
  const { user } = useAuth();

  return (
    <PageTransition>
      <div className="bg-white border border-[#E6EAF0] rounded-2xl p-8 sm:p-10 max-w-2xl mx-auto mt-6 text-center shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-[#5367E8]/10 text-[#5367E8] flex items-center justify-center mx-auto mb-4">
          <Layers className="w-6 h-6" />
        </div>
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#12A8A0]/10 text-[#12A8A0]">
          Scheduled for {phase}
        </span>
        <h1 className="text-2xl font-bold text-[#202B3C] mt-3">{title}</h1>
        <p className="text-sm text-[#778398] mt-2 leading-relaxed">
          {description}
        </p>
        <Link
          to={getDashboardPathByRole(user?.role)}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </div>
    </PageTransition>
  );
}
