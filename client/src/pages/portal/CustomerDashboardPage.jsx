import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bell,
  Briefcase,
  CalendarClock,
  HelpCircle,
  LifeBuoy,
  Mail,
  Phone,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import KpiCard from '../../components/common/KpiCard';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import customerApi from '../../services/customerApi';
import { resolveNotificationRoute } from '../../utils/notificationLinks';

export default function CustomerDashboardPage() {
  const navigate = useNavigate();
  const { customer, syncTick } = useCustomerAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedActivity, setSelectedActivity] = useState(null);

  useEffect(() => {
    setLoading(true);
    customerApi
      .get('/customer/dashboard')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [syncTick]);

  const stats = data?.stats || {
    totalEnquiries: 0,
    activeEnquiries: 0,
    openDeals: 0,
    upcomingAppointments: 0,
    openTickets: 0,
  };

  const rep = data?.assignedSalesRep || customer?.assignedSalesRep;

  return (
    <PageTransition>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
              Welcome back, {customer?.name?.split(' ')[0] || 'Customer'}
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#12A8A0]/10 text-[#12A8A0]">
              <Sparkles className="w-3 h-3" />
              Live Sync
            </span>
          </div>
          <p className="text-sm text-[#778398] mt-1">
            {customer?.company} · Real-time overview of your enquiries, deals,
            appointments, and support.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/portal/enquiries"
            className="px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold shadow-sm"
          >
            + Submit Enquiry
          </Link>
          <Link
            to="/portal/appointments"
            className="px-4 py-2 rounded-xl bg-white border border-[#E6EAF0] hover:border-[#5367E8] text-xs font-semibold text-[#202B3C]"
          >
            Book Appointment
          </Link>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <>
          {/* 5 Required Customer Overview KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            <KpiCard
              title="Total Enquiries"
              value={stats.totalEnquiries}
              subtitle="All submitted requests"
              icon={HelpCircle}
              accent="primary"
              to="/portal/enquiries"
            />
            <KpiCard
              title="Active Enquiries"
              value={stats.activeEnquiries}
              subtitle="In progress with team"
              icon={Sparkles}
              accent="secondary"
              to="/portal/enquiries"
            />
            <KpiCard
              title="Open Deals"
              value={stats.openDeals}
              subtitle="Active proposals"
              icon={Briefcase}
              accent="primary"
              to="/portal/deals"
            />
            <KpiCard
              title="Upcoming Appointments"
              value={stats.upcomingAppointments}
              subtitle="Scheduled meetings"
              icon={CalendarClock}
              accent="secondary"
              to="/portal/appointments"
            />
            <KpiCard
              title="Open Support Tickets"
              value={stats.openTickets}
              subtitle="Awaiting resolution"
              icon={LifeBuoy}
              accent="amber"
              to="/portal/tickets"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent Activities */}
            <div className="lg:col-span-2 bg-white border border-[#E6EAF0] rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#5367E8]" />
                  <h2 className="text-base font-semibold text-[#202B3C]">
                    Recent Activities
                  </h2>
                </div>
                <Link
                  to="/portal/activities"
                  className="text-xs font-semibold text-[#5367E8] hover:underline"
                >
                  View all
                </Link>
              </div>
              {(data?.recentActivities || []).length === 0 ? (
                <p className="text-xs text-[#778398] py-4">
                  No recent activity yet. Submit an enquiry or book a meeting to
                  get started.
                </p>
              ) : (
                <div className="divide-y divide-[#E6EAF0]">
                  {data.recentActivities.map((act) => (
                    <div
                      key={act._id}
                      onClick={() => setSelectedActivity(act)}
                      className="py-3 px-2 -mx-2 rounded-xl hover:bg-[#F5F7FB] flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#202B3C]">
                          {act.subject}
                        </p>
                        <p className="text-xs text-[#778398] mt-0.5">
                          {act.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge label={act.type} tone="in_progress" />
                        <span className="text-[11px] text-[#778398]">
                          {new Date(act.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Assigned Sales Rep + Latest Notifications */}
            <div className="space-y-6">
              <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <UserCheck className="w-4 h-4 text-[#5367E8]" />
                  <h2 className="text-sm font-bold text-[#202B3C]">
                    Your Sales Representative
                  </h2>
                </div>
                {rep ? (
                  <div className="p-4 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] space-y-2">
                    <p className="text-sm font-bold text-[#202B3C]">
                      {rep.name}
                    </p>
                    <p className="text-xs text-[#12A8A0] font-medium">
                      {rep.jobTitle} · {rep.department}
                    </p>
                    <div className="pt-2 space-y-1 text-xs text-[#778398]">
                      <p className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5" />
                        {rep.email}
                      </p>
                      {rep.phone && (
                        <p className="flex items-center gap-2">
                          <Phone className="w-3.5 h-3.5" />
                          {rep.phone}
                        </p>
                      )}
                    </div>
                    <Link
                      to="/portal/appointments"
                      className="mt-2 inline-block text-xs font-semibold text-[#5367E8] hover:underline"
                    >
                      Schedule a meeting →
                    </Link>
                  </div>
                ) : (
                  <p className="text-xs text-[#778398]">
                    A dedicated representative will be assigned shortly.
                  </p>
                )}
              </div>

              <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#5367E8]" />
                    <h2 className="text-sm font-bold text-[#202B3C]">
                      Latest Notifications
                    </h2>
                  </div>
                  <Link
                    to="/portal/notifications"
                    className="text-xs font-semibold text-[#5367E8] hover:underline"
                  >
                    See all
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {(data?.latestNotifications || []).length === 0 ? (
                    <p className="text-xs text-[#778398]">No alerts yet.</p>
                  ) : (
                    data.latestNotifications.slice(0, 4).map((n) => (
                      <div
                        key={n._id}
                        onClick={async () => {
                          await customerApi
                            .put(`/customer/notifications/${n._id}/read`)
                            .catch(() => {});
                          navigate(resolveNotificationRoute(n, true));
                        }}
                        className="p-3 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] hover:border-[#5367E8] cursor-pointer transition-colors flex items-start justify-between gap-2"
                      >
                        <div>
                          <p className="text-xs font-semibold text-[#202B3C]">
                            {n.title}
                          </p>
                          <p className="text-[11px] text-[#778398] mt-0.5">
                            {n.message}
                          </p>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#5367E8] shrink-0 mt-0.5" />
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
      <Modal
        open={Boolean(selectedActivity)}
        onClose={() => setSelectedActivity(null)}
        title={selectedActivity?.subject || 'Activity Detail'}
        subtitle={
          selectedActivity
            ? `${selectedActivity.type} · ${new Date(selectedActivity.createdAt).toLocaleString()}`
            : ''
        }
      >
        {selectedActivity && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] space-y-2">
              <div className="flex items-center justify-between">
                <StatusBadge label={selectedActivity.type} tone="in_progress" />
                <span className="text-[#778398]">
                  By {selectedActivity.performedBy || 'NEXORA Team'}
                </span>
              </div>
              <p className="text-[#202B3C] leading-relaxed">
                {selectedActivity.description}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedActivity(null)}
                className="px-4 py-2 rounded-xl border border-[#E6EAF0] font-semibold cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const type = String(selectedActivity.type || '').toLowerCase();
                  const dest = type.includes('enquir')
                    ? '/portal/enquiries'
                    : type.includes('deal')
                      ? '/portal/deals'
                      : type.includes('appoint')
                        ? '/portal/appointments'
                        : type.includes('ticket')
                          ? '/portal/tickets'
                          : '/portal/activities';
                  setSelectedActivity(null);
                  navigate(dest);
                }}
                className="px-4 py-2 rounded-xl bg-[#5367E8] text-white font-semibold cursor-pointer"
              >
                Open Related Page →
              </button>
            </div>
          </div>
        )}
      </Modal>
    </PageTransition>
  );
}
