import {useEffect, useMemo, useState} from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Eye,
  FileText,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  JobApplication,
  ResumeProfile,
  TailoredResumeResult,
} from '../types/career';
import {tailorResume} from '../services/careerApi';
import {RESUME_STUDIO_VISUAL} from '../data/initialCareerData';
import {VisualBanner} from './VisualBanner';
import {KeywordCoverageRing} from './PipelineVisuals';
import {computeRoleFitMetrics} from '../utils/careerMetrics';

interface ResumeStudioViewProps {
  profile: ResumeProfile;
  applications: JobApplication[];
  preselectedAppId: string | null;
  onUpdateProfile: (updates: Partial<ResumeProfile>) => void;
  onNotify?: (title: string, tone?: 'success' | 'info' | 'error') => void;
}

type EditorTab = 'overview' | 'capabilities' | 'experience';
type WorkbenchMode = 'tailor' | 'preview';

export function ResumeStudioView({
  profile,
  applications,
  preselectedAppId,
  onUpdateProfile,
  onNotify,
}: ResumeStudioViewProps) {
  const [targetAppId, setTargetAppId] = useState<string>(
    preselectedAppId || applications[0]?.id || 'custom'
  );
  const [customRole, setCustomRole] = useState('Principal Systems Engineer');
  const [customCompany, setCustomCompany] = useState('');
  const [customJd, setCustomJd] = useState('');
  const [newSkill, setNewSkill] = useState('');
  const [editorTab, setEditorTab] = useState<EditorTab>('overview');
  const [workbenchMode, setWorkbenchMode] = useState<WorkbenchMode>('tailor');
  const [previewWithTailored, setPreviewWithTailored] = useState(true);
  const [isTailoring, setIsTailoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TailoredResumeResult | null>(null);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);
  const [appliedBullets, setAppliedBullets] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (preselectedAppId && applications.some((a) => a.id === preselectedAppId)) {
      setTargetAppId(preselectedAppId);
    }
  }, [preselectedAppId, applications]);

  useEffect(() => {
    if (targetAppId !== 'custom' && !applications.some((a) => a.id === targetAppId)) {
      setTargetAppId(applications[0]?.id || 'custom');
    }
  }, [applications, targetAppId]);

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

  const atsMetrics = useMemo(() => {
    return computeRoleFitMetrics(
      {roleTitle: effectiveRole, jobDescription: effectiveJd},
      profile
    );
  }, [effectiveRole, effectiveJd, profile]);

  const aiKeywordCoverage = useMemo(() => {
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
    if (
      !trimmed ||
      profile.skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())
    ) {
      return;
    }
    onUpdateProfile({skills: [...profile.skills, trimmed]});
    if (!skillToAdd) setNewSkill('');
    onNotify?.(`Added "${trimmed}" to Core Capabilities`, 'success');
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

  const handleDeleteBullet = (expId: string, bulletIndex: number) => {
    const updated = profile.experiences.map((exp) => {
      if (exp.id !== expId || exp.bullets.length <= 1) return exp;
      return {
        ...exp,
        bullets: exp.bullets.filter((_, idx) => idx !== bulletIndex),
      };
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
    setWorkbenchMode('tailor');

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
      onNotify?.(
        `Generated tailored resume rewrites for ${effectiveCompany || effectiveRole}`,
        'success'
      );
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
    if (appliedBullets[index]) return;
    const updated = profile.experiences.map((exp) => {
      if (exp.id !== experienceId) return exp;
      if (exp.bullets.some((b) => b.trim() === tailoredText.trim())) {
        return exp;
      }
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
    onNotify?.('Applied tailored bullet to master profile', 'success');
  };

  const buildResumeMarkdown = () => {
    const useTailored = Boolean(result && previewWithTailored);
    const activeHeadline = useTailored && result ? result.tailoredHeadline : profile.headline;
    const activeSummary = useTailored && result ? result.tailoredSummary : profile.summary;

    return `# ${profile.fullName}
${activeHeadline}
${profile.location}

## Executive Summary
${activeSummary}

## Core Capabilities
${profile.skills.join(' · ')}

## Experience
${profile.experiences
  .map(
    (exp) =>
      `### ${exp.role} — ${exp.company} (${exp.period})\n${exp.bullets.map((b) => `- ${b}`).join('\n')}`
  )
  .join('\n\n')}`;
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(buildResumeMarkdown());
      setCopiedMarkdown(true);
      onNotify?.('Copied resume markdown to clipboard', 'success');
      window.setTimeout(() => setCopiedMarkdown(false), 1800);
    } catch {
      onNotify?.('Clipboard access blocked by browser', 'error');
    }
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([buildResumeMarkdown()], {type: 'text/markdown;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = profile.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.href = url;
    link.download = `${safeName || 'careeros'}-resume.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify?.('Downloaded resume Markdown file', 'success');
  };

  const inputClass =
    'w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2 text-sm text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-blue-600';

  const totalBullets = profile.experiences.reduce((acc, e) => acc + e.bullets.length, 0);
  const previewHeadline =
    result && previewWithTailored ? result.tailoredHeadline : profile.headline;
  const previewSummary =
    result && previewWithTailored ? result.tailoredSummary : profile.summary;

  return (
    <div className="space-y-8">
      <VisualBanner
        compact
        imageSrc={RESUME_STUDIO_VISUAL}
        imageAlt="Layered smoked glass plates with cobalt blueprint grid lines"
        eyebrow="Editorial Publishing Studio"
        title="Resume & Narrative Studio"
        subtitle="Maintain your master career record, inspect live ATS keyword overlap, and typeset role-targeted editions."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download .md</span>
            </button>
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white dark:text-zinc-950 bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {copiedMarkdown ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copied Markdown</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Markdown</span>
                </>
              )}
            </button>
          </div>
        }
        rightVisual={
          <div className="flex items-end justify-between gap-4 text-white">
            <div>
              <p className="font-mono text-[10px] text-blue-300">
                Active Edition
              </p>
              <p className="font-editorial text-2xl font-medium tabular-nums">
                {atsMetrics.matchPct}% Signal
              </p>
            </div>
            <p className="font-mono text-[11px] text-zinc-300 tabular-nums">
              {profile.skills.length} capabilities · {totalBullets} bullets
            </p>
          </div>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Left Pane: Sectioned Master Resume Editor */}
        <section className="xl:col-span-6 bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-editorial text-xl font-medium text-zinc-950 dark:text-white">
                Master Profile Editor
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                {profile.skills.length} capabilities · {totalBullets} impact bullets · auto-saved
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md shrink-0">
              {(
                [
                  {id: 'overview', label: 'Headline'},
                  {id: 'capabilities', label: 'Skills'},
                  {id: 'experience', label: 'Experience'},
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEditorTab(tab.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                    editorTab === tab.id
                      ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 space-y-5">
            {editorTab === 'overview' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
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
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Executive Summary
                    </label>
                    <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
                      {profile.summary.trim() ? profile.summary.trim().split(/\s+/).length : 0} words
                    </span>
                  </div>
                  <textarea
                    rows={6}
                    value={profile.summary}
                    onChange={(e) => onUpdateProfile({summary: e.target.value})}
                    className={`${inputClass} leading-relaxed`}
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setEditorTab('experience')}
                    className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    Edit experience bullets &rarr;
                  </button>
                </div>
              </div>
            )}

            {editorTab === 'capabilities' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Add Technical or Leadership Capability
                  </label>
                  <div className="flex gap-2">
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
                      placeholder="e.g. Multi-Region Raft, GraphQL Federation..."
                      className="flex-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2 text-xs text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddSkill()}
                      className="px-3.5 py-2 text-xs font-semibold text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md transition-colors whitespace-nowrap"
                    >
                      Add
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 border border-zinc-200 dark:border-zinc-800 rounded-md">
                  {profile.skills.map((skill) => (
                    <div
                      key={skill}
                      className="px-3.5 py-2.5 flex items-center justify-between text-xs text-zinc-800 dark:text-zinc-200"
                    >
                      <span className="font-medium">{skill}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        aria-label={`Remove ${skill}`}
                        className="text-zinc-400 hover:text-red-500 p-1 rounded"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {editorTab === 'experience' && (
              <div className="space-y-6">
                {profile.experiences.map((exp) => (
                  <div
                    key={exp.id}
                    className="space-y-3 pb-5 border-b last:border-b-0 last:pb-0 border-zinc-200 dark:border-zinc-800"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                        {exp.role} · {exp.company}
                      </p>
                      <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                        {exp.period}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {exp.bullets.map((bullet, bIdx) => (
                        <div key={bIdx} className="flex items-start gap-2">
                          <textarea
                            rows={2}
                            value={bullet}
                            onChange={(e) =>
                              handleUpdateBullet(exp.id, bIdx, e.target.value)
                            }
                            className="flex-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 focus:outline-none focus:border-blue-600"
                          />
                          {exp.bullets.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteBullet(exp.id, bIdx)}
                              aria-label="Delete bullet"
                              className="p-2 text-zinc-400 hover:text-red-500 rounded-md shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddBullet(exp.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add achievement bullet</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right Pane: AI Tailoring Studio & Live Typeset Document Sheet */}
        <section className="xl:col-span-6 bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800/90 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-editorial text-xl font-medium text-zinc-950 dark:text-white">
                {workbenchMode === 'tailor'
                  ? 'ATS & AI Tailoring Studio'
                  : 'Typeset Resume Sheet'}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {workbenchMode === 'tailor'
                  ? 'Live keyword diagnostics and role-targeted rewrites'
                  : 'Editorial print-grade sheet reflecting your latest edits'}
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md shrink-0">
              <button
                type="button"
                onClick={() => setWorkbenchMode('tailor')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                  workbenchMode === 'tailor'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
                }`}
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tailoring</span>
              </button>
              <button
                type="button"
                onClick={() => setWorkbenchMode('preview')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                  workbenchMode === 'preview'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
                }`}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Document Preview</span>
              </button>
            </div>
          </div>

          {workbenchMode === 'preview' ? (
            <div className="p-6 space-y-4">
              {result && (
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md bg-[#F6F5F1] dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs">
                  <span className="text-zinc-600 dark:text-zinc-300">
                    Previewing with AI-tailored headline &amp; summary
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewWithTailored((prev) => !prev)}
                    className="font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                  >
                    {previewWithTailored ? 'Show Master Version' : 'Show Tailored Version'}
                  </button>
                </div>
              )}

              <article className="bg-[#FDFCFA] text-zinc-900 border border-zinc-200 rounded-md p-8 shadow-md space-y-6">
                <header className="border-b border-zinc-200 pb-5">
                  <h4 className="font-editorial text-2xl font-medium tracking-tight text-zinc-950">
                    {profile.fullName}
                  </h4>
                  <p className="text-xs font-semibold text-blue-700 mt-1">
                    {previewHeadline}
                  </p>
                  <p className="text-[11px] font-mono text-zinc-500 mt-1.5">
                    {profile.location} · Target: {profile.targetRole}
                  </p>
                </header>

                <div>
                  <h5 className="font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-400 mb-1.5">
                    Executive Summary
                  </h5>
                  <p className="text-xs leading-relaxed text-zinc-700">
                    {previewSummary}
                  </p>
                </div>

                <div>
                  <h5 className="font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-400 mb-1.5">
                    Core Capabilities
                  </h5>
                  <p className="text-xs leading-relaxed text-zinc-700">
                    {profile.skills.join(' · ')}
                  </p>
                </div>

                <div className="space-y-4">
                  <h5 className="font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                    Selected Experience
                  </h5>
                  {profile.experiences.map((exp) => (
                    <div key={exp.id} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-xs font-bold text-zinc-950">
                          {exp.role} — {exp.company}
                        </p>
                        <span className="text-[11px] font-mono text-zinc-500 shrink-0">
                          {exp.period}
                        </span>
                      </div>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-zinc-700 leading-relaxed">
                        {exp.bullets.map((b, idx) => (
                          <li key={idx}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          ) : (
            <div className="p-6 space-y-6">
              {/* Target Selector */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Target Opportunity
                  </label>
                  <select
                    value={targetAppId}
                    onChange={(e) => {
                      setTargetAppId(e.target.value);
                      setResult(null);
                      setError(null);
                      setAppliedBullets({});
                    }}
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
                        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2 text-xs text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-blue-600"
                      />
                      <input
                        type="text"
                        value={customCompany}
                        onChange={(e) => setCustomCompany(e.target.value)}
                        placeholder="Company name (optional)"
                        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2 text-xs text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <textarea
                      rows={4}
                      value={customJd}
                      onChange={(e) => setCustomJd(e.target.value)}
                      placeholder="Paste target job description..."
                      className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                ) : (
                  <div className="bg-[#F6F5F1] dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 rounded-md p-3.5">
                    <p className="text-xs font-medium text-zinc-950 dark:text-zinc-100">
                      {selectedApp?.company} · {selectedApp?.roleTitle}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-3">
                      {selectedApp?.jobDescription || 'No job description saved for this role yet.'}
                    </p>
                  </div>
                )}

                {/* Live ATS Compatibility Meter */}
                <div className="p-4 rounded-md border border-zinc-200 dark:border-zinc-800 bg-[#F6F5F1]/60 dark:bg-zinc-900/50 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <KeywordCoverageRing
                      matched={atsMetrics.matchedTerms.length}
                      total={Math.max(
                        atsMetrics.matchedTerms.length + atsMetrics.missingTerms.length,
                        1
                      )}
                      label="ATS Compatibility Score"
                      sublabel={`${atsMetrics.matchPct}% overlap with extracted JD terms`}
                    />
                    <span className="font-editorial text-2xl font-medium text-blue-700 dark:text-blue-400 tabular-nums">
                      {atsMetrics.matchPct}%
                    </span>
                  </div>

                  {atsMetrics.missingTerms.length > 0 && (
                    <div className="pt-2.5 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                      <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        Missing JD terms:
                      </span>
                      {atsMetrics.missingTerms.slice(0, 5).map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => handleAddSkill(term)}
                          className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                        >
                          + {term}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isTailoring}
                  onClick={handleTailor}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>{isTailoring ? 'Tailoring Resume...' : 'Tailor Resume with AI'}</span>
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 rounded-md text-xs text-red-800 dark:text-red-300"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {isTailoring && (
                <div className="space-y-4 pt-4 border-t border-zinc-200 dark:border-zinc-800 animate-pulse">
                  <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-1/2" />
                  <div className="h-16 bg-zinc-100 dark:bg-zinc-800/70 rounded w-full" />
                  <div className="h-24 bg-zinc-100 dark:bg-zinc-800/70 rounded w-full" />
                </div>
              )}

              {!isTailoring && result && (
                <div className="space-y-6 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                        Tailored Headline
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateProfile({headline: result.tailoredHeadline});
                          onNotify?.('Applied tailored headline to profile', 'success');
                        }}
                        className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        Apply to profile
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 bg-[#F6F5F1] dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 rounded-md p-3">
                      {result.tailoredHeadline}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                        Tailored Summary
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateProfile({summary: result.tailoredSummary});
                          onNotify?.('Applied tailored summary to profile', 'success');
                        }}
                        className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        Apply to profile
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 bg-[#F6F5F1] dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 rounded-md p-3">
                      {result.tailoredSummary}
                    </p>
                  </div>

                  {result.keywordsToSurface.length > 0 && (
                    <div className="space-y-3 p-4 rounded-md border border-zinc-200 dark:border-zinc-800 bg-[#F6F5F1]/60 dark:bg-zinc-900/40">
                      {aiKeywordCoverage && (
                        <KeywordCoverageRing
                          matched={aiKeywordCoverage.matched}
                          total={aiKeywordCoverage.total}
                          label="AI Recommended Keywords"
                          sublabel="Suggested high-signal terms surfaced in resume"
                        />
                      )}
                      <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs pt-2 border-t border-zinc-200/70 dark:border-zinc-800/80">
                        {result.keywordsToSurface.map((kw, idx) => {
                          const isPresent = resumeFullText.includes(kw.toLowerCase());
                          return (
                            <span key={kw} className="inline-flex items-center gap-1.5">
                              <span
                                className={
                                  isPresent
                                    ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                    : 'text-zinc-600 dark:text-zinc-300'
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
                                <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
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
                    <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                      Side-by-Side Bullet Rewrites
                    </p>
                    {result.bulletRewrites.map((rw, idx) => (
                      <div
                        key={idx}
                        className="border border-zinc-200 dark:border-zinc-800 bg-[#F6F5F1]/40 dark:bg-zinc-900/40 rounded-md p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                            {rw.roleLabel}
                          </span>
                          <button
                            type="button"
                            disabled={Boolean(appliedBullets[idx])}
                            onClick={() =>
                              handleApplyRewrite(
                                idx,
                                rw.experienceId,
                                rw.original,
                                rw.tailored
                              )
                            }
                            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline disabled:opacity-60 disabled:no-underline whitespace-nowrap"
                          >
                            {appliedBullets[idx] ? 'Applied' : 'Apply bullet'}
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div className="space-y-1">
                            <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                              Original
                            </span>
                            <p className="text-zinc-500 dark:text-zinc-400 leading-relaxed">
                              {rw.original}
                            </p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[11px] font-medium text-blue-700 dark:text-blue-400">
                              Tailored
                            </span>
                            <p className="font-medium text-zinc-950 dark:text-zinc-100 leading-relaxed">
                              {rw.tailored}
                            </p>
                          </div>
                        </div>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 pt-2 border-t border-zinc-200/70 dark:border-zinc-800/80">
                          {rw.rationale}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
