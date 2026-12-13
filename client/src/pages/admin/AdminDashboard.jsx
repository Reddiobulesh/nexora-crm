import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  Bell,
  Briefcase,
  CalendarClock,
  DollarSign,
  Mail,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import DashboardHeader from '../../components/common/DashboardHeader';
import KpiCard from '../../components/common/KpiCard';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import {
  LeadSourceBarChart,
  RevenueAreaChart,
} from '../../components/charts/DashboardCharts';
import { useCrm } from '../../context/CrmContext';
import { ROLES } from '../../context/AuthContext';
import { LEAD_SOURCES } from '../../data/seedData';
import { resolveNotificationRoute } from '../../utils/notificationLinks';

const RANGE_FACTOR = {
  '7D': 0.35,
  '30D': 1,
  '90D': 2.2,
  '1Y': 4.8,
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const {
    leads,
    customers,
    deals,
    employees,
    campaigns,
    tasks,
    activities,
    notifications,
    markNotificationRead,
  } = useCrm();
  const [dateRange, setDateRange] = useState('30D');
  const [selectedActivity, setSelectedActivity] = useState(null);

  const wonDeals = deals.filter((d) => d.stage === 'Won');
  const activeDeals = deals.filter(
    (d) => d.stage !== 'Won' && d.stage !== 'Lost'
  );
  const wonRevenue = wonDeals.reduce(
    (sum, d) => sum + (Number(d.value) || 0),
    0
  );
  const customerLtv = customers.reduce(
    (sum, c) => sum + (Number(c.lifetimeValue) || 0),
    0
  );
  const totalSalesRevenue = wonRevenue + customerLtv;

  const convertedLeads = leads.filter((l) => l.status === 'Converted').length;
  const conversionRate = leads.length
    ? (convertedLeads / leads.length) * 100
    : 0;

  const pendingFollowups = tasks.filter(
    (t) => t.status === 'Pending' || t.status === 'Overdue'
  ).length;
  const activeCampaigns = campaigns.filter(
    (c) => c.status === 'Active' || c.status === 'Sent'
  ).length;

  const factor = RANGE_FACTOR[dateRange] || 1;

  const revenueSeries = useMemo(() => {
    return [
      { label: 'Jul', revenue: Math.round(58000 * factor), target: 60000 },
      { label: 'Aug', revenue: Math.round(67000 * factor), target: 65000 },
      { label: 'Sep', revenue: Math.round(64000 * factor), target: 70000 },
      { label: 'Oct', revenue: Math.round(82000 * factor), target: 78000 },
      { label: 'Nov', revenue: Math.round(91000 * factor), target: 86000 },
      { label: 'Dec', revenue: Math.max(94000, wonRevenue), target: 92000 },
    ];
  }, [factor, wonRevenue]);

  const leadSourceData = useMemo(() => {
    return LEAD_SOURCES.map((src) => ({
      name: src,
      leads: leads.filter((l) => l.source === src).length,
      converted: leads.filter(
        (l) => l.source === src && l.status === 'Converted'
      ).length,
    }));
  }, [leads]);

  const funnelStages = useMemo(() => {
    const total = Math.max(1, leads.length);
    const qualified = leads.filter((l) =>
      ['Qualified', 'Converted'].includes(l.status)
    ).length;
    const proposal = deals.filter((d) =>
      ['Proposal', 'Negotiation', 'Won'].includes(d.stage)
    ).length;
    const negotiation = deals.filter((d) =>
      ['Negotiation', 'Won'].includes(d.stage)
    ).length;
    const won = wonDeals.length;

    return [
      { stage: 'Total Leads', count: leads.length, pct: 100 },
      {
        stage: 'Qualified Leads',
        count: qualified,
        pct: Math.round((qualified / total) * 100),
      },
      {
        stage: 'Proposal Stage',
        count: proposal,
        pct: Math.min(100, Math.round((proposal / total) * 100)),
      },
      {
        stage: 'Negotiation',
        count: negotiation,
        pct: Math.min(100, Math.round((negotiation / total) * 100)),
      },
      {
        stage: 'Closed Won',
        count: won,
        pct: Math.min(100, Math.round((won / total) * 100)),
      },
    ];
  }, [leads, deals, wonDeals.length]);

  const employeeRanking = useMemo(() => {
    return employees
      .filter((e) => e.role === ROLES.SALES)
      .map((emp) => {
        const empDeals = deals.filter((d) => d.assignedTo === emp._id);
        const empWon = empDeals
          .filter((d) => d.stage === 'Won')
          .reduce((s, d) => s + (Number(d.value) || 0), 0);
        const empPipeline = empDeals
          .filter((d) => d.stage !== 'Lost')
          .reduce((s, d) => s + (Number(d.value) || 0), 0);
        const target = emp.salesTarget || 120000;
        return {
          name: emp.name,
          role: emp.jobTitle,
          deals: empDeals.length,
          revenue: empWon || empPipeline,
          attainment: Math.round(((empWon || empPipeline) / target) * 100),
        };
      })
      .sort((a, b) => b.revenue - a.revenue);
  }, [employees, deals]);

  const upcomingMeetings = tasks
    .filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled')
    .slice(0, 4);

  return (
    <PageTransition>
      <DashboardHeader
        title="Executive CRM Overview"
        subtitle="Live company-wide pipeline velocity, revenue performance, and operational metrics."
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        actions={
          <Link
            to="/reports"
            className="px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold transition-colors"
          >
            Export Report
          </Link>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <KpiCard
          title="Total Sales Revenue"
          value={totalSalesRevenue}
          prefix="$"
          trend={14.2}
          subtitle="Closed deals + customer LTV"
          icon={DollarSign}
          accent="primary"
          to="/reports"
        />
        <KpiCard
          title="Won Deal Revenue"
          value={wonRevenue}
          prefix="$"
          trend={18.5}
          subtitle={`${wonDeals.length} closed-won deals`}
          icon={TrendingUp}
          accent="secondary"
          to="/deals"
        />
        <KpiCard
          title="Total Leads"
          value={leads.length}
          trend={9.4}
          subtitle="Live CRM database"
          icon={UserPlus}
          accent="primary"
          to="/leads"
        />
        <KpiCard
          title="Total Customers"
          value={customers.length}
          trend={6.8}
          subtitle="Active accounts"
          icon={Users}
          accent="secondary"
          to="/customers"
        />
      </div>

      {/* Secondary Operational KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <KpiCard
          title="Active Deals"
          value={activeDeals.length}
          trend={5.1}
          subtitle={`$${activeDeals.reduce((s, d) => s + d.value, 0).toLocaleString()} active`}
          icon={Briefcase}
          accent="primary"
          to="/pipeline"
        />
        <KpiCard
          title="Lead Conversion Rate"
          value={conversionRate}
          suffix="%"
          decimals={1}
          trend={3.2}
          subtitle={`${convertedLeads} converted`}
          icon={UserCheck}
          accent="secondary"
          to="/reports"
        />
        <KpiCard
          title="Total Employees"
          value={employees.length}
          subtitle={`${employees.filter((e) => e.status === 'Active').length} active users`}
          icon={Award}
          accent="primary"
          to="/employees"
        />
        <KpiCard
          title="Active Campaigns"
          value={activeCampaigns}
          trend={12.0}
          subtitle={`${campaigns.length} total campaigns`}
          icon={Mail}
          accent="secondary"
          to="/campaigns"
        />
        <KpiCard
          title="Pending Follow-ups"
          value={pendingFollowups}
          subtitle="Requires action"
          icon={CalendarClock}
          accent="amber"
          to="/followups"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-white border border-[#E6EAF0] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#202B3C]">
                Revenue & Sales Performance
              </h2>
              <p className="text-xs text-[#778398]">
                Actual closed revenue compared against monthly quota target
              </p>
            </div>
            <StatusBadge label="Live Sync" tone="active" />
          </div>
          <RevenueAreaChart data={revenueSeries} height={290} />
        </div>

        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
          <h2 className="text-base font-semibold text-[#202B3C]">
            Conversion Funnel
          </h2>
          <p className="text-xs text-[#778398] mb-5">
            Live stage-by-stage progression across CRM records
          </p>
          <div className="space-y-4">
            {funnelStages.map((row) => (
              <div
                key={row.stage}
                onClick={() =>
                  navigate(
                    row.stage.includes('Lead') ? '/leads' : '/pipeline'
                  )
                }
                className="cursor-pointer rounded-xl p-1.5 -mx-1.5 hover:bg-[#F5F7FB] transition-colors"
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-[#202B3C]">{row.stage}</span>
                  <span className="text-[#778398]">
                    <strong className="text-[#202B3C]">{row.count}</strong> (
                    {row.pct}%)
                  </span>
                </div>
                <div className="h-2.5 bg-[#F5F7FB] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#5367E8] to-[#12A8A0] transition-all duration-300"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Lead Generation + Employee Ranking */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
          <h2 className="text-base font-semibold text-[#202B3C]">
            Lead Generation by Source
          </h2>
          <p className="text-xs text-[#778398] mb-4">
            Total inbound leads vs converted customers per channel
          </p>
          <LeadSourceBarChart data={leadSourceData} height={260} />
        </div>

        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#202B3C]">
                Employee Performance Ranking
              </h2>
              <p className="text-xs text-[#778398]">
                Live sales representative revenue & quota attainment
              </p>
            </div>
            <Link
              to="/employees"
              className="text-xs font-semibold text-[#5367E8] hover:underline"
            >
              Manage team
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E6EAF0] text-[11px] uppercase tracking-wider text-[#778398]">
                  <th className="pb-2.5 font-semibold">Representative</th>
                  <th className="pb-2.5 font-semibold">Deals</th>
                  <th className="pb-2.5 font-semibold">Revenue</th>
                  <th className="pb-2.5 font-semibold text-right">Quota</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EAF0]">
                {employeeRanking.map((emp, idx) => (
                  <tr
                    key={emp.name}
                    onClick={() => navigate('/employees')}
                    className="hover:bg-[#F5F7FB]/70 cursor-pointer"
                  >
                    <td className="py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-[#5367E8]/10 text-[#5367E8] text-xs font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-[#202B3C]">
                            {emp.name}
                          </p>
                          <p className="text-[11px] text-[#778398]">
                            {emp.role}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-xs font-medium text-[#202B3C]">
                      {emp.deals}
                    </td>
                    <td className="py-3 text-xs font-semibold text-[#202B3C]">
                      ${emp.revenue.toLocaleString()}
                    </td>
                    <td className="py-3 text-right">
                      <StatusBadge
                        label={`${emp.attainment}%`}
                        tone={emp.attainment >= 80 ? 'won' : 'in_progress'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Operational Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#E6EAF0] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#5367E8]" />
              <h2 className="text-base font-semibold text-[#202B3C]">
                Recent System Activities
              </h2>
            </div>
            <Link
              to="/activities"
              className="text-xs font-semibold text-[#5367E8] hover:underline"
            >
              View timeline
            </Link>
          </div>
          <div className="divide-y divide-[#E6EAF0]">
            {activities.slice(0, 5).map((act) => (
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
                    {act.relatedName} · {act.description}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <StatusBadge label={act.type} tone="in_progress" />
                  <span className="text-[11px] text-[#778398]">
                    {new Date(act.timestamp).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#12A8A0]" />
              <h2 className="text-base font-semibold text-[#202B3C]">
                Upcoming Follow-ups & Alerts
              </h2>
            </div>
            <Link
              to="/followups"
              className="text-xs font-semibold text-[#5367E8] hover:underline"
            >
              Calendar
            </Link>
          </div>
          <div className="space-y-3">
            {upcomingMeetings.map((meeting) => (
              <div
                key={meeting._id}
                onClick={() => navigate('/followups')}
                className="p-3 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] hover:border-[#5367E8] cursor-pointer transition-colors"
              >
                <p className="text-xs font-semibold text-[#202B3C]">
                  {meeting.title}
                </p>
                <div className="flex items-center justify-between mt-1.5 text-[11px] text-[#778398]">
                  <span>{meeting.type}</span>
                  <span className="font-medium text-[#5367E8]">
                    {meeting.dueDate} {meeting.dueTime}
                  </span>
                </div>
              </div>
            ))}
            {notifications[0] && (
              <div
                onClick={() => {
                  markNotificationRead(notifications[0]._id);
                  navigate(resolveNotificationRoute(notifications[0], false));
                }}
                className="p-3 rounded-xl bg-[#5367E8]/5 border border-[#5367E8]/20 hover:border-[#5367E8] cursor-pointer transition-colors"
              >
                <p className="text-[11px] font-semibold text-[#5367E8]">
                  Latest Alert: {notifications[0].title}
                </p>
                <p className="text-[11px] text-[#778398] mt-0.5">
                  {notifications[0].message}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(selectedActivity)}
        onClose={() => setSelectedActivity(null)}
        title={selectedActivity?.subject || 'System Activity'}
        subtitle={
          selectedActivity
            ? `${selectedActivity.type} · ${selectedActivity.relatedName || ''}`
            : ''
        }
      >
        {selectedActivity && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] space-y-2">
              <div className="flex items-center justify-between">
                <StatusBadge label={selectedActivity.type} tone="in_progress" />
                <span className="text-[#778398]">
                  {new Date(selectedActivity.timestamp).toLocaleString()}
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
                  setSelectedActivity(null);
                  navigate('/activities');
                }}
                className="px-4 py-2 rounded-xl bg-[#5367E8] text-white font-semibold cursor-pointer"
              >
                Open Timeline →
              </button>
            </div>
          </div>
        )}
      </Modal>
    </PageTransition>
  );
}
