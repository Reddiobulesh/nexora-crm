export default function EmptyState({
  icon: Icon,
  title = 'No records found',
  description = 'There are no items matching your current filters.',
  action,
}) {
  return (
    <div className="bg-white border border-dashed border-[#E6EAF0] rounded-2xl p-10 text-center flex flex-col items-center justify-center">
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-[#F5F7FB] text-[#5367E8] flex items-center justify-center mb-4">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-[#202B3C]">{title}</h3>
      <p className="text-sm text-[#778398] max-w-md mt-1">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
