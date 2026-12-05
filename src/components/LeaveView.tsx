import { Calendar, Check, Clock, Plus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  CompanyHoliday,
  Employee,
  LeaveRequest,
  LeaveStatus,
  LeaveType,
  TimesheetEntry,
} from '../types/hr';
import { EmployeeAvatar } from './EmployeeAvatar';
import { StatusLabel } from './StatusLabel';

interface LeaveViewProps {
  employees: Employee[];
  leaveRequests: LeaveRequest[];
  timesheets: TimesheetEntry[];
  holidays: CompanyHoliday[];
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
  onSubmitTimesheet: (payload: {
    employeeId: string;
    weekLabel: string;
    dailyHours: [number, number, number, number, number];
  }) => Promise<void>;
  onApproveTimesheet: (id: string) => Promise<void>;
  onAddHoliday: (payload: { name: string; date: string; region: string }) => Promise<void>;
  busyId: string | null;
}

type TimeSubTab = 'requests' | 'calendar' | 'timesheets' | 'holidays';
const LEAVE_FILTERS: ('All' | LeaveStatus)[] = ['All', 'Pending', 'Approved', 'Declined'];

// Generate 14-day window starting Dec 7, 2026
function buildCalendarDays(): { iso: string; dayNum: string; weekday: string; isWeekend: boolean }[] {
  const days: { iso: string; dayNum: string; weekday: string; isWeekend: boolean }[] = [];
  const start = new Date('2026-12-07T12:00:00Z');
  for (let i = 0; i < 14; i++) {
    const d = new Date(start.getTime() + i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const dayOfWeek = d.getUTCDay();
    days.push({
      iso,
      dayNum: String(d.getUTCDate()),
      weekday: d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
    });
  }
  return days;
}

export function LeaveView({
  employees,
  leaveRequests,
  timesheets,
  holidays,
  showRequestModal,
  onCloseRequestModal,
  onSubmitLeave,
  onReviewLeave,
  onSubmitTimesheet,
  onApproveTimesheet,
  onAddHoliday,
  busyId,
}: LeaveViewProps) {
  const [subTab, setSubTab] = useState<TimeSubTab>('requests');
  const [statusFilter, setStatusFilter] = useState<'All' | LeaveStatus>('All');

  // Leave request modal state
  const [employeeId, setEmployeeId] = useState(employees[0]?.id || '');
  const [leaveType, setLeaveType] = useState<LeaveType>('Paid Time Off');
  const [startDate, setStartDate] = useState('2026-12-18');
  const [endDate, setEndDate] = useState('2026-12-19');
  const [hours, setHours] = useState('16');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Timesheet modal state
  const [showTimesheetModal, setShowTimesheetModal] = useState(false);
  const [tsEmpId, setTsEmpId] = useState(employees[1]?.id || employees[0]?.id || '');
  const [tsWeek, setTsWeek] = useState('Dec 7 – Dec 11, 2026');
  const [tsHours, setTsHours] = useState<[string, string, string, string, string]>(['8', '8', '8', '8', '8']);
  const [savingTs, setSavingTs] = useState(false);

  // Holiday form state
  const [holName, setHolName] = useState('');
  const [holDate, setHolDate] = useState('2027-02-15');
  const [holRegion, setHolRegion] = useState('All US & Remote');
  const [savingHol, setSavingHol] = useState(false);

  const calendarDays = useMemo(() => buildCalendarDays(), []);

  const filtered = useMemo(() => {
    return leaveRequests.filter((r) => statusFilter === 'All' || r.status === statusFilter);
  }, [leaveRequests, statusFilter]);

  async function handleSubmitLeave(e: React.FormEvent) {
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

  async function handleCreateTimesheet(e: React.FormEvent) {
    e.preventDefault();
    setSavingTs(true);
    try {
      await onSubmitTimesheet({
        employeeId: tsEmpId,
        weekLabel: tsWeek,
        dailyHours: tsHours.map((h) => Number(h) || 0) as [number, number, number, number, number],
      });
      setShowTimesheetModal(false);
    } finally {
      setSavingTs(false);
    }
  }

  async function handleCreateHoliday(e: React.FormEvent) {
    e.preventDefault();
    setSavingHol(true);
    try {
      await onAddHoliday({ name: holName, date: holDate, region: holRegion });
      setHolName('');
    } finally {
      setSavingHol(false);
    }
  }

  const submittedTsCount = timesheets.filter((t) => t.status === 'Submitted').length;

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setSubTab('requests')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'requests'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Leave Requests ({leaveRequests.filter((r) => r.status === 'Pending').length} pending)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('calendar')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'calendar'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            14-Day Team Calendar
          </button>
          <button
            type="button"
            onClick={() => setSubTab('timesheets')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'timesheets'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Weekly Timesheets ({submittedTsCount} due)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('holidays')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'holidays'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Holidays ({holidays.length})
          </button>
        </div>

        {subTab === 'timesheets' && (
          <button
            type="button"
            onClick={() => setShowTimesheetModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Log Timesheet</span>
          </button>
        )}
      </div>

      {/* Sub-tab 1: Leave Requests */}
      {subTab === 'requests' && (
        <div className="space-y-4">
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
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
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
              Approvals automatically deduct hours from employee PTO or Sick Leave balances.
            </p>
          </div>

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
        </div>
      )}

      {/* Sub-tab 2: 14-Day Team Coverage Calendar */}
      {subTab === 'calendar' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                14-Day Coverage Timeline (Dec 7 – Dec 20, 2026)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Spot overlapping absences before approving upcoming requests
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-xs bg-emerald-600 inline-block" />
                <span>Approved Leave</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-xs bg-amber-500 inline-block" />
                <span>Pending Request</span>
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-2.5 px-4 min-w-[200px]">Team Member</th>
                  {calendarDays.map((d) => (
                    <th
                      key={d.iso}
                      className={`py-2 px-1.5 text-center font-mono tabular-nums min-w-[42px] ${
                        d.isWeekend ? 'bg-slate-100/80 dark:bg-slate-800/50 text-slate-400' : ''
                      }`}
                    >
                      <div className="text-[10px] uppercase">{d.weekday}</div>
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">{d.dayNum}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {employees.map((emp) => (
                  <tr key={emp.id}>
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <EmployeeAvatar name={emp.name} avatarUrl={emp.avatarUrl} size="sm" />
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 dark:text-slate-100 truncate">{emp.name}</div>
                          <div className="text-slate-500 dark:text-slate-400 truncate">{emp.department}</div>
                        </div>
                      </div>
                    </td>
                    {calendarDays.map((d) => {
                      const match = leaveRequests.find(
                        (r) =>
                          r.employeeId === emp.id &&
                          r.status !== 'Declined' &&
                          d.iso >= r.startDate &&
                          d.iso <= r.endDate
                      );
                      return (
                        <td
                          key={d.iso}
                          title={match ? `${match.type} (${match.status})` : d.iso}
                          className={`p-1 text-center border-l border-slate-100 dark:border-slate-800/60 ${
                            d.isWeekend ? 'bg-slate-50 dark:bg-slate-950/50' : ''
                          }`}
                        >
                          {!d.isWeekend && match ? (
                            <div
                              className={`h-6 rounded-sm flex items-center justify-center text-[10px] font-medium text-white ${
                                match.status === 'Approved' ? 'bg-emerald-600' : 'bg-amber-500'
                              }`}
                            >
                              {match.type === 'Sick Leave' ? 'S' : match.type === 'Parental Leave' ? 'PL' : 'PTO'}
                            </div>
                          ) : null}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-tab 3: Weekly Timesheets */}
      {subTab === 'timesheets' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                Weekly Attendance & Timesheets
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Daily regular hours (Mon–Fri) and overtime tracking prior to payroll export
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {timesheets.length} entries
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Week</th>
                  <th className="py-3 px-3 text-right">Mon</th>
                  <th className="py-3 px-3 text-right">Tue</th>
                  <th className="py-3 px-3 text-right">Wed</th>
                  <th className="py-3 px-3 text-right">Thu</th>
                  <th className="py-3 px-3 text-right">Fri</th>
                  <th className="py-3 px-4 text-right">Total / OT</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {timesheets.map((ts) => {
                  const emp = employees.find((e) => e.id === ts.employeeId);
                  const total = ts.dailyHours.reduce((acc, h) => acc + h, 0);
                  return (
                    <tr key={ts.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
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
                          <span>Unknown</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {ts.weekLabel}
                      </td>
                      {ts.dailyHours.map((h, i) => (
                        <td
                          key={i}
                          className="py-3.5 px-3 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums"
                        >
                          {h.toFixed(1)}
                        </td>
                      ))}
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{total.toFixed(1)}h</span>
                        {ts.overtimeHours > 0 && (
                          <span className="ml-1.5 text-amber-700 dark:text-amber-400">
                            (+{ts.overtimeHours}h OT)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusLabel status={ts.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {ts.status === 'Submitted' ? (
                          <button
                            type="button"
                            disabled={busyId === ts.id}
                            onClick={() => onApproveTimesheet(ts.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Approve</span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            {ts.approvedBy ? `By ${ts.approvedBy}` : 'Approved'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-tab 4: Company Holidays */}
      {subTab === 'holidays' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                Observed Company Holidays
              </h2>
            </div>
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {holidays.map((hol) => (
                <li key={hol.id} className="px-5 py-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{hol.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {hol.region} · {hol.paid ? 'Paid Holiday' : 'Floating'}
                    </div>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                    {hol.date}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h3 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
              Add Company Holiday
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
              Holidays are excluded from employee PTO hour deductions.
            </p>
            <form onSubmit={handleCreateHoliday} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Holiday Name
                </label>
                <input
                  type="text"
                  required
                  value={holName}
                  onChange={(e) => setHolName(e.target.value)}
                  placeholder="e.g. Presidents' Day"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={holDate}
                    onChange={(e) => setHolDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Region Scope
                  </label>
                  <input
                    type="text"
                    required
                    value={holRegion}
                    onChange={(e) => setHolRegion(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingHol}
                className="w-full px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {savingHol ? 'Adding...' : 'Add Observed Holiday'}
              </button>
            </form>
          </div>
        </div>
      )}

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

            <form onSubmit={handleSubmitLeave} className="p-6 space-y-4">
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

      {/* Log Weekly Timesheet Modal */}
      {showTimesheetModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Log weekly timesheet"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                  Log Weekly Timesheet
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowTimesheetModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTimesheet} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Employee
                </label>
                <select
                  value={tsEmpId}
                  onChange={(e) => setTsEmpId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.department})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Week Period
                </label>
                <input
                  type="text"
                  required
                  value={tsWeek}
                  onChange={(e) => setTsWeek(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Daily Hours (Mon – Fri)
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const).map((day, idx) => (
                    <div key={day}>
                      <span className="block text-[11px] text-slate-500 mb-1 text-center">{day}</span>
                      <input
                        type="number"
                        min={0}
                        max={16}
                        step={0.5}
                        required
                        value={tsHours[idx]}
                        onChange={(e) => {
                          const next = [...tsHours] as [string, string, string, string, string];
                          next[idx] = e.target.value;
                          setTsHours(next);
                        }}
                        className="w-full px-2 py-1.5 text-center text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowTimesheetModal(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTs}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {savingTs ? 'Submitting...' : 'Submit Timesheet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
