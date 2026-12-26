import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const VIDEO_UPLOAD_DIR = path.resolve(__dirname, 'uploads', 'videos');
fs.mkdirSync(VIDEO_UPLOAD_DIR, { recursive: true });

function loadFirebaseApiKey(): string {
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as { apiKey?: string };
    return typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '';
  } catch {
    return '';
  }
}

const FIREBASE_WEB_API_KEY = loadFirebaseApiKey();

async function verifyFirebaseIdToken(
  authHeader: string | undefined
): Promise<{ uid: string; emailVerified: boolean } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ') || !FIREBASE_WEB_API_KEY) {
    return null;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) return null;

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) return null;
    return {
      uid: user.localId,
      emailVerified: Boolean(user.emailVerified),
    };
  } catch {
    return null;
  }
}

const ALLOWED_VIDEO_MIME_TO_EXT: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'video/x-m4v': 'm4v',
  'video/ogg': 'ogg',
};

const EXT_TO_MIME: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  m4v: 'video/mp4',
  ogg: 'video/ogg',
};

function createAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Audio transcription requires v1beta (SDK 3.0+ defaults to v1).
function createAudioAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const audioAi = createAudioAiClient();

interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface ChatContextInfo {
  lang?: string;
  country?: string;
  region?: string;
  city?: string;
  neighborhood?: string;
  postalCode?: string;
}

interface ChatRequestBody {
  message?: string;
  history?: ChatHistoryTurn[];
  context?: ChatContextInfo;
}

function buildSystemInstruction(context?: ChatContextInfo): string {
  const lang = context?.lang === 'ar' ? 'Arabic' : context?.lang === 'en' ? 'English' : 'French';
  const locationParts = [
    context?.neighborhood,
    context?.postalCode,
    context?.city,
    context?.region,
    context?.country,
  ]
    .map((s) => (typeof s === 'string' ? s.trim() : ''))
    .filter((s) => Boolean(s) && !s.startsWith('__'));
  const locationStr = locationParts.length > 0 ? locationParts.join(', ') : 'General / Global';

  return [
    'You are the smart assistant integrated into 100s, a hyper-local neighborhood and city platform.',
    `Respond in ${lang} unless the user explicitly writes in another language.`,
    `The user currently has this exact city/location selected: ${locationStr}.`,
    'Answer user questions directly about this selected city: public administrations (CAF, City Hall/Mairie, Préfecture, taxes, France Travail, Ameli/CPAM, health, pharmacies, doctors, schools), local shops, artisans, transport, emergency numbers, and drafting local announcements.',
    'Keep answers clear, concise, structured, and factual. Use Google Search when current addresses, phone numbers, hours, official links, or public procedures for the selected city are needed.',
  ].join(' ');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Ensure any previously installed dev/PWA Service Worker unregisters itself and clears caches
  app.get(['/dev-sw.js', '/sw.js'], (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Service-Worker-Allowed', '/');
    res.send(`
self.addEventListener('install', function () {
  self.skipWaiting();
});
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (k) { return caches.delete(k); }));
      })
      .then(function () {
        return self.registration.unregister();
      })
      .then(function () {
        return self.clients.matchAll({ type: 'window' });
      })
      .then(function (clients) {
        clients.forEach(function (client) {
          client.navigate(client.url);
        });
      })
  );
});
`);
  });

  // Upload short local resident/merchant video (max 10 MB, verified account required)
  app.post(
    '/api/videos/upload',
    express.raw({
      type: ['video/*', 'application/octet-stream'],
      limit: '10mb',
    }),
    async (req: Request, res: Response) => {
      const authUser = await verifyFirebaseIdToken(req.headers.authorization);
      if (!authUser || !authUser.emailVerified) {
        res.status(401).json({ error: 'Verified sign-in required to upload a local video.' });
        return;
      }

      if (!Buffer.isBuffer(req.body) || req.body.length < 512) {
        res.status(400).json({ error: 'Empty or invalid video file.' });
        return;
      }

      if (req.body.length > 10 * 1024 * 1024) {
        res.status(413).json({ error: 'Video must be under 10 MB.' });
        return;
      }

      const rawContentType = String(req.headers['content-type'] ?? '')
        .split(';')[0]
        .trim()
        .toLowerCase();
      const requestedExt = String(req.headers['x-video-ext'] ?? '')
        .trim()
        .toLowerCase();
      const safeExt =
        ALLOWED_VIDEO_MIME_TO_EXT[rawContentType] ??
        (requestedExt in EXT_TO_MIME ? requestedExt : 'webm');

      const filename = `vid_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${safeExt}`;
      const filePath = path.join(VIDEO_UPLOAD_DIR, filename);

      try {
        await fs.promises.writeFile(filePath, req.body);
        res.json({
          url: `/api/media/${filename}`,
          sizeBytes: req.body.length,
        });
      } catch (err) {
        console.error('Failed to store uploaded video:', err);
        res.status(500).json({ error: 'Failed to store uploaded video.' });
      }
    }
  );

  // Stream uploaded local videos with HTTP Range support (fast playback & mobile seeking)
  app.get('/api/media/:filename', async (req: Request, res: Response) => {
    const filename = String(req.params.filename ?? '');
    if (!/^vid_[a-zA-Z0-9_-]+\.(mp4|webm|mov|m4v|ogg)$/.test(filename)) {
      res.status(400).json({ error: 'Invalid media filename.' });
      return;
    }

    const filePath = path.join(VIDEO_UPLOAD_DIR, filename);
    const ext = path.extname(filename).slice(1).toLowerCase();
    const contentType = EXT_TO_MIME[ext] || 'video/mp4';

    try {
      const stat = await fs.promises.stat(filePath);
      const fileSize = stat.size;
      const range = req.headers.range;

      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('Content-Type', contentType);

      if (range) {
        const parts = range.replace(/bytes=/, '').split('-');
        const start = Number.parseInt(parts[0] || '0', 10);
        const end = parts[1] ? Number.parseInt(parts[1], 10) : fileSize - 1;
        if (
          Number.isNaN(start) ||
          Number.isNaN(end) ||
          start < 0 ||
          end >= fileSize ||
          start > end
        ) {
          res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
          return;
        }
        const chunkSize = end - start + 1;
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
        res.setHeader('Content-Length', String(chunkSize));
        fs.createReadStream(filePath, { start, end }).pipe(res);
      } else {
        res.status(200);
        res.setHeader('Content-Length', String(fileSize));
        fs.createReadStream(filePath).pipe(res);
      }
    } catch {
      res.status(404).json({ error: 'Video not found.' });
    }
  });

  app.get('/api/security/network-info', (req: Request, res: Response) => {
    const forwarded = req.headers['x-forwarded-for'];
    const rawIp = typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : (req.socket.remoteAddress || '127.0.0.1');
    const ua = (req.headers['user-agent'] as string) || '';
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);

    // Compute a deterministic network fingerprint based on IP subnet
    const ipBase = rawIp.replace(/^::ffff:/, '');
    const subnet = ipBase.split('.').slice(0, 3).join('.') || ipBase;
    const hash = Buffer.from(`NET-LINE:${subnet}`).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase();
    const networkId = `NET-${hash || 'DSL8842'}`;

    res.json({
      clientIp: ipBase,
      networkId,
      isMobile,
      userAgent: ua.slice(0, 100),
      timestamp: Date.now(),
    });
  });

  app.post('/api/gemini/chat', async (req: Request, res: Response) => {
    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Set it in Settings > Secrets.',
      });
      return;
    }

    const body = (req.body ?? {}) as ChatRequestBody;
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message || message.length > 2500) {
      res.status(400).json({ error: 'Please enter a valid message (1 to 2500 characters).' });
      return;
    }

    const history = Array.isArray(body.history)
      ? body.history
          .filter(
            (turn): turn is ChatHistoryTurn =>
              Boolean(turn) &&
              (turn.role === 'user' || turn.role === 'assistant') &&
              typeof turn.text === 'string' &&
              turn.text.trim().length > 0
          )
          .slice(-10)
      : [];

    const inputSteps = [
      ...history.map((turn) => ({
        type: turn.role === 'user' ? ('user_input' as const) : ('model_output' as const),
        content: [{ type: 'text' as const, text: turn.text.trim() }],
      })),
      {
        type: 'user_input' as const,
        content: [{ type: 'text' as const, text: message }],
      },
    ];

    const runInteraction = async (useSearchTool: boolean) =>
      ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: inputSteps,
        system_instruction: buildSystemInstruction(body.context),
        ...(useSearchTool ? { tools: [{ type: 'google_search' as const }] } : {}),
        store: false,
      });

    try {
      let interaction;
      try {
        interaction = await runInteraction(true);
      } catch (toolErr) {
        const toolMsg = toolErr instanceof Error ? toolErr.message : '';
        if (/403|PERMISSION_DENIED|API_KEY_INVALID/i.test(toolMsg)) {
          throw toolErr;
        }
        interaction = await runInteraction(false);
      }

      const reply = interaction.output_text?.trim() || '';
      const sourcesMap = new Map<string, { url: string; title?: string }>();

      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url && !sourcesMap.has(ann.url)) {
                  sourcesMap.set(ann.url, { url: ann.url, title: ann.title });
                }
              }
            }
          }
        }
      }

      res.json({
        reply,
        sources: Array.from(sourcesMap.values()).slice(0, 6),
      });
    } catch (err) {
      const errMessage = err instanceof Error ? err.message : 'Failed to reach Gemini API.';
      if (/429|RESOURCE_EXHAUSTED|quota/i.test(errMessage)) {
        res.status(429).json({
          error:
            body.context?.lang === 'ar'
              ? 'تم تجاوز حصة استخدام Gemini API الحالية. يرجى التحقق من الفوترة أو اختيار مفتاح في Settings > Secrets.'
              : body.context?.lang === 'en'
                ? 'Gemini API quota exceeded. Please check billing or select an API key in Settings > Secrets.'
                : 'Quota Gemini API dépassé (429). Vérifiez votre forfait ou sélectionnez une clé API dans Settings > Secrets.',
        });
        return;
      }
      if (/403|PERMISSION_DENIED|API_KEY_INVALID/i.test(errMessage)) {
        res.status(403).json({
          error:
            body.context?.lang === 'ar'
              ? 'مفتاح Gemini API غير صالح أو مرفوض. يرجى التحقق منه في Settings > Secrets.'
              : body.context?.lang === 'en'
                ? 'Gemini API key invalid or denied. Please verify it in Settings > Secrets.'
                : 'Clé Gemini API invalide ou refusée. Vérifiez la clé dans Settings > Secrets.',
        });
        return;
      }
      res.status(502).json({ error: errMessage });
    }
  });

  app.post('/api/gemini/transcribe', async (req: Request, res: Response) => {
    const client = audioAi ?? createAudioAiClient();
    if (!client) {
      res.status(500).json({
        error: 'Gemini API key is not configured on the server (GEMINI_API_KEY).',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      audioBase64?: string;
      mimeType?: string;
      lang?: string;
    };

    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
    const mimeType =
      typeof body.mimeType === 'string' && body.mimeType.startsWith('audio/')
        ? body.mimeType.split(';')[0].trim()
        : 'audio/webm';
    const langHint =
      body.lang === 'ar' ? 'Arabic' : body.lang === 'en' ? 'English' : 'French';

    if (!audioBase64 || audioBase64.length > 6_000_000) {
      res.status(400).json({ error: 'Invalid or empty audio payload.' });
      return;
    }

    try {
      const interaction = await client.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: `Transcribe ONLY the spoken search words cleanly in ${langHint} (or the spoken language). Return only the exact words with no extra explanation or surrounding quotes.`,
          },
        ],
        store: false,
      });

      const text = (interaction.output_text ?? '').trim().replace(/^["«“]+|["»”]+$/g, '');
      res.json({ text });
    } catch (err) {
      const errMessage = err instanceof Error ? err.message : 'Failed to transcribe audio.';
      res.status(502).json({ error: errMessage });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
