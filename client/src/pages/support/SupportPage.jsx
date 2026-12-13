import { useMemo, useState } from 'react';
import { LifeBuoy, Plus, Search, Star } from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { useCrm } from '../../context/CrmContext';
import { useToast } from '../../context/ToastContext';

const TICKET_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

export default function SupportPage() {
  const { tickets, customers, employees, addTicket, updateTicket } = useCrm();
  const { addToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);

  const [form, setForm] = useState({
    subject: '',
    description: '',
    customerId: customers[0]?._id || '',
    priority: 'Medium',
    assignedTo: employees[0]?._id || '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (
        q &&
        !`${t.ticketNumber} ${t.subject} ${t.customerName}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tickets, search, statusFilter]);

  const handleCreate = (e) => {
    e.preventDefault();
    if (!form.subject.trim()) return;
    const customer = customers.find((c) => c._id === form.customerId);
    addTicket({
      ...form,
      customerName: customer?.company || 'General Account',
    });
    addToast({
      title: 'Support ticket created',
      message: form.subject,
      type: 'success',
    });
    setCreateOpen(false);
    setForm({
      subject: '',
      description: '',
      customerId: customers[0]?._id || '',
      priority: 'Medium',
      assignedTo: employees[0]?._id || '',
    });
  };

  const agentName = (id) =>
    employees.find((e) => e._id === id)?.name || 'Support Queue';

  return (
    <PageTransition>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            Customer Support & Tickets
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            Manage customer inquiries, agent assignments, resolution notes, and
            CSAT feedback.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          Create Ticket
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E6EAF0] rounded-2xl p-4 mb-5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#778398] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ticket #, subject, customer..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['All', ...TICKET_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#5367E8] text-white'
                  : 'bg-[#F5F7FB] text-[#778398]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Tickets List */}
      <div className="space-y-3">
        {filtered.map((tkt) => (
          <div
            key={tkt._id}
            onClick={() => setSelectedTicket(tkt)}
            className="bg-white border border-[#E6EAF0] rounded-2xl p-5 hover:border-[#5367E8]/50 transition-colors cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-[#5367E8]/10 text-[#5367E8] shrink-0">
                <LifeBuoy className="w-4 h-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#5367E8]">
                    {tkt.ticketNumber}
                  </span>
                  <h3 className="text-sm font-semibold text-[#202B3C]">
                    {tkt.subject}
                  </h3>
                  <StatusBadge label={tkt.priority} />
                  <StatusBadge label={tkt.status} />
                </div>
                <p className="text-xs text-[#778398] mt-1">
                  {tkt.customerName} · Assigned to {agentName(tkt.assignedTo)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs shrink-0">
              {tkt.feedbackScore && (
                <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {tkt.feedbackScore}/5
                </span>
              )}
              <span className="text-[11px] text-[#778398]">
                Opened {new Date(tkt.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Create Ticket Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Customer
              </label>
              <select
                value={form.customerId}
                onChange={(e) =>
                  setForm({ ...form, customerId: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.company}
                  </option>
                ))}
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
                Assign Agent
              </label>
              <select
                value={form.assignedTo}
                onChange={(e) =>
                  setForm({ ...form, assignedTo: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Description
            </label>
            <textarea
              rows={3}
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
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E6EAF0] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
            >
              Submit Ticket
            </button>
          </div>
        </form>
      </Modal>

      {/* Ticket Detail & Resolution Modal */}
      <Modal
        open={Boolean(selectedTicket)}
        onClose={() => setSelectedTicket(null)}
        title={
          selectedTicket
            ? `${selectedTicket.ticketNumber} · ${selectedTicket.subject}`
            : ''
        }
        subtitle={selectedTicket?.customerName}
      >
        {selectedTicket && (
          <div className="space-y-4 text-xs">
            <p className="text-[#202B3C] bg-[#F5F7FB] p-3.5 rounded-xl border border-[#E6EAF0]">
              {selectedTicket.description}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Status</label>
                <select
                  value={selectedTicket.status}
                  onChange={(e) => {
                    updateTicket(selectedTicket._id, { status: e.target.value });
                    setSelectedTicket({
                      ...selectedTicket,
                      status: e.target.value,
                    });
                    addToast({
                      title: 'Ticket updated',
                      message: `Status changed to ${e.target.value}.`,
                      type: 'success',
                    });
                  }}
                  className="w-full px-3 py-2 bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
                >
                  {TICKET_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  Assigned Agent
                </label>
                <select
                  value={selectedTicket.assignedTo}
                  onChange={(e) => {
                    updateTicket(selectedTicket._id, {
                      assignedTo: e.target.value,
                    });
                    setSelectedTicket({
                      ...selectedTicket,
                      assignedTo: e.target.value,
                    });
                  }}
                  className="w-full px-3 py-2 bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
                >
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">
                Resolution Notes
              </label>
              <textarea
                rows={3}
                value={selectedTicket.resolutionNotes}
                onChange={(e) =>
                  setSelectedTicket({
                    ...selectedTicket,
                    resolutionNotes: e.target.value,
                  })
                }
                placeholder="Document troubleshooting steps or resolution..."
                className="w-full px-3 py-2 bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  updateTicket(selectedTicket._id, {
                    resolutionNotes: selectedTicket.resolutionNotes,
                  });
                  addToast({
                    title: 'Resolution notes saved',
                    message: selectedTicket.ticketNumber,
                    type: 'success',
                  });
                  setSelectedTicket(null);
                }}
                className="px-4 py-2 rounded-xl bg-[#5367E8] text-white font-semibold cursor-pointer"
              >
                Save & Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </PageTransition>
  );
}
