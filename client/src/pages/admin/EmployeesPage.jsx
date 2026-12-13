import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  Shield,
  Trash2,
  UserCheck,
  UserX,
  XCircle,
} from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useCrm } from '../../context/CrmContext';
import { ROLES, formatRoleLabel, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

const EMPTY_USER = {
  name: '',
  email: '',
  role: ROLES.SALES,
  jobTitle: '',
  department: 'Enterprise Sales',
  phone: '',
  salesTarget: 120000,
  status: 'Active',
};

export default function EmployeesPage() {
  const { user: currentUser } = useAuth();
  const { employees, addEmployee, updateEmployee, deleteEmployee } = useCrm();
  const { addToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(EMPTY_USER);
  const [approvals, setApprovals] = useState({
    staffRequests: [],
    customerRequests: [],
  });
  const [decidingId, setDecidingId] = useState('');

  const loadApprovals = async () => {
    try {
      const res = await api.get('/admin/approvals');
      setApprovals({
        staffRequests: res.data?.staffRequests || [],
        customerRequests: res.data?.customerRequests || [],
      });
    } catch {
      // Ignore if offline or non-admin
    }
  };

  useEffect(() => {
    loadApprovals();
  }, [employees.length]);

  const handleDecision = async (type, id, status, name) => {
    setDecidingId(id);
    try {
      await api.put(`/admin/approvals/${type}/${id}`, { status });
      addToast({
        title: `Access ${status === 'approved' ? 'Approved' : 'Rejected'}`,
        message: `Email notification sent to ${name}.`,
        type: status === 'approved' ? 'success' : 'info',
      });
      await loadApprovals();
    } catch (err) {
      addToast({
        title: 'Action Failed',
        message: err.response?.data?.message || 'Unable to update approval.',
        type: 'error',
      });
    } finally {
      setDecidingId('');
    }
  };

  const pendingApprovals = [
    ...approvals.staffRequests.map((item) => ({ ...item, accountType: 'staff' })),
    ...approvals.customerRequests.map((item) => ({
      ...item,
      accountType: 'customer',
    })),
  ];

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_USER);
    setModalOpen(true);
  };

  const openEdit = (emp) => {
    setEditing(emp);
    setForm({
      name: emp.name,
      email: emp.email,
      role: emp.role,
      jobTitle: emp.jobTitle,
      department: emp.department,
      phone: emp.phone,
      salesTarget: emp.salesTarget,
      status: emp.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    if (editing) {
      updateEmployee(editing._id, {
        ...form,
        salesTarget: Number(form.salesTarget) || 0,
      });
      addToast({ title: 'Employee updated', message: form.name, type: 'success' });
    } else {
      addEmployee(form);
      addToast({ title: 'Employee added', message: form.name, type: 'success' });
    }
    setModalOpen(false);
  };

  return (
    <PageTransition>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            Employee & User Management
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            Manage team members, role-based access permissions, login approvals,
            and account status.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-xs font-semibold cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          Add Employee
        </button>
      </div>

      {/* Pending Admin Login Approvals */}
      <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5 mb-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-bold text-[#202B3C] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#5367E8]" />
              Login Access Approvals ({pendingApprovals.filter((a) => a.approvalStatus === 'pending').length} pending)
            </h2>
            <p className="text-xs text-[#778398] mt-0.5">
              Approve or decline registered Staff and Customer accounts. Decisions notify users by email immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={loadApprovals}
            className="px-3 py-1.5 rounded-xl border border-[#E6EAF0] text-xs font-semibold text-[#202B3C] hover:border-[#5367E8] cursor-pointer"
          >
            Refresh Requests
          </button>
        </div>

        {pendingApprovals.length === 0 ? (
          <p className="text-xs text-[#778398] py-3">
            No pending or declined login requests right now.
          </p>
        ) : (
          <div className="space-y-2.5">
            {pendingApprovals.map((reqItem) => (
              <div
                key={`${reqItem.accountType}-${reqItem._id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0]"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#202B3C]">
                      {reqItem.name}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {reqItem.accountType === 'customer'
                        ? 'Customer Portal'
                        : formatRoleLabel(reqItem.role)}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        reqItem.emailVerified
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {reqItem.emailVerified ? 'Email Verified' : 'Email Unverified'}
                    </span>
                    <StatusBadge
                      label={reqItem.approvalStatus}
                      tone={reqItem.approvalStatus === 'pending' ? 'pending' : 'closed'}
                    />
                  </div>
                  <p className="text-[11px] text-[#778398] mt-1">
                    {reqItem.email}
                    {reqItem.company ? ` · ${reqItem.company}` : ''}
                    {reqItem.department ? ` · ${reqItem.department}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={decidingId === reqItem._id}
                    onClick={() =>
                      handleDecision(
                        reqItem.accountType,
                        reqItem._id,
                        'approved',
                        reqItem.name
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  {reqItem.approvalStatus !== 'rejected' && (
                    <button
                      type="button"
                      disabled={decidingId === reqItem._id}
                      onClick={() =>
                        handleDecision(
                          reqItem.accountType,
                          reqItem._id,
                          'rejected',
                          reqItem.name
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-[#E6EAF0] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[820px]">
            <thead className="bg-[#F5F7FB] border-b border-[#E6EAF0] text-[11px] uppercase tracking-wider text-[#778398]">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Sales Target</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EAF0]">
              {employees.map((emp) => (
                <tr key={emp._id} className="hover:bg-[#F5F7FB]/60">
                  <td className="py-3.5 px-4">
                    <p className="text-xs font-semibold text-[#202B3C]">
                      {emp.name}
                    </p>
                    <p className="text-[11px] text-[#778398]">
                      {emp.email} · {emp.jobTitle}
                    </p>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#5367E8]">
                      <Shield className="w-3.5 h-3.5" />
                      {formatRoleLabel(emp.role)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#778398]">
                    {emp.department}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-[#202B3C]">
                    {emp.salesTarget
                      ? `$${Number(emp.salesTarget).toLocaleString()}`
                      : '—'}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge
                      label={emp.status}
                      tone={emp.status === 'Active' ? 'active' : 'closed'}
                    />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(emp)}
                        className="p-1.5 rounded-lg text-[#778398] hover:text-[#202B3C] hover:bg-[#F5F7FB] cursor-pointer"
                        title="Edit Employee"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next =
                            emp.status === 'Active' ? 'Inactive' : 'Active';
                          updateEmployee(emp._id, { status: next });
                          addToast({
                            title: `User ${next}`,
                            message: emp.name,
                            type: 'info',
                          });
                        }}
                        className="p-1.5 rounded-lg text-[#778398] hover:text-[#5367E8] hover:bg-[#5367E8]/10 cursor-pointer"
                        title="Toggle Active Status"
                      >
                        {emp.status === 'Active' ? (
                          <UserX className="w-4 h-4" />
                        ) : (
                          <UserCheck className="w-4 h-4" />
                        )}
                      </button>
                      {emp._id !== currentUser?._id && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(emp)}
                          className="p-1.5 rounded-lg text-[#778398] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete Employee"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Employee' : 'Add New Employee'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Full Name *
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
              <label className="block text-xs font-semibold mb-1">
                Work Email *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              >
                <option value={ROLES.ADMIN}>Administrator</option>
                <option value={ROLES.SALES}>Sales Executive</option>
                <option value={ROLES.MARKETING}>Marketing Manager</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Job Title
              </label>
              <input
                type="text"
                value={form.jobTitle}
                onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Department
              </label>
              <input
                type="text"
                value={form.department}
                onChange={(e) =>
                  setForm({ ...form, department: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Quarterly Sales Target ($)
              </label>
              <input
                type="number"
                min="0"
                value={form.salesTarget}
                onChange={(e) =>
                  setForm({ ...form, salesTarget: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E6EAF0] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
            >
              {editing ? 'Save Changes' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteEmployee(deleteTarget._id);
            addToast({
              title: 'Employee Removed',
              message: `${deleteTarget.name} has been deleted.`,
              type: 'info',
            });
            setDeleteTarget(null);
          }
        }}
        title="Delete Employee Account"
        message={`Remove ${deleteTarget?.name || 'this user'} (${deleteTarget?.email || ''}) permanently from NEXORA CRM?`}
        confirmLabel="Delete Employee"
      />
    </PageTransition>
  );
}
