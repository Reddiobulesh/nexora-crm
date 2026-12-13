import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import { useCrm } from '../../context/CrmContext';
import { ROLES, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PIPELINE_STAGES } from '../../data/seedData';
import { exportToCSV, exportToExcel } from '../../utils/exportUtils';

const EMPTY_DEAL = {
  title: '',
  customerId: '',
  company: '',
  assignedTo: '',
  value: '',
  stage: 'New Lead',
  probability: 15,
  expectedCloseDate: '2026-12-30',
  products: [],
  notes: '',
};

export default function DealsPage() {
  const { user } = useAuth();
  const { deals, customers, employees, products, addDeal, updateDeal, deleteDeal } =
    useCrm();
  const { addToast } = useToast();

  const salesReps = employees.filter((e) => e.role === ROLES.SALES);

  const baseDeals = useMemo(() => {
    if (user?.role === ROLES.SALES) {
      return deals.filter((d) => d.assignedTo === user._id);
    }
    return deals;
  }, [deals, user]);

  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('All');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_DEAL);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return baseDeals.filter((d) => {
      if (stageFilter !== 'All' && d.stage !== stageFilter) return false;
      if (q && !`${d.title} ${d.company}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [baseDeals, search, stageFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_DEAL,
      assignedTo: user?.role === ROLES.SALES ? user._id : salesReps[0]?._id || '',
    });
    setFormOpen(true);
  };

  const openEdit = (deal) => {
    setEditing(deal);
    setForm({
      title: deal.title,
      customerId: deal.customerId,
      company: deal.company,
      assignedTo: deal.assignedTo,
      value: deal.value,
      stage: deal.stage,
      probability: deal.probability,
      expectedCloseDate: deal.expectedCloseDate,
      products: deal.products || [],
      notes: deal.notes,
    });
    setFormOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const customer = customers.find((c) => c._id === form.customerId);
    const payload = {
      ...form,
      company: customer?.company || form.company || 'Enterprise Prospect',
      value: Number(form.value) || 0,
      probability: Number(form.probability) || 0,
    };
    if (editing) {
      updateDeal(editing._id, payload);
      addToast({ title: 'Deal updated', message: form.title, type: 'success' });
    } else {
      addDeal(payload);
      addToast({ title: 'Deal created', message: form.title, type: 'success' });
    }
    setFormOpen(false);
  };

  const toggleProduct = (prodId) => {
    setForm((prev) => {
      const exists = prev.products.includes(prodId);
      return {
        ...prev,
        products: exists
          ? prev.products.filter((id) => id !== prodId)
          : [...prev.products, prodId],
      };
    });
  };

  const handleExport = (fmt) => {
    const rows = filtered.map((d) => ({
      Title: d.title,
      Company: d.company,
      Stage: d.stage,
      Value: d.value,
      Probability: `${d.probability}%`,
      ExpectedRevenue: Math.round((d.value * d.probability) / 100),
      CloseDate: d.expectedCloseDate,
    }));
    if (fmt === 'csv') exportToCSV('nexora-deals', rows);
    else exportToExcel('nexora-deals', 'Deals', rows);
  };

  const repName = (id) =>
    employees.find((e) => e._id === id)?.name || 'Unassigned';

  return (
    <PageTransition>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            Deals & Opportunities
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            Track deal values, expected weighted revenue, mapped products, and
            win/loss outcomes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/pipeline"
            className="px-3.5 py-2 rounded-xl border border-[#E6EAF0] bg-white hover:bg-[#F5F7FB] text-xs font-semibold text-[#202B3C]"
          >
            Kanban View
          </Link>
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6EAF0] bg-white hover:bg-[#F5F7FB] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#12A8A0]" />
            Export Excel
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Deal
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E6EAF0] rounded-2xl p-4 mb-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#778398] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search deal title or customer..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
          />
        </div>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
        >
          <option value="All">All Pipeline Stages</option>
          {PIPELINE_STAGES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No deals found"
          description="Create a new deal opportunity or adjust your stage filter."
        />
      ) : (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[860px]">
              <thead className="bg-[#F5F7FB] border-b border-[#E6EAF0] text-[11px] uppercase tracking-wider text-[#778398]">
                <tr>
                  <th className="py-3 px-4">Deal & Customer</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Deal Value</th>
                  <th className="py-3 px-4">Expected Revenue</th>
                  <th className="py-3 px-4">Close Date</th>
                  <th className="py-3 px-4">Owner</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EAF0]">
                {filtered.map((deal) => {
                  const expected = Math.round(
                    ((Number(deal.value) || 0) * (Number(deal.probability) || 0)) /
                      100
                  );
                  return (
                    <tr key={deal._id} className="hover:bg-[#F5F7FB]/60">
                      <td className="py-3.5 px-4">
                        <Link
                          to={`/deals/${deal._id}`}
                          className="text-xs font-semibold text-[#202B3C] hover:text-[#5367E8]"
                        >
                          {deal.title}
                        </Link>
                        <p className="text-[11px] text-[#778398]">
                          {deal.company}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge label={deal.stage} />
                      </td>
                      <td className="py-3.5 px-4 text-xs font-bold text-[#202B3C]">
                        ${(Number(deal.value) || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#12A8A0] font-semibold">
                        ${expected.toLocaleString()} ({deal.probability}%)
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#778398]">
                        {deal.expectedCloseDate}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#778398]">
                        {repName(deal.assignedTo)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            to={`/deals/${deal._id}`}
                            className="p-1.5 rounded-lg text-[#778398] hover:text-[#5367E8] hover:bg-[#5367E8]/10"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEdit(deal)}
                            className="p-1.5 rounded-lg text-[#778398] hover:text-[#202B3C] hover:bg-[#F5F7FB] cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(deal)}
                            className="p-1.5 rounded-lg text-[#778398] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Deal Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Deal' : 'Create Deal'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">
                Deal Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Associated Customer
              </label>
              <select
                value={form.customerId}
                onChange={(e) =>
                  setForm({ ...form, customerId: e.target.value })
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
                Sales Executive
              </label>
              <select
                value={form.assignedTo}
                onChange={(e) =>
                  setForm({ ...form, assignedTo: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                {salesReps.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name}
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
                required
                min="0"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Probability (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={form.probability}
                onChange={(e) =>
                  setForm({ ...form, probability: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Stage</label>
              <select
                value={form.stage}
                onChange={(e) => {
                  const stageMeta = PIPELINE_STAGES.find(
                    (s) => s.key === e.target.value
                  );
                  setForm({
                    ...form,
                    stage: e.target.value,
                    probability: stageMeta?.probability ?? form.probability,
                  });
                }}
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
                Closing Date
              </label>
              <input
                type="date"
                value={form.expectedCloseDate}
                onChange={(e) =>
                  setForm({ ...form, expectedCloseDate: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Mapped Products & Services
            </label>
            <div className="flex flex-wrap gap-2">
              {products.map((p) => {
                const selected = form.products.includes(p._id);
                return (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => toggleProduct(p._id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer ${
                      selected
                        ? 'bg-[#5367E8] text-white border-[#5367E8]'
                        : 'bg-[#F5F7FB] text-[#202B3C] border-[#E6EAF0]'
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E6EAF0] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
            >
              {editing ? 'Update Deal' : 'Save Deal'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteDeal(deleteTarget._id);
            addToast({
              title: 'Deal deleted',
              message: `${deleteTarget.title} removed.`,
              type: 'info',
            });
          }
        }}
        title="Delete Deal"
        message={`Delete ${deleteTarget?.title}?`}
        confirmLabel="Delete"
      />
    </PageTransition>
  );
}
