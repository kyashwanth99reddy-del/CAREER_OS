import {useState, type FormEvent} from 'react';
import {ArrowUpRight, Check, Plus, Trash2} from 'lucide-react';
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
import {StageIndicator} from './StageIndicator';
import {PipelineStageFlow, SkillCapabilityRadar} from './PipelineVisuals';
import {VisualBanner} from './VisualBanner';
import {HERO_COMMAND_VISUAL} from '../data/initialCareerData';

interface OverviewViewProps {
  profile: ResumeProfile;
  applications: JobApplication[];
  actions: ActionItem[];
  roadmap: RoadmapState;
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
  const interviewingCount = activeApps.filter((a) => a.stage === 'Interviewing').length;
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

  const openActions = actions.filter((a) => !a.completed);
  const completedMilestones = roadmap.milestones.filter((m) => m.completed).length;

  const handleCreateTask = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onAddAction(trimmed, newTaskDate);
    setNewTaskTitle('');
  };

  return (
    <div className="space-y-8">
      <VisualBanner
        imageSrc={HERO_COMMAND_VISUAL}
        imageAlt="Architectural smoked glass monoliths representing career trajectory"
        title="Career Command Center"
        subtitle={`Targeting ${profile.targetRole} · ${profile.location} · ${activeApps.length} active roles`}
        actions={
          <>
            <button
              type="button"
              onClick={() => onNavigate('resume')}
              className="px-3.5 py-2 text-xs font-medium text-white bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-xs rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-400"
            >
              Open Resume Studio
            </button>
            <button
              type="button"
              onClick={() => onNavigate('interview')}
              className="px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-400"
            >
              Practice Interview
            </button>
          </>
        }
      />

      {/* 4-column KPI strip */}
      <section aria-label="Career metrics summary" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Pipeline</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {activeApps.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {interviewingCount} interviewing · {offerApps.length} offer
          </p>
        </div>

        <div className="bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {offerApps.length > 0 ? 'Highest Active Offer' : 'Avg. Pipeline Comp'}
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCurrencyCompact(highestComp)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Target benchmark · {formatCurrencyCompact(roadmap.targetComp)}
          </p>
        </div>

        <div className="bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Open Action Items</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {openActions.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {actions.length - openActions.length} completed this cycle
          </p>
        </div>

        <div className="bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Roadmap Milestones</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {completedMilestones} / {roadmap.milestones.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {roadmap.horizonMonths}-month progression plan
          </p>
        </div>
      </section>

      {/* Visual Intelligence Row: Pipeline Funnel + Capability Radar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section className="xl:col-span-8 bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Pipeline Flow & Stage Velocity
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Interactive funnel across stages — click any node to filter the ledger
              </p>
            </div>
          </div>
          <PipelineStageFlow
            applications={applications}
            onSelectStage={onJumpToPipelineStage}
          />
        </section>

        <section className="xl:col-span-4 bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Capability Alignment Matrix
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Profile strengths vs. active job requirements
            </p>
          </div>
          <div className="pt-3">
            <SkillCapabilityRadar profile={profile} applications={applications} />
          </div>
        </section>
      </div>

      {/* Main 2-column balanced workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Active Applications
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Select any role to inspect job alignment or launch AI prep
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pipeline')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500 rounded"
            >
              <span>Manage pipeline</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {activeApps.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-900 dark:text-white">No active applications</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Add your first target role to begin tracking stages and AI fit analysis.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-5 font-medium">Company & Role</th>
                    <th className="py-2.5 px-3 font-medium">Stage</th>
                    <th className="py-2.5 px-3 font-medium text-right">Total Comp</th>
                    <th className="py-2.5 px-5 font-medium text-right">Next Step</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-sm">
                  {activeApps.slice(0, 6).map((app) => (
                    <tr
                      key={app.id}
                      onClick={() => onInspectApplication(app.id)}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-5">
                        <p className="font-medium text-slate-900 dark:text-slate-100">{app.company}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[240px]">
                          {app.roleTitle}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <StageIndicator stage={app.stage} />
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs font-medium text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {formatCurrencyCompact(getTotalCompensation(app))}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <span className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
                          {formatShortDate(app.nextActionDate)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="xl:col-span-5 bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Priority Action Queue
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Track follow-ups, interview prep, and offer deadlines
            </p>
          </div>

          <form
            onSubmit={handleCreateTask}
            className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center gap-2"
          >
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add next career action..."
              aria-label="New action item"
              className="flex-1 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
            />
            <input
              type="date"
              value={newTaskDate}
              onChange={(e) => setNewTaskDate(e.target.value)}
              aria-label="Due date"
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg px-2.5 py-2 text-xs text-slate-700 dark:text-slate-200 font-mono tabular-nums focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
            />
            <button
              type="submit"
              aria-label="Add action item"
              className="inline-flex items-center justify-center p-2 bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 text-white rounded-lg transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>

          <ul className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {actions.length === 0 ? (
              <li className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No queued tasks. Add an outreach or prep item above.
              </li>
            ) : (
              actions.map((item) => (
                <li
                  key={item.id}
                  className="px-5 py-3 flex items-start justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onToggleAction(item.id)}
                    className="flex items-start gap-3 text-left flex-1 min-w-0 focus-visible:outline-2 focus-visible:outline-blue-500 rounded"
                  >
                    <span
                      className={`mt-0.5 h-4 w-4 shrink-0 rounded border flex items-center justify-center transition-colors ${
                        item.completed
                          ? 'bg-blue-700 dark:bg-blue-600 border-blue-700 dark:border-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                      }`}
                    >
                      {item.completed && <Check className="h-3 w-3" aria-hidden="true" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-xs leading-relaxed ${
                          item.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-800 dark:text-slate-200 font-medium'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                        Due {formatShortDate(item.dueDate)}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteAction(item.id)}
                    aria-label={`Remove ${item.title}`}
                    className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>

      {/* Direct AI Workflows Strip */}
      {activeApps.length > 0 && (
        <section className="bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Immediate AI Leverage
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Launch role-specific resume tailoring or interview simulation from your active pipeline
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
            {activeApps.slice(0, 3).map((app, index) => (
              <div
                key={app.id}
                className={index > 0 ? 'pt-4 md:pt-0 md:pl-6' : ''}
              >
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {app.company} · {app.stage}
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {app.roleTitle}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                  {app.nextAction || 'Ready for targeted resume alignment and interview prep.'}
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onStartResumeTailor(app.id)}
                    className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-500 rounded"
                  >
                    Tailor Resume
                  </button>
                  <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => onStartInterviewPrep(app.id)}
                    className="text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-500 rounded"
                  >
                    Prep Interview
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
