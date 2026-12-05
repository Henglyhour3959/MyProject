import { Check, X } from 'lucide-react';
import { useState } from 'react';
import type { Employee, HRPolicy, PerformanceReview, ReviewStatus } from '../types/hr';
import { EmployeeAvatar } from './EmployeeAvatar';
import { StatusLabel } from './StatusLabel';

interface ReviewsPoliciesViewProps {
  currentUserId: string;
  employees: Employee[];
  reviews: PerformanceReview[];
  policies: HRPolicy[];
  onUpdateReview: (
    id: string,
    payload: { status?: ReviewStatus; rating?: number | null; summary?: string; goalsProgress?: number }
  ) => Promise<void>;
  onAcknowledgePolicy: (id: string) => Promise<void>;
}

export function ReviewsPoliciesView({
  currentUserId,
  employees,
  reviews,
  policies,
  onUpdateReview,
  onAcknowledgePolicy,
}: ReviewsPoliciesViewProps) {
  const [editingReview, setEditingReview] = useState<PerformanceReview | null>(null);
  const [status, setStatus] = useState<ReviewStatus>('Completed');
  const [rating, setRating] = useState<string>('4');
  const [goalsProgress, setGoalsProgress] = useState<string>('90');
  const [summary, setSummary] = useState('');
  const [saving, setSaving] = useState(false);

  function openEdit(rev: PerformanceReview) {
    setEditingReview(rev);
    setStatus(rev.status);
    setRating(rev.rating !== null ? String(rev.rating) : '4');
    setGoalsProgress(String(rev.goalsProgress));
    setSummary(rev.summary);
  }

  async function handleSaveReview(e: React.FormEvent) {
    e.preventDefault();
    if (!editingReview) return;
    setSaving(true);
    try {
      await onUpdateReview(editingReview.id, {
        status,
        rating: status === 'Completed' ? Number(rating) : null,
        goalsProgress: Math.min(100, Math.max(0, Number(goalsProgress) || 0)),
        summary,
      });
      setEditingReview(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Performance Reviews Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
              Q4 2026 Performance Cycle
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Track goal completion, submit manager evaluations, and finalize review ratings
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {reviews.filter((r) => r.status === 'Completed').length}/{reviews.length} completed
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Reviewer</th>
                <th className="py-3 px-4">Goal Progress</th>
                <th className="py-3 px-4">Rating</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {reviews.map((rev) => {
                const emp = employees.find((e) => e.id === rev.employeeId);
                const reviewer = employees.find((e) => e.id === rev.reviewerId);

                return (
                  <tr key={rev.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4">
                      {emp ? (
                        <div className="flex items-center gap-3">
                          <EmployeeAvatar name={emp.name} avatarUrl={emp.avatarUrl} size="sm" />
                          <div>
                            <div className="font-medium text-slate-900 dark:text-slate-100">{emp.name}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 max-w-xs truncate">
                              {rev.summary}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <span>Unknown</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                      {reviewer?.name || 'HR Lead'}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5 w-32">
                        <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-700 dark:bg-blue-500 rounded-full"
                            style={{ width: `${rev.goalsProgress}%` }}
                          />
                        </div>
                        <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {rev.goalsProgress}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-800 dark:text-slate-200">
                      {rev.rating !== null ? `${rev.rating}.0 / 5.0` : 'Pending'}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusLabel status={rev.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(rev)}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        Evaluate
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Policy Repository */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
            Company Policies & Compliance Acknowledgments
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track employee sign-off on active handbook and security policies
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {policies.map((pol) => {
            const ackCount = pol.acknowledgedByIds.length;
            const totalCount = employees.length;
            const isAcked = pol.acknowledgedByIds.includes(currentUserId);

            return (
              <div
                key={pol.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <span>{pol.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{pol.version}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{pol.effectiveDate}</span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                    {pol.title}
                  </h3>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {pol.summary}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {ackCount}/{totalCount} acknowledged
                  </span>
                  {isAcked ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Signed</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAcknowledgePolicy(pol.id)}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800"
                    >
                      Acknowledge
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Edit Review Modal */}
      {editingReview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Update performance review"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                Performance Evaluation
              </h2>
              <button
                type="button"
                onClick={() => setEditingReview(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReview} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Review Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ReviewStatus)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="Self-Review Done">Self-Review Done</option>
                    <option value="Manager Review Due">Manager Review Due</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Goal Progress (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={goalsProgress}
                    onChange={(e) => setGoalsProgress(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {status === 'Completed' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Overall Rating (1–5)
                  </label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="5">5.0 — Exceptional Impact</option>
                    <option value="4">4.0 — Exceeds Expectations</option>
                    <option value="3">3.0 — Meets Expectations</option>
                    <option value="2">2.0 — Needs Development</option>
                    <option value="1">1.0 — Below Expectations</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Evaluation Summary
                </label>
                <textarea
                  rows={3}
                  required
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingReview(null)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Evaluation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
