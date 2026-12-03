import type {
  ActionItem,
  JobApplication,
  ResumeProfile,
  RoadmapState,
} from '../types/career';

export const USER_AVATAR_PATH = '/src/assets/images/avatar_career_user_1796303004408.jpg';
export const HERO_COMMAND_VISUAL = '/src/assets/images/hero_careeros_command_1796307180600.jpg';
export const RESUME_STUDIO_VISUAL = '/src/assets/images/visual_resume_synthesis_1796307180837.jpg';
export const INTERVIEW_LAB_VISUAL = '/src/assets/images/visual_interview_simulation_1796307181350.jpg';
export const CAREER_TRAJECTORY_VISUAL = '/src/assets/images/visual_career_trajectory_1796307182619.jpg';

export const INITIAL_RESUME_PROFILE: ResumeProfile = {
  fullName: 'Elena Vance',
  currentTitle: 'Staff Software Engineer',
  targetRole: 'Principal Platform & AI Systems Engineer',
  location: 'San Francisco, CA',
  headline:
    'Staff Software Engineer specializing in distributed developer platforms, low-latency inference tooling, and multi-tenant reliability.',
  summary:
    'Engineering leader with 9+ years architecting high-throughput TypeScript/Go services and developer-facing workflow platforms. Led platform reliability initiatives cutting p99 API latency by 42% while scaling multi-region infrastructure across 18 product teams.',
  skills: [
    'Distributed Systems',
    'TypeScript & Node.js',
    'Go',
    'React Architecture',
    'LLM Evaluation Pipelines',
    'PostgreSQL & Redis',
    'Kubernetes',
    'Observability & SLOs',
  ],
  experiences: [
    {
      id: 'exp-1',
      role: 'Staff Software Engineer, Core Platform',
      company: 'LatticeWorks',
      period: '2023 – Present',
      bullets: [
        'Architected event-driven workflow engine processing 140M+ daily state transitions with 99.98% delivery reliability.',
        'Designed internal AI evaluation harness comparing prompt and schema variants across 4,500 production regression fixtures.',
        'Mentored 6 senior engineers through quarterly architecture reviews and cross-team RFC standards.',
      ],
    },
    {
      id: 'exp-2',
      role: 'Senior Software Engineer, Developer Experience',
      company: 'CloudHarbor',
      period: '2020 – 2023',
      bullets: [
        'Rebuilt real-time build log streaming and telemetry console, reducing time-to-diagnose CI failures from 18 minutes to 4 minutes.',
        'Consolidated 11 fragmented microservice SDKs into a single typed client library adopted by 94% of engineering.',
      ],
    },
  ],
};

export const INITIAL_APPLICATIONS: JobApplication[] = [
  {
    id: 'app-linear',
    company: 'Linear',
    roleTitle: 'Staff Product Infrastructure Engineer',
    location: 'San Francisco / Remote',
    workMode: 'Remote',
    stage: 'Interviewing',
    compensationBase: 245000,
    compensationEquity: 140000,
    compensationBonus: 0,
    appliedDate: '2026-11-12',
    nextAction: 'Architecture deep dive with sync engine lead',
    nextActionDate: '2026-12-05',
    url: 'https://linear.app/careers',
    jobDescription:
      'Build local-first sync primitives, deterministic conflict resolution, and ultra-responsive client-server data pipelines for high-velocity engineering teams. Deep proficiency in TypeScript, indexed client storage, distributed state, and latency profiling required.',
    notes: 'Strong alignment on client-server state engines. Emphasize LatticeWorks event transition reliability and CloudHarbor streaming work.',
  },
  {
    id: 'app-stripe',
    company: 'Stripe',
    roleTitle: 'Staff Engineer, Developer AI Workflows',
    location: 'San Francisco, CA',
    workMode: 'Hybrid',
    stage: 'Offer',
    compensationBase: 258000,
    compensationEquity: 165000,
    compensationBonus: 25000,
    appliedDate: '2026-10-28',
    nextAction: 'Review equity vesting schedule and counter-offer positioning',
    nextActionDate: '2026-12-08',
    url: 'https://stripe.com/jobs',
    jobDescription:
      'Lead architecture for Stripe developer tooling and automated integration workflows. Requires strong API design instincts, production reliability track record, and experience building structured LLM tooling with strict safety guardrails.',
    notes: 'Final team match went very well with Checkout DX Director. Comp package delivered Dec 1; deadline Dec 11.',
  },
  {
    id: 'app-anthropic',
    company: 'Anthropic',
    roleTitle: 'Member of Technical Staff, Product Platform',
    location: 'San Francisco, CA',
    workMode: 'Hybrid',
    stage: 'Interviewing',
    compensationBase: 280000,
    compensationEquity: 210000,
    compensationBonus: 0,
    appliedDate: '2026-11-18',
    nextAction: 'Prepare evaluation harness case study for panel',
    nextActionDate: '2026-12-09',
    url: 'https://anthropic.com/careers',
    jobDescription:
      'Scale multi-tenant orchestration, streaming API gateways, and enterprise evaluation tooling powering Claude product surfaces. Seeking engineers experienced in high-throughput distributed systems, latency optimization, and rigorous testing.',
    notes: 'Recruiter specifically flagged interest in the 4,500-fixture evaluation harness.',
  },
  {
    id: 'app-vercel',
    company: 'Vercel',
    roleTitle: 'Principal Engineer, Build & Runtime',
    location: 'Remote (US)',
    workMode: 'Remote',
    stage: 'Applied',
    compensationBase: 240000,
    compensationEquity: 120000,
    compensationBonus: 15000,
    appliedDate: '2026-11-26',
    nextAction: 'Send tailored note to VP of Engineering',
    nextActionDate: '2026-12-04',
    url: 'https://vercel.com/careers',
    jobDescription:
      'Own build cache orchestration, edge runtime scheduling, and developer observability across millions of deployments. Looking for deep systems architecture, Go/TypeScript expertise, and measurable CI/CD speedup wins.',
    notes: 'Submitted referral through former CloudHarbor colleague.',
  },
  {
    id: 'app-figma',
    company: 'Figma',
    roleTitle: 'Staff Infrastructure Engineer, Multiplayer',
    location: 'San Francisco, CA',
    workMode: 'Hybrid',
    stage: 'Saved',
    compensationBase: 250000,
    compensationEquity: 150000,
    compensationBonus: 20000,
    appliedDate: '2026-12-01',
    nextAction: 'Tailor resume bullets for real-time state & submit',
    nextActionDate: '2026-12-07',
    url: 'https://figma.com/careers',
    jobDescription:
      'Scale real-time multiplayer state synchronization, WebSocket fan-out infrastructure, and fault-tolerant regional failover. Ideal candidates bring strong concurrency intuition and low-latency observability discipline.',
    notes: 'Need to highlight p99 latency reduction before submitting.',
  },
];

export const INITIAL_ACTIONS: ActionItem[] = [
  {
    id: 'act-1',
    title: 'Send tailored outreach note to Vercel VP of Engineering',
    dueDate: '2026-12-04',
    applicationId: 'app-vercel',
    completed: false,
  },
  {
    id: 'act-2',
    title: 'Prepare sync-engine tradeoff brief for Linear deep dive',
    dueDate: '2026-12-05',
    applicationId: 'app-linear',
    completed: false,
  },
  {
    id: 'act-3',
    title: 'Model Stripe offer equity vs. Anthropic upside scenarios',
    dueDate: '2026-12-08',
    applicationId: 'app-stripe',
    completed: false,
  },
  {
    id: 'act-4',
    title: 'Export updated evaluation harness case study slides',
    dueDate: '2026-12-09',
    applicationId: 'app-anthropic',
    completed: false,
  },
];

export const INITIAL_ROADMAP: RoadmapState = {
  horizonMonths: 12,
  targetComp: 460000,
  strategySummary:
    'Transition from Staff Product Platform execution into Principal-level technical leverage by pairing distributed state architecture proof with measurable AI workflow reliability outcomes.',
  compensationNote:
    'With an active Stripe Staff offer at $448K total annual comp, anchor Principal/Senior Staff negotiations around $460K–$500K total compensation using multi-team architectural scope and AI reliability ownership.',
  milestones: [
    {
      id: 'ms-1',
      phase: 'Phase 01 · Immediate (Months 1–2)',
      category: 'Interview Execution',
      title: 'Convert active Principal/Staff loops with architecture briefs',
      deliverable: 'Two written 2-page system case studies covering p99 latency & LLM eval pipelines.',
      timeframe: 'Dec 2026 – Jan 2027',
      completed: true,
    },
    {
      id: 'ms-2',
      phase: 'Phase 01 · Immediate (Months 1–2)',
      category: 'Compensation Positioning',
      title: 'Benchmark equity & refresh structures across competing offers',
      deliverable: 'Side-by-side 4-year cash + equity comparison sheet before final acceptance.',
      timeframe: 'Dec 2026',
      completed: false,
    },
    {
      id: 'ms-3',
      phase: 'Phase 02 · First 90 Days (Months 3–6)',
      category: 'Technical Leverage',
      title: 'Publish cross-org reliability & inference SLO specification',
      deliverable: 'Adopted RFC establishing latency budgets and automated regression gates.',
      timeframe: 'Q1 – Q2 2027',
      completed: false,
    },
    {
      id: 'ms-4',
      phase: 'Phase 02 · First 90 Days (Months 3–6)',
      category: 'Org Influence',
      title: 'Lead architectural review forum for 3+ adjacent product teams',
      deliverable: 'Monthly design review cadence reducing duplicated platform glue code.',
      timeframe: 'Q2 2027',
      completed: false,
    },
    {
      id: 'ms-5',
      phase: 'Phase 03 · Scale (Months 7–12)',
      category: 'External Proof',
      title: 'Ship public engineering write-up or systems conference talk',
      deliverable: 'Detailed postmortem/architecture article on deterministic AI workflow engines.',
      timeframe: 'Q3 2027',
      completed: false,
    },
    {
      id: 'ms-6',
      phase: 'Phase 03 · Scale (Months 7–12)',
      category: 'Promotion Readiness',
      title: 'Compile Principal-scope impact dossier with quantified business lift',
      deliverable: 'Documented multi-quarter revenue, cost, and reliability metrics for calibration.',
      timeframe: 'Q4 2027',
      completed: false,
    },
  ],
};
