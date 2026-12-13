import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  FileText,
  MailCheck,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import nexoraLogo from '../../assets/nexora-logo.png';
import crmVisual from '../../assets/crm-pipeline-visual.svg';

const STAFF_SCENES = [
  {
    id: 'pipeline',
    badge: 'Live Revenue Pipeline',
    title: 'Track every deal from New Lead to Closed-Won in real time.',
    subtitle:
      'Probability-weighted forecasting, drag-and-drop Kanban stages, and automated customer deal updates.',
    metrics: [
      { label: 'Qualified', value: '$148.5K', pct: 68, color: '#5367E8' },
      { label: 'Proposal', value: '$214.0K', pct: 82, color: '#12A8A0' },
      { label: 'Won Deals', value: '$392.4K', pct: 94, color: '#10B981' },
    ],
  },
  {
    id: 'security',
    badge: 'OTP & Admin Approval',
    title: 'Zero-trust CRM authentication with instant Gmail SMTP alerts.',
    subtitle:
      'Staff & Customer registrations require 6-digit Email OTP verification and Admin login approval.',
    metrics: [
      { label: 'OTP Verified', value: '6-Digit', pct: 100, color: '#5367E8' },
      { label: 'SMTP Delivery', value: 'Live TLS', pct: 96, color: '#12A8A0' },
      { label: 'Role Guards', value: '4 Portals', pct: 92, color: '#818CF8' },
    ],
  },
  {
    id: 'portal',
    badge: 'Omnichannel Customer 360°',
    title: 'Unified Admin, Sales, Marketing & Customer Portal workspaces.',
    subtitle:
      'Every enquiry, ticket, appointment, and announcement stays synchronized across teams via Socket.IO.',
    metrics: [
      { label: 'Enquiry Sync', value: '< 120ms', pct: 95, color: '#12A8A0' },
      { label: 'Ticket SLA', value: '99.2%', pct: 99, color: '#5367E8' },
      { label: 'Engagement', value: '+38% ROI', pct: 86, color: '#10B981' },
    ],
  },
];

const CUSTOMER_SCENES = [
  {
    id: 'enquiries',
    badge: 'Live Enquiry & Proposal Hub',
    title: 'Submit enquiries, track deals & schedule meetings directly.',
    subtitle:
      'Stay synced in real time with your assigned NEXORA sales representative and milestone updates.',
    metrics: [
      { label: 'Active Deals', value: 'Live View', pct: 88, color: '#5367E8' },
      { label: 'Meetings', value: '1-Click', pct: 94, color: '#12A8A0' },
      { label: 'Response SLA', value: 'Priority', pct: 96, color: '#10B981' },
    ],
  },
  {
    id: 'vault',
    badge: 'Secure Portal & OTP Access',
    title: 'Email OTP login verification & real-time document vault.',
    subtitle:
      'Access authorized agreements, invoices, announcements, and support tickets from any device.',
    metrics: [
      { label: 'OTP Security', value: 'Protected', pct: 100, color: '#5367E8' },
      { label: 'Announcements', value: 'Direct Mail', pct: 92, color: '#12A8A0' },
      { label: 'Ticket Tracking', value: 'Real Time', pct: 97, color: '#818CF8' },
    ],
  },
];

function AmbientLoopCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let animId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const nodes = Array.from({ length: 24 }, (_, idx) => ({
      x: ((idx * 97) % 100) / 100,
      y: ((idx * 53 + 17) % 100) / 100,
      vx: (((idx % 5) - 2) * 0.00028) || 0.00022,
      vy: ((((idx + 2) % 5) - 2) * 0.00024) || -0.00018,
      radius: 1.8 + (idx % 3) * 0.9,
      teal: idx % 2 === 0,
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let tick = 0;
    const render = () => {
      tick += 0.014;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width || 600;
      const h = rect.height || 700;

      ctx.clearRect(0, 0, w, h);

      // Animated subtle telemetry wave
      ctx.beginPath();
      for (let x = 0; x <= w; x += 14) {
        const y =
          h * 0.78 +
          Math.sin(x * 0.012 + tick * 1.4) * 18 +
          Math.cos(x * 0.007 - tick) * 10;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(18, 168, 160, 0.22)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.beginPath();
      for (let x = 0; x <= w; x += 14) {
        const y =
          h * 0.82 +
          Math.cos(x * 0.011 + tick * 1.1) * 16 +
          Math.sin(x * 0.008 + tick * 0.8) * 12;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(83, 103, 232, 0.24)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Update nodes & connecting CRM graph lines
      nodes.forEach((n) => {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0.02 || n.x > 0.98) n.vx *= -1;
        if (n.y < 0.04 || n.y > 0.96) n.vy *= -1;
      });

      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        const ax = a.x * w;
        const ay = a.y * h;

        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const bx = b.x * w;
          const by = b.y * h;
          const dist = Math.hypot(ax - bx, ay - by);
          if (dist < 145) {
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.strokeStyle = `rgba(129, 140, 248, ${(1 - dist / 145) * 0.22})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        const pulse = 1 + Math.sin(tick * 2.2 + i) * 0.25;
        ctx.beginPath();
        ctx.arc(ax, ay, a.radius * pulse, 0, Math.PI * 2);
        ctx.fillStyle = a.teal
          ? 'rgba(18, 168, 160, 0.65)'
          : 'rgba(129, 140, 248, 0.72)';
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}

export default function AuthShowcase({ variant = 'staff' }) {
  const scenes = variant === 'customer' ? CUSTOMER_SCENES : STAFF_SCENES;
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % scenes.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [scenes.length]);

  const activeScene = scenes[activeIdx] || scenes[0];

  return (
    <section className="w-full lg:w-[52%] xl:w-1/2 bg-[#17243A] text-white p-6 sm:p-8 lg:p-10 xl:p-12 flex flex-col justify-between relative overflow-hidden shrink-0">
      {/* Looping ambient animated network & telemetry waves */}
      <AmbientLoopCanvas />
      <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#5367E8]/25 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-[#12A8A0]/20 blur-3xl pointer-events-none" />

      {/* Header Logo */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-white p-1 flex items-center justify-center shadow-lg overflow-hidden shrink-0">
            <img
              src={nexoraLogo}
              alt="NEXORA CRM"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <span className="text-lg sm:text-xl font-bold tracking-tight block leading-tight">
              {variant === 'customer' ? 'NEXORA PORTAL' : 'NEXORA CRM'}
            </span>
            <p className="text-[11px] sm:text-xs text-slate-300">
              {variant === 'customer'
                ? 'Client Experience Hub'
                : 'Revenue Intelligence Suite'}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Live Sync
        </span>
      </div>

      {/* Center Animated Looping Reel + Project Preview Image */}
      <div className="relative z-10 my-6 lg:my-auto space-y-5 max-w-xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeScene.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35 }}
            className="space-y-3"
          >
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-white/10 text-[#2DD4BF] border border-white/10">
              <Sparkles className="w-3.5 h-3.5" />
              {activeScene.badge}
            </span>

            <h1 className="text-2xl sm:text-3xl xl:text-4xl font-bold leading-tight tracking-tight">
              {activeScene.title}
            </h1>

            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              {activeScene.subtitle}
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Visual Showcase Frame: Custom CRM Illustration + Live Animated Loop Overlay */}
        <div className="relative rounded-2xl border border-white/15 bg-slate-900/55 backdrop-blur-md p-3 sm:p-4 shadow-2xl overflow-hidden">
          <div className="relative rounded-xl overflow-hidden border border-white/10">
            <motion.img
              src={crmVisual}
              alt="NEXORA CRM Analytics and Sales Pipeline Preview"
              animate={{ scale: [1, 1.025, 1] }}
              transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
              className="w-full h-36 sm:h-48 lg:h-52 object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F192B]/90 via-transparent to-transparent pointer-events-none" />

            {/* Floating Live Telemetry Bars inside frame */}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 grid grid-cols-3 gap-2">
              {activeScene.metrics.map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl bg-[#111C30]/85 backdrop-blur-md border border-white/15 px-2.5 py-2"
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] text-slate-300">
                    <span className="truncate">{m.label}</span>
                    <span className="font-bold text-white shrink-0">{m.value}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${m.pct}%` }}
                      transition={{ duration: 0.7, ease: 'easeOut' }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: m.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Looping Scene Progress Selector */}
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-1">
              {scenes.map((scene, idx) => (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`Preview ${scene.badge}`}
                  className="flex-1 h-1.5 rounded-full bg-white/15 overflow-hidden cursor-pointer"
                >
                  {idx === activeIdx && (
                    <motion.div
                      key={`bar-${activeScene.id}`}
                      initial={{ width: '0%' }}
                      animate={{ width: '100%' }}
                      transition={{ duration: 4.5, ease: 'linear' }}
                      className="h-full bg-gradient-to-r from-[#5367E8] to-[#12A8A0]"
                    />
                  )}
                  {idx < activeIdx && (
                    <div className="h-full w-full bg-[#12A8A0]/75" />
                  )}
                </button>
              ))}
            </div>
            <span className="text-[10px] font-medium text-slate-300 shrink-0">
              {activeIdx + 1} / {scenes.length}
            </span>
          </div>
        </div>

        {/* Highlight Feature Pills (hidden on extra-compact phones, shown sm+) */}
        <div className="hidden sm:grid grid-cols-3 gap-3">
          {variant === 'customer' ? (
            <>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <CalendarClock className="w-4 h-4 text-[#12A8A0] mb-1.5" />
                <p className="text-xs font-semibold">Live Scheduling</p>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <FileText className="w-4 h-4 text-[#5367E8] mb-1.5" />
                <p className="text-xs font-semibold">Secure Vault</p>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <CheckCircle2 className="w-4 h-4 text-[#12A8A0] mb-1.5" />
                <p className="text-xs font-semibold">OTP Verified</p>
              </div>
            </>
          ) : (
            <>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <MailCheck className="w-4 h-4 text-[#12A8A0] mb-1.5" />
                <p className="text-xs font-semibold">Email OTP &amp; Alerts</p>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <BarChart3 className="w-4 h-4 text-[#5367E8] mb-1.5" />
                <p className="text-xs font-semibold">Live Forecasting</p>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <Users className="w-4 h-4 text-[#12A8A0] mb-1.5" />
                <p className="text-xs font-semibold">4 Role Dashboards</p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Footer Note */}
      <div className="relative z-10 hidden lg:flex items-center justify-between text-xs text-slate-400 pt-2">
        <span>
          {variant === 'customer' ? (
            <>
              Internal NEXORA team member?{' '}
              <Link to="/login" className="text-white font-semibold underline">
                Staff Login
              </Link>
            </>
          ) : (
            <>© {new Date().getFullYear()} NEXORA CRM · Built for revenue teams.</>
          )}
        </span>
        <span className="inline-flex items-center gap-1 text-slate-300">
          <ShieldCheck className="w-3.5 h-3.5 text-[#12A8A0]" />
          AES / JWT Secured
        </span>
      </div>
    </section>
  );
}
