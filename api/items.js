import { get, put } from '@vercel/blob';
import { isAuthed, json, serverError, unauthorized } from './_lib.js';

const PATH = 'items.json';
const MAX_BYTES = 2 * 1024 * 1024;

export async function GET(request) {
  if (!isAuthed(request)) return unauthorized();
  try {
    // useCache: false, sinon la lecture peut rester périmée jusqu'à 60 s.
    const res = await get(PATH, { access: 'private', useCache: false });
    if (!res || res.statusCode !== 200) return json([]);
    const text = await new Response(res.stream).text();
    return new Response(text || '[]', {
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
      },
    });
  } catch (err) {
    return serverError(err);
  }
}

export async function PUT(request) {
  if (!isAuthed(request)) return unauthorized();
  try {
    const text = await request.text();
    if (text.length > MAX_BYTES) return json({ error: 'too_large' }, 413);

    let items;
    try {
      items = JSON.parse(text);
    } catch {
      return json({ error: 'bad_json' }, 400);
    }
    if (!Array.isArray(items) || items.some((it) => !it || typeof it !== 'object' || typeof it.id !== 'string')) {
      return json({ error: 'bad_items' }, 400);
    }

    // Une seule opération (put) par sauvegarde, jamais de list().
    await put(PATH, JSON.stringify(items), {
      access: 'private',
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: 'application/json',
    });
    return json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
