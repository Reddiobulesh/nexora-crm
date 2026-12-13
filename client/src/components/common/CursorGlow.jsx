import { useEffect, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';

export default function CursorGlow() {
  const { isDark, accentConfig } = useTheme();
  const [pos, setPos] = useState({ x: -500, y: -500 });

  useEffect(() => {
    const onMove = (e) => {
      setPos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-300 hidden md:block"
      style={{
        background: `radial-gradient(420px circle at ${pos.x}px ${pos.y}px, ${
          isDark ? accentConfig.glow : 'rgba(83, 103, 232, 0.08)'
        }, transparent 70%)`,
      }}
    />
  );
}
