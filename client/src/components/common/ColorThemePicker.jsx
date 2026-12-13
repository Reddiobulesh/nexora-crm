import { useState } from 'react';
import { Palette } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { ACCENT_THEMES, useTheme } from '../../context/ThemeContext';

export default function ColorThemePicker() {
  const { accent, setAccent } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title="Change Accent Color Theme"
        aria-label="Change Accent Color Theme"
        className="p-2 rounded-xl border border-[#E6EAF0] bg-white hover:bg-[#F5F7FB] text-[#202B3C] cursor-pointer"
      >
        <Palette className="w-4 h-4 text-[#5367E8]" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 mt-2 w-52 max-w-[calc(100vw-2rem)] bg-white border border-[#E6EAF0] rounded-2xl shadow-xl p-2.5 z-50 space-y-1"
          >
            <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#778398]">
              Accent Color Theme
            </p>
            {Object.values(ACCENT_THEMES).map((item) => {
              const active = accent === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setAccent(item.key);
                    setOpen(false);
                  }}
                  className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between text-xs font-medium cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#5367E8]/10 text-[#5367E8] font-semibold'
                      : 'text-[#202B3C] hover:bg-[#F5F7FB]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="flex items-center gap-1">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: item.primary }}
                    />
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: item.secondary }}
                    />
                  </span>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
