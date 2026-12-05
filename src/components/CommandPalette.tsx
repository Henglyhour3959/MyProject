import { ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Employee, HRWorkspaceState } from '../types/hr';

interface CommandPaletteProps {
  open: boolean;
  state: HRWorkspaceState | null;
  onClose: () => void;
  onNavigate: (
    tab:
      | 'overview'
      | 'directory'
      | 'org'
      | 'leave'
      | 'payroll'
      | 'benefits'
      | 'recruiting'
      | 'reviews'
  ) => void;
  onSelectEmployee: (emp: Employee) => void;
  onOpenAddEmployee: () => void;
  onOpenRequestLeave: () => void;
}

export function CommandPalette({
  open,
  state,
  onClose,
  onNavigate,
  onSelectEmployee,
  onOpenAddEmployee,
  onOpenRequestLeave,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const results = useMemo(() => {
    if (!state) return { employees: [], actions: [], jobs: [] };
    const q = query.trim().toLowerCase();

    const actions = [
      { id: 'act-add-emp', label: 'Add New Employee', group: 'Quick Action', run: onOpenAddEmployee },
      { id: 'act-req-leave', label: 'Submit Time Off Request', group: 'Quick Action', run: onOpenRequestLeave },
      { id: 'nav-overview', label: 'Go to Overview Dashboard', group: 'Navigation', run: () => onNavigate('overview') },
      { id: 'nav-directory', label: 'Go to People Directory', group: 'Navigation', run: () => onNavigate('directory') },
      { id: 'nav-org', label: 'Go to Org Chart', group: 'Navigation', run: () => onNavigate('org') },
      { id: 'nav-leave', label: 'Go to Time & Attendance', group: 'Navigation', run: () => onNavigate('leave') },
      { id: 'nav-payroll', label: 'Go to Payroll & Expenses', group: 'Navigation', run: () => onNavigate('payroll') },
      { id: 'nav-benefits', label: 'Go to Benefits & IT Assets', group: 'Navigation', run: () => onNavigate('benefits') },
      { id: 'nav-recruiting', label: 'Go to Recruiting & Onboarding', group: 'Navigation', run: () => onNavigate('recruiting') },
      { id: 'nav-reviews', label: 'Go to Reviews & Policies', group: 'Navigation', run: () => onNavigate('reviews') },
    ].filter((a) => !q || a.label.toLowerCase().includes(q));

    const employees = state.employees
      .filter(
        (e) =>
          !q ||
          e.name.toLowerCase().includes(q) ||
          e.title.toLowerCase().includes(q) ||
          e.department.toLowerCase().includes(q) ||
          e.employeeCode.toLowerCase().includes(q)
      )
      .slice(0, 5);

    const jobs = state.requisitions
      .filter((r) => !q || r.title.toLowerCase().includes(q) || r.department.toLowerCase().includes(q))
      .slice(0, 3);

    return { employees, actions: actions.slice(0, 6), jobs };
  }, [state, query, onNavigate, onOpenAddEmployee, onOpenRequestLeave]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-slate-950/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Quick command search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <Search className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
            }}
            placeholder="Search employees, roles, or jump to a section..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {results.employees.length > 0 && (
            <div className="p-2">
              <div className="px-2.5 py-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                People
              </div>
              {results.employees.map((emp) => (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => {
                    onSelectEmployee(emp);
                    onClose();
                  }}
                  className="w-full px-3 py-2 rounded-lg text-left flex items-center justify-between gap-3 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100">{emp.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {emp.title} · {emp.department}
                    </div>
                  </div>
                  <span className="text-xs font-mono text-slate-400 tabular-nums">{emp.employeeCode}</span>
                </button>
              ))}
            </div>
          )}

          {results.jobs.length > 0 && (
            <div className="p-2">
              <div className="px-2.5 py-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                Open Requisitions
              </div>
              {results.jobs.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => {
                    onNavigate('recruiting');
                    onClose();
                  }}
                  className="w-full px-3 py-2 rounded-lg text-left flex items-center justify-between gap-3 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100">{job.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {job.department} · {job.location}
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                </button>
              ))}
            </div>
          )}

          {results.actions.length > 0 && (
            <div className="p-2">
              <div className="px-2.5 py-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                Actions & Navigation
              </div>
              {results.actions.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => {
                    act.run();
                    onClose();
                  }}
                  className="w-full px-3 py-2 rounded-lg text-left flex items-center justify-between gap-3 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-200">{act.label}</span>
                  <span className="text-[11px] text-slate-400">{act.group}</span>
                </button>
              ))}
            </div>
          )}

          {results.employees.length === 0 && results.jobs.length === 0 && results.actions.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No matching people, roles, or actions for &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
