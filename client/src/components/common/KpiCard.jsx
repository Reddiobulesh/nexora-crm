import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, ChevronRight } from 'lucide-react';
import AnimatedCounter from './AnimatedCounter';

export default function KpiCard({
  title,
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  trend = null,
  subtitle = '',
  icon: Icon,
  accent = 'primary',
  to = '',
  onClick,
}) {
  const navigate = useNavigate();
  const interactive = Boolean(to || onClick);
  const handlePress = () => {
    if (onClick) onClick();
    else if (to) navigate(to);
  };

  const isPositive = trend === null ? true : Number(trend) >= 0;
  const accentStyles =
    accent === 'secondary'
      ? 'bg-[#12A8A0]/10 text-[#12A8A0]'
      : accent === 'amber'
        ? 'bg-amber-500/10 text-amber-600'
        : accent === 'rose'
          ? 'bg-rose-500/10 text-rose-600'
          : 'bg-[#5367E8]/10 text-[#5367E8]';

  return (
    <motion.div
      whileHover={{ y: -2, transition: { duration: 0.18 } }}
      onClick={interactive ? handlePress : undefined}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handlePress();
              }
            }
          : undefined
      }
      className={`group bg-white border border-[#E6EAF0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] hover:shadow-md transition-shadow ${
        interactive ? 'cursor-pointer' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#778398]">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#202B3C] tracking-tight">
            <AnimatedCounter
              value={value}
              prefix={prefix}
              suffix={suffix}
              decimals={decimals}
            />
          </p>
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl shrink-0 ${accentStyles}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {(trend !== null || subtitle) && (
        <div className="mt-3.5 flex items-center gap-2 text-xs">
          {trend !== null && (
            <span
              className={`inline-flex items-center gap-0.5 font-semibold px-2 py-0.5 rounded-full ${
                isPositive
                  ? 'bg-[#12A8A0]/10 text-[#12A8A0]'
                  : 'bg-rose-50 text-rose-600'
              }`}
            >
              {isPositive ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5" />
              )}
              {Math.abs(Number(trend))}%
            </span>
          )}
          {subtitle && (
            <span className="text-[#778398] truncate flex-1">{subtitle}</span>
          )}
          {interactive && (
            <ChevronRight className="w-3.5 h-3.5 text-[#5367E8] opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-auto" />
          )}
        </div>
      )}
    </motion.div>
  );
}
