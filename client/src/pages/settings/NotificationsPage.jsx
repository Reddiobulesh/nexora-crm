import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, CheckCheck, Trash2 } from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { useCrm } from '../../context/CrmContext';
import { useToast } from '../../context/ToastContext';
import { resolveNotificationRoute } from '../../utils/notificationLinks';

const CATEGORIES = ['All', 'Unread', 'Leads', 'Deals', 'Tasks', 'Campaigns'];

export default function NotificationsPage() {
  const navigate = useNavigate();
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
  } = useCrm();
  const { addToast } = useToast();

  const [filter, setFilter] = useState('All');

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (filter === 'All') return true;
      if (filter === 'Unread') return !n.read;
      return n.category === filter;
    });
  }, [notifications, filter]);

  return (
    <PageTransition>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            Notification Center
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            Real-time alerts for lead assignments, pipeline updates, tasks, and
            email campaigns.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              markAllNotificationsRead();
              addToast({
                title: 'All caught up',
                message: 'All notifications marked as read.',
                type: 'success',
              });
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6EAF0] bg-white hover:bg-[#F5F7FB] text-xs font-semibold cursor-pointer"
          >
            <CheckCheck className="w-4 h-4 text-[#5367E8]" />
            Mark All Read
          </button>
          <button
            type="button"
            onClick={() => {
              clearNotifications();
              addToast({
                title: 'Notifications cleared',
                message: 'Feed cleared.',
                type: 'info',
              });
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6EAF0] bg-white hover:bg-rose-50 text-xs font-semibold text-rose-600 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Clear All
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              filter === cat
                ? 'bg-[#5367E8] text-white'
                : 'bg-white border border-[#E6EAF0] text-[#778398]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description="Events from leads, deals, tasks, and campaigns will appear here in real time."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => (
            <div
              key={n._id}
              onClick={() => {
                markNotificationRead(n._id);
                navigate(resolveNotificationRoute(n, false));
              }}
              className={`bg-white border rounded-2xl p-4 flex items-start justify-between gap-4 cursor-pointer hover:border-[#5367E8] transition-colors ${
                !n.read
                  ? 'border-[#5367E8]/40 bg-[#5367E8]/[0.02]'
                  : 'border-[#E6EAF0]'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  {!n.read && (
                    <span className="w-2 h-2 rounded-full bg-[#5367E8]" />
                  )}
                  <h3 className="text-sm font-semibold text-[#202B3C]">
                    {n.title}
                  </h3>
                  <StatusBadge label={n.category} tone="in_progress" />
                </div>
                <p className="text-xs text-[#778398] mt-1">{n.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] text-[#778398]">
                  {new Date(n.createdAt).toLocaleString()}
                </span>
                <ArrowRight className="w-4 h-4 text-[#5367E8]" />
              </div>
            </div>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
