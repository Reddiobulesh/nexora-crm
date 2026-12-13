import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import { useCrm } from '../../context/CrmContext';
import { ROLES, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { exportToCSV, exportToExcel } from '../../utils/exportUtils';

const EMPTY_CUSTOMER = {
  name: '',
  email: '',
  phone: '',
  company: '',
  industry: 'Technology',
  category: 'Mid-Market',
  segment: 'Mid-Market',
  lifetimeValue: '',
  satisfactionScore: '4.7',
  address: '',
  notes: '',
};

export default function CustomersPage() {
  const { user } = useAuth();
  const { customers, employees, addCustomer, updateCustomer, deleteCustomer } =
    useCrm();
  const { addToast } = useToast();

  const baseCustomers = useMemo(() => {
    if (user?.role === ROLES.SALES) {
      return customers.filter((c) => c.assignedTo === user._id);
    }
    return customers;
  }, [customers, user]);

  const [search, setSearch] = useState('');
  const [segmentFilter, setSegmentFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_CUSTOMER);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return baseCustomers.filter((c) => {
      if (segmentFilter !== 'All' && c.segment !== segmentFilter) return false;
      if (categoryFilter !== 'All' && c.category !== categoryFilter)
        return false;
      if (
        q &&
        !`${c.name} ${c.company} ${c.email} ${c.industry}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [baseCustomers, search, segmentFilter, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_CUSTOMER,
      assignedTo: user?._id || 'demo-sales-01',
    });
    setFormOpen(true);
  };

  const openEdit = (customer) => {
    setEditing(customer);
    setForm({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      company: customer.company,
      industry: customer.industry,
      category: customer.category,
      segment: customer.segment,
      lifetimeValue: customer.lifetimeValue,
      satisfactionScore: customer.satisfactionScore,
      assignedTo: customer.assignedTo,
      address: customer.address,
      notes: customer.notes,
    });
    setFormOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.company.trim()) return;
    if (editing) {
      updateCustomer(editing._id, {
        ...form,
        lifetimeValue: Number(form.lifetimeValue) || 0,
        satisfactionScore: Number(form.satisfactionScore) || 4.5,
      });
      addToast({
        title: 'Customer updated',
        message: `${form.company} profile updated.`,
        type: 'success',
      });
    } else {
      addCustomer(form);
      addToast({
        title: 'Customer added',
        message: `${form.company} added to directory.`,
        type: 'success',
      });
    }
    setFormOpen(false);
  };

  const handleExport = (type) => {
    const rows = filtered.map((c) => ({
      Company: c.company,
      Contact: c.name,
      Email: c.email,
      Phone: c.phone,
      Category: c.category,
      Segment: c.segment,
      LTV: c.lifetimeValue,
      CSAT: c.satisfactionScore,
    }));
    if (type === 'csv') exportToCSV('nexora-customers', rows);
    else exportToExcel('nexora-customers', 'Customers', rows);
    addToast({
      title: 'Export ready',
      message: `Exported ${rows.length} customer records.`,
      type: 'success',
    });
  };

  const salesReps = employees.filter((e) => e.role === ROLES.SALES);

  return (
    <PageTransition>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            Customer Management
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            Manage customer accounts, lifetime value, segmentation, and 360°
            profiles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6EAF0] bg-white hover:bg-[#F5F7FB] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#12A8A0]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6EAF0] bg-white hover:bg-[#F5F7FB] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#5367E8]" />
            Excel
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Customer
          </button>
        </div>
      </div>

      {/* Segment Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-4">
          <p className="text-xs text-[#778398] font-medium">Total Customers</p>
          <p className="text-xl font-bold text-[#202B3C] mt-1">
            {baseCustomers.length}
          </p>
        </div>
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-4">
          <p className="text-xs text-[#778398] font-medium">
            Combined Lifetime Value
          </p>
          <p className="text-xl font-bold text-[#12A8A0] mt-1">
            $
            {baseCustomers
              .reduce((sum, c) => sum + (Number(c.lifetimeValue) || 0), 0)
              .toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-4">
          <p className="text-xs text-[#778398] font-medium">
            Enterprise Accounts
          </p>
          <p className="text-xl font-bold text-[#5367E8] mt-1">
            {baseCustomers.filter((c) => c.category === 'Enterprise').length}
          </p>
        </div>
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-4">
          <p className="text-xs text-[#778398] font-medium">Avg. CSAT Score</p>
          <p className="text-xl font-bold text-[#202B3C] mt-1">
            {baseCustomers.length
              ? (
                  baseCustomers.reduce(
                    (s, c) => s + (Number(c.satisfactionScore) || 0),
                    0
                  ) / baseCustomers.length
                ).toFixed(1)
              : '0.0'}{' '}
            / 5.0
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E6EAF0] rounded-2xl p-4 mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#778398] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search company, contact, industry..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
        >
          <option value="All">All Categories</option>
          <option value="Enterprise">Enterprise</option>
          <option value="Mid-Market">Mid-Market</option>
          <option value="SMB">SMB</option>
        </select>
        <select
          value={segmentFilter}
          onChange={(e) => {
            setSegmentFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
        >
          <option value="All">All Segments</option>
          <option value="Enterprise SaaS">Enterprise SaaS</option>
          <option value="Mid-Market">Mid-Market</option>
          <option value="SMB Growth">SMB Growth</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No customers found"
          description="Convert qualified leads or add a new customer account directly."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
            >
              Add Customer
            </button>
          }
        />
      ) : (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[840px]">
              <thead className="bg-[#F5F7FB] border-b border-[#E6EAF0] text-[11px] uppercase tracking-wider text-[#778398]">
                <tr>
                  <th className="py-3 px-4">Company & Contact</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Segment</th>
                  <th className="py-3 px-4">Lifetime Value</th>
                  <th className="py-3 px-4">Satisfaction</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EAF0]">
                {paged.map((cust) => (
                  <tr key={cust._id} className="hover:bg-[#F5F7FB]/60">
                    <td className="py-3.5 px-4">
                      <Link
                        to={`/customers/${cust._id}`}
                        className="text-xs font-semibold text-[#202B3C] hover:text-[#5367E8]"
                      >
                        {cust.company}
                      </Link>
                      <p className="text-[11px] text-[#778398]">
                        {cust.name} · {cust.email}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge label={cust.category} tone="active" />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#778398]">
                      {cust.segment}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-bold text-[#202B3C]">
                      ${(Number(cust.lifetimeValue) || 0).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {cust.satisfactionScore}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/customers/${cust._id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5367E8]/10 text-[#5367E8] text-xs font-semibold hover:bg-[#5367E8]/20"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          360°
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEdit(cust)}
                          className="p-1.5 rounded-lg text-[#778398] hover:text-[#202B3C] hover:bg-[#F5F7FB] cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cust)}
                          className="p-1.5 rounded-lg text-[#778398] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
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
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Add/Edit Customer Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Customer' : 'Register New Customer'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Company Name *
              </label>
              <input
                type="text"
                required
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Primary Contact *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="Enterprise">Enterprise</option>
                <option value="Mid-Market">Mid-Market</option>
                <option value="SMB">SMB</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Segment
              </label>
              <select
                value={form.segment}
                onChange={(e) => setForm({ ...form, segment: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value="Enterprise SaaS">Enterprise SaaS</option>
                <option value="Mid-Market">Mid-Market</option>
                <option value="SMB Growth">SMB Growth</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Lifetime Value ($)
              </label>
              <input
                type="number"
                min="0"
                value={form.lifetimeValue}
                onChange={(e) =>
                  setForm({ ...form, lifetimeValue: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Account Owner
              </label>
              <select
                value={form.assignedTo || ''}
                onChange={(e) =>
                  setForm({ ...form, assignedTo: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                {salesReps.map((rep) => (
                  <option key={rep._id} value={rep._id}>
                    {rep.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
            />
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
              {editing ? 'Update Customer' : 'Save Customer'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteCustomer(deleteTarget._id);
            addToast({
              title: 'Customer deleted',
              message: `${deleteTarget.company} removed.`,
              type: 'info',
            });
          }
        }}
        title="Delete Customer"
        message={`Delete ${deleteTarget?.company}? Associated historical logs will remain in Audit Logs.`}
        confirmLabel="Delete"
      />
    </PageTransition>
  );
}
