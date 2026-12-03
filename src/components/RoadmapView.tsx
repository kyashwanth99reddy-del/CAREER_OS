import {useState} from 'react';
import {AlertCircle, Check, Sparkles} from 'lucide-react';
import type {
  JobApplication,
  ResumeProfile,
  RoadmapState,
} from '../types/career';
import {generateCareerRoadmap} from '../services/careerApi';
import {
  formatCurrency,
  formatCurrencyCompact,
  getTotalCompensation,
} from '../utils/formatters';
import {StageIndicator} from './StageIndicator';
import {CompensationSpectrum} from './PipelineVisuals';
import {CAREER_TRAJECTORY_VISUAL} from '../data/initialCareerData';
import {VisualBanner} from './VisualBanner';

interface RoadmapViewProps {
  profile: ResumeProfile;
  applications: JobApplication[];
  roadmap: RoadmapState;
  onUpdateRoadmap: (updates: Partial<RoadmapState>) => void;
  onToggleMilestone: (id: string) => void;
}

const HORIZONS: Array<6 | 12 | 24> = [6, 12, 24];

export function RoadmapView({
  profile,
  applications,
  roadmap,
  onUpdateRoadmap,
  onToggleMilestone,
}: RoadmapViewProps) {
  const [targetRoleInput, setTargetRoleInput] = useState(profile.targetRole);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError(null);
    try {
      const result = await generateCareerRoadmap({
        currentRole: profile.currentTitle,
        targetRole: targetRoleInput.trim() || profile.targetRole,
        horizonMonths: roadmap.horizonMonths,
        currentSkills: profile.skills,
        targetComp: roadmap.targetComp,
        resumeSummary: profile.summary,
      });

      onUpdateRoadmap({
        strategySummary: result.strategySummary,
        compensationNote: result.compensationNote,
        milestones: result.milestones.map((m, idx) => ({
          ...m,
          id: m.id || `ms-gen-${idx}`,
          completed: false,
        })),
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate career roadmap.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const completedCount = roadmap.milestones.filter((m) => m.completed).length;

  const inputClass =
    'w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400';

  return (
    <div className="space-y-8">
      <VisualBanner
        compact
        imageSrc={CAREER_TRAJECTORY_VISUAL}
        imageAlt="Topographic contour lines and sapphire orbital arcs on dark slate"
        title="Career Roadmap & Compensation"
        subtitle="Plan concrete promotion or transition milestones and benchmark pipeline offers against your target package."
      />

      {/* Strategy Controls */}
      <div className="bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
        <div className="lg:col-span-5">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Target Role Objective
          </label>
          <input
            type="text"
            value={targetRoleInput}
            onChange={(e) => setTargetRoleInput(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="lg:col-span-2">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Target Total Comp ($)
          </label>
          <input
            type="number"
            min={0}
            step={10000}
            value={roadmap.targetComp}
            onChange={(e) =>
              onUpdateRoadmap({targetComp: Number(e.target.value) || 0})
            }
            className={`${inputClass} font-mono tabular-nums`}
          />
        </div>

        <div className="lg:col-span-3">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Planning Horizon
          </label>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
            {HORIZONS.map((months) => (
              <button
                key={months}
                type="button"
                onClick={() => onUpdateRoadmap({horizonMonths: months})}
                className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  roadmap.horizonMonths === months
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {months} mo
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2">
          <button
            type="button"
            disabled={isGenerating}
            onClick={handleGenerate}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{isGenerating ? 'Building...' : 'Refresh Plan'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 rounded-xl text-xs text-red-800 dark:text-red-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Strategy Summary + Milestones */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-4 bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Strategic Thesis
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {roadmap.strategySummary}
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Compensation Leverage Note
            </h4>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {roadmap.compensationNote}
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Milestone Completion
              </span>
              <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                {completedCount} / {roadmap.milestones.length}
              </span>
            </div>
            <div className="mt-2 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-700 dark:bg-blue-500 transition-all duration-200"
                style={{
                  width:
                    roadmap.milestones.length > 0
                      ? `${Math.round((completedCount / roadmap.milestones.length) * 100)}%`
                      : '0%',
                }}
              />
            </div>
          </div>
        </section>

        <section className="xl:col-span-8 bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Execution Milestones
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Verifiable deliverables across your {roadmap.horizonMonths}-month horizon
              </p>
            </div>
          </div>

          {isGenerating ? (
            <div className="p-6 space-y-4 animate-pulse">
              <div className="h-12 bg-slate-100 dark:bg-slate-800/70 rounded w-full" />
              <div className="h-12 bg-slate-100 dark:bg-slate-800/70 rounded w-full" />
              <div className="h-12 bg-slate-100 dark:bg-slate-800/70 rounded w-full" />
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {roadmap.milestones.map((ms) => (
                <li
                  key={ms.id}
                  className="px-6 py-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onToggleMilestone(ms.id)}
                    className="w-full flex items-start gap-3.5 text-left focus-visible:outline-2 focus-visible:outline-blue-500 rounded"
                  >
                    <span
                      className={`mt-0.5 h-4 w-4 shrink-0 rounded border flex items-center justify-center transition-colors ${
                        ms.completed
                          ? 'bg-blue-700 dark:bg-blue-600 border-blue-700 dark:border-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                      }`}
                    >
                      {ms.completed && <Check className="h-3 w-3" aria-hidden="true" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {ms.phase} · {ms.category} · {ms.timeframe}
                      </p>
                      <p
                        className={`mt-1 text-sm font-semibold ${
                          ms.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {ms.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        Deliverable: {ms.deliverable}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Compensation Spectrum + Benchmark Table */}
      <section className="bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Compensation & Offer Benchmark
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Annualized package comparison against your {formatCurrency(roadmap.targetComp)} target
            </p>
          </div>
        </div>

        <div className="p-6 border-b border-slate-200 dark:border-slate-800">
          <CompensationSpectrum
            applications={applications}
            targetComp={roadmap.targetComp}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-6 font-medium">Company & Role</th>
                <th className="py-2.5 px-3 font-medium">Stage</th>
                <th className="py-2.5 px-3 font-medium text-right">Base</th>
                <th className="py-2.5 px-3 font-medium text-right">Equity / yr</th>
                <th className="py-2.5 px-3 font-medium text-right">Bonus</th>
                <th className="py-2.5 px-3 font-medium text-right">Total Comp</th>
                <th className="py-2.5 px-6 font-medium text-right">vs. Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-sm">
              {applications
                .filter((a) => a.stage !== 'Archived')
                .map((app) => {
                  const total = getTotalCompensation(app);
                  const delta = total - roadmap.targetComp;
                  return (
                    <tr
                      key={app.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-6">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {app.company}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[240px]">
                          {app.roleTitle}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <StageIndicator stage={app.stage} />
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                        {formatCurrencyCompact(app.compensationBase)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                        {formatCurrencyCompact(app.compensationEquity)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                        {formatCurrencyCompact(app.compensationBonus)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs font-semibold text-slate-900 dark:text-white tabular-nums">
                        {formatCurrency(total)}
                      </td>
                      <td
                        className={`py-3 px-6 text-right font-mono text-xs font-medium tabular-nums ${
                          delta >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {delta >= 0
                          ? `+${formatCurrencyCompact(delta)}`
                          : `-${formatCurrencyCompact(Math.abs(delta))}`}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
