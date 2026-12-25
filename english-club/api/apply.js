import { neon } from '@neondatabase/serverless';

const publicOrigins = new Set([
  'https://justtalk-club.vercel.app',
  'https://small-talk-club.vercel.app',
  'https://a-bowl-of-udon.vercel.app'
]);
const levels = new Set(['beginner', 'intermediate', 'advanced', 'unsure']);
const applicationId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const maxRequestBytes = 8192;

async function notifyByEmail({ name, contact, level, reason }) {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    const to = process.env.NOTIFY_EMAIL;
    if (!apiKey || !to) return;
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Just Talk <onboarding@resend.dev>',
        to: [to],
        subject: '[Just Talk] 새 신청',
        text: '이름: ' + name + '\n연락처: ' + contact + '\n레벨: ' + level + '\n신청 이유: ' + reason,
      }),
    });
  } catch (error) {
    console.error('Failed to send notification email', error);
  }
}

async function saveApplication(sql, { id, name, contact, level, reason }) {
  const insert = () => sql`
    insert into public.applications (id, name, contact, english_level, reason)
    values (${id}, ${name}, ${contact}, ${level}, ${reason})
    on conflict (id) do nothing
  `;

  try {
    await insert();
  } catch (error) {
    if (error.code !== '42P01') throw error;
    // The first submission provisions the table in this project's private database.
    await sql.transaction([
      sql`select pg_advisory_xact_lock(499381704)`,
      sql`create table if not exists public.applications (
        id uuid primary key,
        submitted_at timestamptz not null default now(),
        name text not null check (char_length(btrim(name)) between 1 and 80),
        contact text not null check (char_length(btrim(contact)) between 1 and 160),
        english_level text not null check (english_level in ('beginner', 'intermediate', 'advanced', 'unsure')),
        reason text not null check (char_length(btrim(reason)) between 1 and 1200)
      )`,
      sql`revoke all on table public.applications from public`
    ]);
    await insert();
  }
}

function requestHeaders(request) {
  const headers = new Headers({ 'Cache-Control': 'no-store', 'Vary': 'Origin' });
  const origin = request.headers.get('Origin');
  if (publicOrigins.has(origin) || origin === new URL(request.url).origin) {
    headers.set('Access-Control-Allow-Origin', origin);
  }
  return headers;
}

export function OPTIONS(request) {
  const headers = requestHeaders(request);
  if (!headers.has('Access-Control-Allow-Origin')) return new Response(null, { status: 403, headers });
  headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type');
  return new Response(null, { status: 204, headers });
}

export async function POST(request) {
  const headers = requestHeaders(request);
  const reject = (status) => Response.json({ ok: false }, { status, headers });
  if (request.headers.has('Origin') && !headers.has('Access-Control-Allow-Origin')) return reject(403);
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return reject(415);
  if (Number(request.headers.get('Content-Length')) > maxRequestBytes) return reject(413);

  let fields;
  try {
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength > maxRequestBytes) return reject(413);
    fields = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return reject(400);
  }
  if (!fields || ['id', 'name', 'contact', 'level', 'reason', 'website'].some((key) => typeof fields[key] !== 'string')) return reject(400);
  const { id, level, website } = fields;
  const name = fields.name.trim();
  const contact = fields.contact.trim();
  const reason = fields.reason.trim();
  const digits = contact.replace(/\D/g, '');
  const validPhone = /^[+\d().\s-]+$/u.test(contact) && digits.length >= 7 && digits.length <= 15;
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(contact);
  if (website) return reject(400);
  if (!applicationId.test(id) || !levels.has(level) || !name || name.length > 80 || !reason || reason.length > 1200 || contact.length > 160 || !(validEmail || validPhone)) return reject(400);

  const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!dbUrl) return reject(503);
  try {
    await saveApplication(neon(dbUrl), { id, name, contact, level, reason });
    await notifyByEmail({ name, contact, level, reason });
  } catch (error) {
    console.error('Could not save the club application.', error.code ?? 'database_unavailable');
    return reject(503);
  }
  return Response.json({ ok: true }, { status: 201, headers });
}
