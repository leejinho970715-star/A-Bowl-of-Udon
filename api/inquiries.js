import { neon } from '@neondatabase/serverless';

const siteOrigin = 'https://a-bowl-of-udon.vercel.app';
const requestLimit = 16384;
const inquiryId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function notifyByEmail({ name, contact, message }) {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    const to = process.env.NOTIFY_EMAIL;
    if (!apiKey || !to) return;
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: '우동한사발 <onboarding@resend.dev>',
        to: [to],
        subject: '[우동한사발] 새 문의',
        text: '이름: ' + name + '\n연락처: ' + contact + '\n메시지: ' + message,
      }),
    });
  } catch (error) {
    console.error('Failed to send notification email', error);
  }
}

async function saveInquiry(sql, { id, name, contact, message }) {
  const insert = () => sql`
    insert into public.inquiries (id, name, contact, message)
    values (${id}, ${name}, ${contact}, ${message})
    on conflict (id) do nothing
  `;

  try {
    await insert();
  } catch (error) {
    if (error.code !== '42P01') throw error;
    // First write on a new, dedicated database initializes the table once.
    await sql.transaction([
      sql`select pg_advisory_xact_lock(499381705)`,
      sql`create table if not exists public.inquiries (
        id uuid primary key,
        submitted_at timestamptz not null default now(),
        name text not null check (char_length(btrim(name)) between 1 and 80),
        contact text not null check (char_length(btrim(contact)) between 1 and 160),
        message text not null check (char_length(btrim(message)) between 1 and 2000)
      )`,
      sql`revoke all on table public.inquiries from public`
    ]);
    await insert();
  }
}

export async function POST(request) {
  const headers = { 'Cache-Control': 'no-store' };
  const reject = (status) => Response.json({ ok: false }, { status, headers });
  const origin = request.headers.get('Origin');
  if (origin && origin !== siteOrigin && origin !== new URL(request.url).origin) return reject(403);
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return reject(415);
  if (Number(request.headers.get('Content-Length')) > requestLimit) return reject(413);

  let fields;
  try {
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength > requestLimit) return reject(413);
    fields = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return reject(400);
  }
  if (!fields || ['id', 'name', 'contact', 'message', 'website'].some((field) => typeof fields[field] !== 'string')) return reject(400);

  const { id, website } = fields;
  const name = fields.name.trim();
  const contact = fields.contact.trim();
  const message = fields.message.trim();
  const digits = contact.replace(/\D/g, '');
  const validPhone = /^[+\d().\s-]+$/u.test(contact) && digits.length >= 7 && digits.length <= 15;
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(contact);
  if (website || !inquiryId.test(id) || !name || name.length > 80 || !message || message.length > 2000 || contact.length > 160 || !(validEmail || validPhone)) return reject(400);

  const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!dbUrl) return reject(503);
  try {
    await saveInquiry(neon(dbUrl), { id, name, contact, message });
    await notifyByEmail({ name, contact, message });
  } catch (error) {
    console.error('Could not save the udon inquiry.', error.code ?? 'database_unavailable');
    return reject(503);
  }
  return Response.json({ ok: true }, { status: 201, headers });
}
