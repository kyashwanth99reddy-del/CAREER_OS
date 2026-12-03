import {useEffect, useMemo, useState} from 'react';
import {AlertCircle, Check, Copy, Plus, Sparkles, Trash2} from 'lucide-react';
import type {
  JobApplication,
  ResumeProfile,
  TailoredResumeResult,
} from '../types/career';
import {tailorResume} from '../services/careerApi';
import {RESUME_STUDIO_VISUAL} from '../data/initialCareerData';
import {VisualBanner} from './VisualBanner';
import {KeywordCoverageRing} from './PipelineVisuals';

interface ResumeStudioViewProps {
  profile: ResumeProfile;
  applications: JobApplication[];
  preselectedAppId: string | null;
  onUpdateProfile: (updates: Partial<ResumeProfile>) => void;
}

export function ResumeStudioView({
  profile,
  applications,
  preselectedAppId,
  onUpdateProfile,
}: ResumeStudioViewProps) {
  const [targetAppId, setTargetAppId] = useState<string>(
    preselectedAppId || applications[0]?.id || 'custom'
  );
  const [customRole, setCustomRole] = useState('Principal Systems Engineer');
  const [customCompany, setCustomCompany] = useState('');
  const [customJd, setCustomJd] = useState('');
  const [newSkill, setNewSkill] = useState('');
  const [isTailoring, setIsTailoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TailoredResumeResult | null>(null);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);
  const [appliedBullets, setAppliedBullets] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (preselectedAppId) {
      setTargetAppId(preselectedAppId);
    }
  }, [preselectedAppId]);

  const selectedApp =
    targetAppId !== 'custom'
      ? applications.find((a) => a.id === targetAppId) ?? null
      : null;

  const effectiveRole = selectedApp ? selectedApp.roleTitle : customRole;
  const effectiveCompany = selectedApp ? selectedApp.company : customCompany;
  const effectiveJd = selectedApp ? selectedApp.jobDescription : customJd;

  const resumeFullText = useMemo(() => {
    return [
      profile.headline,
      profile.summary,
      profile.skills.join(' '),
      ...profile.experiences.flatMap((e) => e.bullets),
    ]
      .join(' ')
      .toLowerCase();
  }, [profile]);

  const keywordCoverage = useMemo(() => {
    if (!result || result.keywordsToSurface.length === 0) return null;
    const matched = result.keywordsToSurface.filter((kw) =>
      resumeFullText.includes(kw.toLowerCase())
    );
    return {
      matched: matched.length,
      total: result.keywordsToSurface.length,
    };
  }, [result, resumeFullText]);

  const handleAddSkill = (skillToAdd?: string) => {
    const trimmed = (skillToAdd ?? newSkill).trim();
    if (!trimmed || profile.skills.includes(trimmed)) return;
    onUpdateProfile({skills: [...profile.skills, trimmed]});
    if (!skillToAdd) setNewSkill('');
  };

  const handleRemoveSkill = (skill: string) => {
    onUpdateProfile({skills: profile.skills.filter((s) => s !== skill)});
  };

  const handleUpdateBullet = (expId: string, bulletIndex: number, text: string) => {
    const updated = profile.experiences.map((exp) => {
      if (exp.id !== expId) return exp;
      const nextBullets = [...exp.bullets];
      nextBullets[bulletIndex] = text;
      return {...exp, bullets: nextBullets};
    });
    onUpdateProfile({experiences: updated});
  };

  const handleAddBullet = (expId: string) => {
    const updated = profile.experiences.map((exp) =>
      exp.id === expId
        ? {...exp, bullets: [...exp.bullets, 'New measurable achievement...']}
        : exp
    );
    onUpdateProfile({experiences: updated});
  };

  const handleTailor = async () => {
    if (!effectiveRole.trim() || !effectiveJd.trim()) {
      setError('Select a target role with a job description or paste a custom description.');
      return;
    }

    setIsTailoring(true);
    setError(null);
    setAppliedBullets({});

    try {
      const tailored = await tailorResume({
        targetRole: effectiveRole,
        company: effectiveCompany,
        jobDescription: effectiveJd,
        headline: profile.headline,
        summary: profile.summary,
        skills: profile.skills,
        experiences: profile.experiences,
      });
      setResult(tailored);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to tailor resume.');
    } finally {
      setIsTailoring(false);
    }
  };

  const handleApplyRewrite = (
    index: number,
    experienceId: string,
    originalText: string,
    tailoredText: string
  ) => {
    const updated = profile.experiences.map((exp) => {
      if (exp.id !== experienceId) return exp;
      const matchIdx = exp.bullets.findIndex(
        (b) => b.trim() === originalText.trim()
      );
      if (matchIdx >= 0) {
        const nextBullets = [...exp.bullets];
        nextBullets[matchIdx] = tailoredText;
        return {...exp, bullets: nextBullets};
      }
      return {...exp, bullets: [tailoredText, ...exp.bullets]};
    });
    onUpdateProfile({experiences: updated});
    setAppliedBullets((prev) => ({...prev, [index]: true}));
  };

  const handleCopyMarkdown = async () => {
    const markdown = `# ${profile.fullName}
${result?.tailoredHeadline || profile.headline}
${profile.location}

## Summary
${result?.tailoredSummary || profile.summary}

## Core Skills
${profile.skills.join(' · ')}

## Experience
${profile.experiences
  .map(
    (exp) =>
      `### ${exp.role} — ${exp.company} (${exp.period})\n${exp.bullets.map((b) => `- ${b}`).join('\n')}`
  )
  .join('\n\n')}`;

    try {
      await navigator.clipboard.writeText(markdown);
      setCopiedMarkdown(true);
      window.setTimeout(() => setCopiedMarkdown(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const inputClass =
    'w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400';

  return (
    <div className="space-y-6">
      <VisualBanner
        compact
        imageSrc={RESUME_STUDIO_VISUAL}
        imageAlt="Layered smoked glass plates with cobalt blueprint grid lines"
        title="Resume & Narrative Studio"
        subtitle="Maintain your master career record and tailor impact bullets to any target job description."
        actions={
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-xs rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {copiedMarkdown ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span>Copied Markdown</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export Resume Markdown</span>
              </>
            )}
          </button>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left Pane: Master Resume Editor */}
        <section className="xl:col-span-6 bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl p-6 space-y-6">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Master Profile Record
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Changes save automatically and power all AI role-fit and interview evaluations
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Positioning Headline
              </label>
              <input
                type="text"
                value={profile.headline}
                onChange={(e) => onUpdateProfile({headline: e.target.value})}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Executive Summary
              </label>
              <textarea
                rows={4}
                value={profile.summary}
                onChange={(e) => onUpdateProfile({summary: e.target.value})}
                className={`${inputClass} leading-relaxed`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Core Capabilities
              </label>
              <div className="flex gap-2 mb-2.5">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  placeholder="Add capability (e.g. GraphQL Federation)..."
                  className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
                />
                <button
                  type="button"
                  onClick={() => handleAddSkill()}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {profile.skills.map((skill, idx) => (
                  <span key={skill} className="inline-flex items-center gap-1">
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      aria-label={`Remove ${skill}`}
                      className="text-slate-400 hover:text-red-600 dark:hover:text-red-400 p-0.5"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                    {idx < profile.skills.length - 1 && (
                      <span className="text-slate-300 dark:text-slate-700 ml-1" aria-hidden="true">
                        ·
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-5">
              <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Experience Bullets
              </h4>
              {profile.experiences.map((exp) => (
                <div key={exp.id} className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {exp.role} · {exp.company}
                    </p>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {exp.period}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {exp.bullets.map((bullet, bIdx) => (
                      <textarea
                        key={bIdx}
                        rows={2}
                        value={bullet}
                        onChange={(e) =>
                          handleUpdateBullet(exp.id, bIdx, e.target.value)
                        }
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddBullet(exp.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add achievement bullet</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right Pane: AI Resume Tailoring Workbench */}
        <section className="xl:col-span-6 bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/90 rounded-xl p-6 space-y-6">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              AI Role Tailoring Workbench
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Select an active pipeline role or paste a new description to generate precision rewrites
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Target Opportunity
              </label>
              <select
                value={targetAppId}
                onChange={(e) => setTargetAppId(e.target.value)}
                className={inputClass}
              >
                {applications.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.company} — {app.roleTitle}
                  </option>
                ))}
                <option value="custom">Custom Job Description...</option>
              </select>
            </div>

            {targetAppId === 'custom' ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    placeholder="Target role title"
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
                  />
                  <input
                    type="text"
                    value={customCompany}
                    onChange={(e) => setCustomCompany(e.target.value)}
                    placeholder="Company name (optional)"
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
                  />
                </div>
                <textarea
                  rows={4}
                  value={customJd}
                  onChange={(e) => setCustomJd(e.target.value)}
                  placeholder="Paste target job description..."
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
                />
              </div>
            ) : (
              <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5">
                <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                  {selectedApp?.company} · {selectedApp?.roleTitle}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-4">
                  {selectedApp?.jobDescription || 'No job description saved for this role yet.'}
                </p>
              </div>
            )}

            <button
              type="button"
              disabled={isTailoring}
              onClick={handleTailor}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{isTailoring ? 'Tailoring Resume...' : 'Tailor Resume with AI'}</span>
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 rounded-lg text-xs text-red-800 dark:text-red-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {isTailoring && (
            <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800 animate-pulse">
              <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
              <div className="h-16 bg-slate-100 dark:bg-slate-800/70 rounded w-full" />
              <div className="h-24 bg-slate-100 dark:bg-slate-800/70 rounded w-full" />
            </div>
          )}

          {!isTailoring && result && (
            <div className="space-y-6 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Tailored Headline
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProfile({headline: result.tailoredHeadline})
                    }
                    className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                  >
                    Apply to profile
                  </button>
                </div>
                <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3">
                  {result.tailoredHeadline}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Tailored Summary
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProfile({summary: result.tailoredSummary})
                    }
                    className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                  >
                    Apply to profile
                  </button>
                </div>
                <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3">
                  {result.tailoredSummary}
                </p>
              </div>

              {result.keywordsToSurface.length > 0 && (
                <div className="space-y-3 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
                  {keywordCoverage && (
                    <KeywordCoverageRing
                      matched={keywordCoverage.matched}
                      total={keywordCoverage.total}
                    />
                  )}
                  <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs pt-2 border-t border-slate-200/70 dark:border-slate-800/80">
                    {result.keywordsToSurface.map((kw, idx) => {
                      const isPresent = resumeFullText.includes(kw.toLowerCase());
                      return (
                        <span key={kw} className="inline-flex items-center gap-1.5">
                          <span
                            className={
                              isPresent
                                ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                : 'text-slate-600 dark:text-slate-300'
                            }
                          >
                            {kw}
                          </span>
                          {!isPresent && (
                            <button
                              type="button"
                              onClick={() => handleAddSkill(kw)}
                              className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                            >
                              +Add
                            </button>
                          )}
                          {idx < result.keywordsToSurface.length - 1 && (
                            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                              ·
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Side-by-Side Bullet Rewrites
                </p>
                {result.bulletRewrites.map((rw, idx) => (
                  <div
                    key={idx}
                    className="border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 rounded-lg p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {rw.roleLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleApplyRewrite(
                            idx,
                            rw.experienceId,
                            rw.original,
                            rw.tailored
                          )
                        }
                        className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 whitespace-nowrap"
                      >
                        {appliedBullets[idx] ? 'Applied' : 'Apply bullet'}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="space-y-1">
                        <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                          Original
                        </span>
                        <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                          {rw.original}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[11px] font-medium text-blue-700 dark:text-blue-400">
                          Tailored
                        </span>
                        <p className="font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                          {rw.tailored}
                        </p>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/70 dark:border-slate-800/80">
                      {rw.rationale}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
