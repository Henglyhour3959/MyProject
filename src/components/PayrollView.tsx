import { Check, Download, Plus, Receipt, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  Department,
  Employee,
  ExpenseCategory,
  ExpenseClaim,
  ExpenseStatus,
  PayrollRun,
} from '../types/hr';
import { EmployeeAvatar } from './EmployeeAvatar';
import { StatusLabel } from './StatusLabel';

interface PayrollViewProps {
  employees: Employee[];
  payrollRuns: PayrollRun[];
  expenses: ExpenseClaim[];
  onUpdateBonus: (runId: string, employeeId: string, bonus: number) => Promise<void>;
  onDisburse: (runId: string) => Promise<void>;
  onCreateNextRun: () => Promise<void>;
  onSubmitExpense: (payload: {
    employeeId: string;
    category: ExpenseCategory;
    merchant: string;
    amount: number;
    date: string;
    notes: string;
  }) => Promise<void>;
  onReviewExpense: (id: string, status: ExpenseStatus) => Promise<void>;
}

type PayrollSubTab = 'runs' | 'analytics' | 'expenses';

const DEPARTMENTS: Department[] = [
  'Engineering',
  'Product',
  'Design',
  'Finance',
  'People & HR',
  'Operations',
];

function formatCurrency(val: number): string {
  return val.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatWholeCurrency(val: number): string {
  return val.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}

export function PayrollView({
  employees,
  payrollRuns,
  expenses,
  onUpdateBonus,
  onDisburse,
  onCreateNextRun,
  onSubmitExpense,
  onReviewExpense,
}: PayrollViewProps) {
  const [subTab, setSubTab] = useState<PayrollSubTab>('runs');
  const [selectedRunId, setSelectedRunId] = useState(payrollRuns[0]?.id || '');
  const [editingBonusEmpId, setEditingBonusEmpId] = useState<string | null>(null);
  const [bonusInput, setBonusInput] = useState('');
  const [disbursing, setDisbursing] = useState(false);
  const [creatingNext, setCreatingNext] = useState(false);

  // Expense modal state
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expEmpId, setExpEmpId] = useState(employees[0]?.id || '');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Travel');
  const [expMerchant, setExpMerchant] = useState('');
  const [expAmount, setExpAmount] = useState('125.00');
  const [expDate, setExpDate] = useState('2026-12-05');
  const [expNotes, setExpNotes] = useState('');
  const [savingExp, setSavingExp] = useState(false);

  const activeRun =
    payrollRuns.find((r) => r.id === selectedRunId) || payrollRuns[0];

  // Compensation analytics
  const compStats = useMemo(() => {
    const salaries = employees.map((e) => e.baseSalaryAnnual).sort((a, b) => a - b);
    const totalAnnual = salaries.reduce((a, b) => a + b, 0);
    const mean = salaries.length > 0 ? totalAnnual / salaries.length : 0;
    const median =
      salaries.length > 0 ? salaries[Math.floor(salaries.length / 2)] : 0;

    const byDept = DEPARTMENTS.map((dept) => {
      const members = employees.filter((e) => e.department === dept);
      const deptTotal = members.reduce((a, m) => a + m.baseSalaryAnnual, 0);
      const avg = members.length > 0 ? deptTotal / members.length : 0;
      const min = members.length > 0 ? Math.min(...members.map((m) => m.baseSalaryAnnual)) : 0;
      const max = members.length > 0 ? Math.max(...members.map((m) => m.baseSalaryAnnual)) : 0;
      return { dept, count: members.length, deptTotal, avg, min, max };
    }).sort((a, b) => b.deptTotal - a.deptTotal);

    const maxDeptTotal = Math.max(1, ...byDept.map((d) => d.deptTotal));

    return { totalAnnual, mean, median, byDept, maxDeptTotal };
  }, [employees]);

  function handleExportCsv() {
    if (!activeRun) return;
    const headers = [
      'Employee Code',
      'Employee Name',
      'Department',
      'Hours',
      'Base Gross',
      'Bonus',
      'Taxes Withheld',
      'Benefits',
      'Net Pay',
    ];
    const rows = activeRun.items.map((item) => {
      const emp = employees.find((e) => e.id === item.employeeId);
      return [
        emp?.employeeCode || '',
        `"${emp?.name || 'Unknown'}"`,
        `"${emp?.department || ''}"`,
        item.hoursWorked,
        item.grossPay.toFixed(2),
        item.bonus.toFixed(2),
        item.taxWithheld.toFixed(2),
        item.benefitsDeduction.toFixed(2),
        item.netPay.toFixed(2),
      ].join(',');
    });
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `harbor-payroll-${activeRun.payDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function commitBonus(employeeId: string) {
    if (!activeRun) return;
    const parsed = Number(bonusInput);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      await onUpdateBonus(activeRun.id, employeeId, parsed);
    }
    setEditingBonusEmpId(null);
  }

  async function handleDisburseClick() {
    if (!activeRun) return;
    setDisbursing(true);
    try {
      await onDisburse(activeRun.id);
    } finally {
      setDisbursing(false);
    }
  }

  async function handlePrepareNext() {
    setCreatingNext(true);
    try {
      await onCreateNextRun();
    } finally {
      setCreatingNext(false);
    }
  }

  async function handleCreateExpense(e: React.FormEvent) {
    e.preventDefault();
    setSavingExp(true);
    try {
      await onSubmitExpense({
        employeeId: expEmpId || employees[0]?.id || '',
        category: expCategory,
        merchant: expMerchant,
        amount: Number(expAmount) || 0,
        date: expDate,
        notes: expNotes,
      });
      setExpMerchant('');
      setExpNotes('');
      setShowExpenseModal(false);
    } finally {
      setSavingExp(false);
    }
  }

  const pendingExpCount = expenses.filter((e) => e.status === 'Pending').length;
  const pendingExpTotal = expenses
    .filter((e) => e.status === 'Pending')
    .reduce((acc, e) => acc + e.amount, 0);

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('runs')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'runs'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Pay Runs & Ledger
          </button>
          <button
            type="button"
            onClick={() => setSubTab('analytics')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'analytics'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Compensation Analytics
          </button>
          <button
            type="button"
            onClick={() => setSubTab('expenses')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'expenses'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Expense Claims ({pendingExpCount} pending)
          </button>
        </div>

        {subTab === 'expenses' && (
          <button
            type="button"
            onClick={() => setShowExpenseModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Submit Expense</span>
          </button>
        )}
      </div>

      {/* Sub-tab 1: Pay Runs */}
      {subTab === 'runs' && (
        <>
          {!activeRun ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">No payroll runs configured</p>
              <button
                type="button"
                onClick={handlePrepareNext}
                className="mt-4 px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800"
              >
                Prepare Pay Run
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                    {payrollRuns.map((run) => (
                      <button
                        key={run.id}
                        type="button"
                        onClick={() => setSelectedRunId(run.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                          activeRun.id === run.id
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {run.periodLabel}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={creatingNext}
                    onClick={handlePrepareNext}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{creatingNext ? 'Preparing...' : 'New Pay Cycle'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download CSV</span>
                  </button>

                  {activeRun.status !== 'Disbursed' && (
                    <button
                      type="button"
                      disabled={disbursing}
                      onClick={handleDisburseClick}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{disbursing ? 'Disbursing...' : 'Approve & Disburse'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Run Status</span>
                    <StatusLabel status={activeRun.status} />
                  </div>
                  <div className="mt-2 text-lg font-display font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                    Pay date {activeRun.payDate}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Gross Earnings</div>
                  <div className="mt-2 text-2xl font-display font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                    {formatCurrency(activeRun.totalGross)}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Taxes & Benefits</div>
                  <div className="mt-2 text-2xl font-display font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                    {formatCurrency(activeRun.totalTaxes + activeRun.totalBenefits)}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Net Disbursement</div>
                  <div className="mt-2 text-2xl font-display font-bold text-blue-700 dark:text-blue-400 font-mono tabular-nums">
                    {formatCurrency(activeRun.totalNet)}
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                      Payroll Ledger · {activeRun.periodLabel}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {activeRun.status === 'Disbursed'
                        ? `ACH disbursement completed on ${activeRun.disbursedAt?.slice(0, 10) || activeRun.payDate}`
                        : 'Click any Bonus amount to add spot bonuses or adjustments prior to approval.'}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {activeRun.items.length} payees
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                        <th className="py-3 px-4">Employee</th>
                        <th className="py-3 px-4 text-right">Hours</th>
                        <th className="py-3 px-4 text-right">Base Gross</th>
                        <th className="py-3 px-4 text-right">Bonus</th>
                        <th className="py-3 px-4 text-right">Taxes</th>
                        <th className="py-3 px-4 text-right">Benefits</th>
                        <th className="py-3 px-4 text-right">Net Pay</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                      {activeRun.items.map((item) => {
                        const emp = employees.find((e) => e.id === item.employeeId);
                        const isEditingBonus = editingBonusEmpId === item.employeeId;

                        return (
                          <tr key={item.employeeId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                            <td className="py-3 px-4">
                              {emp ? (
                                <div className="flex items-center gap-3">
                                  <EmployeeAvatar name={emp.name} avatarUrl={emp.avatarUrl} size="sm" />
                                  <div>
                                    <div className="font-medium text-slate-900 dark:text-slate-100">{emp.name}</div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400">
                                      {emp.department} · {emp.paySchedule}
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-500">{item.employeeId}</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                              {item.hoursWorked}h
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-xs text-slate-900 dark:text-slate-100 tabular-nums">
                              {formatCurrency(item.grossPay)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                              {activeRun.status === 'Disbursed' ? (
                                <span className="text-slate-600 dark:text-slate-300">{formatCurrency(item.bonus)}</span>
                              ) : isEditingBonus ? (
                                <div className="inline-flex items-center gap-1 justify-end">
                                  <input
                                    type="number"
                                    min={0}
                                    step={100}
                                    autoFocus
                                    value={bonusInput}
                                    onChange={(e) => setBonusInput(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') commitBonus(item.employeeId);
                                      if (e.key === 'Escape') setEditingBonusEmpId(null);
                                    }}
                                    className="w-24 px-2 py-1 text-right text-xs font-mono rounded border border-blue-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => commitBonus(item.employeeId)}
                                    className="px-2 py-1 text-xs font-sans font-medium bg-blue-700 text-white rounded"
                                  >
                                    Save
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingBonusEmpId(item.employeeId);
                                    setBonusInput(String(item.bonus));
                                  }}
                                  className="text-blue-700 dark:text-blue-400 hover:underline font-mono tabular-nums"
                                >
                                  {formatCurrency(item.bonus)}
                                </button>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                              -{formatCurrency(item.taxWithheld)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                              -{formatCurrency(item.benefitsDeduction)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                              {formatCurrency(item.netPay)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Sub-tab 2: Compensation Analytics */}
      {subTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Annualized Base Payroll</div>
              <div className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {formatWholeCurrency(compStats.totalAnnual)}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {formatWholeCurrency(compStats.totalAnnual / 12)} monthly run-rate
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Mean Base Salary</div>
              <div className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {formatWholeCurrency(compStats.mean)}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Across {employees.length} active team members
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Median Base Salary</div>
              <div className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {formatWholeCurrency(compStats.median)}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                50th percentile annual base
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                Department Compensation Bands
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Annualized base salary spend, averages, and min/max spread per department
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4 text-right">Headcount</th>
                    <th className="py-3 px-4 text-right">Avg Salary</th>
                    <th className="py-3 px-4 text-right">Band Spread</th>
                    <th className="py-3 px-4 w-56">Share of Payroll</th>
                    <th className="py-3 px-4 text-right">Annual Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {compStats.byDept.map((row) => (
                    <tr key={row.dept}>
                      <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                        {row.dept}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        {row.count}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100">
                        {formatWholeCurrency(row.avg)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {row.count > 0
                          ? `${formatWholeCurrency(row.min)} – ${formatWholeCurrency(row.max)}`
                          : '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-700 dark:bg-blue-500 rounded-full"
                            style={{
                              width: `${Math.round((row.deptTotal / compStats.maxDeptTotal) * 100)}%`,
                            }}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatWholeCurrency(row.deptTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 3: Expense Claims */}
      {subTab === 'expenses' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Pending Claims</div>
              <div className="mt-1 text-2xl font-display font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400">
                {formatCurrency(pendingExpTotal)}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Approved / Queued</div>
              <div className="mt-1 text-2xl font-display font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {formatCurrency(
                  expenses
                    .filter((e) => e.status === 'Approved')
                    .reduce((a, b) => a + b.amount, 0)
                )}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Reimbursed YTD</div>
              <div className="mt-1 text-2xl font-display font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatCurrency(
                  expenses
                    .filter((e) => e.status === 'Reimbursed')
                    .reduce((a, b) => a + b.amount, 0)
                )}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-4">Merchant & Notes</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {expenses.map((claim) => {
                    const emp = employees.find((e) => e.id === claim.employeeId);
                    return (
                      <tr key={claim.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3.5 px-4">
                          {emp ? (
                            <div className="flex items-center gap-3">
                              <EmployeeAvatar name={emp.name} avatarUrl={emp.avatarUrl} size="sm" />
                              <span className="font-medium text-slate-900 dark:text-slate-100">{emp.name}</span>
                            </div>
                          ) : (
                            <span>Unknown</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-xs text-slate-900 dark:text-slate-100">
                            {claim.merchant}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 max-w-xs truncate">
                            {claim.notes}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                          {claim.category}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {claim.date}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {formatCurrency(claim.amount)}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusLabel status={claim.status} />
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {claim.status === 'Pending' ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onReviewExpense(claim.id, 'Declined')}
                                className="px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                Decline
                              </button>
                              <button
                                type="button"
                                onClick={() => onReviewExpense(claim.id, 'Approved')}
                                className="px-2.5 py-1 text-xs font-medium rounded-md bg-blue-700 text-white hover:bg-blue-800"
                              >
                                Approve
                              </button>
                            </div>
                          ) : claim.status === 'Approved' ? (
                            <button
                              type="button"
                              onClick={() => onReviewExpense(claim.id, 'Reimbursed')}
                              className="px-2.5 py-1 text-xs font-medium rounded-md bg-emerald-700 text-white hover:bg-emerald-800"
                            >
                              Mark Reimbursed
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400 dark:text-slate-500">
                              {claim.reviewedBy ? `By ${claim.reviewedBy}` : 'Closed'}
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
        </div>
      )}

      {/* Submit Expense Modal */}
      {showExpenseModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Submit expense claim"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                  Submit Expense Claim
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowExpenseModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateExpense} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Employee
                </label>
                <select
                  value={expEmpId}
                  onChange={(e) => setExpEmpId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} ({e.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Travel">Travel</option>
                    <option value="Home Office">Home Office</option>
                    <option value="Software">Software</option>
                    <option value="Team Meals">Team Meals</option>
                    <option value="Training">Training</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Amount (USD)
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    required
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Merchant
                  </label>
                  <input
                    type="text"
                    required
                    value={expMerchant}
                    onChange={(e) => setExpMerchant(e.target.value)}
                    placeholder="e.g. Delta Air Lines"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Purchase Date
                  </label>
                  <input
                    type="date"
                    required
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Business Justification
                </label>
                <textarea
                  rows={2}
                  required
                  value={expNotes}
                  onChange={(e) => setExpNotes(e.target.value)}
                  placeholder="Receipt description..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingExp}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {savingExp ? 'Submitting...' : 'Submit Claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
