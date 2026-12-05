import { ArrowRight, Check, Megaphone, Plus, X } from 'lucide-react';
import { useState } from 'react';
import type { Announcement, Department, Employee, HRWorkspaceState } from '../types/hr';
import { EmployeeAvatar } from './EmployeeAvatar';
import { StatusLabel } from './StatusLabel';

interface OverviewViewProps {
  state: HRWorkspaceState;
  onSelectEmployee: (employee: Employee) => void;
  onReviewLeave: (id: string, decision: 'Approved' | 'Declined') => Promise<void>;
  onPostAnnouncement: (payload: {
    title: string;
    body: string;
    category: Announcement['category'];
  }) => Promise<void>;
  onNavigate: (
    tab: 'directory' | 'org' | 'leave' | 'payroll' | 'benefits' | 'recruiting' | 'reviews'
  ) => void;
  busyId: string | null;
}

const DEPARTMENTS: Department[] = [
  'Engineering',
  'People & HR',
  'Finance',
  'Design',
  'Product',
  'Operations',
];

function formatMoney(amount: number): string {
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function OverviewView({
  state,
  onSelectEmployee,
  onReviewLeave,
  onPostAnnouncement,
  onNavigate,
  busyId,
}: OverviewViewProps) {
  const [showPostForm, setShowPostForm] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annCategory, setAnnCategory] = useState<Announcement['category']>('General');
  const [posting, setPosting] = useState(false);

  const totalHeadcount = state.employees.length;
  const onboardingEmployees = state.employees.filter((e) => e.status === 'Onboarding');
  const onLeaveCount = state.employees.filter((e) => e.status === 'On Leave').length;
  const pendingLeave = state.leaveRequests.filter((r) => r.status === 'Pending');
  const pendingTimesheets = state.timesheets.filter((t) => t.status === 'Submitted');
  const pendingExpenses = state.expenses.filter((e) => e.status === 'Pending');
  const currentPayroll = state.payrollRuns[0];
  const openRequisitions = state.requisitions.filter((r) => r.status === 'Open').length;
  const activeCandidates = state.candidates.filter((c) => c.stage !== 'Hired').length;

  const deptCounts = DEPARTMENTS.map((dept) => ({
    dept,
    count: state.employees.filter((e) => e.department === dept).length,
  })).sort((a, b) => b.count - a.count);

  const maxDeptCount = Math.max(1, ...deptCounts.map((d) => d.count));

  async function handlePost(e: React.FormEvent) {
    e.preventDefault();
    setPosting(true);
    try {
      await onPostAnnouncement({ title: annTitle, body: annBody, category: annCategory });
      setAnnTitle('');
      setAnnBody('');
      setShowPostForm(false);
    } finally {
      setPosting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* 4-column summary strip */}
      <section aria-label="Workforce Summary" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('directory')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Workforce</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-display font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {totalHeadcount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {onboardingEmployees.length} onboarding · {onLeaveCount} on leave
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('leave')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Time & Attendance Queue</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-display font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {pendingLeave.length + pendingTimesheets.length}
            </span>
            <span className="text-xs text-amber-700 dark:text-amber-400 tabular-nums">
              {pendingLeave.length} leave · {pendingTimesheets.length} timesheets
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('payroll')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Next Payroll & Expenses</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-display font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {currentPayroll ? formatMoney(currentPayroll.totalNet) : '$0'}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {pendingExpenses.length} expense claims due
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('recruiting')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Open Requisitions</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-display font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {openRequisitions}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {activeCandidates} active candidates
            </span>
          </div>
        </button>
      </section>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 columns */}
        <div className="lg:col-span-7 space-y-6">
          {/* Leave Approval Queue */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                  Leave Approval Queue
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Review time-off requests before the upcoming payroll cutoff
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('leave')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                <span>Time & Attendance</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {pendingLeave.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">All leave requests reviewed</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  New employee time-off submissions will appear here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {pendingLeave.map((req) => {
                  const emp = state.employees.find((e) => e.id === req.employeeId);
                  if (!emp) return null;
                  const isBusy = busyId === req.id;

                  return (
                    <li
                      key={req.id}
                      className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <EmployeeAvatar name={emp.name} avatarUrl={emp.avatarUrl} size="md" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <button
                              type="button"
                              onClick={() => onSelectEmployee(emp)}
                              className="text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 truncate"
                            >
                              {emp.name}
                            </button>
                            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">{emp.department}</span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-slate-300">
                            <span className="font-medium">{req.type}</span>
                            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {req.startDate} to {req.endDate} ({req.hours}h)
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                            {req.reason}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onReviewLeave(req.id, 'Declined')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Decline</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onReviewLeave(req.id, 'Approved')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Approve</span>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Company Announcements */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                  Company Announcements
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowPostForm((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{showPostForm ? 'Cancel' : 'Post Notice'}</span>
              </button>
            </div>

            {showPostForm && (
              <form onSubmit={handlePost} className="p-5 border-b border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/70 dark:bg-slate-950/40">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="Announcement headline..."
                    className="sm:col-span-2 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                  <select
                    value={annCategory}
                    onChange={(e) => setAnnCategory(e.target.value as Announcement['category'])}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    <option value="General">General</option>
                    <option value="Policy">Policy</option>
                    <option value="Payroll">Payroll</option>
                    <option value="Milestone">Milestone</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  required
                  value={annBody}
                  onChange={(e) => setAnnBody(e.target.value)}
                  placeholder="Write update for all Northwind Systems employees..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={posting}
                    className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
                  >
                    {posting ? 'Publishing...' : 'Publish Announcement'}
                  </button>
                </div>
              </form>
            )}

            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {state.announcements.slice(0, 4).map((ann) => (
                <li key={ann.id} className="px-5 py-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-blue-700 dark:text-blue-400">{ann.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ann.author}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatShortTime(ann.postedAt)}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                    {ann.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {ann.body}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          {/* Onboarding Progress */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                  Active Onboarding Checklists
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  New hires completing provisioning and compliance steps
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('directory')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                <span>Open directory</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {onboardingEmployees.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No employees currently in onboarding status.
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {onboardingEmployees.map((emp) => {
                  const done = emp.onboardingTasks.filter((t) => t.completed).length;
                  const total = emp.onboardingTasks.length;
                  const pct = total > 0 ? Math.round((done / total) * 100) : 100;
                  return (
                    <li
                      key={emp.id}
                      className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectEmployee(emp)}
                        className="flex items-center gap-3 text-left min-w-0"
                      >
                        <EmployeeAvatar name={emp.name} avatarUrl={emp.avatarUrl} size="md" />
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {emp.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {emp.title} · Start {emp.startDate}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-4 shrink-0">
                        <div className="w-28 hidden sm:block">
                          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums mb-1">
                            <span>{done}/{total} tasks</span>
                            <span>{pct}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-700 dark:bg-blue-500 rounded-full transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        <StatusLabel status={emp.status} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Right 5 columns */}
        <div className="lg:col-span-5 space-y-6">
          {/* Department Breakdown */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
              Headcount by Department
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
              Active and onboarding roster distribution across teams
            </p>

            <div className="space-y-3">
              {deptCounts.map(({ dept, count }) => (
                <div key={dept} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{dept}</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {count} {count === 1 ? 'person' : 'people'}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-slate-800 dark:bg-blue-500 rounded-full"
                      style={{ width: `${Math.round((count / maxDeptCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Upcoming Company Holidays */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                Upcoming Holidays
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('leave')}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
              >
                Manage
              </button>
            </div>
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {state.holidays.slice(0, 4).map((hol) => (
                <li key={hol.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100">{hol.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{hol.region}</div>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {hol.date}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Recent Activity */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                Recent People Operations Log
              </h2>
            </div>
            <ul className="divide-y divide-slate-200 dark:divide-slate-800 max-h-72 overflow-y-auto">
              {state.activities.slice(0, 8).map((act) => (
                <li key={act.id} className="px-5 py-3.5">
                  <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                    {act.summary}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{act.actor}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatShortTime(act.timestamp)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
