import {
  Briefcase,
  CalendarOff,
  ClipboardCheck,
  CreditCard,
  LayoutDashboard,
  Menu,
  Moon,
  Network,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { BenefitsAssetsView } from './components/BenefitsAssetsView';
import { CommandPalette } from './components/CommandPalette';
import { DirectoryView } from './components/DirectoryView';
import { EmployeeAvatar } from './components/EmployeeAvatar';
import { EmployeeDrawer } from './components/EmployeeDrawer';
import { LeaveView } from './components/LeaveView';
import { OrgChartView } from './components/OrgChartView';
import { OverviewView } from './components/OverviewView';
import { PayrollView } from './components/PayrollView';
import { RecruitingView } from './components/RecruitingView';
import { ReviewsPoliciesView } from './components/ReviewsPoliciesView';
import { hrApi } from './services/hrApi';
import type {
  Announcement,
  CandidateStage,
  Department,
  Employee,
  EmploymentType,
  ExpenseCategory,
  ExpenseStatus,
  HRWorkspaceState,
  HardwareAsset,
  LeaveType,
  ReviewStatus,
} from './types/hr';

type NavTab =
  | 'overview'
  | 'directory'
  | 'org'
  | 'leave'
  | 'payroll'
  | 'benefits'
  | 'recruiting'
  | 'reviews';

const TAB_TITLES: Record<NavTab, string> = {
  overview: 'Overview',
  directory: 'People Directory',
  org: 'Org Chart',
  leave: 'Time & Attendance',
  payroll: 'Payroll & Expenses',
  benefits: 'Benefits & Assets',
  recruiting: 'Recruiting & Onboarding',
  reviews: 'Reviews & Policies',
};

export default function App() {
  const [state, setState] = useState<HRWorkspaceState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [showAddEmployeeModal, setShowAddEmployeeModal] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; kind: 'success' | 'error' } | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('harbor-theme') === 'dark';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('harbor-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const showToast = useCallback((message: string, kind: 'success' | 'error' = 'success') => {
    setToast({ message, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await hrApi.getState();
      setState(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load HR workspace');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  async function runMutation(
    action: () => Promise<HRWorkspaceState>,
    successMsg: string,
    idForBusy?: string
  ) {
    if (idForBusy) setBusyId(idForBusy);
    try {
      const next = await action();
      setState(next);
      showToast(successMsg, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    } finally {
      if (idForBusy) setBusyId(null);
    }
  }

  function handlePrimaryAction() {
    if (activeTab === 'leave') {
      setShowLeaveModal(true);
      return;
    }
    if (activeTab === 'recruiting') {
      setShowRoleModal(true);
      return;
    }
    if (activeTab === 'payroll') {
      runMutation(() => hrApi.createNextPayroll(), 'Prepared new upcoming payroll cycle');
      return;
    }
    setActiveTab('directory');
    setShowAddEmployeeModal(true);
  }

  function getPrimaryActionLabel(): string {
    if (activeTab === 'leave') return 'Request Time Off';
    if (activeTab === 'recruiting') return 'Open Requisition';
    if (activeTab === 'payroll') return 'Prepare Pay Run';
    return 'Add Employee';
  }

  const currentUser = state?.employees.find((e) => e.id === state.currentUserId) || null;
  const selectedEmployee =
    state?.employees.find((e) => e.id === selectedEmployeeId) || null;
  const pendingLeaveCount =
    state?.leaveRequests.filter((r) => r.status === 'Pending').length || 0;
  const pendingExpCount =
    state?.expenses.filter((e) => e.status === 'Pending').length || 0;

  const navItems: { id: NavTab; label: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'directory', label: 'Directory', icon: Users, count: state?.employees.length },
    { id: 'org', label: 'Org Chart', icon: Network },
    { id: 'leave', label: 'Time & Attendance', icon: CalendarOff, count: pendingLeaveCount || undefined },
    { id: 'payroll', label: 'Payroll & Expenses', icon: CreditCard, count: pendingExpCount || undefined },
    { id: 'benefits', label: 'Benefits & Assets', icon: ShieldCheck },
    { id: 'recruiting', label: 'Recruiting', icon: Briefcase },
    { id: 'reviews', label: 'Reviews & Policies', icon: ClipboardCheck },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6 text-blue-700 dark:text-blue-500 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="7" height="18" rx="1.5" />
            <rect x="14" y="3" width="7" height="18" rx="1.5" />
            <line x1="10" y1="12" x2="14" y2="12" />
          </svg>
          <span className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
            Harbor
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Quick Search Trigger */}
      <div className="px-3 pt-3">
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 flex items-center justify-between gap-2 transition-colors"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Quick search...</span>
          </span>
          <kbd className="font-mono text-[10px] text-slate-400 dark:text-slate-500">⌘K</kbd>
        </button>
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium flex items-center justify-between gap-2 transition-colors whitespace-nowrap ${
                active
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.count !== undefined && (
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        {currentUser && (
          <button
            type="button"
            onClick={() => setSelectedEmployeeId(currentUser.id)}
            className="w-full flex items-center gap-3 text-left rounded-lg p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <EmployeeAvatar
              name={currentUser.name}
              avatarUrl={currentUser.avatarUrl}
              size="sm"
            />
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                {currentUser.name}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {currentUser.title}
              </div>
            </div>
          </button>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{darkMode ? 'Light' : 'Dark'}</span>
          </button>

          <button
            type="button"
            onClick={() => runMutation(() => hrApi.resetState(), 'Reset workspace to initial roster')}
            title="Reset demo workspace"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract */}
        <header className="h-16 px-4 sm:px-8 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
                {state?.companyName || 'Northwind Systems'}
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
                {TAB_TITLES[activeTab]}
              </h1>
            </nav>
          </div>

          <button
            type="button"
            onClick={handlePrimaryAction}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{getPrimaryActionLabel()}</span>
          </button>
        </header>

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg border text-xs font-medium shadow-sm ${
              toast.kind === 'error'
                ? 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
            }`}
          >
            {toast.message}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-[1360px] w-full mx-auto">
          {loading ? (
            <div className="space-y-6" aria-busy="true" aria-label="Loading HR workspace">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-24 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
                  />
                ))}
              </div>
              <div className="h-80 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
            </div>
          ) : error || !state ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
              <p className="text-sm font-medium text-red-700 dark:text-red-400">
                {error || 'Failed to load workspace data.'}
              </p>
              <button
                type="button"
                onClick={loadWorkspace}
                className="mt-4 px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800"
              >
                Retry Connection
              </button>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewView
                  state={state}
                  onSelectEmployee={(emp) => setSelectedEmployeeId(emp.id)}
                  onReviewLeave={(id, decision) =>
                    runMutation(
                      () => hrApi.reviewLeave(id, decision),
                      `Leave request ${decision.toLowerCase()}`,
                      id
                    )
                  }
                  onPostAnnouncement={(payload: {
                    title: string;
                    body: string;
                    category: Announcement['category'];
                  }) =>
                    runMutation(
                      () => hrApi.postAnnouncement(payload),
                      'Published company announcement'
                    )
                  }
                  onNavigate={(tab) => setActiveTab(tab)}
                  busyId={busyId}
                />
              )}

              {activeTab === 'directory' && (
                <DirectoryView
                  employees={state.employees}
                  onSelectEmployee={(emp) => setSelectedEmployeeId(emp.id)}
                  showAddModal={showAddEmployeeModal}
                  onCloseAddModal={() => setShowAddEmployeeModal(false)}
                  onCreateEmployee={(payload: {
                    name: string;
                    email: string;
                    phone: string;
                    title: string;
                    department: Department;
                    location: string;
                    employmentType: EmploymentType;
                    baseSalaryAnnual: number;
                    managerId: string | null;
                    startDate: string;
                  }) =>
                    runMutation(
                      () => hrApi.createEmployee(payload),
                      `Added ${payload.name} to employee directory`
                    )
                  }
                />
              )}

              {activeTab === 'org' && (
                <OrgChartView
                  employees={state.employees}
                  onSelectEmployee={(emp) => setSelectedEmployeeId(emp.id)}
                />
              )}

              {activeTab === 'leave' && (
                <LeaveView
                  employees={state.employees}
                  leaveRequests={state.leaveRequests}
                  timesheets={state.timesheets}
                  holidays={state.holidays}
                  showRequestModal={showLeaveModal}
                  onCloseRequestModal={() => setShowLeaveModal(false)}
                  onSubmitLeave={(payload: {
                    employeeId: string;
                    type: LeaveType;
                    startDate: string;
                    endDate: string;
                    hours: number;
                    reason: string;
                  }) =>
                    runMutation(
                      () => hrApi.submitLeave(payload),
                      'Time-off request submitted for approval'
                    )
                  }
                  onReviewLeave={(id, decision, note) =>
                    runMutation(
                      () => hrApi.reviewLeave(id, decision, note),
                      `Leave request ${decision.toLowerCase()}`,
                      id
                    )
                  }
                  onSubmitTimesheet={(payload) =>
                    runMutation(
                      () => hrApi.submitTimesheet(payload),
                      'Weekly timesheet submitted'
                    )
                  }
                  onApproveTimesheet={(id) =>
                    runMutation(
                      () => hrApi.approveTimesheet(id),
                      'Approved weekly timesheet',
                      id
                    )
                  }
                  onAddHoliday={(payload) =>
                    runMutation(
                      () => hrApi.addHoliday(payload),
                      `Added observed holiday: ${payload.name}`
                    )
                  }
                  busyId={busyId}
                />
              )}

              {activeTab === 'payroll' && (
                <PayrollView
                  employees={state.employees}
                  payrollRuns={state.payrollRuns}
                  expenses={state.expenses}
                  onUpdateBonus={(runId, employeeId, bonus) =>
                    runMutation(
                      () => hrApi.updatePayrollBonus(runId, employeeId, bonus),
                      'Updated spot bonus and recalculated withholdings'
                    )
                  }
                  onDisburse={(runId) =>
                    runMutation(
                      () => hrApi.disbursePayroll(runId),
                      'Payroll approved and queued for ACH disbursement'
                    )
                  }
                  onCreateNextRun={() =>
                    runMutation(
                      () => hrApi.createNextPayroll(),
                      'Prepared next semi-monthly payroll draft'
                    )
                  }
                  onSubmitExpense={(payload: {
                    employeeId: string;
                    category: ExpenseCategory;
                    merchant: string;
                    amount: number;
                    date: string;
                    notes: string;
                  }) =>
                    runMutation(
                      () => hrApi.submitExpense(payload),
                      'Expense reimbursement claim submitted'
                    )
                  }
                  onReviewExpense={(id, status: ExpenseStatus) =>
                    runMutation(
                      () => hrApi.reviewExpense(id, status),
                      `Expense claim marked ${status.toLowerCase()}`
                    )
                  }
                />
              )}

              {activeTab === 'benefits' && (
                <BenefitsAssetsView
                  employees={state.employees}
                  benefitPlans={state.benefitPlans}
                  assets={state.assets}
                  onToggleBenefit={(planId, employeeId) =>
                    runMutation(
                      () => hrApi.toggleBenefitEnrollment(planId, employeeId),
                      'Updated benefit plan enrollment'
                    )
                  }
                  onCreateAsset={(payload: {
                    name: string;
                    category: HardwareAsset['category'];
                    serialNumber: string;
                    assignedToId: string | null;
                  }) =>
                    runMutation(
                      () => hrApi.createAsset(payload),
                      `Registered ${payload.name} in IT asset inventory`
                    )
                  }
                  onAssignAsset={(assetId, assignedToId) =>
                    runMutation(
                      () => hrApi.assignAsset(assetId, assignedToId),
                      assignedToId ? 'Assigned equipment to employee' : 'Returned equipment to stock'
                    )
                  }
                />
              )}

              {activeTab === 'recruiting' && (
                <RecruitingView
                  employees={state.employees}
                  requisitions={state.requisitions}
                  candidates={state.candidates}
                  showNewRoleModal={showRoleModal}
                  onCloseNewRoleModal={() => setShowRoleModal(false)}
                  onCreateRequisition={(payload) =>
                    runMutation(
                      () => hrApi.createRequisition(payload),
                      `Published requisition: ${payload.title}`
                    )
                  }
                  onAddCandidate={(payload) =>
                    runMutation(
                      () => hrApi.addCandidate(payload),
                      `Added candidate ${payload.name}`
                    )
                  }
                  onMoveCandidate={(id, stage: CandidateStage, convertToEmployee = false) =>
                    runMutation(
                      () => hrApi.updateCandidateStage(id, stage, convertToEmployee),
                      convertToEmployee
                        ? 'Converted hired candidate into Onboarding employee'
                        : `Moved candidate to ${stage}`
                    )
                  }
                />
              )}

              {activeTab === 'reviews' && (
                <ReviewsPoliciesView
                  currentUserId={state.currentUserId}
                  employees={state.employees}
                  reviews={state.reviews}
                  policies={state.policies}
                  onUpdateReview={(
                    id,
                    payload: {
                      status?: ReviewStatus;
                      rating?: number | null;
                      summary?: string;
                      goalsProgress?: number;
                    }
                  ) =>
                    runMutation(
                      () => hrApi.updateReview(id, payload),
                      'Saved performance evaluation'
                    )
                  }
                  onAcknowledgePolicy={(id) =>
                    runMutation(
                      () => hrApi.acknowledgePolicy(id),
                      'Policy acknowledgment recorded'
                    )
                  }
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Employee Profile Slide-over Drawer */}
      <EmployeeDrawer
        employee={selectedEmployee}
        allEmployees={state?.employees || []}
        benefitPlans={state?.benefitPlans || []}
        assets={state?.assets || []}
        onClose={() => setSelectedEmployeeId(null)}
        onUpdate={(id, payload: Partial<Employee> & { toggleTaskId?: string }) =>
          runMutation(
            () => hrApi.updateEmployee(id, payload),
            payload.toggleTaskId ? 'Updated onboarding checklist' : 'Updated employee profile'
          )
        }
      />

      {/* Quick Command Search Palette */}
      <CommandPalette
        open={commandOpen}
        state={state}
        onClose={() => setCommandOpen(false)}
        onNavigate={(tab) => setActiveTab(tab)}
        onSelectEmployee={(emp) => setSelectedEmployeeId(emp.id)}
        onOpenAddEmployee={() => {
          setActiveTab('directory');
          setShowAddEmployeeModal(true);
        }}
        onOpenRequestLeave={() => {
          setActiveTab('leave');
          setShowLeaveModal(true);
        }}
      />
    </div>
  );
}
