import {useEffect, useMemo, useState, type DragEvent} from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  GripVertical,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ApplicationStage,
  JobApplication,
  ResumeProfile,
  RoleAnalysis,
  WorkMode,
} from '../types/career';
import {analyzeRoleFit} from '../services/careerApi';
import {
  STAGE_ORDER,
  formatCurrency,
  formatCurrencyCompact,
  formatShortDate,
  getTotalCompensation,
} from '../utils/formatters';
import {computeRoleFitMetrics} from '../utils/careerMetrics';
import {StageIndicator} from './StageIndicator';
import {StageTrackGraphic} from './PipelineVisuals';

interface PipelineViewProps {
  applications: JobApplication[];
  profile: ResumeProfile;
  selectedAppId: string | null;
  initialStageFilter?: 'All' | ApplicationStage;
  onSelectApp: (id: string | null) => void;
  onUpdateApp: (id: string, updates: Partial<JobApplication>) => void;
  onDeleteApp: (id: string) => void;
  onOpenAddModal: () => void;
  onStartResumeTailor: (appId: string) => void;
  onStartInterviewPrep: (appId: string) => void;
  onNotify: (title: string, tone?: 'success' | 'info' | 'error') => void;
}

type FilterOption = 'All' | ApplicationStage;
type WorkModeFilter = 'All' | WorkMode;
type SortOption = 'date' | 'comp' | 'fit';
type LayoutMode = 'table' | 'board';

const FILTER_OPTIONS: FilterOption[] = ['All', ...STAGE_ORDER];
const KANBAN_STAGES: ApplicationStage[] = [
  'Saved',
  'Applied',
  'Interviewing',
  'Offer',
];

export function PipelineView({
  applications,
  profile,
  selectedAppId,
  initialStageFilter = 'All',
  onSelectApp,
  onUpdateApp,
  onDeleteApp,
  onOpenAddModal,
  onStartResumeTailor,
  onStartInterviewPrep,
  onNotify,
}: PipelineViewProps) {
  const [stageFilter, setStageFilter] = useState<FilterOption>(initialStageFilter);
  const [workModeFilter, setWorkModeFilter] = useState<WorkModeFilter>('All');
  const [sortBy, setSortBy] = useState<SortOption>('date');
  const [searchQuery, setSearchQuery] = useState('');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('table');
  const [analyzingAppId, setAnalyzingAppId] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [copiedOutreach, setCopiedOutreach] = useState(false);

  const [draggedAppId, setDraggedAppId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<ApplicationStage | null>(null);

  useEffect(() => {
    setStageFilter(initialStageFilter);
  }, [initialStageFilter]);

  const filteredApps = useMemo(() => {
    const filtered = applications.filter((app) => {
      const matchesStage = stageFilter === 'All' || app.stage === stageFilter;
      const matchesMode =
        workModeFilter === 'All' || app.workMode === workModeFilter;
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        app.company.toLowerCase().includes(query) ||
        app.roleTitle.toLowerCase().includes(query) ||
        app.location.toLowerCase().includes(query);
      return matchesStage && matchesMode && matchesSearch;
    });

    return filtered.slice().sort((a, b) => {
      if (sortBy === 'comp') {
        return getTotalCompensation(b) - getTotalCompensation(a);
      }
      if (sortBy === 'fit') {
        return (
          computeRoleFitMetrics(b, profile).matchPct -
          computeRoleFitMetrics(a, profile).matchPct
        );
      }
      if (!a.nextActionDate && !b.nextActionDate) return 0;
      if (!a.nextActionDate) return 1;
      if (!b.nextActionDate) return -1;
      return a.nextActionDate.localeCompare(b.nextActionDate);
    });
  }, [applications, stageFilter, workModeFilter, sortBy, searchQuery, profile]);

  const selectedApp =
    applications.find((a) => a.id === selectedAppId) ?? filteredApps[0] ?? null;

  const isSelectedAppAnalyzing = Boolean(selectedApp && analyzingAppId === selectedApp.id);

  useEffect(() => {
    setCopiedOutreach(false);
    setAnalysisError(null);
  }, [selectedApp?.id]);

  const selectedFit = useMemo(
    () => (selectedApp ? computeRoleFitMetrics(selectedApp, profile) : null),
    [selectedApp, profile]
  );

  const handleAnalyzeRole = async (app: JobApplication) => {
    if (!app.jobDescription.trim()) {
      setAnalysisError('Add a job description for this role before running AI fit analysis.');
      return;
    }

    setAnalyzingAppId(app.id);
    setAnalysisError(null);

    try {
      const result = await analyzeRoleFit({
        roleTitle: app.roleTitle,
        company: app.company,
        jobDescription: app.jobDescription,
        resumeSummary: `${profile.headline}\n${profile.summary}`,
        skills: profile.skills,
        experiences: profile.experiences,
      });

      const analysis: RoleAnalysis = {
        ...result,
        analyzedAt: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        }),
      };

      onUpdateApp(app.id, {analysis});
      onNotify(`AI role-fit brief updated for ${app.company}`, 'success');
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : 'Unable to analyze role alignment.'
      );
    } finally {
      setAnalyzingAppId((prev) => (prev === app.id ? null : prev));
    }
  };

  const handleCopyOutreach = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedOutreach(true);
      onNotify('Outreach draft copied to clipboard', 'success');
      window.setTimeout(() => setCopiedOutreach(false), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleDropOnStage = (e: DragEvent<HTMLDivElement>, targetStage: ApplicationStage) => {
    e.preventDefault();
    const appId = draggedAppId || e.dataTransfer.getData('text/plain');
    setDraggedAppId(null);
    setDragOverStage(null);
    if (!appId) return;
    const targetApp = applications.find((a) => a.id === appId);
    if (!targetApp || targetApp.stage === targetStage) return;
    onUpdateApp(appId, {stage: targetStage});
    onNotify(`Moved ${targetApp.company} to ${targetStage}`, 'success');
  };

  const activeTotal = applications.filter((a) => a.stage !== 'Archived').length;

  return (
    <div className="space-y-6">
      {/* Editorial Masthead */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800/90 pb-6">
        <div>
          <p className="font-mono text-xs text-blue-700 dark:text-blue-400">
            Active Recruitment Dossier
          </p>
          <h2 className="mt-1 font-editorial text-3xl sm:text-4xl font-medium tracking-tight text-zinc-950 dark:text-white">
            Application Pipeline
          </h2>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
            Evaluate target opportunities, track interview progression, and generate tailored hiring manager outreach.
          </p>
        </div>

        <div className="flex items-center gap-6 text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
          <span>{activeTotal} active</span>
          <span aria-hidden="true">·</span>
          <span>
            {applications.filter((a) => a.stage === 'Interviewing').length} interviewing
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
            {applications.filter((a) => a.stage === 'Offer').length} offers
          </span>
        </div>
      </div>

      {/* Advanced Filter, Sort & View Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-zinc-200/60 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md overflow-x-auto">
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setStageFilter(option)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                stageFilter === option
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
              }`}
            >
              {option}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-56 min-w-[180px]">
            <Search
              className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search company or role..."
              aria-label="Filter applications"
              className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md pl-9 pr-3 py-2 text-xs text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-blue-600"
            />
          </div>

          <select
            value={workModeFilter}
            onChange={(e) => setWorkModeFilter(e.target.value as WorkModeFilter)}
            aria-label="Filter by work mode"
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 focus:outline-none focus:border-blue-600"
          >
            <option value="All">All Modes</option>
            <option value="Remote">Remote</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Onsite">Onsite</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort applications"
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 focus:outline-none focus:border-blue-600"
          >
            <option value="date">Sort: Target Date</option>
            <option value="comp">Sort: Total Comp</option>
            <option value="fit">Sort: Role Fit %</option>
          </select>

          <div className="flex items-center gap-1 p-1 bg-zinc-200/60 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md shrink-0">
            <button
              type="button"
              onClick={() => setLayoutMode('table')}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                layoutMode === 'table'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
              }`}
            >
              Ledger
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('board')}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                layoutMode === 'board'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
              }`}
            >
              Kanban Board
            </button>
          </div>
        </div>
      </div>

      {applications.length === 0 ? (
        <div className="bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 rounded-lg p-12 text-center">
          <h3 className="font-editorial text-xl font-medium text-zinc-950 dark:text-white">
            Your application pipeline is empty
          </h3>
          <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
            Track roles, compensation packages, interview schedules, and AI role-fit briefings in one place.
          </p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="mt-5 px-4 py-2 text-sm font-semibold text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 rounded-md transition-colors whitespace-nowrap"
          >
            Add First Application
          </button>
        </div>
      ) : filteredApps.length === 0 ? (
        <div className="bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 rounded-lg p-10 text-center">
          <p className="text-sm font-medium text-zinc-950 dark:text-white">
            No applications match your current filter
          </p>
          <button
            type="button"
            onClick={() => {
              setStageFilter('All');
              setWorkModeFilter('All');
              setSearchQuery('');
            }}
            className="mt-3 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
          >
            Reset all filters
          </button>
        </div>
      ) : layoutMode === 'board' ? (
        <div className="space-y-3">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Drag cards between columns to update stage, or click any card to inspect the full role dossier.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
            {KANBAN_STAGES.map((stage) => {
              const stageApps = filteredApps.filter((a) => a.stage === stage);
              const isDropTarget = dragOverStage === stage;
              return (
                <div
                  key={stage}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverStage(stage);
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setDragOverStage((prev) => (prev === stage ? null : prev));
                    }
                  }}
                  onDrop={(e) => handleDropOnStage(e, stage)}
                  className={`bg-white dark:bg-[#111114] border rounded-lg overflow-hidden transition-colors min-h-[280px] ${
                    isDropTarget
                      ? 'border-blue-600 ring-1 ring-blue-600/30'
                      : 'border-zinc-200 dark:border-zinc-800'
                  }`}
                >
                  <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 flex items-center justify-between">
                    <StageIndicator stage={stage} />
                    <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                      {stageApps.length}
                    </span>
                  </div>
                  <div className="p-2.5 space-y-2.5">
                    {stageApps.length === 0 ? (
                      <p className="py-8 text-center text-xs text-zinc-400 dark:text-zinc-500">
                        Drop role here
                      </p>
                    ) : (
                      stageApps.map((app) => {
                        const {matchPct} = computeRoleFitMetrics(app, profile);
                        return (
                          <div
                            key={app.id}
                            draggable
                            onDragStart={(e) => {
                              setDraggedAppId(app.id);
                              e.dataTransfer.setData('text/plain', app.id);
                              e.dataTransfer.effectAllowed = 'move';
                            }}
                            onDragEnd={() => {
                              setDraggedAppId(null);
                              setDragOverStage(null);
                            }}
                            onClick={() => {
                              onSelectApp(app.id);
                              setLayoutMode('table');
                            }}
                            className={`p-3.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-[#F6F5F1]/60 dark:bg-zinc-900/70 hover:border-zinc-400 dark:hover:border-zinc-600 cursor-grab active:cursor-grabbing transition-all ${
                              draggedAppId === app.id ? 'opacity-50' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  aria-hidden="true"
                                  className="h-7 w-7 shrink-0 rounded-sm bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center font-mono text-[10px] font-bold text-zinc-700 dark:text-zinc-200"
                                >
                                  {app.company.slice(0, 2).toUpperCase()}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100 truncate">
                                    {app.company}
                                  </p>
                                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                                    {app.workMode}
                                  </p>
                                </div>
                              </div>
                              <GripVertical
                                className="h-3.5 w-3.5 text-zinc-400 shrink-0"
                                aria-hidden="true"
                              />
                            </div>
                            <p className="mt-2 text-xs font-medium text-zinc-800 dark:text-zinc-200 line-clamp-2">
                              {app.roleTitle}
                            </p>
                            <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono tabular-nums">
                              <span className="text-zinc-600 dark:text-zinc-300">
                                {formatCurrencyCompact(getTotalCompensation(app))}
                              </span>
                              <span className="text-blue-700 dark:text-blue-400 font-semibold">
                                {matchPct}% fit
                              </span>
                            </div>
                            <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-400 dark:text-zinc-500 font-mono tabular-nums">
                              <span>{formatShortDate(app.nextActionDate)}</span>
                              <StageTrackGraphic stage={app.stage} />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Applications Table */}
          <div className="xl:col-span-7 bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <th className="py-2.5 px-5 font-medium">Role</th>
                    <th className="py-2.5 px-3 font-medium">Stage</th>
                    <th className="py-2.5 px-3 font-medium text-right">Fit</th>
                    <th className="py-2.5 px-3 font-medium text-right">Comp</th>
                    <th className="py-2.5 px-5 font-medium text-right">Target Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/80 text-sm">
                  {filteredApps.map((app) => {
                    const isSelected = selectedApp?.id === app.id;
                    const {matchPct} = computeRoleFitMetrics(app, profile);
                    return (
                      <tr
                        key={app.id}
                        onClick={() => {
                          onSelectApp(app.id);
                          setAnalysisError(null);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-zinc-100/90 dark:bg-zinc-900'
                            : 'hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
                        }`}
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <span
                              aria-hidden="true"
                              className={`h-9 w-9 shrink-0 rounded-sm border flex items-center justify-center font-mono text-xs font-bold ${
                                isSelected
                                  ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950 border-zinc-950 dark:border-zinc-100'
                                  : 'bg-zinc-100 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200'
                              }`}
                            >
                              {app.company.slice(0, 2).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold text-zinc-950 dark:text-zinc-100">
                                {app.company}
                              </p>
                              <p className="text-xs text-zinc-600 dark:text-zinc-300 truncate max-w-[200px]">
                                {app.roleTitle}
                              </p>
                              <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5">
                                {app.workMode} · {app.location}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="space-y-1.5">
                            <StageIndicator stage={app.stage} />
                            <div>
                              <StageTrackGraphic stage={app.stage} />
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 tabular-nums whitespace-nowrap">
                          {matchPct}%
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-xs font-medium text-zinc-800 dark:text-zinc-200 tabular-nums whitespace-nowrap">
                          {formatCurrencyCompact(getTotalCompensation(app))}
                        </td>
                        <td className="py-3.5 px-5 text-right text-xs text-zinc-600 dark:text-zinc-400 font-mono tabular-nums whitespace-nowrap">
                          {formatShortDate(app.nextActionDate)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Role Dossier & AI Fit Workbench */}
          {selectedApp && selectedFit && (
            <div className="xl:col-span-5 bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg p-6 space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="h-11 w-11 shrink-0 rounded-sm bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950 flex items-center justify-center font-mono text-sm font-bold"
                  >
                    {selectedApp.company.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {selectedApp.company} · {selectedApp.workMode} · {selectedApp.location}
                    </p>
                    <h3 className="mt-1 font-editorial text-xl font-medium text-zinc-950 dark:text-white text-balance">
                      {selectedApp.roleTitle}
                    </h3>
                    <div className="mt-2">
                      <StageTrackGraphic stage={selectedApp.stage} />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {/^https?:\/\//i.test(selectedApp.url) && (
                    <a
                      href={selectedApp.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Open job posting"
                      className="p-2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteApp(selectedApp.id);
                      onSelectApp(null);
                      onNotify(`Removed ${selectedApp.company} from pipeline`, 'info');
                    }}
                    aria-label={`Delete ${selectedApp.company} application`}
                    className="p-2 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-md transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Deterministic Role-Fit Breakdown */}
              <div className="p-4 rounded-md bg-[#F6F5F1] dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                    Role-Fit Match
                  </span>
                  <span className="font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                    {selectedFit.matchPct}%
                  </span>
                </div>
                <div className="h-1 w-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 dark:bg-blue-500 transition-all duration-300"
                    style={{width: `${selectedFit.matchPct}%`}}
                  />
                </div>
                {selectedFit.matchedTerms.length > 0 && (
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                    Matched: {selectedFit.matchedTerms.slice(0, 5).join(' · ')}
                  </p>
                )}
              </div>

              {/* Stage & Comp Summary */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                    Pipeline Stage
                  </label>
                  <select
                    value={selectedApp.stage}
                    onChange={(e) => {
                      const nextStage = e.target.value as ApplicationStage;
                      onUpdateApp(selectedApp.id, {stage: nextStage});
                      onNotify(`Updated ${selectedApp.company} to ${nextStage}`, 'info');
                    }}
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2 text-xs font-medium text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-blue-600"
                  >
                    {STAGE_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                    Total Compensation
                  </p>
                  <p className="text-sm font-mono font-semibold text-zinc-950 dark:text-white tabular-nums py-1">
                    {formatCurrency(getTotalCompensation(selectedApp))}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                    {formatCurrencyCompact(selectedApp.compensationBase)} base ·{' '}
                    {formatCurrencyCompact(selectedApp.compensationEquity)} eq
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Next Action &amp; Schedule
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={selectedApp.nextAction}
                    onChange={(e) =>
                      onUpdateApp(selectedApp.id, {nextAction: e.target.value})
                    }
                    className="flex-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2 text-xs text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-blue-600"
                  />
                  <input
                    type="date"
                    value={selectedApp.nextActionDate}
                    onChange={(e) =>
                      onUpdateApp(selectedApp.id, {nextActionDate: e.target.value})
                    }
                    className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-2.5 py-2 text-xs font-mono tabular-nums text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Job Description
                </label>
                <textarea
                  rows={4}
                  value={selectedApp.jobDescription}
                  onChange={(e) =>
                    onUpdateApp(selectedApp.id, {jobDescription: e.target.value})
                  }
                  placeholder="Paste job requirements to unlock tailored AI fit analysis..."
                  className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 focus:outline-none focus:border-blue-600"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  disabled={isSelectedAppAnalyzing}
                  onClick={() => handleAnalyzeRole(selectedApp)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isSelectedAppAnalyzing ? 'Analyzing Fit...' : 'Analyze Role Fit'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onStartResumeTailor(selectedApp.id)}
                  className="px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  Tailor Resume
                </button>

                <button
                  type="button"
                  onClick={() => onStartInterviewPrep(selectedApp.id)}
                  className="px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  Prep Interview
                </button>
              </div>

              {analysisError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 rounded-md text-xs text-red-800 dark:text-red-300"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{analysisError}</span>
                </div>
              )}

              {isSelectedAppAnalyzing && (
                <div className="space-y-3 pt-2 animate-pulse" aria-label="Loading analysis">
                  <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-3/4" />
                  <div className="h-3 bg-zinc-100 dark:bg-zinc-800/70 rounded w-full" />
                  <div className="h-3 bg-zinc-100 dark:bg-zinc-800/70 rounded w-5/6" />
                </div>
              )}

              {!isSelectedAppAnalyzing && selectedApp.analysis && (
                <div className="space-y-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-center justify-between">
                    <h4 className="font-editorial text-base font-medium text-zinc-950 dark:text-white">
                      AI Role Fit &amp; Positioning Brief
                    </h4>
                    <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
                      Updated {selectedApp.analysis.analyzedAt}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {selectedApp.analysis.fitSummary}
                  </p>

                  <div>
                    <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100 mb-1.5">
                      Alignment Strengths
                    </p>
                    <ul className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-300 list-disc pl-4">
                      {selectedApp.analysis.strengths.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100 mb-1.5">
                      Gaps to Address
                    </p>
                    <ul className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-300 list-disc pl-4">
                      {selectedApp.analysis.gaps.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100 mb-1">
                      Recommended Thesis
                    </p>
                    <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                      {selectedApp.analysis.recommendedAngle}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800">
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                        Hiring Manager Outreach Draft
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyOutreach(selectedApp.analysis?.outreachMessage || '')
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        {copiedOutreach ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copy note</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300 bg-[#F6F5F1] dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 rounded-md p-3">
                      {selectedApp.analysis.outreachMessage}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
