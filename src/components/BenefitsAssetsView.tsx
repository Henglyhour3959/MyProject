import { Check, Laptop, Plus, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import type { BenefitPlan, Employee, HardwareAsset } from '../types/hr';
import { EmployeeAvatar } from './EmployeeAvatar';

interface BenefitsAssetsViewProps {
  employees: Employee[];
  benefitPlans: BenefitPlan[];
  assets: HardwareAsset[];
  onToggleBenefit: (planId: string, employeeId: string) => Promise<void>;
  onCreateAsset: (payload: {
    name: string;
    category: HardwareAsset['category'];
    serialNumber: string;
    assignedToId: string | null;
  }) => Promise<void>;
  onAssignAsset: (assetId: string, assignedToId: string | null) => Promise<void>;
}

export function BenefitsAssetsView({
  employees,
  benefitPlans,
  assets,
  onToggleBenefit,
  onCreateAsset,
  onAssignAsset,
}: BenefitsAssetsViewProps) {
  const [subTab, setSubTab] = useState<'benefits' | 'assets'>('benefits');
  const [managingPlanId, setManagingPlanId] = useState<string | null>(null);
  const [assetFilter, setAssetFilter] = useState<'All' | 'Assigned' | 'In Stock'>('All');

  // Register new asset modal
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [assetName, setAssetName] = useState('');
  const [assetCat, setAssetCat] = useState<HardwareAsset['category']>('Laptop');
  const [assetSerial, setAssetSerial] = useState('');
  const [assetAssignee, setAssetAssignee] = useState('');
  const [savingAsset, setSavingAsset] = useState(false);

  const managingPlan = benefitPlans.find((p) => p.id === managingPlanId) || null;

  const filteredAssets = assets.filter((a) => {
    if (assetFilter === 'All') return true;
    return a.status === assetFilter;
  });

  async function handleCreateAsset(e: React.FormEvent) {
    e.preventDefault();
    setSavingAsset(true);
    try {
      await onCreateAsset({
        name: assetName,
        category: assetCat,
        serialNumber: assetSerial,
        assignedToId: assetAssignee || null,
      });
      setAssetName('');
      setAssetSerial('');
      setAssetAssignee('');
      setShowAssetModal(false);
    } finally {
      setSavingAsset(false);
    }
  }

  const monthlyEmployerBenefitSpend = benefitPlans.reduce(
    (sum, plan) => sum + plan.employerContributionMonthly * plan.enrolledEmployeeIds.length,
    0
  );

  return (
    <div className="space-y-6">
      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('benefits')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'benefits'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Benefit Plans ({benefitPlans.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('assets')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'assets'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            IT Asset Inventory ({assets.length})
          </button>
        </div>

        {subTab === 'assets' && (
          <button
            type="button"
            onClick={() => setShowAssetModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Register Equipment</span>
          </button>
        )}
      </div>

      {/* Benefits Section */}
      {subTab === 'benefits' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Benefit Plans</div>
              <div className="mt-2 text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {benefitPlans.length}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Monthly Employer Contribution</div>
              <div className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                ${monthlyEmployerBenefitSpend.toLocaleString('en-US')}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Medical Participation</div>
              <div className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                {Math.round(
                  ((benefitPlans[0]?.enrolledEmployeeIds.length || 0) / Math.max(1, employees.length)) * 100
                )}
                %
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {benefitPlans.map((plan) => {
              const participationPct = Math.round(
                (plan.enrolledEmployeeIds.length / Math.max(1, employees.length)) * 100
              );
              return (
                <div
                  key={plan.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{plan.category} · {plan.carrier}</span>
                      <span className="font-mono tabular-nums">
                        {plan.enrolledEmployeeIds.length}/{employees.length} enrolled ({participationPct}%)
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-display font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
                      <span>{plan.name}</span>
                    </h3>
                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {plan.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">Employer: </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          ${plan.employerContributionMonthly}/mo
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">Employee: </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          ${plan.employeeCostMonthly}/mo
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setManagingPlanId(plan.id)}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      Manage Roster
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Assets Section */}
      {subTab === 'assets' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              {(['All', 'Assigned', 'In Stock'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setAssetFilter(f)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    assetFilter === f
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {assets.filter((a) => a.status === 'In Stock').length} devices ready for onboarding
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                    <th className="py-3 px-4">Asset Tag</th>
                    <th className="py-3 px-4">Device & Category</th>
                    <th className="py-3 px-4">Serial Number</th>
                    <th className="py-3 px-4">Condition</th>
                    <th className="py-3 px-4">Assigned To</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {filteredAssets.map((asset) => {
                    const owner = asset.assignedToId
                      ? employees.find((e) => e.id === asset.assignedToId)
                      : null;

                    return (
                      <tr key={asset.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                          {asset.assetTag}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="text-xs font-medium text-slate-900 dark:text-slate-100">{asset.name}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">{asset.category}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-500 dark:text-slate-400">
                          {asset.serialNumber}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                          {asset.condition}
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            aria-label={`Assign ${asset.assetTag}`}
                            value={asset.assignedToId || ''}
                            onChange={(e) => onAssignAsset(asset.id, e.target.value || null)}
                            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                          >
                            <option value="">In Stock (Unassigned)</option>
                            {employees.map((emp) => (
                              <option key={emp.id} value={emp.id}>
                                {emp.name} ({emp.employeeCode})
                              </option>
                            ))}
                          </select>
                          {owner && asset.assignedDate && (
                            <span className="ml-2 text-[11px] font-mono text-slate-400 hidden xl:inline">
                              since {asset.assignedDate}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Manage Benefit Enrollment Modal */}
      {managingPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Manage ${managingPlan.name} enrollment`}
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                  {managingPlan.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Toggle employee enrollment for {managingPlan.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManagingPlanId(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ul className="divide-y divide-slate-200 dark:divide-slate-800 max-h-96 overflow-y-auto">
              {employees.map((emp) => {
                const enrolled = managingPlan.enrolledEmployeeIds.includes(emp.id);
                return (
                  <li key={emp.id} className="px-6 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <EmployeeAvatar name={emp.name} avatarUrl={emp.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                          {emp.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {emp.department}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleBenefit(managingPlan.id, emp.id)}
                      className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        enrolled
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                          : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {enrolled && <Check className="h-3 w-3" aria-hidden="true" />}
                      <span>{enrolled ? 'Enrolled' : 'Enroll'}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      {/* Register New Equipment Modal */}
      {showAssetModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Register hardware asset"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Laptop className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                  Register IT Equipment
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAssetModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAsset} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Device Model / Name
                </label>
                <input
                  type="text"
                  required
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                  placeholder='e.g. MacBook Pro 14" M4 Pro'
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={assetCat}
                    onChange={(e) => setAssetCat(e.target.value as HardwareAsset['category'])}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Laptop">Laptop</option>
                    <option value="Monitor">Monitor</option>
                    <option value="Security Key">Security Key</option>
                    <option value="Mobile">Mobile</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Serial Number
                  </label>
                  <input
                    type="text"
                    required
                    value={assetSerial}
                    onChange={(e) => setAssetSerial(e.target.value)}
                    placeholder="C02X..."
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Initial Assignment (Optional)
                </label>
                <select
                  value={assetAssignee}
                  onChange={(e) => setAssetAssignee(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="">Keep in IT Stock</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} ({e.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAssetModal(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAsset}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {savingAsset ? 'Saving...' : 'Register Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
