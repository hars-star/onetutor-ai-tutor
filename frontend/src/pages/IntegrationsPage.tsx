import React, { useEffect, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  ExternalLink,
  Globe,
  Plug,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { apiRequest, ApiError } from '../lib/api';
import { LearningResource } from '../types';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

interface IntegrationStatusItem {
  id: string;
  name: string;
  category: string;
  configured: boolean;
  status: string;
  details: string;
}

interface AutomationLogItem {
  id: string;
  workflowType: string;
  targetUrl: string;
  status: 'DELIVERED' | 'FAILED' | 'NOT_CONFIGURED';
  httpStatus: number | null;
  errorMessage: string | null;
  createdAt: string;
}

interface ApprovalTaskItem {
  id: string;
  actionType: string;
  title: string;
  summary: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  reviewedAt: string | null;
  requestedBy?: { fullName: string; email: string };
}

export function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<IntegrationStatusItem[]>([]);
  const [logs, setLogs] = useState<AutomationLogItem[]>([]);
  const [approvals, setApprovals] = useState<ApprovalTaskItem[]>([]);
  const [resources, setResources] = useState<LearningResource[]>([]);

  const [researchQuery, setResearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [triggering, setTriggering] = useState<string | null>(null);
  const [proposalTitle, setProposalTitle] = useState('');
  const [proposalAction, setProposalAction] = useState('GENERATE_STUDY_PLAN');
  const [proposalSummary, setProposalSummary] = useState('');
  const [creatingApproval, setCreatingApproval] = useState(false);

  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    try {
      const [st, lg, ap, rs] = await Promise.all([
        apiRequest<{ integrations: IntegrationStatusItem[] }>('/integrations/status'),
        apiRequest<{ logs: AutomationLogItem[] }>('/automation/logs'),
        apiRequest<{ tasks: ApprovalTaskItem[] }>('/integrations/approvals'),
        apiRequest<{ resources: LearningResource[] }>('/research/history'),
      ]);
      setIntegrations(st.integrations);
      setLogs(lg.logs);
      setApprovals(ap.tasks);
      setResources(rs.resources);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load integrations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleResearchSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!researchQuery.trim()) return;
    setError('');
    setNotice('');
    setSearching(true);
    try {
      const data = await apiRequest<{ resources: LearningResource[] }>('/research/search', {
        method: 'POST',
        body: JSON.stringify({ query: researchQuery, limit: 3 }),
      });
      setResources((prev) => [...data.resources, ...prev]);
      setResearchQuery('');
      setNotice(`Retrieved ${data.resources.length} grounded educational resources via Olostep.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Olostep search failed');
    } finally {
      setSearching(false);
    }
  };

  const handleTriggerWorkflow = async (
    workflowType:
      | 'DAILY_STUDY_REMINDER'
      | 'WEEKLY_PROGRESS_REPORT'
      | 'WEAK_TOPIC_REVISION_REMINDER'
      | 'STUDY_PLAN_AUTOMATION'
  ) => {
    setError('');
    setNotice('');
    setTriggering(workflowType);
    try {
      const data = await apiRequest<{
        delivery: { status: string; errorMessage: string | null; delivered: boolean };
      }>('/automation/trigger', {
        method: 'POST',
        body: JSON.stringify({ workflowType }),
      });
      await loadAll();
      if (data.delivery.delivered) {
        setNotice(`n8n workflow "${workflowType}" delivered successfully.`);
      } else {
        setError(
          data.delivery.errorMessage ||
            `n8n workflow "${workflowType}" status: ${data.delivery.status}`
        );
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to trigger n8n workflow');
    } finally {
      setTriggering(null);
    }
  };

  const handleCreateApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposalTitle.trim() || !proposalSummary.trim()) return;
    setCreatingApproval(true);
    setError('');
    try {
      await apiRequest('/integrations/approvals', {
        method: 'POST',
        body: JSON.stringify({
          actionType: proposalAction,
          title: proposalTitle,
          summary: proposalSummary,
        }),
      });
      setProposalTitle('');
      setProposalSummary('');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to queue approval task');
    } finally {
      setCreatingApproval(false);
    }
  };

  const decideApproval = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ executionNote: string }>(
        `/integrations/approvals/${id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ decision }),
        }
      );
      setNotice(res.executionNote);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to submit decision');
    }
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950">
            Integrations, Research & Automation Hub
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live status and controls for Olostep research, n8n workflows, Keploy tests, Bitsbee
            Ops supervision, and .xyz domain readiness.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadAll}>
          <RefreshCw className="h-4 w-4" /> Refresh Status
        </Button>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
          {error}
        </div>
      )}

      {/* Integration Status Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {integrations.map((item) => (
          <Card key={item.id} className="p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Plug className="h-4 w-4 text-blue-600" />
                <span className="font-display text-sm font-bold text-slate-950">{item.name}</span>
              </div>
              <Badge
                tone={
                  item.status === 'ACTIVE' || item.status === 'CONFIGURED' || item.status === 'READY'
                    ? 'green'
                    : item.status === 'FALLBACK_MODE' || item.status === 'WORKSPACE_LINKED'
                    ? 'blue'
                    : 'amber'
                }
              >
                {item.status.replace(/_/g, ' ')}
              </Badge>
            </div>
            <div className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-purple-600">
              {item.category}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.details}</p>
          </Card>
        ))}
      </div>

      {/* Olostep Educational Research */}
      <Card>
        <CardHeader
          title="Olostep — AI Learning Research"
          subtitle="Search permitted public websites and save grounded markdown references for your AI Tutor"
          action={<Search className="h-4 w-4 text-blue-600" />}
        />
        <div className="space-y-4 p-6">
          <form onSubmit={handleResearchSearch} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={researchQuery}
              onChange={(e) => setResearchQuery(e.target.value)}
              placeholder="Search topic (e.g. Newton's second law Khan Academy or quadratic formula)"
              className="min-w-[240px] flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
            />
            <Button type="submit" loading={searching}>
              <Search className="h-4 w-4" /> Search & Extract
            </Button>
          </form>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
            {resources.length === 0 ? (
              <div className="p-4 text-xs text-slate-500">
                No extracted references yet. Search above (requires <code>OLOSTEP_API_KEY</code> in{' '}
                <code>backend/.env</code>) or open the Research drawer inside AI Personal Tutor.
              </div>
            ) : (
              resources.slice(0, 6).map((res) => (
                <div key={res.id} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{res.title}</span>
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                    >
                      Source <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{res.snippet}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </Card>

      {/* n8n Learning Automation */}
      <Card>
        <CardHeader
          title="n8n — Learning Automation Workflows"
          subtitle="Trigger study reminders, weekly progress reports, weak-topic alerts, and study plan syncs"
          action={<BellRing className="h-4 w-4 text-purple-600" />}
        />
        <div className="space-y-5 p-6">
          <div className="flex flex-wrap gap-2.5">
            {(
              [
                ['DAILY_STUDY_REMINDER', 'Daily Study Reminder'],
                ['WEEKLY_PROGRESS_REPORT', 'Weekly Progress Report'],
                ['WEAK_TOPIC_REVISION_REMINDER', 'Weak-Topic Revision Alert'],
                ['STUDY_PLAN_AUTOMATION', 'Study Plan Sync'],
              ] as const
            ).map(([key, label]) => (
              <Button
                key={key}
                variant="outline"
                size="sm"
                loading={triggering === key}
                onClick={() => handleTriggerWorkflow(key)}
              >
                <Send className="h-3.5 w-3.5 text-blue-600" /> {label}
              </Button>
            ))}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-100">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Workflow</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">HTTP</th>
                  <th className="px-4 py-2.5">Details</th>
                  <th className="px-4 py-2.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-4 text-center text-slate-500">
                      No workflow deliveries recorded yet. Trigger any workflow above to verify.
                    </td>
                  </tr>
                ) : (
                  logs.slice(0, 8).map((log) => (
                    <tr key={log.id}>
                      <td className="px-4 py-2.5 font-semibold text-slate-800">
                        {log.workflowType}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge
                          tone={
                            log.status === 'DELIVERED'
                              ? 'green'
                              : log.status === 'NOT_CONFIGURED'
                              ? 'amber'
                              : 'rose'
                          }
                        >
                          {log.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{log.httpStatus ?? '—'}</td>
                      <td className="max-w-xs truncate px-4 py-2.5 text-slate-600">
                        {log.errorMessage || log.targetUrl}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      {/* Bitsbee Ops Optional Human-Supervised Approvals + .xyz Domain Readiness */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Human-Supervised Agent Approvals (Bitsbee Ops Pattern)"
            subtitle="Require explicit learner/admin approval before sensitive agent actions run"
            action={<ShieldAlert className="h-4 w-4 text-amber-500" />}
          />
          <div className="space-y-4 p-6">
            <form onSubmit={handleCreateApproval} className="space-y-2.5 rounded-xl bg-slate-50 p-4">
              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  value={proposalAction}
                  onChange={(e) => setProposalAction(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                >
                  <option value="GENERATE_STUDY_PLAN">Propose Adaptive Study Plan</option>
                  <option value="DISPATCH_REVISION_REMINDER">Propose n8n Revision Reminder</option>
                </select>
                <input
                  type="text"
                  required
                  value={proposalTitle}
                  onChange={(e) => setProposalTitle(e.target.value)}
                  placeholder="Action title"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                />
              </div>
              <input
                type="text"
                required
                value={proposalSummary}
                onChange={(e) => setProposalSummary(e.target.value)}
                placeholder="Reason for human approval..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
              <Button type="submit" size="sm" loading={creatingApproval}>
                <Sparkles className="h-3.5 w-3.5" /> Queue for Human Approval
              </Button>
            </form>

            <div className="space-y-2.5">
              {approvals.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{task.title}</span>
                      <Badge
                        tone={
                          task.status === 'APPROVED'
                            ? 'green'
                            : task.status === 'REJECTED'
                            ? 'rose'
                            : 'amber'
                        }
                      >
                        {task.status}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-slate-600">{task.summary}</p>
                  </div>
                  {task.status === 'PENDING' && (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => decideApproval(task.id, 'APPROVED')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => decideApproval(task.id, 'REJECTED')}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {approvals.length === 0 && (
                <p className="text-xs text-slate-500">No approval tasks queued yet.</p>
              )}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title=".xyz Domain & Keploy Verification"
            subtitle="Production launch checklist & repeatable API testing"
            action={<Globe className="h-4 w-4 text-blue-600" />}
          />
          <div className="space-y-4 p-6 text-xs text-slate-700">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="font-bold text-slate-900">Keploy Automated API Suite</div>
              <p className="mt-1 leading-relaxed text-slate-600">
                Keploy v2 HTTP YAML test cases live in <code>backend/keploy/test-set-0/</code>{' '}
                covering health, login, tutor conversations, adaptive quiz generation, and progress
                tracking. Run <code>npm run test:keploy</code> in <code>backend/</code>.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="font-bold text-slate-900">.xyz Custom Domain Readiness</div>
              <p className="mt-1 leading-relaxed text-slate-600">
                Production HTTPS templates are ready at <code>deploy/Caddyfile.xyz</code> and{' '}
                <code>deploy/nginx-xyz.conf</code>. Once you claim a <code>.xyz</code> domain,
                point an <code>A</code> record to your host IP and set <code>APP_DOMAIN</code> and{' '}
                <code>CORS_ORIGIN</code> in <code>.env</code>.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
