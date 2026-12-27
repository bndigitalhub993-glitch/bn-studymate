import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Shared Gemini client initialized strictly on the server
const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Simple in-memory sliding-window daily usage tracker per user key (resets daily)
interface RateEntry {
  date: string;
  count: number;
}
const aiRateMap = new Map<string, RateEntry>();

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function checkAndIncrementQuota(userKey: string, plan: 'free' | 'premium'): { allowed: boolean; used: number; limit: number } {
  const limit = plan === 'premium' ? 100 : 12;
  const date = todayKey();
  const current = aiRateMap.get(userKey);
  if (!current || current.date !== date) {
    aiRateMap.set(userKey, { date, count: 1 });
    return { allowed: true, used: 1, limit };
  }
  if (current.count >= limit) {
    return { allowed: false, used: current.count, limit };
  }
  current.count += 1;
  aiRateMap.set(userKey, current);
  return { allowed: true, used: current.count, limit };
}

const aiRequestSchema = z.object({
  mode: z.enum([
    'explain',
    'quiz',
    'revision-plan',
    'summarize',
    'flashcards',
    'strategy',
    'cbt-review',
  ]),
  prompt: z.string().trim().min(2).max(4000),
  category: z.enum(['jamb', 'university']),
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('intermediate'),
  subject: z.string().trim().max(120).optional(),
  userId: z.string().trim().min(1).max(128).optional(),
  plan: z.enum(['free', 'premium']).default('free'),
});

const paystackInitSchema = z.object({
  email: z.string().email().max(254),
  planCode: z.enum(['monthly', 'quarterly', 'annual']),
  amountNaira: z.number().int().positive().max(500000),
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    aiConfigured: hasGeminiKey,
    paystackConfigured: Boolean(process.env.PAYSTACK_SECRET_KEY),
  });
});

app.post('/api/ai/study-assistant', async (req: Request, res: Response) => {
  const parsed = aiRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid request parameters.', details: parsed.error.flatten() });
    return;
  }

  if (!hasGeminiKey) {
    res.status(503).json({
      error: 'The AI Study Assistant is not configured yet. Add your GEMINI_API_KEY in Settings > Secrets to enable AI tutoring.',
    });
    return;
  }

  const { mode, prompt, category, level, subject, userId, plan } = parsed.data;
  const rateKey = userId || req.ip || 'anonymous';
  const quota = checkAndIncrementQuota(rateKey, plan);
  if (!quota.allowed) {
    res.status(429).json({
      error: `Daily AI limit reached (${quota.limit} requests on ${plan} plan). Upgrade or try again tomorrow.`,
      quota,
    });
    return;
  }

  const audienceContext =
    category === 'jamb'
      ? 'Nigerian JAMB/UTME candidate preparing for university entrance examinations'
      : 'University undergraduate managing coursework, continuous assessments, and examinations';

  const baseSystemInstruction = [
    `You are the BN StudyMate AI Study Assistant (by BN Digital Hub), an ethical academic tutor supporting a ${audienceContext}.`,
    `Target explanation depth: ${level}.`,
    subject ? `Primary subject/course focus: ${subject}.` : '',
    'Guidelines:',
    '- Explain clearly with structured headings or concise numbered steps.',
    '- Never fabricate official JAMB past questions, exam leaks, or institutional policies.',
    '- Clearly state when an answer is uncertain or when the student should verify with official syllabi, textbooks, or their lecturer.',
    '- Refuse to complete graded coursework dishonestly (instead guide the student through concepts and worked reasoning).',
    '- Encourage disciplined study habits, rest, and self-verification.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    if (mode === 'quiz') {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          `${baseSystemInstruction}\nGenerate original practice questions clearly marked as AI-generated practice (NOT official past questions). Provide 4 options (A-D), the correct option index (0-3), and a concise explanation.`,
        input: `Topic or focus area: ${prompt}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              disclaimer: { type: 'string' },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    options: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                    correctIndex: { type: 'integer' },
                    explanation: { type: 'string' },
                    topic: { type: 'string' },
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation', 'topic'],
                },
              },
            },
            required: ['title', 'disclaimer', 'questions'],
          },
        },
      });
      const jsonText = interaction.output_text?.trim() || '{}';
      const data = JSON.parse(jsonText);
      res.json({ mode, data, quota });
      return;
    }

    if (mode === 'flashcards') {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          `${baseSystemInstruction}\nCreate 5 concise, high-retention academic flashcards from the provided topic or notes.`,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              cards: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    front: { type: 'string' },
                    back: { type: 'string' },
                    hint: { type: 'string' },
                  },
                  required: ['front', 'back'],
                },
              },
            },
            required: ['title', 'cards'],
          },
        },
      });
      const jsonText = interaction.output_text?.trim() || '{}';
      const data = JSON.parse(jsonText);
      res.json({ mode, data, quota });
      return;
    }

    if (mode === 'revision-plan') {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          `${baseSystemInstruction}\nCreate a realistic, sustainable revision plan that explicitly includes rest periods to prevent burnout.`,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              planTitle: { type: 'string' },
              burnoutNote: { type: 'string' },
              days: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    day: { type: 'string' },
                    focus: { type: 'string' },
                    durationMinutes: { type: 'integer' },
                    breakMinutes: { type: 'integer' },
                    tasks: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                  },
                  required: ['day', 'focus', 'durationMinutes', 'breakMinutes', 'tasks'],
                },
              },
            },
            required: ['planTitle', 'burnoutNote', 'days'],
          },
        },
      });
      const jsonText = interaction.output_text?.trim() || '{}';
      const data = JSON.parse(jsonText);
      res.json({ mode, data, quota });
      return;
    }

    const modePromptPrefixes: Record<string, string> = {
      explain: 'Explain the following academic concept clearly with an example and a quick self-check question at the end:',
      summarize: 'Summarize the following learning notes into concise key takeaways, definitions, and likely exam angles:',
      strategy: 'Provide a practical, burnout-free study strategy and active recall approach for the following situation:',
      'cbt-review': 'Help the student genuinely understand the mistake in this CBT/practice question and how to avoid it next time:',
    };

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: baseSystemInstruction,
      input: `${modePromptPrefixes[mode] || ''}\n\n${prompt}`,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({ error: 'The AI service returned an empty response. Please try again.' });
      return;
    }

    res.json({ mode, text, quota });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected AI service error.';
    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'The AI service quota is temporarily exhausted. Check your billing settings in Settings > Secrets or retry shortly.',
      });
      return;
    }
    if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
      res.status(502).json({
        error: 'Unable to authenticate with Gemini API. Verify your GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }
    res.status(500).json({ error: `AI request failed: ${message}` });
  }
});

// Paystack integration boundary — never simulates successful payment without verified confirmation
app.post('/api/payments/paystack/initialize', async (req: Request, res: Response) => {
  const parsed = paystackInitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment initialization payload.' });
    return;
  }

  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    res.status(501).json({
      error:
        'Paystack payments are not connected yet. Add PAYSTACK_SECRET_KEY in Settings > Secrets to enable verified Naira checkout. Premium access is never activated without verified payment confirmation.',
      configured: false,
    });
    return;
  }

  try {
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: parsed.data.email,
        amount: parsed.data.amountNaira * 100,
        currency: 'NGN',
        metadata: { planCode: parsed.data.planCode },
      }),
    });
    const payload = await response.json();
    if (!response.ok || !payload?.status) {
      res.status(502).json({ error: payload?.message || 'Paystack rejected the transaction initialization.' });
      return;
    }
    res.json({
      configured: true,
      authorizationUrl: payload.data.authorization_url,
      reference: payload.data.reference,
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to reach Paystack.' });
  }
});

app.post('/api/payments/paystack/verify', async (req: Request, res: Response) => {
  const reference = typeof req.body?.reference === 'string' ? req.body.reference.trim() : '';
  if (!reference || !/^[a-zA-Z0-9_\-]{6,100}$/.test(reference)) {
    res.status(400).json({ error: 'Invalid payment reference.' });
    return;
  }
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    res.status(501).json({
      error: 'PAYSTACK_SECRET_KEY is not configured. Payment verification requires a verified Paystack secret key.',
      configured: false,
    });
    return;
  }
  try {
    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secret}` },
    });
    const payload = await response.json();
    if (!response.ok || !payload?.status) {
      res.status(502).json({ error: payload?.message || 'Payment verification failed.' });
      return;
    }
    res.json({
      verified: payload.data?.status === 'success',
      status: payload.data?.status,
      amountNaira: (payload.data?.amount || 0) / 100,
      reference: payload.data?.reference,
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Verification request failed.' });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
