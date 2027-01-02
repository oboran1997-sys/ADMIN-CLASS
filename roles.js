/* តួនាទីអ្នកប្រើប្រាស់៖ ផ្ទាំងគ្រប់គ្រង (Admin, គ្រូបន្ទុកថ្នាក់) និងទំព័រសិស្ស
   សិទ្ធិពិតប្រាកដកំណត់ក្នុង Supabase (roles.sql)។ ឯកសារនេះគ្រាន់តែបង្ហាញអ្វីដែលអាចធ្វើបាន។ */
(() => {
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const TABS = [
  ['admin', 'Admin', 'មើល និងកែបានគ្រប់ថ្នាក់ បង្កើតថ្នាក់ បង្កើតគណនី និងចាត់តាំងគ្រូ។', 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM9 12l2.200 2.200L15.500 10'],
  ['home', 'គ្រូបន្ទុកថ្នាក់', 'មើល និងកែបានគ្រប់យ៉ាងក្នុងថ្នាក់ខ្លួន៖ ប្រវត្តិរូប ពិន្ទុ អវត្តមាន ឯកសារ គណនីសិស្ស និងផ្សាយលទ្ធផល។', 'M3 11 12 4l9 7M6 10v10h12V10M12 13a2 2 0 1 0 0-.01M8.500 20c0-3 1.500-4 3.500-4s3.500 1 3.500 4'],
  ['sub', 'គ្រូតាមមុខវិជ្ជា', 'ឃើញតែបញ្ជីឈ្មោះ និងបញ្ចូលពិន្ទុបានតែមុខវិជ្ជារបស់ខ្លួន ក្នុងថ្នាក់ដែលបានចាត់តាំង។', 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14'],
  ['stu', 'សិស្ស', 'មើលបានតែលទ្ធផលរបស់ខ្លួន ក្នុងខែដែលគ្រូបានផ្សាយ។ កែអ្វីមិនបានទេ។', 'M2 9l10-5 10 5-10 5zM6 11.500V16c3 3 9 3 12 0v-4.500M22 9v6']
];
const ROLE = { admin: 'Admin', teacher: 'គ្រូ', student: 'សិស្ស' };
const ERR = { denied: 'អ្នកគ្មានសិទ្ធិធ្វើការនេះទេ។', login: 'អ៊ីមែលមិនត្រឹមត្រូវ។', taken: 'អ៊ីមែលនេះមានគណនីរួចហើយ។', has: 'សិស្សនេះមានគណនីរួចហើយ។', name: 'សូមបំពេញឈ្មោះ។', self: 'ធ្វើលើគណនីខ្លួនឯងមិនបានទេ។', missing: 'រកគណនីនេះមិនឃើញ។', last_admin: 'ត្រូវមាន Admin ដែលបើកប្រើយ៉ាងតិចម្នាក់។' };
const msg = x => ERR[x] || 'មិនបានសម្រេចទេ។ សូមពិនិត្យអ៊ីនធឺណិត រួចព្យាយាមម្ដងទៀត។';
const day = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`; };

window.rolesPanel = A => {
  const { $, e, C, toast, ask, open } = A, GB = () => window.GB, sb = () => GB().sb;
  let tab = A.ls('utab'), M = [], S = [], R = [], forC = null, state = 'wait', busy = false, run = 0;
  const adm = () => GB().admin, by = id => M.find(m => m.user_id === id);
  const teachers = () => M.filter(m => m.role === 'teacher').sort((a, b) => a.name.localeCompare(b.name, 'km'));
  const must = async q => { const { data, error } = await q; if (error) throw /last_admin/.test(error.message) ? 'last_admin' : error.code === '42501' ? 'denied' : error; return data; };
  async function load() {
    const me = ++run, c = C().id;
    try {
      const [m, s, r] = await Promise.all([must(sb().from('members').select('user_id,role,name,login,student_id,active,must_change').order('created_at').limit(5000)),
        must(sb().from('class_staff').select('class_id,subject,user_id')), must(sb().from('student_reports').select('student_id,period,data,published_at').eq('class_id', c))]);
      if (me !== run) return; M = m; S = s; R = r; forC = c; state = 'ok';
    } catch (x) { if (me !== run) return; console.error(x); state = 'error'; }
    if (A.active()) draw(C());
  }
  async function call(body) { // អនុគមន៍ accounts ក្នុង Supabase
    const { data, error } = await sb().functions.invoke('accounts', { body });
    if (!error) return data;
    let t = ''; try { t = (await error.context.json()).error; } catch {} throw t || 'net';
  }
  const act = async (fn, done) => { if (busy) return; busy = true; paint(); try { await fn(); if (done) toast(done); } catch (x) { console.error(x); toast(msg(x)); } busy = false; await load(); };

  /* ---------- បង្ហាញ ---------- */
  function draw(c) {
    if (!GB()) return;
    if (!adm()) tab = 'stu'; else if (!TABS.some(t => t[0] === tab)) tab = 'admin';
    if (forC !== c.id && state !== 'load') { if (state !== 'ok') state = 'wait'; R = []; forC = c.id; load(); }
    paint();
  }
  const badge = m => !m.active ? '<i class="bd off">បានបិទ</i>' : m.must_change ? '<i class="bd new">មិនទាន់កំណត់ពាក្យសម្ងាត់</i>' : '<i class="bd">កំពុងប្រើ</i>';
  const btns = m => m.user_id === GB().me.id ? `<button data-a="name" data-u="${m.user_id}">ប្ដូរឈ្មោះ</button>`
    : `${adm() ? `<button data-a="name" data-u="${m.user_id}">ប្ដូរឈ្មោះ</button>` : ''}<button data-a="reset" data-u="${m.user_id}">តំណថ្មី</button>${adm() ? `<button data-a="onoff" data-u="${m.user_id}">${m.active ? 'បិទ' : 'បើកវិញ'}</button>` : ''}<button data-a="del" data-u="${m.user_id}">លុប</button>`;
  const duty = id => S.filter(s => s.user_id === id).map(s => { const c = A.classes().get(s.class_id); return c ? c.name + ' ' + (s.subject ? c.subj.find(j => j.id === s.subject)?.n || '(មុខវិជ្ជាបានដក)' : 'គ្រូបន្ទុក') : ''; }).filter(Boolean).join(', ');
  const people = (L, none) => L.length ? `<ul class="ul">${L.map(m => `<li><div><b>${e(m.name)}</b> ${badge(m)}<small>${e(m.login)}${m.user_id === GB().me.id ? ' (គណនីរបស់អ្នក)' : ''}${m.role === 'teacher' ? '<br>' + (e(duty(m.user_id)) || 'មិនទាន់ចាត់តាំង') : ''}</small></div><div class="bt">${btns(m)}</div></li>`).join('')}</ul>` : `<p class="note">${none}</p>`;
  const pickT = (c, s, label) => { const on = S.find(x => x.class_id === c && x.subject === s)?.user_id || ''; return `<select data-c="${e(c)}" data-s="${e(s)}" aria-label="${e(label)}"${busy ? ' disabled' : ''}><option value="">មិនទាន់កំណត់</option>${teachers().map(t => `<option value="${t.user_id}"${t.user_id === on ? ' selected' : ''}>${e(t.name)}${t.active ? '' : ' (បានបិទ)'}</option>`).join('')}</select>`; };
  const tlist = () => `<section><div class="hd"><h4>គណនីគ្រូ</h4><button class="go1" data-a="add" data-r="teacher">+ បង្កើតគណនីគ្រូ</button></div>${people(teachers(), 'មិនទាន់មានគណនីគ្រូទេ។ បង្កើតគណនីសិន រួចចាត់តាំងថ្នាក់ខាងលើ។')}</section>`;

  const snap = (c, K, p, r, i) => { const ab = A.tally(r.s.id, p.x ? c['s' + p.n].map(m => m.n) : [p.t]);
    return { o: i, t: p.x ? `ប្រឡងឆមាសទី${'១២'[p.n - 1]}` : p.t, n: p.n, rows: c.subj.map((j, x) => ({ n: j.n, max: j.max, v: r.v[x], g: r.v[x] > 0 ? A.gof(c, r.v[x] / j.max * 50, 'l').t : '' })),
      sum: A.r2(r.sum), avg: r.avg, k: r.k, of: K.L.filter(x => x.k != null).length, g: r.quit ? 'បោះបង់' : A.gof(c, r.avg, 'l').t, w: r.quit ? '' : A.gof(c, r.avg, 'w').t, p: ab ? ab[0] : null, u: ab ? ab[1] : null }; };
  const key = d => JSON.stringify([d.t, d.rows.map(r => [r.n, r.max, r.v, r.g]), d.sum, d.avg, d.k, d.of, d.g, d.p, d.u]);
  function pub(c) {
    const P = A.aper(c); if (!P.some(p => p.id === A.ap())) A.ap(P[0].id);
    const i = P.findIndex(p => p.id === A.ap()), p = P[i], K = A.calc(c, p.id), now = K.L.filter(r => r.sum != null), old = R.filter(r => r.period === p.id);
    const D = now.map(r => ({ student_id: r.s.id, class_id: c.id, period: p.id, data: snap(c, K, p, r, i) })), was = new Map(old.map(r => [r.student_id, key(r.data)]));
    return { P, p, D, old, diff: D.filter(d => was.get(d.student_id) !== key(d.data)).length + old.filter(o => !D.some(d => d.student_id === o.student_id)).length };
  }
  function stuTab(c) {
    const L = [...A.studs().values()].sort((a, b) => a.no - b.no), acc = new Map(M.filter(m => m.student_id).map(m => [m.student_id, m])), miss = L.filter(s => !acc.has(s.id)), lost = adm() ? M.filter(m => m.role === 'student' && !m.student_id) : [];
    if (!A.loaded()) return '<p class="note">កំពុងបើកបញ្ជីសិស្ស…</p>';
    if (!L.length) return `<p class="note">ថ្នាក់ ${e(c.name)} មិនទាន់មានសិស្សទេ។</p>`;
    const x = pub(c), ready = A.tally.state() === 'ok';
    const st = !x.old.length ? 'មិនទាន់ផ្សាយ។ សិស្សមិនឃើញលទ្ធផលនេះទេ។' : `បានផ្សាយ ${x.old.length} នាក់ នៅ ${day(Math.max(...x.old.map(o => +new Date(o.published_at))))}។` + (ready && x.diff ? ` មានការប្ដូរក្រោយពេលផ្សាយ ${x.diff} នាក់។` : '');
    return `<section><div class="hd"><h4>ផ្សាយលទ្ធផលឲ្យសិស្សមើល</h4></div><div id="u-per" role="group" aria-label="ជ្រើសខែ">${A.chips(c, x.P)}</div>
        <p class="note" id="u-pub">${x.D.length ? st : x.old.length ? st : 'មិនទាន់មានពិន្ទុក្នុង «ពិន្ទុគ្រប់មុខវិជ្ជា» សម្រាប់ខែនេះទេ។'}</p>
        <div class="bt"><button class="go1" data-a="pub"${busy || !ready || !x.D.length || x.old.length && !x.diff ? ' disabled' : ''}>${x.old.length ? 'ផ្សាយម្ដងទៀត' : 'ផ្សាយ'} (${x.D.length} នាក់)</button>${x.old.length ? '<button data-a="unpub">ឈប់ផ្សាយ</button>' : ''}</div>
        ${A.tally.state() === 'error' ? '<p class="note">បើកអវត្តមានមិនបាន ដូច្នេះមិនអាចផ្សាយបានទេ។ សូមបើកទំព័រឡើងវិញ។</p>' : ''}</section>
      <section><div class="hd"><h4>គណនីសិស្ស ថ្នាក់ ${e(c.name)}</h4>${miss.length ? `<button class="go1" data-a="all"${busy ? ' disabled' : ''}>+ បង្កើតគណនីឲ្យ ${miss.length} នាក់</button>` : ''}</div>
      <p class="note">មានគណនី ${L.length - miss.length} ក្នុងចំណោម ${L.length} នាក់</p>
      <ul class="ul">${L.map(s => { const m = acc.get(s.id); return `<li><div><b>${s.no}. ${e(s.name)}</b> ${m ? badge(m) : '<i class="bd off">គ្មានគណនី</i>'}<small>${m ? e(m.login) : ''}</small></div><div class="bt">${m ? btns(m).replace(/<button data-a="name".*?<\/button>/, '') : `<button data-a="one" data-i="${e(s.id)}">បង្កើតគណនី</button>`}</div></li>`; }).join('')}</ul></section>
      ${lost.length ? `<section><div class="hd"><h4>គណនីដែលសិស្សត្រូវបានលុបចេញពីបញ្ជី</h4></div>${people(lost, '')}</section>` : ''}`;
  }
  function paint() {
    const c = C(); if (!c || !A.active()) return;
    $('u-tabs').hidden = !adm();
    const n = { admin: M.filter(m => m.role === 'admin').length + ' គណនី', home: S.filter(s => !s.subject).length + '/' + A.classes().size + ' ថ្នាក់', sub: S.filter(s => s.subject).length + ' មុខវិជ្ជា', stu: M.filter(m => m.role === 'student').length + ' គណនី' };
    $('u-tabs').innerHTML = TABS.map(t => `<button data-t="${t[0]}" aria-pressed="${t[0] === tab}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${t[3]}"/></svg><span>${t[1]}<small>${state === 'ok' ? n[t[0]] : '…'}</small></span></button>`).join('');
    const T = TABS.find(t => t[0] === tab); $('u-can').innerHTML = `<b>${T[1]}</b> ${T[2]}`;
    const keepFocus = document.activeElement?.closest?.('#u-body select'), f = keepFocus && [keepFocus.dataset.c, keepFocus.dataset.s];
    $('u-body').innerHTML = state === 'error' ? '<p class="note">បើកបញ្ជីអ្នកប្រើប្រាស់មិនបាន។</p><button class="go1" data-a="again">ព្យាយាមម្ដងទៀត</button>' : state !== 'ok' ? '<p class="note">កំពុងបើក…</p>'
      : tab === 'admin' ? `<section><div class="hd"><h4>គណនី Admin</h4><button class="go1" data-a="add" data-r="admin">+ បង្កើតគណនី Admin</button></div>${people(M.filter(m => m.role === 'admin'), '')}</section>`
      : tab === 'home' ? `<section><div class="hd"><h4>ចាត់តាំងគ្រូបន្ទុកថ្នាក់</h4></div><ul class="ul">${A.order().map(k => `<li><div><b>ថ្នាក់ ${e(k.name)}</b><small>${e(k.year)}</small></div>${pickT(k.id, '', 'គ្រូបន្ទុកថ្នាក់ ' + k.name)}</li>`).join('')}</ul></section>${tlist()}`
      : tab === 'sub' ? `<section><div class="hd"><h4>ចាត់តាំងគ្រូតាមមុខវិជ្ជា ថ្នាក់ ${e(c.name)}</h4></div><ul class="ul two">${c.subj.map(j => `<li><div><b>${e(j.n)}</b><small>ពិន្ទុអតិបរមា ${j.max}</small></div>${pickT(c.id, j.id, j.n)}</li>`).join('')}</ul><p class="note">ចង់ចាត់តាំងថ្នាក់ផ្សេង សូមជ្រើសថ្នាក់ក្នុងផ្ទាំងខាងឆ្វេង។ គ្រូម្នាក់បង្រៀនបានច្រើនថ្នាក់ និងច្រើនមុខវិជ្ជា។</p></section>${tlist()}` : stuTab(c);
    if (f) [...$('u-body').querySelectorAll('select')].find(s => s.dataset.c === f[0] && s.dataset.s === f[1])?.focus();
  }

  /* ---------- គណនី ---------- */
  const LOGIN = () => location.origin.startsWith('http') ? location.origin + location.pathname : '';
  const link = a => (LOGIN() || location.href.split('#')[0]) + '#setup=' + a.token;
  const letter = a => `ជម្រាបសួរ ${a.name}\n\nសូមបើកតំណនេះ ដើម្បីកំណត់ពាក្យសម្ងាត់ដោយខ្លួនឯង៖\n${link(a)}\n\nគណនី៖ ${a.login}\nតំណប្រើបានម្ដង ក្នុងរយៈពេល ៧ ថ្ងៃ។ សូមកុំផ្ញើតំណនេះឲ្យអ្នកដទៃ។`;
  function creds(all, bad) {
    const L = all.filter(a => a.token), one = L.length === 1 && L[0], copy = async (b, x) => { const o = b.textContent; try { await navigator.clipboard.writeText(x); b.textContent = 'បានចម្លង'; } catch { b.textContent = 'ចម្លងមិនបាន'; } setTimeout(() => b.textContent = o, 1800); };
    open(`<h2 id="dh">តំណកំណត់ពាក្យសម្ងាត់</h2><p class="warnb">សូមផ្ញើតំណនេះឲ្យម្ចាស់គណនីផ្ទាល់។ តំណបង្ហាញតែម្ដង ប្រើបានម្ដង ក្នុងរយៈពេល ៧ ថ្ងៃ។ អ្នកណាមានតំណ អាចកំណត់ពាក្យសម្ងាត់បាន។</p>${bad.length ? `<p class="err" role="alert">មិនបាន ${bad.length}៖ ${bad.slice(0, 5).map(b => e(b.name + ' (' + msg(b.error).replace('។', '') + ')')).join(', ')}</p>` : ''}
      ${one ? `<p><b>${e(one.name)}</b><br>${e(one.login)}</p><input id="u-k" readonly value="${e(link(one))}" aria-label="តំណ">` : `<div class="scroll" style="max-height:46vh"><table class="cr"><thead><tr><th>ឈ្មោះ</th><th>គណនី</th><th>តំណ</th></tr></thead><tbody>${L.map((a, i) => `<tr><td>${e(a.name)}</td><td>${e(a.login)}</td><td><button data-k="${i}">ចម្លងសារ</button></td></tr>`).join('')}</tbody></table></div>`}
      <div class="row end" style="margin-top:16px">${one ? `<button id="u-cp">ចម្លងសារ និងតំណ</button>${one.login.includes('@') ? `<a class="abtn" target="_blank" rel="noopener" href="https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(one.login)}&su=${encodeURIComponent('កំណត់ពាក្យសម្ងាត់ រដ្ឋបាលថ្នាក់រៀន')}&body=${encodeURIComponent(letter(one))}">ផ្ញើតាម Gmail</a>` : ''}` : '<button id="u-xl">ទាញយក Excel</button>'}<button class="main" data-x>បិទ</button></div>`);
    if (one) { $('u-cp').onclick = v => copy(v.target, letter(one)); $('u-k').onclick = v => v.target.select(); return; }
    $('dlg').querySelector('.cr').onclick = v => { const b = v.target.closest('[data-k]'); if (b) copy(b, letter(L[b.dataset.k])); };
    $('u-xl').onclick = () => A.save('xlsx', async () => {
      const X = await A.excel(), w = new X.Workbook(), s = w.addWorksheet('គណនី', { pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } }); s.columns = [{ width: 30 }, { width: 24 }, { width: 110 }];
      s.addRow(['ឈ្មោះ', 'គណនី', 'តំណកំណត់ពាក្យសម្ងាត់ (ប្រើបានម្ដង ក្នុង ៧ ថ្ងៃ)']); L.forEach(a => s.addRow([a.name, a.login, { text: link(a), hyperlink: link(a) }])); const b = { style: 'thin' };
      s.eachRow((r, i) => r.eachCell(q => { q.font = { name: 'Khmer OS Battambang', size: 11, bold: i === 1 }; q.border = { top: b, bottom: b, left: b, right: b }; }));
      return new Blob([await w.xlsx.writeBuffer()]);
    }, $('u-xl'), 'គណនី');
  }
  const latin = s => s.replace(/[០-៩]/g, d => d.charCodeAt(0) - 0x17E0).replace(/[^A-Za-z0-9]/g, '').toLowerCase();
  const slug = (c, s) => (latin(c.name) || 'st') + '-' + String(s.no).padStart(2, '0');
  async function make(L) { // L: [{key,role,login,name,student_id}]
    const ok = [], bad = []; busy = true;
    for (let i = 0; i < L.length; i += 8) {
      const part = L.slice(i, i + 8); if (L.length > 8) toast(`កំពុងបង្កើតគណនី ${i}/${L.length}…`);
      try { const r = await call({ action: 'create', accounts: part }); for (const a of r.accounts) a.error ? bad.push({ name: part.find(p => p.key === a.key)?.name || '', error: a.error }) : ok.push(a); }
      catch (x) { bad.push(...L.slice(i).map(p => ({ name: p.name, error: x }))); break; }
    }
    busy = false; load(); return { ok, bad };
  }
  function addDlg(role, s) { // s = សិស្ស (អ៊ីមែលមិនចាំបាច់)
    open(`<form id="uf"><h2 id="dh">បង្កើតគណនី${role === 'admin' ? ' Admin' : s ? 'សិស្ស' : 'គ្រូ'}</h2>${role === 'admin' ? '<p class="warnb">Admin មើល និងកែបានទិន្នន័យទាំងអស់ រួមទាំងគណនី។</p>' : ''}${s ? `<p><b>${e(s.name)}</b></p>` : '<label>ឈ្មោះពេញ<input id="u-n" maxlength="120" required></label>'}<label style="margin-top:12px">អ៊ីមែល${s ? ' (បើគ្មាន ទុកទទេ)' : ''}<input id="u-l" type="email" autocapitalize="none" autocomplete="off" spellcheck="false" maxlength="120"${s ? '' : ' required'}></label>
      <p class="note">${s ? `បើគ្មានអ៊ីមែល ឈ្មោះគណនីគឺ ${e(slug(C(), s))}។ ` : ''}បន្ទាប់ពីបង្កើត អ្នកនឹងទទួលបានតំណមួយ សម្រាប់ផ្ញើឲ្យម្ចាស់គណនីកំណត់ពាក្យសម្ងាត់ដោយខ្លួនឯង។</p><p class="err" role="alert"></p><div class="row end"><button type="button" data-x>បោះបង់</button><button class="main">បង្កើត</button></div></form>`);
    const f = $('uf'); $(s ? 'u-l' : 'u-n').focus();
    f.onsubmit = async v => { v.preventDefault(); if (busy) return; const b = f.querySelector('.main'); b.disabled = true; f.querySelector('.err').textContent = '';
      const l = $('u-l').value.trim(), r = await make([s ? { key: 0, role, student_id: s.id, name: s.name, login: l || slug(C(), s) } : { key: 0, role, name: $('u-n').value.trim(), login: l }]);
      if (r.ok.length) creds(r.ok, []); else { b.disabled = false; f.querySelector('.err').textContent = msg(r.bad[0].error); } };
  }
  function nameDlg(m) {
    open(`<form id="uf"><h2 id="dh">ប្ដូរឈ្មោះ</h2><label>ឈ្មោះពេញ<input id="u-n" maxlength="120" value="${e(m.name)}" required></label><div class="row end"><button type="button" data-x>បោះបង់</button><button class="main">រក្សាទុក</button></div></form>`);
    $('uf').onsubmit = v => { v.preventDefault(); const name = $('u-n').value.trim(); if (!name) return; $('dlg').close(); act(() => must(sb().from('members').update({ name }).eq('user_id', m.user_id)), 'បានប្ដូរឈ្មោះ'); };
  }
  const DO = {
    again: () => { state = 'wait'; paint(); load(); }, add: d => addDlg(d.r), name: d => nameDlg(by(d.u)),
    onoff: async d => { const m = by(d.u); if (m.active && !await ask(`បិទគណនី «${m.name}»? អ្នកនេះនឹងមើល ឬកែទិន្នន័យមិនបានទៀតទេ រហូតដល់បើកវិញ។`, 'បិទគណនី')) return; act(() => must(sb().from('members').update({ active: !m.active }).eq('user_id', m.user_id)), m.active ? 'បានបិទគណនី' : 'បានបើកគណនីវិញ'); },
    reset: async d => { const m = by(d.u); if (!await ask(`បង្កើតតំណថ្មីឲ្យ «${m.name}» កំណត់ពាក្យសម្ងាត់ម្ដងទៀត? ពាក្យសម្ងាត់ និងតំណចាស់នឹងប្រើលែងកើត។`, 'បង្កើតតំណ')) return; act(async () => creds((await call({ action: 'reset', user_id: m.user_id })).accounts, [])); },
    del: async d => { const m = by(d.u); if (!await ask(`លុបគណនី «${m.name}»? ពិន្ទុ និងប្រវត្តិរូបនៅដដែល តែគណនីនេះយកមកវិញមិនបានទេ។`, 'លុបគណនី')) return; act(() => call({ action: 'delete', user_id: m.user_id }), 'បានលុបគណនី'); },
    one: d => addDlg('student', A.studs().get(d.i)),
    all: async () => { const c = C(), has = new Set(M.map(m => m.student_id)), L = [...A.studs().values()].sort((a, b) => a.no - b.no).filter(s => !has.has(s.id)); if (!await ask(`បង្កើតគណនីឲ្យសិស្ស ${L.length} នាក់ ក្នុងថ្នាក់ ${c.name}? ឈ្មោះគណនីបង្កើតដោយស្វ័យប្រវត្តិ ដោយមិនប្រើអ៊ីមែល។`, 'បង្កើត')) return;
      paintBusy(); const r = await make(L.map((s, i) => ({ key: i, role: 'student', student_id: s.id, name: s.name, login: slug(c, s) }))); r.ok.length ? creds(r.ok, r.bad) : toast(msg(r.bad[0].error)); },
    pub: async () => { const c = C(), x = pub(c); if (!await ask(`ផ្សាយលទ្ធផល ${x.D[0].data.t} ឲ្យសិស្ស ${x.D.length} នាក់មើល? សិស្សម្នាក់ៗឃើញតែរបស់ខ្លួន។`, 'ផ្សាយ')) return;
      act(async () => { const t = new Date().toISOString(), ids = new Set(x.D.map(d => d.student_id)), gone = x.old.filter(o => !ids.has(o.student_id)).map(o => o.student_id);
        await must(sb().from('student_reports').upsert(x.D.map(d => ({ ...d, published_at: t })))); if (gone.length) await must(sb().from('student_reports').delete().eq('class_id', c.id).eq('period', x.p.id).in('student_id', gone)); }, 'បានផ្សាយលទ្ធផល'); },
    unpub: async () => { const c = C(), x = pub(c); if (!await ask(`ឈប់ផ្សាយលទ្ធផលនេះ? សិស្សនឹងមើលមិនឃើញទៀតទេ។ ពិន្ទុនៅដដែល។`, 'ឈប់ផ្សាយ')) return; act(() => must(sb().from('student_reports').delete().eq('class_id', c.id).eq('period', x.p.id)), 'បានឈប់ផ្សាយ'); }
  };
  const paintBusy = () => { busy = true; paint(); };
  $('u-tabs').onclick = v => { const t = v.target.closest('[data-t]')?.dataset.t; if (t) { tab = t; A.ls('utab', t); paint(); } };
  $('u-body').onclick = v => { const p = v.target.closest('[data-p]')?.dataset.p; if (p) { A.ap(p); A.ls('ap', p); return paint(); } const b = v.target.closest('[data-a]'); if (b && !busy) DO[b.dataset.a](b.dataset); };
  $('u-body').onchange = v => { const s = v.target.closest('select'); if (!s) return; const { c, s: subject } = s.dataset, user_id = s.value;
    act(() => user_id ? must(sb().from('class_staff').upsert({ class_id: c, subject, user_id })) : must(sb().from('class_staff').delete().eq('class_id', c).eq('subject', subject)), user_id ? 'បានចាត់តាំង' : 'បានដកការចាត់តាំង'); };
  return { draw };
};

/* ---------- ទំព័រសិស្ស៖ មើលបានតែលទ្ធផលខ្លួនឯង ---------- */
window.studentPage = async ({ sb, me, out }) => {
  const s = me.student, app = document.getElementById('app'), box = document.createElement('div'); box.id = 'stu';
  const theme = document.querySelector('.head .theme').cloneNode(true); app.hidden = true; document.body.classList.add('soft'); app.after(box);
  const top = `<header><div><h1>${esc(s?.name || me.name)}</h1><p>${s ? `ថ្នាក់ ${esc(s.class)} · ឆ្នាំសិក្សា ${esc(s.year)}${s.school ? ' · ' + esc(s.school) : ''}` : ''}</p>${s?.teacher ? `<p>គ្រូបន្ទុកថ្នាក់៖ ${esc(s.teacher)}</p>` : ''}</div><div class="tp"></div></header>`;
  let D = [], on = 0, err = '';
  const show = () => {
    const r = D[on];
    box.innerHTML = top + (err || !r ? `<div class="stc"><p>${err || (s ? 'គ្រូមិនទាន់ផ្សាយលទ្ធផលទេ។ សូមចូលមើលម្ដងទៀតពេលក្រោយ។' : 'គណនីនេះមិនទាន់ភ្ជាប់នឹងសិស្សទេ។ សូមទាក់ទងគ្រូបន្ទុកថ្នាក់។')}</p></div>`
      : `<nav aria-label="ជ្រើសខែ">${D.map((d, i) => `<button class="t${d.data.n}" data-i="${i}" aria-pressed="${i === on}">${esc(d.data.t)}</button>`).join('')}</nav>
      <div class="stn">${[['មធ្យមភាគលើ ៥០', r.data.avg?.toFixed(2)], ['ចំណាត់ថ្នាក់', r.data.k == null ? '–' : `${r.data.k}<small>ក្នុងចំណោម ${r.data.of} នាក់</small>`], ['និទ្ទេស', `${esc(r.data.g)}<small>${esc(r.data.w)}</small>`], ['អវត្តមាន', r.data.p == null ? '–' : `${r.data.p + r.data.u}<small>មានច្បាប់ ${r.data.p} · អត់ច្បាប់ ${r.data.u}</small>`]].map(([t, v]) => `<div><span>${t}</span><b>${v}</b></div>`).join('')}</div>
      <div class="stc"><table><thead><tr><th>មុខវិជ្ជា</th><th>ពិន្ទុ</th><th>អតិបរមា</th><th>និទ្ទេស</th></tr></thead><tbody>${r.data.rows.map(j => `<tr><td>${esc(j.n)}</td><td>${j.v ?? '–'}</td><td>${j.max}</td><td>${esc(j.g || '–')}</td></tr>`).join('')}</tbody><tfoot><tr><td>ពិន្ទុសរុប</td><td>${r.data.sum}</td><td></td><td></td></tr></tfoot></table></div>
      <p class="note">ផ្សាយនៅ ${day(r.published_at)}</p>`);
    const tp = box.querySelector('.tp'), b = document.createElement('button'); b.textContent = 'ចេញពីគណនី'; b.onclick = out; tp.append(theme, b);
  };
  box.onclick = v => { const i = v.target.closest('[data-i]')?.dataset.i; if (i != null) { on = +i; show(); } };
  const { data, error } = await sb.from('student_reports').select('period,data,published_at');
  if (error) err = 'បើកលទ្ធផលមិនបាន។ សូមបើកទំព័រឡើងវិញ។'; else { D = data.sort((a, b) => a.data.o - b.data.o); on = Math.max(0, D.length - 1); }
  show();
};
window.ROLE_NAME = ROLE;
})();
