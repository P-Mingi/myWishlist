import crypto from 'node:crypto';
import { del, get, put } from '@vercel/blob';
import { isAuthed, json, serverError, unauthorized } from './_lib.js';

const MAX_BYTES = 4 * 1024 * 1024;
const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const pathFor = (id) => `photos/${id}.jpg`;

function idFrom(request) {
  const id = new URL(request.url, 'http://localhost').searchParams.get('id') || '';
  return ID_RE.test(id) ? id : null;
}

export async function POST(request) {
  if (!isAuthed(request)) return unauthorized();
  try {
    const buf = Buffer.from(await request.arrayBuffer());
    if (!buf.length) return json({ error: 'empty' }, 400);
    if (buf.length > MAX_BYTES) return json({ error: 'too_large' }, 413);
    // Signature JPEG : FF D8 FF
    if (buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) return json({ error: 'not_jpeg' }, 415);

    const id = crypto.randomUUID();
    await put(pathFor(id), buf, {
      access: 'private',
      addRandomSuffix: false,
      contentType: 'image/jpeg',
    });
    return json({ id });
  } catch (err) {
    return serverError(err);
  }
}

export async function GET(request) {
  if (!isAuthed(request)) return unauthorized();
  const id = idFrom(request);
  if (!id) return json({ error: 'bad_id' }, 400);
  try {
    const res = await get(pathFor(id), { access: 'private' });
    if (!res || res.statusCode !== 200) return json({ error: 'not_found' }, 404);
    // Une photo ne change jamais (nouvel id à chaque envoi) : cache navigateur long.
    return new Response(res.stream, {
      headers: {
        'content-type': 'image/jpeg',
        'cache-control': 'private, max-age=31536000, immutable',
      },
    });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(request) {
  if (!isAuthed(request)) return unauthorized();
  const id = idFrom(request);
  if (!id) return json({ error: 'bad_id' }, 400);
  try {
    await del(pathFor(id));
    return json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
