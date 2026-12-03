import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI, Type} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Open Settings > Secrets to set your Gemini API key.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractErrorInfo(err: unknown): {message: string; statusCode?: number} {
  const rawMessage =
    err instanceof Error ? err.message : 'Unexpected server error while calling Gemini API.';

  // Gemini SDK sometimes wraps JSON error payloads inside Error.message
  const jsonStart = rawMessage.indexOf('{');
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(rawMessage.slice(jsonStart)) as {
        error?: {code?: number; message?: string; status?: string};
      };
      if (parsed?.error?.message) {
        return {
          message: parsed.error.message,
          statusCode: typeof parsed.error.code === 'number' ? parsed.error.code : undefined,
        };
      }
    } catch {
      // Fall through to raw message
    }
  }

  return {message: rawMessage};
}

function isRetryableGeminiError(err: unknown): boolean {
  const {message, statusCode} = extractErrorInfo(err);
  if (statusCode === 503 || statusCode === 504 || statusCode === 429) return true;
  return /\b(503|504|429|UNAVAILABLE|RESOURCE_EXHAUSTED|DEADLINE_EXCEEDED|ECONNRESET|ETIMEDOUT)\b/i.test(
    message
  );
}

async function withGeminiRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries && isRetryableGeminiError(err)) {
        const delayMs = 600 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

function handleGeminiError(res: Response, err: unknown) {
  const {message, statusCode} = extractErrorInfo(err);
  console.error('[CareerOS Gemini Error]', message);

  let status = statusCode && statusCode >= 400 && statusCode < 600 ? statusCode : 500;
  if (message.includes('GEMINI_API_KEY is not configured')) {
    status = 503;
  } else if (message.includes('403') || message.includes('PERMISSION_DENIED')) {
    status = 403;
  } else if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    status = 429;
  } else if (message.includes('503') || message.includes('UNAVAILABLE')) {
    status = 503;
  } else if (message.includes('404') || message.includes('NOT_FOUND')) {
    status = 404;
  } else if (message.includes('400') || message.includes('API_KEY_INVALID')) {
    status = 400;
  }

  res.status(status).json({error: message});
}

function parseJsonResponse<T extends Record<string, unknown>>(
  rawText: string | undefined,
  defaults: T
): T {
  if (!rawText) {
    throw new Error('The AI model returned an empty response. Please try again.');
  }
  let trimmed = rawText.trim();
  if (trimmed.startsWith('```')) {
    trimmed = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    throw new Error('The AI model returned an unreadable response format. Please try again.');
  }

  const result: Record<string, unknown> = {...defaults};
  for (const [key, defaultVal] of Object.entries(defaults)) {
    const val = parsed[key];
    if (Array.isArray(defaultVal)) {
      result[key] = Array.isArray(val) ? val : defaultVal;
    } else if (typeof defaultVal === 'string') {
      result[key] = typeof val === 'string' ? val : defaultVal;
    } else if (val !== undefined) {
      result[key] = val;
    }
  }
  return result as T;
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '2mb'}));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({status: 'ok'});
  });

  app.post('/api/career/analyze-role', async (req: Request, res: Response) => {
    try {
      const {roleTitle, company, jobDescription, resumeSummary, skills, experiences} = req.body ?? {};
      if (!roleTitle || !jobDescription) {
        res.status(400).json({error: 'Role title and job description are required.'});
        return;
      }

      const ai = getGeminiClient();
      const prompt = `Analyze how well this candidate aligns with the target role and craft a direct outreach note.

TARGET ROLE: ${roleTitle} at ${company || 'Target Company'}
JOB DESCRIPTION:
${jobDescription}

CANDIDATE SUMMARY:
${resumeSummary || 'Experienced engineering and product leader.'}

CANDIDATE SKILLS:
${Array.isArray(skills) ? skills.join(', ') : ''}

EXPERIENCE HIGHLIGHTS:
${Array.isArray(experiences) ? experiences.map((e: {role?: string; company?: string; bullets?: unknown}) => `${e?.role || 'Role'} @ ${e?.company || 'Company'}: ${(Array.isArray(e?.bullets) ? e.bullets : []).join(' | ')}`).join('\n') : ''}`;

      const response = await withGeminiRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You are an executive career strategist. Provide candid, concrete, evidence-based role fit analysis without fluff or buzzwords.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                fitSummary: {
                  type: Type.STRING,
                  description: '2-3 sentence candid assessment of role alignment and positioning.',
                },
                strengths: {
                  type: Type.ARRAY,
                  items: {type: Type.STRING},
                  description: '3 concrete evidence-backed alignment strengths.',
                },
                gaps: {
                  type: Type.ARRAY,
                  items: {type: Type.STRING},
                  description: '2-3 specific experience or keyword gaps to address.',
                },
                recommendedAngle: {
                  type: Type.STRING,
                  description: '1 concise positioning thesis to lead with in interviews and cover notes.',
                },
                outreachMessage: {
                  type: Type.STRING,
                  description: 'A crisp 75-100 word outreach note to a hiring manager.',
                },
              },
              required: ['fitSummary', 'strengths', 'gaps', 'recommendedAngle', 'outreachMessage'],
            },
          },
        })
      );

      const parsed = parseJsonResponse(response.text, {
        fitSummary: '',
        strengths: [],
        gaps: [],
        recommendedAngle: '',
        outreachMessage: '',
      });
      res.json(parsed);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  app.post('/api/career/tailor-resume', async (req: Request, res: Response) => {
    try {
      const {targetRole, company, jobDescription, headline, summary, skills, experiences} =
        req.body ?? {};
      if (!targetRole || !jobDescription) {
        res.status(400).json({error: 'Target role and job description are required.'});
        return;
      }

      const ai = getGeminiClient();
      const experienceList = Array.isArray(experiences) ? experiences : [];
      const prompt = `Tailor this candidate's resume to the target role while keeping all facts truthful to their background.

TARGET ROLE: ${targetRole} at ${company || 'Target Company'}
JOB DESCRIPTION:
${jobDescription}

CURRENT HEADLINE: ${headline || ''}
CURRENT SUMMARY: ${summary || ''}
CURRENT SKILLS: ${Array.isArray(skills) ? skills.join(', ') : ''}

EXPERIENCES TO TAILOR:
${experienceList
  .map(
    (e: {id?: string; role?: string; company?: string; bullets?: unknown}) =>
      `[ID: ${e?.id || 'exp'}] ${e?.role || 'Role'} at ${e?.company || 'Company'}\n${(Array.isArray(e?.bullets) ? e.bullets : []).map((b, i) => `  - (${i}) ${b}`).join('\n')}`
  )
  .join('\n\n')}`;

      const response = await withGeminiRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You are a precision technical resume editor. Rewrite summaries and bullets for measurable impact, strong verbs, and natural keyword alignment without inventing false metrics.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                tailoredHeadline: {
                  type: Type.STRING,
                  description: 'Sharp 1-line headline aligned to the target role.',
                },
                tailoredSummary: {
                  type: Type.STRING,
                  description: '2-3 sentence executive summary tailored to the target role.',
                },
                bulletRewrites: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      experienceId: {type: Type.STRING},
                      roleLabel: {type: Type.STRING},
                      original: {type: Type.STRING},
                      tailored: {type: Type.STRING},
                      rationale: {type: Type.STRING},
                    },
                    required: ['experienceId', 'roleLabel', 'original', 'tailored', 'rationale'],
                  },
                  description: '3 to 5 high-leverage bullet rewrites across the candidate experiences.',
                },
                keywordsToSurface: {
                  type: Type.ARRAY,
                  items: {type: Type.STRING},
                  description: '5-8 domain terms from the job description to weave into skills or narrative.',
                },
              },
              required: ['tailoredHeadline', 'tailoredSummary', 'bulletRewrites', 'keywordsToSurface'],
            },
          },
        })
      );

      const parsed = parseJsonResponse(response.text, {
        tailoredHeadline: '',
        tailoredSummary: '',
        bulletRewrites: [],
        keywordsToSurface: [],
      });
      res.json(parsed);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  app.post('/api/career/interview-prep', async (req: Request, res: Response) => {
    try {
      const {roleTitle, company, interviewStage, jobDescription, resumeSummary} = req.body ?? {};
      if (!roleTitle) {
        res.status(400).json({error: 'Role title is required.'});
        return;
      }

      const ai = getGeminiClient();
      const prompt = `Prepare an interview briefing for:
ROLE: ${roleTitle} at ${company || 'Target Company'}
INTERVIEW STAGE: ${interviewStage || 'Technical & Behavioral Deep Dive'}
JOB DESCRIPTION:
${jobDescription || 'Senior engineering / product leadership scope.'}
CANDIDATE BACKGROUND:
${resumeSummary || ''}`;

      const response = await withGeminiRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You are a principal hiring bar-raiser. Generate realistic, high-signal interview questions and clear evaluation criteria.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                briefing: {
                  type: Type.STRING,
                  description: 'Concise 2-sentence overview of what this interview stage tests.',
                },
                evaluationFocus: {
                  type: Type.ARRAY,
                  items: {type: Type.STRING},
                  description: '3 core competencies the interviewer will probe.',
                },
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: {type: Type.STRING},
                      category: {type: Type.STRING},
                      question: {type: Type.STRING},
                      whatTheyLookFor: {type: Type.STRING},
                      starOutline: {type: Type.STRING},
                    },
                    required: ['id', 'category', 'question', 'whatTheyLookFor', 'starOutline'],
                  },
                  description: '4 tailored practice questions for this exact role and stage.',
                },
              },
              required: ['briefing', 'evaluationFocus', 'questions'],
            },
          },
        })
      );

      const parsed = parseJsonResponse(response.text, {
        briefing: '',
        evaluationFocus: [],
        questions: [],
      });
      res.json(parsed);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  app.post('/api/career/interview-feedback', async (req: Request, res: Response) => {
    try {
      const {roleTitle, company, interviewStage, question, answer, resumeSummary} = req.body ?? {};
      if (!question || !answer) {
        res.status(400).json({error: 'Both question and candidate answer are required.'});
        return;
      }

      const ai = getGeminiClient();
      const prompt = `Evaluate this candidate's mock interview answer.

ROLE: ${roleTitle || 'Senior Role'} at ${company || 'Company'} (${interviewStage || 'Interview'})
QUESTION: ${question}
CANDIDATE ANSWER:
${answer}

CANDIDATE CONTEXT:
${resumeSummary || ''}`;

      const response = await withGeminiRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You are a candid hiring committee coach. Give specific, actionable feedback on clarity, ownership, measurable outcome, and depth.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                verdict: {
                  type: Type.STRING,
                  description: 'Must be one of: Strong, Solid, Needs Work',
                },
                strengths: {
                  type: Type.ARRAY,
                  items: {type: Type.STRING},
                  description: '2-3 things that worked well in the answer.',
                },
                improvements: {
                  type: Type.ARRAY,
                  items: {type: Type.STRING},
                  description: '2-3 specific gaps or ways to sharpen structure/metrics.',
                },
                revisedSample: {
                  type: Type.STRING,
                  description: 'A sharper 3-4 sentence rewrite demonstrating higher signal.',
                },
                followUpQuestion: {
                  type: Type.STRING,
                  description: 'A realistic follow-up probe an interviewer would ask next.',
                },
              },
              required: ['verdict', 'strengths', 'improvements', 'revisedSample', 'followUpQuestion'],
            },
          },
        })
      );

      const parsed = parseJsonResponse(response.text, {
        verdict: 'Solid',
        strengths: [],
        improvements: [],
        revisedSample: '',
        followUpQuestion: '',
      });
      res.json(parsed);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  app.post('/api/career/roadmap', async (req: Request, res: Response) => {
    try {
      const {currentRole, targetRole, horizonMonths, currentSkills, targetComp, resumeSummary} =
        req.body ?? {};
      if (!targetRole) {
        res.status(400).json({error: 'Target role is required.'});
        return;
      }

      const ai = getGeminiClient();
      const prompt = `Build a concrete career progression roadmap.

CURRENT ROLE: ${currentRole || 'Senior Software Engineer'}
TARGET ROLE: ${targetRole}
HORIZON: ${horizonMonths || 12} months
TARGET TOTAL COMP: ${targetComp ? `$${targetComp}` : 'Competitive market rate'}
CURRENT SKILLS: ${Array.isArray(currentSkills) ? currentSkills.join(', ') : ''}
BACKGROUND: ${resumeSummary || ''}`;

      const response = await withGeminiRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You are a pragmatic career advisor for senior tech and product professionals. Produce concrete, verifiable milestones instead of vague advice.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                strategySummary: {
                  type: Type.STRING,
                  description: '2-3 sentence strategic thesis for reaching the target role.',
                },
                milestones: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: {type: Type.STRING},
                      phase: {type: Type.STRING},
                      category: {type: Type.STRING},
                      title: {type: Type.STRING},
                      deliverable: {type: Type.STRING},
                      timeframe: {type: Type.STRING},
                    },
                    required: ['id', 'phase', 'category', 'title', 'deliverable', 'timeframe'],
                  },
                  description: '6 concrete milestones across skill depth, visible proof, and network positioning.',
                },
                compensationNote: {
                  type: Type.STRING,
                  description: 'Concise guidance on positioning and compensation levers for this transition.',
                },
              },
              required: ['strategySummary', 'milestones', 'compensationNote'],
            },
          },
        })
      );

      const parsed = parseJsonResponse(response.text, {
        strategySummary: '',
        milestones: [],
        compensationNote: '',
      });
      res.json(parsed);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req: Request, res: Response) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({error: 'API route not found.'});
          return;
        }
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerOS server running on http://localhost:${PORT}`);
  });
}

startServer();
