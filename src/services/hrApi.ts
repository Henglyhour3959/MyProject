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
} from '../types/hr';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export const hrApi = {
  getState: () => request<HRWorkspaceState>('/api/hr/state'),

  resetState: () =>
    request<HRWorkspaceState>('/api/hr/reset', {
      method: 'POST',
    }),

  createEmployee: (payload: {
    name: string;
    email: string;
    phone?: string;
    title: string;
    department: Department;
    location: string;
    employmentType: EmploymentType;
    baseSalaryAnnual: number;
    managerId?: string | null;
    startDate?: string;
  }) =>
    request<HRWorkspaceState>('/api/hr/employees', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateEmployee: (id: string, payload: Partial<Employee> & { toggleTaskId?: string }) =>
    request<HRWorkspaceState>(`/api/hr/employees/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  postAnnouncement: (payload: {
    title: string;
    body: string;
    category: Announcement['category'];
  }) =>
    request<HRWorkspaceState>('/api/hr/announcements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitLeave: (payload: {
    employeeId: string;
    type: LeaveType;
    startDate: string;
    endDate: string;
    hours: number;
    reason: string;
  }) =>
    request<HRWorkspaceState>('/api/hr/leave', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  reviewLeave: (id: string, decision: 'Approved' | 'Declined', reviewNote?: string) =>
    request<HRWorkspaceState>(`/api/hr/leave/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, reviewNote }),
    }),

  submitTimesheet: (payload: {
    employeeId: string;
    weekLabel: string;
    dailyHours: [number, number, number, number, number];
  }) =>
    request<HRWorkspaceState>('/api/hr/timesheets', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  approveTimesheet: (id: string) =>
    request<HRWorkspaceState>(`/api/hr/timesheets/${id}/approve`, {
      method: 'POST',
    }),

  addHoliday: (payload: { name: string; date: string; region: string }) =>
    request<HRWorkspaceState>('/api/hr/holidays', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updatePayrollBonus: (runId: string, employeeId: string, bonus: number) =>
    request<HRWorkspaceState>(`/api/hr/payroll/${runId}/bonus`, {
      method: 'PATCH',
      body: JSON.stringify({ employeeId, bonus }),
    }),

  disbursePayroll: (runId: string) =>
    request<HRWorkspaceState>(`/api/hr/payroll/${runId}/disburse`, {
      method: 'POST',
    }),

  createNextPayroll: () =>
    request<HRWorkspaceState>('/api/hr/payroll/create-next', {
      method: 'POST',
    }),

  submitExpense: (payload: {
    employeeId: string;
    category: ExpenseCategory;
    merchant: string;
    amount: number;
    date: string;
    notes: string;
  }) =>
    request<HRWorkspaceState>('/api/hr/expenses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  reviewExpense: (id: string, status: ExpenseStatus) =>
    request<HRWorkspaceState>(`/api/hr/expenses/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    }),

  toggleBenefitEnrollment: (planId: string, employeeId: string) =>
    request<HRWorkspaceState>(`/api/hr/benefits/${planId}/toggle`, {
      method: 'POST',
      body: JSON.stringify({ employeeId }),
    }),

  createAsset: (payload: {
    name: string;
    category: HardwareAsset['category'];
    serialNumber: string;
    assignedToId: string | null;
  }) =>
    request<HRWorkspaceState>('/api/hr/assets', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  assignAsset: (id: string, assignedToId: string | null) =>
    request<HRWorkspaceState>(`/api/hr/assets/${id}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ assignedToId }),
    }),

  createRequisition: (payload: {
    title: string;
    department: Department;
    location: string;
    salaryBand: string;
    employmentType: EmploymentType;
  }) =>
    request<HRWorkspaceState>('/api/hr/requisitions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  addCandidate: (payload: {
    requisitionId: string;
    name: string;
    email: string;
    source: string;
    expectedSalary: number;
    interviewerNotes: string;
  }) =>
    request<HRWorkspaceState>('/api/hr/candidates', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateCandidateStage: (id: string, stage: CandidateStage, convertToEmployee = false) =>
    request<HRWorkspaceState>(`/api/hr/candidates/${id}/stage`, {
      method: 'PATCH',
      body: JSON.stringify({ stage, convertToEmployee }),
    }),

  updateReview: (
    id: string,
    payload: { status?: ReviewStatus; rating?: number | null; summary?: string; goalsProgress?: number }
  ) =>
    request<HRWorkspaceState>(`/api/hr/reviews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  acknowledgePolicy: (id: string) =>
    request<HRWorkspaceState>(`/api/hr/policies/${id}/acknowledge`, {
      method: 'POST',
    }),
};
