// Outils partagés par les fonctions (les fichiers commençant par _ ne deviennent pas des routes).
import crypto from 'node:crypto';

export const COOKIE_NAME = 'wl_session';

// Valeur attendue du cookie : HMAC-SHA256(clé = WISHLIST_CODE, message = "wishlist-session").
export function sessionValue() {
  const code = process.env.WISHLIST_CODE;
  if (!code) return null;
  return crypto.createHmac('sha256', code).update('wishlist-session').digest('hex');
}

// Comparaison à temps constant, quelle que soit la longueur des deux chaînes.
export function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function readCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

export function isAuthed(request) {
  const expected = sessionValue();
  const got = readCookie(request, COOKIE_NAME);
  if (!expected || !got) return false;
  return safeEqual(got, expected);
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...headers,
    },
  });
}

export function unauthorized() {
  return json({ error: 'unauthorized' }, 401);
}

export function serverError(err) {
  console.error(err);
  return json({ error: 'server_error' }, 500);
}
