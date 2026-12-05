export type Department =
  | 'People & HR'
  | 'Engineering'
  | 'Product'
  | 'Design'
  | 'Operations'
  | 'Finance';

export type EmploymentType = 'Full-Time' | 'Part-Time' | 'Contractor';
export type EmployeeStatus = 'Active' | 'On Leave' | 'Onboarding' | 'Offboarding';

export interface OnboardingTask {
  id: string;
  label: string;
  completed: boolean;
  owner: string;
}

export interface Employee {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  phone: string;
  title: string;
  department: Department;
  location: string;
  employmentType: EmploymentType;
  status: EmployeeStatus;
  startDate: string;
  managerId: string | null;
  avatarUrl?: string;
  baseSalaryAnnual: number;
  paySchedule: 'Semi-Monthly' | 'Monthly';
  ptoBalanceHours: number;
  sickBalanceHours: number;
  emergencyContact: {
    name: string;
    relation: string;
    phone: string;
  };
  onboardingTasks: OnboardingTask[];
}

export type LeaveType = 'Paid Time Off' | 'Sick Leave' | 'Parental Leave' | 'Bereavement';
export type LeaveStatus = 'Pending' | 'Approved' | 'Declined';

export interface LeaveRequest {
  id: string;
  employeeId: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  hours: number;
  reason: string;
  status: LeaveStatus;
  submittedAt: string;
  reviewedBy?: string;
  reviewNote?: string;
}

export type PayrollStatus = 'Draft' | 'Pending Approval' | 'Disbursed';

export interface PayrollLineItem {
  employeeId: string;
  grossPay: number;
  bonus: number;
  taxWithheld: number;
  benefitsDeduction: number;
  netPay: number;
  hoursWorked: number;
}

export interface PayrollRun {
  id: string;
  periodLabel: string;
  payDate: string;
  status: PayrollStatus;
  totalGross: number;
  totalTaxes: number;
  totalBenefits: number;
  totalNet: number;
  disbursedAt?: string;
  items: PayrollLineItem[];
}

export type CandidateStage = 'Applied' | 'Screening' | 'Panel Interview' | 'Offer' | 'Hired';

export interface JobRequisition {
  id: string;
  title: string;
  department: Department;
  location: string;
  employmentType: EmploymentType;
  salaryBand: string;
  hiringManagerId: string;
  status: 'Open' | 'Paused' | 'Filled';
  openedDate: string;
}

export interface Candidate {
  id: string;
  requisitionId: string;
  name: string;
  email: string;
  source: string;
  stage: CandidateStage;
  appliedDate: string;
  expectedSalary: number;
  interviewerNotes: string;
  rating: number;
}

export type ReviewStatus = 'Not Started' | 'Self-Review Done' | 'Manager Review Due' | 'Completed';

export interface PerformanceReview {
  id: string;
  employeeId: string;
  reviewerId: string;
  cycleName: string;
  status: ReviewStatus;
  rating: number | null;
  summary: string;
  goalsProgress: number;
  updatedAt: string;
}

export interface HRPolicy {
  id: string;
  title: string;
  category: 'Workplace' | 'Benefits' | 'Security' | 'Compliance';
  version: string;
  effectiveDate: string;
  summary: string;
  acknowledgedByIds: string[];
}

export interface ActivityItem {
  id: string;
  category: 'directory' | 'leave' | 'payroll' | 'recruiting' | 'review';
  summary: string;
  actor: string;
  timestamp: string;
}

export interface HRWorkspaceState {
  companyName: string;
  currentUserId: string;
  employees: Employee[];
  leaveRequests: LeaveRequest[];
  payrollRuns: PayrollRun[];
  requisitions: JobRequisition[];
  candidates: Candidate[];
  reviews: PerformanceReview[];
  policies: HRPolicy[];
  activities: ActivityItem[];
}
