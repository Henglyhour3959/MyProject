import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Department, Employee } from '../types/hr';
import { EmployeeAvatar } from './EmployeeAvatar';
import { StatusLabel } from './StatusLabel';

interface OrgChartViewProps {
  employees: Employee[];
  onSelectEmployee: (employee: Employee) => void;
}

interface OrgNodeProps {
  employee: Employee;
  allEmployees: Employee[];
  onSelectEmployee: (employee: Employee) => void;
  highlightedIds: Set<string>;
  hasFilter: boolean;
  collapsedIds: Set<string>;
  onToggleCollapse: (id: string) => void;
  depth?: number;
}

function OrgNode({
  employee,
  allEmployees,
  onSelectEmployee,
  highlightedIds,
  hasFilter,
  collapsedIds,
  onToggleCollapse,
  depth = 0,
}: OrgNodeProps) {
  const directReports = allEmployees.filter((e) => e.managerId === employee.id);
  const isCollapsed = collapsedIds.has(employee.id);
  const isHighlighted = !hasFilter || highlightedIds.has(employee.id);

  return (
    <div className={depth > 0 ? 'pl-6 sm:pl-10 border-l border-slate-200 dark:border-slate-800 ml-5 mt-3' : ''}>
      <div className="flex items-start gap-2">
        {directReports.length > 0 ? (
          <button
            type="button"
            onClick={() => onToggleCollapse(employee.id)}
            aria-label={isCollapsed ? `Expand ${employee.name} team` : `Collapse ${employee.name} team`}
            className="mt-4 p-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 shrink-0"
          >
            {isCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        ) : (
          <div className="w-6 shrink-0" aria-hidden="true" />
        )}

        <button
          type="button"
          onClick={() => onSelectEmployee(employee)}
          className={`w-full max-w-xl text-left bg-white dark:bg-slate-900 border rounded-xl p-4 transition-all flex items-center justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
            isHighlighted
              ? hasFilter
                ? 'border-blue-600 dark:border-blue-500 ring-1 ring-blue-600/30'
                : 'border-slate-200 dark:border-slate-800 hover:border-blue-600/60 dark:hover:border-blue-500/60'
              : 'border-slate-200 dark:border-slate-800 opacity-45'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <EmployeeAvatar name={employee.name} avatarUrl={employee.avatarUrl} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {employee.name}
                </span>
                <span className="text-xs font-mono text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                  {employee.employeeCode}
                </span>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
                {employee.title}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                <span>{employee.department}</span>
                <span aria-hidden="true">·</span>
                <span>{employee.location}</span>
                {directReports.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums font-medium text-slate-700 dark:text-slate-300">
                      {directReports.length} direct {directReports.length === 1 ? 'report' : 'reports'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
          <StatusLabel status={employee.status} />
        </button>
      </div>

      {directReports.length > 0 && !isCollapsed && (
        <div className="space-y-3">
          {directReports.map((child) => (
            <OrgNode
              key={child.id}
              employee={child}
              allEmployees={allEmployees}
              onSelectEmployee={onSelectEmployee}
              highlightedIds={highlightedIds}
              hasFilter={hasFilter}
              collapsedIds={collapsedIds}
              onToggleCollapse={onToggleCollapse}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

const DEPARTMENTS: ('All' | Department)[] = [
  'All',
  'Engineering',
  'People & HR',
  'Product',
  'Design',
  'Operations',
  'Finance',
];

export function OrgChartView({ employees, onSelectEmployee }: OrgChartViewProps) {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<'All' | Department>('All');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());

  const roots = employees.filter(
    (e) => !e.managerId || !employees.some((m) => m.id === e.managerId)
  );

  const managerIds = useMemo(() => {
    const set = new Set<string>();
    for (const emp of employees) {
      if (emp.managerId) set.add(emp.managerId);
    }
    return set;
  }, [employees]);

  const avgSpan = managerIds.size > 0
    ? (employees.filter((e) => e.managerId !== null).length / managerIds.size).toFixed(1)
    : '0';

  const hasFilter = search.trim().length > 0 || deptFilter !== 'All';

  const highlightedIds = useMemo(() => {
    const q = search.trim().toLowerCase();
    const set = new Set<string>();
    for (const emp of employees) {
      const deptMatch = deptFilter === 'All' || emp.department === deptFilter;
      const queryMatch =
        !q ||
        emp.name.toLowerCase().includes(q) ||
        emp.title.toLowerCase().includes(q);
      if (deptMatch && queryMatch) set.add(emp.id);
    }
    return set;
  }, [employees, search, deptFilter]);

  function toggleCollapse(id: string) {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="space-y-6">
      {/* Span of control summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Org Headcount</div>
          <div className="mt-1 text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {employees.length}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">People Managers</div>
          <div className="mt-1 text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {managerIds.size}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Avg Span of Control</div>
          <div className="mt-1 text-2xl font-display font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {avgSpan}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Departments</div>
          <div className="mt-1 text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {new Set(employees.map((e) => e.department)).size}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
              Reporting Hierarchy
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Expand or collapse reporting trees, highlight departments, or click any person to edit.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Highlight person or title..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value as 'All' | Department)}
              aria-label="Highlight department"
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d === 'All' ? 'All Departments' : d}
                </option>
              ))}
            </select>

            {collapsedIds.size > 0 && (
              <button
                type="button"
                onClick={() => setCollapsedIds(new Set())}
                className="px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
              >
                Expand all
              </button>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {roots.map((root) => (
            <OrgNode
              key={root.id}
              employee={root}
              allEmployees={employees}
              onSelectEmployee={onSelectEmployee}
              highlightedIds={highlightedIds}
              hasFilter={hasFilter}
              collapsedIds={collapsedIds}
              onToggleCollapse={toggleCollapse}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
