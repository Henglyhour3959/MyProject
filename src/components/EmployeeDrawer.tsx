import { CheckSquare, Laptop, ShieldCheck, Square, X } from 'lucide-react';
import { useState } from 'react';
import type { BenefitPlan, Department, Employee, EmployeeStatus, HardwareAsset } from '../types/hr';
import { EmployeeAvatar } from './EmployeeAvatar';
import { StatusLabel } from './StatusLabel';

interface EmployeeDrawerProps {
  employee: Employee | null;
  allEmployees: Employee[];
  benefitPlans: BenefitPlan[];
  assets: HardwareAsset[];
  onClose: () => void;
  onUpdate: (
    id: string,
    payload: Partial<Employee> & { toggleTaskId?: string }
  ) => Promise<void>;
}

const DEPARTMENTS: Department[] = [
  'People & HR',
  'Engineering',
  'Product',
  'Design',
  'Operations',
  'Finance',
];

const STATUSES: EmployeeStatus[] = ['Active', 'On Leave', 'Onboarding', 'Offboarding'];

export function EmployeeDrawer({
  employee,
  allEmployees,
  benefitPlans,
  assets,
  onClose,
  onUpdate,
}: EmployeeDrawerProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState<Department>('Engineering');
  const [location, setLocation] = useState('');
  const [status, setStatus] = useState<EmployeeStatus>('Active');
  const [salary, setSalary] = useState('');
  const [managerId, setManagerId] = useState<string>('');

  if (!employee) return null;

  const manager = employee.managerId
    ? allEmployees.find((e) => e.id === employee.managerId)
    : null;
  const directReports = allEmployees.filter((e) => e.managerId === employee.id);
  const assignedAssets = assets.filter((a) => a.assignedToId === employee.id);
  const enrolledBenefits = benefitPlans.filter((b) =>
    b.enrolledEmployeeIds.includes(employee.id)
  );

  function startEdit() {
    if (!employee) return;
    setTitle(employee.title);
    setDepartment(employee.department);
    setLocation(employee.location);
    setStatus(employee.status);
    setSalary(String(employee.baseSalaryAnnual));
    setManagerId(employee.managerId || '');
    setEditing(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!employee) return;
    setSaving(true);
    try {
      await onUpdate(employee.id, {
        title,
        department,
        location,
        status,
        baseSalaryAnnual: Number(salary) || employee.baseSalaryAnnual,
        managerId: managerId || null,
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`${employee.name} profile`}
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full overflow-y-auto flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div className="flex items-center gap-3 min-w-0">
            <EmployeeAvatar name={employee.name} avatarUrl={employee.avatarUrl} size="md" />
            <div className="min-w-0">
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
                {employee.name}
              </h2>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {employee.employeeCode} · {employee.employmentType}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile drawer"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          <div className="flex items-center justify-between gap-4">
            <StatusLabel status={employee.status} />
            {!editing && (
              <button
                type="button"
                onClick={startEdit}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                Edit Profile
              </button>
            )}
          </div>

          {editing ? (
            <form onSubmit={handleSave} className="space-y-4 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Job Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Department
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value as Department)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as EmployeeStatus)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Annual Base Salary (USD)
                  </label>
                  <input
                    type="number"
                    min={30000}
                    step={1000}
                    required
                    value={salary}
                    onChange={(e) => setSalary(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Reporting Manager
                </label>
                <select
                  value={managerId}
                  onChange={(e) => setManagerId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="">Executive / Top Level</option>
                  {allEmployees
                    .filter((e) => e.id !== employee.id)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.title})
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          ) : (
            <dl className="grid grid-cols-2 gap-4 border-t border-b border-slate-200 dark:border-slate-800 py-4 text-xs">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Role</dt>
                <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">{employee.title}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Department</dt>
                <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">{employee.department}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Work Email</dt>
                <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100 truncate">{employee.email}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Phone</dt>
                <dd className="mt-1 font-mono tabular-nums text-slate-900 dark:text-slate-100">{employee.phone}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Location</dt>
                <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">{employee.location}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Start Date</dt>
                <dd className="mt-1 font-mono tabular-nums text-slate-900 dark:text-slate-100">{employee.startDate}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Manager</dt>
                <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {manager ? manager.name : 'Executive Board'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Direct Reports</dt>
                <dd className="mt-1 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {directReports.length}
                </dd>
              </div>
            </dl>
          )}

          {/* Compensation & Balances */}
          <section className="space-y-3">
            <h3 className="text-xs font-display font-semibold text-slate-500 dark:text-slate-400">
              Compensation & Leave Balances
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-3">
                <div className="text-xs text-slate-500 dark:text-slate-400">Annual Base</div>
                <div className="mt-1 text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  ${employee.baseSalaryAnnual.toLocaleString('en-US')}
                </div>
              </div>
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-3">
                <div className="text-xs text-slate-500 dark:text-slate-400">PTO Balance</div>
                <div className="mt-1 text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {employee.ptoBalanceHours}h
                </div>
              </div>
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-3">
                <div className="text-xs text-slate-500 dark:text-slate-400">Sick Balance</div>
                <div className="mt-1 text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {employee.sickBalanceHours}h
                </div>
              </div>
            </div>
          </section>

          {/* Enrolled Benefits */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-display font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Enrolled Benefit Plans ({enrolledBenefits.length})</span>
            </h3>
            {enrolledBenefits.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No benefit elections recorded.</p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                {enrolledBenefits.map((plan) => (
                  <li key={plan.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-medium text-slate-800 dark:text-slate-200">{plan.name}</div>
                      <div className="text-slate-500 dark:text-slate-400">{plan.category} · {plan.carrier}</div>
                    </div>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      ${plan.employeeCostMonthly}/mo
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Assigned IT Assets */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-display font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Laptop className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Assigned Equipment ({assignedAssets.length})</span>
            </h3>
            {assignedAssets.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No hardware assets currently assigned.</p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                {assignedAssets.map((asset) => (
                  <li key={asset.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-medium text-slate-800 dark:text-slate-200">{asset.name}</div>
                      <div className="font-mono text-slate-500 dark:text-slate-400">
                        {asset.assetTag} · S/N {asset.serialNumber}
                      </div>
                    </div>
                    <span className="text-slate-500 dark:text-slate-400">{asset.condition}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Onboarding Checklist */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-display font-semibold text-slate-500 dark:text-slate-400">
              Onboarding & Compliance Checklist
            </h3>
            <ul className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
              {employee.onboardingTasks.map((task) => (
                <li key={task.id}>
                  <button
                    type="button"
                    onClick={() => onUpdate(employee.id, { toggleTaskId: task.id })}
                    className="w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <span className="flex items-center gap-2.5 text-xs text-slate-800 dark:text-slate-200">
                      {task.completed ? (
                        <CheckSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400 shrink-0" />
                      )}
                      <span className={task.completed ? 'line-through text-slate-400 dark:text-slate-500' : ''}>
                        {task.label}
                      </span>
                    </span>
                    <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0">{task.owner}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* Emergency Contact */}
          <section className="space-y-1.5 border-t border-slate-200 dark:border-slate-800 pt-4">
            <h3 className="text-xs font-display font-semibold text-slate-500 dark:text-slate-400">
              Emergency Contact
            </h3>
            <p className="text-xs text-slate-700 dark:text-slate-300">
              {employee.emergencyContact.name} · {employee.emergencyContact.relation} ·{' '}
              <span className="font-mono tabular-nums">{employee.emergencyContact.phone}</span>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
