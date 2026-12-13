import { useState } from 'react';
import { Bell, Lock } from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import PasswordInput from '../../components/common/PasswordInput';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { useToast } from '../../context/ToastContext';
import customerApi from '../../services/customerApi';

export default function CustomerSettingsPage() {
  const { customer, refreshCustomerProfile } = useCustomerAuth();
  const { addToast } = useToast();

  const [prefs, setPrefs] = useState(
    customer?.notificationPrefs || {
      enquiryUpdates: true,
      dealUpdates: true,
      appointmentReminders: true,
      ticketUpdates: true,
    }
  );

  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    try {
      const res = await customerApi.put('/customer/profile', {
        notificationPrefs: prefs,
      });
      refreshCustomerProfile(res.data.customer);
      addToast({
        title: 'Preferences saved',
        message: 'Notification settings updated.',
        type: 'success',
      });
    } catch {
      addToast({
        title: 'Error',
        message: 'Failed to save preferences.',
        type: 'error',
      });
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword.length < 6) {
      addToast({
        title: 'Invalid password',
        message: 'New password must be at least 6 characters.',
        type: 'error',
      });
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      addToast({
        title: 'Mismatch',
        message: 'Passwords do not match.',
        type: 'error',
      });
      return;
    }
    try {
      await customerApi.put('/customer/change-password', {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      addToast({
        title: 'Password changed',
        message: 'Your customer portal password has been updated.',
        type: 'success',
      });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      addToast({
        title: 'Update failed',
        message: err.response?.data?.message || 'Current password incorrect.',
        type: 'error',
      });
    }
  };

  return (
    <PageTransition>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
          Account Settings
        </h1>
        <p className="text-sm text-[#778398] mt-1">
          Configure portal notification preferences and update your security
          password.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Notification Preferences */}
        <form
          onSubmit={handleSavePrefs}
          className="bg-white border border-[#E6EAF0] rounded-2xl p-6 space-y-3"
        >
          <div className="flex items-center gap-2 mb-2">
            <Bell className="w-4 h-4 text-[#5367E8]" />
            <h2 className="text-base font-bold text-[#202B3C]">
              Notification Preferences
            </h2>
          </div>
          {[
            { key: 'enquiryUpdates', label: 'Enquiry status updates' },
            { key: 'dealUpdates', label: 'Deal & proposal progress alerts' },
            { key: 'appointmentReminders', label: 'Appointment reminders' },
            { key: 'ticketUpdates', label: 'Support ticket resolution alerts' },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between p-3 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] text-xs font-medium text-[#202B3C]"
            >
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={Boolean(prefs[item.key])}
                onChange={(e) =>
                  setPrefs({ ...prefs, [item.key]: e.target.checked })
                }
              />
            </label>
          ))}
          <button
            type="submit"
            className="mt-2 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold cursor-pointer"
          >
            Save Notification Settings
          </button>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="bg-white border border-[#E6EAF0] rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2 mb-1">
            <Lock className="w-4 h-4 text-[#12A8A0]" />
            <h2 className="text-base font-bold text-[#202B3C]">
              Change Password
            </h2>
          </div>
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
            className="px-4 py-2 rounded-xl bg-[#202B3C] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            Update Password
          </button>
        </form>
      </div>
    </PageTransition>
  );
}
