import { useEffect, useMemo, useState } from 'react';
import { Activity } from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import customerApi from '../../services/customerApi';

const FILTERS = ['All', 'Enquiry', 'Deal', 'Appointment', 'Ticket', 'Note'];

export default function CustomerActivitiesPage() {
  const { syncTick } = useCustomerAuth();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    setLoading(true);
    customerApi
      .get('/customer/activities')
      .then((res) => setActivities(res.data?.activities || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [syncTick]);

  const filtered = useMemo(() => {
    return activities.filter((a) =>
      filter === 'All' ? true : a.type === filter
    );
  }, [activities, filter]);

  return (
    <PageTransition>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
          My Activities
        </h1>
        <p className="text-sm text-[#778398] mt-1">
          Chronological history of your enquiries, proposals, meetings, and
          support updates.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              filter === f
                ? 'bg-[#5367E8] text-white'
                : 'bg-white border border-[#E6EAF0] text-[#778398]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No activities recorded"
          description="Your interactions with NEXORA CRM will appear here chronologically."
        />
      ) : (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6 space-y-3">
          {filtered.map((act) => (
            <div
              key={act._id}
              className="p-4 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusBadge label={act.type} tone="in_progress" />
                  <h3 className="text-xs font-bold text-[#202B3C]">
                    {act.subject}
                  </h3>
                </div>
                <span className="text-[11px] text-[#778398]">
                  {new Date(act.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="text-xs text-[#202B3C] mt-1.5">{act.description}</p>
              <p className="text-[11px] text-[#778398] mt-1">
                Updated by {act.performedBy}
              </p>
            </div>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
