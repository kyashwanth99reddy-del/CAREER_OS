import type {
  ExperienceItem,
  InterviewFeedbackResult,
  InterviewPrepResult,
  RoleAnalysis,
  TailoredResumeResult,
} from '../types/career';

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return data as T;
}

export async function analyzeRoleFit(payload: {
  roleTitle: string;
  company: string;
  jobDescription: string;
  resumeSummary: string;
  skills: string[];
  experiences: ExperienceItem[];
}): Promise<Omit<RoleAnalysis, 'analyzedAt'>> {
  return postJson<Omit<RoleAnalysis, 'analyzedAt'>>('/api/career/analyze-role', payload);
}

export async function tailorResume(payload: {
  targetRole: string;
  company: string;
  jobDescription: string;
  headline: string;
  summary: string;
  skills: string[];
  experiences: ExperienceItem[];
}): Promise<TailoredResumeResult> {
  return postJson<TailoredResumeResult>('/api/career/tailor-resume', payload);
}

export async function generateInterviewPrep(payload: {
  roleTitle: string;
  company: string;
  interviewStage: string;
  jobDescription: string;
  resumeSummary: string;
}): Promise<InterviewPrepResult> {
  return postJson<InterviewPrepResult>('/api/career/interview-prep', payload);
}

export async function evaluateInterviewAnswer(payload: {
  roleTitle: string;
  company: string;
  interviewStage: string;
  question: string;
  answer: string;
  resumeSummary: string;
}): Promise<InterviewFeedbackResult> {
  return postJson<InterviewFeedbackResult>('/api/career/interview-feedback', payload);
}

export async function generateCareerRoadmap(payload: {
  currentRole: string;
  targetRole: string;
  horizonMonths: number;
  currentSkills: string[];
  targetComp: number;
  resumeSummary: string;
}): Promise<{
  strategySummary: string;
  compensationNote: string;
  milestones: Array<{
    id: string;
    phase: string;
    category: string;
    title: string;
    deliverable: string;
    timeframe: string;
  }>;
}> {
  return postJson('/api/career/roadmap', payload);
}
