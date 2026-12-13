import { useEffect, useState } from 'react';
import { CalendarClock, Clock, Plus, Video, XCircle } from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { useToast } from '../../context/ToastContext';
import customerApi from '../../services/customerApi';

export default function CustomerAppointmentsPage() {
  const { syncTick } = useCustomerAuth();
  const { addToast } = useToast();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);

  const [form, setForm] = useState({
    title: '',
    dueDate: '2026-12-15',
    dueTime: '11:00',
    durationMinutes: 30,
    meetingType: 'Video Call',
    notes: '',
  });

  const loadAppointments = () => {
    setLoading(true);
    customerApi
      .get('/customer/appointments')
      .then((res) => setAppointments(res.data?.appointments || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAppointments();
  }, [syncTick]);

  const handleBook = async (e) => {
    e.preventDefault();
    try {
      const res = await customerApi.post('/customer/appointments', form);
      setAppointments((prev) => [...prev, res.data.appointment]);
      addToast({
        title: 'Appointment booked',
        message: 'Added to your sales representative’s calendar.',
        type: 'success',
      });
      setModalOpen(false);
      setForm({
        title: '',
        dueDate: '2026-12-15',
        dueTime: '11:00',
        durationMinutes: 30,
        meetingType: 'Video Call',
        notes: '',
      });
    } catch (err) {
      addToast({
        title: 'Booking failed',
        message: err.response?.data?.message || 'Unable to book appointment.',
        type: 'error',
      });
    }
  };

  const handleReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    try {
      const res = await customerApi.put(
        `/customer/appointments/${rescheduleTarget._id}`,
        {
          dueDate: rescheduleTarget.dueDate,
          dueTime: rescheduleTarget.dueTime,
          meetingType: rescheduleTarget.meetingType,
        }
      );
      setAppointments((prev) =>
        prev.map((a) =>
          a._id === rescheduleTarget._id ? res.data.appointment : a
        )
      );
      addToast({
        title: 'Appointment rescheduled',
        message: `Updated to ${rescheduleTarget.dueDate} at ${rescheduleTarget.dueTime}.`,
        type: 'success',
      });
      setRescheduleTarget(null);
    } catch {
      addToast({
        title: 'Reschedule failed',
        message: 'Could not update appointment.',
        type: 'error',
      });
    }
  };

  const handleCancel = async (appt) => {
    try {
      const res = await customerApi.put(`/customer/appointments/${appt._id}`, {
        status: 'Cancelled',
      });
      setAppointments((prev) =>
        prev.map((a) => (a._id === appt._id ? res.data.appointment : a))
      );
      addToast({
        title: 'Appointment cancelled',
        message: appt.title,
        type: 'info',
      });
    } catch {
      addToast({
        title: 'Error',
        message: 'Could not cancel appointment.',
        type: 'error',
      });
    }
  };

  return (
    <PageTransition>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            My Appointments
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            Book, reschedule, or cancel meetings directly on your sales
            representative&apos;s calendar.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold shadow-sm cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          Book Appointment
        </button>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No appointments scheduled"
          description="Book a call or demo with your dedicated sales representative."
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
            >
              Book Appointment
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {appointments.map((appt) => (
            <div
              key={appt._id}
              className="bg-white border border-[#E6EAF0] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-[#5367E8]/10 text-[#5367E8] shrink-0">
                  <Video className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-[#202B3C]">
                      {appt.title}
                    </h3>
                    <StatusBadge label={appt.status} />
                  </div>
                  <p className="text-xs text-[#778398] mt-1">
                    {appt.meetingType} · {appt.durationMinutes} mins · With{' '}
                    {appt.assignedTo?.name || 'Sales Representative'}
                  </p>
                  <p className="text-xs font-semibold text-[#5367E8] mt-1 inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {appt.dueDate} at {appt.dueTime}
                  </p>
                </div>
              </div>

              {appt.status !== 'Cancelled' && appt.status !== 'Completed' && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setRescheduleTarget({ ...appt })}
                    className="px-3 py-1.5 rounded-xl border border-[#E6EAF0] hover:border-[#5367E8] text-xs font-semibold text-[#202B3C] cursor-pointer"
                  >
                    Reschedule
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCancel(appt)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Book Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Book an Appointment"
      >
        <form onSubmit={handleBook} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Meeting Topic *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Proposal Walkthrough"
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Date *</label>
              <input
                type="date"
                required
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Time *</label>
              <input
                type="time"
                required
                value={form.dueTime}
                onChange={(e) => setForm({ ...form, dueTime: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Meeting Format
              </label>
              <select
                value={form.meetingType}
                onChange={(e) =>
                  setForm({ ...form, meetingType: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="Video Call">Video Call</option>
                <option value="Phone Call">Phone Call</option>
                <option value="In-Person">In-Person</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Duration
              </label>
              <select
                value={form.durationMinutes}
                onChange={(e) =>
                  setForm({ ...form, durationMinutes: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Agenda</label>
            <textarea
              rows={2}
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
              Confirm Booking
            </button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Appointment"
        subtitle={rescheduleTarget?.title}
        maxWidth="max-w-md"
      >
        {rescheduleTarget && (
          <form onSubmit={handleReschedule} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  New Date
                </label>
                <input
                  type="date"
                  required
                  value={rescheduleTarget.dueDate}
                  onChange={(e) =>
                    setRescheduleTarget({
                      ...rescheduleTarget,
                      dueDate: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  New Time
                </label>
                <input
                  type="time"
                  required
                  value={rescheduleTarget.dueTime}
                  onChange={(e) =>
                    setRescheduleTarget({
                      ...rescheduleTarget,
                      dueTime: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#E6EAF0] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
              >
                Save New Time
              </button>
            </div>
          </form>
        )}
      </Modal>
    </PageTransition>
  );
}
