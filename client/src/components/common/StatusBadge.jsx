const TONE_MAP = {
  // General & Statuses
  new: 'bg-[#5367E8]/10 text-[#5367E8]',
  active: 'bg-[#12A8A0]/10 text-[#12A8A0]',
  qualified: 'bg-emerald-50 text-emerald-700',
  converted: 'bg-[#12A8A0]/10 text-[#12A8A0]',
  won: 'bg-[#12A8A0]/10 text-[#12A8A0]',
  completed: 'bg-[#12A8A0]/10 text-[#12A8A0]',
  resolved: 'bg-[#12A8A0]/10 text-[#12A8A0]',
  sent: 'bg-[#12A8A0]/10 text-[#12A8A0]',
  contacted: 'bg-sky-50 text-sky-700',
  proposal: 'bg-indigo-50 text-indigo-700',
  negotiation: 'bg-amber-50 text-amber-700',
  pending: 'bg-amber-50 text-amber-700',
  scheduled: 'bg-sky-50 text-sky-700',
  in_progress: 'bg-[#5367E8]/10 text-[#5367E8]',
  open: 'bg-[#5367E8]/10 text-[#5367E8]',
  high: 'bg-rose-50 text-rose-700',
  urgent: 'bg-rose-50 text-rose-700',
  overdue: 'bg-rose-50 text-rose-700',
  lost: 'bg-rose-50 text-rose-700',
  medium: 'bg-amber-50 text-amber-700',
  low: 'bg-slate-100 text-slate-600',
  closed: 'bg-slate-100 text-slate-600',
  draft: 'bg-slate-100 text-slate-600',
};

export default function StatusBadge({ label, tone }) {
  const normalized = (tone || label || '')
    .toString()
    .toLowerCase()
    .replace(/\s+/g, '_');
  const style = TONE_MAP[normalized] || 'bg-slate-100 text-[#778398]';

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${style}`}
    >
      {label}
    </span>
  );
}
