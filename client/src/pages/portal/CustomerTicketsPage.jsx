import { useEffect, useState } from 'react';
import { LifeBuoy, Plus, Star } from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { useToast } from '../../context/ToastContext';
import customerApi from '../../services/customerApi';

export default function CustomerTicketsPage() {
  const { syncTick } = useCustomerAuth();
  const { addToast } = useToast();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    subject: '',
    category: 'Technical Support',
    priority: 'Medium',
    description: '',
  });

  useEffect(() => {
    setLoading(true);
    customerApi
      .get('/customer/tickets')
      .then((res) => setTickets(res.data?.tickets || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [syncTick]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await customerApi.post('/customer/tickets', form);
      setTickets((prev) => [res.data.ticket, ...prev]);
      addToast({
        title: `Ticket ${res.data.ticket.ticketNumber} created`,
        message: 'Routed to our support & account team.',
        type: 'success',
      });
      setModalOpen(false);
      setForm({
        subject: '',
        category: 'Technical Support',
        priority: 'Medium',
        description: '',
      });
    } catch (err) {
      addToast({
        title: 'Error',
        message: err.response?.data?.message || 'Could not create ticket.',
        type: 'error',
      });
    }
  };

  const handleRate = async (ticketId, score) => {
    try {
      const res = await customerApi.put(`/customer/tickets/${ticketId}/feedback`, {
        feedbackScore: score,
      });
      setTickets((prev) =>
        prev.map((t) => (t._id === ticketId ? res.data.ticket : t))
      );
      addToast({
        title: 'Thank you for your feedback!',
        message: `Rated ${score} / 5 stars.`,
        type: 'success',
      });
    } catch {
      // ignore
    }
  };

  return (
    <PageTransition>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            Support Tickets
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            Raise support requests, monitor resolution notes, and rate your
            experience.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold shadow-sm cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          New Support Ticket
        </button>
      </div>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={LifeBuoy}
          title="No support tickets"
          description="Need help with onboarding, billing, or configuration? Create a ticket anytime."
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
            >
              Create Ticket
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {tickets.map((tkt) => (
            <div
              key={tkt._id}
              className="bg-white border border-[#E6EAF0] rounded-2xl p-5 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#5367E8]">
                    {tkt.ticketNumber}
                  </span>
                  <h3 className="text-sm font-bold text-[#202B3C]">
                    {tkt.subject}
                  </h3>
                  <StatusBadge label={tkt.priority} />
                  <StatusBadge label={tkt.status} />
                </div>
                <span className="text-[11px] text-[#778398]">
                  {new Date(tkt.createdAt).toLocaleDateString()}
                </span>
              </div>

              <p className="text-xs text-[#778398]">{tkt.description}</p>

              {tkt.resolutionNotes && (
                <div className="p-3 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] text-xs">
                  <span className="font-semibold text-[#12A8A0]">
                    Support Update:{' '}
                  </span>
                  <span className="text-[#202B3C]">{tkt.resolutionNotes}</span>
                </div>
              )}

              {(tkt.status === 'Resolved' || tkt.status === 'Closed') && (
                <div className="pt-2 border-t border-[#E6EAF0] flex items-center justify-between text-xs">
                  <span className="text-[#778398]">Rate resolution:</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => handleRate(tkt._id, star)}
                        className="p-0.5 cursor-pointer"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`w-4 h-4 ${
                            (tkt.feedbackScore || 0) >= star
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Support Ticket"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Subject *
            </label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="Technical Support">Technical Support</option>
                <option value="Authentication & SSO">
                  Authentication & SSO
                </option>
                <option value="Billing">Billing</option>
                <option value="General Support">General Support</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm({ ...form, priority: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Description *
            </label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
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
              Submit Ticket
            </button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
}
