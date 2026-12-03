/**
 * Cloudflare Worker-прокси для чата сайта «Интерактивная VR-модель МТЗ 82.1».
 *
 * Клиент присылает только { messages }. Ключ OpenRouter и выбор модели живут
 * на сервере — в браузер они не попадают.
 *
 * Обязательные переменные (Settings → Variables):
 *   OPENROUTER_API_KEY  — ключ с openrouter.ai (лучше через Secrets).
 *   ALLOWED_ORIGIN      — адрес сайта, например https://matveidylko.github.io
 * Необязательные:
 *   OPENROUTER_MODEL    — модель (по умолчанию openrouter/free).
 *   RATE_LIMIT          — запросов в минуту с одного IP (по умолчанию 20).
 */

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };

function json(data, status, cors = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...cors } });
}

/* Простой rate limit в памяти изолята. Для одного посетителя этого
   достаточно; полный учёт не нужен — злоупотребление режется и лимитом
   OpenRouter. */
const hits = new Map();

function isRateLimited(ip, limit) {
  const now = Date.now();
  const bucket = hits.get(ip) || [];
  const fresh = bucket.filter((time) => now - time < 60000);
  if (fresh.length >= limit) {
    hits.set(ip, fresh);
    return true;
  }
  fresh.push(now);
  hits.set(ip, fresh);
  if (hits.size > 5000) hits.clear(); // защита от переполнения памяти
  return false;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowedOrigin = String(env.ALLOWED_ORIGIN || '').replace(/\/$/, '');
    const cors = {
      'Access-Control-Allow-Origin': allowedOrigin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin'
    };

    if (!allowedOrigin) return json({ error: 'Set ALLOWED_ORIGIN in Worker variables.' }, 500);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const limit = Number(env.RATE_LIMIT || 20);
    if (isRateLimited(ip, limit)) {
      return json({ error: `Rate limit exceeded (${limit} requests per minute).` }, 429, cors);
    }

    if (origin !== allowedOrigin) return json({ error: 'Origin is not allowed.' }, 403, cors);
    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405, cors);
    if (!env.OPENROUTER_API_KEY) {
      return json({ error: 'OpenRouter API key is not configured on the server.' }, 503, cors);
    }

    try {
      const rawBody = await request.text();
      if (new TextEncoder().encode(rawBody).length > 18000) {
        return json({ error: 'Request is too large.' }, 413, cors);
      }

      const input = JSON.parse(rawBody);
      if (!Array.isArray(input.messages) || input.messages.length < 1 || input.messages.length > 14) {
        return json({ error: 'Invalid chat messages.' }, 400, cors);
      }

      const messages = input.messages.map((message) => {
        const role = ['system', 'user', 'assistant'].includes(message?.role) ? message.role : null;
        const content = typeof message?.content === 'string' ? message.content.slice(0, 12000) : '';
        if (!role || !content) throw new Error('A message has an invalid role or content.');
        return { role, content };
      });

      // Потоковый режим: клиент получает SSE-чанки и печатает ответ по мере генерации.
      const wantStream = input.stream === true;

      // Модель задаётся на сервере, чтобы публичный клиент не мог выбрать платную модель.
      const upstream = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': allowedOrigin,
          'X-Title': 'Интерактивная VR-модель МТЗ 82.1',
          ...(wantStream ? { 'Accept': 'text/event-stream' } : {})
        },
        body: JSON.stringify({
          model: String(env.OPENROUTER_MODEL || 'openrouter/free'),
          messages,
          temperature: 0.35,
          max_tokens: 520,
          ...(wantStream ? { stream: true } : {})
        })
      });

      if (wantStream && upstream.ok && upstream.body) {
        return new Response(upstream.body, {
          status: 200,
          headers: {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-store',
            ...cors
          }
        });
      }

      const responseText = await upstream.text();
      return new Response(responseText, {
        status: upstream.status,
        headers: { ...JSON_HEADERS, ...cors }
      });
    } catch (error) {
      return json({ error: error?.message || 'Proxy request failed.' }, 400, cors);
    }
  }
};
