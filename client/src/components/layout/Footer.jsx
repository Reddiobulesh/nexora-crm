export default function Footer() {
  const version = import.meta.env.VITE_APP_VERSION || '1.0.0';
  return (
    <footer className="bg-white border-t border-[#E6EAF0] px-6 py-3.5 text-xs text-[#778398] flex flex-col sm:flex-row items-center justify-between gap-2">
      <p>
        © {new Date().getFullYear()} <span className="font-semibold text-[#202B3C]">NEXORA CRM</span> — Enterprise Customer Relationship Platform.
      </p>
      <p className="flex items-center gap-3">
        <span>Release v{version}</span>
        <span className="w-1 h-1 rounded-full bg-[#CBD5E1]" />
        <span>All systems operational</span>
      </p>
    </footer>
  );
}
