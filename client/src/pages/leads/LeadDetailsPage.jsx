import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  Mail,
  Phone,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { useCrm } from '../../context/CrmContext';
import { useToast } from '../../context/ToastContext';
import { LEAD_STATUSES } from '../../data/seedData';

export default function LeadDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { leads, employees, activities, updateLead, convertLeadToCustomer, addActivity, addTask } =
    useCrm();
  const { addToast } = useToast();

  const lead = leads.find((l) => l._id === id);
  const [noteText, setNoteText] = useState('');
  const [followupOpen, setFollowupOpen] = useState(false);
  const [followupForm, setFollowupForm] = useState({
    type: 'Call',
    dueDate: '2026-12-10',
    dueTime: '11:00',
    notes: '',
  });

  if (!lead) {
    return (
      <PageTransition>
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-8 text-center">
          <h2 className="text-lg font-bold text-[#202B3C]">Lead not found</h2>
          <Link
            to="/leads"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5367E8]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Leads
          </Link>
        </div>
      </PageTransition>
    );
  }

  const owner = employees.find((e) => e._id === lead.assignedTo);
  const leadActivities = activities.filter(
    (a) => a.relatedId === lead._id || a.relatedName.includes(lead.name)
  );

  const handleConvert = () => {
    const res = convertLeadToCustomer(lead._id, { createDeal: true });
    if (res.ok) {
      addToast({
        title: 'Lead converted',
        message: `${lead.name} is now a customer.`,
        type: 'success',
      });
      navigate(`/customers/${res.customer._id}`);
    } else {
      addToast({ title: 'Notice', message: res.message, type: 'error' });
    }
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    addActivity({
      type: 'Note',
      subject: 'Lead Remark Added',
      description: noteText.trim(),
      relatedType: 'Lead',
      relatedId: lead._id,
      relatedName: `${lead.name} · ${lead.company}`,
    });
    updateLead(lead._id, { notes: noteText.trim() });
    setNoteText('');
    addToast({ title: 'Note saved', message: 'Logged to timeline.', type: 'success' });
  };

  return (
    <PageTransition>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/leads"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#778398] hover:text-[#202B3C]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to All Leads
        </Link>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFollowupOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6EAF0] bg-white hover:border-[#5367E8] text-xs font-semibold text-[#202B3C] cursor-pointer"
          >
            <CalendarClock className="w-4 h-4 text-[#5367E8]" />
            Schedule Follow-up
          </button>
          {lead.status !== 'Converted' && (
            <button
              type="button"
              onClick={handleConvert}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#12A8A0] hover:bg-[#0F8F88] text-white text-xs font-semibold cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              Convert to Customer
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-[#202B3C]">{lead.name}</h1>
              <p className="text-xs text-[#778398] mt-0.5">
                {lead.jobTitle || 'Decision Maker'} · {lead.company}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#5367E8]/10 text-[#5367E8]">
              <Sparkles className="w-3.5 h-3.5" />
              Score {lead.score}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <StatusBadge label={lead.status} />
            <StatusBadge label={`${lead.priority} Priority`} tone={lead.priority} />
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[#E6EAF0] text-xs">
            <div className="flex items-center gap-2.5 text-[#202B3C]">
              <Mail className="w-4 h-4 text-[#778398]" />
              <span>{lead.email}</span>
            </div>
            <div className="flex items-center gap-2.5 text-[#202B3C]">
              <Phone className="w-4 h-4 text-[#778398]" />
              <span>{lead.phone || 'Not provided'}</span>
            </div>
            <div className="flex items-center gap-2.5 text-[#202B3C]">
              <Building2 className="w-4 h-4 text-[#778398]" />
              <span>{lead.company || 'Individual'}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E6EAF0] space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#778398]">Expected Value</span>
              <span className="font-bold text-[#202B3C]">
                ${(Number(lead.expectedValue) || 0).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#778398]">Source</span>
              <span className="font-medium text-[#202B3C]">{lead.source}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#778398]">Assigned To</span>
              <span className="font-medium text-[#202B3C]">
                {owner?.name || 'Unassigned'}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E6EAF0]">
            <label className="block text-xs font-semibold text-[#202B3C] mb-1.5">
              Quick Status Update
            </label>
            <select
              value={lead.status}
              onChange={(e) => {
                updateLead(lead._id, { status: e.target.value });
                addToast({
                  title: 'Status updated',
                  message: `Lead moved to ${e.target.value}.`,
                  type: 'success',
                });
              }}
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            >
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Notes + Activity Timeline */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6">
            <h2 className="text-base font-semibold text-[#202B3C] mb-3">
              Add Lead Remark
            </h2>
            <form onSubmit={handleAddNote} className="space-y-3">
              <textarea
                rows={3}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Log qualification notes, budget details, or next steps..."
                className="w-full px-3.5 py-2.5 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold cursor-pointer"
              >
                Save Remark
              </button>
            </form>
          </div>

          <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6">
            <h2 className="text-base font-semibold text-[#202B3C] mb-4">
              Interaction Timeline
            </h2>
            {leadActivities.length === 0 ? (
              <p className="text-xs text-[#778398]">
                No interactions recorded yet.
              </p>
            ) : (
              <div className="space-y-3">
                {leadActivities.map((act) => (
                  <div
                    key={act._id}
                    className="p-3.5 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0]"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#5367E8]">
                        {act.type} · {act.subject}
                      </span>
                      <span className="text-[11px] text-[#778398]">
                        {new Date(act.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-[#202B3C] mt-1">
                      {act.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={followupOpen}
        onClose={() => setFollowupOpen(false)}
        title={`Schedule Follow-up for ${lead.name}`}
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addTask({
              title: `${followupForm.type} with ${lead.name}`,
              type: followupForm.type,
              dueDate: followupForm.dueDate,
              dueTime: followupForm.dueTime,
              priority: lead.priority || 'Medium',
              assignedTo: lead.assignedTo,
              relatedType: 'Lead',
              relatedName: `${lead.name} · ${lead.company}`,
              notes: followupForm.notes,
            });
            addToast({
              title: 'Follow-up scheduled',
              message: `${followupForm.type} set for ${followupForm.dueDate} at ${followupForm.dueTime}.`,
              type: 'success',
            });
            setFollowupOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Type</label>
              <select
                value={followupForm.type}
                onChange={(e) =>
                  setFollowupForm({ ...followupForm, type: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="Call">Call</option>
                <option value="Meeting">Meeting</option>
                <option value="Follow-up">Follow-up</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Date</label>
              <input
                type="date"
                value={followupForm.dueDate}
                onChange={(e) =>
                  setFollowupForm({ ...followupForm, dueDate: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Time</label>
              <input
                type="time"
                value={followupForm.dueTime}
                onChange={(e) =>
                  setFollowupForm({ ...followupForm, dueTime: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Notes</label>
            <textarea
              rows={2}
              value={followupForm.notes}
              onChange={(e) =>
                setFollowupForm({ ...followupForm, notes: e.target.value })
              }
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFollowupOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E6EAF0] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
            >
              Schedule
            </button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
}
