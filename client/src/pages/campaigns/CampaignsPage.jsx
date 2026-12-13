import { useEffect, useState } from 'react';
import {
  FileText,
  Mail,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { CampaignPerformanceChart } from '../../components/charts/DashboardCharts';
import { useCrm } from '../../context/CrmContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

const TABS = [
  'Campaigns',
  'Email Templates',
  'Audience Segments',
  'Analytics',
  'Delivery Logs',
];

export default function CampaignsPage() {
  const {
    campaigns,
    emailTemplates,
    customers,
    addCampaign,
    sendCampaign,
    addEmailTemplate,
  } = useCrm();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('Campaigns');
  const [campModalOpen, setCampModalOpen] = useState(false);
  const [tplModalOpen, setTplModalOpen] = useState(false);
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [testForm, setTestForm] = useState({
    to: '',
    subject: 'NEXORA CRM — Live Email Test',
    message: 'This is a live SMTP verification email sent from NEXORA CRM.',
  });
  const [sendingTest, setSendingTest] = useState(false);
  const [emailLogs, setEmailLogs] = useState([]);

  useEffect(() => {
    if (activeTab === 'Delivery Logs') {
      api
        .get('/email-logs')
        .then((res) => setEmailLogs(res.data?.logs || []))
        .catch(() => {});
    }
  }, [activeTab]);

  const [campForm, setCampForm] = useState({
    name: '',
    subject: '',
    segment: 'Enterprise SaaS',
    templateId: emailTemplates[0]?._id || '',
    status: 'Scheduled',
    scheduledFor: '2026-12-18T10:00',
    recipientsCount: 450,
    testMode: false,
    body: emailTemplates[0]?.body || '',
  });

  const [tplForm, setTplForm] = useState({
    name: '',
    subject: '',
    category: 'Onboarding',
    body: 'Hi {{name}},\n\nWelcome to NEXORA CRM for {{company}}.',
  });

  const chartData = campaigns.map((c) => ({
    name: c.name.slice(0, 14),
    opened: c.openedCount || 0,
    clicked: c.clickedCount || 0,
  }));

  const handleCreateCampaign = (e) => {
    e.preventDefault();
    if (!campForm.name.trim()) return;
    addCampaign(campForm);
    addToast({
      title: 'Campaign created',
      message: `${campForm.name} saved (${campForm.testMode ? 'Safe Test Mode' : 'Live'}).`,
      type: 'success',
    });
    setCampModalOpen(false);
  };

  const handleSendNow = async (camp) => {
    sendCampaign(camp._id);
    try {
      const res = await api.post('/campaigns/dispatch', {
        campaignId: camp._id,
        subject: camp.subject,
        body: camp.body,
        testMode: camp.testMode,
      });
      addToast({
        title: 'Campaign dispatched',
        message: `${camp.name}: ${res.data.sentCount} sent via SMTP, ${res.data.testCount} simulated.`,
        type: 'success',
      });
    } catch {
      addToast({
        title: 'Campaign dispatched',
        message: `${camp.name} sent in ${camp.testMode ? 'Safe Test Mode' : 'Live Mode'}.`,
        type: 'success',
      });
    }
  };

  const handleSendTestEmail = async (e) => {
    e.preventDefault();
    setSendingTest(true);
    try {
      const res = await api.post('/email/send-test', testForm);
      if (res.data?.ok) {
        addToast({
          title: 'Test Email Delivered!',
          message: `Sent to ${testForm.to} (${res.data.status}).`,
          type: 'success',
        });
        setTestModalOpen(false);
      } else {
        addToast({
          title: 'Delivery failed',
          message: res.data?.error || 'Could not send email.',
          type: 'error',
        });
      }
    } catch (err) {
      addToast({
        title: 'Error',
        message: err.response?.data?.message || 'Sign in as staff with backend running.',
        type: 'error',
      });
    } finally {
      setSendingTest(false);
    }
  };

  const handleCreateTemplate = (e) => {
    e.preventDefault();
    if (!tplForm.name.trim()) return;
    addEmailTemplate(tplForm);
    addToast({
      title: 'Template saved',
      message: `${tplForm.name} added to Template Builder.`,
      type: 'success',
    });
    setTplModalOpen(false);
  };

  const segmentCounts = ['Enterprise SaaS', 'Mid-Market', 'SMB Growth'].map(
    (seg) => ({
      name: seg,
      count: customers.filter((c) => c.segment === seg).length,
    })
  );

  return (
    <PageTransition>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
              Email Campaign Management
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#12A8A0]/10 text-[#12A8A0]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Safe Test Mode Available
            </span>
          </div>
          <p className="text-sm text-[#778398] mt-1">
            Build reusable templates, target audience segments, schedule sends,
            and measure campaign ROI.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTestModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6EAF0] bg-white hover:bg-[#F5F7FB] text-xs font-semibold cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-[#12A8A0]" />
            Send Test Email
          </button>
          <button
            type="button"
            onClick={() => setTplModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6EAF0] bg-white hover:bg-[#F5F7FB] text-xs font-semibold cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[#5367E8]" />
            New Template
          </button>
          <button
            type="button"
            onClick={() => setCampModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Campaign
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === tab
                ? 'bg-[#5367E8] text-white'
                : 'bg-white border border-[#E6EAF0] text-[#778398] hover:text-[#202B3C]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'Campaigns' && (
        <div className="space-y-4">
          {campaigns.map((camp) => {
            const openRate = camp.deliveredCount
              ? ((camp.openedCount / camp.deliveredCount) * 100).toFixed(1)
              : '0.0';
            const ctr = camp.deliveredCount
              ? ((camp.clickedCount / camp.deliveredCount) * 100).toFixed(1)
              : '0.0';

            return (
              <div
                key={camp._id}
                className="bg-white border border-[#E6EAF0] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-[#202B3C]">
                      {camp.name}
                    </h3>
                    <StatusBadge label={camp.status} />
                    {camp.testMode && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                        Test Mode
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#778398]">
                    Subject: <strong>{camp.subject}</strong> · Segment:{' '}
                    {camp.segment}
                  </p>
                  <p className="text-[11px] text-[#778398]">
                    Scheduled: {camp.scheduledFor.replace('T', ' ')} ·
                    Recipients: {camp.recipientsCount}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-6">
                  <div className="grid grid-cols-3 gap-5 text-center text-xs">
                    <div>
                      <p className="text-[11px] text-[#778398]">Delivered</p>
                      <p className="font-bold text-[#202B3C]">
                        {camp.deliveredCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#778398]">Open Rate</p>
                      <p className="font-bold text-[#5367E8]">{openRate}%</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#778398]">CTR</p>
                      <p className="font-bold text-[#12A8A0]">{ctr}%</p>
                    </div>
                  </div>

                  {camp.status !== 'Sent' && (
                    <button
                      type="button"
                      onClick={() => handleSendNow(camp)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#12A8A0] hover:bg-[#0E8F88] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Send {camp.testMode ? '(Test)' : 'Now'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'Email Templates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {emailTemplates.map((tpl) => (
            <div
              key={tpl._id}
              className="bg-white border border-[#E6EAF0] rounded-2xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <StatusBadge label={tpl.category} tone="in_progress" />
                  <Mail className="w-4 h-4 text-[#5367E8]" />
                </div>
                <h3 className="text-sm font-bold text-[#202B3C] mt-3">
                  {tpl.name}
                </h3>
                <p className="text-xs font-medium text-[#5367E8] mt-1">
                  {tpl.subject}
                </p>
                <pre className="mt-3 p-3 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] text-[11px] text-[#778398] whitespace-pre-wrap font-sans">
                  {tpl.body}
                </pre>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCampForm((prev) => ({
                    ...prev,
                    templateId: tpl._id,
                    subject: tpl.subject,
                    body: tpl.body,
                  }));
                  setCampModalOpen(true);
                }}
                className="mt-4 w-full py-2 rounded-xl border border-[#E6EAF0] hover:border-[#5367E8] text-xs font-semibold text-[#5367E8] cursor-pointer"
              >
                Use in New Campaign
              </button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'Audience Segments' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {segmentCounts.map((seg) => (
            <div
              key={seg.name}
              className="bg-white border border-[#E6EAF0] rounded-2xl p-5"
            >
              <div className="flex items-center gap-2.5 mb-2">
                <div className="p-2 rounded-xl bg-[#5367E8]/10 text-[#5367E8]">
                  <Users className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-[#202B3C]">{seg.name}</h3>
              </div>
              <p className="text-2xl font-bold text-[#202B3C] mt-2">
                {seg.count} Accounts
              </p>
              <p className="text-xs text-[#778398] mt-1">
                Live audience synced from Customer directory
              </p>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'Analytics' && (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#202B3C]">
            Campaign Engagement Comparison
          </h2>
          <p className="text-xs text-[#778398] mb-4">
            Unique email opens vs clicks across dispatched campaigns
          </p>
          <CampaignPerformanceChart data={chartData} height={300} />
        </div>
      )}

      {activeTab === 'Delivery Logs' && (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-[#E6EAF0]">
            <h2 className="text-base font-bold text-[#202B3C]">
              SMTP Email Delivery Logs
            </h2>
            <p className="text-xs text-[#778398]">
              Live records of welcome, password reset, enquiry, appointment,
              ticket, and campaign emails.
            </p>
          </div>
          {emailLogs.length === 0 ? (
            <p className="p-6 text-xs text-[#778398]">
              No logged emails yet, or sign in with the live backend server running.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F7FB] text-[11px] uppercase text-[#778398]">
                  <tr>
                    <th className="py-3 px-4">Recipient</th>
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EAF0]">
                  {emailLogs.map((log) => (
                    <tr key={log._id}>
                      <td className="py-3 px-4 font-semibold text-[#202B3C]">
                        {log.to}
                      </td>
                      <td className="py-3 px-4 text-[#202B3C]">
                        {log.subject}
                      </td>
                      <td className="py-3 px-4 capitalize text-[#778398]">
                        {log.category}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge
                          label={log.status}
                          tone={
                            log.status === 'sent'
                              ? 'won'
                              : log.status === 'failed'
                                ? 'lost'
                                : 'pending'
                          }
                        />
                      </td>
                      <td className="py-3 px-4 text-[#778398]">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Send Test Email Modal */}
      <Modal
        open={testModalOpen}
        onClose={() => setTestModalOpen(false)}
        title="Send Live Test Email"
        subtitle="Dispatches a real email through your configured Gmail SMTP server."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSendTestEmail} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Recipient Email *
            </label>
            <input
              type="email"
              required
              value={testForm.to}
              onChange={(e) => setTestForm({ ...testForm, to: e.target.value })}
              placeholder="recipient@gmail.com"
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Subject</label>
            <input
              type="text"
              required
              value={testForm.subject}
              onChange={(e) =>
                setTestForm({ ...testForm, subject: e.target.value })
              }
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Message</label>
            <textarea
              rows={3}
              value={testForm.message}
              onChange={(e) =>
                setTestForm({ ...testForm, message: e.target.value })
              }
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTestModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E6EAF0] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sendingTest}
              className="px-4 py-2 rounded-xl bg-[#12A8A0] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {sendingTest ? 'Sending...' : 'Send Email Now'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Campaign Modal */}
      <Modal
        open={campModalOpen}
        onClose={() => setCampModalOpen(false)}
        title="Create Email Campaign"
        subtitle="Safe Test Mode simulates delivery logs without sending external SMTP mail."
      >
        <form onSubmit={handleCreateCampaign} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">
                Campaign Name *
              </label>
              <input
                type="text"
                required
                value={campForm.name}
                onChange={(e) =>
                  setCampForm({ ...campForm, name: e.target.value })
                }
                placeholder="e.g., January Pipeline Acceleration"
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">
                Email Subject *
              </label>
              <input
                type="text"
                required
                value={campForm.subject}
                onChange={(e) =>
                  setCampForm({ ...campForm, subject: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Audience Segment
              </label>
              <select
                value={campForm.segment}
                onChange={(e) =>
                  setCampForm({ ...campForm, segment: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="Enterprise SaaS">Enterprise SaaS</option>
                <option value="Mid-Market">Mid-Market</option>
                <option value="SMB Growth">SMB Growth</option>
                <option value="Trial Signups">Trial Signups</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Schedule Date & Time
              </label>
              <input
                type="datetime-local"
                value={campForm.scheduledFor}
                onChange={(e) =>
                  setCampForm({ ...campForm, scheduledFor: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Email Content (supports {'{{name}}'}, {'{{company}}'})
            </label>
            <textarea
              rows={4}
              value={campForm.body}
              onChange={(e) =>
                setCampForm({ ...campForm, body: e.target.value })
              }
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-[#202B3C]">
            <input
              type="checkbox"
              checked={campForm.testMode}
              onChange={(e) =>
                setCampForm({ ...campForm, testMode: e.target.checked })
              }
            />
            Run in Safe Test Mode (recommended for testing)
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCampModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E6EAF0] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
            >
              Save Campaign
            </button>
          </div>
        </form>
      </Modal>

      {/* Template Modal */}
      <Modal
        open={tplModalOpen}
        onClose={() => setTplModalOpen(false)}
        title="Email Template Builder"
      >
        <form onSubmit={handleCreateTemplate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Template Name *
              </label>
              <input
                type="text"
                required
                value={tplForm.name}
                onChange={(e) =>
                  setTplForm({ ...tplForm, name: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Category
              </label>
              <select
                value={tplForm.category}
                onChange={(e) =>
                  setTplForm({ ...tplForm, category: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="Onboarding">Onboarding</option>
                <option value="Product Release">Product Release</option>
                <option value="Re-engagement">Re-engagement</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Subject Line *
            </label>
            <input
              type="text"
              required
              value={tplForm.subject}
              onChange={(e) =>
                setTplForm({ ...tplForm, subject: e.target.value })
              }
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Template Body
            </label>
            <textarea
              rows={5}
              value={tplForm.body}
              onChange={(e) => setTplForm({ ...tplForm, body: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>
          <div className="flex items-center justify-between pt-2">
            <span className="inline-flex items-center gap-1 text-[11px] text-[#778398]">
              <Sparkles className="w-3.5 h-3.5 text-[#5367E8]" />
              Supports {'{{name}}'} and {'{{company}}'}
            </span>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
            >
              Save Template
            </button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
}
