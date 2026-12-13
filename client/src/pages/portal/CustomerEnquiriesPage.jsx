import { useEffect, useState } from 'react';
import { HelpCircle, Plus } from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { useToast } from '../../context/ToastContext';
import customerApi from '../../services/customerApi';

const ENQUIRY_STEPS = ['New', 'Contacted', 'Qualified', 'Converted'];

export default function CustomerEnquiriesPage() {
  const { syncTick } = useCustomerAuth();
  const { addToast } = useToast();

  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    subject: '',
    serviceInterest: 'NEXORA Enterprise Suite',
    expectedValue: '',
    priority: 'Medium',
    notes: '',
  });

  const loadEnquiries = () => {
    setLoading(true);
    customerApi
      .get('/customer/enquiries')
      .then((res) => setEnquiries(res.data?.enquiries || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadEnquiries();
  }, [syncTick]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await customerApi.post('/customer/enquiries', form);
      setEnquiries((prev) => [res.data.enquiry, ...prev]);
      addToast({
        title: 'Enquiry submitted',
        message: 'Your enquiry has been sent to our sales team.',
        type: 'success',
      });
      setModalOpen(false);
      setForm({
        subject: '',
        serviceInterest: 'NEXORA Enterprise Suite',
        expectedValue: '',
        priority: 'Medium',
        notes: '',
      });
    } catch (err) {
      addToast({
        title: 'Submission failed',
        message: err.response?.data?.message || 'Could not submit enquiry.',
        type: 'error',
      });
    }
  };

  return (
    <PageTransition>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            My Enquiries
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            Submit new product or service enquiries and track real-time
            qualification progress.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold shadow-sm cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          New Enquiry
        </button>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : enquiries.length === 0 ? (
        <EmptyState
          icon={HelpCircle}
          title="No enquiries yet"
          description="Submit an enquiry to request pricing, demos, or custom solutions."
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
            >
              Submit Enquiry
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {enquiries.map((enq) => {
            const stepIdx = ENQUIRY_STEPS.indexOf(enq.status);
            return (
              <div
                key={enq._id}
                className="bg-white border border-[#E6EAF0] rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-[#202B3C]">
                        {enq.enquirySubject || enq.serviceInterest}
                      </h3>
                      <StatusBadge label={enq.status} />
                      <StatusBadge label={enq.priority} />
                    </div>
                    <p className="text-xs text-[#778398] mt-1">
                      Interest: {enq.serviceInterest} · Owner:{' '}
                      {enq.assignedTo?.name || 'Sales Team'} · Submitted{' '}
                      {new Date(enq.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  {enq.expectedValue > 0 && (
                    <span className="text-sm font-bold text-[#5367E8]">
                      Est. ${Number(enq.expectedValue).toLocaleString()}
                    </span>
                  )}
                </div>

                {enq.notes && (
                  <p className="text-xs text-[#202B3C] bg-[#F5F7FB] p-3 rounded-xl border border-[#E6EAF0]">
                    {enq.notes}
                  </p>
                )}

                {/* Live Progress Tracker */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {ENQUIRY_STEPS.map((st, idx) => {
                    const reached = stepIdx >= idx;
                    return (
                      <div key={st} className="text-center">
                        <div
                          className={`h-1.5 rounded-full mb-1.5 ${
                            reached
                              ? 'bg-gradient-to-r from-[#5367E8] to-[#12A8A0]'
                              : 'bg-[#E6EAF0]'
                          }`}
                        />
                        <span
                          className={`text-[11px] font-medium ${
                            reached ? 'text-[#5367E8]' : 'text-[#778398]'
                          }`}
                        >
                          {st}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Submit New Enquiry"
        subtitle="Your enquiry appears immediately in our sales team's Lead Management queue."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Enquiry Subject *
            </label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="e.g., Enterprise Expansion Quote for 50 Users"
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Product / Service
              </label>
              <select
                value={form.serviceInterest}
                onChange={(e) =>
                  setForm({ ...form, serviceInterest: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="NEXORA Enterprise Suite">
                  NEXORA Enterprise Suite
                </option>
                <option value="NEXORA Growth Pro">NEXORA Growth Pro</option>
                <option value="Predictive Lead Scoring Add-on">
                  AI Scoring Add-on
                </option>
                <option value="Enterprise Onboarding & Migration">
                  Onboarding Services
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Estimated Budget ($)
              </label>
              <input
                type="number"
                min="0"
                value={form.expectedValue}
                onChange={(e) =>
                  setForm({ ...form, expectedValue: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Details / Requirements
            </label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E6EAF0] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold cursor-pointer"
            >
              Submit Enquiry
            </button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
}
