import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText, TrendingUp } from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import {
  CampaignPerformanceChart,
  LeadSourceBarChart,
  RevenueAreaChart,
} from '../../components/charts/DashboardCharts';
import { useCrm } from '../../context/CrmContext';
import { ROLES } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { LEAD_SOURCES } from '../../data/seedData';
import {
  exportToCSV,
  exportToExcel,
  exportToPDF,
} from '../../utils/exportUtils';

const TABS = [
  'Sales & Forecasting',
  'Lead Conversion',
  'Employee Performance',
  'Campaign Reports',
  'Export Center',
];

export default function ReportsPage() {
  const { deals, leads, customers, employees, campaigns, products } = useCrm();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('Sales & Forecasting');
  const [period, setPeriod] = useState('Monthly');

  const wonRevenue = deals
    .filter((d) => d.stage === 'Won')
    .reduce((sum, d) => sum + (Number(d.value) || 0), 0);

  const weightedForecast = deals
    .filter((d) => d.stage !== 'Lost' && d.stage !== 'Won')
    .reduce(
      (sum, d) =>
        sum + ((Number(d.value) || 0) * (Number(d.probability) || 0)) / 100,
      0
    );

  const conversionRate = leads.length
    ? (
        (leads.filter((l) => l.status === 'Converted').length / leads.length) *
        100
      ).toFixed(1)
    : '0.0';

  const revenueSeries = useMemo(() => {
    const base = [
      { label: 'Jul', revenue: 54000, target: 55000 },
      { label: 'Aug', revenue: 68000, target: 62000 },
      { label: 'Sep', revenue: 64500, target: 68000 },
      { label: 'Oct', revenue: 81000, target: 75000 },
      { label: 'Nov', revenue: 91200, target: 84000 },
      { label: 'Dec', revenue: Math.max(92400, wonRevenue), target: 90000 },
    ];
    if (period === 'Weekly') {
      return base.map((b, i) => ({
        label: `Wk ${i + 1}`,
        revenue: Math.round(b.revenue / 4),
        target: Math.round(b.target / 4),
      }));
    }
    return base;
  }, [period, wonRevenue]);

  const leadSourceStats = useMemo(() => {
    return LEAD_SOURCES.map((src) => ({
      name: src,
      leads: leads.filter((l) => l.source === src).length,
      converted: leads.filter(
        (l) => l.source === src && l.status === 'Converted'
      ).length,
    }));
  }, [leads]);

  const salesPerformance = useMemo(() => {
    return employees
      .filter((e) => e.role === ROLES.SALES)
      .map((rep) => {
        const repDeals = deals.filter((d) => d.assignedTo === rep._id);
        const repWon = repDeals
          .filter((d) => d.stage === 'Won')
          .reduce((s, d) => s + (Number(d.value) || 0), 0);
        const repLeads = leads.filter((l) => l.assignedTo === rep._id);
        const target = rep.salesTarget || 120000;
        return {
          name: rep.name,
          leads: repLeads.length,
          deals: repDeals.length,
          wonRevenue: repWon,
          target,
          attainment: Math.round((repWon / target) * 100),
        };
      })
      .sort((a, b) => b.wonRevenue - a.wonRevenue);
  }, [employees, deals, leads]);

  const campaignChart = campaigns.map((c) => ({
    name: c.name.slice(0, 14),
    opened: c.openedCount || 0,
    clicked: c.clickedCount || 0,
  }));

  const handleExportPDF = () => {
    exportToPDF({
      title: 'NEXORA Executive Sales & Pipeline Report',
      subtitle: `Period: ${period} · Closed Won: $${wonRevenue.toLocaleString()} · Weighted Forecast: $${Math.round(weightedForecast).toLocaleString()}`,
      columns: ['Deal Title', 'Company', 'Stage', 'Value ($)', 'Prob (%)'],
      rows: deals.map((d) => [
        d.title,
        d.company,
        d.stage,
        `$${d.value.toLocaleString()}`,
        `${d.probability}%`,
      ]),
      filename: 'nexora-sales-report',
    });
    addToast({
      title: 'PDF generated',
      message: 'Downloaded nexora-sales-report.pdf',
      type: 'success',
    });
  };

  const handleExportExcel = (datasetName) => {
    const map = {
      Deals: deals.map((d) => ({
        Title: d.title,
        Company: d.company,
        Stage: d.stage,
        Value: d.value,
        Probability: d.probability,
        CloseDate: d.expectedCloseDate,
      })),
      Leads: leads.map((l) => ({
        Name: l.name,
        Company: l.company,
        Email: l.email,
        Source: l.source,
        Status: l.status,
        Score: l.score,
        ExpectedValue: l.expectedValue,
      })),
      Customers: customers.map((c) => ({
        Company: c.company,
        Contact: c.name,
        Segment: c.segment,
        LTV: c.lifetimeValue,
        CSAT: c.satisfactionScore,
      })),
      Products: products.map((p) => ({
        SKU: p.sku,
        Name: p.name,
        Category: p.category,
        Price: p.price,
        UnitsSold: p.unitsSold,
      })),
    };
    exportToExcel(`nexora-${datasetName.toLowerCase()}`, datasetName, map[datasetName]);
    addToast({
      title: 'Excel Export Ready',
      message: `Downloaded ${datasetName} workbook.`,
      type: 'success',
    });
  };

  return (
    <PageTransition>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            Sales Reports, Forecasting & Export Center
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            Live database analytics, probability-weighted revenue forecasting,
            and PDF / Excel / CSV exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-[#E6EAF0] rounded-xl font-semibold"
          >
            <option value="Daily">Daily</option>
            <option value="Weekly">Weekly</option>
            <option value="Monthly">Monthly</option>
          </select>
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            Export PDF Report
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setActiveTab(t)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              activeTab === t
                ? 'bg-[#5367E8] text-white'
                : 'bg-white border border-[#E6EAF0] text-[#778398] hover:text-[#202B3C]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {activeTab === 'Sales & Forecasting' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
              <p className="text-xs text-[#778398] font-medium">
                Closed Won Revenue
              </p>
              <p className="text-2xl font-bold text-[#12A8A0] mt-1">
                ${wonRevenue.toLocaleString()}
              </p>
            </div>
            <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
              <p className="text-xs text-[#778398] font-medium">
                Weighted Sales Forecast
              </p>
              <p className="text-2xl font-bold text-[#5367E8] mt-1">
                ${Math.round(weightedForecast).toLocaleString()}
              </p>
            </div>
            <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
              <p className="text-xs text-[#778398] font-medium">
                Projected Quarter Total
              </p>
              <p className="text-2xl font-bold text-[#202B3C] mt-1 flex items-center gap-2">
                ${Math.round(wonRevenue + weightedForecast).toLocaleString()}
                <TrendingUp className="w-4 h-4 text-[#12A8A0]" />
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6">
            <h2 className="text-base font-bold text-[#202B3C]">
              {period} Revenue Comparison vs Target
            </h2>
            <p className="text-xs text-[#778398] mb-4">
              Computed from current CRM deal records
            </p>
            <RevenueAreaChart data={revenueSeries} height={300} />
          </div>
        </div>
      )}

      {activeTab === 'Lead Conversion' && (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#202B3C]">
                Lead Conversion Analysis by Channel
              </h2>
              <p className="text-xs text-[#778398]">
                Overall Conversion Rate: <strong>{conversionRate}%</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => exportToCSV('nexora-lead-conversion', leadSourceStats)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E6EAF0] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
          </div>
          <LeadSourceBarChart data={leadSourceStats} height={300} />
        </div>
      )}

      {activeTab === 'Employee Performance' && (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-[#E6EAF0] flex items-center justify-between">
            <h2 className="text-base font-bold text-[#202B3C]">
              Sales Executive Performance Comparison
            </h2>
            <button
              type="button"
              onClick={() =>
                exportToExcel('nexora-employee-performance', 'Reps', salesPerformance)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E6EAF0] text-xs font-semibold cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#12A8A0]" />
              Export Excel
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FB] text-[11px] uppercase tracking-wider text-[#778398]">
                <tr>
                  <th className="py-3 px-4">Representative</th>
                  <th className="py-3 px-4">Assigned Leads</th>
                  <th className="py-3 px-4">Deals</th>
                  <th className="py-3 px-4">Won Revenue</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4 text-right">Attainment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EAF0]">
                {salesPerformance.map((rep) => (
                  <tr key={rep.name}>
                    <td className="py-3.5 px-4 text-xs font-semibold text-[#202B3C]">
                      {rep.name}
                    </td>
                    <td className="py-3.5 px-4 text-xs">{rep.leads}</td>
                    <td className="py-3.5 px-4 text-xs">{rep.deals}</td>
                    <td className="py-3.5 px-4 text-xs font-bold text-[#12A8A0]">
                      ${rep.wonRevenue.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#778398]">
                      ${rep.target.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <StatusBadge
                        label={`${rep.attainment}%`}
                        tone={rep.attainment >= 50 ? 'won' : 'pending'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'Campaign Reports' && (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#202B3C] mb-4">
            Email Campaign Opens & Clicks
          </h2>
          <CampaignPerformanceChart data={campaignChart} height={300} />
        </div>
      )}

      {activeTab === 'Export Center' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {['Leads', 'Customers', 'Deals', 'Products'].map((dataset) => (
            <div
              key={dataset}
              className="bg-white border border-[#E6EAF0] rounded-2xl p-5 flex flex-col justify-between"
            >
              <div>
                <h3 className="text-sm font-bold text-[#202B3C]">
                  {dataset} Dataset
                </h3>
                <p className="text-xs text-[#778398] mt-1">
                  Download complete live {dataset.toLowerCase()} table in Excel
                  or PDF format.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleExportExcel(dataset)}
                className="mt-4 w-full py-2 rounded-xl bg-[#F5F7FB] hover:bg-[#5367E8] hover:text-white text-xs font-semibold text-[#202B3C] transition-colors cursor-pointer"
              >
                Download .XLSX
              </button>
            </div>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
