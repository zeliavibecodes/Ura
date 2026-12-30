// The small server that asks ChatGPT for Ura. It runs on Vercel, so the OpenAI key never reaches the phone or this repository.
// POST { word, prompt } → { text }      POST { word, check: true } → { ok: true }
// Set in Vercel: OPENAI_API_KEY and URA_WORD (a secret word of your own). Optional: OPENAI_MODEL.
import { createHash, timingSafeEqual } from 'node:crypto';

const ORIGINS = [/^https:\/\/zeliavibecodes\.github\.io$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const MODEL = process.env.OPENAI_MODEL || 'gpt-6.1-terra';
const LONGEST = 14000; // characters in a prompt; Ura's longest is well under this

const corsFor = (request) => {
  const origin = request.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.some((r) => r.test(origin)) ? origin : 'https://zeliavibecodes.github.io',
    Vary: 'Origin',
  };
};
const json = (data, status, cors) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
const digest = (s) => createHash('sha256').update(String(s)).digest();

export function OPTIONS(request) {
  return new Response(null, {
    status: 204,
    headers: {
      ...corsFor(request),
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    },
  });
}

export async function POST(request) {
  const cors = corsFor(request);
  if (!process.env.OPENAI_API_KEY || !process.env.URA_WORD) return json({ code: 'setup' }, 503, cors);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ code: 'bad' }, 400, cors);
  }
  if (!timingSafeEqual(digest(body?.word ?? ''), digest(process.env.URA_WORD)))
    return json({ code: 'word' }, 403, cors);
  if (body.check) return json({ ok: true }, 200, cors);
  if (typeof body.prompt !== 'string' || !body.prompt.trim() || body.prompt.length > LONGEST)
    return json({ code: 'bad' }, 400, cors);

  let res;
  try {
    res = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      signal: AbortSignal.timeout(50000),
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model: MODEL,
        input: body.prompt,
        reasoning: { effort: 'low' },
        max_output_tokens: 4000,
        store: false,
      }),
    });
  } catch {
    return json({ code: 'busy' }, 504, cors);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('OpenAI', res.status, data?.error?.code, data?.error?.message); // the reason, never the question
    const code =
      res.status === 401
        ? 'key'
        : data?.error?.code === 'insufficient_quota'
          ? 'credit'
          : res.status === 429 || res.status >= 500
            ? 'busy'
            : 'openai';
    return json({ code }, 502, cors);
  }
  const text = (data.output || [])
    .flatMap((o) => (o.type === 'message' ? o.content : []))
    .filter((c) => c.type === 'output_text')
    .map((c) => c.text)
    .join('')
    .trim();
  return text ? json({ text }, 200, cors) : json({ code: 'empty' }, 502, cors);
}
