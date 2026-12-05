import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { INITIAL_HR_STATE } from './src/data/hrSeedData.ts';
import type {
  ActivityItem,
  CandidateStage,
  Department,
  Employee,
  EmployeeStatus,
  EmploymentType,
  HRWorkspaceState,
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
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as HRWorkspaceState;
      if (parsed && Array.isArray(parsed.employees)) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to read persisted HR state, falling back to seed:', err);
  }
  return cloneSeed();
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
  state.activities = state.activities.slice(0, 30);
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

  // Health & Workspace State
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

  // Vite / Static serving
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
