/* ភ្ជាប់បញ្ជីពិន្ទុទៅ Supabase។ ដំណើរការតែពេល config.js មានតម្លៃ។ */
(() => {
const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';
const SRI = 'sha384-52qrr4g2otI6DO3GY9aVkrMvpcIQmZsUFXzMF3SqV/x7cWDxfdXmNBaNj1lio1MV';
const cfg = window.GRADEBOOK_CONFIG || {}, url = String(cfg.url || '').trim(), key = String(cfg.key || '').trim();
if (!url && !key) return;
const PRE = 'gradebook:', DONE = 'gradebook-moved';
let sb, me, gen = 0, flying = 0;
const DOMAIN = '@class.invalid', mailOf = s => { s = s.trim().toLowerCase(); return s.includes('@') ? s : s + DOMAIN; }; // ឈ្មោះគណនីគ្មានអ៊ីមែលពិត
const known = new Set(); // ថ្នាក់ដែលមានក្នុង Supabase រួចហើយ

/* ---------- ផ្ទាំងចូលគណនី ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
/* ផ្ទាំងចូលគណនី៖ ផ្ទៃប៉ោងទន់ (neumorphism) */
#gate{--b:var(--nb);--dk:var(--nd);--lt:var(--nl);--tx:var(--nt);--mu:var(--nm);--ac:var(--na);position:fixed;inset:0;z-index:20;overflow:hidden auto;display:grid;place-items:center;padding:72px 16px 24px;background:var(--b);color:var(--tx)}
#gate .orb{position:absolute;border-radius:50%;background:var(--b);box-shadow:14px 14px 30px var(--dk),-14px -14px 30px var(--lt)}
#gate .orb:nth-of-type(1){width:230px;height:230px;left:max(-70px,calc(50% - 510px));top:8%}
#gate .orb:nth-of-type(2){width:72px;height:72px;left:min(calc(100% - 62px),calc(50% + 290px));top:20%}
#gate .orb:nth-of-type(3){width:160px;height:160px;left:min(calc(100% - 90px),calc(50% + 320px));bottom:7%}
#gate .box{position:relative;width:min(440px,100%);padding:42px clamp(20px,6vw,46px) 30px;border-radius:34px;background:var(--b);box-shadow:18px 18px 40px var(--dk),-18px -18px 40px var(--lt);text-align:center}
#gate .lock{width:104px;height:104px;margin:0 auto 18px;border-radius:50%;display:grid;place-items:center;box-shadow:9px 9px 20px var(--dk),-9px -9px 20px var(--lt)}
#gate .lock svg{width:44px;height:44px}
#gate h1{font-size:clamp(20px,5.6vw,25px);color:var(--tx);line-height:1.8}
#gate .sub{margin:2px 0 24px;color:var(--mu);font-size:15px}
#gate .fld{position:relative;display:block;margin:0 0 24px;text-align:start}
#gate .fld input{height:60px;padding:8px 18px;border:0;border-radius:16px;background:var(--b);color:var(--tx);font-size:16px;box-shadow:inset 6px 6px 12px var(--dk),inset -6px -6px 12px var(--lt)}
#gate .fld input:-webkit-autofill{-webkit-text-fill-color:var(--tx);box-shadow:inset 0 0 0 60px var(--b),inset 6px 6px 12px var(--dk)}
#gate #g-pass{padding-inline-end:58px}
#gate .fld span{position:absolute;left:18px;top:16px;color:var(--mu);font-size:16px;line-height:28px;pointer-events:none;transition:.15s}
#gate .fld input:focus~span,#gate .fld input:not(:placeholder-shown)~span,#gate .fld input:-webkit-autofill~span{top:-23px;left:8px;font-size:13px;line-height:20px;color:var(--ac)}
#gate .fld input:focus{outline:0}
#gate .fld::after{content:"";position:absolute;left:50%;bottom:-3px;width:0;height:3px;border-radius:3px;background:var(--ac);transition:.2s}
#gate .fld:focus-within::after{width:60%;left:20%}
#gate button{width:100%;min-height:58px;margin-top:8px;border:0;border-radius:16px;background:var(--b);color:var(--ac);font-weight:700;box-shadow:7px 7px 16px var(--dk),-7px -7px 16px var(--lt)}
#gate button:hover{box-shadow:4px 4px 10px var(--dk),-4px -4px 10px var(--lt)}
#gate button:active{box-shadow:inset 5px 5px 10px var(--dk),inset -5px -5px 10px var(--lt)}
#gate :focus-visible:not(.fld input){outline:3px solid var(--ac);outline-offset:3px}
#gate .fld button{position:absolute;right:8px;top:8px;width:44px;min-height:44px;height:44px;margin:0;padding:0;box-shadow:none;background:none;color:var(--mu)}
#gate .fld button svg{width:22px;height:22px;display:block;margin:auto;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
#gate .fld button[aria-pressed=true]{color:var(--ac)}
#gate .keep{display:flex;gap:10px;align-items:center;min-height:44px;margin:-8px 0 4px;font-size:15px;color:var(--mu);cursor:pointer}
#gate .keep input{width:20px;height:20px;min-height:0;flex:none;margin:0;accent-color:var(--ac)}
#gate .theme{position:absolute;top:16px;right:16px;z-index:1}#gate .theme button{width:auto;min-height:40px;margin:0;border-radius:20px;color:inherit}#gate .theme button[aria-pressed=false]{box-shadow:none;font-weight:500}#gate .theme button[aria-pressed=true]{color:var(--ac)}
#gate .err{color:light-dark(#b3142a,#ff9aa6);margin:4px 0 0;font-size:15px}#gate .err:empty{display:none}
#gate .no{display:flex;gap:14px;align-items:center;justify-content:center;margin-top:24px;font-size:15px;color:var(--mu)}
#gate .no button{width:52px;min-height:52px;height:52px;flex:none;margin:0;padding:0;border-radius:50%;font-size:28px;line-height:1;font-weight:400}
#gate .hint{margin:14px 0 0;font-size:15px;color:var(--tx)}
#gate .link{display:block;width:auto;min-height:44px;margin:0 0 4px auto;padding:4px 6px;box-shadow:none;background:none;font-weight:500;font-size:15px;text-decoration:underline;text-underline-offset:4px}
#gate .link:hover,#gate .link:active{box-shadow:none;color:var(--tx)}#gate .back{margin:14px auto 0}
#gate .say{margin:0 0 30px;font-size:15px}
#gate .card p{margin:0 0 12px}
@media(max-width:480px){#gate .box{padding-top:30px;box-shadow:10px 10px 24px var(--dk),-10px -10px 24px var(--lt)}#gate .orb:nth-of-type(1){width:150px;height:150px;top:-30px}}
#me{padding-top:6px;font-size:14px;color:var(--sm);overflow-wrap:anywhere}#me span{display:block;margin:0 8px 4px}
</style>`);
const gate = document.createElement('div'); gate.id = 'gate';
gate.innerHTML = `<div class="orb"></div><div class="orb"></div><div class="orb"></div><div class="box">
  <div class="lock"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 11V7.500a4.500 4.500 0 0 1 9 0V11" fill="none" stroke="var(--ac)" stroke-width="2.600"/><rect x="4.500" y="10" width="15" height="12" rx="2.400" fill="var(--ac)"/></svg></div>
  <h1>សូមគោរពស្វាគមន៍</h1><p class="sub">ចូលគណនីដើម្បីបើកប្រព័ន្ធគ្រប់គ្រងពិន្ទុ</p><div id="g-in"></div></div>`;
gate.append(document.querySelector('.head .theme').cloneNode(true));
document.body.append(gate);
const inn = gate.querySelector('#g-in');
const say = (t, retry) => { inn.innerHTML = '<div class="card"><p role="alert"></p></div>'; inn.querySelector('p').textContent = t;
  if (retry) { const b = document.createElement('button'); b.className = 'main'; b.textContent = 'ព្យាយាមម្ដងទៀត'; b.onclick = () => location.reload(); inn.firstChild.append(b); } };
say('កំពុងភ្ជាប់…');

/* «ចងចាំខ្ញុំ»៖ បើមិនធីក ការចូលគណនីផុតពេលបិទផ្ទាំង */
let keep = false;
const safe = fn => { try { return fn(); } catch { return null; } };
const session = {
  getItem: k => { const t = safe(() => sessionStorage.getItem(k)); if (t !== null) { keep = false; return t; } const l = safe(() => localStorage.getItem(k)); if (l !== null) keep = true; return l; },
  setItem: (k, v) => { safe(() => (keep ? localStorage : sessionStorage).setItem(k, v)); safe(() => (keep ? sessionStorage : localStorage).removeItem(k)); },
  removeItem: k => { safe(() => localStorage.removeItem(k)); safe(() => sessionStorage.removeItem(k)); }
};

function login(note, mail) {
  return new Promise(done => {
    inn.innerHTML = `<form><label class="fld"><input id="g-mail" type="text" autocapitalize="none" spellcheck="false" autocomplete="username" placeholder=" " required><span>អ៊ីមែល ឬឈ្មោះគណនី</span></label>
      <div class="fld"><input id="g-pass" type="password" autocomplete="current-password" placeholder=" " aria-label="ពាក្យសម្ងាត់" required><span aria-hidden="true">ពាក្យសម្ងាត់</span>
        <button type="button" id="g-eye" aria-label="បង្ហាញពាក្យសម្ងាត់" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button></div>
      <label class="keep"><input id="g-keep" type="checkbox">ចងចាំខ្ញុំលើឧបករណ៍នេះ</label>
      <p class="err" role="alert"></p><button type="button" class="link" id="g-forgot">ភ្លេចពាក្យសម្ងាត់?</button>
      <button class="main">ចូលគណនី</button>
      <div class="no">មិនទាន់មានគណនី?<button type="button" id="g-no" aria-label="របៀបទទួលបានគណនី" aria-expanded="false">+</button></div>
      <p class="hint" id="g-hint" hidden>សូមទាក់ទងអ្នកគ្រប់គ្រងប្រព័ន្ធ (Admin)។ សិស្សសូមសួរគ្រូបន្ទុកថ្នាក់។</p></form>`;
    if (note) inn.querySelector('.err').textContent = note;
    const f = inn.firstChild, b = f.querySelector('.main'), er = f.querySelector('.err'), pass = f.querySelector('#g-pass');
    if (mail) f.querySelector('#g-mail').value = mail;
    f.querySelector('#g-forgot').onclick = () => done(forgot(f.querySelector('#g-mail').value.trim()));
    f.querySelector('#g-eye').onclick = v => { const on = pass.type === 'password'; pass.type = on ? 'text' : 'password'; v.currentTarget.setAttribute('aria-pressed', on); };
    f.querySelector('#g-no').onclick = v => { const t = f.querySelector('#g-hint'); t.hidden = !t.hidden; v.currentTarget.setAttribute('aria-expanded', !t.hidden); };
    f.onsubmit = async v => {
      v.preventDefault(); b.disabled = true; er.textContent = ''; keep = f.querySelector('#g-keep').checked;
      const { data, error } = await sb.auth.signInWithPassword({ email: mailOf(f.querySelector('#g-mail').value), password: f.querySelector('#g-pass').value });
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

/* ភ្លេចពាក្យសម្ងាត់៖ ផ្ញើតំណទៅអ៊ីមែល រួចកំណត់ពាក្យសម្ងាត់ថ្មី */
function forgot(mail) {
  return new Promise(done => {
    inn.innerHTML = `<form><p class="say">បញ្ចូលអ៊ីមែលគណនី។ យើងនឹងផ្ញើតំណសម្រាប់កំណត់ពាក្យសម្ងាត់ថ្មី។ គណនីគ្មានអ៊ីមែល សូមទាក់ទងគ្រូបន្ទុកថ្នាក់ ឬ Admin។</p>
      <label class="fld"><input id="g-mail" type="email" autocomplete="username" placeholder=" " required><span>អ៊ីមែល</span></label>
      <p class="err" role="alert"></p><button class="main">ផ្ញើតំណ</button><button type="button" class="link back">ត្រឡប់ទៅចូលគណនី</button></form>`;
    const f = inn.firstChild, i = f.querySelector('input'), b = f.querySelector('.main'), er = f.querySelector('.err');
    i.value = mail.includes('@') ? mail : ''; i.focus();
    f.querySelector('.back').onclick = () => done(login('', i.value.trim()));
    f.onsubmit = async v => {
      v.preventDefault(); b.disabled = true; er.textContent = '';
      const { error } = await sb.auth.resetPasswordForEmail(i.value.trim(), { redirectTo: location.origin + location.pathname });
      b.disabled = false;
      if (error) { er.textContent = error.status === 429 ? 'បានផ្ញើច្រើនដងពេក។ សូមរង់ចាំប្រហែលមួយម៉ោង។' : error.code === 'email_address_not_authorized' ? 'Supabase មិនទាន់អាចផ្ញើទៅអ៊ីមែលនេះទេ។ សូមទាក់ទងអ្នកគ្រប់គ្រងប្រព័ន្ធ។' : 'ផ្ញើអ៊ីមែលមិនបាន។ សូមពិនិត្យអ៊ីនធឺណិត ឬទាក់ទងអ្នកគ្រប់គ្រងប្រព័ន្ធ។'; return; }
      f.querySelector('.say').textContent = `បើ ${i.value.trim()} មានគណនី អ៊ីមែលនឹងទៅដល់ក្នុងប៉ុន្មាននាទី។ សូមបើកតំណក្នុងអ៊ីមែល ហើយពិនិត្យប្រអប់ Spam ផង។`;
      f.querySelector('.fld').hidden = true; b.hidden = true;
    };
  });
}
function newPassword(user, first, save) { // save(pw) ត្រឡប់លេខកូដកំហុស ឬគ្មាន
  return new Promise(done => {
    inn.innerHTML = `<form><p class="say"></p><input id="g-who" type="text" autocomplete="username" hidden>
      <label class="fld"><input id="g-new" type="password" autocomplete="new-password" minlength="8" placeholder=" " required><span>ពាក្យសម្ងាត់ថ្មី</span></label>
      <label class="fld"><input id="g-new2" type="password" autocomplete="new-password" placeholder=" " required><span>វាយម្ដងទៀត</span></label>
      <p class="err" role="alert"></p><button class="main">រក្សាទុកពាក្យសម្ងាត់</button></form>`;
    const f = inn.firstChild, b = f.querySelector('.main'), er = f.querySelector('.err'), a = f.querySelector('#g-new'), c = f.querySelector('#g-new2');
    f.querySelector('.say').textContent = `${save ? 'សូមស្វាគមន៍ ' + user.name + '។ ' : first ? 'ចូលលើកដំបូង៖ ' : ''}កំណត់ពាក្យសម្ងាត់ថ្មីសម្រាប់ ${user.email.replace(DOMAIN, '')} (យ៉ាងតិច ៨ តួ)`; f.querySelector('#g-who').value = user.email;
    f.onsubmit = async v => {
      v.preventDefault(); er.textContent = '';
      if (a.value !== c.value) { er.textContent = 'ពាក្យសម្ងាត់ទាំងពីរមិនដូចគ្នា។'; return; }
      b.disabled = true; const code = save ? await save(a.value) : null, { error } = save ? { error: code && { code } } : await sb.auth.updateUser({ password: a.value }); b.disabled = false;
      if (!error) return done();
      er.textContent = error.code === 'same_password' ? 'សូមប្រើពាក្យសម្ងាត់ខុសពីមុន។' : error.code === 'weak_password' ? 'ពាក្យសម្ងាត់ងាយពេក។ សូមប្រើអក្សរ លេខ និងសញ្ញាលាយគ្នា។' : 'រក្សាទុកមិនបាន។ សូមស្នើតំណថ្មីម្ដងទៀត។';
    };
  });
}

/* តំណពី Admin ឬគ្រូ៖ ម្ចាស់គណនីកំណត់ពាក្យសម្ងាត់ដោយខ្លួនឯង */
async function setup(token) {
  const call = async body => { const { data, error } = await sb.functions.invoke('accounts', { body }); if (!error) return data; let t = ''; try { t = (await error.context.json()).error; } catch {} throw t || 'net'; };
  let u; try { u = await call({ action: 'peek', token }); } catch (x) { return login(x === 'expired' ? 'តំណនេះផុតកំណត់ ឬបានប្រើរួចហើយ។ សូមសុំតំណថ្មីពី Admin ឬគ្រូបន្ទុកថ្នាក់។' : 'ភ្ជាប់ទៅ Supabase មិនបាន។ សូមបើកតំណនេះម្ដងទៀត។'); }
  return new Promise(done => newPassword({ email: u.login, name: u.name }, false, async pw => {
    try { await call({ action: 'setup', token, password: pw }); } catch (x) { return x === 'weak' ? 'weak_password' : x; }
    const { data, error } = await sb.auth.signInWithPassword({ email: mailOf(u.login), password: pw });
    done(error ? login('បានកំណត់ពាក្យសម្ងាត់រួចហើយ។ សូមចូលគណនី។', u.login) : data.session);
  }));
}

/* ---------- ប្ដូររវាងឯកសារ និងជួរតារាង ---------- */
const classRow = (id, { name, subject, year, ...settings }) => ({ id, name, subject: subject || '', year: year || '', settings, updated_at: new Date().toISOString() });
const classDoc = r => ({ ...r.settings, name: r.name, subject: r.subject, year: r.year });
const studRow = (id, c, d) => ({ id, class_id: c, ord: d.no || 0, name: d.name, sex: d.sex || '', scores: d.scores || {}, profile: d.p || {}, updated_at: new Date().toISOString() });
const studDoc = r => ({ no: r.ord, name: r.name, sex: r.sex, scores: r.scores, p: r.profile || {} });
const fail = (er, status) => {
  console.error('Supabase', status, er);
  const denied = status === 401 || (status === 403 && er.code !== '23503') || er.code === '42501';
  return { code: denied ? 'invalid_argument' : 'unavailable', missing: /^(42P01|PGRST20[25])$/.test(er.code || '') };
};
const run = async q => { const { data, error, status } = await q; if (error) throw fail(error, status); return data; };
const making = new Map(); // សិស្សត្រូវរង់ចាំថ្នាក់បង្កើតរួចសិន
const write = async fn => { gen++; flying++; try { return await fn(); } finally { gen++; flying--; } };

/* អវត្តមាន៖ មួយខែក្នុងគេហទំព័រ = ច្រើនជួរក្នុងតារាង attendance (សិស្សម្នាក់ មួយថ្ងៃ មួយជួរ) */
const ST = { 'ច': 'ច្បាប់', 'អ': 'អត់ច្បាប់' }, TS = { 'ច្បាប់': 'ច', 'អត់ច្បាប់': 'អ' };
const attDoc = (c, month) => {
  const save = d => write(async () => {
    await making.get(c)?.catch(() => {});
    const up = [], del = new Map();
    for (const s in d) for (const n in d[s]) {
      const day = month + '-' + n.padStart(2, '0'), status = ST[d[s][n]];
      if (status) up.push({ student_id: s, day, status }); else del.set(day, [...del.get(day) || [], s]);
    }
    if (up.length) await run(sb.from('attendance').upsert(up, { onConflict: 'student_id,day' }));
    for (const [day, ids] of del) await run(sb.from('attendance').delete().eq('day', day).in('student_id', ids).in('status', Object.values(ST)));
  });
  return { set: save, update: save, delete: async () => {} }; // លុបសិស្ស ឬថ្នាក់ តារាងនេះលុបតាមដោយខ្លួនឯង
};
const attAll = async c => {
  const m = new Map(), N = 1000;
  for (let i = 0; ; i += N) {
    const rows = await run(sb.from('attendance').select('id,student_id,day,status,students!inner(class_id)').eq('students.class_id', c).in('status', Object.values(ST)).order('id').range(i, i + N - 1));
    for (const r of rows) { const k = r.day.slice(0, 7); if (!m.has(k)) m.set(k, {}); (m.get(k)[r.student_id] ??= {})[+r.day.slice(8)] = TS[r.status]; }
    if (rows.length < N) break;
  }
  const docs = [...m].map(([id, d]) => ({ id, exists: true, data: () => d }));
  return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false } };
};
function doc(path) {
  const [, c, kind, s] = path.split('/');
  if (kind === 'att') return attDoc(c, s);
  if (!s) return {
    set: d => { const p = write(async () => {
      // គ្រូបន្ទុកថ្នាក់មានសិទ្ធិកែថ្នាក់ តែគ្មានសិទ្ធិបង្កើតថ្នាក់ ដូច្នេះថ្នាក់ចាស់ប្រើ update
      if (known.has(c)) { const { id, ...r } = classRow(c, d); if (!(await run(sb.from('classes').update(r).eq('id', c).select('id'))).length) throw { code: 'invalid_argument' }; }
      else { await run(sb.from('classes').upsert(classRow(c, d))); known.add(c); } }); making.set(c, p); p.catch(() => {}).finally(() => making.get(c) === p && making.delete(c)); return p; },
    delete: () => write(async () => { await run(sb.from('classes').delete().eq('id', c)); known.delete(c); })
  };
  return {
    set: d => write(async () => { await making.get(c)?.catch(() => {}); await run(sb.from('students').upsert(studRow(s, c, d))); }),
    update: d => write(async () => {
      const { scores, p, ...rest } = d; if (p) rest.profile = p; let ok = true;
      if (scores) ok = await run(sb.rpc(window.GB.full(c) ? 'set_scores' : 'set_subject_scores', { p_id: s, p_scores: scores }));
      if (ok && Object.keys(rest).length) ok = (await run(sb.from('students').update(rest).eq('id', s).select('id'))).length > 0;
      if (!ok) throw { code: 'invalid_argument' };
    }),
    delete: () => write(() => run(sb.from('students').delete().eq('id', s)))
  };
}
const fetchAll = async path => {
  const [, c, kind] = path.split('/');
  if (kind === 'att') return attAll(c);
  const rows = c && !window.GB.full(c) ? await run(sb.rpc('subject_students', { p_class: c }).order('ord')) : c ? await run(sb.from('students').select('id,ord,name,sex,scores,profile').eq('class_id', c).order('ord'))
                 : await run(sb.from('classes').select('id,name,subject,year,settings'));
  if (!c) rows.forEach(r => known.add(r.id));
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
      const [, c, kind, s] = k.slice(PRE.length).split('/'); if (kind === 'att') continue; const d = JSON.parse(localStorage.getItem(k));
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
  // កំណែថ្មីសួរចូលគណនីពេលបើក លើកលែងតែបានធីក «ចងចាំខ្ញុំ»
  safe(() => { if (localStorage.getItem('gradebook-login') !== '2') { Object.keys(localStorage).filter(k => /^sb-.*-auth-token/.test(k)).forEach(k => localStorage.removeItem(k)); localStorage.setItem('gradebook-login', '2'); } });
  const hash = new URLSearchParams(location.hash.slice(1)), reset = /^(recovery|invite)$/.test(hash.get('type') || '') && hash.has('access_token'), badLink = hash.has('error');
  sb = window.supabase.createClient(origin, key, { auth: { storage: session } });
  const invite = hash.get('setup'); addEventListener('hashchange', () => location.hash.startsWith('#setup=') && location.reload());
  if (invite) { history.replaceState(null, '', location.pathname + location.search); await sb.auth.signOut({ scope: 'local' }); }
  const { data } = await sb.auth.getSession();
  if (reset || badLink) history.replaceState(null, '', location.pathname + location.search);
  if (reset && data.session) { me = data.session.user; await newPassword(me); }
  else me = (invite ? await setup(invite) : data.session || await login(reset || badLink ? 'តំណនេះផុតកំណត់ ឬបានប្រើរួចហើយ។ សូមចុច «ភ្លេចពាក្យសម្ងាត់?» ម្ដងទៀត។' : '')).user;
  say('កំពុងបើកបញ្ជីពិន្ទុ…');
  try { await run(sb.from('classes').select('id').limit(1)); await run(sb.from('students').select('id').limit(1)); }
  catch (x) { say(x.missing ? 'Supabase មិនទាន់មានតារាង។ សូមរត់ schema.sql ក្នុង SQL Editor សិន។' : x.code === 'invalid_argument' ? 'Supabase មិនអនុញ្ញាតឲ្យបើកទិន្នន័យ។ សូមរត់ schema.sql ម្ដងទៀត ឬចូលគណនីឡើងវិញ។' : 'ភ្ជាប់ទៅ Supabase មិនបាន។ Project អាចត្រូវបានផ្អាក។', true);
    if (x.code === 'invalid_argument' && !x.missing) await sb.auth.signOut({ scope: 'local' });
    return never; }
  const out = async () => { await sb.auth.signOut({ scope: 'local' }); location.reload(); };
  const stop = t => { say(t); const b = document.createElement('button'); b.className = 'main'; b.textContent = 'ចេញពីគណនី'; b.onclick = out; inn.firstChild.append(b); return never; };
  let who;
  try { who = await run(sb.rpc('whoami')); }
  catch (x) { return x.missing ? stop('Supabase មិនទាន់មានតួនាទីអ្នកប្រើប្រាស់។ សូមរត់ roles.sql ក្នុង SQL Editor សិន។') : (say('ភ្ជាប់ទៅ Supabase មិនបាន។', true), never); }
  if (!who) return stop('គណនីនេះមិនទាន់មានសិទ្ធិ ឬត្រូវបានបិទ។ សូមទាក់ទង Admin។');
  if (who.must_change) { if (!reset) await newPassword(me, true); await sb.rpc('password_changed'); }
  if (who.role === 'student') { await window.studentPage({ sb, me: who, out }); gate.remove(); sb.auth.onAuthStateChange(e => { if (e === 'SIGNED_OUT') location.reload(); }); return never; }
  const admin = who.role === 'admin', homes = new Set(who.staff.filter(s => !s.s).map(s => s.c));
  // full(ថ្នាក់) = សិទ្ធិពេញ, subs(ថ្នាក់) = មុខវិជ្ជាដែលបានចាត់តាំង
  window.GB = { sb, me: who, admin, full: c => admin || homes.has(c) || !known.has(c), subs: c => who.staff.filter(s => s.c === c && s.s).map(s => s.s) };
  document.body.classList.toggle('noadm', !admin);
  const o = admin && oldData(); if (o) await move(o);
  const box = document.createElement('div'); box.id = 'me'; box.className = 'menu'; box.innerHTML = '<span></span><button>ចេញពីគណនី</button>';
  box.firstChild.textContent = `${who.name} · ${admin ? 'Admin' : homes.size ? 'គ្រូបន្ទុកថ្នាក់' : 'គ្រូតាមមុខវិជ្ជា'}`; document.querySelector('#side .angkor').before(box);
  box.lastChild.onclick = async v => {
    v.target.disabled = true; await new Promise(r => setTimeout(r, 700));
    for (let i = 0; flying && i < 40; i++) await new Promise(r => setTimeout(r, 200));
    if ((flying || document.getElementById('again')) && !confirm('មានពិន្ទុមិនទាន់រក្សាទុក។ ចេញពីគណនីមែនទេ?')) { v.target.disabled = false; return; }
    await out();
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
