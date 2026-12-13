import { useMemo, useState } from 'react';
import {
  FileText,
  Mail,
  MessageCircle,
  PhoneCall,
  Plus,
  Video,
} from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import { useCrm } from '../../context/CrmContext';
import { useToast } from '../../context/ToastContext';

const TYPES = ['All', 'Call', 'Email', 'Meeting', 'WhatsApp', 'Note'];

const TYPE_ICON = {
  Call: PhoneCall,
  Email: Mail,
  Meeting: Video,
  WhatsApp: MessageCircle,
  Note: FileText,
};

export default function ActivitiesPage() {
  const { activities, customers, leads, addActivity } = useCrm();
  const { addToast } = useToast();

  const [typeFilter, setTypeFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    type: 'Call',
    subject: '',
    description: '',
    relatedType: 'Customer',
    relatedName: '',
  });

  const filtered = useMemo(() => {
    return activities.filter((a) =>
      typeFilter === 'All' ? true : a.type === typeFilter
    );
  }, [activities, typeFilter]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.subject.trim()) return;
    addActivity(form);
    addToast({
      title: 'Interaction logged',
      message: `${form.type} recorded in customer timeline.`,
      type: 'success',
    });
    setModalOpen(false);
    setForm({
      type: 'Call',
      subject: '',
      description: '',
      relatedType: 'Customer',
      relatedName: '',
    });
  };

  return (
    <PageTransition>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            Customer Interaction History
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            Chronological log of calls, emails, meetings, WhatsApp chats, and
            representative remarks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          Log Interaction
        </button>
      </div>

      {/* Type Filter Pills */}
      <div className="flex flex-wrap gap-2 mb-6">
        {TYPES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              typeFilter === t
                ? 'bg-[#5367E8] text-white'
                : 'bg-white border border-[#E6EAF0] text-[#778398] hover:text-[#202B3C]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Chronological Timeline */}
      <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6 space-y-4">
        {filtered.map((act) => {
          const Icon = TYPE_ICON[act.type] || FileText;
          return (
            <div
              key={act._id}
              className="flex items-start gap-4 p-4 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0]"
            >
              <div className="p-2.5 rounded-xl bg-[#5367E8]/10 text-[#5367E8] shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge label={act.type} tone="in_progress" />
                    <h3 className="text-sm font-semibold text-[#202B3C]">
                      {act.subject}
                    </h3>
                  </div>
                  <span className="text-[11px] text-[#778398]">
                    {new Date(act.timestamp).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-[#202B3C] mt-1.5 leading-relaxed">
                  {act.description}
                </p>
                <p className="text-[11px] text-[#778398] mt-1.5">
                  Account: <strong>{act.relatedName || 'General'}</strong> ·
                  Logged by {act.performedBy}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Customer Interaction"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Interaction Type
              </label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="Call">Phone Call</option>
                <option value="Email">Email</option>
                <option value="Meeting">Meeting</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Note">Internal Note</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Customer / Lead
              </label>
              <input
                list="crm-contacts-list"
                value={form.relatedName}
                onChange={(e) =>
                  setForm({ ...form, relatedName: e.target.value })
                }
                placeholder="Select or type company/lead..."
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
              <datalist id="crm-contacts-list">
                {customers.map((c) => (
                  <option key={c._id} value={c.company} />
                ))}
                {leads.map((l) => (
                  <option key={l._id} value={`${l.name} · ${l.company}`} />
                ))}
              </datalist>
            </div>
          </div>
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
          <div>
            <label className="block text-xs font-semibold mb-1">
              Summary / Remarks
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
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E6EAF0] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
            >
              Save Interaction
            </button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
}
