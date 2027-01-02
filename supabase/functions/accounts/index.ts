// បង្កើតគណនី តំណកំណត់ពាក្យសម្ងាត់ និងលុបគណនី។ Admin មិនដែលឃើញពាក្យសម្ងាត់ទេ។ Secret key ស្ថិតតែក្នុង Supabase មិនចេញទៅគេហទំព័រទេ។
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const DOMAIN = 'class.invalid'; // ឈ្មោះគណនីគ្មានអ៊ីមែលពិត
const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' };
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: H });

const b64 = (n: number) => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');
// តំណកំណត់ពាក្យសម្ងាត់៖ ប្រើបានម្ដង ក្នុង ៧ ថ្ងៃ។ រក្សាទុកតែ hash មិនមែនតំណពិតទេ។
async function invite(db: any, user_id: string) {
  const token = b64(32), expires_at = new Date(Date.now() + 7 * 864e5).toISOString();
  const { error } = await db.from('account_invites').upsert({ user_id, token_hash: await hash(token), expires_at });
  return error ? null : token;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: H });
  if (req.method !== 'POST') return out(405, { error: 'method' });
  const db = createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  let b: any; try { b = await req.json(); } catch { return out(400, { error: 'json' }); }

  // អ្នកប្រើបើកតំណ មិនទាន់ចូលគណនីទេ៖ តំណជាភស្តុតាង
  if (b?.action === 'peek' || b?.action === 'setup') {
    const { data: v } = await db.from('account_invites').select('user_id,token_hash,expires_at').eq('token_hash', await hash(String(b.token || ''))).maybeSingle();
    const { data: m } = v && new Date(v.expires_at) > new Date() ? await db.from('members').select('name,login,active').eq('user_id', v.user_id).maybeSingle() : { data: null };
    if (!v || !m?.active) return out(410, { error: 'expired' });
    if (b.action === 'peek') return out(200, { name: m.name, login: m.login });
    const pw = String(b.password || ''); if (pw.length < 8 || pw.length > 72) return out(400, { error: 'weak' });
    const { data: used } = await db.from('account_invites').delete().eq('user_id', v.user_id).eq('token_hash', v.token_hash).select('user_id');
    if (!used?.length) return out(410, { error: 'expired' });
    const { error } = await db.auth.admin.updateUserById(v.user_id, { password: pw });
    if (error) { await db.from('account_invites').insert(v); return out(400, { error: /weak/i.test(error.code || '') ? 'weak' : 'server' }); }
    await db.from('members').update({ must_change: false }).eq('user_id', v.user_id);
    return out(200, { login: m.login });
  }

  const token = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  const { data: who } = token ? await db.auth.getUser(token) : { data: { user: null } };
  if (!who?.user) return out(401, { error: 'login' });
  const { data: me } = await db.from('members').select('user_id,role,active').eq('user_id', who.user.id).maybeSingle();
  if (!me?.active || me.role === 'student') return out(403, { error: 'denied' });
  const admin = me.role === 'admin';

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
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(base) && !(role === 'student' && /^[a-z0-9][a-z0-9._-]{1,40}$/.test(base))) { fail('login'); continue; }
      let login = base, user: any = null, err: any = null;
      for (let i = 0; i < (base.includes('@') ? 1 : 6) && !user; i++) {
        if (i) login = base + '-' + (100 + crypto.getRandomValues(new Uint16Array(1))[0] % 900);
        const r = await db.auth.admin.createUser({ email: login.includes('@') ? login : login + '@' + DOMAIN, password: b64(32), email_confirm: true });
        user = r.data?.user; err = r.error; if (err && !/exist|registered/i.test(err.code + err.message)) break;
      }
      if (!user) { fail(/exist|registered/i.test((err?.code || '') + (err?.message || '')) ? 'taken' : 'server'); continue; }
      const { error } = await db.from('members').insert({ user_id: user.id, role, name, login, student_id: sid, must_change: true });
      if (error) { await db.auth.admin.deleteUser(user.id); fail(error.code === '23505' ? 'has' : 'server'); continue; }
      done.push({ key: a.key, user_id: user.id, name, login, token: await invite(db, user.id) });
    }
    return out(200, { accounts: done });
  }

  if (b.action === 'reset' || b.action === 'delete') {
    const { data: t } = await db.from('members').select('user_id,role,name,login,student_id').eq('user_id', String(b.user_id || '')).maybeSingle();
    if (!t) return out(404, { error: 'missing' });
    if (t.user_id === me.user_id) return out(400, { error: 'self' });
    if (!admin && (t.role !== 'student' || !t.student_id || !await student(t.student_id))) return out(403, { error: 'denied' });
    if (b.action === 'delete') { const { error } = await db.auth.admin.deleteUser(t.user_id); return error ? out(500, { error: 'server' }) : out(200, { ok: true }); }
    const { error } = await db.auth.admin.updateUserById(t.user_id, { password: b64(32) }); // ពាក្យសម្ងាត់ចាស់ប្រើលែងកើត
    if (error) return out(500, { error: 'server' });
    await db.from('members').update({ must_change: true }).eq('user_id', t.user_id);
    const token = await invite(db, t.user_id); if (!token) return out(500, { error: 'server' });
    return out(200, { accounts: [{ user_id: t.user_id, name: t.name, login: t.login, token }] });
  }
  return out(400, { error: 'action' });
});
