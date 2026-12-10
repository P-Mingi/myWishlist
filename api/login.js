import { COOKIE_NAME, json, safeEqual, sessionValue } from './_lib.js';

const ONE_YEAR = 60 * 60 * 24 * 365;

// Limite d'essais (mémoire de l'instance) : le code ne fait que 6 chiffres.
// Complète la règle de pare-feu Vercel sur /api/login.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_IP = 5;
const MAX_GLOBAL = 20;
const failsByIp = new Map();
let globalFails = [];

function clientIp(request) {
  const h = request.headers;
  return (h.get('x-real-ip') || h.get('x-forwarded-for') || 'inconnu').split(',')[0].trim();
}

function recentFails(ip, now) {
  const list = (failsByIp.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  failsByIp.set(ip, list);
  globalFails = globalFails.filter((t) => now - t < WINDOW_MS);
  return list;
}

export async function POST(request) {
  const code = process.env.WISHLIST_CODE;
  if (!code) return json({ error: 'not_configured' }, 500);

  const ip = clientIp(request);
  const now = Date.now();
  const fails = recentFails(ip, now);
  if (fails.length >= MAX_PER_IP || globalFails.length >= MAX_GLOBAL) {
    return json({ error: 'too_many_attempts' }, 429, { 'retry-after': String(WINDOW_MS / 1000) });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad_request' }, 400);
  }
  const given = typeof body?.code === 'string' ? body.code.trim() : '';

  if (!safeEqual(given, code)) {
    fails.push(now);
    globalFails.push(now);
    if (failsByIp.size > 5000) failsByIp.clear();
    // Délai pour ralentir les essais à la chaîne.
    await new Promise((r) => setTimeout(r, 1000));
    return json({ error: 'invalid_code' }, 401);
  }

  failsByIp.delete(ip);
  const cookie =
    `${COOKIE_NAME}=${sessionValue()}; Path=/; Max-Age=${ONE_YEAR}; HttpOnly; Secure; SameSite=Strict`;
  return json({ ok: true }, 200, { 'set-cookie': cookie });
}
