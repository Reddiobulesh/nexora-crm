import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Calendar,
  DollarSign,
  Filter,
  GripVertical,
  Plus,
  TrendingUp,
  User,
} from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import Modal from '../../components/common/Modal';
import { useCrm } from '../../context/CrmContext';
import { ROLES, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PIPELINE_STAGES } from '../../data/seedData';

export default function PipelinePage() {
  const { user } = useAuth();
  const { deals, employees, customers, addDeal, updateDeal } = useCrm();
  const { addToast } = useToast();

  const salesReps = employees.filter((e) => e.role === ROLES.SALES);

  const [repFilter, setRepFilter] = useState('All');
  const [draggedDealId, setDraggedDealId] = useState(null);
  const [dragOverStage, setDragOverStage] = useState(null);

  // Won/Lost reason prompt
  const [reasonModal, setReasonModal] = useState(null);
  const [reasonText, setReasonText] = useState('');

  // Quick Add Deal modal
  const [addOpen, setAddOpen] = useState(false);
  const [dealForm, setDealForm] = useState({
    title: '',
    company: '',
    customerId: '',
    value: '',
    stage: 'New Lead',
    expectedCloseDate: '2026-12-30',
    assignedTo: user?.role === ROLES.SALES ? user._id : 'demo-sales-01',
    notes: '',
  });

  const visibleDeals = useMemo(() => {
    if (repFilter === 'All') return deals;
    return deals.filter((d) => d.assignedTo === repFilter);
  }, [deals, repFilter]);

  const totalPipeline = visibleDeals
    .filter((d) => d.stage !== 'Lost')
    .reduce((sum, d) => sum + (Number(d.value) || 0), 0);

  const weightedForecast = visibleDeals
    .filter((d) => d.stage !== 'Lost')
    .reduce(
      (sum, d) =>
        sum + ((Number(d.value) || 0) * (Number(d.probability) || 0)) / 100,
      0
    );

  const wonDeals = visibleDeals.filter((d) => d.stage === 'Won');
  const winRate = visibleDeals.length
    ? Math.round((wonDeals.length / visibleDeals.length) * 100)
    : 0;

  const moveDealToStage = (dealId, targetStage) => {
    const deal = deals.find((d) => d._id === dealId);
    if (!deal || deal.stage === targetStage) return;

    if (targetStage === 'Won' || targetStage === 'Lost') {
      setReasonText(deal.wonLostReason || '');
      setReasonModal({ deal, targetStage });
      return;
    }

    updateDeal(dealId, { stage: targetStage });
    addToast({
      title: 'Pipeline updated',
      message: `${deal.title} moved to ${targetStage}.`,
      type: 'success',
    });
  };

  const confirmReasonMove = (e) => {
    e.preventDefault();
    if (!reasonModal) return;
    updateDeal(reasonModal.deal._id, {
      stage: reasonModal.targetStage,
      wonLostReason: reasonText.trim(),
    });
    addToast({
      title:
        reasonModal.targetStage === 'Won'
          ? 'Deal Closed Won!'
          : 'Deal Marked Lost',
      message: `${reasonModal.deal.title} updated to ${reasonModal.targetStage}.`,
      type: reasonModal.targetStage === 'Won' ? 'success' : 'info',
    });
    setReasonModal(null);
    setReasonText('');
  };

  const handleCreateDeal = (e) => {
    e.preventDefault();
    if (!dealForm.title.trim()) return;
    const customer = customers.find((c) => c._id === dealForm.customerId);
    addDeal({
      ...dealForm,
      company: customer?.company || dealForm.company || 'Enterprise Prospect',
    });
    addToast({
      title: 'Deal added to pipeline',
      message: `${dealForm.title} created in ${dealForm.stage}.`,
      type: 'success',
    });
    setAddOpen(false);
    setDealForm({
      title: '',
      company: '',
      customerId: '',
      value: '',
      stage: 'New Lead',
      expectedCloseDate: '2026-12-30',
      assignedTo: user?.role === ROLES.SALES ? user._id : 'demo-sales-01',
      notes: '',
    });
  };

  const getRepName = (id) =>
    employees.find((e) => e._id === id)?.name || 'Unassigned';

  return (
    <PageTransition>
      {/* Top Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            Sales Pipeline Kanban
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            Drag and drop deal cards across stages to update closing probability
            and live revenue forecasts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 bg-white border border-[#E6EAF0] rounded-xl px-3 py-1.5">
            <Filter className="w-3.5 h-3.5 text-[#778398]" />
            <select
              value={repFilter}
              onChange={(e) => setRepFilter(e.target.value)}
              className="text-xs font-medium text-[#202B3C] bg-transparent focus:outline-none"
            >
              <option value="All">All Pipeline Deals</option>
              {user?.role === ROLES.SALES && (
                <option value={user._id}>My Assigned Deals</option>
              )}
              {salesReps.map((rep) => (
                <option key={rep._id} value={rep._id}>
                  {rep.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Deal
          </button>
        </div>
      </div>

      {/* Pipeline Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#778398] font-medium">
              Active Pipeline Revenue
            </p>
            <p className="text-xl font-bold text-[#202B3C] mt-1">
              ${totalPipeline.toLocaleString()}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#5367E8]/10 text-[#5367E8]">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#778398] font-medium">
              Weighted Sales Forecast
            </p>
            <p className="text-xl font-bold text-[#12A8A0] mt-1">
              ${Math.round(weightedForecast).toLocaleString()}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#12A8A0]/10 text-[#12A8A0]">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#778398] font-medium">
              Stage Win Conversion
            </p>
            <p className="text-xl font-bold text-[#202B3C] mt-1">
              {winRate}% ({wonDeals.length} won)
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#12A8A0]/10 text-[#12A8A0]">
            Live Sync
          </span>
        </div>
      </div>

      {/* Responsive Kanban Board (No Horizontal Clipping) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-4 items-start">
        {PIPELINE_STAGES.map((stage) => {
          const stageDeals = visibleDeals.filter((d) => d.stage === stage.key);
          const stageTotal = stageDeals.reduce(
            (sum, d) => sum + (Number(d.value) || 0),
            0
          );
          const isDropTarget = dragOverStage === stage.key;

          return (
            <div
              key={stage.key}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverStage(stage.key);
              }}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData('text/plain') || draggedDealId;
                setDragOverStage(null);
                setDraggedDealId(null);
                if (id) moveDealToStage(id, stage.key);
              }}
              className={`w-full rounded-2xl border transition-colors flex flex-col max-h-[70vh] ${
                isDropTarget
                  ? 'bg-[#5367E8]/5 border-[#5367E8]'
                  : 'bg-[#EEF2F7]/70 border-[#E6EAF0]'
              }`}
            >
              {/* Column Header */}
              <div className="p-3.5 border-b border-[#E6EAF0] bg-white rounded-t-2xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: stage.color }}
                    />
                    <h2 className="text-xs font-bold text-[#202B3C] uppercase tracking-wider">
                      {stage.label}
                    </h2>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#F5F7FB] text-[#202B3C]">
                    {stageDeals.length}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1.5 text-[11px] text-[#778398]">
                  <span>${stageTotal.toLocaleString()}</span>
                  <span>{stage.probability}% prob.</span>
                </div>
              </div>

              {/* Deal Cards */}
              <div className="p-3 space-y-2.5 overflow-y-auto flex-1">
                {stageDeals.length === 0 ? (
                  <div className="p-4 text-center text-[11px] text-[#778398] border border-dashed border-[#CBD5E1] rounded-xl">
                    Drop deal card here
                  </div>
                ) : (
                  stageDeals.map((deal) => (
                    <motion.div
                      key={deal._id}
                      layout
                      draggable
                      onDragStart={(e) => {
                        setDraggedDealId(deal._id);
                        e.dataTransfer.setData('text/plain', deal._id);
                      }}
                      onDragEnd={() => {
                        setDraggedDealId(null);
                        setDragOverStage(null);
                      }}
                      whileHover={{ y: -2 }}
                      className="bg-white border border-[#E6EAF0] rounded-xl p-3.5 shadow-xs cursor-grab active:cursor-grabbing hover:border-[#5367E8]/50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/deals/${deal._id}`}
                          className="text-xs font-bold text-[#202B3C] hover:text-[#5367E8] leading-snug"
                        >
                          {deal.title}
                        </Link>
                        <GripVertical className="w-3.5 h-3.5 text-[#778398] shrink-0" />
                      </div>
                      <p className="text-[11px] text-[#778398] mt-0.5">
                        {deal.company}
                      </p>

                      <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[#E6EAF0] text-[11px]">
                        <span className="font-bold text-[#202B3C]">
                          ${(Number(deal.value) || 0).toLocaleString()}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#778398]">
                          <Calendar className="w-3 h-3" />
                          {deal.expectedCloseDate}
                        </span>
                      </div>

                      <div className="flex items-center justify-between mt-2 text-[11px] text-[#778398]">
                        <span className="inline-flex items-center gap-1 truncate">
                          <User className="w-3 h-3" />
                          {getRepName(deal.assignedTo)}
                        </span>
                        <select
                          value={deal.stage}
                          onChange={(e) =>
                            moveDealToStage(deal._id, e.target.value)
                          }
                          aria-label={`Change stage for ${deal.title}`}
                          className="text-[10px] font-semibold bg-[#F5F7FB] border border-[#E6EAF0] rounded-lg px-1.5 py-0.5 text-[#202B3C]"
                        >
                          {PIPELINE_STAGES.map((s) => (
                            <option key={s.key} value={s.key}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Won / Lost Reason Modal */}
      <Modal
        open={Boolean(reasonModal)}
        onClose={() => setReasonModal(null)}
        title={`Mark Deal as ${reasonModal?.targetStage}`}
        subtitle={reasonModal?.deal?.title}
        maxWidth="max-w-md"
      >
        <form onSubmit={confirmReasonMove} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#202B3C] mb-1.5">
              {reasonModal?.targetStage === 'Won'
                ? 'Key Win Reason / Success Driver'
                : 'Loss Reason (Competitor, Budget, Timing)'}
            </label>
            <textarea
              rows={3}
              required
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder="Record reason for sales analytics..."
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReasonModal(null)}
              className="px-4 py-2 rounded-xl border border-[#E6EAF0] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
            >
              Confirm Stage Update
            </button>
          </div>
        </form>
      </Modal>

      {/* New Deal Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Create Pipeline Deal"
      >
        <form onSubmit={handleCreateDeal} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">
                Deal Title *
              </label>
              <input
                type="text"
                required
                value={dealForm.title}
                onChange={(e) =>
                  setDealForm({ ...dealForm, title: e.target.value })
                }
                placeholder="e.g., Enterprise Annual CRM Rollout"
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Associated Customer
              </label>
              <select
                value={dealForm.customerId}
                onChange={(e) =>
                  setDealForm({ ...dealForm, customerId: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="">Select Customer...</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.company}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Deal Value ($) *
              </label>
              <input
                type="number"
                min="0"
                required
                value={dealForm.value}
                onChange={(e) =>
                  setDealForm({ ...dealForm, value: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Stage</label>
              <select
                value={dealForm.stage}
                onChange={(e) =>
                  setDealForm({ ...dealForm, stage: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                {PIPELINE_STAGES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Expected Close Date
              </label>
              <input
                type="date"
                value={dealForm.expectedCloseDate}
                onChange={(e) =>
                  setDealForm({
                    ...dealForm,
                    expectedCloseDate: e.target.value,
                  })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E6EAF0] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
            >
              Create Deal
            </button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
}
