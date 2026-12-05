import type { Employee } from '../types/hr';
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
  depth?: number;
}

function OrgNode({ employee, allEmployees, onSelectEmployee, depth = 0 }: OrgNodeProps) {
  const directReports = allEmployees.filter((e) => e.managerId === employee.id);

  return (
    <div className={depth > 0 ? 'pl-6 sm:pl-10 border-l border-slate-200 dark:border-slate-800 ml-5 mt-3' : ''}>
      <button
        type="button"
        onClick={() => onSelectEmployee(employee)}
        className="w-full max-w-xl text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 hover:border-blue-600/60 dark:hover:border-blue-500/60 transition-colors flex items-center justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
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

      {directReports.length > 0 && (
        <div className="space-y-3">
          {directReports.map((child) => (
            <OrgNode
              key={child.id}
              employee={child}
              allEmployees={allEmployees}
              onSelectEmployee={onSelectEmployee}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function OrgChartView({ employees, onSelectEmployee }: OrgChartViewProps) {
  const roots = employees.filter(
    (e) => !e.managerId || !employees.some((m) => m.id === e.managerId)
  );

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
          Reporting Hierarchy
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Click any team member to inspect profile details, compensation, or reassign reporting manager.
        </p>

        <div className="mt-6 space-y-6">
          {roots.map((root) => (
            <OrgNode
              key={root.id}
              employee={root}
              allEmployees={employees}
              onSelectEmployee={onSelectEmployee}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
