import { ArrowRight, Plus, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import type { CandidateStage, Department, Employee, EmploymentType, JobRequisition, Candidate } from '../types/hr';
import { StatusLabel } from './StatusLabel';

interface RecruitingViewProps {
  employees: Employee[];
  requisitions: JobRequisition[];
  candidates: Candidate[];
  showNewRoleModal: boolean;
  onCloseNewRoleModal: () => void;
  onCreateRequisition: (payload: {
    title: string;
    department: Department;
    location: string;
    salaryBand: string;
    employmentType: EmploymentType;
  }) => Promise<void>;
  onAddCandidate: (payload: {
    requisitionId: string;
    name: string;
    email: string;
    source: string;
    expectedSalary: number;
    interviewerNotes: string;
  }) => Promise<void>;
  onMoveCandidate: (id: string, stage: CandidateStage, convertToEmployee?: boolean) => Promise<void>;
}

const STAGES: CandidateStage[] = ['Applied', 'Screening', 'Panel Interview', 'Offer', 'Hired'];
const DEPARTMENTS: Department[] = ['Engineering', 'Product', 'Design', 'People & HR', 'Operations', 'Finance'];

export function RecruitingView({
  employees,
  requisitions,
  candidates,
  showNewRoleModal,
  onCloseNewRoleModal,
  onCreateRequisition,
  onAddCandidate,
  onMoveCandidate,
}: RecruitingViewProps) {
  const [selectedReqFilter, setSelectedReqFilter] = useState<string>('all');
  const [showAddCandModal, setShowAddCandModal] = useState(false);

  // New Role form
  const [roleTitle, setRoleTitle] = useState('');
  const [roleDept, setRoleDept] = useState<Department>('Engineering');
  const [roleLoc, setRoleLoc] = useState('Remote (US)');
  const [roleBand, setRoleBand] = useState('$165,000 – $190,000');
  const [roleType, setRoleType] = useState<EmploymentType>('Full-Time');
  const [savingRole, setSavingRole] = useState(false);

  // New Candidate form
  const [candReqId, setCandReqId] = useState(requisitions[0]?.id || '');
  const [candName, setCandName] = useState('');
  const [candEmail, setCandEmail] = useState('');
  const [candSource, setCandSource] = useState('Referral');
  const [candSalary, setCandSalary] = useState('175000');
  const [candNotes, setCandNotes] = useState('');
  const [savingCand, setSavingCand] = useState(false);

  const visibleCandidates = candidates.filter(
    (c) => selectedReqFilter === 'all' || c.requisitionId === selectedReqFilter
  );

  async function handleCreateRole(e: React.FormEvent) {
    e.preventDefault();
    setSavingRole(true);
    try {
      await onCreateRequisition({
        title: roleTitle,
        department: roleDept,
        location: roleLoc,
        salaryBand: roleBand,
        employmentType: roleType,
      });
      setRoleTitle('');
      onCloseNewRoleModal();
    } finally {
      setSavingRole(false);
    }
  }

  async function handleCreateCandidate(e: React.FormEvent) {
    e.preventDefault();
    setSavingCand(true);
    try {
      await onAddCandidate({
        requisitionId: candReqId || requisitions[0]?.id || '',
        name: candName,
        email: candEmail,
        source: candSource,
        expectedSalary: Number(candSalary) || 150000,
        interviewerNotes: candNotes,
      });
      setCandName('');
      setCandEmail('');
      setCandNotes('');
      setShowAddCandModal(false);
    } finally {
      setSavingCand(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Open Requisitions Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
            Open Requisitions
          </h2>
          <button
            type="button"
            onClick={() => setShowAddCandModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Candidate</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {requisitions.map((req) => {
            const count = candidates.filter((c) => c.requisitionId === req.id).length;
            const manager = employees.find((e) => e.id === req.hiringManagerId);
            const active = selectedReqFilter === req.id;

            return (
              <button
                key={req.id}
                type="button"
                onClick={() => setSelectedReqFilter(active ? 'all' : req.id)}
                className={`text-left bg-white dark:bg-slate-900 border rounded-xl p-4 transition-colors ${
                  active
                    ? 'border-blue-700 dark:border-blue-500 ring-1 ring-blue-700 dark:ring-blue-500'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                    {req.title}
                  </div>
                  <StatusLabel status={req.status} />
                </div>
                <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  {req.department} · {req.location}
                </div>
                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {req.salaryBand}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                    {count} {count === 1 ? 'candidate' : 'candidates'} · {manager?.name.split(' ')[0] || 'HR'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Candidate Pipeline Board */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
            Candidate Pipeline
          </h2>
          {selectedReqFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedReqFilter('all')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
            >
              Show all requisitions
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 items-start">
          {STAGES.map((stage) => {
            const stageCandidates = visibleCandidates.filter((c) => c.stage === stage);
            const nextStageIdx = STAGES.indexOf(stage) + 1;
            const nextStage = nextStageIdx < STAGES.length ? STAGES[nextStageIdx] : null;

            return (
              <div
                key={stage}
                className="bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-3"
              >
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-display font-semibold text-slate-800 dark:text-slate-200">
                    {stage}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {stageCandidates.length}
                  </span>
                </div>

                {stageCandidates.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                    No candidates
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {stageCandidates.map((cand) => {
                      const req = requisitions.find((r) => r.id === cand.requisitionId);
                      const alreadyOnboarded = employees.some(
                        (e) =>
                          e.name.toLowerCase() === cand.name.toLowerCase()
                      );

                      return (
                        <div
                          key={cand.id}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-2.5"
                        >
                          <div>
                            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                              {cand.name}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {req?.title || 'Open Role'}
                            </div>
                          </div>

                          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between font-mono tabular-nums">
                            <span>{cand.source}</span>
                            <span>${Math.round(cand.expectedSalary / 1000)}k</span>
                          </div>

                          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                            {cand.interviewerNotes}
                          </p>

                          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                            {nextStage ? (
                              <button
                                type="button"
                                onClick={() => onMoveCandidate(cand.id, nextStage, false)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                              >
                                <span>Move to {nextStage}</span>
                                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                              </button>
                            ) : alreadyOnboarded ? (
                              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                Added to Directory
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onMoveCandidate(cand.id, 'Hired', true)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                              >
                                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Start Onboarding</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Open Requisition Modal */}
      {showNewRoleModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Open new requisition"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                Open Job Requisition
              </h2>
              <button
                type="button"
                onClick={onCloseNewRoleModal}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateRole} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Role Title
                </label>
                <input
                  type="text"
                  required
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  placeholder="e.g. Senior Security Engineer"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Department
                  </label>
                  <select
                    value={roleDept}
                    onChange={(e) => setRoleDept(e.target.value as Department)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Type
                  </label>
                  <select
                    value={roleType}
                    onChange={(e) => setRoleType(e.target.value as EmploymentType)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Full-Time">Full-Time</option>
                    <option value="Part-Time">Part-Time</option>
                    <option value="Contractor">Contractor</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    required
                    value={roleLoc}
                    onChange={(e) => setRoleLoc(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Compensation Band
                  </label>
                  <input
                    type="text"
                    required
                    value={roleBand}
                    onChange={(e) => setRoleBand(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onCloseNewRoleModal}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRole}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {savingRole ? 'Opening...' : 'Publish Requisition'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Candidate Modal */}
      {showAddCandModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Add candidate"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                Add Candidate
              </h2>
              <button
                type="button"
                onClick={() => setShowAddCandModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCandidate} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Target Requisition
                </label>
                <select
                  value={candReqId}
                  onChange={(e) => setCandReqId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {requisitions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} ({r.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Candidate Name
                  </label>
                  <input
                    type="text"
                    required
                    value={candName}
                    onChange={(e) => setCandName(e.target.value)}
                    placeholder="e.g. Samira Hassan"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={candEmail}
                    onChange={(e) => setCandEmail(e.target.value)}
                    placeholder="samira@example.com"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Source
                  </label>
                  <input
                    type="text"
                    required
                    value={candSource}
                    onChange={(e) => setCandSource(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Expected Salary (USD)
                  </label>
                  <input
                    type="number"
                    min={40000}
                    step={5000}
                    required
                    value={candSalary}
                    onChange={(e) => setCandSalary(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Recruiter Notes
                </label>
                <textarea
                  rows={2}
                  value={candNotes}
                  onChange={(e) => setCandNotes(e.target.value)}
                  placeholder="Highlights from initial screen..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddCandModal(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCand}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {savingCand ? 'Adding...' : 'Add Candidate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
