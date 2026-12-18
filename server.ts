import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/chapters/poetic-line', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini poetic reflection is unavailable because GEMINI_API_KEY is not configured in environment secrets.',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      chapterNumber?: unknown;
      title?: unknown;
      titleNe?: unknown;
      era?: unknown;
      nepaliExpression?: unknown;
      language?: unknown;
      mode?: unknown;
    };

    const chapterNumber =
      typeof body.chapterNumber === 'number' ? body.chapterNumber : 1;
    const title = typeof body.title === 'string' ? body.title.slice(0, 180) : '';
    const titleNe =
      typeof body.titleNe === 'string' ? body.titleNe.slice(0, 220) : '';
    const era = typeof body.era === 'string' ? body.era.slice(0, 100) : '';
    const nepaliExpression =
      typeof body.nepaliExpression === 'string'
        ? body.nepaliExpression.slice(0, 320)
        : '';
    const language = body.language === 'ne' ? 'ne' : 'en';
    const mode = body.mode === 'remix' ? 'remix' : 'poetic';

    if (!title && !titleNe) {
      res.status(400).json({ error: 'Chapter title is required.' });
      return;
    }

    const systemInstruction =
      language === 'ne'
        ? 'तपाईं सुशील र सञ्जुको डिजिटल कथाको लागि संवेदनशील र सौम्य नेपाली साहित्यिक सम्पादक हुनुहुन्छ। अध्यायको शीर्षक, भावना र दिइएको नेपाली उक्तिमा आधारित भएर केवल १ देखि २ वाक्यको कोमल, काव्यात्मक र यथार्थपरक चिन्तन वा क्याप्सन नेपाली भाषामा लेख्नुहोस्। कुनै पनि नयाँ मिति, स्थान, घटना वा काल्पनिक सम्झना नबनाउनुहोस्।'
        : 'You are a gentle, restrained literary editor for Sushil & Sanju’s relationship chronicle. Write exactly 1 to 2 poetic, warm, emotionally honest sentences in English inspired strictly by the chapter title, era mood, and provided quote. NEVER invent new calendar dates, places, events, or fabricated memories.';

    const promptText =
      mode === 'remix'
        ? `Remix a fresh reflective keepsake note (${
            language === 'ne' ? 'in Nepali Devanagari' : 'in English'
          }) for Chapter ${chapterNumber}: "${title}" (${titleNe}). Era mood: "${era}". Existing quote: "${nepaliExpression}". Keep it concise, lyrical, and strictly grounded in emotion without adding any factual claims.`
        : `Compose a brief romantic & reflective poetic line (${
            language === 'ne' ? 'in Nepali Devanagari' : 'in English'
          }) for Chapter ${chapterNumber}: "${title}" (${titleNe}). Era mood: "${era}". Existing quote: "${nepaliExpression}". Keep it under 38 words and never invent dates, places, or events.`;

    try {
      const interaction = await ai.interactions.create(
        {
          model: 'gemini-4-hydrogen',
          input: promptText,
          system_instruction: systemInstruction,
          generation_config: {
            thinking_level: 'low',
          },
          store: false,
        },
        { maxRetries: 0, timeout: 12000 }
      );

      const line = interaction.output_text?.trim();
      if (!line) {
        res.status(502).json({
          error: 'No poetic reflection returned. Please try again.',
        });
        return;
      }

      res.json({ line, mode, language });
    } catch (err) {
      console.error('Poetic line generation failed:', err);
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 502;
      const safeStatus = status >= 400 && status < 600 ? status : 502;
      const message =
        err instanceof Error ? err.message : 'Unable to generate poetic line.';
      res.status(safeStatus).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
