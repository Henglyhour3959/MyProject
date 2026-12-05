import { Check, Download, Plus } from 'lucide-react';
import { useState } from 'react';
import type { Employee, PayrollRun } from '../types/hr';
import { EmployeeAvatar } from './EmployeeAvatar';
import { StatusLabel } from './StatusLabel';

interface PayrollViewProps {
  employees: Employee[];
  payrollRuns: PayrollRun[];
  onUpdateBonus: (runId: string, employeeId: string, bonus: number) => Promise<void>;
  onDisburse: (runId: string) => Promise<void>;
  onCreateNextRun: () => Promise<void>;
}

function formatCurrency(val: number): string {
  return val.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function PayrollView({
  employees,
  payrollRuns,
  onUpdateBonus,
  onDisburse,
  onCreateNextRun,
}: PayrollViewProps) {
  const [selectedRunId, setSelectedRunId] = useState(payrollRuns[0]?.id || '');
  const [editingBonusEmpId, setEditingBonusEmpId] = useState<string | null>(null);
  const [bonusInput, setBonusInput] = useState('');
  const [disbursing, setDisbursing] = useState(false);
  const [creatingNext, setCreatingNext] = useState(false);

  const activeRun =
    payrollRuns.find((r) => r.id === selectedRunId) || payrollRuns[0];

  if (!activeRun) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">No payroll runs configured</p>
        <button
          type="button"
          onClick={onCreateNextRun}
          className="mt-4 px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800"
        >
          Prepare Pay Run
        </button>
      </div>
    );
  }

  function handleExportCsv() {
    if (!activeRun) return;
    const headers = ['Employee Code', 'Employee Name', 'Department', 'Hours', 'Base Gross', 'Bonus', 'Taxes Withheld', 'Benefits', 'Net Pay'];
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
    const parsed = Number(bonusInput);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      await onUpdateBonus(activeRun.id, employeeId, parsed);
    }
    setEditingBonusEmpId(null);
  }

  async function handleDisburseClick() {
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

  return (
    <div className="space-y-6">
      {/* Period Selector & Actions */}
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

      {/* 4-column Summary Strip */}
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

      {/* Payroll Ledger Table */}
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
  );
}
