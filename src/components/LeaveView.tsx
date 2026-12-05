import { Check, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Employee, LeaveRequest, LeaveStatus, LeaveType } from '../types/hr';
import { EmployeeAvatar } from './EmployeeAvatar';
import { StatusLabel } from './StatusLabel';

interface LeaveViewProps {
  employees: Employee[];
  leaveRequests: LeaveRequest[];
  showRequestModal: boolean;
  onCloseRequestModal: () => void;
  onSubmitLeave: (payload: {
    employeeId: string;
    type: LeaveType;
    startDate: string;
    endDate: string;
    hours: number;
    reason: string;
  }) => Promise<void>;
  onReviewLeave: (id: string, decision: 'Approved' | 'Declined', note?: string) => Promise<void>;
  busyId: string | null;
}

const LEAVE_FILTERS: ('All' | LeaveStatus)[] = ['All', 'Pending', 'Approved', 'Declined'];

export function LeaveView({
  employees,
  leaveRequests,
  showRequestModal,
  onCloseRequestModal,
  onSubmitLeave,
  onReviewLeave,
  busyId,
}: LeaveViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | LeaveStatus>('All');
  const [employeeId, setEmployeeId] = useState(employees[0]?.id || '');
  const [leaveType, setLeaveType] = useState<LeaveType>('Paid Time Off');
  const [startDate, setStartDate] = useState('2026-12-18');
  const [endDate, setEndDate] = useState('2026-12-19');
  const [hours, setHours] = useState('16');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    return leaveRequests.filter((r) => statusFilter === 'All' || r.status === statusFilter);
  }, [leaveRequests, statusFilter]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmitLeave({
        employeeId: employeeId || employees[0]?.id || '',
        type: leaveType,
        startDate,
        endDate,
        hours: Number(hours) || 8,
        reason,
      });
      setReason('');
      onCloseRequestModal();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Segmented status filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {LEAVE_FILTERS.map((f) => {
            const count =
              f === 'All'
                ? leaveRequests.length
                : leaveRequests.filter((r) => r.status === f).length;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  statusFilter === f
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {f} ({count})
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Approved PTO or Sick Leave automatically deducts hours from the employee&apos;s accrual balance.
        </p>
      </div>

      {/* Leave Requests Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Leave Type</th>
                <th className="py-3 px-4">Dates</th>
                <th className="py-3 px-4 text-right">Hours</th>
                <th className="py-3 px-4">Remaining PTO</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                    No leave requests match the selected status filter.
                  </td>
                </tr>
              ) : (
                filtered.map((req) => {
                  const emp = employees.find((e) => e.id === req.employeeId);
                  const isBusy = busyId === req.id;

                  return (
                    <tr key={req.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-4">
                        {emp ? (
                          <div className="flex items-center gap-3">
                            <EmployeeAvatar name={emp.name} avatarUrl={emp.avatarUrl} size="sm" />
                            <div>
                              <div className="font-medium text-slate-900 dark:text-slate-100">{emp.name}</div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">{emp.department}</div>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500">Unknown Employee</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-xs font-medium text-slate-900 dark:text-slate-100">{req.type}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 max-w-xs truncate">
                          {req.reason}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {req.startDate} → {req.endDate}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-900 dark:text-slate-100 tabular-nums">
                        {req.hours}h
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {emp ? `${emp.ptoBalanceHours}h` : '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusLabel status={req.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {req.status === 'Pending' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onReviewLeave(req.id, 'Declined')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Decline</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onReviewLeave(req.id, 'Approved')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Approve</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            {req.reviewedBy ? `By ${req.reviewedBy}` : 'Reviewed'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Request Time Off Modal */}
      {showRequestModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Request time off"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                Submit Time Off Request
              </h2>
              <button
                type="button"
                onClick={onCloseRequestModal}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Employee
                </label>
                <select
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.ptoBalanceHours}h PTO available)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Leave Type
                  </label>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as LeaveType)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Paid Time Off">Paid Time Off</option>
                    <option value="Sick Leave">Sick Leave</option>
                    <option value="Parental Leave">Parental Leave</option>
                    <option value="Bereavement">Bereavement</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Total Hours
                  </label>
                  <input
                    type="number"
                    min={4}
                    max={480}
                    step={4}
                    required
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Reason / Coverage Note
                </label>
                <textarea
                  rows={2}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Optional coverage handoff notes..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onCloseRequestModal}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
