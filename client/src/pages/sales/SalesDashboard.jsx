import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  DollarSign,
  PhoneCall,
  Target,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import DashboardHeader from '../../components/common/DashboardHeader';
import KpiCard from '../../components/common/KpiCard';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import { RevenueAreaChart } from '../../components/charts/DashboardCharts';
import { useAuth } from '../../context/AuthContext';
import { useCrm } from '../../context/CrmContext';
import { useToast } from '../../context/ToastContext';

export default function SalesDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { leads, customers, deals, tasks, activities, updateTask } = useCrm();
  const { addToast } = useToast();
  const [dateRange, setDateRange] = useState('30D');
  const [selectedActivity, setSelectedActivity] = useState(null);

  const myLeads = leads.filter((l) => l.assignedTo === user?._id);
  const myCustomers = customers.filter((c) => c.assignedTo === user?._id);
  const myDeals = deals.filter((d) => d.assignedTo === user?._id);
  const myActiveDeals = myDeals.filter(
    (d) => d.stage !== 'Won' && d.stage !== 'Lost'
  );
  const myWonDeals = myDeals.filter((d) => d.stage === 'Won');
  const achievedRevenue = myWonDeals.reduce(
    (sum, d) => sum + (Number(d.value) || 0),
    0
  );
  const salesTarget = user?.salesTarget || 150000;
  const targetPct = Math.min(
    Math.round((achievedRevenue / salesTarget) * 100),
    100
  );

  const myConvertedLeads = myLeads.filter(
    (l) => l.status === 'Converted'
  ).length;
  const conversionPct = myLeads.length
    ? (myConvertedLeads / myLeads.length) * 100
    : 0;

  const myTasks = tasks.filter((t) => t.assignedTo === user?._id);
  const pendingFollowups = myTasks.filter(
    (t) => t.status === 'Pending' || t.status === 'Overdue'
  ).length;

  const personalSeries = [
    { label: 'Jul', revenue: 18500, target: 22000 },
    { label: 'Aug', revenue: 24000, target: 22000 },
    { label: 'Sep', revenue: 21500, target: 25000 },
    { label: 'Oct', revenue: 29800, target: 25000 },
    { label: 'Nov', revenue: 31200, target: 28000 },
    { label: 'Dec', revenue: Math.max(36400, achievedRevenue), target: 30000 },
  ];

  const highCount = myLeads.filter((l) => l.priority === 'High').length;
  const medCount = myLeads.filter((l) => l.priority === 'Medium').length;
  const lowCount = myLeads.filter((l) => l.priority === 'Low').length;

  const toggleTask = (task) => {
    const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    updateTask(task._id, { status: nextStatus });
    addToast({
      title: `Task ${nextStatus.toLowerCase()}`,
      message: task.title,
      type: 'success',
    });
  };

  return (
    <PageTransition>
      <DashboardHeader
        title={`Welcome back, ${user?.name?.split(' ')[0] || 'Sales'}`}
        subtitle="Track your assigned leads, active pipeline deals, and daily follow-ups in real time."
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        actions={
          <Link
            to="/pipeline"
            className="px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold transition-colors"
          >
            Open Pipeline
          </Link>
        }
      />

      {/* Sales KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
        <KpiCard
          title="My Assigned Leads"
          value={myLeads.length}
          trend={11.5}
          subtitle={`${highCount} high priority`}
          icon={UserPlus}
          accent="primary"
          to="/leads"
        />
        <KpiCard
          title="My Customers"
          value={myCustomers.length}
          trend={7.2}
          subtitle="Active managed accounts"
          icon={Users}
          accent="secondary"
          to="/customers"
        />
        <KpiCard
          title="My Active Deals"
          value={myActiveDeals.length}
          trend={4.8}
          subtitle={`$${myActiveDeals.reduce((s, d) => s + d.value, 0).toLocaleString()} in pipeline`}
          icon={Briefcase}
          accent="primary"
          to="/deals"
        />
        <KpiCard
          title="Achieved Revenue"
          value={achievedRevenue}
          prefix="$"
          trend={15.3}
          subtitle={`Target: $${salesTarget.toLocaleString()}`}
          icon={DollarSign}
          accent="secondary"
          to="/reports"
        />
        <KpiCard
          title="Conversion Percentage"
          value={conversionPct}
          suffix="%"
          decimals={1}
          trend={2.9}
          subtitle={`${myConvertedLeads} converted leads`}
          icon={TrendingUp}
          accent="primary"
          to="/leads"
        />
        <KpiCard
          title="Pending Follow-ups"
          value={pendingFollowups}
          subtitle="Due today or overdue"
          icon={CalendarClock}
          accent="amber"
          to="/followups"
        />
      </div>

      {/* Quota Target Banner + Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-white border border-[#E6EAF0] rounded-2xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#202B3C]">
                My Sales Performance
              </h2>
              <p className="text-xs text-[#778398]">
                Monthly closed-won revenue vs assigned target
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#12A8A0] bg-[#12A8A0]/10 px-3 py-1 rounded-full">
              <Target className="w-3.5 h-3.5" />
              {targetPct}% of Quarterly Quota
            </div>
          </div>
          <RevenueAreaChart data={personalSeries} height={270} />
        </div>

        {/* Lead Priority Overview + Quota Progress */}
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#202B3C]">
              Quota Attainment
            </h2>
            <p className="text-xs text-[#778398] mt-0.5">
              ${achievedRevenue.toLocaleString()} of $
              {salesTarget.toLocaleString()}
            </p>
            <div className="mt-4 h-3 bg-[#F5F7FB] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#5367E8] to-[#12A8A0] rounded-full transition-all"
                style={{ width: `${targetPct}%` }}
              />
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#E6EAF0]">
            <h3 className="text-sm font-semibold text-[#202B3C] mb-3">
              Lead Priority Overview
            </h3>
            <div className="space-y-2.5">
              {[
                { label: 'High Priority', count: highCount, tone: 'high' },
                { label: 'Medium Priority', count: medCount, tone: 'medium' },
                { label: 'Low Priority', count: lowCount, tone: 'low' },
              ].map((tier) => (
                <div
                  key={tier.label}
                  onClick={() => navigate('/leads')}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-[#F5F7FB] hover:border-[#5367E8] border border-transparent cursor-pointer transition-colors"
                >
                  <StatusBadge label={tier.label} tone={tier.tone} />
                  <span className="text-xs font-semibold text-[#202B3C]">
                    {tier.count} leads
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tasks, Deal Closing Reminders & Recent Interactions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#202B3C]">
              Today&apos;s Tasks
            </h2>
            <Link
              to="/followups"
              className="text-xs font-semibold text-[#5367E8] hover:underline"
            >
              All tasks
            </Link>
          </div>
          <div className="space-y-2.5">
            {myTasks.slice(0, 4).map((task) => {
              const done = task.status === 'Completed';
              return (
                <button
                  key={task._id}
                  type="button"
                  onClick={() => toggleTask(task)}
                  className="w-full text-left p-3 rounded-xl border border-[#E6EAF0] hover:bg-[#F5F7FB] transition-colors flex items-start gap-2.5 cursor-pointer"
                >
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#12A8A0] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#778398] shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-xs font-medium ${
                        done ? 'line-through text-[#778398]' : 'text-[#202B3C]'
                      }`}
                    >
                      {task.title}
                    </p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#778398]">
                        <Clock className="w-3 h-3" />
                        {task.dueDate} {task.dueTime}
                      </span>
                      <StatusBadge label={task.priority} />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#202B3C]">
              Deal Closing Reminders
            </h2>
            <Link
              to="/deals"
              className="text-xs font-semibold text-[#5367E8] hover:underline"
            >
              View deals
            </Link>
          </div>
          <div className="space-y-3">
            {myActiveDeals.slice(0, 3).map((deal) => (
              <Link
                key={deal._id}
                to={`/deals/${deal._id}`}
                className="block p-3.5 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] hover:border-[#5367E8]/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#202B3C]">
                      {deal.title}
                    </p>
                    <p className="text-[11px] text-[#778398]">{deal.company}</p>
                  </div>
                  <StatusBadge label={deal.stage} />
                </div>
                <div className="flex items-center justify-between mt-2.5 text-xs">
                  <span className="font-bold text-[#202B3C]">
                    ${deal.value.toLocaleString()}
                  </span>
                  <span className="text-[11px] font-medium text-[#5367E8]">
                    Close by {deal.expectedCloseDate}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#202B3C]">
              Recent Interactions
            </h2>
            <Link
              to="/activities"
              className="text-xs font-semibold text-[#5367E8] hover:underline"
            >
              Log call
            </Link>
          </div>
          <div className="space-y-3">
            {activities.slice(0, 3).map((item) => (
              <div
                key={item._id}
                onClick={() => setSelectedActivity(item)}
                className="p-3.5 rounded-xl border border-[#E6EAF0] hover:border-[#5367E8] cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5367E8]">
                    <PhoneCall className="w-3.5 h-3.5" />
                    {item.type}
                  </span>
                  <span className="text-[11px] text-[#778398]">
                    {new Date(item.timestamp).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#202B3C] mt-1.5">
                  {item.relatedName}
                </p>
                <p className="text-xs text-[#778398] mt-0.5">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(selectedActivity)}
        onClose={() => setSelectedActivity(null)}
        title={selectedActivity?.relatedName || 'Customer Interaction'}
        subtitle={
          selectedActivity
            ? `${selectedActivity.type} · ${new Date(selectedActivity.timestamp).toLocaleString()}`
            : ''
        }
      >
        {selectedActivity && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] space-y-2">
              <StatusBadge label={selectedActivity.type} tone="in_progress" />
              <p className="font-semibold text-[#202B3C]">
                {selectedActivity.subject || selectedActivity.relatedName}
              </p>
              <p className="text-[#778398] leading-relaxed">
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
                Open Interactions →
              </button>
            </div>
          </div>
        )}
      </Modal>
    </PageTransition>
  );
}
