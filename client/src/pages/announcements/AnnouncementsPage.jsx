import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BellRing,
  MailCheck,
  Megaphone,
  Plus,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import Modal from '../../components/common/Modal';
import { ROLES, useAuth } from '../../context/AuthContext';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import customerApi from '../../services/customerApi';

const PRIORITY_TONES = {
  Urgent: 'bg-rose-50 text-rose-700 border-rose-200',
  Important: 'bg-amber-50 text-amber-800 border-amber-200',
  Normal: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

export default function AnnouncementsPage({ portalMode = false }) {
  const { user } = useAuth();
  const { syncTick } = useCustomerAuth();
  const { addToast } = useToast();
  const isAdmin = !portalMode && user?.role === ROLES.ADMIN;

  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '',
    message: '',
    priority: 'Normal',
    targetAudience: 'all',
    sendEmailBroadcast: true,
  });

  const loadAnnouncements = async () => {
    try {
      const client = portalMode ? customerApi : api;
      const endpoint = portalMode ? '/customer/announcements' : '/announcements';
      const res = await client.get(endpoint);
      setAnnouncements(res.data?.announcements || []);
    } catch {
      setAnnouncements([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [portalMode, syncTick]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.message.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.post('/announcements', form);
      addToast({
        title: 'Announcement Published',
        message: form.sendEmailBroadcast
          ? `Broadcasted to portal notifications & emailed ${res.data?.emailedCount || 0} recipients.`
          : 'Published to live portal notifications.',
        type: 'success',
      });
      setModalOpen(false);
      setForm({
        title: '',
        message: '',
        priority: 'Normal',
        targetAudience: 'all',
        sendEmailBroadcast: true,
      });
      await loadAnnouncements();
    } catch (err) {
      addToast({
        title: 'Publish Failed',
        message: err.response?.data?.message || 'Unable to publish announcement.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/announcements/${id}`);
      setAnnouncements((prev) => prev.filter((a) => a._id !== id));
      addToast({
        title: 'Announcement Removed',
        message: 'Announcement has been deleted.',
        type: 'info',
      });
    } catch {
      addToast({
        title: 'Delete Failed',
        message: 'Could not delete announcement.',
        type: 'error',
      });
    }
  };

  return (
    <PageTransition>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight flex items-center gap-2">
            <Megaphone className="w-6 h-6 text-[#5367E8]" />
            {portalMode ? 'Company Announcements' : 'Announcements & Email Broadcasts'}
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            {portalMode
              ? 'Official updates, product notices, and releases sent directly to your inbox and portal.'
              : 'Broadcast live notifications and email announcements across Staff and Customer Portals.'}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold cursor-pointer self-start"
          >
            <Plus className="w-4 h-4" />
            Publish Announcement
          </button>
        )}
      </div>

      {loading ? (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-10 text-center text-sm text-[#778398]">
          Loading announcements...
        </div>
      ) : announcements.length === 0 ? (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F5F7FB] text-[#5367E8] flex items-center justify-center mx-auto mb-3">
            <BellRing className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-[#202B3C]">No Announcements Yet</h2>
          <p className="text-xs text-[#778398] mt-1">
            {isAdmin
              ? 'Publish an announcement to notify teams and customers via dashboard & email.'
              : 'No active announcements right now. Check back soon.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((item, idx) => (
            <motion.div
              key={item._id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className="bg-white border border-[#E6EAF0] rounded-2xl p-5 hover:border-[#5367E8]/50 transition-colors"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                        PRIORITY_TONES[item.priority] || PRIORITY_TONES.Normal
                      }`}
                    >
                      {item.priority}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#F5F7FB] border border-[#E6EAF0] text-[#778398]">
                      <Users className="w-3 h-3" />
                      {item.targetAudience === 'all'
                        ? 'Staff & Customers'
                        : item.targetAudience === 'customers'
                          ? 'Customers Only'
                          : 'Internal Staff'}
                    </span>
                    {item.sendEmailBroadcast && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">
                        <MailCheck className="w-3 h-3" />
                        Emailed
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-[#202B3C]">{item.title}</h3>
                  <p className="text-xs text-[#778398] whitespace-pre-line leading-relaxed">
                    {item.message}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-[#778398]">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDelete(item._id)}
                      className="p-1.5 rounded-lg text-[#778398] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Delete Announcement"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              {item.createdBy?.name && (
                <p className="text-[11px] text-[#778398] mt-3 pt-2.5 border-t border-[#E6EAF0]">
                  Published by <strong>{item.createdBy.name}</strong>
                </p>
              )}
            </motion.div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Publish New Announcement"
        subtitle="Creates instant dashboard notifications and sends emails via Nodemailer SMTP."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Announcement Title *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Q4 Platform Upgrade & Maintenance Window"
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="Normal">Normal</option>
                <option value="Important">Important</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Target Audience
              </label>
              <select
                value={form.targetAudience}
                onChange={(e) =>
                  setForm({ ...form, targetAudience: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="all">All (Staff &amp; Customers)</option>
                <option value="staff">Internal Staff Only</option>
                <option value="customers">Customer Portal Only</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Message *</label>
            <textarea
              required
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Write the full announcement message..."
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-[#202B3C] cursor-pointer">
            <input
              type="checkbox"
              checked={form.sendEmailBroadcast}
              onChange={(e) =>
                setForm({ ...form, sendEmailBroadcast: e.target.checked })
              }
            />
            Send email broadcast to all approved recipients in selected audience
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E6EAF0] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Publishing...' : 'Publish & Broadcast'}
            </button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
}
