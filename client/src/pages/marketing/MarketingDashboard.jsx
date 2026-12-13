import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarClock,
  Mail,
  MailOpen,
  Megaphone,
  MousePointerClick,
  Send,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import DashboardHeader from '../../components/common/DashboardHeader';
import KpiCard from '../../components/common/KpiCard';
import StatusBadge from '../../components/common/StatusBadge';
import {
  CampaignPerformanceChart,
  LeadSourceBarChart,
  SegmentDonutChart,
} from '../../components/charts/DashboardCharts';
import { useCrm } from '../../context/CrmContext';
import { LEAD_SOURCES } from '../../data/seedData';

export default function MarketingDashboard() {
  const navigate = useNavigate();
  const { leads, customers, campaigns } = useCrm();
  const [dateRange, setDateRange] = useState('30D');

  const activeCampaigns = campaigns.filter(
    (c) => c.status === 'Active' || c.status === 'Sent'
  );
  const scheduledCampaigns = campaigns.filter((c) => c.status === 'Scheduled');

  const totalRecipients = campaigns.reduce(
    (s, c) => s + (c.recipientsCount || 0),
    0
  );
  const totalDelivered = campaigns.reduce(
    (s, c) => s + (c.deliveredCount || 0),
    0
  );
  const totalOpened = campaigns.reduce(
    (s, c) => s + (c.openedCount || 0),
    0
  );
  const totalClicked = campaigns.reduce(
    (s, c) => s + (c.clickedCount || 0),
    0
  );

  const deliveryRate = totalRecipients
    ? (totalDelivered / totalRecipients) * 100
    : 0;
  const openRate = totalDelivered ? (totalOpened / totalDelivered) * 100 : 0;
  const ctr = totalDelivered ? (totalClicked / totalDelivered) * 100 : 0;

  const convertedLeads = leads.filter((l) => l.status === 'Converted').length;
  const conversionRate = leads.length
    ? (convertedLeads / leads.length) * 100
    : 0;

  const campaignChart = campaigns.map((c) => ({
    name: c.name.slice(0, 12),
    opened: c.openedCount || 0,
    clicked: c.clickedCount || 0,
  }));

  const segmentData = useMemo(() => {
    const segs = ['Enterprise SaaS', 'Mid-Market', 'SMB Growth'];
    return segs.map((s) => ({
      name: s,
      value: Math.max(1, customers.filter((c) => c.segment === s).length),
    }));
  }, [customers]);

  const leadSources = useMemo(() => {
    return LEAD_SOURCES.map((src) => ({
      name: src,
      leads: leads.filter((l) => l.source === src).length,
      converted: leads.filter(
        (l) => l.source === src && l.status === 'Converted'
      ).length,
    }));
  }, [leads]);

  return (
    <PageTransition>
      <DashboardHeader
        title="Marketing Command Center"
        subtitle="Live campaign delivery, email engagement, audience segments, and lead generation ROI."
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        actions={
          <Link
            to="/campaigns"
            className="px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold transition-colors"
          >
            New Campaign
          </Link>
        }
      />

      {/* Marketing KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <KpiCard
          title="Marketing Leads"
          value={leads.length}
          trend={16.4}
          subtitle="Across inbound channels"
          icon={UserPlus}
          accent="primary"
          to="/leads"
        />
        <KpiCard
          title="Active Campaigns"
          value={activeCampaigns.length}
          trend={20.0}
          subtitle={`${scheduledCampaigns.length} scheduled ahead`}
          icon={Megaphone}
          accent="secondary"
          to="/campaigns"
        />
        <KpiCard
          title="Email Delivery Rate"
          value={deliveryRate}
          suffix="%"
          decimals={1}
          trend={0.6}
          subtitle={`${totalDelivered.toLocaleString()} delivered`}
          icon={Send}
          accent="primary"
          to="/campaigns"
        />
        <KpiCard
          title="Email Open Rate"
          value={openRate}
          suffix="%"
          decimals={1}
          trend={4.2}
          subtitle={`${totalOpened.toLocaleString()} opens`}
          icon={MailOpen}
          accent="secondary"
          to="/campaigns"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <KpiCard
          title="Click-Through Rate"
          value={ctr}
          suffix="%"
          decimals={1}
          trend={2.7}
          subtitle={`${totalClicked.toLocaleString()} unique clicks`}
          icon={MousePointerClick}
          accent="primary"
          to="/campaigns"
        />
        <KpiCard
          title="Lead Conversion"
          value={conversionRate}
          suffix="%"
          decimals={1}
          trend={1.9}
          subtitle={`${convertedLeads} converted leads`}
          icon={Mail}
          accent="secondary"
          to="/reports"
        />
        <KpiCard
          title="Campaign ROI"
          value={345}
          suffix="%"
          trend={24.0}
          subtitle="Attributed pipeline"
          icon={TrendingUp}
          accent="primary"
          to="/reports"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-white border border-[#E6EAF0] rounded-2xl p-5">
          <h2 className="text-base font-semibold text-[#202B3C]">
            Campaign Engagement Performance
          </h2>
          <p className="text-xs text-[#778398] mb-4">
            Unique email opens vs click-through actions across recent campaigns
          </p>
          <CampaignPerformanceChart data={campaignChart} height={270} />
        </div>

        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
          <h2 className="text-base font-semibold text-[#202B3C]">
            Audience Segmentation
          </h2>
          <p className="text-xs text-[#778398] mb-2">
            Distribution of marketable accounts
          </p>
          <SegmentDonutChart data={segmentData} height={260} />
        </div>
      </div>

      {/* Lead Sources + Recent & Scheduled Campaigns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
          <h2 className="text-base font-semibold text-[#202B3C]">
            Lead Generation Sources
          </h2>
          <p className="text-xs text-[#778398] mb-4">
            Volume vs converted leads per channel
          </p>
          <LeadSourceBarChart data={leadSources} height={240} />
        </div>

        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#202B3C]">
              Recent Campaigns
            </h2>
            <Link
              to="/campaigns"
              className="text-xs font-semibold text-[#5367E8] hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {campaigns.slice(0, 3).map((camp) => {
              const oRate = camp.deliveredCount
                ? ((camp.openedCount / camp.deliveredCount) * 100).toFixed(1)
                : '0.0';
              const cRate = camp.deliveredCount
                ? ((camp.clickedCount / camp.deliveredCount) * 100).toFixed(1)
                : '0.0';
              return (
                <div
                  key={camp._id}
                  onClick={() => navigate('/campaigns')}
                  className="p-3.5 rounded-xl border border-[#E6EAF0] hover:border-[#5367E8] cursor-pointer transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#202B3C]">
                      {camp.name}
                    </p>
                    <StatusBadge label={camp.status} />
                  </div>
                  <p className="text-[11px] text-[#778398] mt-0.5">
                    {camp.segment} · {camp.deliveredCount} delivered
                  </p>
                  <div className="grid grid-cols-3 gap-2 mt-2.5 pt-2.5 border-t border-[#E6EAF0] text-[11px]">
                    <div>
                      <span className="text-[#778398]">Open</span>
                      <p className="font-semibold text-[#202B3C]">{oRate}%</p>
                    </div>
                    <div>
                      <span className="text-[#778398]">CTR</span>
                      <p className="font-semibold text-[#202B3C]">{cRate}%</p>
                    </div>
                    <div>
                      <span className="text-[#778398]">Pipeline</span>
                      <p className="font-semibold text-[#12A8A0]">
                        ${(camp.revenueAttributed || 0).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#5367E8]" />
              <h2 className="text-base font-semibold text-[#202B3C]">
                Scheduled Campaigns
              </h2>
            </div>
            <Link
              to="/campaigns"
              className="text-xs font-semibold text-[#5367E8] hover:underline"
            >
              Schedule
            </Link>
          </div>
          <div className="space-y-3">
            {scheduledCampaigns.length === 0 ? (
              <p className="text-xs text-[#778398]">
                No upcoming scheduled campaigns.
              </p>
            ) : (
              scheduledCampaigns.map((item) => (
                <div
                  key={item._id}
                  onClick={() => navigate('/campaigns')}
                  className="p-3.5 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] hover:border-[#5367E8] cursor-pointer transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#202B3C]">
                      {item.name}
                    </p>
                    <StatusBadge label="Scheduled" />
                  </div>
                  <p className="text-[11px] text-[#778398] mt-1">
                    {item.segment} · {item.recipientsCount} contacts
                  </p>
                  <p className="text-[11px] font-medium text-[#5367E8] mt-1.5">
                    {item.scheduledFor.replace('T', ' ')}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
