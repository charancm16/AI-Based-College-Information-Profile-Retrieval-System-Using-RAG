import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildFullDatasetContext } from './serverAiKnowledge';

const MIME_TYPES: Record<string, string> = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

function createMediaMiddleware(assetsRoot: string) {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const rawUrl = (req.url || '').split('?')[0];
    const markerIndex = rawUrl.indexOf('/assets/');
    if (markerIndex === -1) {
      next();
      return;
    }

    const relPath = decodeURIComponent(rawUrl.slice(markerIndex + '/assets/'.length));
    const resolved = path.resolve(assetsRoot, relPath);
    if (!resolved.startsWith(assetsRoot) || !fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
      next();
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const stat = fs.statSync(resolved);
    const total = stat.size;
    const rangeHeader = req.headers.range;

    // Support HTTP 206 byte ranges so HTML5 <video> scrubbing and looping behave identically to static CDNs.
    if (rangeHeader) {
      const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
      if (match) {
        const start = parseInt(match[1], 10);
        const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
        if (start >= total || end < start) {
          res.writeHead(416, { 'Content-Range': `bytes */${total}` });
          res.end();
          return;
        }
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Content-Type': contentType,
        });
        fs.createReadStream(resolved, { start, end }).pipe(res);
        return;
      }
    }

    res.writeHead(200, {
      'Content-Length': total,
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=3600',
    });
    fs.createReadStream(resolved).pipe(res);
  };
}

function serveAndCopyCampusAssets(): Plugin {
  const assetsRoot = path.resolve(__dirname, 'assets');
  const distAssetsRoot = path.resolve(__dirname, 'dist', 'assets');

  return {
    name: 'htet-campus-assets',
    configureServer(server) {
      server.middlewares.use(createMediaMiddleware(assetsRoot));
    },
    configurePreviewServer(server) {
      server.middlewares.use(createMediaMiddleware(assetsRoot));
    },
    closeBundle() {
      if (fs.existsSync(assetsRoot)) {
        fs.cpSync(assetsRoot, distAssetsRoot, { recursive: true });
      }
    },
  };
}

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function createFacultyAiMiddleware(env: Record<string, string>) {
  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const rawUrl = (req.url || '').split('?')[0];
    if (rawUrl !== '/api/faculty-ai' || req.method !== 'POST') {
      next();
      return;
    }

    const apiKey = env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'GEMINI_API_KEY is not configured in .env' }));
      return;
    }

    try {
      const body = await readJsonBody(req);
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      const facultyId = typeof body.facultyId === 'string' ? body.facultyId : undefined;
      const facultyContext =
        typeof body.facultyContext === 'string' ? body.facultyContext : '';
      const history = Array.isArray(body.history) ? body.history : [];

      if (!prompt) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Prompt is required' }));
        return;
      }

      const fullContext = buildFullDatasetContext(__dirname, prompt, facultyId, facultyContext);

      const configuredModel = env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
      const candidateModels = Array.from(
        new Set([configuredModel, 'gemini-2.5-flash', 'gemini-2.0-flash'])
      );

      const systemInstruction =
        'You are HTET Faculty AI for High Tech Engineering & Technology (HTET). ' +
        'You have full access to ALL 85 students (CSE & ECE), ALL 22 faculty members, subjects, marks, timetables, and all 25 official HTET college policy documents below. ' +
        'Use ONLY the provided records—never invent student IDs, marks, subject codes, or rules. ' +
        'Return a JSON object with keys: ' +
        '"thoughts" (array of 3-4 objects with "label" and "detail"), ' +
        '"answer" (concise, well-formatted plain text answer with bullet points using "• "), and ' +
        '"chartKind" (one of "semester-load", "student-audit", "category-mix", or null).\n\n' +
        fullContext;

      const contents = [
        ...history
          .slice(-6)
          .map((item: unknown) => {
            const msg = item as { role?: string; content?: string };
            return {
              role: msg.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: String(msg.content ?? '') }],
            };
          }),
        { role: 'user', parts: [{ text: prompt }] },
      ];

      let lastStatus = 500;
      let lastErrorText = 'Gemini request failed';

      for (const model of candidateModels) {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`;

        let apiRes: Response | null = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          apiRes = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              system_instruction: { parts: [{ text: systemInstruction }] },
              contents,
              generationConfig: {
                temperature: 0.35,
                maxOutputTokens: 2048,
                responseMimeType: 'application/json',
                responseSchema: {
                  type: 'OBJECT',
                  properties: {
                    thoughts: {
                      type: 'ARRAY',
                      items: {
                        type: 'OBJECT',
                        properties: {
                          label: { type: 'STRING' },
                          detail: { type: 'STRING' },
                        },
                        required: ['label', 'detail'],
                      },
                    },
                    answer: { type: 'STRING' },
                    chartKind: { type: 'STRING', nullable: true },
                  },
                  required: ['thoughts', 'answer'],
                },
              },
            }),
          });
          if (apiRes.ok || (apiRes.status !== 503 && apiRes.status !== 429)) {
            break;
          }
          await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
        }

        if (!apiRes || !apiRes.ok) {
          lastStatus = apiRes?.status ?? 500;
          lastErrorText = apiRes ? await apiRes.text() : 'Gemini request failed';
          if (lastStatus === 404 || lastStatus === 400 || lastStatus === 503 || lastStatus === 429) {
            continue;
          }
          break;
        }

        const data = (await apiRes.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
        const cleanedText = rawText
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '');
        let thoughts: Array<{ label: string; detail: string }> = [];
        let answer = '';
        let chartKind: string | null = null;

        try {
          const parsedUnknown = JSON.parse(cleanedText) as unknown;
          if (Array.isArray(parsedUnknown)) {
            const items = parsedUnknown
              .filter((x): x is { label?: string; detail?: string } => Boolean(x && typeof x === 'object'))
              .map((x) => ({
                label: String(x.label ?? 'Policy Point'),
                detail: String(x.detail ?? ''),
              }))
              .filter((x) => x.detail);
            thoughts = items.slice(0, 3);
            answer = items.map((x) => `• ${x.label}: ${x.detail}`).join('\n');
          } else if (parsedUnknown && typeof parsedUnknown === 'object') {
            const obj = parsedUnknown as {
              thoughts?: Array<{ label?: string; detail?: string }>;
              answer?: unknown;
              chartKind?: string | null;
            };
            thoughts = Array.isArray(obj.thoughts)
              ? obj.thoughts.map((t) => ({
                  label: String(t?.label ?? 'Step'),
                  detail: String(t?.detail ?? ''),
                }))
              : [];
            chartKind = typeof obj.chartKind === 'string' ? obj.chartKind : null;
            if (typeof obj.answer === 'string') {
              const trimmedAns = obj.answer.trim();
              if (trimmedAns.startsWith('[') || trimmedAns.startsWith('{')) {
                try {
                  const nested = JSON.parse(trimmedAns) as unknown;
                  if (Array.isArray(nested)) {
                    answer = nested
                      .map((x) => {
                        const item = x as { label?: string; detail?: string };
                        return item?.detail ? `• ${item.label ?? 'Note'}: ${item.detail}` : String(x);
                      })
                      .join('\n');
                  } else {
                    answer = trimmedAns;
                  }
                } catch {
                  answer = trimmedAns;
                }
              } else {
                answer = trimmedAns;
              }
            } else if (thoughts.length > 0) {
              answer = thoughts.map((t) => `• ${t.label}: ${t.detail}`).join('\n');
            }
          }
        } catch {
          thoughts = [{ label: 'Model Output', detail: `Generated response using ${model}.` }];
          answer = cleanedText;
        }

        if (!answer) {
          answer = 'Unable to format response. Please click Regenerate.';
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            model,
            thoughts,
            answer,
            chartKind,
          })
        );
        return;
      }

      res.writeHead(lastStatus, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: lastErrorText }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: err instanceof Error ? err.message : 'Unexpected AI proxy error',
        })
      );
    }
  };
}

function facultyAiProxyPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'htet-faculty-ai-proxy',
    configureServer(server) {
      server.middlewares.use(createFacultyAiMiddleware(env));
    },
    configurePreviewServer(server) {
      server.middlewares.use(createFacultyAiMiddleware(env));
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), serveAndCopyCampusAssets(), facultyAiProxyPlugin(env)],
    // Relative base works both on Netlify root and GitHub Pages subpaths; override with VITE_BASE_PATH if needed.
    base: process.env.VITE_BASE_PATH || './',
    build: {
      outDir: 'dist',
      // Keep JS/CSS bundles in dist/static so dist/assets stays clean for /assets/images and /assets/video.
      assetsDir: 'static',
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-react': ['react', 'react-dom'],
            'vendor-gsap': ['gsap', 'lenis'],
            'vendor-motion': ['framer-motion'],
          },
        },
      },
    },
  };
});
