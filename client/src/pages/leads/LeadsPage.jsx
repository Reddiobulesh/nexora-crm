import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Papa from 'papaparse';
import {
  AlertTriangle,
  ArrowUpDown,
  CheckSquare,
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import { useCrm } from '../../context/CrmContext';
import { ROLES, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { LEAD_SOURCES, LEAD_STATUSES } from '../../data/seedData';
import { exportToCSV, exportToExcel } from '../../utils/exportUtils';

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  company: '',
  jobTitle: '',
  source: 'Website',
  status: 'New',
  priority: 'Medium',
  assignedTo: '',
  expectedValue: '',
  notes: '',
};

export default function LeadsPage() {
  const { user } = useAuth();
  const {
    leads,
    employees,
    findDuplicateLead,
    addLead,
    updateLead,
    deleteLead,
    bulkAssignLeads,
    convertLeadToCustomer,
  } = useCrm();
  const { addToast } = useToast();

  const salesReps = employees.filter((e) => e.role === ROLES.SALES);

  // Scoped leads for Sales Executive vs Admin/Marketing
  const baseLeads = useMemo(() => {
    if (user?.role === ROLES.SALES) {
      return leads.filter((l) => l.assignedTo === user._id);
    }
    return leads;
  }, [leads, user]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkRepId, setBulkRepId] = useState('');

  // Modal states
  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [duplicateMatch, setDuplicateMatch] = useState(null);

  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return baseLeads
      .filter((lead) => {
        if (statusFilter !== 'All' && lead.status !== statusFilter) return false;
        if (sourceFilter !== 'All' && lead.source !== sourceFilter) return false;
        if (priorityFilter !== 'All' && lead.priority !== priorityFilter)
          return false;
        if (
          q &&
          !`${lead.name} ${lead.email} ${lead.company} ${lead.phone}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dir = sortDir === 'asc' ? 1 : -1;
        if (sortBy === 'score' || sortBy === 'expectedValue') {
          return ((a[sortBy] || 0) - (b[sortBy] || 0)) * dir;
        }
        if (sortBy === 'name') {
          return a.name.localeCompare(b.name) * dir;
        }
        return (
          (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) *
          dir
        );
      });
  }, [
    baseLeads,
    search,
    statusFilter,
    sourceFilter,
    priorityFilter,
    sortBy,
    sortDir,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / pageSize));
  const pagedLeads = filteredLeads.slice((page - 1) * pageSize, page * pageSize);

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  const openCreateModal = () => {
    setEditingLead(null);
    setForm({
      ...EMPTY_FORM,
      assignedTo: user?.role === ROLES.SALES ? user._id : '',
    });
    setDuplicateMatch(null);
    setFormOpen(true);
  };

  const openEditModal = (lead) => {
    setEditingLead(lead);
    setForm({
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      company: lead.company,
      jobTitle: lead.jobTitle,
      source: lead.source,
      status: lead.status,
      priority: lead.priority,
      assignedTo: lead.assignedTo,
      expectedValue: lead.expectedValue,
      notes: lead.notes,
    });
    setDuplicateMatch(null);
    setFormOpen(true);
  };

  const handleFieldChange = (field, value) => {
    const next = { ...form, [field]: value };
    setForm(next);
    if (field === 'email' || field === 'phone') {
      const dup = findDuplicateLead({
        email: next.email,
        phone: next.phone,
        excludeId: editingLead?._id,
      });
      setDuplicateMatch(dup || null);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;

    if (editingLead) {
      updateLead(editingLead._id, {
        ...form,
        expectedValue: Number(form.expectedValue) || 0,
      });
      addToast({
        title: 'Lead updated',
        message: `${form.name} has been updated.`,
        type: 'success',
      });
    } else {
      addLead(form);
      addToast({
        title: 'Lead created & automation triggered',
        message: `${form.name} was added, scored, and routed.`,
        type: 'success',
      });
    }
    setFormOpen(false);
  };

  const handleConvert = (lead) => {
    const res = convertLeadToCustomer(lead._id, { createDeal: true });
    if (res.ok) {
      addToast({
        title: 'Lead converted to Customer',
        message: `${lead.name} is now an active customer with a Qualified deal.`,
        type: 'success',
      });
    } else {
      addToast({
        title: 'Conversion blocked',
        message: res.message,
        type: 'error',
      });
    }
  };

  const handleBulkAssign = () => {
    if (!bulkRepId || selectedIds.length === 0) return;
    bulkAssignLeads(selectedIds, bulkRepId);
    addToast({
      title: 'Bulk assignment complete',
      message: `${selectedIds.length} leads assigned successfully.`,
      type: 'success',
    });
    setSelectedIds([]);
    setBulkRepId('');
  };

  const handleCsvUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsed = results.data.map((row) => ({
          name: row.name || row.Name || '',
          email: row.email || row.Email || '',
          phone: row.phone || row.Phone || '',
          company: row.company || row.Company || '',
          jobTitle: row.jobTitle || row['Job Title'] || '',
          source: LEAD_SOURCES.includes(row.source) ? row.source : 'Website',
          priority: row.priority || 'Medium',
          expectedValue: Number(row.expectedValue || row.Value || 12000),
          isDuplicate: Boolean(
            findDuplicateLead({
              email: row.email || row.Email,
              phone: row.phone || row.Phone,
            })
          ),
        }));
        setImportRows(parsed.filter((r) => r.name && r.email));
      },
    });
  };

  const confirmCsvImport = () => {
    const cleanRows = importRows.filter((r) => !r.isDuplicate);
    cleanRows.forEach((row, idx) => {
      addLead(row, { eventKey: `csv-${Date.now()}-${idx}-${row.email}` });
    });
    addToast({
      title: 'CSV Import Complete',
      message: `Imported ${cleanRows.length} unique leads (${importRows.length - cleanRows.length} duplicates skipped).`,
      type: 'success',
    });
    setImportRows([]);
    setImportOpen(false);
  };

  const handleExport = (format) => {
    const exportRows = filteredLeads.map((l) => ({
      Name: l.name,
      Email: l.email,
      Phone: l.phone,
      Company: l.company,
      Source: l.source,
      Status: l.status,
      Priority: l.priority,
      Score: l.score,
      ExpectedValue: l.expectedValue,
      Owner:
        employees.find((e) => e._id === l.assignedTo)?.name || 'Unassigned',
    }));
    if (format === 'csv') exportToCSV('nexora-leads', exportRows);
    else exportToExcel('nexora-leads', 'Leads', exportRows);
    addToast({
      title: 'Export started',
      message: `Downloaded ${exportRows.length} leads as ${format.toUpperCase()}.`,
      type: 'success',
    });
  };

  const repName = (id) =>
    employees.find((e) => e._id === id)?.name || 'Unassigned';

  return (
    <PageTransition>
      {/* Top Action Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            Lead Management
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            Capture, score, deduplicate, route, and convert inbound leads into
            customers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6EAF0] bg-white hover:bg-[#F5F7FB] text-xs font-semibold text-[#202B3C] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#5367E8]" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6EAF0] bg-white hover:bg-[#F5F7FB] text-xs font-semibold text-[#202B3C] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#12A8A0]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6EAF0] bg-white hover:bg-[#F5F7FB] text-xs font-semibold text-[#202B3C] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#5367E8]" />
            Excel
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add New Lead
          </button>
        </div>
      </div>

      {/* Quick Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-4">
          <p className="text-xs text-[#778398] font-medium">Total Leads</p>
          <p className="text-xl font-bold text-[#202B3C] mt-1">
            {baseLeads.length}
          </p>
        </div>
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-4">
          <p className="text-xs text-[#778398] font-medium">Qualified</p>
          <p className="text-xl font-bold text-[#5367E8] mt-1">
            {baseLeads.filter((l) => l.status === 'Qualified').length}
          </p>
        </div>
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-4">
          <p className="text-xs text-[#778398] font-medium">Converted</p>
          <p className="text-xl font-bold text-[#12A8A0] mt-1">
            {baseLeads.filter((l) => l.status === 'Converted').length}
          </p>
        </div>
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-4">
          <p className="text-xs text-[#778398] font-medium">
            Expected Pipeline Value
          </p>
          <p className="text-xl font-bold text-[#202B3C] mt-1">
            $
            {baseLeads
              .reduce((acc, l) => acc + (Number(l.expectedValue) || 0), 0)
              .toLocaleString()}
          </p>
        </div>
      </div>

      {/* Filters & Bulk Actions */}
      <div className="bg-white border border-[#E6EAF0] rounded-2xl p-4 mb-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#778398] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, company..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl text-[#202B3C]"
          >
            <option value="All">All Statuses</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl text-[#202B3C]"
          >
            <option value="All">All Sources</option>
            {LEAD_SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl text-[#202B3C]"
          >
            <option value="All">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        {selectedIds.length > 0 && user?.role !== ROLES.SALES && (
          <div className="pt-3 border-t border-[#E6EAF0] flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5367E8]">
              <CheckSquare className="w-4 h-4" />
              {selectedIds.length} selected
            </span>
            <select
              value={bulkRepId}
              onChange={(e) => setBulkRepId(e.target.value)}
              className="px-3 py-1.5 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            >
              <option value="">Assign to Sales Rep...</option>
              {salesReps.map((rep) => (
                <option key={rep._id} value={rep._id}>
                  {rep.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleBulkAssign}
              disabled={!bulkRepId}
              className="px-3.5 py-1.5 rounded-xl bg-[#5367E8] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              Apply Bulk Assign
            </button>
          </div>
        )}
      </div>

      {/* Leads Table */}
      {filteredLeads.length === 0 ? (
        <EmptyState
          icon={UserPlus}
          title="No matching leads"
          description="Try clearing your filters or add a new lead to trigger automated routing."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
            >
              Add New Lead
            </button>
          }
        />
      ) : (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[920px]">
              <thead className="bg-[#F5F7FB] border-b border-[#E6EAF0] text-[11px] uppercase tracking-wider text-[#778398]">
                <tr>
                  <th className="py-3 px-4 w-10">
                    <input
                      type="checkbox"
                      checked={
                        pagedLeads.length > 0 &&
                        pagedLeads.every((l) => selectedIds.includes(l._id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedIds(pagedLeads.map((l) => l._id));
                        } else {
                          setSelectedIds([]);
                        }
                      }}
                    />
                  </th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('name')}
                      className="inline-flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      Lead / Company
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('score')}
                      className="inline-flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      Score
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('expectedValue')}
                      className="inline-flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      Est. Value
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Owner</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EAF0]">
                {pagedLeads.map((lead) => (
                  <tr
                    key={lead._id}
                    className="hover:bg-[#F5F7FB]/60 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(lead._id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedIds((prev) => [...prev, lead._id]);
                          } else {
                            setSelectedIds((prev) =>
                              prev.filter((id) => id !== lead._id)
                            );
                          }
                        }}
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <Link
                        to={`/leads/${lead._id}`}
                        className="font-semibold text-xs text-[#202B3C] hover:text-[#5367E8]"
                      >
                        {lead.name}
                      </Link>
                      <p className="text-[11px] text-[#778398]">
                        {lead.company} · {lead.email}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#778398]">
                      {lead.source}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge label={lead.status} />
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge label={lead.priority} />
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                          lead.score >= 80
                            ? 'bg-[#12A8A0]/10 text-[#12A8A0]'
                            : lead.score >= 60
                              ? 'bg-[#5367E8]/10 text-[#5367E8]'
                              : 'bg-slate-100 text-[#778398]'
                        }`}
                      >
                        <Sparkles className="w-3 h-3" />
                        {lead.score}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-[#202B3C]">
                      ${(Number(lead.expectedValue) || 0).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#778398]">
                      {repName(lead.assignedTo)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/leads/${lead._id}`}
                          className="p-1.5 rounded-lg text-[#778398] hover:text-[#5367E8] hover:bg-[#5367E8]/10"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        {lead.status !== 'Converted' && (
                          <button
                            type="button"
                            onClick={() => handleConvert(lead)}
                            className="p-1.5 rounded-lg text-[#12A8A0] hover:bg-[#12A8A0]/10 cursor-pointer"
                            title="Convert to Customer"
                          >
                            <UserCheck className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(lead)}
                          className="p-1.5 rounded-lg text-[#778398] hover:text-[#202B3C] hover:bg-[#F5F7FB] cursor-pointer"
                          title="Edit Lead"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(lead)}
                          className="p-1.5 rounded-lg text-[#778398] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete Lead"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={filteredLeads.length}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Add / Edit Lead Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingLead ? 'Edit Lead' : 'Add New Lead'}
        subtitle={
          editingLead
            ? 'Update lead qualification and score.'
            : 'Automatically runs Smart Lead Assignment, Welcome Email, and Follow-up Automation.'
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {duplicateMatch && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-800">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-semibold">Potential Duplicate Detected</p>
                <p className="mt-0.5">
                  Matches existing lead <strong>{duplicateMatch.name}</strong> (
                  {duplicateMatch.email}).
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                Lead Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => handleFieldChange('name', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                Email *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                Phone
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => handleFieldChange('phone', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                Company
              </label>
              <input
                type="text"
                value={form.company}
                onChange={(e) => handleFieldChange('company', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                Job Title
              </label>
              <input
                type="text"
                value={form.jobTitle}
                onChange={(e) => handleFieldChange('jobTitle', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                Expected Deal Value ($)
              </label>
              <input
                type="number"
                min="0"
                value={form.expectedValue}
                onChange={(e) =>
                  handleFieldChange('expectedValue', e.target.value)
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                Lead Source
              </label>
              <select
                value={form.source}
                onChange={(e) => handleFieldChange('source', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                {LEAD_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => handleFieldChange('status', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                {LEAD_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => handleFieldChange('priority', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                Assigned Sales Rep
              </label>
              <select
                value={form.assignedTo}
                onChange={(e) =>
                  handleFieldChange('assignedTo', e.target.value)
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="">Auto-Assign (Smart Routing)</option>
                {salesReps.map((rep) => (
                  <option key={rep._id} value={rep._id}>
                    {rep.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202B3C] mb-1">
              Notes
            </label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => handleFieldChange('notes', e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E6EAF0] text-xs font-semibold text-[#202B3C] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold cursor-pointer"
            >
              {editingLead ? 'Save Changes' : 'Create Lead'}
            </button>
          </div>
        </form>
      </Modal>

      {/* CSV Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import Leads from CSV"
        subtitle="Upload a CSV with columns: name, email, phone, company, source, expectedValue."
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#778398]">
              Need a sample CSV template?
            </span>
            <button
              type="button"
              onClick={() =>
                exportToCSV('nexora-sample-leads-template', [
                  {
                    name: 'Jordan Lee',
                    email: 'jordan.lee@example.com',
                    phone: '+1 555 210 8890',
                    company: 'Vertex Cloud',
                    source: 'Website',
                    expectedValue: 25000,
                  },
                ])
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5367E8] hover:underline cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download Sample CSV
            </button>
          </div>
          <input
            type="file"
            accept=".csv"
            onChange={handleCsvUpload}
            className="block w-full text-xs text-[#778398] file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#5367E8]/10 file:text-[#5367E8] hover:file:bg-[#5367E8]/20 cursor-pointer"
          />
          {importRows.length > 0 && (
            <div className="border border-[#E6EAF0] rounded-xl overflow-hidden">
              <div className="px-3 py-2 bg-[#F5F7FB] text-xs font-semibold text-[#202B3C]">
                Preview ({importRows.length} rows parsed)
              </div>
              <div className="max-h-48 overflow-y-auto divide-y divide-[#E6EAF0]">
                {importRows.map((row, i) => (
                  <div
                    key={i}
                    className="px-3 py-2 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold text-[#202B3C]">
                        {row.name}
                      </span>{' '}
                      <span className="text-[#778398]">({row.email})</span>
                    </div>
                    {row.isDuplicate ? (
                      <StatusBadge label="Duplicate Skipped" tone="overdue" />
                    ) : (
                      <StatusBadge label="Ready" tone="active" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E6EAF0] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={importRows.filter((r) => !r.isDuplicate).length === 0}
              onClick={confirmCsvImport}
              className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              Import Valid Leads
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteLead(deleteTarget._id);
            addToast({
              title: 'Lead deleted',
              message: `${deleteTarget.name} removed.`,
              type: 'info',
            });
          }
        }}
        title="Delete Lead"
        message={`Are you sure you want to remove ${deleteTarget?.name}? This action is logged in the audit trail.`}
        confirmLabel="Delete Lead"
      />
    </PageTransition>
  );
}
