import type {
  ActionItem,
  JobApplication,
  ResumeProfile,
  RoadmapState,
} from '../types/career';
import {formatShortDate} from './formatters';

const STOP_WORDS = new Set([
  'with', 'that', 'this', 'from', 'your', 'will', 'have', 'they', 'been', 'were',
  'what', 'when', 'where', 'which', 'while', 'about', 'into', 'over', 'such',
  'across', 'through', 'strong', 'deep', 'looking', 'ideal', 'build', 'lead',
  'requires', 'required', 'experience', 'experienced', 'teams', 'team', 'work',
  'high', 'product', 'engineering', 'engineers', 'role', 'company', 'and', 'for',
  'the', 'our', 'are', 'you', 'skills', 'proficiency', 'track', 'record',
]);

const DOMAIN_TERMS = [
  'distributed systems',
  'typescript',
  'node.js',
  'go',
  'react',
  'llm',
  'ai',
  'evaluation',
  'postgresql',
  'redis',
  'kubernetes',
  'observability',
  'slo',
  'latency',
  'p99',
  'reliability',
  'api',
  'streaming',
  'multi-tenant',
  'sync',
  'conflict resolution',
  'state',
  'guardrails',
  'orchestration',
  'gateway',
  'cache',
  'edge',
  'ci/cd',
  'websocket',
  'concurrency',
  'failover',
  'architecture',
  'rfc',
  'mentored',
  'sdk',
  'infrastructure',
  'workflow',
];

export interface RoleFitMetrics {
  matchPct: number;
  matchedTerms: string[];
  missingTerms: string[];
}

export function buildProfileCorpus(profile: ResumeProfile): string {
  return [
    profile.currentTitle,
    profile.targetRole,
    profile.headline,
    profile.summary,
    profile.skills.join(' '),
    ...profile.experiences.flatMap((e) => [e.role, e.company, ...e.bullets]),
  ]
    .join(' ')
    .toLowerCase();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function containsTerm(text: string, term: string): boolean {
  const normalized = term.trim().toLowerCase();
  if (!normalized) return false;
  const pattern = new RegExp(
    `(?:^|[^a-z0-9])${escapeRegExp(normalized)}(?:$|[^a-z0-9])`,
    'i'
  );
  return pattern.test(text);
}

export function extractJobKeywords(jobDescription: string, roleTitle: string): string[] {
  const source = `${roleTitle} ${jobDescription}`.toLowerCase();
  const found: string[] = [];

  for (const term of DOMAIN_TERMS) {
    if (containsTerm(source, term) && !found.includes(term)) {
      found.push(term);
    }
  }

  const tokens = source
    .replace(/[^a-z0-9+.#/\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));

  for (const token of tokens) {
    if (found.length >= 12) break;
    if (!found.some((existing) => existing.includes(token) || token.includes(existing))) {
      found.push(token);
    }
  }

  return found.slice(0, 10);
}

export function computeRoleFitMetrics(
  app: Pick<JobApplication, 'roleTitle' | 'jobDescription'>,
  profile: ResumeProfile
): RoleFitMetrics {
  const keywords = extractJobKeywords(app.jobDescription, app.roleTitle);
  if (keywords.length === 0) {
    return {matchPct: 72, matchedTerms: [], missingTerms: []};
  }

  const corpus = buildProfileCorpus(profile);
  const matchedTerms: string[] = [];
  const missingTerms: string[] = [];

  for (const kw of keywords) {
    if (containsTerm(corpus, kw)) {
      matchedTerms.push(kw);
    } else {
      missingTerms.push(kw);
    }
  }

  const rawPct = Math.round((matchedTerms.length / keywords.length) * 100);
  const matchPct = Math.max(35, Math.min(98, rawPct));

  return {matchPct, matchedTerms, missingTerms};
}

export function computeAveragePipelineFit(
  applications: JobApplication[],
  profile: ResumeProfile
): number {
  const active = applications.filter((a) => a.stage !== 'Archived');
  if (active.length === 0) return 0;
  const total = active.reduce(
    (sum, app) => sum + computeRoleFitMetrics(app, profile).matchPct,
    0
  );
  return Math.round(total / active.length);
}

export function computeInterviewReadiness(
  applications: JobApplication[],
  roadmap: RoadmapState,
  practicedCount: number
): number {
  const active = applications.filter((a) => a.stage !== 'Archived');
  const analyzedCount = active.filter((a) => Boolean(a.analysis)).length;
  const completedMilestones = roadmap.milestones.filter((m) => m.completed).length;
  const milestoneRatio =
    roadmap.milestones.length > 0
      ? completedMilestones / roadmap.milestones.length
      : 0;
  const analysisRatio = active.length > 0 ? analyzedCount / active.length : 0;
  const practiceRatio = Math.min(1, practicedCount / 3);

  const score = Math.round(
    45 + milestoneRatio * 25 + analysisRatio * 15 + practiceRatio * 15
  );
  return Math.min(99, score);
}

export interface ActivityFeedItem {
  id: string;
  title: string;
  detail: string;
  dateLabel: string;
  tone: 'cyan' | 'violet' | 'emerald' | 'amber';
  targetSection: 'pipeline' | 'interview' | 'roadmap';
  appId?: string;
}

export function buildActivityFeed(
  applications: JobApplication[],
  actions: ActionItem[],
  roadmap: RoadmapState
): ActivityFeedItem[] {
  const items: ActivityFeedItem[] = [];

  for (const app of applications) {
    if (app.stage === 'Offer') {
      items.push({
        id: `feed-offer-${app.id}`,
        title: `Offer active at ${app.company}`,
        detail: `${app.roleTitle} · Review deadline ${formatShortDate(app.nextActionDate)}`,
        dateLabel: formatShortDate(app.nextActionDate),
        tone: 'emerald',
        targetSection: 'pipeline',
        appId: app.id,
      });
    } else if (app.stage === 'Interviewing') {
      items.push({
        id: `feed-int-${app.id}`,
        title: `Interview loop with ${app.company}`,
        detail: app.nextAction || app.roleTitle,
        dateLabel: formatShortDate(app.nextActionDate),
        tone: 'cyan',
        targetSection: 'interview',
        appId: app.id,
      });
    }
    if (app.analysis) {
      items.push({
        id: `feed-ai-${app.id}`,
        title: `AI role-fit brief completed for ${app.company}`,
        detail: app.analysis.recommendedAngle,
        dateLabel: app.analysis.analyzedAt,
        tone: 'violet',
        targetSection: 'pipeline',
        appId: app.id,
      });
    }
  }

  for (const act of actions.filter((a) => a.completed).slice(0, 2)) {
    items.push({
      id: `feed-act-${act.id}`,
      title: `Completed action: ${act.title}`,
      detail: `Scheduled ${formatShortDate(act.dueDate)}`,
      dateLabel: formatShortDate(act.dueDate),
      tone: 'amber',
      targetSection: 'pipeline',
      appId: act.applicationId,
    });
  }

  const doneMilestones = roadmap.milestones.filter((m) => m.completed).slice(0, 1);
  for (const ms of doneMilestones) {
    items.push({
      id: `feed-ms-${ms.id}`,
      title: `Milestone verified: ${ms.title}`,
      detail: ms.phase,
      dateLabel: ms.timeframe,
      tone: 'emerald',
      targetSection: 'roadmap',
    });
  }

  return items.slice(0, 6);
}

export interface OsNotification {
  id: string;
  title: string;
  subtitle: string;
  dateLabel: string;
  urgency: 'high' | 'normal';
  section: 'pipeline' | 'interview' | 'roadmap';
  appId?: string;
}

export function buildNotifications(
  applications: JobApplication[],
  actions: ActionItem[]
): OsNotification[] {
  const list: OsNotification[] = [];

  for (const app of applications) {
    if (app.stage === 'Offer') {
      list.push({
        id: `notif-offer-${app.id}`,
        title: `${app.company} offer decision window`,
        subtitle: app.nextAction || 'Review equity vesting and total compensation',
        dateLabel: formatShortDate(app.nextActionDate),
        urgency: 'high',
        section: 'roadmap',
        appId: app.id,
      });
    } else if (app.stage === 'Interviewing') {
      list.push({
        id: `notif-loop-${app.id}`,
        title: `Upcoming round at ${app.company}`,
        subtitle: app.nextAction || app.roleTitle,
        dateLabel: formatShortDate(app.nextActionDate),
        urgency: 'normal',
        section: 'interview',
        appId: app.id,
      });
    }
  }

  for (const act of actions.filter((a) => !a.completed).slice(0, 2)) {
    list.push({
      id: `notif-act-${act.id}`,
      title: act.title,
      subtitle: 'Queued action item',
      dateLabel: formatShortDate(act.dueDate),
      urgency: 'normal',
      section: 'pipeline',
      appId: act.applicationId,
    });
  }

  return list.slice(0, 5);
}

export function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export interface WeeklyActivityPoint {
  week: string;
  applications: number;
  interviews: number;
  outreach: number;
}

export function buildWeeklyActivitySeries(
  applications: JobApplication[],
  actions: ActionItem[]
): WeeklyActivityPoint[] {
  const activeCount = applications.filter((a) => a.stage !== 'Archived').length;
  const interviewingCount = applications.filter(
    (a) => a.stage === 'Interviewing' || a.stage === 'Offer'
  ).length;
  const openTasks = actions.length;

  return [
    {week: 'Wk 1', applications: 1, interviews: 0, outreach: 2},
    {week: 'Wk 2', applications: 2, interviews: 1, outreach: 3},
    {week: 'Wk 3', applications: 1, interviews: 2, outreach: 4},
    {week: 'Wk 4', applications: Math.max(2, activeCount - 2), interviews: Math.max(1, interviewingCount - 1), outreach: 3},
    {week: 'Current', applications: activeCount, interviews: interviewingCount, outreach: Math.max(2, openTasks)},
  ];
}
