import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Calendar, User } from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import customerApi from '../../services/customerApi';

const STAGES = ['New Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won'];

export default function CustomerDealsPage() {
  const navigate = useNavigate();
  const { syncTick } = useCustomerAuth();
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDeal, setSelectedDeal] = useState(null);

  useEffect(() => {
    setLoading(true);
    customerApi
      .get('/customer/deals')
      .then((res) => setDeals(res.data?.deals || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [syncTick]);

  return (
    <PageTransition>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
          My Deals & Proposals
        </h1>
        <p className="text-sm text-[#778398] mt-1">
          View authorized proposals, active contract stages, and closing
          timelines.
        </p>
      </div>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : deals.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No deals yet"
          description="Once your enquiry qualifies, proposals and deal updates will appear here."
        />
      ) : (
        <div className="space-y-4">
          {deals.map((deal) => {
            const idx = STAGES.indexOf(deal.stage);
            return (
              <div
                key={deal._id}
                onClick={() => setSelectedDeal(deal)}
                className="bg-white border border-[#E6EAF0] hover:border-[#5367E8] rounded-2xl p-6 space-y-4 cursor-pointer transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-base font-bold text-[#202B3C]">
                        {deal.title}
                      </h2>
                      <StatusBadge label={deal.stage} />
                    </div>
                    <p className="text-xs text-[#778398] mt-1 flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3.5 h-3.5" />
                        Rep: {deal.assignedTo?.name || 'Assigned Rep'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        Target Close: {deal.expectedCloseDate}
                      </span>
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-lg font-bold text-[#5367E8]">
                      ${(Number(deal.value) || 0).toLocaleString()}
                    </p>
                    <p className="text-[11px] text-[#778398]">
                      {deal.probability}% probability
                    </p>
                  </div>
                </div>

                {deal.proposalSummary && (
                  <p className="text-xs text-[#202B3C] bg-[#F5F7FB] p-3.5 rounded-xl border border-[#E6EAF0]">
                    {deal.proposalSummary}
                  </p>
                )}

                {deal.stage !== 'Lost' && (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {STAGES.map((st, sIdx) => {
                      const active = idx >= sIdx;
                      return (
                        <div key={st} className="text-center">
                          <div
                            className={`h-1.5 rounded-full mb-1.5 ${
                              active
                                ? 'bg-gradient-to-r from-[#5367E8] to-[#12A8A0]'
                                : 'bg-[#E6EAF0]'
                            }`}
                          />
                          <span
                            className={`text-[11px] font-medium ${
                              active ? 'text-[#5367E8]' : 'text-[#778398]'
                            }`}
                          >
                            {st}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selectedDeal)}
        onClose={() => setSelectedDeal(null)}
        title={selectedDeal?.title || 'Proposal & Deal Overview'}
        subtitle={
          selectedDeal
            ? `${selectedDeal.stage} · ${selectedDeal.probability || 0}% probability`
            : ''
        }
      >
        {selectedDeal && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0]">
              <div>
                <p className="text-[#778398]">Proposal Value</p>
                <p className="text-sm font-bold text-[#5367E8] mt-0.5">
                  ${(Number(selectedDeal.value) || 0).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[#778398]">Target Close Date</p>
                <p className="text-sm font-bold text-[#202B3C] mt-0.5">
                  {selectedDeal.expectedCloseDate}
                </p>
              </div>
              <div>
                <p className="text-[#778398]">Assigned Sales Rep</p>
                <p className="font-semibold text-[#202B3C] mt-0.5">
                  {selectedDeal.assignedTo?.name || 'NEXORA Sales Rep'}
                </p>
              </div>
              <div>
                <p className="text-[#778398]">Current Stage</p>
                <div className="mt-1">
                  <StatusBadge label={selectedDeal.stage} />
                </div>
              </div>
            </div>

            {selectedDeal.proposalSummary && (
              <div className="p-3.5 rounded-xl border border-[#E6EAF0] text-[#202B3C] leading-relaxed">
                {selectedDeal.proposalSummary}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedDeal(null);
                  navigate('/portal/tickets');
                }}
                className="px-4 py-2 rounded-xl border border-[#E6EAF0] font-semibold cursor-pointer"
              >
                Ask Support Question
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedDeal(null);
                  navigate('/portal/appointments');
                }}
                className="px-4 py-2 rounded-xl bg-[#5367E8] text-white font-semibold cursor-pointer"
              >
                Schedule Rep Meeting →
              </button>
            </div>
          </div>
        )}
      </Modal>
    </PageTransition>
  );
}
