import {useMemo, useState} from 'react';
import type {ApplicationStage, JobApplication, ResumeProfile} from '../types/career';
import {formatCurrencyCompact, getTotalCompensation} from '../utils/formatters';

interface PipelineStageFlowProps {
  applications: JobApplication[];
  onSelectStage?: (stage: ApplicationStage) => void;
}

const ACTIVE_STAGES: Array<{
  stage: ApplicationStage;
  stroke: string;
  fill: string;
  barClass: string;
  textClass: string;
}> = [
  {
    stage: 'Saved',
    stroke: '#64748b',
    fill: 'rgba(100, 116, 139, 0.22)',
    barClass: 'bg-slate-400 dark:bg-slate-500',
    textClass: 'text-slate-600 dark:text-slate-300',
  },
  {
    stage: 'Applied',
    stroke: '#f59e0b',
    fill: 'rgba(245, 158, 11, 0.22)',
    barClass: 'bg-amber-500 dark:bg-amber-400',
    textClass: 'text-amber-700 dark:text-amber-300',
  },
  {
    stage: 'Interviewing',
    stroke: '#3b82f6',
    fill: 'rgba(59, 130, 246, 0.26)',
    barClass: 'bg-blue-600 dark:bg-blue-400',
    textClass: 'text-blue-700 dark:text-blue-300',
  },
  {
    stage: 'Offer',
    stroke: '#10b981',
    fill: 'rgba(16, 185, 129, 0.28)',
    barClass: 'bg-emerald-600 dark:bg-emerald-400',
    textClass: 'text-emerald-700 dark:text-emerald-300',
  },
];

export function PipelineStageFlow({
  applications,
  onSelectStage,
}: PipelineStageFlowProps) {
  const [hoveredStage, setHoveredStage] = useState<ApplicationStage | null>(null);
  const activeApps = applications.filter((a) => a.stage !== 'Archived');
  const total = Math.max(activeApps.length, 1);

  const stageMetrics = ACTIVE_STAGES.map((meta) => {
    const stageApps = activeApps.filter((a) => a.stage === meta.stage);
    const totalComp = stageApps.reduce((acc, a) => acc + getTotalCompensation(a), 0);
    const avgComp = stageApps.length > 0 ? Math.round(totalComp / stageApps.length) : 0;
    return {
      ...meta,
      count: stageApps.length,
      avgComp,
      totalComp,
    };
  });

  // Compute SVG funnel node heights
  const maxCount = Math.max(...stageMetrics.map((m) => m.count), 1);

  return (
    <div className="space-y-4">
      {/* Vector Stage Funnel Diagram */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 760 120"
          className="w-full min-w-[540px] h-28"
          role="img"
          aria-label="Pipeline stage flow diagram"
        >
          <defs>
            <linearGradient id="funnelFlowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#64748b" stopOpacity="0.22" />
              <stop offset="35%" stopColor="#f59e0b" stopOpacity="0.22" />
              <stop offset="70%" stopColor="#3b82f6" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.32" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal baseline track */}
          <line
            x1="40"
            y1="60"
            x2="720"
            y2="60"
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeWidth="1"
            strokeDasharray="4 4"
          />

          {/* Connecting Cubic Ribbons */}
          {stageMetrics.slice(0, -1).map((curr, idx) => {
            const next = stageMetrics[idx + 1];
            const x1 = 95 + idx * 190 + 36;
            const x2 = 95 + (idx + 1) * 190 - 36;
            const h1 = Math.max(14, (curr.count / maxCount) * 68);
            const h2 = Math.max(14, (next.count / maxCount) * 68);
            const pathD = `
              M ${x1} ${60 - h1 / 2}
              C ${(x1 + x2) / 2} ${60 - h1 / 2}, ${(x1 + x2) / 2} ${60 - h2 / 2}, ${x2} ${60 - h2 / 2}
              L ${x2} ${60 + h2 / 2}
              C ${(x1 + x2) / 2} ${60 + h2 / 2}, ${(x1 + x2) / 2} ${60 + h1 / 2}, ${x1} ${60 + h1 / 2}
              Z
            `;
            return <path key={curr.stage} d={pathD} fill="url(#funnelFlowGrad)" />;
          })}

          {/* Stage Nodes */}
          {stageMetrics.map((m, idx) => {
            const cx = 95 + idx * 190;
            const height = Math.max(24, (m.count / maxCount) * 76);
            const isHovered = hoveredStage === m.stage;
            return (
              <g
                key={m.stage}
                onClick={() => onSelectStage?.(m.stage)}
                onMouseEnter={() => setHoveredStage(m.stage)}
                onMouseLeave={() => setHoveredStage(null)}
                className="cursor-pointer"
              >
                <rect
                  x={cx - 36}
                  y={60 - height / 2}
                  width="72"
                  height={height}
                  rx="8"
                  fill={m.fill}
                  stroke={m.stroke}
                  strokeWidth={isHovered ? '2' : '1.5'}
                />
                <text
                  x={cx}
                  y="57"
                  textAnchor="middle"
                  className="fill-slate-900 dark:fill-white font-mono text-[15px] font-bold"
                >
                  {m.count}
                </text>
                <text
                  x={cx}
                  y="73"
                  textAnchor="middle"
                  className="fill-slate-600 dark:fill-slate-300 text-[10px] font-medium"
                >
                  {m.stage}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Stage Breakdown Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stageMetrics.map((m) => (
          <button
            key={m.stage}
            type="button"
            onClick={() => onSelectStage?.(m.stage)}
            onMouseEnter={() => setHoveredStage(m.stage)}
            onMouseLeave={() => setHoveredStage(null)}
            className={`text-left p-3 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-blue-500 ${
              hoveredStage === m.stage
                ? 'border-blue-500/60 bg-slate-100/80 dark:bg-slate-800/80'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50 hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className={`text-xs font-semibold ${m.textClass}`}>{m.stage}</span>
              <span className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {m.count}
              </span>
            </div>
            <div className="mt-2 h-1 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full ${m.barClass}`}
                style={{width: `${(m.count / total) * 100}%`}}
              />
            </div>
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {m.count > 0 ? `Avg ${formatCurrencyCompact(m.avgComp)}` : 'No roles'}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}

interface SkillCapabilityRadarProps {
  profile: ResumeProfile;
  applications: JobApplication[];
}

const AXES = [
  {
    label: 'Systems',
    keywords: ['distributed', 'architecture', 'kubernetes', 'go', 'sync', 'state', 'cache', 'runtime', 'scale'],
  },
  {
    label: 'AI Tooling',
    keywords: ['ai', 'llm', 'evaluation', 'inference', 'prompt', 'schema', 'model', 'guardrail'],
  },
  {
    label: 'Reliability',
    keywords: ['reliability', 'slo', 'observability', 'latency', 'p99', 'failover', '99.9', 'fault'],
  },
  {
    label: 'Product DX',
    keywords: ['react', 'typescript', 'sdk', 'developer', 'api', 'client', 'ui', 'streaming'],
  },
  {
    label: 'Leadership',
    keywords: ['staff', 'principal', 'mentored', 'rfc', 'cross-team', 'led', 'director', 'design review'],
  },
];

export function SkillCapabilityRadar({
  profile,
  applications,
}: SkillCapabilityRadarProps) {
  const {profileValues, demandValues} = useMemo(() => {
    const profileCorpus = [
      profile.headline,
      profile.summary,
      profile.skills.join(' '),
      ...profile.experiences.flatMap((e) => e.bullets),
    ]
      .join(' ')
      .toLowerCase();

    const demandCorpus = applications
      .filter((a) => a.stage !== 'Archived')
      .map((a) => `${a.roleTitle} ${a.jobDescription}`)
      .join(' ')
      .toLowerCase();

    const pVals = AXES.map((axis) => {
      const hits = axis.keywords.filter((k) => profileCorpus.includes(k)).length;
      return Math.min(1, Math.max(0.25, hits / 4));
    });

    const dVals = AXES.map((axis) => {
      const hits = axis.keywords.filter((k) => demandCorpus.includes(k)).length;
      return Math.min(1, Math.max(0.25, hits / 4));
    });

    return {profileValues: pVals, demandValues: dVals};
  }, [profile, applications]);

  const cx = 150;
  const cy = 128;
  const radius = 78;

  const getPoint = (idx: number, ratio: number) => {
    const angle = (Math.PI * 2 * idx) / AXES.length - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * radius * ratio,
      y: cy + Math.sin(angle) * radius * ratio,
    };
  };

  const toPolygon = (values: number[]) =>
    values
      .map((v, i) => {
        const pt = getPoint(i, v);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-blue-500/80" aria-hidden="true" />
          <span>Your Profile Coverage</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs border border-emerald-400 bg-emerald-400/20" aria-hidden="true" />
          <span>Pipeline Demand</span>
        </span>
      </div>

      <svg
        viewBox="0 0 300 256"
        className="w-full max-w-[300px] mx-auto h-56"
        role="img"
        aria-label="Capability coverage vs pipeline demand radar chart"
      >
        {/* Concentric Polygons */}
        {[0.33, 0.66, 1].map((ring) => (
          <polygon
            key={ring}
            points={toPolygon(AXES.map(() => ring))}
            fill="none"
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeWidth="1"
          />
        ))}

        {/* Axis Spokes & Labels */}
        {AXES.map((axis, idx) => {
          const outer = getPoint(idx, 1);
          const labelPt = getPoint(idx, 1.24);
          return (
            <g key={axis.label}>
              <line
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeWidth="1"
              />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-600 dark:fill-slate-300 text-[10px] font-medium"
              >
                {axis.label}
              </text>
            </g>
          );
        })}

        {/* Pipeline Demand Polygon */}
        <polygon
          points={toPolygon(demandValues)}
          fill="rgba(16, 185, 129, 0.14)"
          stroke="#10b981"
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />

        {/* Profile Coverage Polygon */}
        <polygon
          points={toPolygon(profileValues)}
          fill="rgba(59, 130, 246, 0.25)"
          stroke="#3b82f6"
          strokeWidth="2"
        />

        {/* Vertex Dots */}
        {profileValues.map((v, idx) => {
          const pt = getPoint(idx, v);
          return (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r="3.2"
              className="fill-blue-600 dark:fill-blue-400"
            />
          );
        })}
      </svg>
    </div>
  );
}

interface StageTrackGraphicProps {
  stage: ApplicationStage;
}

const TRACK_STAGES: ApplicationStage[] = ['Saved', 'Applied', 'Interviewing', 'Offer'];

export function StageTrackGraphic({stage}: StageTrackGraphicProps) {
  if (stage === 'Archived') {
    return (
      <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
        Archived
      </span>
    );
  }

  const activeIdx = TRACK_STAGES.indexOf(stage);

  return (
    <div
      className="inline-flex items-center gap-1"
      title={`Stage ${activeIdx + 1} of 4: ${stage}`}
      aria-label={`Progress: ${stage}`}
    >
      {TRACK_STAGES.map((s, idx) => {
        const isReached = idx <= activeIdx;
        return (
          <div key={s} className="inline-flex items-center gap-1">
            <span
              className={`h-2 w-2 rounded-xs transition-colors ${
                isReached
                  ? stage === 'Offer'
                    ? 'bg-emerald-500'
                    : 'bg-blue-600 dark:bg-blue-400'
                  : 'bg-slate-200 dark:bg-slate-700'
              }`}
            />
            {idx < TRACK_STAGES.length - 1 && (
              <span
                className={`h-px w-3 ${
                  idx < activeIdx
                    ? stage === 'Offer'
                      ? 'bg-emerald-500'
                      : 'bg-blue-600 dark:bg-blue-400'
                    : 'bg-slate-200 dark:bg-slate-700'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

interface KeywordCoverageRingProps {
  matched: number;
  total: number;
}

export function KeywordCoverageRing({matched, total}: KeywordCoverageRingProps) {
  const safeTotal = Math.max(total, 1);
  const ratio = Math.min(1, matched / safeTotal);
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  return (
    <div className="inline-flex items-center gap-3">
      <svg width="56" height="56" viewBox="0 0 56 56" className="shrink-0">
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-800"
          strokeWidth="4.5"
        />
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-blue-600 dark:text-blue-400 transition-all duration-300"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 28 28)"
        />
        <text
          x="28"
          y="32"
          textAnchor="middle"
          className="fill-slate-900 dark:fill-white font-mono text-[11px] font-bold"
        >
          {matched}/{total}
        </text>
      </svg>
      <div>
        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
          Keyword Alignment
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Target JD terms matched in profile
        </p>
      </div>
    </div>
  );
}

interface CompensationSpectrumProps {
  applications: JobApplication[];
  targetComp: number;
}

export function CompensationSpectrum({
  applications,
  targetComp,
}: CompensationSpectrumProps) {
  const activeApps = applications.filter((a) => a.stage !== 'Archived');
  if (activeApps.length === 0) return null;

  const maxTotal = Math.max(
    targetComp,
    ...activeApps.map((a) => getTotalCompensation(a)),
    100000
  );
  const targetPct = Math.min(100, Math.round((targetComp / maxTotal) * 100));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-blue-600 dark:bg-blue-500" aria-hidden="true" />
            <span>Base</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-sky-400 dark:bg-sky-400/80" aria-hidden="true" />
            <span>Equity / yr</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" aria-hidden="true" />
            <span>Bonus</span>
          </span>
        </div>
        <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
          Target Benchmark: {formatCurrencyCompact(targetComp)}
        </span>
      </div>

      <div className="space-y-3">
        {activeApps.map((app) => {
          const total = getTotalCompensation(app);
          const basePct = (app.compensationBase / maxTotal) * 100;
          const eqPct = (app.compensationEquity / maxTotal) * 100;
          const bonusPct = (app.compensationBonus / maxTotal) * 100;

          return (
            <div key={app.id} className="space-y-1">
              <div className="flex items-baseline justify-between gap-3 text-xs">
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                  {app.company} · {app.stage}
                </span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                  {formatCurrencyCompact(total)}
                </span>
              </div>
              <div className="relative h-3 w-full rounded-sm bg-slate-100 dark:bg-slate-800/90 overflow-hidden flex">
                <div style={{width: `${basePct}%`}} className="bg-blue-600 dark:bg-blue-500 h-full" />
                <div style={{width: `${eqPct}%`}} className="bg-sky-400 dark:bg-sky-400/80 h-full" />
                <div style={{width: `${bonusPct}%`}} className="bg-emerald-500 h-full" />
                <div
                  style={{left: `${targetPct}%`}}
                  className="absolute top-0 bottom-0 w-0.5 bg-slate-900 dark:bg-white/90"
                  title={`Target: ${formatCurrencyCompact(targetComp)}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
