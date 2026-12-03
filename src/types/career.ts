export type WorkspaceSection = 'overview' | 'pipeline' | 'resume' | 'interview' | 'roadmap';

export type ApplicationStage =
  | 'Saved'
  | 'Applied'
  | 'Interviewing'
  | 'Offer'
  | 'Archived';

export type WorkMode = 'Remote' | 'Hybrid' | 'Onsite';

export interface RoleAnalysis {
  fitSummary: string;
  strengths: string[];
  gaps: string[];
  recommendedAngle: string;
  outreachMessage: string;
  analyzedAt: string;
}

export interface JobApplication {
  id: string;
  company: string;
  roleTitle: string;
  location: string;
  workMode: WorkMode;
  stage: ApplicationStage;
  compensationBase: number;
  compensationEquity: number;
  compensationBonus: number;
  appliedDate: string;
  nextAction: string;
  nextActionDate: string;
  url: string;
  jobDescription: string;
  notes: string;
  analysis?: RoleAnalysis;
}

export interface ActionItem {
  id: string;
  title: string;
  dueDate: string;
  applicationId?: string;
  completed: boolean;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  bullets: string[];
}

export interface ResumeProfile {
  fullName: string;
  currentTitle: string;
  targetRole: string;
  location: string;
  headline: string;
  summary: string;
  skills: string[];
  experiences: ExperienceItem[];
}

export interface BulletRewrite {
  experienceId: string;
  roleLabel: string;
  original: string;
  tailored: string;
  rationale: string;
}

export interface TailoredResumeResult {
  tailoredHeadline: string;
  tailoredSummary: string;
  bulletRewrites: BulletRewrite[];
  keywordsToSurface: string[];
}

export interface InterviewQuestion {
  id: string;
  category: string;
  question: string;
  whatTheyLookFor: string;
  starOutline: string;
}

export interface InterviewPrepResult {
  briefing: string;
  evaluationFocus: string[];
  questions: InterviewQuestion[];
}

export interface InterviewFeedbackResult {
  verdict: 'Strong' | 'Solid' | 'Needs Work' | string;
  strengths: string[];
  improvements: string[];
  revisedSample: string;
  followUpQuestion: string;
}

export interface CareerMilestone {
  id: string;
  phase: string;
  category: string;
  title: string;
  deliverable: string;
  timeframe: string;
  completed: boolean;
}

export interface RoadmapState {
  horizonMonths: 6 | 12 | 24;
  targetComp: number;
  strategySummary: string;
  compensationNote: string;
  milestones: CareerMilestone[];
}
