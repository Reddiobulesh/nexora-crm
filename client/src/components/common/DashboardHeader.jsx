import { Calendar } from 'lucide-react';

const RANGES = ['7D', '30D', '90D', '1Y'];

export default function DashboardHeader({
  title,
  subtitle,
  dateRange,
  onDateRangeChange,
  actions,
}) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            {title}
          </h1>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#12A8A0]/10 text-[#12A8A0]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#12A8A0] animate-pulse" />
            Live Sync
          </span>
        </div>
        {subtitle && (
          <p className="text-sm text-[#778398] mt-1">{subtitle}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {onDateRangeChange && (
          <div className="inline-flex items-center bg-white border border-[#E6EAF0] rounded-xl p-1">
            <Calendar className="w-3.5 h-3.5 text-[#778398] ml-2 mr-1.5" />
            {RANGES.map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => onDateRangeChange(range)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  dateRange === range
                    ? 'bg-[#5367E8] text-white'
                    : 'text-[#778398] hover:text-[#202B3C]'
                }`}
              >
                {range}
              </button>
            ))}
          </div>
        )}
        {actions}
      </div>
    </div>
  );
}
