import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, CheckCheck } from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { useToast } from '../../context/ToastContext';
import customerApi from '../../services/customerApi';
import { resolveNotificationRoute } from '../../utils/notificationLinks';

export default function CustomerNotificationsPage() {
  const navigate = useNavigate();
  const { syncTick } = useCustomerAuth();
  const { addToast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    setLoading(true);
    customerApi
      .get('/customer/notifications')
      .then((res) => setNotifications(res.data?.notifications || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [syncTick]);

  const markRead = async (id) => {
    await customerApi.put(`/customer/notifications/${id}/read`).catch(() => {});
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, read: true } : n))
    );
  };

  const markAllRead = async () => {
    await customerApi.put('/customer/notifications/read-all').catch(() => {});
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    addToast({
      title: 'All read',
      message: 'Notifications marked as read.',
      type: 'success',
    });
  };

  const visible =
    filter === 'Unread'
      ? notifications.filter((n) => !n.read)
      : notifications;

  return (
    <PageTransition>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            Notifications
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            Real-time updates on your enquiries, proposals, meetings, and
            tickets.
          </p>
        </div>
        <button
          type="button"
          onClick={markAllRead}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E6EAF0] bg-white hover:bg-[#F5F7FB] text-xs font-semibold cursor-pointer self-start"
        >
          <CheckCheck className="w-4 h-4 text-[#5367E8]" />
          Mark All Read
        </button>
      </div>

      <div className="flex gap-2 mb-5">
        {['All', 'Unread'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              filter === tab
                ? 'bg-[#5367E8] text-white'
                : 'bg-white border border-[#E6EAF0] text-[#778398]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description="You are completely caught up."
        />
      ) : (
        <div className="space-y-3">
          {visible.map((n) => (
            <div
              key={n._id}
              onClick={async () => {
                await markRead(n._id);
                navigate(resolveNotificationRoute(n, true));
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
