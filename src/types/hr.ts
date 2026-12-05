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

export type TimesheetStatus = 'Open' | 'Submitted' | 'Approved';

export interface TimesheetEntry {
  id: string;
  employeeId: string;
  weekLabel: string;
  dailyHours: [number, number, number, number, number]; // Mon-Fri
  overtimeHours: number;
  status: TimesheetStatus;
  submittedAt?: string;
  approvedBy?: string;
}

export interface CompanyHoliday {
  id: string;
  name: string;
  date: string;
  region: string;
  paid: boolean;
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

export type ExpenseCategory = 'Travel' | 'Home Office' | 'Software' | 'Team Meals' | 'Training';
export type ExpenseStatus = 'Pending' | 'Approved' | 'Reimbursed' | 'Declined';

export interface ExpenseClaim {
  id: string;
  employeeId: string;
  category: ExpenseCategory;
  merchant: string;
  amount: number;
  date: string;
  notes: string;
  status: ExpenseStatus;
  reviewedBy?: string;
}

export interface BenefitPlan {
  id: string;
  name: string;
  category: 'Medical' | 'Dental' | 'Vision' | 'Retirement' | 'Wellness';
  carrier: string;
  employerContributionMonthly: number;
  employeeCostMonthly: number;
  description: string;
  enrolledEmployeeIds: string[];
}

export type AssetCondition = 'Excellent' | 'Good' | 'Needs Service';
export type AssetStatus = 'Assigned' | 'In Stock' | 'Retired';

export interface HardwareAsset {
  id: string;
  assetTag: string;
  name: string;
  category: 'Laptop' | 'Monitor' | 'Security Key' | 'Mobile';
  serialNumber: string;
  assignedToId: string | null;
  assignedDate?: string;
  condition: AssetCondition;
  status: AssetStatus;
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

export interface Announcement {
  id: string;
  title: string;
  body: string;
  author: string;
  category: 'Policy' | 'Milestone' | 'Payroll' | 'General';
  postedAt: string;
}

export interface ActivityItem {
  id: string;
  category: 'directory' | 'leave' | 'payroll' | 'recruiting' | 'review' | 'benefits' | 'expenses';
  summary: string;
  actor: string;
  timestamp: string;
}

export interface HRWorkspaceState {
  companyName: string;
  currentUserId: string;
  employees: Employee[];
  leaveRequests: LeaveRequest[];
  timesheets: TimesheetEntry[];
  holidays: CompanyHoliday[];
  payrollRuns: PayrollRun[];
  expenses: ExpenseClaim[];
  benefitPlans: BenefitPlan[];
  assets: HardwareAsset[];
  requisitions: JobRequisition[];
  candidates: Candidate[];
  reviews: PerformanceReview[];
  policies: HRPolicy[];
  announcements: Announcement[];
  activities: ActivityItem[];
}
