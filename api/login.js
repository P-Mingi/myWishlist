import { COOKIE_NAME, json, safeEqual, sessionValue } from './_lib.js';

const ONE_YEAR = 60 * 60 * 24 * 365;

export async function POST(request) {
  const code = process.env.WISHLIST_CODE;
  if (!code) return json({ error: 'not_configured' }, 500);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad_request' }, 400);
  }
  const given = typeof body?.code === 'string' ? body.code : '';

  if (!safeEqual(given, code)) {
    // Petit délai pour ralentir les essais à la chaîne.
    await new Promise((r) => setTimeout(r, 500));
    return json({ error: 'invalid_code' }, 401);
  }

  const cookie =
    `${COOKIE_NAME}=${sessionValue()}; Path=/; Max-Age=${ONE_YEAR}; HttpOnly; Secure; SameSite=Strict`;
  return json({ ok: true }, 200, { 'set-cookie': cookie });
}
