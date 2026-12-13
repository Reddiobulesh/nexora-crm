import { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  INITIAL_ACTIVITIES,
  INITIAL_AUDIT_LOGS,
  INITIAL_AUTOMATIONS,
  INITIAL_CAMPAIGNS,
  INITIAL_CUSTOMERS,
  INITIAL_DEALS,
  INITIAL_EMAIL_TEMPLATES,
  INITIAL_EMPLOYEES,
  INITIAL_LEADS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  INITIAL_TASKS,
  INITIAL_TICKETS,
  PIPELINE_STAGES,
} from '../data/seedData';
import { calculateLeadScore } from '../utils/exportUtils';
import { ROLES, useAuth } from './AuthContext';
import api from '../services/api';
import { getStoredItem } from '../utils/authStorage';
import { io } from 'socket.io-client';

const isBackendSession = () => {
  const token = getStoredItem('nexora_token');
  return Boolean(token && token !== 'phase1-demo-token');
};

const isMongoId = (id) => /^[a-f\d]{24}$/i.test(String(id || ''));

const STORAGE_KEY = 'nexora_crm_state_v1';

const CrmContext = createContext(null);

function createInitialState() {
  return {
    employees: INITIAL_EMPLOYEES,
    leads: INITIAL_LEADS,
    customers: INITIAL_CUSTOMERS,
    deals: INITIAL_DEALS,
    products: INITIAL_PRODUCTS,
    tasks: INITIAL_TASKS,
    campaigns: INITIAL_CAMPAIGNS,
    emailTemplates: INITIAL_EMAIL_TEMPLATES,
    activities: INITIAL_ACTIVITIES,
    tickets: INITIAL_TICKETS,
    automations: INITIAL_AUTOMATIONS,
    notifications: INITIAL_NOTIFICATIONS,
    auditLogs: INITIAL_AUDIT_LOGS,
    settings: INITIAL_SETTINGS,
    roundRobinIndex: 0,
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    return { ...createInitialState(), ...parsed };
  } catch {
    return createInitialState();
  }
}

export function CrmProvider({ children }) {
  const { user } = useAuth();
  const [state, setState] = useState(loadState);
  const processedEventsRef = useRef(new Set());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in constrained browsers
    }
  }, [state]);

  // Synchronize internal CRM with MongoDB backend & Socket.IO when staff is authenticated
  useEffect(() => {
    if (!user?._id || !isBackendSession()) return undefined;

    const syncFromBackend = () => {
      api
        .get('/crm/sync')
        .then((res) => {
          const d = res.data || {};
          setState((prev) => ({
            ...prev,
            employees: d.users?.length ? d.users : prev.employees,
            leads: d.leads || prev.leads,
            customers: d.customers || prev.customers,
            deals: d.deals || prev.deals,
            tasks: d.tasks || prev.tasks,
            tickets: d.tickets || prev.tickets,
            activities: (d.activities || prev.activities).map((a) => ({
              ...a,
              timestamp: a.timestamp || a.createdAt,
            })),
            notifications: d.notifications || prev.notifications,
          }));
        })
        .catch(() => {});
    };

    syncFromBackend();

    const socketUrl =
      import.meta.env.VITE_SOCKET_URL || 'http://127.0.0.1:5001';
    const socket = io(socketUrl, { transports: ['websocket', 'polling'] });
    socket.on('crm:sync', (payload) => {
      syncFromBackend();
      window.dispatchEvent(
        new CustomEvent('nexora:toast', {
          detail: {
            title: 'Real-Time CRM Sync',
            message: `New live update received (${payload?.type || 'sync'}).`,
            type: 'info',
          },
        })
      );
    });

    return () => {
      socket.disconnect();
    };
  }, [user?._id]);

  const actorLabel = user
    ? `${user.name} (${user.role?.replace('_', ' ')})`
    : 'System';

  const makeId = (prefix) =>
    `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const pushAuditAndNotif = (draft, { action, entity, details, notif }) => {
    const now = new Date().toISOString();
    const nextAudit = [
      {
        _id: makeId('aud'),
        actor: actorLabel,
        action,
        entity,
        details,
        timestamp: now,
      },
      ...draft.auditLogs,
    ].slice(0, 100);

    const nextNotifications = notif
      ? [
          {
            _id: makeId('notif'),
            category: notif.category || 'System',
            title: notif.title,
            message: notif.message,
            read: false,
            createdAt: now,
            isSample: false,
          },
          ...draft.notifications,
        ].slice(0, 50)
      : draft.notifications;

    return {
      ...draft,
      auditLogs: nextAudit,
      notifications: nextNotifications,
    };
  };

  // --- LEADS CRUD + SMART ASSIGNMENT + AUTOMATION + CONVERSION ---
  const findDuplicateLead = ({ email, phone, excludeId }) => {
    const normEmail = email?.trim().toLowerCase();
    const normPhone = phone?.replace(/\D/g, '');
    return state.leads.find((lead) => {
      if (excludeId && lead._id === excludeId) return false;
      const emailMatch =
        normEmail && lead.email?.trim().toLowerCase() === normEmail;
      const phoneMatch =
        normPhone &&
        normPhone.length >= 7 &&
        lead.phone?.replace(/\D/g, '') === normPhone;
      return emailMatch || phoneMatch;
    });
  };

  const addLead = (payload, options = {}) => {
    const eventKey = options.eventKey || `lead-create-${Date.now()}-${payload.email}`;
    if (processedEventsRef.current.has(eventKey)) return null;
    processedEventsRef.current.add(eventKey);

    let createdLead = null;
    setState((prev) => {
      const salesReps = prev.employees.filter(
        (e) => e.role === ROLES.SALES && e.status === 'Active'
      );

      const smartAssignEnabled = prev.automations.find(
        (a) => a._id === 'auto-01'
      )?.enabled;
      const welcomeEmailEnabled = prev.automations.find(
        (a) => a._id === 'auto-02'
      )?.enabled;
      const autoTaskEnabled = prev.automations.find(
        (a) => a._id === 'auto-03'
      )?.enabled;

      let assignedTo = payload.assignedTo;
      let nextRR = prev.roundRobinIndex;

      if (!assignedTo && smartAssignEnabled && salesReps.length > 0) {
        if (prev.settings.leadAssignmentStrategy === 'balanced_load') {
          const sorted = [...salesReps].sort((a, b) => {
            const countA = prev.leads.filter((l) => l.assignedTo === a._id).length;
            const countB = prev.leads.filter((l) => l.assignedTo === b._id).length;
            return countA - countB;
          });
          assignedTo = sorted[0]._id;
        } else {
          assignedTo = salesReps[nextRR % salesReps.length]._id;
          nextRR += 1;
        }
      }

      const now = new Date().toISOString();
      createdLead = {
        _id: makeId('lead'),
        name: payload.name.trim(),
        email: payload.email.trim(),
        phone: payload.phone?.trim() || '',
        company: payload.company?.trim() || '',
        jobTitle: payload.jobTitle?.trim() || '',
        source: payload.source || 'Website',
        status: payload.status || 'New',
        priority: payload.priority || 'Medium',
        assignedTo: assignedTo || salesReps[0]?._id || '',
        expectedValue: Number(payload.expectedValue) || 0,
        score: calculateLeadScore(payload),
        notes: payload.notes || '',
        createdAt: now,
        isSample: Boolean(options.isSample),
      };

      let nextTasks = prev.tasks;
      let nextActivities = prev.activities;
      let nextAutomations = prev.automations;

      if (autoTaskEnabled) {
        const tomorrow = new Date(Date.now() + 86400000)
          .toISOString()
          .slice(0, 10);
        nextTasks = [
          {
            _id: makeId('task'),
            title: `Initial discovery follow-up: ${createdLead.name}`,
            type: 'Follow-up',
            dueDate: tomorrow,
            dueTime: '10:00',
            priority: createdLead.priority,
            status: 'Pending',
            assignedTo: createdLead.assignedTo,
            relatedType: 'Lead',
            relatedName: `${createdLead.name} · ${createdLead.company || 'Direct'}`,
            notes: 'Auto-created by New Lead Workflow Automation.',
            isSample: false,
          },
          ...nextTasks,
        ];
      }

      if (welcomeEmailEnabled) {
        nextActivities = [
          {
            _id: makeId('act'),
            type: 'Email',
            subject: `Automated Welcome Email (${prev.settings.emailConfig.testMode ? 'Test Mode' : 'Sent'})`,
            description: `Welcome sequence triggered for ${createdLead.email}.`,
            relatedType: 'Lead',
            relatedId: createdLead._id,
            relatedName: `${createdLead.name} · ${createdLead.company || 'Direct'}`,
            performedBy: 'NEXORA Automation',
            timestamp: now,
            isSample: false,
          },
          ...nextActivities,
        ];
      }

      nextAutomations = nextAutomations.map((auto) => {
        if (auto.trigger === 'lead.created' && auto.enabled) {
          return { ...auto, runsCount: auto.runsCount + 1, lastRunAt: now };
        }
        return auto;
      });

      const repName =
        prev.employees.find((e) => e._id === createdLead.assignedTo)?.name ||
        'Unassigned';

      const draft = {
        ...prev,
        leads: [createdLead, ...prev.leads],
        tasks: nextTasks,
        activities: nextActivities,
        automations: nextAutomations,
        roundRobinIndex: nextRR,
      };

      return pushAuditAndNotif(draft, {
        action: 'LEAD_CREATED',
        entity: `Lead · ${createdLead.name}`,
        details: `Created lead (${createdLead.source}, $${createdLead.expectedValue.toLocaleString()}) assigned to ${repName}`,
        notif: {
          category: 'Leads',
          title: 'New Lead Assigned',
          message: `${createdLead.name} (${createdLead.company || 'Direct'}) assigned to ${repName}.`,
        },
      });
    });

    if (isBackendSession() && createdLead) {
      api
        .post('/leads', {
          ...createdLead,
          _id: undefined,
          assignedTo: isMongoId(createdLead.assignedTo)
            ? createdLead.assignedTo
            : undefined,
        })
        .then((res) => {
          if (res.data?.lead) {
            setState((prev) => ({
              ...prev,
              leads: prev.leads.map((l) =>
                l._id === createdLead._id ? res.data.lead : l
              ),
            }));
          }
        })
        .catch(() => {});
    }

    return createdLead;
  };

  const updateLead = (id, updates) => {
    setState((prev) => {
      const nextLeads = prev.leads.map((lead) => {
        if (lead._id !== id) return lead;
        const merged = { ...lead, ...updates };
        return { ...merged, score: calculateLeadScore(merged) };
      });
      const updated = nextLeads.find((l) => l._id === id);
      return pushAuditAndNotif(
        { ...prev, leads: nextLeads },
        {
          action: 'LEAD_UPDATED',
          entity: `Lead · ${updated?.name || id}`,
          details: `Updated status: ${updated?.status}, priority: ${updated?.priority}`,
        }
      );
    });
    if (isBackendSession() && isMongoId(id)) {
      api.put(`/leads/${id}`, updates).catch(() => {});
    }
  };

  const deleteLead = (id) => {
    setState((prev) => {
      const target = prev.leads.find((l) => l._id === id);
      return pushAuditAndNotif(
        { ...prev, leads: prev.leads.filter((l) => l._id !== id) },
        {
          action: 'LEAD_DELETED',
          entity: `Lead · ${target?.name || id}`,
          details: 'Removed lead record from CRM',
        }
      );
    });
    if (isBackendSession() && isMongoId(id)) {
      api.delete(`/leads/${id}`).catch(() => {});
    }
  };

  const bulkAssignLeads = (leadIds, employeeId) => {
    setState((prev) => {
      const repName =
        prev.employees.find((e) => e._id === employeeId)?.name || 'Representative';
      const nextLeads = prev.leads.map((lead) =>
        leadIds.includes(lead._id) ? { ...lead, assignedTo: employeeId } : lead
      );
      return pushAuditAndNotif(
        { ...prev, leads: nextLeads },
        {
          action: 'LEADS_BULK_ASSIGNED',
          entity: `${leadIds.length} Leads`,
          details: `Bulk assigned ${leadIds.length} leads to ${repName}`,
          notif: {
            category: 'Leads',
            title: 'Bulk Lead Assignment',
            message: `${leadIds.length} leads assigned to ${repName}.`,
          },
        }
      );
    });
    const mongoIds = leadIds.filter(isMongoId);
    if (isBackendSession() && mongoIds.length > 0 && isMongoId(employeeId)) {
      api
        .post('/leads/bulk-assign', {
          leadIds: mongoIds,
          assignedTo: employeeId,
        })
        .catch(() => {});
    }
  };

  const convertLeadToCustomer = (leadId, { createDeal = true } = {}) => {
    let result = { ok: false, message: '' };
    setState((prev) => {
      const lead = prev.leads.find((l) => l._id === leadId);
      if (!lead) {
        result = { ok: false, message: 'Lead not found.' };
        return prev;
      }
      if (lead.status === 'Converted') {
        result = { ok: false, message: 'Lead has already been converted.' };
        return prev;
      }

      const existingCustomer = prev.customers.find(
        (c) => c.email.toLowerCase() === lead.email.toLowerCase()
      );
      if (existingCustomer) {
        result = {
          ok: false,
          message: `A customer with email ${lead.email} already exists.`,
        };
        return prev;
      }

      const now = new Date().toISOString();
      const newCustomer = {
        _id: makeId('cust'),
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        company: lead.company || `${lead.name} Co.`,
        industry: 'Technology',
        category: lead.expectedValue >= 35000 ? 'Enterprise' : 'Mid-Market',
        segment: lead.expectedValue >= 35000 ? 'Enterprise SaaS' : 'Mid-Market',
        lifetimeValue: Number(lead.expectedValue) || 0,
        satisfactionScore: 4.8,
        assignedTo: lead.assignedTo,
        address: 'Pending onboarding address',
        notes: lead.notes || 'Converted from qualified lead.',
        documents: [],
        purchases: [],
        createdAt: now,
        isSample: false,
      };

      let nextDeals = prev.deals;
      if (createDeal) {
        const expectedClose = new Date(Date.now() + 21 * 86400000)
          .toISOString()
          .slice(0, 10);
        nextDeals = [
          {
            _id: makeId('deal'),
            title: `${newCustomer.company} — Core CRM Deal`,
            customerId: newCustomer._id,
            company: newCustomer.company,
            assignedTo: lead.assignedTo,
            value: Number(lead.expectedValue) || 15000,
            stage: 'Qualified',
            probability: 35,
            expectedCloseDate: expectedClose,
            products: [],
            notes: `Auto-created during lead conversion from ${lead.name}.`,
            wonLostReason: '',
            createdAt: now,
            isSample: false,
          },
          ...nextDeals,
        ];
      }

      const nextLeads = prev.leads.map((l) =>
        l._id === leadId ? { ...l, status: 'Converted', score: 96 } : l
      );

      const nextAutomations = prev.automations.map((auto) =>
        auto.trigger === 'lead.converted' && auto.enabled
          ? { ...auto, runsCount: auto.runsCount + 1, lastRunAt: now }
          : auto
      );

      const nextActivities = [
        {
          _id: makeId('act'),
          type: 'Note',
          subject: 'Lead Converted to Customer',
          description: `${lead.name} converted to active customer${createDeal ? ' with new Qualified deal' : ''}.`,
          relatedType: 'Customer',
          relatedId: newCustomer._id,
          relatedName: newCustomer.company,
          performedBy: user?.name || 'NEXORA System',
          timestamp: now,
          isSample: false,
        },
        ...prev.activities,
      ];

      result = { ok: true, customer: newCustomer };

      return pushAuditAndNotif(
        {
          ...prev,
          leads: nextLeads,
          customers: [newCustomer, ...prev.customers],
          deals: nextDeals,
          automations: nextAutomations,
          activities: nextActivities,
        },
        {
          action: 'LEAD_CONVERTED',
          entity: `Customer · ${newCustomer.company}`,
          details: `Converted lead ${lead.name} into customer record`,
          notif: {
            category: 'Customers',
            title: 'Lead Converted to Customer',
            message: `${lead.name} (${newCustomer.company}) is now an active customer!`,
          },
        }
      );
    });
    if (result.ok && isBackendSession() && isMongoId(leadId)) {
      api
        .post(`/leads/${leadId}/convert`, { createDeal })
        .catch(() => {});
    }
    return result;
  };

  // --- CUSTOMERS CRUD ---
  const addCustomer = (payload) => {
    const newCustomer = {
      _id: makeId('cust'),
      ...payload,
      lifetimeValue: Number(payload.lifetimeValue) || 0,
      satisfactionScore: Number(payload.satisfactionScore) || 4.5,
      documents: payload.documents || [],
      purchases: payload.purchases || [],
      createdAt: new Date().toISOString(),
      isSample: false,
    };
    setState((prev) =>
      pushAuditAndNotif(
        { ...prev, customers: [newCustomer, ...prev.customers] },
        {
          action: 'CUSTOMER_CREATED',
          entity: `Customer · ${newCustomer.company}`,
          details: `Added customer ${newCustomer.name}`,
          notif: {
            category: 'Customers',
            title: 'New Customer Added',
            message: `${newCustomer.company} added to Customer Directory.`,
          },
        }
      )
    );
    if (isBackendSession()) {
      api
        .post('/customers', {
          ...newCustomer,
          _id: undefined,
          assignedTo: isMongoId(newCustomer.assignedTo)
            ? newCustomer.assignedTo
            : undefined,
        })
        .then((res) => {
          if (res.data?.customer) {
            setState((prev) => ({
              ...prev,
              customers: prev.customers.map((c) =>
                c._id === newCustomer._id ? res.data.customer : c
              ),
            }));
          }
        })
        .catch(() => {});
    }
    return newCustomer;
  };

  const updateCustomer = (id, updates) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c._id === id ? { ...c, ...updates } : c
      ),
    }));
    if (isBackendSession() && isMongoId(id)) {
      api.put(`/customers/${id}`, updates).catch(() => {});
    }
  };

  const deleteCustomer = (id) => {
    setState((prev) => {
      const target = prev.customers.find((c) => c._id === id);
      return pushAuditAndNotif(
        { ...prev, customers: prev.customers.filter((c) => c._id !== id) },
        {
          action: 'CUSTOMER_DELETED',
          entity: `Customer · ${target?.company || id}`,
          details: 'Removed customer record',
        }
      );
    });
    if (isBackendSession() && isMongoId(id)) {
      api.delete(`/customers/${id}`).catch(() => {});
    }
  };

  // --- DEALS & PIPELINE ---
  const addDeal = (payload) => {
    const stageMeta =
      PIPELINE_STAGES.find((s) => s.key === payload.stage) || PIPELINE_STAGES[0];
    const newDeal = {
      _id: makeId('deal'),
      title: payload.title,
      customerId: payload.customerId || '',
      company: payload.company || 'Enterprise Prospect',
      assignedTo: payload.assignedTo || user?._id || 'demo-sales-01',
      value: Number(payload.value) || 0,
      stage: stageMeta.key,
      probability:
        payload.probability !== undefined
          ? Number(payload.probability)
          : stageMeta.probability,
      expectedCloseDate: payload.expectedCloseDate || '2026-12-30',
      products: payload.products || [],
      notes: payload.notes || '',
      wonLostReason: payload.wonLostReason || '',
      createdAt: new Date().toISOString(),
      isSample: false,
    };
    setState((prev) =>
      pushAuditAndNotif(
        { ...prev, deals: [newDeal, ...prev.deals] },
        {
          action: 'DEAL_CREATED',
          entity: `Deal · ${newDeal.title}`,
          details: `Created $${newDeal.value.toLocaleString()} deal in ${newDeal.stage}`,
          notif: {
            category: 'Deals',
            title: 'New Deal Created',
            message: `${newDeal.title} ($${newDeal.value.toLocaleString()}) added to ${newDeal.stage}.`,
          },
        }
      )
    );
    if (isBackendSession()) {
      api
        .post('/deals', {
          title: newDeal.title,
          company: newDeal.company,
          customerId: isMongoId(newDeal.customerId)
            ? newDeal.customerId
            : undefined,
          assignedTo: isMongoId(newDeal.assignedTo)
            ? newDeal.assignedTo
            : undefined,
          value: newDeal.value,
          stage: newDeal.stage,
          probability: newDeal.probability,
          expectedCloseDate: newDeal.expectedCloseDate,
          notes: newDeal.notes,
        })
        .then((res) => {
          if (res.data?.deal) {
            setState((prev) => ({
              ...prev,
              deals: prev.deals.map((d) =>
                d._id === newDeal._id ? res.data.deal : d
              ),
            }));
          }
        })
        .catch(() => {});
    }
    return newDeal;
  };

  const updateDeal = (id, updates) => {
    setState((prev) => {
      const existing = prev.deals.find((d) => d._id === id);
      if (!existing) return prev;
      const stageChanged = updates.stage && updates.stage !== existing.stage;
      const stageMeta = PIPELINE_STAGES.find((s) => s.key === updates.stage);
      const nextProbability =
        updates.probability !== undefined
          ? Number(updates.probability)
          : stageChanged && stageMeta
            ? stageMeta.probability
            : existing.probability;

      const nextDeals = prev.deals.map((d) =>
        d._id === id ? { ...d, ...updates, probability: nextProbability } : d
      );

      const now = new Date().toISOString();
      const nextAutomations = stageChanged
        ? prev.automations.map((auto) =>
            auto.trigger === 'deal.stage_changed' && auto.enabled
              ? { ...auto, runsCount: auto.runsCount + 1, lastRunAt: now }
              : auto
          )
        : prev.automations;

      return pushAuditAndNotif(
        { ...prev, deals: nextDeals, automations: nextAutomations },
        {
          action: stageChanged ? 'DEAL_STAGE_UPDATED' : 'DEAL_UPDATED',
          entity: `Deal · ${updates.title || existing.title}`,
          details: stageChanged
            ? `Moved from ${existing.stage} to ${updates.stage} (${nextProbability}%)`
            : 'Updated deal details',
          notif: stageChanged
            ? {
                category: 'Deals',
                title: `Deal Moved to ${updates.stage}`,
                message: `${existing.title} ($${existing.value.toLocaleString()}) is now in ${updates.stage}.`,
              }
            : null,
        }
      );
    });
    if (isBackendSession() && isMongoId(id)) {
      const stageMeta = PIPELINE_STAGES.find((s) => s.key === updates.stage);
      const payload =
        updates.stage && updates.probability === undefined && stageMeta
          ? { ...updates, probability: stageMeta.probability }
          : updates;
      api.put(`/deals/${id}`, payload).catch(() => {});
    }
  };

  const deleteDeal = (id) => {
    setState((prev) => ({
      ...prev,
      deals: prev.deals.filter((d) => d._id !== id),
    }));
    if (isBackendSession() && isMongoId(id)) {
      api.delete(`/deals/${id}`).catch(() => {});
    }
  };

  // --- PRODUCTS ---
  const addProduct = (payload) => {
    const newProduct = {
      _id: makeId('prod'),
      ...payload,
      price: Number(payload.price) || 0,
      unitsSold: Number(payload.unitsSold) || 0,
      active: payload.active ?? true,
      isSample: false,
    };
    setState((prev) =>
      pushAuditAndNotif(
        { ...prev, products: [newProduct, ...prev.products] },
        {
          action: 'PRODUCT_CREATED',
          entity: `Product · ${newProduct.name}`,
          details: `Added ${newProduct.sku} ($${newProduct.price.toLocaleString()})`,
        }
      )
    );
  };

  const updateProduct = (id, updates) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p._id === id ? { ...p, ...updates } : p
      ),
    }));
  };

  const deleteProduct = (id) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p._id !== id),
    }));
  };

  // --- TASKS & FOLLOW-UPS ---
  const addTask = (payload) => {
    const newTask = {
      _id: makeId('task'),
      ...payload,
      status: payload.status || 'Pending',
      isSample: false,
    };
    setState((prev) =>
      pushAuditAndNotif(
        { ...prev, tasks: [newTask, ...prev.tasks] },
        {
          action: 'TASK_SCHEDULED',
          entity: `Task · ${newTask.title}`,
          details: `Scheduled ${newTask.type} for ${newTask.dueDate} ${newTask.dueTime || ''}`,
          notif: {
            category: 'Tasks',
            title: 'Follow-up Scheduled',
            message: `${newTask.type}: ${newTask.title} (${newTask.dueDate})`,
          },
        }
      )
    );
    if (isBackendSession()) {
      api
        .post('/tasks', {
          ...newTask,
          _id: undefined,
          assignedTo: isMongoId(newTask.assignedTo)
            ? newTask.assignedTo
            : undefined,
        })
        .catch(() => {});
    }
    return newTask;
  };

  const updateTask = (id, updates) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t._id === id ? { ...t, ...updates } : t)),
    }));
    if (isBackendSession() && isMongoId(id)) {
      api.put(`/tasks/${id}`, updates).catch(() => {});
    }
  };

  const deleteTask = (id) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t._id !== id),
    }));
    if (isBackendSession() && isMongoId(id)) {
      api.delete(`/tasks/${id}`).catch(() => {});
    }
  };

  // --- ACTIVITIES / INTERACTIONS ---
  const addActivity = (payload) => {
    const newAct = {
      _id: makeId('act'),
      ...payload,
      performedBy: payload.performedBy || user?.name || 'Team Member',
      timestamp: new Date().toISOString(),
      isSample: false,
    };
    setState((prev) => ({
      ...prev,
      activities: [newAct, ...prev.activities],
    }));
    if (isBackendSession()) {
      api
        .post('/activities', {
          type: newAct.type,
          subject: newAct.subject,
          description: newAct.description,
          relatedType: newAct.relatedType,
          relatedName: newAct.relatedName,
          performedBy: newAct.performedBy,
        })
        .catch(() => {});
    }
    return newAct;
  };

  // --- CAMPAIGNS & TEMPLATES ---
  const addCampaign = (payload) => {
    const newCamp = {
      _id: makeId('camp'),
      ...payload,
      recipientsCount: Number(payload.recipientsCount) || 250,
      deliveredCount: 0,
      failedCount: 0,
      openedCount: 0,
      clickedCount: 0,
      revenueAttributed: 0,
      createdAt: new Date().toISOString(),
      isSample: false,
    };
    setState((prev) =>
      pushAuditAndNotif(
        { ...prev, campaigns: [newCamp, ...prev.campaigns] },
        {
          action: 'CAMPAIGN_CREATED',
          entity: `Campaign · ${newCamp.name}`,
          details: `Created campaign targeting ${newCamp.segment}`,
        }
      )
    );
    return newCamp;
  };

  const updateCampaign = (id, updates) => {
    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) =>
        c._id === id ? { ...c, ...updates } : c
      ),
    }));
  };

  const sendCampaign = (id) => {
    setState((prev) => {
      const target = prev.campaigns.find((c) => c._id === id);
      if (!target) return prev;
      const total = target.recipientsCount || 320;
      const delivered = Math.round(total * 0.98);
      const failed = total - delivered;
      const opened = Math.round(delivered * 0.43);
      const clicked = Math.round(opened * 0.34);

      const nextCampaigns = prev.campaigns.map((c) =>
        c._id === id
          ? {
              ...c,
              status: 'Sent',
              deliveredCount: delivered,
              failedCount: failed,
              openedCount: opened,
              clickedCount: clicked,
              revenueAttributed: Math.round(clicked * 210),
            }
          : c
      );

      return pushAuditAndNotif(
        { ...prev, campaigns: nextCampaigns },
        {
          action: 'CAMPAIGN_SENT',
          entity: `Campaign · ${target.name}`,
          details: `Dispatched to ${delivered} recipients (${target.testMode ? 'Safe Test Mode' : 'Live SMTP'})`,
          notif: {
            category: 'Campaigns',
            title: 'Campaign Dispatch Complete',
            message: `${target.name} delivered to ${delivered} contacts (${target.testMode ? 'Test Mode' : 'Live'}).`,
          },
        }
      );
    });
  };

  const addEmailTemplate = (payload) => {
    const newTpl = {
      _id: makeId('tpl'),
      ...payload,
      updatedAt: new Date().toISOString(),
      isSample: false,
    };
    setState((prev) => ({
      ...prev,
      emailTemplates: [newTpl, ...prev.emailTemplates],
    }));
  };

  // --- SUPPORT TICKETS ---
  const addTicket = (payload) => {
    const num = 1043 + state.tickets.length;
    const newTicket = {
      _id: makeId('tkt'),
      ticketNumber: `NX-${num}`,
      ...payload,
      status: payload.status || 'Open',
      resolutionNotes: payload.resolutionNotes || '',
      feedbackScore: null,
      createdAt: new Date().toISOString(),
      resolvedAt: null,
      isSample: false,
    };
    setState((prev) =>
      pushAuditAndNotif(
        { ...prev, tickets: [newTicket, ...prev.tickets] },
        {
          action: 'TICKET_CREATED',
          entity: `Ticket · ${newTicket.ticketNumber}`,
          details: `${newTicket.subject} (${newTicket.priority} priority)`,
          notif: {
            category: 'Support',
            title: `New Ticket ${newTicket.ticketNumber}`,
            message: `${newTicket.subject} opened for ${newTicket.customerName}.`,
          },
        }
      )
    );
    if (isBackendSession()) {
      api
        .post('/tickets', {
          subject: newTicket.subject,
          description: newTicket.description,
          customerName: newTicket.customerName,
          priority: newTicket.priority,
          assignedTo: isMongoId(newTicket.assignedTo)
            ? newTicket.assignedTo
            : undefined,
        })
        .then((res) => {
          if (res.data?.ticket) {
            setState((prev) => ({
              ...prev,
              tickets: prev.tickets.map((t) =>
                t._id === newTicket._id ? res.data.ticket : t
              ),
            }));
          }
        })
        .catch(() => {});
    }
  };

  const updateTicket = (id, updates) => {
    setState((prev) => {
      const nextTickets = prev.tickets.map((t) => {
        if (t._id !== id) return t;
        const becomingResolved =
          (updates.status === 'Resolved' || updates.status === 'Closed') &&
          !t.resolvedAt;
        return {
          ...t,
          ...updates,
          resolvedAt: becomingResolved ? new Date().toISOString() : t.resolvedAt,
        };
      });
      return { ...prev, tickets: nextTickets };
    });
    if (isBackendSession() && isMongoId(id)) {
      api.put(`/tickets/${id}`, updates).catch(() => {});
    }
  };

  // --- EMPLOYEES ---
  const addEmployee = (payload) => {
    const newEmp = {
      _id: makeId('emp'),
      ...payload,
      salesTarget: Number(payload.salesTarget) || 0,
      status: payload.status || 'Active',
      createdAt: new Date().toISOString(),
      isSample: false,
    };
    setState((prev) =>
      pushAuditAndNotif(
        { ...prev, employees: [newEmp, ...prev.employees] },
        {
          action: 'USER_CREATED',
          entity: `Employee · ${newEmp.name}`,
          details: `Added ${newEmp.role} (${newEmp.email})`,
        }
      )
    );
    if (isBackendSession()) {
      api
        .post('/users', {
          name: newEmp.name,
          email: newEmp.email,
          role: newEmp.role,
          jobTitle: newEmp.jobTitle,
          department: newEmp.department,
          phone: newEmp.phone,
          status: newEmp.status,
          salesTarget: newEmp.salesTarget,
        })
        .then((res) => {
          if (res.data?.user) {
            setState((prev) => ({
              ...prev,
              employees: prev.employees.map((e) =>
                e._id === newEmp._id ? res.data.user : e
              ),
            }));
          }
        })
        .catch(() => {});
    }
  };

  const updateEmployee = (id, updates) => {
    setState((prev) =>
      pushAuditAndNotif(
        {
          ...prev,
          employees: prev.employees.map((e) =>
            e._id === id ? { ...e, ...updates } : e
          ),
        },
        {
          action: 'USER_UPDATED',
          entity: `Employee · ${updates.name || id}`,
          details: `Updated user profile/status`,
        }
      )
    );
    if (isBackendSession() && isMongoId(id)) {
      api.put(`/users/${id}`, updates).catch(() => {});
    }
  };

  const deleteEmployee = (id) => {
    setState((prev) => {
      const target = prev.employees.find((e) => e._id === id);
      return pushAuditAndNotif(
        { ...prev, employees: prev.employees.filter((e) => e._id !== id) },
        {
          action: 'USER_DELETED',
          entity: `Employee · ${target?.name || id}`,
          details: 'Removed team member account',
        }
      );
    });
    if (isBackendSession() && isMongoId(id)) {
      api.delete(`/users/${id}`).catch(() => {});
    }
  };

  // --- AUTOMATIONS, NOTIFICATIONS, SETTINGS ---
  const toggleAutomation = (id) => {
    setState((prev) => {
      const next = prev.automations.map((a) =>
        a._id === id ? { ...a, enabled: !a.enabled } : a
      );
      const target = next.find((a) => a._id === id);
      return pushAuditAndNotif(
        { ...prev, automations: next },
        {
          action: 'AUTOMATION_TOGGLED',
          entity: `Workflow · ${target?.name}`,
          details: `${target?.enabled ? 'Enabled' : 'Paused'} automation rule`,
        }
      );
    });
  };

  const markNotificationRead = (id) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n._id === id ? { ...n, read: true } : n
      ),
    }));
    if (isBackendSession() && isMongoId(id)) {
      api.put(`/notifications/${id}/read`).catch(() => {});
    }
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    if (isBackendSession()) {
      api.put('/notifications/read-all').catch(() => {});
    }
  };

  const clearNotifications = () => {
    setState((prev) => ({ ...prev, notifications: [] }));
  };

  const updateSettings = (updates) => {
    setState((prev) =>
      pushAuditAndNotif(
        { ...prev, settings: { ...prev.settings, ...updates } },
        {
          action: 'SETTINGS_UPDATED',
          entity: 'Workspace Settings',
          details: 'Updated company/configuration preferences',
        }
      )
    );
  };

  const resetDemoData = () => {
    const fresh = createInitialState();
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  };

  return (
    <CrmContext.Provider
      value={{
        ...state,
        findDuplicateLead,
        addLead,
        updateLead,
        deleteLead,
        bulkAssignLeads,
        convertLeadToCustomer,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        addDeal,
        updateDeal,
        deleteDeal,
        addProduct,
        updateProduct,
        deleteProduct,
        addTask,
        updateTask,
        deleteTask,
        addActivity,
        addCampaign,
        updateCampaign,
        sendCampaign,
        addEmailTemplate,
        addTicket,
        updateTicket,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        toggleAutomation,
        markNotificationRead,
        markAllNotificationsRead,
        clearNotifications,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </CrmContext.Provider>
  );
}

export function useCrm() {
  const ctx = useContext(CrmContext);
  if (!ctx) {
    throw new Error('useCrm must be used within a CrmProvider');
  }
  return ctx;
}
