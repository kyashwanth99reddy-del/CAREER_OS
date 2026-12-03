import {useEffect, useState} from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ApplicationStage,
  JobApplication,
  ResumeProfile,
  RoleAnalysis,
} from '../types/career';
import {analyzeRoleFit} from '../services/careerApi';
import {
  STAGE_ORDER,
  formatCurrency,
  formatCurrencyCompact,
  formatShortDate,
  getTotalCompensation,
} from '../utils/formatters';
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
}

type FilterOption = 'All' | ApplicationStage;
type LayoutMode = 'table' | 'board';

const FILTER_OPTIONS: FilterOption[] = ['All', ...STAGE_ORDER];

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
}: PipelineViewProps) {
  const [stageFilter, setStageFilter] = useState<FilterOption>(initialStageFilter);
  const [searchQuery, setSearchQuery] = useState('');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('table');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [copiedOutreach, setCopiedOutreach] = useState(false);

  useEffect(() => {
    setStageFilter(initialStageFilter);
  }, [initialStageFilter]);

  const filteredApps = applications.filter((app) => {
    const matchesStage = stageFilter === 'All' || app.stage === stageFilter;
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      app.company.toLowerCase().includes(query) ||
      app.roleTitle.toLowerCase().includes(query) ||
      app.location.toLowerCase().includes(query);
    return matchesStage && matchesSearch;
  });

  const selectedApp =
    applications.find((a) => a.id === selectedAppId) ?? filteredApps[0] ?? null;

  const handleAnalyzeRole = async (app: JobApplication) => {
    if (!app.jobDescription.trim()) {
      setAnalysisError('Add a job description for this role before running AI fit analysis.');
      return;
    }

    setIsAnalyzing(true);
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
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : 'Unable to analyze role alignment.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCopyOutreach = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedOutreach(true);
      window.setTimeout(() => setCopiedOutreach(false), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setStageFilter(option)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500 ${
                stageFilter === option
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {option}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter company or role..."
              aria-label="Filter applications"
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setLayoutMode('table')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                layoutMode === 'table'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Table
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('board')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                layoutMode === 'board'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Board
            </button>
          </div>
        </div>
      </div>

      {applications.length === 0 ? (
        <div className="bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Your application pipeline is empty
          </h3>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Track roles, compensation packages, interview dates, and AI role-fit briefings in one ledger.
          </p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="mt-5 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap"
          >
            Add First Application
          </button>
        </div>
      ) : filteredApps.length === 0 ? (
        <div className="bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            No applications match your current filter
          </p>
          <button
            type="button"
            onClick={() => {
              setStageFilter('All');
              setSearchQuery('');
            }}
            className="mt-3 text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
          >
            Clear filters
          </button>
        </div>
      ) : layoutMode === 'board' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {(['Saved', 'Applied', 'Interviewing', 'Offer'] as ApplicationStage[]).map((stage) => {
            const stageApps = filteredApps.filter((a) => a.stage === stage);
            return (
              <div
                key={stage}
                className="bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex items-center justify-between">
                  <StageIndicator stage={stage} />
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {stageApps.length}
                  </span>
                </div>
                <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
                  {stageApps.length === 0 ? (
                    <p className="p-4 text-xs text-slate-400 dark:text-slate-500">
                      No roles in {stage}
                    </p>
                  ) : (
                    stageApps.map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => {
                          onSelectApp(app.id);
                          setLayoutMode('table');
                        }}
                        className="w-full text-left p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors block focus-visible:outline-2 focus-visible:outline-blue-500"
                      >
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {app.company}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                          {app.roleTitle}
                        </p>
                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          {formatCurrencyCompact(getTotalCompensation(app))} ·{' '}
                          {formatShortDate(app.nextActionDate)}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Applications Table */}
          <div className="xl:col-span-7 bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-4 font-medium">Role</th>
                    <th className="py-2.5 px-3 font-medium">Stage</th>
                    <th className="py-2.5 px-3 font-medium text-right">Comp</th>
                    <th className="py-2.5 px-4 font-medium text-right">Target Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-sm">
                  {filteredApps.map((app) => {
                    const isSelected = selectedApp?.id === app.id;
                    return (
                      <tr
                        key={app.id}
                        onClick={() => {
                          onSelectApp(app.id);
                          setAnalysisError(null);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-blue-50/60 dark:bg-blue-500/10'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <span
                              aria-hidden="true"
                              className="h-9 w-9 shrink-0 rounded-lg bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center font-display text-xs font-bold text-slate-700 dark:text-slate-200"
                            >
                              {app.company.slice(0, 2).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 dark:text-slate-100">
                                {app.company}
                              </p>
                              <p className="text-xs text-slate-600 dark:text-slate-300 truncate max-w-[210px]">
                                {app.roleTitle}
                              </p>
                              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                                {app.workMode} · {app.location}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="space-y-1.5">
                            <StageIndicator stage={app.stage} />
                            <div>
                              <StageTrackGraphic stage={app.stage} />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs font-medium text-slate-800 dark:text-slate-200 tabular-nums whitespace-nowrap">
                          {formatCurrencyCompact(getTotalCompensation(app))}
                        </td>
                        <td className="py-3 px-4 text-right text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
                          {formatShortDate(app.nextActionDate)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Role Detail & AI Fit Workbench */}
          {selectedApp && (
            <div className="xl:col-span-5 bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl p-6 space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="h-11 w-11 shrink-0 rounded-lg bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center font-display text-sm font-bold text-slate-800 dark:text-slate-100"
                  >
                    {selectedApp.company.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedApp.company} · {selectedApp.workMode} · {selectedApp.location}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white text-balance">
                      {selectedApp.roleTitle}
                    </h3>
                    <div className="mt-2">
                      <StageTrackGraphic stage={selectedApp.stage} />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {selectedApp.url && (
                    <a
                      href={selectedApp.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Open job posting"
                      className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteApp(selectedApp.id);
                      onSelectApp(null);
                    }}
                    aria-label={`Delete ${selectedApp.company} application`}
                    className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Quick Editable Stage & Comp Summary */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Pipeline Stage
                  </label>
                  <select
                    value={selectedApp.stage}
                    onChange={(e) =>
                      onUpdateApp(selectedApp.id, {
                        stage: e.target.value as ApplicationStage,
                      })
                    }
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
                  >
                    {STAGE_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Total Compensation
                  </p>
                  <p className="text-sm font-mono font-semibold text-slate-900 dark:text-white tabular-nums py-1.5">
                    {formatCurrency(getTotalCompensation(selectedApp))}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {formatCurrencyCompact(selectedApp.compensationBase)} base ·{' '}
                    {formatCurrencyCompact(selectedApp.compensationEquity)} eq
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Next Action
                </label>
                <input
                  type="text"
                  value={selectedApp.nextAction}
                  onChange={(e) =>
                    onUpdateApp(selectedApp.id, {nextAction: e.target.value})
                  }
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Job Description
                </label>
                <textarea
                  rows={4}
                  value={selectedApp.jobDescription}
                  onChange={(e) =>
                    onUpdateApp(selectedApp.id, {jobDescription: e.target.value})
                  }
                  placeholder="Paste job requirements to unlock tailored AI fit analysis..."
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => handleAnalyzeRole(selectedApp)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isAnalyzing ? 'Analyzing Fit...' : 'Analyze Role Fit'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onStartResumeTailor(selectedApp.id)}
                  className="px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Tailor Resume
                </button>

                <button
                  type="button"
                  onClick={() => onStartInterviewPrep(selectedApp.id)}
                  className="px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Prep Interview
                </button>
              </div>

              {analysisError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 rounded-lg text-xs text-red-800 dark:text-red-300"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{analysisError}</span>
                </div>
              )}

              {isAnalyzing && (
                <div className="space-y-3 pt-2 animate-pulse" aria-label="Loading analysis">
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 dark:bg-slate-800/70 rounded w-full" />
                  <div className="h-3 bg-slate-100 dark:bg-slate-800/70 rounded w-5/6" />
                </div>
              )}

              {!isAnalyzing && selectedApp.analysis && (
                <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      AI Role Fit & Positioning Brief
                    </h4>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500">
                      Updated {selectedApp.analysis.analyzedAt}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {selectedApp.analysis.fitSummary}
                  </p>

                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                      Alignment Strengths
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                      {selectedApp.analysis.strengths.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                      Gaps to Address
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                      {selectedApp.analysis.gaps.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1">
                      Recommended Thesis
                    </p>
                    <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {selectedApp.analysis.recommendedAngle}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Hiring Manager Outreach Draft
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyOutreach(selectedApp.analysis?.outreachMessage || '')
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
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
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-lg p-3">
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
