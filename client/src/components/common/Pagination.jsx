import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}) {
  if (totalItems === 0) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div className="px-5 py-3.5 border-t border-[#E6EAF0] bg-white flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#778398]">
      <span>
        Showing <strong className="text-[#202B3C]">{start}</strong>–
        <strong className="text-[#202B3C]">{end}</strong> of{' '}
        <strong className="text-[#202B3C]">{totalItems}</strong> records
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="p-1.5 rounded-lg border border-[#E6EAF0] text-[#202B3C] hover:bg-[#F5F7FB] disabled:opacity-40 cursor-pointer"
          aria-label="Previous page"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="px-2.5 font-medium text-[#202B3C]">
          Page {page} of {Math.max(1, totalPages)}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="p-1.5 rounded-lg border border-[#E6EAF0] text-[#202B3C] hover:bg-[#F5F7FB] disabled:opacity-40 cursor-pointer"
          aria-label="Next page"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
