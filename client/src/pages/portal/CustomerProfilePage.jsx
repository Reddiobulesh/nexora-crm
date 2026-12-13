import { useState } from 'react';
import { Mail, Phone, Save, UserCheck } from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { useToast } from '../../context/ToastContext';
import customerApi from '../../services/customerApi';

export default function CustomerProfilePage() {
  const { customer, refreshCustomerProfile } = useCustomerAuth();
  const { addToast } = useToast();

  const [form, setForm] = useState({
    name: customer?.name || '',
    phone: customer?.phone || '',
    company: customer?.company || '',
    jobTitle: customer?.jobTitle || '',
    industry: customer?.industry || '',
    address: customer?.address || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await customerApi.put('/customer/profile', form);
      refreshCustomerProfile(res.data.customer);
      addToast({
        title: 'Profile updated',
        message: 'Your personal and company details were saved.',
        type: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Update failed',
        message: err.response?.data?.message || 'Could not update profile.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const rep = customer?.assignedSalesRep;

  return (
    <PageTransition>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
          My Profile
        </h1>
        <p className="text-sm text-[#778398] mt-1">
          Manage your personal contact information and view your assigned
          NEXORA representative.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 bg-white border border-[#E6EAF0] rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#202B3C]">
            Personal & Company Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={customer?.email || ''}
                className="w-full px-3 py-2 text-xs bg-slate-100 border border-[#E6EAF0] rounded-xl text-[#778398]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Company *
              </label>
              <input
                type="text"
                required
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Job Title
              </label>
              <input
                type="text"
                value={form.jobTitle}
                onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Industry
              </label>
              <input
                type="text"
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6 h-fit">
          <div className="flex items-center gap-2 mb-4">
            <UserCheck className="w-4 h-4 text-[#12A8A0]" />
            <h2 className="text-base font-bold text-[#202B3C]">
              Assigned Sales Representative
            </h2>
          </div>
          {rep ? (
            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0]">
                <p className="text-sm font-bold text-[#202B3C]">{rep.name}</p>
                <p className="text-[#5367E8] font-medium mt-0.5">
                  {rep.jobTitle}
                </p>
                <p className="text-[#778398]">{rep.department}</p>
              </div>
              <div className="flex items-center gap-2 text-[#202B3C]">
                <Mail className="w-4 h-4 text-[#778398]" />
                <span>{rep.email}</span>
              </div>
              {rep.phone && (
                <div className="flex items-center gap-2 text-[#202B3C]">
                  <Phone className="w-4 h-4 text-[#778398]" />
                  <span>{rep.phone}</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#778398]">
              Representative assignment pending.
            </p>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
