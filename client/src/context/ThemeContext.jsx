import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);
const THEME_KEY = 'nexora_theme';
const ACCENT_KEY = 'nexora_accent';

export const ACCENT_THEMES = {
  indigo: {
    key: 'indigo',
    label: 'Indigo & Teal',
    primary: '#5367E8',
    primaryHover: '#4255D6',
    secondary: '#12A8A0',
    glow: 'rgba(83, 103, 232, 0.18)',
  },
  violet: {
    key: 'violet',
    label: 'Royal Violet',
    primary: '#7C3AED',
    primaryHover: '#6D28D9',
    secondary: '#0EA5E9',
    glow: 'rgba(124, 58, 237, 0.18)',
  },
  emerald: {
    key: 'emerald',
    label: 'Emerald Ocean',
    primary: '#059669',
    primaryHover: '#047857',
    secondary: '#2563EB',
    glow: 'rgba(5, 150, 105, 0.18)',
  },
  crimson: {
    key: 'crimson',
    label: 'Ruby & Amber',
    primary: '#E11D48',
    primaryHover: '#BE123C',
    secondary: '#F59E0B',
    glow: 'rgba(225, 29, 72, 0.18)',
  },
};

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  const [accent, setAccent] = useState(() => {
    try {
      const saved = localStorage.getItem(ACCENT_KEY);
      if (saved && ACCENT_THEMES[saved]) return saved;
    } catch {
      // ignore
    }
    return 'indigo';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const cfg = ACCENT_THEMES[accent] || ACCENT_THEMES.indigo;
    const root = document.documentElement;
    root.style.setProperty('--nexora-primary', cfg.primary);
    root.style.setProperty('--nexora-primary-hover', cfg.primaryHover);
    root.style.setProperty('--nexora-secondary', cfg.secondary);
    root.style.setProperty('--nexora-glow', cfg.glow);
    try {
      localStorage.setItem(ACCENT_KEY, accent);
    } catch {
      // ignore
    }
  }, [accent]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        setTheme,
        toggleTheme,
        accent,
        accentConfig: ACCENT_THEMES[accent] || ACCENT_THEMES.indigo,
        setAccent,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
