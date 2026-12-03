import {useEffect, useMemo, useState} from 'react';
import {AlertCircle, Check, Plus, Sparkles} from 'lucide-react';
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
import {computeRoleFitMetrics} from '../utils/careerMetrics';
import {StageIndicator} from './StageIndicator';
import {CompensationSpectrum, KeywordCoverageRing} from './PipelineVisuals';
import {CAREER_TRAJECTORY_VISUAL} from '../data/initialCareerData';
import {VisualBanner} from './VisualBanner';

interface RoadmapViewProps {
  profile: ResumeProfile;
  applications: JobApplication[];
  roadmap: RoadmapState;
  onUpdateRoadmap: (updates: Partial<RoadmapState>) => void;
  onToggleMilestone: (id: string) => void;
  onAddSkill?: (skill: string) => void;
  onNotify?: (title: string, tone?: 'success' | 'info' | 'error') => void;
}

const HORIZONS: Array<6 | 12 | 24> = [6, 12, 24];

export function RoadmapView({
  profile,
  applications,
  roadmap,
  onUpdateRoadmap,
  onToggleMilestone,
  onAddSkill,
  onNotify,
}: RoadmapViewProps) {
  const [targetRoleInput, setTargetRoleInput] = useState(profile.targetRole);
  const [selectedPhase, setSelectedPhase] = useState<string>('All');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTargetRoleInput(profile.targetRole);
  }, [profile.targetRole]);

  const phases = useMemo(() => {
    const map = new Map<string, {phase: string; total: number; done: number; timeframe: string}>();
    for (const ms of roadmap.milestones) {
      const existing = map.get(ms.phase);
      if (existing) {
        existing.total += 1;
        if (ms.completed) existing.done += 1;
      } else {
        map.set(ms.phase, {
          phase: ms.phase,
          total: 1,
          done: ms.completed ? 1 : 0,
          timeframe: ms.timeframe,
        });
      }
    }
    return [...map.values()];
  }, [roadmap.milestones]);

  const filteredMilestones = useMemo(() => {
    if (selectedPhase === 'All') return roadmap.milestones;
    return roadmap.milestones.filter((m) => m.phase === selectedPhase);
  }, [roadmap.milestones, selectedPhase]);

  const skillGapAnalysis = useMemo(() => {
    const active = applications.filter((a) => a.stage !== 'Archived');
    const matchedCounts = new Map<string, number>();
    const missingCounts = new Map<string, number>();

    for (const app of active) {
      const {matchedTerms, missingTerms} = computeRoleFitMetrics(app, profile);
      for (const term of matchedTerms) {
        matchedCounts.set(term, (matchedCounts.get(term) ?? 0) + 1);
      }
      for (const term of missingTerms) {
        missingCounts.set(term, (missingCounts.get(term) ?? 0) + 1);
      }
    }

    const strongTerms = [...matchedCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([term]) => term);

    const gapTerms = [...missingCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([term, count]) => ({term, count}));

    return {strongTerms, gapTerms};
  }, [applications, profile]);

  const salaryTrajectory = useMemo(() => {
    const active = applications.filter((a) => a.stage !== 'Archived');
    const offerApps = active.filter((a) => a.stage === 'Offer');
    const pipelineAvg =
      active.length > 0
        ? Math.round(
            active.reduce((sum, a) => sum + getTotalCompensation(a), 0) / active.length
          )
        : roadmap.targetComp;
    const topOffer =
      offerApps.length > 0
        ? Math.max(...offerApps.map(getTotalCompensation))
        : active.length > 0
          ? Math.max(...active.map(getTotalCompensation))
          : roadmap.targetComp;

    return [
      {label: 'Pipeline Avg', value: pipelineAvg},
      {label: 'Top Active', value: topOffer},
      {label: `${roadmap.horizonMonths}mo Target`, value: roadmap.targetComp},
      {label: 'Horizon Upside', value: Math.round(roadmap.targetComp * 1.15)},
    ];
  }, [applications, roadmap.targetComp, roadmap.horizonMonths]);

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
      setSelectedPhase('All');
      onNotify?.(`Updated ${roadmap.horizonMonths}-month career roadmap`, 'success');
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
    'w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2 text-sm text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-blue-600';

  const maxSalary = Math.max(...salaryTrajectory.map((p) => p.value), 100000);

  return (
    <div className="space-y-8">
      <VisualBanner
        compact
        imageSrc={CAREER_TRAJECTORY_VISUAL}
        imageAlt="Topographic contour lines and sapphire orbital arcs on dark slate"
        eyebrow="Cartographic Trajectory Atlas"
        title="Career Roadmap & Compensation"
        subtitle="Chart phased promotion milestones, close pipeline skill gaps, and benchmark active compensation packages."
        rightVisual={
          <div className="flex items-end justify-between gap-4 text-white">
            <div>
              <p className="font-mono text-[10px] text-blue-300">
                Compensation Target
              </p>
              <p className="font-editorial text-2xl font-medium tabular-nums">
                {formatCurrencyCompact(roadmap.targetComp)}
              </p>
            </div>
            <p className="font-mono text-[11px] text-zinc-300 tabular-nums">
              {roadmap.horizonMonths}mo horizon · {completedCount}/{roadmap.milestones.length} done
            </p>
          </div>
        }
      />

      {/* Strategy Controls */}
      <div className="bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
        <div className="lg:col-span-5">
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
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
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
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
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            Planning Horizon
          </label>
          <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md">
            {HORIZONS.map((months) => (
              <button
                key={months}
                type="button"
                onClick={() => onUpdateRoadmap({horizonMonths: months})}
                className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                  roadmap.horizonMonths === months
                    ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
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
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{isGenerating ? 'Building...' : 'Refresh Plan'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 rounded-lg text-xs text-red-800 dark:text-red-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Interactive Career Journey Timeline */}
      {phases.length > 0 && (
        <section className="bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-editorial text-xl font-medium text-zinc-950 dark:text-white">
                Interactive Career Journey Timeline
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Select a phase node to filter deliverables across your {roadmap.horizonMonths}-month trajectory
              </p>
            </div>
            {selectedPhase !== 'All' && (
              <button
                type="button"
                onClick={() => setSelectedPhase('All')}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
              >
                Show all phases
              </button>
            )}
          </div>

          <div
            className={`grid grid-cols-1 ${
              phases.length === 1
                ? ''
                : phases.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-3'
            } border border-zinc-200 dark:border-zinc-800 rounded-md divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800 overflow-hidden`}
          >
            {phases.map((p, idx) => {
              const pct = p.total > 0 ? Math.round((p.done / p.total) * 100) : 0;
              const isSelected = selectedPhase === p.phase;
              return (
                <button
                  key={p.phase}
                  type="button"
                  onClick={() =>
                    setSelectedPhase((prev) => (prev === p.phase ? 'All' : p.phase))
                  }
                  className={`text-left p-4 transition-colors ${
                    isSelected
                      ? 'bg-zinc-100 dark:bg-zinc-800/80'
                      : 'bg-[#F6F5F1]/40 dark:bg-zinc-900/40 hover:bg-zinc-100/70 dark:hover:bg-zinc-900/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-semibold text-blue-700 dark:text-blue-400">
                      0{idx + 1} · {p.timeframe}
                    </span>
                    <span className="text-xs font-mono text-zinc-600 dark:text-zinc-300 tabular-nums">
                      {p.done}/{p.total}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-zinc-950 dark:text-white truncate">
                    {p.phase}
                  </p>
                  <div className="mt-3 h-1 w-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 dark:bg-blue-500 transition-all duration-300"
                      style={{width: `${pct}%`}}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Strategy Summary, Skill Gap Bridge + Milestones */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <div className="xl:col-span-4 space-y-6">
          <section className="bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg p-6 space-y-5">
            <KeywordCoverageRing
              matched={completedCount}
              total={Math.max(roadmap.milestones.length, 1)}
              label="Milestone Progress"
              sublabel={`${completedCount} of ${roadmap.milestones.length} deliverables verified`}
            />

            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <h3 className="font-editorial text-lg font-medium text-zinc-950 dark:text-white">
                Strategic Thesis
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                {roadmap.strategySummary}
              </p>
            </div>

            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <h4 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                Compensation Leverage Note
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {roadmap.compensationNote}
              </p>
            </div>
          </section>

          {/* Skill Development & Target Role Gap Bridge */}
          <section className="bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg p-6 space-y-4">
            <div>
              <h3 className="font-editorial text-lg font-medium text-zinc-950 dark:text-white">
                Skill Gap Bridge
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Live overlap between your profile and active pipeline roles
              </p>
            </div>

            {skillGapAnalysis.strongTerms.length > 0 && (
              <div>
                <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 mb-1.5">
                  Verified Core Signals
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {skillGapAnalysis.strongTerms.join(' · ')}
                </p>
              </div>
            )}

            <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                High-Leverage Gaps to Close
              </p>
              {skillGapAnalysis.gapTerms.length === 0 ? (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  No major domain gaps detected across active job descriptions.
                </p>
              ) : (
                <ul className="space-y-2">
                  {skillGapAnalysis.gapTerms.map((gap) => (
                    <li
                      key={gap.term}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-zinc-700 dark:text-zinc-300 font-medium">
                        {gap.term}{' '}
                        <span className="text-[11px] text-zinc-400 font-mono">
                          ({gap.count} roles)
                        </span>
                      </span>
                      {onAddSkill && (
                        <button
                          type="button"
                          onClick={() => {
                            onAddSkill(gap.term);
                            onNotify?.(`Added "${gap.term}" to skills profile`, 'success');
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          <span>Add Skill</span>
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>

        <section className="xl:col-span-8 bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            <div>
              <h3 className="font-editorial text-xl font-medium text-zinc-950 dark:text-white">
                Execution Milestones
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {selectedPhase === 'All'
                  ? `Verifiable deliverables across your ${roadmap.horizonMonths}-month horizon`
                  : `Filtered to ${selectedPhase}`}
              </p>
            </div>
          </div>

          {isGenerating ? (
            <div className="p-6 space-y-4 animate-pulse">
              <div className="h-12 bg-zinc-100 dark:bg-zinc-800/70 rounded w-full" />
              <div className="h-12 bg-zinc-100 dark:bg-zinc-800/70 rounded w-full" />
              <div className="h-12 bg-zinc-100 dark:bg-zinc-800/70 rounded w-full" />
            </div>
          ) : (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800/80">
              {filteredMilestones.map((ms) => (
                <li
                  key={ms.id}
                  className="px-6 py-4 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/60 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onToggleMilestone(ms.id)}
                    className="w-full flex items-start gap-3.5 text-left focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
                  >
                    <span
                      className={`mt-0.5 h-4 w-4 shrink-0 rounded-xs border flex items-center justify-center transition-colors ${
                        ms.completed
                          ? 'bg-zinc-950 dark:bg-zinc-100 border-zinc-950 dark:border-zinc-100 text-white dark:text-zinc-950'
                          : 'border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900'
                      }`}
                    >
                      {ms.completed && <Check className="h-3 w-3" aria-hidden="true" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                        {ms.phase} · {ms.category} · {ms.timeframe}
                      </p>
                      <p
                        className={`mt-1 text-sm font-semibold ${
                          ms.completed
                            ? 'line-through text-zinc-400 dark:text-zinc-500'
                            : 'text-zinc-950 dark:text-zinc-100'
                        }`}
                      >
                        {ms.title}
                      </p>
                      <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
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

      {/* Compensation Spectrum, Salary Progression Visual + Benchmark Table */}
      <section className="bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
          <div>
            <h3 className="font-editorial text-xl font-medium text-zinc-950 dark:text-white">
              Compensation Trajectory &amp; Offer Benchmark
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Annualized package comparison against your {formatCurrency(roadmap.targetComp)} target
            </p>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 border-b border-zinc-200 dark:border-zinc-800 items-center">
          <div className="lg:col-span-7">
            <CompensationSpectrum
              applications={applications}
              targetComp={roadmap.targetComp}
            />
          </div>

          <div className="lg:col-span-5 bg-[#F6F5F1] dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-md p-4 space-y-2">
            <p className="text-xs font-semibold text-zinc-950 dark:text-white">
              Total Compensation Progression
            </p>
            <svg
              viewBox="0 0 360 130"
              className="w-full h-32"
              role="img"
              aria-label="Total compensation progression curve"
            >
              <defs>
                <linearGradient id="swissCompGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
                </linearGradient>
              </defs>
              {(() => {
                const pts = salaryTrajectory.map((pt, i) => {
                  const x = 42 + i * 92;
                  const y = 94 - (pt.value / maxSalary) * 64;
                  return {...pt, x, y};
                });
                const lineD = pts
                  .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
                  .join(' ');
                const areaD = `${lineD} L ${pts[pts.length - 1].x} 102 L ${pts[0].x} 102 Z`;

                return (
                  <>
                    <path d={areaD} fill="url(#swissCompGrad)" />
                    <path
                      d={lineD}
                      fill="none"
                      stroke="#2563eb"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    {pts.map((p) => (
                      <g key={p.label}>
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r="4"
                          className="fill-blue-600 dark:fill-blue-400 stroke-white dark:stroke-[#111114]"
                          strokeWidth="1.5"
                        />
                        <text
                          x={p.x}
                          y={p.y - 10}
                          textAnchor="middle"
                          className="fill-zinc-950 dark:fill-white font-mono text-[10px] font-semibold"
                        >
                          {formatCurrencyCompact(p.value)}
                        </text>
                        <text
                          x={p.x}
                          y="118"
                          textAnchor="middle"
                          className="fill-zinc-500 dark:fill-zinc-400 text-[9px]"
                        >
                          {p.label}
                        </text>
                      </g>
                    ))}
                  </>
                );
              })()}
            </svg>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                <th className="py-2.5 px-6 font-medium">Company &amp; Role</th>
                <th className="py-2.5 px-3 font-medium">Stage</th>
                <th className="py-2.5 px-3 font-medium text-right">Base</th>
                <th className="py-2.5 px-3 font-medium text-right">Equity / yr</th>
                <th className="py-2.5 px-3 font-medium text-right">Bonus</th>
                <th className="py-2.5 px-3 font-medium text-right">Total Comp</th>
                <th className="py-2.5 px-6 font-medium text-right">vs. Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/80 text-sm">
              {applications
                .filter((a) => a.stage !== 'Archived')
                .map((app) => {
                  const total = getTotalCompensation(app);
                  const delta = total - roadmap.targetComp;
                  return (
                    <tr
                      key={app.id}
                      className="hover:bg-zinc-50/70 dark:hover:bg-zinc-900/60 transition-colors"
                    >
                      <td className="py-3 px-6">
                        <p className="font-semibold text-zinc-950 dark:text-zinc-100">
                          {app.company}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-[240px]">
                          {app.roleTitle}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <StageIndicator stage={app.stage} />
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-zinc-700 dark:text-zinc-300 tabular-nums">
                        {formatCurrencyCompact(app.compensationBase)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-zinc-700 dark:text-zinc-300 tabular-nums">
                        {formatCurrencyCompact(app.compensationEquity)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-zinc-700 dark:text-zinc-300 tabular-nums">
                        {formatCurrencyCompact(app.compensationBonus)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs font-semibold text-zinc-950 dark:text-white tabular-nums">
                        {formatCurrency(total)}
                      </td>
                      <td
                        className={`py-3 px-6 text-right font-mono text-xs font-medium tabular-nums ${
                          delta >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-zinc-500 dark:text-zinc-400'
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
