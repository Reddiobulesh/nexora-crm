export default function LoadingSkeleton({ rows = 4 }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="h-14 bg-white border border-[#E6EAF0] rounded-xl px-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-3 w-1/2">
            <div className="w-8 h-8 rounded-lg bg-[#E6EAF0]" />
            <div className="space-y-1.5 flex-1">
              <div className="h-3 bg-[#E6EAF0] rounded w-2/3" />
              <div className="h-2.5 bg-[#F5F7FB] rounded w-1/2" />
            </div>
          </div>
          <div className="h-5 w-20 bg-[#E6EAF0] rounded-full" />
        </div>
      ))}
    </div>
  );
}
