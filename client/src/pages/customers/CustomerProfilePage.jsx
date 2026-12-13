import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  CalendarClock,
  FileText,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  ShoppingBag,
  Star,
} from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import { useCrm } from '../../context/CrmContext';
import { useToast } from '../../context/ToastContext';

const TABS = [
  'Overview',
  'Deals History',
  'Purchases',
  'Interactions',
  'Tasks & Follow-ups',
  'Documents & Notes',
];

export default function CustomerProfilePage() {
  const { id } = useParams();
  const {
    customers,
    deals,
    activities,
    tasks,
    employees,
    updateCustomer,
    addActivity,
  } = useCrm();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('Overview');
  const [newNote, setNewNote] = useState('');
  const [newDocName, setNewDocName] = useState('');

  const customer = customers.find((c) => c._id === id);

  if (!customer) {
    return (
      <PageTransition>
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-8 text-center">
          <h2 className="text-lg font-bold text-[#202B3C]">
            Customer not found
          </h2>
          <Link
            to="/customers"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5367E8]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Customers
          </Link>
        </div>
      </PageTransition>
    );
  }

  const owner = employees.find((e) => e._id === customer.assignedTo);
  const customerDeals = deals.filter(
    (d) => d.customerId === customer._id || d.company === customer.company
  );
  const customerActivities = activities.filter(
    (a) =>
      a.relatedId === customer._id ||
      a.relatedName.toLowerCase().includes(customer.company.toLowerCase())
  );
  const customerTasks = tasks.filter((t) =>
    t.relatedName.toLowerCase().includes(customer.company.toLowerCase())
  );

  const handleSaveNote = (e) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    addActivity({
      type: 'Note',
      subject: 'Customer Account Note',
      description: newNote.trim(),
      relatedType: 'Customer',
      relatedId: customer._id,
      relatedName: customer.company,
    });
    updateCustomer(customer._id, { notes: newNote.trim() });
    setNewNote('');
    addToast({
      title: 'Note added',
      message: 'Saved to 360° timeline.',
      type: 'success',
    });
  };

  const handleAddDocument = (e) => {
    e.preventDefault();
    if (!newDocName.trim()) return;
    const docs = [
      ...(customer.documents || []),
      {
        id: `doc-${Date.now()}`,
        name: newDocName.trim(),
        size: '480 KB',
        uploadedAt: new Date().toISOString().slice(0, 10),
      },
    ];
    updateCustomer(customer._id, { documents: docs });
    setNewDocName('');
    addToast({
      title: 'Document attached',
      message: `${newDocName} added to customer record.`,
      type: 'success',
    });
  };

  return (
    <PageTransition>
      <div className="mb-5 flex items-center justify-between">
        <Link
          to="/customers"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#778398] hover:text-[#202B3C]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Customer Directory
        </Link>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#12A8A0]/10 text-[#12A8A0]">
          Customer 360° Profile
        </span>
      </div>

      {/* Top Hero Summary Card */}
      <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#5367E8] text-white font-bold text-xl flex items-center justify-center shrink-0">
              {customer.company.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-[#202B3C]">
                  {customer.company}
                </h1>
                <StatusBadge label={customer.category} tone="active" />
                <StatusBadge label={customer.segment} tone="in_progress" />
              </div>
              <p className="text-xs text-[#778398] mt-1">
                Primary Contact:{' '}
                <strong className="text-[#202B3C]">{customer.name}</strong> ·{' '}
                {customer.industry} · Owner: {owner?.name || 'Assigned Rep'}
              </p>
              <div className="flex flex-wrap gap-4 mt-2.5 text-xs text-[#778398]">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" />
                  {customer.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  {customer.phone}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  {customer.address || 'Remote'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="p-3 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] text-center">
              <p className="text-[11px] text-[#778398]">Lifetime Value</p>
              <p className="text-base font-bold text-[#12A8A0] mt-0.5">
                ${(Number(customer.lifetimeValue) || 0).toLocaleString()}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] text-center">
              <p className="text-[11px] text-[#778398]">Active Deals</p>
              <p className="text-base font-bold text-[#202B3C] mt-0.5">
                {customerDeals.length}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] text-center">
              <p className="text-[11px] text-[#778398]">CSAT</p>
              <p className="text-base font-bold text-amber-600 mt-0.5 inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {customer.satisfactionScore}
              </p>
            </div>
          </div>
        </div>

        {/* 360 Navigation Tabs */}
        <div className="mt-6 pt-4 border-t border-[#E6EAF0] flex flex-wrap gap-2">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === tab
                  ? 'bg-[#5367E8] text-white'
                  : 'bg-[#F5F7FB] text-[#778398] hover:text-[#202B3C]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'Overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#202B3C] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#5367E8]" />
              Account Summary
            </h2>
            <p className="text-xs text-[#778398] leading-relaxed">
              {customer.notes || 'No executive notes recorded yet.'}
            </p>
            <div className="pt-3 border-t border-[#E6EAF0] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#778398]">Customer Since</span>
                <span className="font-medium text-[#202B3C]">
                  {new Date(customer.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#778398]">Purchases Recorded</span>
                <span className="font-medium text-[#202B3C]">
                  {customer.purchases?.length || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#778398]">Interactions</span>
                <span className="font-medium text-[#202B3C]">
                  {customerActivities.length}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white border border-[#E6EAF0] rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-[#202B3C] flex items-center gap-2 mb-4">
              <MessageSquare className="w-4 h-4 text-[#12A8A0]" />
              Latest Chronological Activity
            </h2>
            {customerActivities.length === 0 ? (
              <p className="text-xs text-[#778398]">No logged activities yet.</p>
            ) : (
              <div className="space-y-3">
                {customerActivities.slice(0, 4).map((act) => (
                  <div
                    key={act._id}
                    className="p-3.5 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0]"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#5367E8]">
                        {act.type} · {act.subject}
                      </span>
                      <span className="text-[11px] text-[#778398]">
                        {new Date(act.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-[#202B3C] mt-1">
                      {act.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'Deals History' && (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6">
          <h2 className="text-base font-semibold text-[#202B3C] flex items-center gap-2 mb-4">
            <Briefcase className="w-4 h-4 text-[#5367E8]" />
            Associated Deals ({customerDeals.length})
          </h2>
          {customerDeals.length === 0 ? (
            <p className="text-xs text-[#778398]">No deals linked yet.</p>
          ) : (
            <div className="space-y-3">
              {customerDeals.map((d) => (
                <Link
                  key={d._id}
                  to={`/deals/${d._id}`}
                  className="block p-4 rounded-xl border border-[#E6EAF0] hover:bg-[#F5F7FB] transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-[#202B3C]">
                      {d.title}
                    </p>
                    <StatusBadge label={d.stage} />
                  </div>
                  <div className="flex items-center justify-between mt-2 text-xs text-[#778398]">
                    <span>
                      Value:{' '}
                      <strong className="text-[#202B3C]">
                        ${d.value.toLocaleString()}
                      </strong>{' '}
                      · Probability: {d.probability}%
                    </span>
                    <span>Close: {d.expectedCloseDate}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'Purchases' && (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6">
          <h2 className="text-base font-semibold text-[#202B3C] flex items-center gap-2 mb-4">
            <ShoppingBag className="w-4 h-4 text-[#12A8A0]" />
            Purchase History
          </h2>
          {(customer.purchases || []).length === 0 ? (
            <p className="text-xs text-[#778398]">No purchases recorded.</p>
          ) : (
            <div className="divide-y divide-[#E6EAF0]">
              {customer.purchases.map((p) => (
                <div
                  key={p.id}
                  className="py-3 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#202B3C]">
                      {p.productName}
                    </p>
                    <p className="text-[#778398]">Purchased {p.date}</p>
                  </div>
                  <span className="font-bold text-[#12A8A0]">
                    ${p.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'Interactions' && (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-semibold text-[#202B3C]">
            Full Interaction History
          </h2>
          {customerActivities.length === 0 ? (
            <p className="text-xs text-[#778398]">No interactions logged.</p>
          ) : (
            customerActivities.map((act) => (
              <div
                key={act._id}
                className="p-3.5 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0]"
              >
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[#5367E8]">
                    {act.type} · {act.subject}
                  </span>
                  <span className="text-[#778398]">
                    {new Date(act.timestamp).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-[#202B3C] mt-1">{act.description}</p>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'Tasks & Follow-ups' && (
        <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-semibold text-[#202B3C] flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#5367E8]" />
            Scheduled Follow-ups
          </h2>
          {customerTasks.length === 0 ? (
            <p className="text-xs text-[#778398]">
              No pending follow-ups for this customer.
            </p>
          ) : (
            customerTasks.map((t) => (
              <div
                key={t._id}
                className="p-3.5 rounded-xl border border-[#E6EAF0] flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-semibold text-[#202B3C]">{t.title}</p>
                  <p className="text-[#778398]">
                    {t.type} · Due {t.dueDate} {t.dueTime}
                  </p>
                </div>
                <StatusBadge label={t.status} />
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'Documents & Notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6">
            <h2 className="text-base font-semibold text-[#202B3C] mb-3">
              Update Account Notes
            </h2>
            <form onSubmit={handleSaveNote} className="space-y-3">
              <textarea
                rows={4}
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Write customer remarks, renewal goals, or risks..."
                className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#5367E8] text-white text-xs font-semibold cursor-pointer"
              >
                Save Note & Log Timeline
              </button>
            </form>
          </div>

          <div className="bg-white border border-[#E6EAF0] rounded-2xl p-6">
            <h2 className="text-base font-semibold text-[#202B3C] mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#12A8A0]" />
              Customer Documents
            </h2>
            <form onSubmit={handleAddDocument} className="flex gap-2 mb-4">
              <input
                type="text"
                value={newDocName}
                onChange={(e) => setNewDocName(e.target.value)}
                placeholder="e.g., Renewal_Order_2027.pdf"
                className="flex-1 px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#12A8A0] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Attach
              </button>
            </form>
            <div className="space-y-2">
              {(customer.documents || []).map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() =>
                    addToast({
                      title: doc.name,
                      message: `Opened ${doc.name} (${doc.size}, uploaded ${doc.uploadedAt}).`,
                      type: 'info',
                    })
                  }
                  className="w-full p-3 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] flex items-center justify-between text-xs hover:border-[#5367E8] cursor-pointer text-left"
                >
                  <span className="font-medium text-[#202B3C]">{doc.name}</span>
                  <span className="text-[#5367E8] font-semibold">
                    {doc.size} · {doc.uploadedAt}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </PageTransition>
  );
}
