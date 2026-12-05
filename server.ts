import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { INITIAL_HR_STATE } from './src/data/hrSeedData.ts';
import type {
  ActivityItem,
  Announcement,
  CandidateStage,
  Department,
  Employee,
  EmployeeStatus,
  EmploymentType,
  ExpenseCategory,
  ExpenseStatus,
  HRWorkspaceState,
  HardwareAsset,
  LeaveType,
  PayrollRun,
  ReviewStatus,
} from './src/types/hr.ts';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const STATE_FILE = path.join(DATA_DIR, 'hr-state.json');

function cloneSeed(): HRWorkspaceState {
  return JSON.parse(JSON.stringify(INITIAL_HR_STATE)) as HRWorkspaceState;
}

function loadState(): HRWorkspaceState {
  const seed = cloneSeed();
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<HRWorkspaceState>;
      if (parsed && Array.isArray(parsed.employees)) {
        return {
          ...seed,
          ...parsed,
          timesheets: Array.isArray(parsed.timesheets) ? parsed.timesheets : seed.timesheets,
          holidays: Array.isArray(parsed.holidays) ? parsed.holidays : seed.holidays,
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses : seed.expenses,
          benefitPlans: Array.isArray(parsed.benefitPlans) ? parsed.benefitPlans : seed.benefitPlans,
          assets: Array.isArray(parsed.assets) ? parsed.assets : seed.assets,
          announcements: Array.isArray(parsed.announcements) ? parsed.announcements : seed.announcements,
        };
      }
    }
  } catch (err) {
    console.error('Failed to read persisted HR state, falling back to seed:', err);
  }
  return seed;
}

let state: HRWorkspaceState = loadState();

function persistState(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist HR state:', err);
  }
}

function addActivity(
  category: ActivityItem['category'],
  summary: string,
  actor: string
): void {
  state.activities.unshift({
    id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    category,
    summary,
    actor,
    timestamp: new Date().toISOString(),
  });
  state.activities = state.activities.slice(0, 35);
}

function recalculatePayrollTotals(run: PayrollRun): void {
  let totalGross = 0;
  let totalTaxes = 0;
  let totalBenefits = 0;
  let totalNet = 0;
  for (const item of run.items) {
    totalGross += item.grossPay + item.bonus;
    totalTaxes += item.taxWithheld;
    totalBenefits += item.benefitsDeduction;
    totalNet += item.netPay;
  }
  run.totalGross = Number(totalGross.toFixed(2));
  run.totalTaxes = Number(totalTaxes.toFixed(2));
  run.totalBenefits = Number(totalBenefits.toFixed(2));
  run.totalNet = Number(totalNet.toFixed(2));
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/hr/state', (_req, res) => {
    res.json(state);
  });

  app.post('/api/hr/reset', (_req, res) => {
    state = cloneSeed();
    persistState();
    res.json(state);
  });

  // Employees
  app.post('/api/hr/employees', (req, res) => {
    const body = req.body as {
      name?: string;
      email?: string;
      phone?: string;
      title?: string;
      department?: Department;
      location?: string;
      employmentType?: EmploymentType;
      baseSalaryAnnual?: number;
      managerId?: string | null;
      startDate?: string;
    };

    if (!body.name?.trim() || !body.email?.trim() || !body.title?.trim() || !body.department) {
      res.status(400).json({ error: 'Name, email, title, and department are required.' });
      return;
    }

    const nextNum = 95 + state.employees.length;
    const newEmployee: Employee = {
      id: `emp-${Date.now()}`,
      employeeCode: `NW-0${nextNum}`,
      name: body.name.trim(),
      email: body.email.trim().toLowerCase(),
      phone: body.phone?.trim() || '+1 (415) 555-0140',
      title: body.title.trim(),
      department: body.department,
      location: body.location?.trim() || 'Remote (US)',
      employmentType: body.employmentType || 'Full-Time',
      status: 'Onboarding',
      startDate: body.startDate || new Date().toISOString().slice(0, 10),
      managerId: body.managerId ?? 'emp-101',
      baseSalaryAnnual: Number(body.baseSalaryAnnual) || 120000,
      paySchedule: body.employmentType === 'Contractor' ? 'Monthly' : 'Semi-Monthly',
      ptoBalanceHours: body.employmentType === 'Contractor' ? 0 : 120,
      sickBalanceHours: body.employmentType === 'Contractor' ? 0 : 48,
      emergencyContact: {
        name: 'Pending Employee Input',
        relation: 'Unassigned',
        phone: 'Not provided',
      },
      onboardingTasks: [
        { id: `t-${Date.now()}-1`, label: 'Verify I-9 & tax withholding forms', completed: false, owner: 'People Ops' },
        { id: `t-${Date.now()}-2`, label: 'Provision laptop & SSO identity', completed: false, owner: 'IT Security' },
        { id: `t-${Date.now()}-3`, label: 'Benefits enrollment election', completed: false, owner: 'Employee' },
      ],
    };

    state.employees.unshift(newEmployee);
    addActivity('directory', `Added ${newEmployee.name} (${newEmployee.title}) to ${newEmployee.department}`, 'Claire Sato');
    persistState();
    res.status(201).json(state);
  });

  app.patch('/api/hr/employees/:id', (req, res) => {
    const { id } = req.params;
    const emp = state.employees.find((e) => e.id === id);
    if (!emp) {
      res.status(404).json({ error: 'Employee not found.' });
      return;
    }

    const patch = req.body as Partial<Employee> & { toggleTaskId?: string };
    if (patch.toggleTaskId) {
      const task = emp.onboardingTasks.find((t) => t.id === patch.toggleTaskId);
      if (task) {
        task.completed = !task.completed;
        if (emp.status === 'Onboarding' && emp.onboardingTasks.every((t) => t.completed)) {
          emp.status = 'Active';
          addActivity('directory', `${emp.name} completed onboarding and transitioned to Active`, 'Claire Sato');
        }
      }
    }

    if (typeof patch.title === 'string' && patch.title.trim()) emp.title = patch.title.trim();
    if (patch.department) emp.department = patch.department;
    if (typeof patch.location === 'string' && patch.location.trim()) emp.location = patch.location.trim();
    if (patch.status) emp.status = patch.status as EmployeeStatus;
    if (typeof patch.baseSalaryAnnual === 'number' && patch.baseSalaryAnnual > 0) {
      emp.baseSalaryAnnual = patch.baseSalaryAnnual;
    }
    if (patch.managerId !== undefined) emp.managerId = patch.managerId;

    persistState();
    res.json(state);
  });

  // Announcements
  app.post('/api/hr/announcements', (req, res) => {
    const body = req.body as {
      title?: string;
      body?: string;
      category?: Announcement['category'];
    };
    if (!body.title?.trim() || !body.body?.trim()) {
      res.status(400).json({ error: 'Announcement title and message are required.' });
      return;
    }

    const item: Announcement = {
      id: `ann-${Date.now()}`,
      title: body.title.trim(),
      body: body.body.trim(),
      author: 'Claire Sato',
      category: body.category || 'General',
      postedAt: new Date().toISOString(),
    };
    state.announcements.unshift(item);
    addActivity('directory', `Posted announcement: ${item.title}`, 'Claire Sato');
    persistState();
    res.status(201).json(state);
  });

  // Leave Requests
  app.post('/api/hr/leave', (req, res) => {
    const body = req.body as {
      employeeId?: string;
      type?: LeaveType;
      startDate?: string;
      endDate?: string;
      hours?: number;
      reason?: string;
    };

    if (!body.employeeId || !body.type || !body.startDate || !body.endDate) {
      res.status(400).json({ error: 'Employee, leave type, start date, and end date are required.' });
      return;
    }

    const emp = state.employees.find((e) => e.id === body.employeeId);
    if (!emp) {
      res.status(404).json({ error: 'Employee not found.' });
      return;
    }

    const hours = Math.max(4, Number(body.hours) || 8);
    const newReq = {
      id: `lv-${Date.now()}`,
      employeeId: body.employeeId,
      type: body.type,
      startDate: body.startDate,
      endDate: body.endDate,
      hours,
      reason: body.reason?.trim() || 'Personal time off',
      status: 'Pending' as const,
      submittedAt: new Date().toISOString(),
    };

    state.leaveRequests.unshift(newReq);
    addActivity('leave', `${emp.name} submitted ${hours}h ${body.type} (${body.startDate} to ${body.endDate})`, emp.name);
    persistState();
    res.status(201).json(state);
  });

  app.post('/api/hr/leave/:id/review', (req, res) => {
    const { id } = req.params;
    const { decision, reviewNote } = req.body as {
      decision?: 'Approved' | 'Declined';
      reviewNote?: string;
    };

    if (decision !== 'Approved' && decision !== 'Declined') {
      res.status(400).json({ error: 'Decision must be Approved or Declined.' });
      return;
    }

    const reqItem = state.leaveRequests.find((r) => r.id === id);
    if (!reqItem) {
      res.status(404).json({ error: 'Leave request not found.' });
      return;
    }

    if (reqItem.status !== 'Pending') {
      res.status(400).json({ error: 'Leave request has already been reviewed.' });
      return;
    }

    const emp = state.employees.find((e) => e.id === reqItem.employeeId);
    reqItem.status = decision;
    reqItem.reviewedBy = 'Claire Sato';
    if (reviewNote?.trim()) {
      reqItem.reviewNote = reviewNote.trim();
    }

    if (decision === 'Approved' && emp) {
      if (reqItem.type === 'Paid Time Off') {
        emp.ptoBalanceHours = Math.max(0, emp.ptoBalanceHours - reqItem.hours);
      } else if (reqItem.type === 'Sick Leave') {
        emp.sickBalanceHours = Math.max(0, emp.sickBalanceHours - reqItem.hours);
      }
    }

    addActivity(
      'leave',
      `${decision} ${emp ? emp.name : 'employee'}'s ${reqItem.type} request (${reqItem.hours}h)`,
      'Claire Sato'
    );
    persistState();
    res.json(state);
  });

  // Timesheets
  app.post('/api/hr/timesheets', (req, res) => {
    const body = req.body as {
      employeeId?: string;
      weekLabel?: string;
      dailyHours?: [number, number, number, number, number];
    };
    if (!body.employeeId || !Array.isArray(body.dailyHours) || body.dailyHours.length !== 5) {
      res.status(400).json({ error: 'Employee and 5 daily hour entries are required.' });
      return;
    }

    const emp = state.employees.find((e) => e.id === body.employeeId);
    if (!emp) {
      res.status(404).json({ error: 'Employee not found.' });
      return;
    }

    const cleaned = body.dailyHours.map((h) => Math.max(0, Math.min(16, Number(h) || 0))) as [
      number,
      number,
      number,
      number,
      number,
    ];
    const total = cleaned.reduce((acc, h) => acc + h, 0);
    const overtimeHours = Math.max(0, Number((total - 40).toFixed(1)));

    const entry = {
      id: `ts-${Date.now()}`,
      employeeId: body.employeeId,
      weekLabel: body.weekLabel?.trim() || 'Dec 7 – Dec 11, 2026',
      dailyHours: cleaned,
      overtimeHours,
      status: 'Submitted' as const,
      submittedAt: new Date().toISOString(),
    };

    state.timesheets.unshift(entry);
    addActivity('leave', `${emp.name} submitted ${total}h timesheet for ${entry.weekLabel}`, emp.name);
    persistState();
    res.status(201).json(state);
  });

  app.post('/api/hr/timesheets/:id/approve', (req, res) => {
    const { id } = req.params;
    const entry = state.timesheets.find((t) => t.id === id);
    if (!entry) {
      res.status(404).json({ error: 'Timesheet not found.' });
      return;
    }
    entry.status = 'Approved';
    entry.approvedBy = 'Claire Sato';
    const emp = state.employees.find((e) => e.id === entry.employeeId);
    addActivity('leave', `Approved weekly timesheet for ${emp ? emp.name : 'employee'} (${entry.weekLabel})`, 'Claire Sato');
    persistState();
    res.json(state);
  });

  // Holidays
  app.post('/api/hr/holidays', (req, res) => {
    const body = req.body as { name?: string; date?: string; region?: string };
    if (!body.name?.trim() || !body.date) {
      res.status(400).json({ error: 'Holiday name and date are required.' });
      return;
    }
    state.holidays.push({
      id: `hol-${Date.now()}`,
      name: body.name.trim(),
      date: body.date,
      region: body.region?.trim() || 'All US & Remote',
      paid: true,
    });
    state.holidays.sort((a, b) => a.date.localeCompare(b.date));
    addActivity('leave', `Added company holiday: ${body.name.trim()} (${body.date})`, 'Claire Sato');
    persistState();
    res.status(201).json(state);
  });

  // Payroll
  app.patch('/api/hr/payroll/:runId/bonus', (req, res) => {
    const { runId } = req.params;
    const { employeeId, bonus } = req.body as { employeeId?: string; bonus?: number };
    const run = state.payrollRuns.find((r) => r.id === runId);
    if (!run) {
      res.status(404).json({ error: 'Payroll run not found.' });
      return;
    }
    if (run.status === 'Disbursed') {
      res.status(400).json({ error: 'Cannot edit an already disbursed payroll run.' });
      return;
    }

    const item = run.items.find((i) => i.employeeId === employeeId);
    if (!item) {
      res.status(404).json({ error: 'Payroll line item not found.' });
      return;
    }

    const nextBonus = Math.max(0, Number(bonus) || 0);
    item.bonus = nextBonus;
    const emp = state.employees.find((e) => e.id === employeeId);
    const taxRate = emp?.employmentType === 'Contractor' ? 0 : 0.265;
    item.taxWithheld = Number(((item.grossPay + nextBonus) * taxRate).toFixed(2));
    item.netPay = Number((item.grossPay + nextBonus - item.taxWithheld - item.benefitsDeduction).toFixed(2));
    recalculatePayrollTotals(run);

    persistState();
    res.json(state);
  });

  app.post('/api/hr/payroll/:runId/disburse', (req, res) => {
    const { runId } = req.params;
    const run = state.payrollRuns.find((r) => r.id === runId);
    if (!run) {
      res.status(404).json({ error: 'Payroll run not found.' });
      return;
    }
    if (run.status === 'Disbursed') {
      res.status(400).json({ error: 'Payroll run already disbursed.' });
      return;
    }

    run.status = 'Disbursed';
    run.disbursedAt = new Date().toISOString();
    addActivity(
      'payroll',
      `Approved and disbursed ${run.periodLabel} payroll ($${run.totalNet.toLocaleString('en-US', { minimumFractionDigits: 2 })} net)`,
      'Claire Sato'
    );
    persistState();
    res.json(state);
  });

  app.post('/api/hr/payroll/create-next', (_req, res) => {
    const activeEmployees = state.employees.filter((e) => e.status !== 'Offboarding');
    const items = activeEmployees.map((emp) => {
      const periodsPerYear = emp.paySchedule === 'Monthly' ? 12 : 24;
      const grossPay = Number((emp.baseSalaryAnnual / periodsPerYear).toFixed(2));
      const taxRate = emp.employmentType === 'Contractor' ? 0 : 0.265;
      const benefitsDeduction = emp.employmentType === 'Contractor' ? 240 : 440;
      const taxWithheld = Number((grossPay * taxRate).toFixed(2));
      const netPay = Number((grossPay - taxWithheld - benefitsDeduction).toFixed(2));
      return {
        employeeId: emp.id,
        grossPay,
        bonus: 0,
        taxWithheld,
        benefitsDeduction,
        netPay,
        hoursWorked: emp.employmentType === 'Contractor' ? 64 : 80,
      };
    });

    const newRun: PayrollRun = {
      id: `pr-${Date.now()}`,
      periodLabel: 'Dec 16 – Dec 31, 2026',
      payDate: '2026-12-31',
      status: 'Pending Approval',
      totalGross: 0,
      totalTaxes: 0,
      totalBenefits: 0,
      totalNet: 0,
      items,
    };
    recalculatePayrollTotals(newRun);
    state.payrollRuns.unshift(newRun);
    addActivity('payroll', `Prepared upcoming payroll draft for ${newRun.periodLabel}`, 'Claire Sato');
    persistState();
    res.status(201).json(state);
  });

  // Expenses
  app.post('/api/hr/expenses', (req, res) => {
    const body = req.body as {
      employeeId?: string;
      category?: ExpenseCategory;
      merchant?: string;
      amount?: number;
      date?: string;
      notes?: string;
    };
    if (!body.employeeId || !body.merchant?.trim() || !body.amount) {
      res.status(400).json({ error: 'Employee, merchant, and amount are required.' });
      return;
    }

    const emp = state.employees.find((e) => e.id === body.employeeId);
    const claim = {
      id: `exp-${Date.now()}`,
      employeeId: body.employeeId,
      category: body.category || 'Travel',
      merchant: body.merchant.trim(),
      amount: Math.max(1, Number(body.amount)),
      date: body.date || new Date().toISOString().slice(0, 10),
      notes: body.notes?.trim() || 'Business expense reimbursement',
      status: 'Pending' as const,
    };
    state.expenses.unshift(claim);
    addActivity(
      'expenses',
      `${emp ? emp.name : 'Employee'} submitted $${claim.amount.toFixed(2)} expense (${claim.merchant})`,
      emp ? emp.name : 'Claire Sato'
    );
    persistState();
    res.status(201).json(state);
  });

  app.post('/api/hr/expenses/:id/review', (req, res) => {
    const { id } = req.params;
    const { status } = req.body as { status?: ExpenseStatus };
    const claim = state.expenses.find((c) => c.id === id);
    if (!claim) {
      res.status(404).json({ error: 'Expense claim not found.' });
      return;
    }
    if (!status) {
      res.status(400).json({ error: 'Target status is required.' });
      return;
    }
    claim.status = status;
    claim.reviewedBy = 'Claire Sato';
    const emp = state.employees.find((e) => e.id === claim.employeeId);
    addActivity(
      'expenses',
      `Marked ${emp ? emp.name : 'employee'}'s $${claim.amount.toFixed(2)} claim as ${status}`,
      'Claire Sato'
    );
    persistState();
    res.json(state);
  });

  // Benefit Plans
  app.post('/api/hr/benefits/:planId/toggle', (req, res) => {
    const { planId } = req.params;
    const { employeeId } = req.body as { employeeId?: string };
    const plan = state.benefitPlans.find((p) => p.id === planId);
    if (!plan || !employeeId) {
      res.status(404).json({ error: 'Plan or employee not found.' });
      return;
    }

    const idx = plan.enrolledEmployeeIds.indexOf(employeeId);
    const emp = state.employees.find((e) => e.id === employeeId);
    if (idx >= 0) {
      plan.enrolledEmployeeIds.splice(idx, 1);
      addActivity('benefits', `Unenrolled ${emp ? emp.name : employeeId} from ${plan.name}`, 'Claire Sato');
    } else {
      plan.enrolledEmployeeIds.push(employeeId);
      addActivity('benefits', `Enrolled ${emp ? emp.name : employeeId} in ${plan.name}`, 'Claire Sato');
    }
    persistState();
    res.json(state);
  });

  // Hardware Assets
  app.post('/api/hr/assets', (req, res) => {
    const body = req.body as {
      name?: string;
      category?: HardwareAsset['category'];
      serialNumber?: string;
      assignedToId?: string | null;
    };
    if (!body.name?.trim() || !body.serialNumber?.trim()) {
      res.status(400).json({ error: 'Device name and serial number are required.' });
      return;
    }
    const nextIdx = 1122 + state.assets.length;
    const assigned = body.assignedToId || null;
    const asset: HardwareAsset = {
      id: `ast-${Date.now()}`,
      assetTag: `NW-IT-${nextIdx}`,
      name: body.name.trim(),
      category: body.category || 'Laptop',
      serialNumber: body.serialNumber.trim().toUpperCase(),
      assignedToId: assigned,
      assignedDate: assigned ? new Date().toISOString().slice(0, 10) : undefined,
      condition: 'Excellent',
      status: assigned ? 'Assigned' : 'In Stock',
    };
    state.assets.unshift(asset);
    addActivity('benefits', `Registered IT asset ${asset.assetTag} (${asset.name})`, 'Claire Sato');
    persistState();
    res.status(201).json(state);
  });

  app.patch('/api/hr/assets/:id/assign', (req, res) => {
    const { id } = req.params;
    const { assignedToId } = req.body as { assignedToId?: string | null };
    const asset = state.assets.find((a) => a.id === id);
    if (!asset) {
      res.status(404).json({ error: 'Asset not found.' });
      return;
    }

    if (assignedToId) {
      asset.assignedToId = assignedToId;
      asset.assignedDate = new Date().toISOString().slice(0, 10);
      asset.status = 'Assigned';
      const emp = state.employees.find((e) => e.id === assignedToId);
      addActivity('benefits', `Assigned ${asset.assetTag} (${asset.name}) to ${emp ? emp.name : assignedToId}`, 'Claire Sato');
    } else {
      asset.assignedToId = null;
      asset.assignedDate = undefined;
      asset.status = 'In Stock';
      addActivity('benefits', `Returned ${asset.assetTag} (${asset.name}) to IT stock`, 'Claire Sato');
    }
    persistState();
    res.json(state);
  });

  // Recruiting & Candidates
  app.post('/api/hr/requisitions', (req, res) => {
    const body = req.body as {
      title?: string;
      department?: Department;
      location?: string;
      salaryBand?: string;
      employmentType?: EmploymentType;
    };
    if (!body.title?.trim() || !body.department) {
      res.status(400).json({ error: 'Job title and department are required.' });
      return;
    }

    const reqObj = {
      id: `req-${Date.now()}`,
      title: body.title.trim(),
      department: body.department,
      location: body.location?.trim() || 'Remote (US)',
      employmentType: body.employmentType || 'Full-Time',
      salaryBand: body.salaryBand?.trim() || '$140,000 – $170,000',
      hiringManagerId: 'emp-101',
      status: 'Open' as const,
      openedDate: new Date().toISOString().slice(0, 10),
    };
    state.requisitions.unshift(reqObj);
    addActivity('recruiting', `Opened requisition: ${reqObj.title} (${reqObj.department})`, 'Claire Sato');
    persistState();
    res.status(201).json(state);
  });

  app.post('/api/hr/candidates', (req, res) => {
    const body = req.body as {
      requisitionId?: string;
      name?: string;
      email?: string;
      source?: string;
      expectedSalary?: number;
      interviewerNotes?: string;
    };
    if (!body.requisitionId || !body.name?.trim() || !body.email?.trim()) {
      res.status(400).json({ error: 'Requisition, candidate name, and email are required.' });
      return;
    }

    const candidate = {
      id: `cand-${Date.now()}`,
      requisitionId: body.requisitionId,
      name: body.name.trim(),
      email: body.email.trim().toLowerCase(),
      source: body.source?.trim() || 'Direct',
      stage: 'Applied' as const,
      appliedDate: new Date().toISOString().slice(0, 10),
      expectedSalary: Number(body.expectedSalary) || 150000,
      interviewerNotes: body.interviewerNotes?.trim() || 'Application submitted via careers portal.',
      rating: 4,
    };

    state.candidates.unshift(candidate);
    addActivity('recruiting', `Added candidate ${candidate.name} to pipeline`, 'Claire Sato');
    persistState();
    res.status(201).json(state);
  });

  app.patch('/api/hr/candidates/:id/stage', (req, res) => {
    const { id } = req.params;
    const { stage, convertToEmployee } = req.body as {
      stage?: CandidateStage;
      convertToEmployee?: boolean;
    };

    const cand = state.candidates.find((c) => c.id === id);
    if (!cand) {
      res.status(404).json({ error: 'Candidate not found.' });
      return;
    }

    if (stage) {
      cand.stage = stage;
      addActivity('recruiting', `Moved ${cand.name} to ${stage} stage`, 'Claire Sato');
    }

    if (convertToEmployee) {
      const reqInfo = state.requisitions.find((r) => r.id === cand.requisitionId);
      const alreadyExists = state.employees.some((e) => e.email.toLowerCase() === cand.email.toLowerCase());
      if (!alreadyExists) {
        const nextNum = 95 + state.employees.length;
        const newEmp: Employee = {
          id: `emp-${Date.now()}`,
          employeeCode: `NW-0${nextNum}`,
          name: cand.name,
          email: cand.email.replace('@example.com', '@northwind.io'),
          phone: '+1 (415) 555-0192',
          title: reqInfo?.title || 'Team Member',
          department: reqInfo?.department || 'Engineering',
          location: reqInfo?.location || 'Remote (US)',
          employmentType: reqInfo?.employmentType || 'Full-Time',
          status: 'Onboarding',
          startDate: new Date().toISOString().slice(0, 10),
          managerId: reqInfo?.hiringManagerId || 'emp-101',
          baseSalaryAnnual: cand.expectedSalary,
          paySchedule: 'Semi-Monthly',
          ptoBalanceHours: 120,
          sickBalanceHours: 48,
          emergencyContact: {
            name: 'Pending Employee Input',
            relation: 'Unassigned',
            phone: 'Not provided',
          },
          onboardingTasks: [
            { id: `t-${Date.now()}-1`, label: 'Countersign offer letter & NDA', completed: true, owner: 'People Ops' },
            { id: `t-${Date.now()}-2`, label: 'Complete I-9 & background check', completed: false, owner: 'People Ops' },
            { id: `t-${Date.now()}-3`, label: 'Provision laptop & workspace access', completed: false, owner: 'IT Security' },
          ],
        };
        state.employees.unshift(newEmp);
        addActivity('directory', `Converted hired candidate ${cand.name} into Onboarding employee`, 'Claire Sato');
      }
    }

    persistState();
    res.json(state);
  });

  // Performance Reviews & Policies
  app.patch('/api/hr/reviews/:id', (req, res) => {
    const { id } = req.params;
    const { status, rating, summary, goalsProgress } = req.body as {
      status?: ReviewStatus;
      rating?: number | null;
      summary?: string;
      goalsProgress?: number;
    };

    const review = state.reviews.find((r) => r.id === id);
    if (!review) {
      res.status(404).json({ error: 'Performance review not found.' });
      return;
    }

    if (status) review.status = status;
    if (rating !== undefined) review.rating = rating;
    if (typeof summary === 'string') review.summary = summary;
    if (typeof goalsProgress === 'number') review.goalsProgress = goalsProgress;
    review.updatedAt = new Date().toISOString();

    const emp = state.employees.find((e) => e.id === review.employeeId);
    addActivity('review', `Updated Q4 performance review for ${emp ? emp.name : 'employee'}`, 'Claire Sato');
    persistState();
    res.json(state);
  });

  app.post('/api/hr/policies/:id/acknowledge', (req, res) => {
    const { id } = req.params;
    const policy = state.policies.find((p) => p.id === id);
    if (!policy) {
      res.status(404).json({ error: 'Policy not found.' });
      return;
    }

    if (!policy.acknowledgedByIds.includes(state.currentUserId)) {
      policy.acknowledgedByIds.push(state.currentUserId);
      addActivity('review', `Acknowledged policy: ${policy.title} (${policy.version})`, 'Claire Sato');
      persistState();
    }
    res.json(state);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Harbor HR server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
