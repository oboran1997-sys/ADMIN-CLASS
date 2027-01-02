// បង្កើត ប្ដូរពាក្យសម្ងាត់ និងលុបគណនី។ Secret key ស្ថិតតែក្នុង Supabase មិនចេញទៅគេហទំព័រទេ។
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const DOMAIN = 'class.invalid'; // ឈ្មោះគណនីគ្មានអ៊ីមែលពិត
const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' };
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: H });

function password() { // ១០ តួ គ្មានអក្សរងាយច្រឡំ (0 O 1 l I)
  const A = 'abcdefghjkmnpqrstuvwxyz', N = '23456789', r = (s: string) => { let n; do n = crypto.getRandomValues(new Uint8Array(1))[0]; while (n >= 256 - 256 % s.length); return s[n % s.length]; };
  return r(A).toUpperCase() + Array.from({ length: 5 }, () => r(A)).join('') + Array.from({ length: 4 }, () => r(N)).join('');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: H });
  if (req.method !== 'POST') return out(405, { error: 'method' });
  const db = createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  const { data: who } = token ? await db.auth.getUser(token) : { data: { user: null } };
  if (!who?.user) return out(401, { error: 'login' });
  const { data: me } = await db.from('members').select('user_id,role,active').eq('user_id', who.user.id).maybeSingle();
  if (!me?.active || me.role === 'student') return out(403, { error: 'denied' });
  const admin = me.role === 'admin';

  let b: any; try { b = await req.json(); } catch { return out(400, { error: 'json' }); }
  const home = new Set<string>();
  if (!admin) { const { data } = await db.from('class_staff').select('class_id').eq('user_id', me.user_id).eq('subject', ''); for (const r of data || []) home.add(r.class_id); if (!home.size) return out(403, { error: 'denied' }); }
  // គ្រូបន្ទុកថ្នាក់ គ្រប់គ្រងបានតែគណនីសិស្សក្នុងថ្នាក់ខ្លួន
  const student = async (id: string) => { const { data } = await db.from('students').select('id,name,class_id').eq('id', id).maybeSingle(); return data && (admin || home.has(data.class_id)) ? data : null; };

  if (b.action === 'create') {
    const L = Array.isArray(b.accounts) ? b.accounts.slice(0, 20) : []; const done = [];
    for (const a of L) {
      const role = String(a.role), base = String(a.login || '').trim().toLowerCase();
      const fail = (error: string) => done.push({ key: a.key, error });
      if (!['admin', 'teacher', 'student'].includes(role) || (role !== 'student' && !admin)) { fail('denied'); continue; }
      let name = String(a.name || '').trim().slice(0, 120), sid: string | null = null;
      if (role === 'student') { const s = await student(String(a.student_id || '')); if (!s) { fail('denied'); continue; } sid = s.id; name = s.name; }
      if (!name) { fail('name'); continue; }
      if (role === 'student' ? !/^[a-z0-9][a-z0-9._-]{1,40}$/.test(base) : !/^([a-z0-9][a-z0-9._-]{2,40}|[^\s@]+@[^\s@]+\.[^\s@]+)$/.test(base)) { fail('login'); continue; }
      const pw = password(); let login = base, user: any = null, err: any = null;
      for (let i = 0; i < (role === 'student' ? 6 : 1) && !user; i++) {
        if (i) login = base + '-' + (100 + crypto.getRandomValues(new Uint16Array(1))[0] % 900);
        const r = await db.auth.admin.createUser({ email: login.includes('@') ? login : login + '@' + DOMAIN, password: pw, email_confirm: true });
        user = r.data?.user; err = r.error; if (err && !/exist|registered/i.test(err.code + err.message)) break;
      }
      if (!user) { fail(/exist|registered/i.test((err?.code || '') + (err?.message || '')) ? 'taken' : 'server'); continue; }
      const { error } = await db.from('members').insert({ user_id: user.id, role, name, login, student_id: sid, must_change: true });
      if (error) { await db.auth.admin.deleteUser(user.id); fail(error.code === '23505' ? 'has' : 'server'); continue; }
      done.push({ key: a.key, user_id: user.id, name, login, password: pw });
    }
    return out(200, { accounts: done });
  }

  if (b.action === 'reset' || b.action === 'delete') {
    const { data: t } = await db.from('members').select('user_id,role,name,login,student_id').eq('user_id', String(b.user_id || '')).maybeSingle();
    if (!t) return out(404, { error: 'missing' });
    if (t.user_id === me.user_id) return out(400, { error: 'self' });
    if (!admin && (t.role !== 'student' || !t.student_id || !await student(t.student_id))) return out(403, { error: 'denied' });
    if (b.action === 'delete') { const { error } = await db.auth.admin.deleteUser(t.user_id); return error ? out(500, { error: 'server' }) : out(200, { ok: true }); }
    const pw = password();
    const { error } = await db.auth.admin.updateUserById(t.user_id, { password: pw });
    if (error) return out(500, { error: 'server' });
    await db.from('members').update({ must_change: true }).eq('user_id', t.user_id);
    return out(200, { accounts: [{ user_id: t.user_id, name: t.name, login: t.login, password: pw }] });
  }
  return out(400, { error: 'action' });
});
