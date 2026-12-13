import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Package, User } from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import { useCrm } from '../../context/CrmContext';
import { useToast } from '../../context/ToastContext';
import { PIPELINE_STAGES } from '../../data/seedData';

export default function DealDetailsPage() {
  const { id } = useParams();
  const { deals, employees, products, updateDeal } = useCrm();
  const { addToast } = useToast();

  const deal = deals.find((d) => d._id === id);

  if (!deal) {
    return (
      <PageTransition>
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-8 text-center">
          <h2 className="text-lg font-bold text-[#202B3C]">Deal not found</h2>
          <Link
            to="/deals"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5367E8]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Deals
          </Link>
        </div>
      </PageTransition>
    );
  }

  const owner = employees.find((e) => e._id === deal.assignedTo);
  const mappedProducts = products.filter((p) =>
    (deal.products || []).includes(p._id)
  );
  const expectedRevenue = Math.round(
    ((Number(deal.value) || 0) * (Number(deal.probability) || 0)) / 100
  );

  return (
    <PageTransition>
      <div className="mb-5 flex items-center justify-between">
        <Link
          to="/deals"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#778398] hover:text-[#202B3C]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to All Deals
        </Link>
        <Link
          to="/pipeline"
          className="text-xs font-semibold text-[#5367E8] hover:underline"
        >
          Open Pipeline Kanban
        </Link>
      </div>

      {/* Stage Stepper */}
      <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h1 className="text-xl font-bold text-[#202B3C]">{deal.title}</h1>
            <p className="text-xs text-[#778398] mt-0.5">{deal.company}</p>
          </div>
          <StatusBadge label={deal.stage} />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
          {PIPELINE_STAGES.map((s) => {
            const active = s.key === deal.stage;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => {
                  updateDeal(deal._id, { stage: s.key });
                  addToast({
                    title: 'Deal stage updated',
                    message: `Moved to ${s.label} (${s.probability}%).`,
                    type: 'success',
                  });
                }}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  active
                    ? 'bg-[#5367E8] text-white border-[#5367E8] shadow-sm'
                    : 'bg-[#F5F7FB] text-[#778398] border-[#E6EAF0] hover:text-[#202B3C]'
                }`}
              >
                {active && <CheckCircle2 className="w-3.5 h-3.5" />}
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6 space-y-3 text-xs">
          <h2 className="text-sm font-bold text-[#202B3C]">Deal Financials</h2>
          <div className="flex justify-between pt-2">
            <span className="text-[#778398]">Total Value</span>
            <span className="font-bold text-[#202B3C]">
              ${(Number(deal.value) || 0).toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#778398]">Win Probability</span>
            <span className="font-semibold text-[#5367E8]">
              {deal.probability}%
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#778398]">Weighted Expected Revenue</span>
            <span className="font-bold text-[#12A8A0]">
              ${expectedRevenue.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-[#E6EAF0]">
            <span className="inline-flex items-center gap-1 text-[#778398]">
              <Calendar className="w-3.5 h-3.5" />
              Close Date
            </span>
            <span className="font-medium text-[#202B3C]">
              {deal.expectedCloseDate}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="inline-flex items-center gap-1 text-[#778398]">
              <User className="w-3.5 h-3.5" />
              Sales Rep
            </span>
            <span className="font-medium text-[#202B3C]">
              {owner?.name || 'Unassigned'}
            </span>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white border border-[#E6EAF0] rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-sm font-bold text-[#202B3C] mb-2">
              Deal Notes & Win/Loss Context
            </h2>
            <p className="text-xs text-[#778398] leading-relaxed bg-[#F5F7FB] p-4 rounded-xl border border-[#E6EAF0]">
              {deal.notes || 'No deal notes recorded.'}
              {deal.wonLostReason && (
                <span className="block mt-2 font-semibold text-[#202B3C]">
                  Outcome Note: {deal.wonLostReason}
                </span>
              )}
            </p>
          </div>

          <div>
            <h2 className="text-sm font-bold text-[#202B3C] mb-3 flex items-center gap-2">
              <Package className="w-4 h-4 text-[#5367E8]" />
              Mapped Products & Services ({mappedProducts.length})
            </h2>
            {mappedProducts.length === 0 ? (
              <p className="text-xs text-[#778398]">
                No products linked to this deal yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {mappedProducts.map((p) => (
                  <div
                    key={p._id}
                    className="p-3.5 rounded-xl border border-[#E6EAF0] bg-[#F5F7FB]"
                  >
                    <p className="text-xs font-semibold text-[#202B3C]">
                      {p.name}
                    </p>
                    <p className="text-[11px] text-[#778398] mt-0.5">
                      {p.category} · ${p.price.toLocaleString()} ({p.billingCycle})
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
