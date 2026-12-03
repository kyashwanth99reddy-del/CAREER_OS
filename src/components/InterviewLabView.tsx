import {useEffect, useState} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  MessageSquare,
  Send,
  Sparkles,
} from 'lucide-react';
import type {
  InterviewFeedbackResult,
  InterviewPrepResult,
  JobApplication,
  ResumeProfile,
} from '../types/career';
import {
  evaluateInterviewAnswer,
  generateInterviewPrep,
} from '../services/careerApi';
import {INTERVIEW_LAB_VISUAL} from '../data/initialCareerData';
import {VisualBanner} from './VisualBanner';

interface InterviewLabViewProps {
  applications: JobApplication[];
  profile: ResumeProfile;
  preselectedAppId: string | null;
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
  preselectedAppId,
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

  const [activeQuestion, setActiveQuestion] = useState(
    'Walk me through a high-stakes architectural tradeoff you led where reliability and latency were in direct tension.'
  );
  const [candidateAnswer, setCandidateAnswer] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<InterviewFeedbackResult | null>(null);

  useEffect(() => {
    if (preselectedAppId) {
      setSelectedAppId(preselectedAppId);
    }
  }, [preselectedAppId]);

  const activeApp =
    applications.find((a) => a.id === selectedAppId) ?? applications[0] ?? null;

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
      if (result.questions.length > 0) {
        setActiveQuestion(result.questions[0].question);
        setFeedback(null);
      }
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
      const result = await evaluateInterviewAnswer({
        roleTitle: activeApp?.roleTitle || profile.targetRole,
        company: activeApp?.company || 'Target Company',
        interviewStage,
        question: activeQuestion,
        answer: candidateAnswer,
        resumeSummary: `${profile.headline}\n${profile.summary}`,
      });
      setFeedback(result);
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
    'w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400';

  return (
    <div className="space-y-6">
      <VisualBanner
        compact
        imageSrc={INTERVIEW_LAB_VISUAL}
        imageAlt="Architectural dark acoustic chamber with cobalt harmonic wave"
        title="AI Interview Lab"
        subtitle="Generate round-specific interview briefings and rehearse answers with structured hiring feedback."
      />

      {/* Role & Stage Selector */}
      <div className="bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Target Role
            </label>
            <select
              value={activeApp?.id || ''}
              onChange={(e) => setSelectedAppId(e.target.value)}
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

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Interview Stage
            </label>
            <div className="flex flex-wrap gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              {INTERVIEW_STAGES.map((stage) => (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setInterviewStage(stage)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    interviewStage === stage
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {stage}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={isLoadingPrep}
          onClick={handleGeneratePrep}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>{isLoadingPrep ? 'Preparing Brief...' : 'Generate Prep Brief'}</span>
        </button>
      </div>

      {prepError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 rounded-xl text-xs text-red-800 dark:text-red-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{prepError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Prep Briefing & Question Bank */}
        <section className="xl:col-span-5 bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Round Briefing & Questions
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {activeApp
                ? `${activeApp.company} · ${interviewStage}`
                : `${profile.targetRole} · ${interviewStage}`}
            </p>
          </div>

          {isLoadingPrep ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
              <div className="h-20 bg-slate-100 dark:bg-slate-800/70 rounded w-full" />
              <div className="h-20 bg-slate-100 dark:bg-slate-800/70 rounded w-full" />
            </div>
          ) : prepData ? (
            <div className="space-y-5">
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {prepData.briefing}
              </p>

              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                  Interviewer Evaluation Focus
                </p>
                <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                  {prepData.evaluationFocus.map((focus, i) => (
                    <li key={i}>{focus}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Practice Prompts (click to load)
                </p>
                {prepData.questions.map((q) => {
                  const isCurrent = activeQuestion === q.question;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setActiveQuestion(q.question);
                        setFeedback(null);
                      }}
                      className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                        isCurrent
                          ? 'border-blue-600 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-500/10'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {q.category}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                        {q.question}
                      </p>
                      <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                        Signal: {q.whatTheyLookFor}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="py-6 space-y-3">
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Click{' '}
                <span className="font-semibold text-slate-900 dark:text-white">
                  Generate Prep Brief
                </span>{' '}
                to produce 4 tailored questions, STAR talking points, and rubric criteria for{' '}
                {activeApp?.company || 'this role'}, or practice directly with the prompt on the right.
              </p>
            </div>
          )}
        </section>

        {/* Right: Practice Arena & AI Feedback */}
        <section className="xl:col-span-7 bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Mock Response & Feedback
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Draft your spoken outline or full STAR answer to receive committee-level critique
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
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
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Your Practice Answer
            </label>
            <textarea
              rows={6}
              value={candidateAnswer}
              onChange={(e) => setCandidateAnswer(e.target.value)}
              placeholder="Outline the situation, technical constraints, your direct decisions, and measurable outcome..."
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
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>{words} words</span>
                      <span>{pacingLabel}</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 dark:bg-blue-400 transition-all duration-200"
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
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEvaluating ? 'Evaluating...' : 'Evaluate Answer'}</span>
            </button>
          </div>

          {feedbackError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 rounded-lg text-xs text-red-800 dark:text-red-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{feedbackError}</span>
            </div>
          )}

          {isEvaluating && (
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800 animate-pulse">
              <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
              <div className="h-14 bg-slate-100 dark:bg-slate-800/70 rounded w-full" />
              <div className="h-14 bg-slate-100 dark:bg-slate-800/70 rounded w-full" />
            </div>
          )}

          {!isEvaluating && feedback && (
            <div className="space-y-5 pt-5 border-t border-slate-200 dark:border-slate-800">
              <div>{renderVerdict(feedback.verdict)}</div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                    What Worked
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {feedback.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                    Ways to Sharpen
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {feedback.improvements.map((imp, i) => (
                      <li key={i}>{imp}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                  Higher-Signal Phrasing Example
                </p>
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5">
                  {feedback.revisedSample}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Likely Follow-Up Probe
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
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
                  className="px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 rounded-lg transition-colors whitespace-nowrap shrink-0"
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
