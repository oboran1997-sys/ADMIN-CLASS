/* ភ្ជាប់បញ្ជីពិន្ទុទៅ Supabase។ ដំណើរការតែពេល config.js មានតម្លៃ។ */
(() => {
const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';
const SRI = 'sha384-52qrr4g2otI6DO3GY9aVkrMvpcIQmZsUFXzMF3SqV/x7cWDxfdXmNBaNj1lio1MV';
const cfg = window.GRADEBOOK_CONFIG || {}, url = String(cfg.url || '').trim(), key = String(cfg.key || '').trim();
if (!url && !key) return;
const PRE = 'gradebook:', DONE = 'gradebook-moved';
let sb, me, gen = 0, flying = 0;

/* ---------- ផ្ទាំងចូលគណនី ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
#gate{position:fixed;inset:0;z-index:20;overflow-y:auto;background:var(--side);color:#fff;display:flex;flex-direction:column}
#gate .box{width:min(420px,calc(100vw - 32px));margin:auto;padding:20px 0}
#gate .brand{padding-top:0}#gate h1{font-size:22px}
#gate form,#gate .card{background:var(--panel);color:var(--ink);border:2px solid var(--gold);border-radius:6px 26px 6px 26px;padding:22px;margin-top:14px}
#gate label{margin-bottom:12px}#gate button{width:100%;margin-top:6px}#gate p{margin:0 0 10px}
#gate .angkor{width:min(420px,100vw);margin:0 auto}
#me{padding:10px 12px 0;font-size:14px;color:#c9d2ff;overflow-wrap:anywhere}#me span{display:block;margin:0 8px 4px}
</style>`);
const gate = document.createElement('div'); gate.id = 'gate';
gate.innerHTML = '<div class="box"><div id="g-in"></div></div>';
gate.firstChild.prepend(document.querySelector('#side .brand').cloneNode(true));
gate.append(document.querySelector('#side .angkor').cloneNode(true));
document.body.append(gate);
const inn = gate.querySelector('#g-in');
const say = (t, retry) => { inn.innerHTML = '<div class="card"><p role="alert"></p></div>'; inn.querySelector('p').textContent = t;
  if (retry) { const b = document.createElement('button'); b.className = 'main'; b.textContent = 'ព្យាយាមម្ដងទៀត'; b.onclick = () => location.reload(); inn.firstChild.append(b); } };
say('កំពុងភ្ជាប់…');

function login() {
  return new Promise(done => {
    inn.innerHTML = `<form><label>អ៊ីមែល<input id="g-mail" type="email" autocomplete="username" required></label>
      <label>ពាក្យសម្ងាត់<input id="g-pass" type="password" autocomplete="current-password" required></label>
      <p class="err" role="alert"></p><button class="main">ចូលគណនី</button></form>`;
    const f = inn.firstChild, b = f.querySelector('button'), er = f.querySelector('.err');
    f.onsubmit = async v => {
      v.preventDefault(); b.disabled = true; er.textContent = '';
      const { data, error } = await sb.auth.signInWithPassword({ email: f.querySelector('#g-mail').value.trim(), password: f.querySelector('#g-pass').value });
      b.disabled = false;
      if (!error) return done(data.session);
      er.textContent = error.code === 'invalid_credentials' ? 'អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ។'
        : error.code === 'email_not_confirmed' ? 'អ៊ីមែលនេះមិនទាន់បានបញ្ជាក់ទេ។'
        : error.status === 429 ? 'ព្យាយាមច្រើនដងពេក។ សូមរង់ចាំបន្តិច។'
        : error.status === 401 ? 'Publishable key ក្នុង config.js មិនត្រឹមត្រូវ។'
        : 'ភ្ជាប់ទៅ Supabase មិនបាន។ សូមពិនិត្យអ៊ីនធឺណិត URL ក្នុង config.js និងថាតើ project ត្រូវបានផ្អាកឬទេ។';
    };
  });
}

/* ---------- ប្ដូររវាងឯកសារ និងជួរតារាង ---------- */
const classRow = (id, { name, subject, year, ...settings }) => ({ id, name, subject: subject || '', year: year || '', settings, updated_at: new Date().toISOString() });
const classDoc = r => ({ ...r.settings, name: r.name, subject: r.subject, year: r.year });
const studRow = (id, c, d) => ({ id, class_id: c, ord: d.no || 0, name: d.name, sex: d.sex || '', scores: d.scores || {}, updated_at: new Date().toISOString() });
const studDoc = r => ({ no: r.ord, name: r.name, sex: r.sex, scores: r.scores });
const fail = (er, status) => {
  console.error('Supabase', status, er);
  const denied = status === 401 || (status === 403 && er.code !== '23503') || er.code === '42501';
  return { code: denied ? 'invalid_argument' : 'unavailable', missing: /^(42P01|PGRST20[25])$/.test(er.code || '') };
};
const run = async q => { const { data, error, status } = await q; if (error) throw fail(error, status); return data; };
const making = new Map(); // សិស្សត្រូវរង់ចាំថ្នាក់បង្កើតរួចសិន
const write = async fn => { gen++; flying++; try { return await fn(); } finally { gen++; flying--; } };

function doc(path) {
  const [, c, , s] = path.split('/');
  if (!s) return {
    set: d => { const p = write(() => run(sb.from('classes').upsert(classRow(c, d)))); making.set(c, p); p.catch(() => {}).finally(() => making.get(c) === p && making.delete(c)); return p; },
    delete: () => write(() => run(sb.from('classes').delete().eq('id', c)))
  };
  return {
    set: d => write(async () => { await making.get(c)?.catch(() => {}); await run(sb.from('students').upsert(studRow(s, c, d))); }),
    update: d => write(async () => {
      const { scores, ...rest } = d; let ok = true;
      if (scores) ok = await run(sb.rpc('set_scores', { p_id: s, p_scores: scores }));
      if (ok && Object.keys(rest).length) ok = (await run(sb.from('students').update(rest).eq('id', s).select('id'))).length > 0;
      if (!ok) throw { code: 'invalid_argument' };
    }),
    delete: () => write(() => run(sb.from('students').delete().eq('id', s)))
  };
}
const fetchAll = async path => {
  const c = path.split('/')[1];
  const rows = c ? await run(sb.from('students').select('id,ord,name,sex,scores').eq('class_id', c).order('ord'))
                 : await run(sb.from('classes').select('id,name,subject,year,settings'));
  const docs = rows.map(r => { const d = c ? studDoc(r) : classDoc(r); return { id: r.id, exists: true, data: () => d }; });
  return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false } };
};
const subs = new Set();
async function load(s) {
  if (s.busy) return; s.busy = true;
  while (subs.has(s)) {
    const g = gen;
    try {
      const q = await fetchAll(s.path);
      if (g === gen && !flying) { if (subs.has(s)) s.next(q); break; }   // បើមានការសរសេរកំឡុងពេលអាន អានម្ដងទៀត
      await new Promise(r => setTimeout(r, 300));
    } catch (x) {
      if (x.missing || x.code === 'invalid_argument') { subs.delete(s); s.error?.(x); break; }
      await new Promise(r => setTimeout(r, 4000));
    }
  }
  s.busy = false;
}
const db = { doc, collection: path => ({
  get: () => fetchAll(path),
  onSnapshot: (next, error) => { const s = { path, next, error }; subs.add(s); load(s); return () => subs.delete(s); }
}) };
let last = Date.now(); // ត្រឡប់មកផ្ទាំងវិញ ទាញទិន្នន័យថ្មីពីឧបករណ៍ផ្សេង
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 5000) { last = Date.now(); subs.forEach(load); } });

/* ---------- ផ្ទេរពិន្ទុចាស់ពីកម្មវិធីរុករក ---------- */
function oldData() {
  const C = [], S = [];
  try {
    if (localStorage.getItem(DONE)) return null;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i); if (!k.startsWith(PRE + 'classes/')) continue;
      const [, c, , s] = k.slice(PRE.length).split('/'), d = JSON.parse(localStorage.getItem(k));
      s ? S.push(studRow(s, c, d)) : C.push(classRow(c, d));
    }
  } catch { return null; }
  return C.length ? { C, S: S.filter(s => C.some(c => c.id === s.class_id)) } : null;
}
const move = o => new Promise(done => {
  inn.innerHTML = `<div class="card"><p>កុំព្យូទ័រនេះមានពិន្ទុចាស់៖ ${o.C.length} ថ្នាក់ សិស្ស ${o.S.length} នាក់។ ផ្ទេរទៅគណនីនេះឬទេ?</p><p class="err" role="alert"></p>
    <button class="main">ផ្ទេរពិន្ទុ</button><button>មិនផ្ទេរ</button></div>`;
  const [yes, no] = inn.querySelectorAll('button'), end = () => { try { localStorage.setItem(DONE, '1'); } catch {} done(); };
  no.onclick = end;
  yes.onclick = async () => {
    yes.disabled = no.disabled = true;
    try { await run(sb.from('classes').upsert(o.C)); if (o.S.length) await run(sb.from('students').upsert(o.S)); end(); }
    catch { inn.querySelector('.err').textContent = 'ផ្ទេរមិនបាន។ ពិន្ទុចាស់នៅដដែល។ សូមព្យាយាមម្ដងទៀត។'; yes.disabled = no.disabled = false; }
  };
});

/* ---------- ចាប់ផ្ដើម ---------- */
const never = new Promise(() => {});
async function start() {
  let origin; try { origin = new URL(url).origin; } catch {}
  if (!origin || !key) { say('config.js មិនទាន់ពេញលេញ។ ត្រូវមានទាំង url និង key។'); return never; }
  let role = ''; try { role = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role; } catch {}
  if (key.startsWith('sb_secret_') || role === 'service_role') { say('គ្រោះថ្នាក់៖ config.js មាន Secret key។ សូមលុប key នោះក្នុង Supabase ភ្លាម រួចប្រើ Publishable key ជំនួស។'); return never; }
  try {
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIB; s.integrity = SRI; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = no; document.head.append(s); });
  } catch { say('ទាញយកកម្មវិធី Supabase មិនបាន។ សូមពិនិត្យអ៊ីនធឺណិត។', true); return never; }
  sb = window.supabase.createClient(origin, key);
  const { data } = await sb.auth.getSession();
  me = (data.session || await login()).user;
  say('កំពុងបើកបញ្ជីពិន្ទុ…');
  try { await run(sb.from('classes').select('id').limit(1)); await run(sb.from('students').select('id').limit(1)); }
  catch (x) { say(x.missing ? 'Supabase មិនទាន់មានតារាង។ សូមរត់ schema.sql ក្នុង SQL Editor សិន។' : x.code === 'invalid_argument' ? 'Supabase មិនអនុញ្ញាតឲ្យបើកទិន្នន័យ។ សូមរត់ schema.sql ម្ដងទៀត ឬចូលគណនីឡើងវិញ។' : 'ភ្ជាប់ទៅ Supabase មិនបាន។ Project អាចត្រូវបានផ្អាក។', true);
    if (x.code === 'invalid_argument' && !x.missing) await sb.auth.signOut({ scope: 'local' });
    return never; }
  const o = oldData(); if (o) await move(o);
  const box = document.createElement('div'); box.id = 'me'; box.className = 'menu'; box.innerHTML = '<span></span><button>ចេញពីគណនី</button>';
  box.firstChild.textContent = me.email; document.querySelector('#side .angkor').before(box);
  box.lastChild.onclick = async v => {
    v.target.disabled = true; await new Promise(r => setTimeout(r, 700));
    for (let i = 0; flying && i < 40; i++) await new Promise(r => setTimeout(r, 200));
    if ((flying || document.getElementById('again')) && !confirm('មានពិន្ទុមិនទាន់រក្សាទុក។ ចេញពីគណនីមែនទេ?')) { v.target.disabled = false; return; }
    await sb.auth.signOut({ scope: 'local' }); location.reload();
  };
  gate.remove();
  sb.auth.onAuthStateChange(e => { if (e === 'SIGNED_OUT') location.reload(); });
  return db;
}
const downloads = { save: async ({ filename, data }) => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
} };
let started;
window.claude = { use: async n => n === 'db' ? started ||= start() : n === 'downloads' ? downloads : null };
})();
