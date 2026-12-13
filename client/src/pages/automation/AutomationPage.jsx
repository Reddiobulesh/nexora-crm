import { Play, Power, Sparkles, Workflow } from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import StatusBadge from '../../components/common/StatusBadge';
import { useCrm } from '../../context/CrmContext';
import { useToast } from '../../context/ToastContext';

export default function AutomationPage() {
  const {
    automations,
    settings,
    toggleAutomation,
    addLead,
    updateSettings,
  } = useCrm();
  const { addToast } = useToast();

  const simulateIncomingLead = () => {
    const idSuffix = Math.floor(100 + Math.random() * 899);
    addLead({
      name: `Alex Mercer #${idSuffix}`,
      email: `alex.mercer.${idSuffix}@cloudscale.io`,
      phone: `+1 (415) 555-${idSuffix}0`,
      company: `CloudScale Dynamics ${idSuffix}`,
      jobTitle: 'VP of Sales',
      source: 'Website',
      priority: 'High',
      expectedValue: 38000,
      notes: 'Simulated inbound web form trigger.',
    });
    addToast({
      title: 'Workflow Automation Executed!',
      message:
        'Simulated inbound lead: assigned rep, logged welcome email, created follow-up task, and pushed notification.',
      type: 'success',
    });
  };

  return (
    <PageTransition>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            Workflow Automation Engine
          </h1>
          <p className="text-sm text-[#778398] mt-1">
            Event-driven rules that automatically assign leads, dispatch
            welcome emails, create tasks, and alert teams.
          </p>
        </div>

        <button
          type="button"
          onClick={simulateIncomingLead}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#12A8A0] hover:bg-[#0F8F88] text-white text-xs font-semibold shadow-sm cursor-pointer self-start"
        >
          <Play className="w-3.5 h-3.5" />
          Simulate Inbound Lead Workflow
        </button>
      </div>

      {/* Routing Strategy Config */}
      <div className="bg-white border border-[#E6EAF0] rounded-2xl p-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-[#5367E8]/10 text-[#5367E8]">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#202B3C]">
              Smart Lead Assignment Strategy
            </h2>
            <p className="text-xs text-[#778398] mt-0.5">
              Choose how new unassigned leads are distributed across active
              sales executives.
            </p>
          </div>
        </div>
        <select
          value={settings.leadAssignmentStrategy}
          onChange={(e) => {
            updateSettings({ leadAssignmentStrategy: e.target.value });
            addToast({
              title: 'Assignment strategy updated',
              message: `Routing set to ${e.target.value.replace('_', ' ')}.`,
              type: 'success',
            });
          }}
          className="px-3.5 py-2 text-xs font-semibold bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
        >
          <option value="round_robin">Round Robin Rotation</option>
          <option value="balanced_load">Balanced Workload (Fewest Leads)</option>
        </select>
      </div>

      {/* Workflow Cards */}
      <div className="space-y-3">
        {automations.map((rule) => (
          <div
            key={rule._id}
            className="bg-white border border-[#E6EAF0] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`p-2.5 rounded-xl shrink-0 ${
                  rule.enabled
                    ? 'bg-[#12A8A0]/10 text-[#12A8A0]'
                    : 'bg-slate-100 text-[#778398]'
                }`}
              >
                <Workflow className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-[#202B3C]">
                    {rule.name}
                  </h3>
                  <StatusBadge
                    label={rule.enabled ? 'Active' : 'Paused'}
                    tone={rule.enabled ? 'active' : 'closed'}
                  />
                </div>
                <p className="text-xs font-medium text-[#5367E8] mt-0.5">
                  Trigger: {rule.triggerLabel}
                </p>
                <p className="text-xs text-[#778398] mt-1">
                  {rule.actionSummary}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-5 shrink-0">
              <div className="text-right text-xs">
                <p className="font-bold text-[#202B3C]">
                  {rule.runsCount} runs
                </p>
                <p className="text-[11px] text-[#778398]">
                  Last: {new Date(rule.lastRunAt).toLocaleDateString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  toggleAutomation(rule._id);
                  addToast({
                    title: rule.enabled
                      ? 'Workflow paused'
                      : 'Workflow enabled',
                    message: rule.name,
                    type: 'info',
                  });
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                  rule.enabled
                    ? 'bg-[#5367E8]/10 text-[#5367E8] hover:bg-[#5367E8]/20'
                    : 'bg-[#12A8A0] text-white hover:bg-[#0E8F88]'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {rule.enabled ? 'Pause' : 'Enable'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </PageTransition>
  );
}
