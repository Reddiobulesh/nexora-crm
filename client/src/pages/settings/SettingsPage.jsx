import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bell,
  Building2,
  History,
  Lock,
  Mail,
  RotateCcw,
  Save,
  Shield,
  User,
} from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import PasswordInput from '../../components/common/PasswordInput';
import { useCrm } from '../../context/CrmContext';
import { ROLES, formatRoleLabel, useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

const ALL_TABS = [
  { key: 'company', label: 'Company Profile', icon: Building2, adminOnly: true },
  { key: 'profile', label: 'My Profile & Security', icon: User, adminOnly: false },
  { key: 'email', label: 'Email Config', icon: Mail, adminOnly: true },
  { key: 'notifications', label: 'Notifications', icon: Bell, adminOnly: false },
  { key: 'permissions', label: 'Role Permissions', icon: Shield, adminOnly: true },
  { key: 'audit', label: 'Audit Logs', icon: History, adminOnly: true },
];

export default function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, refreshStaffProfile } = useAuth();
  const { isDark, setTheme } = useTheme();
  const { settings, auditLogs, updateSettings, resetDemoData } = useCrm();
  const { addToast } = useToast();
  const isAdmin = user?.role === ROLES.ADMIN;
  const visibleTabs = isAdmin ? ALL_TABS : ALL_TABS.filter((t) => !t.adminOnly);

  const [testRecipient, setTestRecipient] = useState('reddiobulesh@gmail.com');
  const [sendingVerification, setSendingVerification] = useState(false);

  const requestedTab = searchParams.get('tab');
  const defaultTab =
    requestedTab && visibleTabs.some((t) => t.key === requestedTab)
      ? requestedTab
      : isAdmin
        ? 'company'
        : 'profile';

  const [activeTab, setActiveTab] = useState(defaultTab);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    jobTitle: user?.jobTitle || '',
    department: user?.department || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [changingPwd, setChangingPwd] = useState(false);

  useEffect(() => {
    const qTab = searchParams.get('tab');
    if (qTab && visibleTabs.some((t) => t.key === qTab)) {
      setActiveTab(qTab);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, isAdmin]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        phone: user.phone || '',
        jobTitle: user.jobTitle || '',
        department: user.department || '',
      });
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profileForm.name.trim()) return;
    setSavingProfile(true);
    try {
      const res = await api.put('/auth/profile', profileForm);
      if (res.data?.user) {
        refreshStaffProfile(res.data.user);
      }
      addToast({
        title: 'Profile Updated',
        message: 'Your personal profile details were saved.',
        type: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Update Failed',
        message: err.response?.data?.message || 'Unable to save profile changes.',
        type: 'error',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword.length < 6) {
      addToast({
        title: 'Invalid Password',
        message: 'New password must be at least 6 characters.',
        type: 'error',
      });
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      addToast({
        title: 'Password Mismatch',
        message: 'New password and confirmation do not match.',
        type: 'error',
      });
      return;
    }
    setChangingPwd(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      addToast({
        title: 'Password Updated',
        message: 'Security confirmation sent to your email.',
        type: 'success',
      });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      addToast({
        title: 'Password Update Failed',
        message: err.response?.data?.message || 'Could not verify current password.',
        type: 'error',
      });
    } finally {
      setChangingPwd(false);
    }
  };
  const [companyForm, setCompanyForm] = useState({
    companyName: settings.companyName,
    industry: settings.industry,
    website: settings.website,
    supportEmail: settings.supportEmail,
    timezone: settings.timezone,
  });
  const [emailForm, setEmailForm] = useState(settings.emailConfig);
  const [notifPrefs, setNotifPrefs] = useState(settings.notifications);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const saveCompany = (e) => {
    e.preventDefault();
    updateSettings(companyForm);
    addToast({
      title: 'Company profile saved',
      message: 'Workspace details updated.',
      type: 'success',
    });
  };

  const saveEmail = (e) => {
    e.preventDefault();
    updateSettings({ emailConfig: emailForm });
    addToast({
      title: 'Email configuration updated',
      message: emailForm.testMode
        ? 'Safe Test Mode is enabled.'
        : 'Live SMTP preferences saved.',
      type: 'success',
    });
  };

  const saveNotifs = (e) => {
    e.preventDefault();
    updateSettings({ notifications: notifPrefs });
    addToast({
      title: 'Notification preferences saved',
      message: 'Your alert rules are updated.',
      type: 'success',
    });
  };

  return (
    <PageTransition>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            Settings, Security & Audit Trail
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            Configure company metadata, SMTP test mode, role permissions, and
            inspect system audit logs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setResetConfirmOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6EAF0] bg-white hover:bg-[#F5F7FB] text-xs font-semibold text-[#202B3C] cursor-pointer self-start"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#5367E8]" />
          Reset Sample Data
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {visibleTabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setActiveTab(t.key);
                setSearchParams({ tab: t.key });
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                activeTab === t.key
                  ? 'bg-[#5367E8] text-white'
                  : 'bg-white border border-[#E6EAF0] text-[#778398] hover:text-[#202B3C]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'company' && (
        <form
          onSubmit={saveCompany}
          className="bg-white border border-[#E6EAF0] rounded-2xl p-6 max-w-2xl space-y-4"
        >
          <h2 className="text-base font-bold text-[#202B3C]">
            Company Profile
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Company Name
              </label>
              <input
                type="text"
                value={companyForm.companyName}
                onChange={(e) =>
                  setCompanyForm({ ...companyForm, companyName: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Industry
              </label>
              <input
                type="text"
                value={companyForm.industry}
                onChange={(e) =>
                  setCompanyForm({ ...companyForm, industry: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Website
              </label>
              <input
                type="text"
                value={companyForm.website}
                onChange={(e) =>
                  setCompanyForm({ ...companyForm, website: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Support Email
              </label>
              <input
                type="email"
                value={companyForm.supportEmail}
                onChange={(e) =>
                  setCompanyForm({
                    ...companyForm,
                    supportEmail: e.target.value,
                  })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
          >
            Save Company Settings
          </button>
        </form>
      )}

      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleSaveProfile}
            className="bg-white border border-[#E6EAF0] rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#202B3C]">
                Edit Personal Profile
              </h2>
              <StatusBadge label={formatRoleLabel(user?.role)} tone="in_progress" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Work Email</label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="w-full px-3 py-2 text-xs bg-slate-100 border border-[#E6EAF0] rounded-xl text-[#778398]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Phone</label>
                <input
                  type="text"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  placeholder="+1 (415) 555-0100"
                  className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Job Title</label>
                <input
                  type="text"
                  value={profileForm.jobTitle}
                  onChange={(e) => setProfileForm({ ...profileForm, jobTitle: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Department</label>
                <input
                  type="text"
                  value={profileForm.department}
                  onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>

            <div className="pt-4 border-t border-[#E6EAF0]">
              <h3 className="text-sm font-semibold text-[#202B3C] mb-2">
                Workspace Appearance
              </h3>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    !isDark
                      ? 'bg-[#5367E8] text-white border-[#5367E8]'
                      : 'bg-[#F5F7FB] text-[#202B3C] border-[#E6EAF0]'
                  }`}
                >
                  Light (White) Mode
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    isDark
                      ? 'bg-[#5367E8] text-white border-[#5367E8]'
                      : 'bg-[#F5F7FB] text-[#202B3C] border-[#E6EAF0]'
                  }`}
                >
                  Dark Mode
                </button>
              </div>
            </div>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="bg-white border border-[#E6EAF0] rounded-2xl p-6 space-y-4 self-start"
          >
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#12A8A0]" />
              <h2 className="text-base font-bold text-[#202B3C]">
                Change Account Password
              </h2>
            </div>
            <p className="text-xs text-[#778398]">
              Password changes are hashed with Bcrypt and trigger a security confirmation email.
            </p>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Current Password *
              </label>
              <PasswordInput
                withIcon={false}
                className="py-2 text-xs"
                value={pwdForm.currentPassword}
                onChange={(e) =>
                  setPwdForm({ ...pwdForm, currentPassword: e.target.value })
                }
                placeholder="Enter current password"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                New Password (min 6 characters) *
              </label>
              <PasswordInput
                withIcon={false}
                className="py-2 text-xs"
                minLength={6}
                value={pwdForm.newPassword}
                onChange={(e) =>
                  setPwdForm({ ...pwdForm, newPassword: e.target.value })
                }
                placeholder="Minimum 6 characters"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Confirm New Password *
              </label>
              <PasswordInput
                withIcon={false}
                className="py-2 text-xs"
                value={pwdForm.confirmPassword}
                onChange={(e) =>
                  setPwdForm({ ...pwdForm, confirmPassword: e.target.value })
                }
                placeholder="Re-enter new password"
              />
            </div>
            <button
              type="submit"
              disabled={changingPwd}
              className="px-4 py-2 rounded-xl bg-[#202B3C] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {changingPwd ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        </div>
      )}

      {activeTab === 'email' && (
        <form
          onSubmit={saveEmail}
          className="bg-white border border-[#E6EAF0] rounded-2xl p-6 max-w-2xl space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#202B3C]">
              SMTP Email Configuration
            </h2>
            <StatusBadge
              label={emailForm.testMode ? 'Safe Test Mode' : 'Live SMTP'}
              tone={emailForm.testMode ? 'active' : 'pending'}
            />
          </div>
          <p className="text-xs text-[#778398]">
            SMTP credentials are stored only on the backend environment and
            never exposed in browser storage.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">
                SMTP Host
              </label>
              <input
                type="text"
                value={emailForm.smtpHost}
                onChange={(e) =>
                  setEmailForm({ ...emailForm, smtpHost: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                SMTP Port
              </label>
              <input
                type="text"
                value={emailForm.smtpPort}
                onChange={(e) =>
                  setEmailForm({ ...emailForm, smtpPort: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                From Name
              </label>
              <input
                type="text"
                value={emailForm.fromName}
                onChange={(e) =>
                  setEmailForm({ ...emailForm, fromName: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                From Email
              </label>
              <input
                type="email"
                value={emailForm.fromEmail}
                onChange={(e) =>
                  setEmailForm({ ...emailForm, fromEmail: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-[#202B3C]">
            <input
              type="checkbox"
              checked={emailForm.testMode}
              onChange={(e) =>
                setEmailForm({ ...emailForm, testMode: e.target.checked })
              }
            />
            Enable Safe Test Mode for Campaign Simulations
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
            >
              Save Email Settings
            </button>
          </div>

          <div className="pt-4 border-t border-[#E6EAF0] space-y-2.5">
            <p className="text-xs font-semibold text-[#202B3C]">
              Quick SMTP Delivery Verification
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                value={testRecipient}
                onChange={(e) => setTestRecipient(e.target.value)}
                placeholder="recipient@gmail.com"
                className="flex-1 px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
              <button
                type="button"
                disabled={sendingVerification}
                onClick={async () => {
                  setSendingVerification(true);
                  try {
                    const res = await api.post('/email/send-test', {
                      to: testRecipient,
                      subject: 'NEXORA CRM — Settings SMTP Verification',
                      message:
                        'SMTP test email triggered from Workspace Settings.',
                    });
                    addToast({
                      title: res.data?.ok
                        ? 'Verification Email Sent!'
                        : 'Email Failed',
                      message: res.data?.ok
                        ? `Delivered to ${testRecipient} (${res.data.status}).`
                        : res.data?.error || 'Could not deliver.',
                      type: res.data?.ok ? 'success' : 'error',
                    });
                  } catch (err) {
                    addToast({
                      title: 'Error',
                      message:
                        err.response?.data?.message ||
                        'Sign in with backend running to send live SMTP test.',
                      type: 'error',
                    });
                  } finally {
                    setSendingVerification(false);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-[#12A8A0] hover:bg-[#0F8F88] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {sendingVerification ? 'Sending...' : 'Send Test Email'}
              </button>
            </div>
          </div>
        </form>
      )}

      {activeTab === 'notifications' && (
        <form
          onSubmit={saveNotifs}
          className="bg-white border border-[#E6EAF0] rounded-2xl p-6 max-w-xl space-y-3"
        >
          <h2 className="text-base font-bold text-[#202B3C] mb-2">
            Real-Time Notification Triggers
          </h2>
          {[
            { key: 'newLeadAlerts', label: 'New lead assignment alerts' },
            { key: 'dealStageAlerts', label: 'Deal stage movement alerts' },
            { key: 'overdueTaskAlerts', label: 'Overdue follow-up reminders' },
            {
              key: 'campaignSummaryAlerts',
              label: 'Email campaign completion summaries',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between p-3 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] text-xs font-medium text-[#202B3C]"
            >
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={notifPrefs[item.key]}
                onChange={(e) =>
                  setNotifPrefs({ ...notifPrefs, [item.key]: e.target.checked })
                }
              />
            </label>
          ))}
          <button
            type="submit"
            className="mt-2 px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
          >
            Save Preferences
          </button>
        </form>
      )}

      {activeTab === 'permissions' && (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-[#E6EAF0]">
            <h2 className="text-base font-bold text-[#202B3C]">
              Role-Based Access Control Matrix
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F7FB] text-[11px] uppercase text-[#778398]">
                <tr>
                  <th className="py-3 px-4">Module</th>
                  <th className="py-3 px-4">Admin</th>
                  <th className="py-3 px-4">Sales Executive</th>
                  <th className="py-3 px-4">Marketing Manager</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EAF0]">
                {[
                  ['Leads & Customers', 'Full CRUD', 'Assigned CRUD', 'View / Segment'],
                  ['Sales Pipeline & Deals', 'Full CRUD', 'Assigned CRUD', 'Restricted'],
                  ['Email Campaigns & Templates', 'Full CRUD', 'Restricted', 'Full CRUD'],
                  ['Employee & Automation Admin', 'Full Access', 'Restricted', 'Restricted'],
                  ['Reports & Analytics', 'Company-Wide', 'Personal', 'Marketing ROI'],
                ].map(([mod, a, s, m]) => (
                  <tr key={mod}>
                    <td className="py-3 px-4 font-semibold text-[#202B3C]">
                      {mod}
                    </td>
                    <td className="py-3 px-4 text-[#12A8A0] font-semibold">{a}</td>
                    <td className="py-3 px-4 text-[#5367E8] font-medium">{s}</td>
                    <td className="py-3 px-4 text-[#778398] font-medium">{m}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-[#E6EAF0]">
            <h2 className="text-base font-bold text-[#202B3C]">
              Live System Audit Logs ({auditLogs.length})
            </h2>
            <p className="text-xs text-[#778398]">
              Every lead creation, conversion, stage move, campaign dispatch,
              and settings change is recorded.
            </p>
          </div>
          <div className="divide-y divide-[#E6EAF0] max-h-[460px] overflow-y-auto">
            {auditLogs.map((log) => (
              <div
                key={log._id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <StatusBadge label={log.action} tone="in_progress" />
                    <span className="font-semibold text-[#202B3C]">
                      {log.entity}
                    </span>
                  </div>
                  <p className="text-[#778398] mt-1">
                    {log.details} · Actor: <strong>{log.actor}</strong>
                  </p>
                </div>
                <span className="text-[11px] text-[#778398] shrink-0">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetDemoData();
          addToast({
            title: 'Sample data restored',
            message: 'All CRM modules reset to clean demonstration records.',
            type: 'success',
          });
        }}
        title="Reset Sample CRM Data"
        message="This will restore all leads, customers, deals, tasks, campaigns, and audit logs back to their initial demonstration state."
        confirmLabel="Restore Defaults"
        tone="primary"
      />
    </PageTransition>
  );
}
