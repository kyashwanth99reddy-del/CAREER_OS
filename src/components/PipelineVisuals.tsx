import {useMemo, useState} from 'react';
import type {ApplicationStage, JobApplication, ResumeProfile} from '../types/career';
import {formatCurrencyCompact, getTotalCompensation} from '../utils/formatters';
import {containsTerm, type WeeklyActivityPoint} from '../utils/careerMetrics';

interface PipelineStageFlowProps {
  applications: JobApplication[];
  onSelectStage?: (stage: ApplicationStage) => void;
}

const ACTIVE_STAGES: Array<{
  stage: ApplicationStage;
  index: string;
  stroke: string;
  fill: string;
  barClass: string;
  textClass: string;
}> = [
  {
    stage: 'Saved',
    index: '01',
    stroke: '#71717a',
    fill: 'rgba(113, 113, 122, 0.14)',
    barClass: 'bg-zinc-400 dark:bg-zinc-500',
    textClass: 'text-zinc-600 dark:text-zinc-300',
  },
  {
    stage: 'Applied',
    index: '02',
    stroke: '#d97706',
    fill: 'rgba(217, 119, 6, 0.16)',
    barClass: 'bg-amber-600 dark:bg-amber-500',
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  {
    stage: 'Interviewing',
    index: '03',
    stroke: '#2563eb',
    fill: 'rgba(37, 99, 235, 0.18)',
    barClass: 'bg-blue-600 dark:bg-blue-500',
    textClass: 'text-blue-700 dark:text-blue-400',
  },
  {
    stage: 'Offer',
    index: '04',
    stroke: '#059669',
    fill: 'rgba(5, 150, 105, 0.20)',
    barClass: 'bg-emerald-600 dark:bg-emerald-500',
    textClass: 'text-emerald-700 dark:text-emerald-400',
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
    const sharePct = Math.round((stageApps.length / total) * 100);
    return {
      ...meta,
      count: stageApps.length,
      avgComp,
      totalComp,
      sharePct,
    };
  });

  const maxCount = Math.max(...stageMetrics.map((m) => m.count), 1);
  const hoveredMetric = stageMetrics.find((m) => m.stage === hoveredStage) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 min-h-[20px] text-xs">
        <div className="flex flex-wrap items-center gap-4 text-zinc-500 dark:text-zinc-400">
          {stageMetrics.map((m) => (
            <span key={m.stage} className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-xs"
                style={{backgroundColor: m.stroke}}
                aria-hidden="true"
              />
              <span>{m.stage}</span>
            </span>
          ))}
        </div>
        {hoveredMetric && (
          <span className="font-mono text-blue-700 dark:text-blue-400 tabular-nums">
            {hoveredMetric.stage}: {hoveredMetric.count} roles ({hoveredMetric.sharePct}%) · Avg{' '}
            {formatCurrencyCompact(hoveredMetric.avgComp)}
          </span>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 760 124"
          className="w-full min-w-[540px] h-28"
          role="img"
          aria-label="Pipeline stage flow diagram"
        >
          <defs>
            <linearGradient id="swissFlowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#71717a" stopOpacity="0.16" />
              <stop offset="35%" stopColor="#d97706" stopOpacity="0.18" />
              <stop offset="70%" stopColor="#2563eb" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#059669" stopOpacity="0.24" />
            </linearGradient>
          </defs>

          <line
            x1="40"
            y1="62"
            x2="720"
            y2="62"
            stroke="currentColor"
            className="text-zinc-200 dark:text-zinc-800"
            strokeWidth="1"
            strokeDasharray="4 4"
          />

          {stageMetrics.slice(0, -1).map((curr, idx) => {
            const next = stageMetrics[idx + 1];
            const x1 = 95 + idx * 190 + 40;
            const x2 = 95 + (idx + 1) * 190 - 40;
            const h1 = Math.max(12, (curr.count / maxCount) * 64);
            const h2 = Math.max(12, (next.count / maxCount) * 64);
            const pathD = `
              M ${x1} ${62 - h1 / 2}
              C ${(x1 + x2) / 2} ${62 - h1 / 2}, ${(x1 + x2) / 2} ${62 - h2 / 2}, ${x2} ${62 - h2 / 2}
              L ${x2} ${62 + h2 / 2}
              C ${(x1 + x2) / 2} ${62 + h2 / 2}, ${(x1 + x2) / 2} ${62 + h1 / 2}, ${x1} ${62 + h1 / 2}
              Z
            `;
            return <path key={curr.stage} d={pathD} fill="url(#swissFlowGrad)" />;
          })}

          {stageMetrics.map((m, idx) => {
            const cx = 95 + idx * 190;
            const height = Math.max(30, (m.count / maxCount) * 76);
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
                  x={cx - 40}
                  y={62 - height / 2}
                  width="80"
                  height={height}
                  rx="4"
                  fill={m.fill}
                  stroke={m.stroke}
                  strokeWidth={isHovered ? '2' : '1.25'}
                />
                <text
                  x={cx}
                  y="59"
                  textAnchor="middle"
                  className="fill-zinc-950 dark:fill-white font-mono text-[15px] font-bold"
                >
                  {m.count}
                </text>
                <text
                  x={cx}
                  y="75"
                  textAnchor="middle"
                  className="fill-zinc-600 dark:fill-zinc-300 text-[10px] font-medium"
                >
                  {m.stage}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 border border-zinc-200 dark:border-zinc-800 rounded-md divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 dark:divide-zinc-800 overflow-hidden">
        {stageMetrics.map((m) => (
          <button
            key={m.stage}
            type="button"
            onClick={() => onSelectStage?.(m.stage)}
            onMouseEnter={() => setHoveredStage(m.stage)}
            onMouseLeave={() => setHoveredStage(null)}
            className={`text-left p-3 transition-colors ${
              hoveredStage === m.stage
                ? 'bg-zinc-100/90 dark:bg-zinc-800/70'
                : 'bg-zinc-50/40 dark:bg-zinc-900/40 hover:bg-zinc-100/60 dark:hover:bg-zinc-800/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className={`text-xs font-semibold ${m.textClass}`}>
                {m.index} {m.stage}
              </span>
              <span className="font-mono text-sm font-bold text-zinc-950 dark:text-zinc-100 tabular-nums">
                {m.count}
              </span>
            </div>
            <div className="mt-2 h-1 w-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
              <div
                className={`h-full ${m.barClass}`}
                style={{width: `${(m.count / total) * 100}%`}}
              />
            </div>
            <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
              {m.count > 0 ? `Avg ${formatCurrencyCompact(m.avgComp)}` : 'No roles'}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}

interface ApplicationActivityChartProps {
  data: WeeklyActivityPoint[];
}

export function ApplicationActivityChart({data}: ApplicationActivityChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(
    ...data.flatMap((d) => [d.applications, d.interviews, d.outreach]),
    4
  );

  const width = 460;
  const height = 175;
  const padLeft = 28;
  const padBottom = 26;
  const padTop = 14;
  const chartW = width - padLeft - 16;
  const chartH = height - padBottom - padTop;
  const stepX = chartW / Math.max(data.length, 1);

  const yPos = (val: number) => padTop + chartH - (val / maxVal) * chartH;

  const interviewPath = data
    .map((d, i) => {
      const x = padLeft + i * stepX + stepX / 2;
      const y = yPos(d.interviews);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const hovered = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4 text-zinc-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-zinc-400 dark:bg-zinc-600" aria-hidden="true" />
            <span>Outreach</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-blue-600 dark:bg-blue-500" aria-hidden="true" />
            <span>Active Roles</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 bg-emerald-500" aria-hidden="true" />
            <span>Interviews</span>
          </span>
        </div>
        {hovered && (
          <span className="font-mono text-[11px] text-blue-700 dark:text-blue-400 tabular-nums">
            {hovered.week}: {hovered.applications} roles · {hovered.outreach} outreach ·{' '}
            {hovered.interviews} loops
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-44"
        role="img"
        aria-label="Weekly career activity analytics chart"
      >
        {[0, 0.5, 1].map((ratio) => {
          const y = padTop + chartH * (1 - ratio);
          const val = Math.round(maxVal * ratio);
          return (
            <g key={ratio}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - 12}
                y2={y}
                stroke="currentColor"
                className="text-zinc-200 dark:text-zinc-800"
                strokeWidth="1"
              />
              <text
                x={padLeft - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-zinc-400 dark:fill-zinc-500 font-mono text-[9px]"
              >
                {val}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const groupX = padLeft + i * stepX + stepX / 2;
          const barW = 14;
          const appH = (d.applications / maxVal) * chartH;
          const outH = (d.outreach / maxVal) * chartH;
          const isHover = hoveredIdx === i;

          return (
            <g
              key={d.week}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              {isHover && (
                <rect
                  x={groupX - 24}
                  y={padTop}
                  width="48"
                  height={chartH}
                  rx="3"
                  className="fill-zinc-100 dark:fill-zinc-800/50"
                />
              )}
              <rect
                x={groupX - barW - 2}
                y={padTop + chartH - outH}
                width={barW}
                height={Math.max(2, outH)}
                rx="2"
                className="fill-zinc-400/80 dark:fill-zinc-600"
              />
              <rect
                x={groupX + 2}
                y={padTop + chartH - appH}
                width={barW}
                height={Math.max(2, appH)}
                rx="2"
                className="fill-blue-600 dark:fill-blue-500"
              />
              <text
                x={groupX}
                y={height - 6}
                textAnchor="middle"
                className="fill-zinc-500 dark:fill-zinc-400 text-[10px] font-medium"
              >
                {d.week}
              </text>
            </g>
          );
        })}

        <path
          d={interviewPath}
          fill="none"
          stroke="#10b981"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {data.map((d, i) => {
          const x = padLeft + i * stepX + stepX / 2;
          const y = yPos(d.interviews);
          return (
            <circle
              key={`pt-${d.week}`}
              cx={x}
              cy={y}
              r={hoveredIdx === i ? '4.5' : '3.2'}
              className="fill-emerald-500 stroke-white dark:stroke-[#111114]"
              strokeWidth="1.5"
            />
          );
        })}
      </svg>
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
  const [hoveredAxis, setHoveredAxis] = useState<number | null>(null);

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
      const hits = axis.keywords.filter((k) => containsTerm(profileCorpus, k)).length;
      return Math.min(1, Math.max(0.25, hits / 4));
    });

    const dVals = AXES.map((axis) => {
      const hits = axis.keywords.filter((k) => containsTerm(demandCorpus, k)).length;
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
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-blue-600 dark:bg-blue-500" aria-hidden="true" />
          <span>Profile Strength</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs border border-zinc-400 dark:border-zinc-500 bg-zinc-500/15" aria-hidden="true" />
          <span>Pipeline Demand</span>
        </span>
      </div>

      <svg
        viewBox="0 0 300 256"
        className="w-full max-w-[290px] mx-auto h-52"
        role="img"
        aria-label="Capability coverage vs pipeline demand radar chart"
      >
        {[0.33, 0.66, 1].map((ring) => (
          <polygon
            key={ring}
            points={toPolygon(AXES.map(() => ring))}
            fill="none"
            stroke="currentColor"
            className="text-zinc-200 dark:text-zinc-800"
            strokeWidth="1"
          />
        ))}

        {AXES.map((axis, idx) => {
          const outer = getPoint(idx, 1);
          const labelPt = getPoint(idx, 1.24);
          return (
            <g
              key={axis.label}
              onMouseEnter={() => setHoveredAxis(idx)}
              onMouseLeave={() => setHoveredAxis(null)}
              className="cursor-pointer"
            >
              <line
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke="currentColor"
                className="text-zinc-200 dark:text-zinc-800"
                strokeWidth="1"
              />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className={`text-[10px] font-medium ${
                  hoveredAxis === idx
                    ? 'fill-blue-600 dark:fill-blue-400 font-semibold'
                    : 'fill-zinc-600 dark:fill-zinc-300'
                }`}
              >
                {axis.label}
              </text>
            </g>
          );
        })}

        <polygon
          points={toPolygon(demandValues)}
          fill="rgba(113, 113, 122, 0.14)"
          stroke="#71717a"
          strokeWidth="1.4"
          strokeDasharray="3 3"
        />

        <polygon
          points={toPolygon(profileValues)}
          fill="rgba(37, 99, 235, 0.18)"
          stroke="#2563eb"
          strokeWidth="2"
        />

        {profileValues.map((v, idx) => {
          const pt = getPoint(idx, v);
          return (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r={hoveredAxis === idx ? '4.5' : '3.2'}
              className="fill-blue-600 dark:fill-blue-400"
            />
          );
        })}
      </svg>

      <div className="min-h-[16px] text-center text-[11px] font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
        {hoveredAxis !== null ? (
          <span>
            {AXES[hoveredAxis].label}: Profile{' '}
            {Math.round(profileValues[hoveredAxis] * 100)}% vs Demand{' '}
            {Math.round(demandValues[hoveredAxis] * 100)}%
          </span>
        ) : (
          <span>Hover any axis to inspect coverage delta</span>
        )}
      </div>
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
      <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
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
                    ? 'bg-emerald-600 dark:bg-emerald-500'
                    : 'bg-blue-600 dark:bg-blue-500'
                  : 'bg-zinc-200 dark:bg-zinc-800'
              }`}
            />
            {idx < TRACK_STAGES.length - 1 && (
              <span
                className={`h-px w-3 ${
                  idx < activeIdx
                    ? stage === 'Offer'
                      ? 'bg-emerald-600 dark:bg-emerald-500'
                      : 'bg-blue-600 dark:bg-blue-500'
                    : 'bg-zinc-200 dark:bg-zinc-800'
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
  label?: string;
  sublabel?: string;
}

export function KeywordCoverageRing({
  matched,
  total,
  label = 'Keyword Alignment',
  sublabel = 'Target JD terms matched in profile',
}: KeywordCoverageRingProps) {
  const safeTotal = Math.max(total, 1);
  const ratio = Math.max(0, Math.min(1, matched / safeTotal));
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
          className="text-zinc-200 dark:text-zinc-800"
          strokeWidth="4.5"
        />
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-blue-600 dark:text-blue-500 transition-all duration-300"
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
          className="fill-zinc-950 dark:fill-white font-mono text-[11px] font-bold"
        >
          {matched}/{total}
        </text>
      </svg>
      <div>
        <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
          {label}
        </p>
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
          {sublabel}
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
  const [hoveredAppId, setHoveredAppId] = useState<string | null>(null);
  const activeApps = applications.filter((a) => a.stage !== 'Archived');
  if (activeApps.length === 0) return null;

  const maxTotal = Math.max(
    targetComp,
    ...activeApps.map((a) => getTotalCompensation(a)),
    100000
  );
  const targetPct = Math.min(100, Math.round((targetComp / maxTotal) * 100));
  const hoveredApp = activeApps.find((a) => a.id === hoveredAppId) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-blue-600 dark:bg-blue-500" aria-hidden="true" />
            <span>Base</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-zinc-400 dark:bg-zinc-500" aria-hidden="true" />
            <span>Equity / yr</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600 dark:bg-emerald-500" aria-hidden="true" />
            <span>Bonus</span>
          </span>
        </div>
        <span className="font-mono tabular-nums text-zinc-700 dark:text-zinc-200">
          {hoveredApp
            ? `${hoveredApp.company}: ${formatCurrencyCompact(hoveredApp.compensationBase)} base + ${formatCurrencyCompact(hoveredApp.compensationEquity)} eq + ${formatCurrencyCompact(hoveredApp.compensationBonus)} bonus`
            : `Target Benchmark: ${formatCurrencyCompact(targetComp)}`}
        </span>
      </div>

      <div className="space-y-3">
        {activeApps.map((app) => {
          const total = getTotalCompensation(app);
          const basePct = (app.compensationBase / maxTotal) * 100;
          const eqPct = (app.compensationEquity / maxTotal) * 100;
          const bonusPct = (app.compensationBonus / maxTotal) * 100;

          return (
            <div
              key={app.id}
              onMouseEnter={() => setHoveredAppId(app.id)}
              onMouseLeave={() => setHoveredAppId(null)}
              className="space-y-1 cursor-default"
            >
              <div className="flex items-baseline justify-between gap-3 text-xs">
                <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate">
                  {app.company} · {app.stage}
                </span>
                <span className="font-mono font-semibold text-zinc-950 dark:text-zinc-100 tabular-nums shrink-0">
                  {formatCurrencyCompact(total)}
                </span>
              </div>
              <div className="relative h-2.5 w-full rounded-xs bg-zinc-100 dark:bg-zinc-800/90 overflow-hidden flex">
                <div style={{width: `${basePct}%`}} className="bg-blue-600 dark:bg-blue-500 h-full transition-all duration-200" />
                <div style={{width: `${eqPct}%`}} className="bg-zinc-400 dark:bg-zinc-500 h-full transition-all duration-200" />
                <div style={{width: `${bonusPct}%`}} className="bg-emerald-600 dark:bg-emerald-500 h-full transition-all duration-200" />
                <div
                  style={{left: `clamp(0px, calc(${targetPct}% - 1px), calc(100% - 2px))`}}
                  className="absolute top-0 bottom-0 w-0.5 bg-zinc-950 dark:bg-white"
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
