import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  ListTodo,
  PhoneCall,
  Plus,
  Trash2,
  Video,
} from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { useCrm } from '../../context/CrmContext';
import { ROLES, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const TASK_STATUSES = [
  'Pending',
  'In Progress',
  'Completed',
  'Overdue',
  'Cancelled',
];

const EMPTY_TASK = {
  title: '',
  type: 'Follow-up',
  dueDate: '2026-12-09',
  dueTime: '11:00',
  priority: 'Medium',
  status: 'Pending',
  relatedType: 'Lead',
  relatedName: '',
  notes: '',
};

export default function FollowupsPage() {
  const { user } = useAuth();
  const { tasks, employees, addTask, updateTask, deleteTask } = useCrm();
  const { addToast } = useToast();

  const salesReps = employees.filter((e) => e.role === ROLES.SALES);

  const visibleTasks = useMemo(() => {
    if (user?.role === ROLES.SALES) {
      return tasks.filter((t) => t.assignedTo === user._id);
    }
    return tasks;
  }, [tasks, user]);

  const [viewMode, setViewMode] = useState('list'); // list | calendar
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedDay, setSelectedDay] = useState('2026-12-08');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_TASK);

  const filteredTasks = useMemo(() => {
    return visibleTasks.filter((t) =>
      statusFilter === 'All' ? true : t.status === statusFilter
    );
  }, [visibleTasks, statusFilter]);

  const overdueCount = visibleTasks.filter(
    (t) => t.status === 'Overdue'
  ).length;

  // December 2026 calendar grid helper (Dec 1, 2026 is Tuesday => offset 2)
  const calendarDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < 2; i += 1) days.push(null);
    for (let d = 1; d <= 31; d += 1) {
      const dateStr = `2026-12-${String(d).padStart(2, '0')}`;
      days.push({
        day: d,
        dateStr,
        items: visibleTasks.filter((t) => t.dueDate === dateStr),
      });
    }
    return days;
  }, [visibleTasks]);

  const selectedDayTasks = visibleTasks.filter(
    (t) => t.dueDate === selectedDay
  );

  const handleOpenCreate = (presetDate = '2026-12-09') => {
    setForm({
      ...EMPTY_TASK,
      dueDate: presetDate,
      assignedTo: user?.role === ROLES.SALES ? user._id : salesReps[0]?._id || '',
    });
    setModalOpen(true);
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    addTask(form);
    addToast({
      title: 'Follow-up scheduled',
      message: `${form.type} scheduled for ${form.dueDate} at ${form.dueTime}.`,
      type: 'success',
    });
    setModalOpen(false);
  };

  const repName = (id) =>
    employees.find((e) => e._id === id)?.name || 'Team Member';

  return (
    <PageTransition>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            Follow-ups, Tasks & Calendar
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            Schedule calls, meetings, reminders, and monitor overdue follow-ups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex bg-white border border-[#E6EAF0] rounded-xl p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#5367E8] text-white'
                  : 'text-[#778398]'
              }`}
            >
              <ListTodo className="w-3.5 h-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'calendar'
                  ? 'bg-[#5367E8] text-white'
                  : 'text-[#778398]'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              Calendar
            </button>
          </div>
          <button
            type="button"
            onClick={() => handleOpenCreate(selectedDay)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Schedule Follow-up
          </button>
        </div>
      </div>

      {/* Overdue Alert Banner */}
      {overdueCount > 0 && (
        <div className="mb-5 p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-rose-800">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              <strong>{overdueCount} overdue follow-up task(s)</strong> require
              immediate attention today.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setViewMode('list');
              setStatusFilter('Overdue');
            }}
            className="text-xs font-semibold text-rose-700 hover:underline shrink-0 cursor-pointer"
          >
            Filter Overdue
          </button>
        </div>
      )}

      {viewMode === 'list' ? (
        <>
          <div className="bg-white border border-[#E6EAF0] rounded-2xl p-4 mb-5 flex flex-wrap gap-2">
            {['All', ...TASK_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#5367E8] text-white'
                    : 'bg-[#F5F7FB] text-[#778398] hover:text-[#202B3C]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredTasks.map((task) => {
              const Icon =
                task.type === 'Meeting'
                  ? Video
                  : task.type === 'Call'
                    ? PhoneCall
                    : Clock;
              return (
                <div
                  key={task._id}
                  className="bg-white border border-[#E6EAF0] rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-[#5367E8]/10 text-[#5367E8] shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          className={`text-sm font-semibold ${
                            task.status === 'Completed'
                              ? 'line-through text-[#778398]'
                              : 'text-[#202B3C]'
                          }`}
                        >
                          {task.title}
                        </h3>
                        <StatusBadge label={task.priority} />
                        <StatusBadge label={task.status} />
                      </div>
                      <p className="text-xs text-[#778398] mt-1">
                        {task.type} · {task.relatedName || 'General'} · Owner:{' '}
                        {repName(task.assignedTo)}
                      </p>
                      <p className="text-[11px] font-medium text-[#5367E8] mt-1">
                        Due {task.dueDate} at {task.dueTime}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {task.status !== 'Completed' && (
                      <button
                        type="button"
                        onClick={() => {
                          updateTask(task._id, { status: 'Completed' });
                          addToast({
                            title: 'Task completed',
                            message: task.title,
                            type: 'success',
                          });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#12A8A0]/10 text-[#12A8A0] text-xs font-semibold hover:bg-[#12A8A0]/20 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Complete
                      </button>
                    )}
                    <select
                      value={task.status}
                      onChange={(e) =>
                        updateTask(task._id, { status: e.target.value })
                      }
                      className="px-2.5 py-1.5 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
                    >
                      {TASK_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => deleteTask(task._id)}
                      className="p-1.5 rounded-lg text-[#778398] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* Interactive Calendar View */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-[#E6EAF0] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#202B3C]">
                December 2026 Schedule
              </h2>
              <span className="text-xs text-[#778398]">
                Click any date to inspect or schedule
              </span>
            </div>
            <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-semibold text-[#778398] mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-2">
              {calendarDays.map((cell, idx) =>
                !cell ? (
                  <div key={`empty-${idx}`} className="h-20 rounded-xl" />
                ) : (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => setSelectedDay(cell.dateStr)}
                    className={`h-20 p-2 rounded-xl border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                      selectedDay === cell.dateStr
                        ? 'border-[#5367E8] bg-[#5367E8]/5'
                        : 'border-[#E6EAF0] hover:bg-[#F5F7FB]'
                    }`}
                  >
                    <span className="text-xs font-semibold text-[#202B3C]">
                      {cell.day}
                    </span>
                    {cell.items.length > 0 && (
                      <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-[#5367E8] text-white">
                        {cell.items.length} event{cell.items.length > 1 ? 's' : ''}
                      </span>
                    )}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#202B3C]">
                  {selectedDay}
                </h3>
                <p className="text-xs text-[#778398]">
                  {selectedDayTasks.length} scheduled item(s)
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleOpenCreate(selectedDay)}
                className="px-3 py-1.5 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
              >
                + Add
              </button>
            </div>
            <div className="space-y-3">
              {selectedDayTasks.length === 0 ? (
                <p className="text-xs text-[#778398]">
                  No meetings or calls scheduled on this date.
                </p>
              ) : (
                selectedDayTasks.map((t) => (
                  <div
                    key={t._id}
                    className="p-3 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[#5367E8]">
                        {t.type} · {t.dueTime}
                      </span>
                      <StatusBadge label={t.status} />
                    </div>
                    <p className="text-xs font-semibold text-[#202B3C] mt-1">
                      {t.title}
                    </p>
                    <p className="text-[11px] text-[#778398] mt-0.5">
                      {t.relatedName}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Schedule Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule Follow-up / Meeting"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Pricing Call with Acme VP"
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="Follow-up">Follow-up</option>
                <option value="Call">Call</option>
                <option value="Meeting">Meeting</option>
                <option value="Reminder">Reminder</option>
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
                Due Date
              </label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Time</label>
              <input
                type="time"
                value={form.dueTime}
                onChange={(e) => setForm({ ...form, dueTime: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Related Contact / Deal
            </label>
            <input
              type="text"
              value={form.relatedName}
              onChange={(e) =>
                setForm({ ...form, relatedName: e.target.value })
              }
              placeholder="e.g., Apex Cloud Systems"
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
              Schedule Task
            </button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
}
