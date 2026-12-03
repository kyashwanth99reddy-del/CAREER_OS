import {useEffect, useMemo, useState} from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  History,
  MessageSquare,
  Send,
  Sparkles,
} from 'lucide-react';
import type {
  InterviewFeedbackResult,
  InterviewPrepResult,
  JobApplication,
  ResumeProfile,
  RoadmapState,
} from '../types/career';
import {
  evaluateInterviewAnswer,
  generateInterviewPrep,
} from '../services/careerApi';
import {INTERVIEW_LAB_VISUAL} from '../data/initialCareerData';
import {VisualBanner} from './VisualBanner';
import {KeywordCoverageRing} from './PipelineVisuals';
import {computeInterviewReadiness} from '../utils/careerMetrics';

interface InterviewLabViewProps {
  applications: JobApplication[];
  profile: ResumeProfile;
  roadmap: RoadmapState;
  practicedCount: number;
  preselectedAppId: string | null;
  onRecordPractice: () => void;
  onNotify?: (title: string, tone?: 'success' | 'info' | 'error') => void;
}

interface PracticeHistoryEntry {
  id: string;
  stage: string;
  company: string;
  question: string;
  verdict: string;
  wordCount: number;
  evaluatedAt: string;
}

const INTERVIEW_STAGES = [
  'Recruiter Screen',
  'Technical Deep Dive',
  'System Design',
  'Executive Behavioral',
] as const;

export function InterviewLabView({
  applications,
  profile,
  roadmap,
  practicedCount,
  preselectedAppId,
  onRecordPractice,
  onNotify,
}: InterviewLabViewProps) {
  const [selectedAppId, setSelectedAppId] = useState<string>(
    preselectedAppId || applications[0]?.id || ''
  );
  const [interviewStage, setInterviewStage] = useState<string>(
    'Technical Deep Dive'
  );
  const [isLoadingPrep, setIsLoadingPrep] = useState(false);
  const [prepError, setPrepError] = useState<string | null>(null);
  const [prepData, setPrepData] = useState<InterviewPrepResult | null>(null);
  const [expandedStarIds, setExpandedStarIds] = useState<Record<string, boolean>>({});

  const [activeQuestion, setActiveQuestion] = useState(
    'Walk me through a high-stakes architectural tradeoff you led where reliability and latency were in direct tension.'
  );
  const [candidateAnswer, setCandidateAnswer] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<InterviewFeedbackResult | null>(null);
  const [history, setHistory] = useState<PracticeHistoryEntry[]>([]);

  useEffect(() => {
    if (preselectedAppId && applications.some((a) => a.id === preselectedAppId)) {
      setSelectedAppId(preselectedAppId);
    }
  }, [preselectedAppId, applications]);

  const activeApp =
    applications.find((a) => a.id === selectedAppId) ?? applications[0] ?? null;

  const readinessPct = useMemo(
    () => computeInterviewReadiness(applications, roadmap, practicedCount),
    [applications, roadmap, practicedCount]
  );

  const starChecklist = useMemo(() => {
    const text = candidateAnswer.toLowerCase();
    const words = candidateAnswer.trim() ? candidateAnswer.trim().split(/\s+/).length : 0;
    const hasSituation =
      words >= 12 &&
      /\b(when|at|during|context|problem|bottleneck|incident|scale|team|legacy)\b/.test(
        text
      );
    const hasTask =
      words >= 20 &&
      /\b(goal|needed|responsible|owner|target|sla|slo|requirement|constraints|objective)\b/.test(
        text
      );
    const hasAction =
      words >= 30 &&
      /\b(built|designed|implemented|led|refactored|migrated|introduced|decided|architected|drove)\b/.test(
        text
      );
    const hasResult =
      /\b(\d+%|\d+ms|\d+x|reduced|improved|saved|increased|latency|reliability|shipped|zero)\b/.test(
        text
      );

    return [
      {key: 'S', label: 'Situation', met: hasSituation},
      {key: 'T', label: 'Task / Constraint', met: hasTask},
      {key: 'A', label: 'Direct Action', met: hasAction},
      {key: 'R', label: 'Measurable Result', met: hasResult},
    ];
  }, [candidateAnswer]);

  const handleGeneratePrep = async () => {
    setIsLoadingPrep(true);
    setPrepError(null);

    try {
      const result = await generateInterviewPrep({
        roleTitle: activeApp?.roleTitle || profile.targetRole,
        company: activeApp?.company || 'Target Company',
        interviewStage,
        jobDescription: activeApp?.jobDescription || '',
        resumeSummary: `${profile.headline}\n${profile.summary}`,
      });
      setPrepData(result);
      setExpandedStarIds({});
      if (result.questions.length > 0) {
        setActiveQuestion(result.questions[0].question);
        setFeedback(null);
      }
      onNotify?.(
        `Generated ${interviewStage} briefing for ${activeApp?.company || profile.targetRole}`,
        'success'
      );
    } catch (err) {
      setPrepError(
        err instanceof Error ? err.message : 'Unable to generate interview prep brief.'
      );
    } finally {
      setIsLoadingPrep(false);
    }
  };

  const handleEvaluateAnswer = async () => {
    if (!activeQuestion.trim() || !candidateAnswer.trim()) {
      setFeedbackError('Enter both an interview prompt and your practice response.');
      return;
    }

    setIsEvaluating(true);
    setFeedbackError(null);

    try {
      const companyName = activeApp?.company || 'Target Company';
      const result = await evaluateInterviewAnswer({
        roleTitle: activeApp?.roleTitle || profile.targetRole,
        company: companyName,
        interviewStage,
        question: activeQuestion,
        answer: candidateAnswer,
        resumeSummary: `${profile.headline}\n${profile.summary}`,
      });
      setFeedback(result);
      onRecordPractice();
      const words = candidateAnswer.trim().split(/\s+/).length;
      setHistory((prev) => [
        {
          id: `hist-${Date.now()}`,
          stage: interviewStage,
          company: companyName,
          question: activeQuestion,
          verdict: result.verdict,
          wordCount: words,
          evaluatedAt: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
        ...prev.slice(0, 5),
      ]);
      onNotify?.(`Evaluated practice response (${result.verdict})`, 'success');
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Unable to evaluate interview answer.'
      );
    } finally {
      setIsEvaluating(false);
    }
  };

  const renderVerdict = (verdict: string) => {
    if (verdict === 'Strong') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>Verdict: Strong Signal</span>
        </span>
      );
    }
    if (verdict === 'Needs Work') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <span>Verdict: Needs Sharpening</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400">
        <MessageSquare className="h-4 w-4" aria-hidden="true" />
        <span>Verdict: Solid Foundation</span>
      </span>
    );
  };

  const inputClass =
    'w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2 text-sm text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-blue-600';

  return (
    <div className="space-y-8">
      <VisualBanner
        compact
        imageSrc={INTERVIEW_LAB_VISUAL}
        imageAlt="Architectural dark acoustic chamber with cobalt harmonic wave"
        eyebrow="Executive Briefing & Coaching Room"
        title="AI Interview Lab"
        subtitle="Generate round-specific interview briefings, verify STAR structure live, and rehearse answers with committee critique."
        rightVisual={
          <div className="flex items-end justify-between gap-4 text-white">
            <div>
              <p className="font-mono text-[10px] text-blue-300">
                Readiness Index
              </p>
              <p className="font-editorial text-2xl font-medium tabular-nums">
                {readinessPct}% Ready
              </p>
            </div>
            <p className="font-mono text-[11px] text-zinc-300 tabular-nums">
              {practicedCount} rounds logged
            </p>
          </div>
        }
      />

      {/* Readiness & Round Selector Bar */}
      <div className="bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-5">
        <div className="shrink-0 pr-4 xl:border-r border-zinc-200 dark:border-zinc-800">
          <KeywordCoverageRing
            matched={readinessPct}
            total={100}
            label={`Interview Readiness · ${readinessPct}%`}
            sublabel={`${practicedCount} mock rounds logged`}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 flex-1 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Target Role
            </label>
            <select
              value={activeApp?.id || ''}
              onChange={(e) => {
                setSelectedAppId(e.target.value);
                setPrepData(null);
                setPrepError(null);
                setFeedback(null);
                setFeedbackError(null);
              }}
              className={inputClass}
            >
              {applications.length === 0 ? (
                <option value="">{profile.targetRole}</option>
              ) : (
                applications.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.company} — {app.roleTitle}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="md:col-span-5">
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Interview Round
            </label>
            <div className="flex flex-wrap gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md">
              {INTERVIEW_STAGES.map((stage) => (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setInterviewStage(stage)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                    interviewStage === stage
                      ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
                  }`}
                >
                  {stage}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-3 flex md:justify-end">
            <button
              type="button"
              disabled={isLoadingPrep}
              onClick={handleGeneratePrep}
              className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{isLoadingPrep ? 'Preparing...' : 'Generate Brief'}</span>
            </button>
          </div>
        </div>
      </div>

      {prepError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 rounded-lg text-xs text-red-800 dark:text-red-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{prepError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Left: Prep Briefing, Question Bank & Session History */}
        <div className="xl:col-span-5 space-y-6">
          <section className="bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg p-6 space-y-5">
            <div>
              <h3 className="font-editorial text-xl font-medium text-zinc-950 dark:text-white">
                Round Briefing &amp; Prompts
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {activeApp
                  ? `${activeApp.company} · ${interviewStage}`
                  : `${profile.targetRole} · ${interviewStage}`}
              </p>
            </div>

            {isLoadingPrep ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-3/4" />
                <div className="h-20 bg-zinc-100 dark:bg-zinc-800/70 rounded w-full" />
                <div className="h-20 bg-zinc-100 dark:bg-zinc-800/70 rounded w-full" />
              </div>
            ) : prepData ? (
              <div className="space-y-5">
                <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {prepData.briefing}
                </p>

                <div>
                  <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100 mb-1.5">
                    Interviewer Rubric Focus
                  </p>
                  <ul className="space-y-1 text-xs text-zinc-600 dark:text-zinc-300 list-disc pl-4">
                    {prepData.evaluationFocus.map((focus, i) => (
                      <li key={i}>{focus}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3 pt-3 border-t border-zinc-200 dark:border-zinc-800">
                  <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                    Practice Prompts
                  </p>
                  {prepData.questions.map((q) => {
                    const isCurrent = activeQuestion === q.question;
                    const showHint = Boolean(expandedStarIds[q.id]);
                    return (
                      <div
                        key={q.id}
                        className={`p-3.5 rounded-md border transition-colors ${
                          isCurrent
                            ? 'border-blue-600/60 bg-blue-50/40 dark:bg-blue-500/10'
                            : 'border-zinc-200 dark:border-zinc-800 bg-[#F6F5F1]/60 dark:bg-zinc-900/50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveQuestion(q.question);
                            setFeedback(null);
                          }}
                          className="w-full text-left"
                        >
                          <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                            {q.category}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-zinc-950 dark:text-zinc-100 leading-relaxed">
                            {q.question}
                          </p>
                          <p className="mt-1.5 text-[11px] text-zinc-600 dark:text-zinc-400">
                            Signal: {q.whatTheyLookFor}
                          </p>
                        </button>

                        {q.starOutline && (
                          <div className="mt-2.5 pt-2 border-t border-zinc-200/70 dark:border-zinc-800">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedStarIds((prev) => ({
                                  ...prev,
                                  [q.id]: !prev[q.id],
                                }))
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                            >
                              {showHint ? (
                                <>
                                  <ChevronUp className="h-3 w-3" aria-hidden="true" />
                                  <span>Hide STAR outline</span>
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                                  <span>Show STAR outline</span>
                                </>
                              )}
                            </button>
                            {showHint && (
                              <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                                {q.starOutline}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="py-4 space-y-2">
                <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Click{' '}
                  <span className="font-semibold text-zinc-950 dark:text-white">
                    Generate Brief
                  </span>{' '}
                  to produce 4 targeted prompts, STAR hints, and rubric criteria for{' '}
                  {activeApp?.company || 'this role'}, or rehearse directly in the arena on the right.
                </p>
              </div>
            )}
          </section>

          {history.length > 0 && (
            <section className="bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg p-5 space-y-3">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                <h4 className="font-editorial text-base font-medium text-zinc-950 dark:text-white">
                  Session Practice History
                </h4>
              </div>
              <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {history.map((item) => (
                  <li key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => setActiveQuestion(item.question)}
                      className="w-full text-left group"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                          {item.company} · {item.stage}
                        </span>
                        <span className="font-mono text-blue-700 dark:text-blue-400">
                          {item.verdict} · {item.evaluatedAt}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1 group-hover:text-zinc-950 dark:group-hover:text-zinc-200">
                        {item.question}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Right: Practice Arena & AI Feedback */}
        <section className="xl:col-span-7 bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg p-6 space-y-5">
          <div>
            <h3 className="font-editorial text-xl font-medium text-zinc-950 dark:text-white">
              Mock Response &amp; STAR Coach
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Structure your Situation, Task, Action, and measurable Result for committee-level critique
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Interview Prompt
            </label>
            <textarea
              rows={2}
              value={activeQuestion}
              onChange={(e) => setActiveQuestion(e.target.value)}
              className={`${inputClass} font-medium`}
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Your Practice Answer
              </label>
              <div className="flex flex-wrap items-center gap-3">
                {starChecklist.map((item) => (
                  <span
                    key={item.key}
                    className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                      item.met
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    <Check
                      className={`h-3 w-3 ${item.met ? 'opacity-100' : 'opacity-30'}`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </span>
                ))}
              </div>
            </div>
            <textarea
              rows={7}
              value={candidateAnswer}
              onChange={(e) => setCandidateAnswer(e.target.value)}
              placeholder="Outline the context, constraints, direct architectural decisions you led, and measurable outcome (e.g., reduced p99 latency by 42%)..."
              className={`${inputClass} leading-relaxed py-2.5`}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex-1 max-w-xs space-y-1.5">
              {(() => {
                const words = candidateAnswer.trim()
                  ? candidateAnswer.trim().split(/\s+/).length
                  : 0;
                const pct = Math.min(100, Math.round((words / 180) * 100));
                const pacingLabel =
                  words === 0
                    ? 'Ready for response'
                    : words < 60
                      ? 'Brief outline'
                      : words <= 180
                        ? 'Target STAR depth'
                        : 'Comprehensive';
                return (
                  <>
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                      <span>{words} words</span>
                      <span>{pacingLabel}</span>
                    </div>
                    <div className="h-1 w-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 dark:bg-blue-500 transition-all duration-200"
                        style={{width: `${pct}%`}}
                      />
                    </div>
                  </>
                );
              })()}
            </div>

            <button
              type="button"
              disabled={isEvaluating}
              onClick={handleEvaluateAnswer}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEvaluating ? 'Evaluating...' : 'Evaluate Answer'}</span>
            </button>
          </div>

          {feedbackError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 rounded-md text-xs text-red-800 dark:text-red-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{feedbackError}</span>
            </div>
          )}

          {isEvaluating && (
            <div className="space-y-3 pt-4 border-t border-zinc-200 dark:border-zinc-800 animate-pulse">
              <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-1/3" />
              <div className="h-14 bg-zinc-100 dark:bg-zinc-800/70 rounded w-full" />
              <div className="h-14 bg-zinc-100 dark:bg-zinc-800/70 rounded w-full" />
            </div>
          )}

          {!isEvaluating && feedback && (
            <div className="space-y-5 pt-5 border-t border-zinc-200 dark:border-zinc-800">
              <div>{renderVerdict(feedback.verdict)}</div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100 mb-1.5">
                    What Worked
                  </p>
                  <ul className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-300 list-disc pl-4">
                    {feedback.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100 mb-1.5">
                    Ways to Sharpen
                  </p>
                  <ul className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-300 list-disc pl-4">
                    {feedback.improvements.map((imp, i) => (
                      <li key={i}>{imp}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100 mb-1.5">
                  Higher-Signal Phrasing Example
                </p>
                <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 bg-[#F6F5F1] dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 rounded-md p-3.5">
                  {feedback.revisedSample}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-zinc-200 dark:border-zinc-800">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                    Likely Follow-Up Probe
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                    {feedback.followUpQuestion}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveQuestion(feedback.followUpQuestion);
                    setCandidateAnswer('');
                    setFeedback(null);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  Practice Follow-Up
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
