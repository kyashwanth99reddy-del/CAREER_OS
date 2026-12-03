import {useMemo, useState, type FormEvent} from 'react';
import {
  ArrowUpRight,
  CalendarClock,
  Check,
  Info,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ActionItem,
  ApplicationStage,
  JobApplication,
  ResumeProfile,
  RoadmapState,
  WorkspaceSection,
} from '../types/career';
import {
  formatCurrencyCompact,
  formatShortDate,
  getTotalCompensation,
} from '../utils/formatters';
import {
  buildActivityFeed,
  buildWeeklyActivitySeries,
  computeAveragePipelineFit,
  computeInterviewReadiness,
  computeRoleFitMetrics,
  getTimeGreeting,
} from '../utils/careerMetrics';
import {StageIndicator} from './StageIndicator';
import {
  ApplicationActivityChart,
  PipelineStageFlow,
  SkillCapabilityRadar,
} from './PipelineVisuals';
import {VisualBanner} from './VisualBanner';
import {HERO_COMMAND_VISUAL} from '../data/initialCareerData';
import {Tooltip} from './Tooltip';

interface OverviewViewProps {
  profile: ResumeProfile;
  applications: JobApplication[];
  actions: ActionItem[];
  roadmap: RoadmapState;
  practicedCount: number;
  onToggleAction: (id: string) => void;
  onAddAction: (title: string, dueDate: string) => void;
  onDeleteAction: (id: string) => void;
  onNavigate: (section: WorkspaceSection) => void;
  onInspectApplication: (appId: string) => void;
  onJumpToPipelineStage: (stage: ApplicationStage) => void;
  onStartResumeTailor: (appId: string) => void;
  onStartInterviewPrep: (appId: string) => void;
}

export function OverviewView({
  profile,
  applications,
  actions,
  roadmap,
  practicedCount,
  onToggleAction,
  onAddAction,
  onDeleteAction,
  onNavigate,
  onInspectApplication,
  onJumpToPipelineStage,
  onStartResumeTailor,
  onStartInterviewPrep,
}: OverviewViewProps) {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDate, setNewTaskDate] = useState('2026-12-10');

  const activeApps = applications.filter((a) => a.stage !== 'Archived');
  const interviewingApps = activeApps.filter((a) => a.stage === 'Interviewing');
  const offerApps = activeApps.filter((a) => a.stage === 'Offer');
  const highestComp =
    offerApps.length > 0
      ? Math.max(...offerApps.map(getTotalCompensation))
      : activeApps.length > 0
        ? Math.round(
            activeApps.reduce((sum, app) => sum + getTotalCompensation(app), 0) /
              activeApps.length
          )
        : 0;

  const avgFitPct = useMemo(
    () => computeAveragePipelineFit(applications, profile),
    [applications, profile]
  );

  const readinessPct = useMemo(
    () => computeInterviewReadiness(applications, roadmap, practicedCount),
    [applications, roadmap, practicedCount]
  );

  const weeklyActivity = useMemo(
    () => buildWeeklyActivitySeries(applications, actions),
    [applications, actions]
  );

  const activityFeed = useMemo(
    () => buildActivityFeed(applications, actions, roadmap),
    [applications, actions, roadmap]
  );

  const topMissingKeywords = useMemo(() => {
    const counts = new Map<string, number>();
    for (const app of activeApps) {
      const {missingTerms} = computeRoleFitMetrics(app, profile);
      for (const term of missingTerms) {
        counts.set(term, (counts.get(term) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([term]) => term);
  }, [activeApps, profile]);

  const completedMilestones = roadmap.milestones.filter((m) => m.completed).length;
  const firstName = profile.fullName.split(' ')[0] || profile.fullName;

  const upcomingTimeline = useMemo(() => {
    return activeApps
      .filter((a) => a.stage === 'Interviewing' || a.stage === 'Offer' || Boolean(a.nextActionDate))
      .slice()
      .sort((a, b) => {
        if (!a.nextActionDate && !b.nextActionDate) return 0;
        if (!a.nextActionDate) return 1;
        if (!b.nextActionDate) return -1;
        return a.nextActionDate.localeCompare(b.nextActionDate);
      })
      .slice(0, 4);
  }, [activeApps]);

  const handleCreateTask = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onAddAction(trimmed, newTaskDate);
    setNewTaskTitle('');
  };

  return (
    <div className="space-y-9">
      {/* Asymmetric Editorial Masthead */}
      <VisualBanner
        imageSrc={HERO_COMMAND_VISUAL}
        imageAlt="Architectural smoked glass monoliths representing career trajectory"
        eyebrow={`${getTimeGreeting()}, ${firstName} · ${profile.currentTitle}`}
        title="Career Command Center"
        subtitle={`Targeting ${profile.targetRole} in ${profile.location}. ${activeApps.length} active opportunities tracked with ${interviewingApps.length} live interview loops.`}
        actions={
          <>
            <button
              type="button"
              onClick={() => onNavigate('interview')}
              className="px-4 py-2 text-xs font-semibold text-white dark:text-zinc-950 bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Launch Interview Lab
            </button>
            <button
              type="button"
              onClick={() => onNavigate('resume')}
              className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Open Resume Studio
            </button>
          </>
        }
        rightVisual={
          <div className="flex items-end justify-between gap-4 text-white">
            <div>
              <p className="font-mono text-[10px] text-blue-300">
                Trajectory Index
              </p>
              <p className="font-editorial text-2xl font-medium tabular-nums">
                {formatCurrencyCompact(highestComp)}
              </p>
              <p className="text-[11px] text-zinc-300">
                {offerApps.length > 0 ? 'Highest active offer' : 'Pipeline average'}
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-[11px] text-zinc-300 tabular-nums">
                {avgFitPct}% Fit · {readinessPct}% Ready
              </p>
            </div>
          </div>
        }
      />

      {/* Full-Width Swiss Architectural KPI Strip */}
      <section
        aria-label="Career metrics summary"
        className="bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 dark:divide-zinc-800/90"
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              01 · Active Pipeline
            </span>
            <Tooltip label="Active roles excluding archived entries">
              <Info className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            </Tooltip>
          </div>
          <p className="mt-3 font-editorial text-3xl sm:text-4xl font-medium text-zinc-950 dark:text-white tabular-nums">
            {activeApps.length}
          </p>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {interviewingApps.length} interviewing · {offerApps.length} offer
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              02 · {offerApps.length > 0 ? 'Top Active Offer' : 'Avg. Comp'}
            </span>
            <Tooltip label="Annualized base + equity + bonus">
              <Info className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            </Tooltip>
          </div>
          <p className="mt-3 font-editorial text-3xl sm:text-4xl font-medium text-zinc-950 dark:text-white tabular-nums">
            {formatCurrencyCompact(highestComp)}
          </p>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            Target · {formatCurrencyCompact(roadmap.targetComp)}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              03 · Role-Fit Match
            </span>
            <Tooltip label="Computed from JD domain term overlap with your master resume">
              <Info className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            </Tooltip>
          </div>
          <p className="mt-3 font-editorial text-3xl sm:text-4xl font-medium text-blue-700 dark:text-blue-400 tabular-nums">
            {avgFitPct}%
          </p>
          <div className="mt-2.5 h-1 w-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-blue-600 dark:bg-blue-500 transition-all duration-300"
              style={{width: `${avgFitPct}%`}}
            />
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              04 · Interview Readiness
            </span>
            <Tooltip label="Derived from roadmap milestones, role analyses, and mock practice">
              <Info className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            </Tooltip>
          </div>
          <p className="mt-3 font-editorial text-3xl sm:text-4xl font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
            {readinessPct}%
          </p>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {completedMilestones}/{roadmap.milestones.length} milestones · {practicedCount} mocks
          </p>
        </div>
      </section>

      {/* Asymmetric Analytics Band: Pipeline Flow + Velocity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <section className="xl:col-span-7 bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg p-6 space-y-5">
          <div>
            <h3 className="font-editorial text-xl font-medium text-zinc-950 dark:text-white">
              Hiring Pipeline Architecture
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Interactive conversion flow — select any stage node to inspect roles
            </p>
          </div>
          <PipelineStageFlow
            applications={applications}
            onSelectStage={onJumpToPipelineStage}
          />
        </section>

        <section className="xl:col-span-5 bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg p-6 space-y-5">
          <div>
            <h3 className="font-editorial text-xl font-medium text-zinc-950 dark:text-white">
              Weekly Momentum
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Outreach touches, active roles, and scheduled loops
            </p>
          </div>
          <ApplicationActivityChart data={weeklyActivity} />
        </section>
      </div>

      {/* Dossier Ledger & Capability Alignment Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <section className="xl:col-span-7 bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-editorial text-xl font-medium text-zinc-950 dark:text-white">
                Active Applications Ledger
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Select any row to open the full role dossier
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pipeline')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              <span>Open Pipeline</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {activeApps.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-zinc-950 dark:text-white">
                No active applications
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Add a role to unlock role-fit scoring and interview timelines.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <th className="py-2.5 px-6 font-medium">Company &amp; Role</th>
                    <th className="py-2.5 px-3 font-medium">Stage</th>
                    <th className="py-2.5 px-3 font-medium text-right">Fit</th>
                    <th className="py-2.5 px-3 font-medium text-right">Total Comp</th>
                    <th className="py-2.5 px-6 font-medium text-right">Next Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/80 text-sm">
                  {activeApps.slice(0, 6).map((app) => {
                    const {matchPct} = computeRoleFitMetrics(app, profile);
                    return (
                      <tr
                        key={app.id}
                        onClick={() => onInspectApplication(app.id)}
                        className="hover:bg-zinc-50 dark:hover:bg-zinc-900/70 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-6">
                          <div className="flex items-center gap-3">
                            <span
                              aria-hidden="true"
                              className="h-8 w-8 shrink-0 rounded-sm bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center font-mono text-[11px] font-semibold text-zinc-700 dark:text-zinc-200"
                            >
                              {app.company.slice(0, 2).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold text-zinc-950 dark:text-zinc-100">
                                {app.company}
                              </p>
                              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-[200px]">
                                {app.roleTitle}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <StageIndicator stage={app.stage} />
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                          {matchPct}%
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-xs font-medium text-zinc-700 dark:text-zinc-300 tabular-nums whitespace-nowrap">
                          {formatCurrencyCompact(getTotalCompensation(app))}
                        </td>
                        <td className="py-3.5 px-6 text-right text-xs text-zinc-600 dark:text-zinc-400 font-mono tabular-nums whitespace-nowrap">
                          {formatShortDate(app.nextActionDate)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="xl:col-span-5 bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg p-6 space-y-5">
          <div>
            <h3 className="font-editorial text-xl font-medium text-zinc-950 dark:text-white">
              Capability Alignment
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Master profile strength vs. live pipeline demand
            </p>
          </div>

          <SkillCapabilityRadar profile={profile} applications={applications} />

          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-950 dark:text-zinc-100">
              <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>Strategic Intelligence Brief</span>
            </div>
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              {topMissingKeywords.length > 0
                ? `Across active roles, surfacing "${topMissingKeywords.join('", "')}" in your experience bullets will raise average JD keyword alignment.`
                : 'Your master profile strongly covers the core technical terms across your active pipeline.'}
            </p>
            {activeApps[0] && (
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onStartResumeTailor(activeApps[0].id)}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                >
                  Tailor for {activeApps[0].company}
                </button>
                <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => onStartInterviewPrep(activeApps[0].id)}
                  className="text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:underline"
                >
                  Prep {activeApps[0].company} round
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* 3-Column Swiss Hairline Workspace Band */}
      <div className="bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200 dark:divide-zinc-800/90">
        {/* Upcoming Schedule */}
        <section className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-editorial text-lg font-medium text-zinc-950 dark:text-white">
                Upcoming Schedule
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Next scheduled loops &amp; deadlines
              </p>
            </div>
            <CalendarClock className="h-4 w-4 text-zinc-400" aria-hidden="true" />
          </div>

          {upcomingTimeline.length === 0 ? (
            <p className="py-4 text-xs text-zinc-500 dark:text-zinc-400">
              No upcoming rounds or deadlines scheduled.
            </p>
          ) : (
            <ol className="space-y-3.5">
              {upcomingTimeline.map((app) => (
                <li
                  key={app.id}
                  className="flex items-start justify-between gap-3 pb-3 border-b last:border-b-0 last:pb-0 border-zinc-100 dark:border-zinc-800/80"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                      {app.company} · {app.stage}
                    </p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 line-clamp-2">
                      {app.nextAction || app.roleTitle}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onInspectApplication(app.id)}
                        className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartInterviewPrep(app.id)}
                        className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                      >
                        Prep Round
                      </button>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] font-medium text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
                    {formatShortDate(app.nextActionDate)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Priority Action Queue */}
        <section className="flex flex-col">
          <div className="px-6 pt-6 pb-4">
            <h3 className="font-editorial text-lg font-medium text-zinc-950 dark:text-white">
              Priority Action Queue
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Outreach &amp; preparation deliverables
            </p>
          </div>

          <form
            onSubmit={handleCreateTask}
            className="px-6 pb-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add action..."
              aria-label="New action item"
              className="flex-1 min-w-0 bg-[#F6F5F1] dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-blue-600"
            />
            <input
              type="date"
              value={newTaskDate}
              onChange={(e) => setNewTaskDate(e.target.value)}
              aria-label="Due date"
              className="bg-[#F6F5F1] dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-2 py-1.5 text-xs text-zinc-700 dark:text-zinc-200 font-mono tabular-nums focus:outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              aria-label="Add action item"
              className="p-1.5 bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 rounded-md transition-colors shrink-0"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>

          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800/80 max-h-64 overflow-y-auto">
            {actions.length === 0 ? (
              <li className="p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                No queued tasks.
              </li>
            ) : (
              actions.map((item) => (
                <li
                  key={item.id}
                  className="px-6 py-3 flex items-start justify-between gap-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-900/60 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onToggleAction(item.id)}
                    className="flex items-start gap-2.5 text-left flex-1 min-w-0"
                  >
                    <span
                      className={`mt-0.5 h-4 w-4 shrink-0 rounded-xs border flex items-center justify-center transition-colors ${
                        item.completed
                          ? 'bg-zinc-950 dark:bg-zinc-100 border-zinc-950 dark:border-zinc-100 text-white dark:text-zinc-950'
                          : 'border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900'
                      }`}
                    >
                      {item.completed && <Check className="h-3 w-3" aria-hidden="true" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-xs leading-relaxed ${
                          item.completed
                            ? 'line-through text-zinc-400 dark:text-zinc-500'
                            : 'text-zinc-800 dark:text-zinc-200 font-medium'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span className="block text-[11px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums mt-0.5">
                        Due {formatShortDate(item.dueDate)}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteAction(item.id)}
                    aria-label={`Remove ${item.title}`}
                    className="p-1 text-zinc-400 hover:text-red-500 rounded shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))
            )}
          </ul>
        </section>

        {/* Recent Activity Log */}
        <section className="p-6 space-y-4">
          <div>
            <h3 className="font-editorial text-lg font-medium text-zinc-950 dark:text-white">
              Recent Activity Log
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Latest updates across your career workspace
            </p>
          </div>

          {activityFeed.length === 0 ? (
            <p className="py-4 text-xs text-zinc-500 dark:text-zinc-400">
              No recent workspace activity yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {activityFeed.map((entry) => (
                <li
                  key={entry.id}
                  className="pb-3 border-b last:border-b-0 last:pb-0 border-zinc-100 dark:border-zinc-800/80"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (entry.appId && entry.targetSection === 'pipeline') {
                        onInspectApplication(entry.appId);
                      } else if (entry.appId && entry.targetSection === 'interview') {
                        onStartInterviewPrep(entry.appId);
                      } else {
                        onNavigate(entry.targetSection);
                      }
                    }}
                    className="w-full text-left group"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate">
                        {entry.title}
                      </p>
                      <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500 shrink-0 tabular-nums">
                        {entry.dateLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
                      {entry.detail}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
