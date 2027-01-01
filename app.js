/* ---------- ការរក្សាទុកក្នុងកម្មវិធីរុករក (localStorage) ----------
   ឯកសារនីមួយៗ៖ classes/<ថ្នាក់> និង classes/<ថ្នាក់>/students/<សិស្ស>
   ចង់ប្រើ server ឬ Firebase៖ ជំនួស doc() និង collection() ខាងក្រោម។ */
if(!window.claude){
  const PRE='gradebook:',subs=new Set();
  const merge=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?merge(o[k]||{},b[k]):b[k];return o};
  const read=p=>{const t=localStorage.getItem(PRE+p);return t?JSON.parse(t):null};
  const write=(p,d)=>{try{localStorage.setItem(PRE+p,JSON.stringify(d))}catch{throw{code:'quota_exceeded'}}emit()};
  const query=c=>{
    const n=c.split('/').length+1,docs=[];
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);if(!k.startsWith(PRE+c+'/'))continue;
      const p=k.slice(PRE.length);if(p.split('/').length!==n)continue;
      const d=read(p);docs.push({id:p.split('/').pop(),exists:true,data:()=>d});
    }
    return{docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false}};
  };
  let wait;
  const emit=()=>{clearTimeout(wait);wait=setTimeout(()=>subs.forEach(s=>s.fn(query(s.c))),0)};
  addEventListener('storage',emit); // ធ្វើឲ្យផ្ទាំងផ្សេងទៀតទាន់សម័យ
  const db={
    doc:p=>({
      set:async d=>write(p,d),
      update:async d=>{const o=read(p);if(!o)throw{code:'invalid_argument'};write(p,merge(o,d))},
      delete:async()=>{localStorage.removeItem(PRE+p);emit()}
    }),
    collection:c=>({
      get:async()=>query(c),
      onSnapshot:fn=>{const s={c,fn};subs.add(s);setTimeout(()=>subs.has(s)&&fn(query(c)),0);return()=>subs.delete(s)}
    })
  };
  const downloads={save:async({filename,data})=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  }};
  window.claude={use:async n=>n==='db'?(()=>{try{localStorage.setItem(PRE+'test','1');localStorage.removeItem(PRE+'test');return db}catch{return null}})():n==='downloads'?downloads:null};
}

{
const $=i=>document.getElementById(i);
const e=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const num=s=>{s=String(s).trim().replace(/[០-៩]/g,d=>d.charCodeAt(0)-0x17E0).replace(',','.');return s===''?null:/^\d+(\.\d+)?$|^\.\d+$/.test(s)?+s:NaN};
const r2=x=>x==null?null:Math.round((x+1e-9)*100)/100;
const f=x=>x==null?'–':String(r2(x));
const LET=['A','B','C','D','E','F'],LAB=['ល្អប្រសើរ','ល្អណាស់','ល្អ','ល្អបង្គួរ','មធ្យម','ខ្សោយ'];
const M1=['វិច្ឆិកា','ធ្នូ','មករា','កុម្ភៈ'],M2=['មីនា','មេសា','ឧសភា','មិថុនា'];
const blank=()=>({name:'',subject:'គណិតវិទ្យា',year:'២០២៦-២០២៧',max:100,w:50,cut:[90,80,70,60,50],
  s1:M1.map((n,i)=>({id:'a'+i,n})),s2:M2.map((n,i)=>({id:'b'+i,n}))});

let db=null,classes=new Map(),studs=new Map(),cid=null,view='in',sem=1,per=null,sort='no',off=null,ready=false,loadedStuds=false,undo=[],sig='',failed=false,dl=null,form=null;
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem('gb-'+k);localStorage.setItem('gb-'+k,v)}catch{return null}};
const ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem('gb-'+k);sessionStorage.setItem('gb-'+k,v)}catch{return null}}; // បើកថ្មី ចាប់ពីទំព័រដើម
cid=ls('cid');view=ss('view');view=['info','in','out'].includes(view)?view:'home';sem=ls('sem')==='2'?2:1;sort=ls('sort')==='az'?'az':'no';
const C=()=>classes.get(cid);

/* ---------- រក្សាទុក៖ មួយឯកសារ មួយការសរសេរម្ដង ---------- */
const Q=new Map(),busy=new Set();let qt;
const merge=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?merge(o[k]||{},b[k]):b[k];return o};
function put(path,op,data){
  if(!db)return;
  const q=Q.get(path);
  Q.set(path,op==='update'&&q&&q.op!=='delete'?{op:q.op,data:merge(q.data,data)}:{op,data});
  status();clearTimeout(qt);qt=setTimeout(flush,op==='update'?500:0);
}
function flush(){for(const p of [...Q.keys()]){if(busy.size>=4)break;if(!busy.has(p))send(p)}}
async function send(p){
  const q=Q.get(p);Q.delete(p);busy.add(p);q.sent=true;flying.set(p,q);
  const go=()=>{const d=db.doc(p);return q.op==='delete'?d.delete():d[q.op](q.data)};
  let ok=true;
  try{await go()}catch(x){
    if(x?.code==='unavailable'||x?.code==='resource_exhausted'){await new Promise(r=>setTimeout(r,1200+Math.random()*900));try{await go()}catch(y){ok=false;why(y)}}
    else{ok=false;why(x)}
  }
  busy.delete(p);flying.delete(p);
  if(!ok){const n=Q.get(p);Q.set(p,n?(n.op==='update'&&q.op!=='delete'?{op:q.op,data:merge(q.data,n.data)}:n):q);failed=true}
  status();if(!failed)flush();
}
const flying=new Map();
let reason='';
const why=x=>{reason=x?.code==='invalid_argument'?'អ្នកគ្មានសិទ្ធិកែបញ្ជីនេះ':x?.code==='quota_exceeded'?'កន្លែងផ្ទុកពេញ':'រក្សាទុកមិនបាន'};
function status(){
  const s=$('stat');
  if(!ready||db&&!classes.size&&!Q.size&&!busy.size)return s.textContent='';
  if(!db)return s.textContent='មិនអាចរក្សាទុកបានក្នុងទិដ្ឋភាពនេះទេ';
  if(failed){s.innerHTML=e(reason)+' <button id="again">ព្យាយាមម្ដងទៀត</button>';$('again').onclick=()=>{failed=false;status();flush()};return}
  s.textContent=Q.size||busy.size?'កំពុងរក្សាទុក…':'បានរក្សាទុក';
}
const over=(path,d)=>{for(const q of [flying.get(path),Q.get(path)])if(q){if(q.op==='delete')return null;d=q.op==='set'?q.data:merge(d||{},q.data)}return d};
const cp=c=>'classes/'+c,sp=(c,s)=>cp(c)+'/students/'+s;

/* ---------- គណនា ---------- */
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const val=(s,k)=>{const v=s.scores?.[k];return typeof v==='number'?v:null};
const mavg=(c,s,n)=>mean(c['s'+n].map(m=>val(s,m.id)).filter(v=>v!=null));
const semv=(c,s,n)=>{const a=mavg(c,s,n),x=val(s,'x'+n);return a==null||x==null?null:a*(1-c.w/100)+x*c.w/100};
const pv=(c,s,p)=>r2(p==='year'?(a=>a.includes(null)?null:mean(a))([semv(c,s,1),semv(c,s,2)]):p==='s1'||p==='s2'?semv(c,s,+p[1]):val(s,p));
const gi=(c,v)=>{const p=v/c.max*100;const i=c.cut.findIndex(t=>p>=t-1e-9);return i<0?5:i};
const isLow=(c,v)=>v!=null&&gi(c,v)===5;
const periods=c=>[1,2].flatMap(n=>[...c['s'+n].map(m=>[m.id,'ខែ'+m.n]),['x'+n,'ប្រឡងឆមាសទី'+'១២'[n-1]],['s'+n,'លទ្ធផលឆមាសទី'+'១២'[n-1]]]).concat([['year','លទ្ធផលប្រចាំឆ្នាំ']]);
function ranking(c,p){
  const a=[...studs.values()].map(s=>({s,v:pv(c,s,p)})),y=a.filter(r=>r.v!=null).sort((a,b)=>b.v-a.v||a.s.no-b.s.no),n=a.filter(r=>r.v==null).sort((a,b)=>a.s.no-b.s.no);
  y.forEach((r,i)=>{r.k=i&&y[i-1].v===r.v?y[i-1].k:i+1;r.g=gi(c,r.v)});return[y,n];
}
const coll=new Intl.Collator('km');
const list=()=>[...studs.values()].sort((a,b)=>sort==='az'?coll.compare(a.name,b.name):a.no-b.no);

/* ---------- បង្ហាញ ---------- */
function render(){
  $('load').hidden=ready;if(!ready)return;
  if(!classes.has(cid)){const n=order()[0];if(n)return pick(n.id);cid=null}
  const c=C();
  $('empty').hidden=!!c;if(!c)document.body.classList.remove('home','soft');$('book').hidden=!c;
  $('tabs').innerHTML=c?order().map(k=>`<button data-c="${e(k.id)}" aria-pressed="${k.id===cid}">${e(k.name)}</button>`).join(''):'';
  for(const b of [...$('views').children,$('m-add'),$('cset')])b.disabled=!c;$('tabs').hidden=!c;
  status();if(!c)return;
  $('cname').innerHTML=e(c.name)+`<small>${e(c.subject)} · ឆ្នាំសិក្សា ${e(c.year)} · សិស្ស ${studs.size} នាក់ ស្រី ${[...studs.values()].filter(s=>s.sex==='ស').length}</small>`;
  $('demo').hidden=!c.sample;
  for(const b of $('views').children)b.setAttribute('aria-pressed',b.dataset.v===view);
  for(const b of $('sems').children)b.setAttribute('aria-pressed',+b.dataset.s===sem);
  $('v-in').className='t'+sem;$('v-home').hidden=view!=='home';document.body.classList.toggle('home',view==='home');document.body.classList.toggle('soft',view==='home'||view==='info');$('v-info').hidden=view!=='info';$('v-in').hidden=view!=='in';$('v-out').hidden=view!=='out';$('sort').value=sort;$('undo').disabled=!undo.length;
  view==='home'?home(c):view==='in'?grid(c):view==='info'?info(c):out(c);
}
const order=()=>[...classes.values()].sort((a,b)=>(a.t||0)-(b.t||0));
const cols=c=>[...c['s'+sem].map(m=>[m.id,'ខែ'+m.n]),['x'+sem,'ប្រឡងឆមាស']];
function grid(c){
  const L=list(),K=cols(c),s2=JSON.stringify([cid,sem,K,L.map(s=>[s.id,s.name,s.sex])]);
  if(s2!==sig){
    sig=s2;
    $('grid').innerHTML=L.length?`<thead><tr><th class="no">ល.រ</th><th class="name">ឈ្មោះសិស្ស</th><th class="sex">ភេទ</th>${K.map(k=>`<th>${e(k[1])}<small id="n-${e(k[0])}"></small></th>`).join('')}<th>ម.ភាគខែ</th><th>ម.ភាគឆមាស</th><th>ចំណាត់ថ្នាក់</th></tr></thead><tbody>${
      L.map((s,i)=>`<tr data-s="${e(s.id)}"><td class="no">${i+1}</td><td class="name"><button data-who="${e(s.id)}">${e(s.name)}</button></td><td class="sex">${e(s.sex)}</td>${K.map(k=>`<td><input inputmode="decimal" autocomplete="off" data-k="${e(k[0])}" aria-label="${e(s.name+' '+k[1])}"></td>`).join('')}<td class="calc"></td><td class="calc"></td><td class="calc"></td></tr>`).join('')
    }</tbody><tfoot><tr><td class="no"></td><td class="name">មធ្យមភាគថ្នាក់</td><td class="sex"></td>${K.map(k=>`<td id="f-${e(k[0])}"></td>`).join('')}<td></td><td id="f-s"></td><td></td></tr></tfoot>`
    :`<tbody><tr><td style="padding:40px 12px;white-space:normal">${loadedStuds?'ថ្នាក់នេះមិនទាន់មានសិស្សទេ។ ចុច «បន្ថែមសិស្ស» ដើម្បីបិទភ្ជាប់បញ្ជីឈ្មោះ។':'កំពុងបើកបញ្ជីសិស្ស…'}</td></tr></tbody>`;
    filter();
  }
  const rk=new Map(ranking(c,'s'+sem)[0].map(r=>[r.s.id,r.k]));
  for(const tr of $('grid').querySelectorAll('tr[data-s]')){
    const s=studs.get(tr.dataset.s);
    for(const i of tr.querySelectorAll('input')){
      const v=val(s,i.dataset.k);
      if(i!==document.activeElement&&!i.classList.contains('bad')){const t=v==null?'':String(v);if(i.value!==t)i.value=t}
      i.classList.toggle('low',isLow(c,v));
    }
    const k=tr.querySelectorAll('.calc'),a=r2(mavg(c,s,sem)),b=r2(semv(c,s,sem));
    k[0].textContent=f(a);k[1].textContent=f(b);k[2].textContent=rk.get(s.id)??'–';
    k[0].classList.toggle('low',isLow(c,a));k[1].classList.toggle('low',isLow(c,b));
  }
  if(L.length){
    for(const[k]of K){const v=L.map(s=>val(s,k)).filter(x=>x!=null);$('n-'+k).textContent=v.length+'/'+L.length;$('f-'+k).textContent=f(mean(v))}
    $('f-s').textContent=f(mean(L.map(s=>pv(c,s,'s'+sem)).filter(x=>x!=null)));
  }
  $('hint').textContent=`ពិន្ទុពី 0 ដល់ ${c.max}។ ចុច Enter ដើម្បីចុះក្រោម ឬបិទភ្ជាប់ជួរឈរពិន្ទុពី Excel។ ទុកប្រអប់ទទេបើមិនទាន់មានពិន្ទុ។`;
}
function filter(){const q=$('find').value.trim().toLowerCase();for(const tr of $('grid').querySelectorAll('tr[data-s]'))tr.hidden=!!q&&!studs.get(tr.dataset.s).name.toLowerCase().includes(q)}
const has=(c,p)=>[...studs.values()].some(s=>pv(c,s,p)!=null);
function out(c){
  const P=periods(c);
  if(!P.some(p=>p[0]===per))per=['year','s2','s1'].find(p=>has(c,p))||[...P].reverse().find(p=>has(c,p[0]))?.[0]||P[0][0];
  $('per').innerHTML=P.map(p=>`<option value="${e(p[0])}">${e(p[1])}</option>`).join('');$('per').value=per;
  const[y,n]=ranking(c,per),pass=y.filter(r=>r.g<5),fem=a=>a.filter(r=>r.s.sex==='ស').length,none=!y.length;
  $('copy').disabled=$('csv').disabled=none;
  const mx=Math.max(1,...LET.map((_,i)=>y.filter(r=>r.g===i).length));
  $('sum').innerHTML=none?`<p>មិនទាន់មានលទ្ធផលសម្រាប់រយៈពេលនេះទេ។ ${/^(s[12]|year)$/.test(per)?'លទ្ធផលឆមាសត្រូវការពិន្ទុខែ និងពិន្ទុប្រឡងឆមាស។':'សូមបញ្ចូលពិន្ទុជាមុន។'}</p>`:
  `<div><div>មធ្យមភាគថ្នាក់</div><div class="big">${f(mean(y.map(r=>r.v)))}</div><dl><div><dt>ជាប់មធ្យមភាគ</dt><dd>${pass.length}/${y.length}</dd><dt>ស្រី ${fem(pass)}/${fem(y)}</dt></div><div><dt>ខ្ពស់បំផុត</dt><dd>${f(y[0].v)}</dd></div><div><dt>ទាបបំផុត</dt><dd>${f(y.at(-1).v)}</dd></div></dl></div>
   <div>${LET.map((l,i)=>{const a=y.filter(r=>r.g===i);return`<div class="g${i===5?' f':''}"><b>${l}</b><span>${LAB[i]}</span><i style="width:${a.length/mx*100}%"></i><span>${a.length} នាក់ ស្រី ${fem(a)}</span></div>`}).join('')}</div>`;
  $('rank').innerHTML=none?'':`<thead><tr><th>ចំណាត់ថ្នាក់</th><th class="name">ឈ្មោះសិស្ស</th><th class="sex">ភេទ</th><th>ពិន្ទុ</th><th>និទ្ទេស</th><th>មូលវិចារ</th></tr></thead><tbody>${
    [...y,...n].map(r=>`<tr><td><b>${r.k??'–'}</b></td><td class="name"><button data-who="${e(r.s.id)}">${e(r.s.name)}</button></td><td class="sex">${e(r.s.sex)}</td><td class="${r.g===5?'low':''}">${f(r.v)}</td><td class="${r.g===5?'low':''}"><b>${r.v==null?'–':LET[r.g]}</b></td><td>${r.v==null?'ខ្វះពិន្ទុ':LAB[r.g]}</td></tr>`).join('')}</tbody>`;
  const dk=per==='year'?'x2':/^s[12]$/.test(per)?'x'+per[1]:per,dt=c.dates[dk]||{};
  const pt=c.dates['p_'+dk]||{},has2=pt.l||pt.s||c.info.principal;
  const sg=(d,t,n)=>`<div><p>${e(d.l)}</p><p>${e(d.s)}</p><p>${e(t)}</p><b>${e(n)}</b></div>`;
  $('sign').innerHTML=none||!(dt.l||dt.s||c.info.teacher||has2)?'':(has2?sg(pt,c.info.ptitle||'នាយកសាលា',c.info.principal):'<div></div>')+sg(dt,'គ្រូបន្ទុកថ្នាក់',c.info.teacher);
  $('rule').textContent=`មធ្យមភាគឆមាស = មធ្យមភាគខែ × ${100-c.w}% + ប្រឡងឆមាស × ${c.w}%។ ប្រចាំឆ្នាំ = (ឆមាសទី១ + ឆមាសទី២) ÷ 2។ ពិន្ទុស្មើគ្នា មានចំណាត់ថ្នាក់ស្មើគ្នា។ និទ្ទេស៖ ${c.cut.map((t,i)=>LET[i]+' ≥ '+t+'%').join(', ')}។`;
}

/* ---------- ទំព័រដើម ---------- */
const open_=x=>{view=x;ss('view',x);render();scrollTo(0,0)};
let hhtml='';
function home(c){
  const n=studs.size,girls=[...studs.values()].filter(s=>s.sex==='ស').length,now=new Date(),iso=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(x=>String(x).padStart(2,'0')).join('-'),d=dayText(iso,'');
  const P=periods(c).filter(p=>!/^(s[12]|year)$/.test(p[0])),p=[...P].reverse().find(p=>has(c,p[0])),y=p?ranking(c,p[0])[0]:[],pass=y.filter(r=>r.g<5).length;
  const ic=q=>document.querySelector('#side '+q+' svg').outerHTML;
  const go=[['data-go="info"','[data-v=info]','តារាងព័ត៌មាន'],['data-go="in"','[data-v=in]','បញ្ចូលពិន្ទុ'],['data-go="out"','[data-v=out]','លទ្ធផល និងចំណាត់ថ្នាក់'],['data-do="m-add"','#m-add','បន្ថែមសិស្ស'],['data-do="cset"','#cset','កំណត់ថ្នាក់'],['data-do="m-new"','#m-new','បង្កើតថ្នាក់ថ្មី']];
  const sm=p?(c.s2.some(m=>m.id===p[0])||p[0]==='x2'?2:1):1,K=[...c['s'+sm].map(m=>[m.id,'ខែ'+m.n.replace(/^ខែ/,'')]),['x'+sm,'ប្រឡងឆមាស']];
  const t=`<div class="hero"><div class="disc">${document.querySelector('#side .brand svg').outerHTML}</div><div><h2>សូមគោរពស្វាគមន៍${c.info.teacher?' '+e(c.info.teacher):''}</h2><p>${e(d.l)}</p><p>${e(d.s)}</p><p>ថ្នាក់ ${e(c.name)} · ${e(c.subject)} · ឆ្នាំសិក្សា ${e(c.year)}</p></div></div>
  <div class="nums"><div><b>${loadedStuds?n:'…'}</b><span>សិស្សសរុប</span><small>ស្រី ${girls} នាក់</small></div><div><b>${p?f(mean(y.map(r=>r.v))):'–'}</b><span>មធ្យមភាគថ្នាក់</span><small>${p?e(p[1]):'មិនទាន់មានពិន្ទុ'}</small></div><div><b>${p?pass:'–'}</b><span>ជាប់មធ្យមភាគ</span><small>${p?'ក្នុងចំណោម '+y.length+' នាក់':'មិនទាន់មានពិន្ទុ'}</small></div><div><b>${p?n-y.length:'–'}</b><span>នៅខ្វះពិន្ទុ</span><small>${p?e(p[1]):'មិនទាន់មានពិន្ទុ'}</small></div></div>
  <div class="go">${go.map(g=>`<button ${g[0]}><i>${ic(g[1])}</i>${g[2]}</button>`).join('')}</div>
  <div class="duo"><section><h3>ការបញ្ចូលពិន្ទុ ឆមាសទី${'១២'[sm-1]}</h3>${K.map(k=>{const m=[...studs.values()].filter(s=>val(s,k[0])!=null).length;return`<button class="pr" data-go="in" data-sem="${sm}"><span>${e(k[1])}</span><u><i style="width:${n?m/n*100:0}%"></i></u><span>${m}/${n}</span></button>`}).join('')}</section>
  <section><h3>សិស្សពូកែ${p?' '+e(p[1]):''}</h3>${p?`<ol class="top5">${y.slice(0,5).map(r=>`<li><b>${r.k}</b><button data-who="${e(r.s.id)}">${e(r.s.name)}</button><span>${f(r.v)}</span></li>`).join('')}</ol>`:'<p>បញ្ចូលពិន្ទុខែដំបូង នោះចំណាត់ថ្នាក់នឹងបង្ហាញនៅទីនេះ។</p>'}</section></div>`;
  if(t!==hhtml){hhtml=t;$('v-home').innerHTML=t}
}
/* ---------- ពណ៌ភ្លឺ / ងងឹត ---------- */
const R=document.documentElement,sys=matchMedia('(prefers-color-scheme: dark)');
const themed=()=>{const t=R.dataset.theme||(sys.matches?'dark':'light');for(const b of document.querySelectorAll('.theme button'))b.setAttribute('aria-pressed',b.dataset.t===t)};
document.addEventListener('click',v=>{const t=v.target.closest('.theme button')?.dataset.t;if(t){R.dataset.theme=t;ls('theme',t)}});
new MutationObserver(themed).observe(R,{attributes:true,attributeFilter:['data-theme']});sys.addEventListener('change',themed);themed();

/* ---------- តារាងបំពេញព័ត៌មាន ---------- */
const FORM=[['teacher','ឈ្មោះគ្រូបន្ទុកថ្នាក់','អូ បូរាណ'],['school','ឈ្មោះសាលារៀន','វិទ្យាល័យ…'],['@name','ឈ្មោះថ្នាក់រៀន','១១A'],['code','លេខកូដសាលា',''],['@year','ឆ្នាំសិក្សា','២០២៦-២០២៧'],['province','ខេត្ត','កណ្ដាល'],['district','ស្រុក',''],['commune','ឃុំ',''],['phone','លេខទូរស័ព្ទ',''],['spec','ឯកទេស','គណិតវិទ្យា'],['teach','ថ្នាក់បង្រៀន','១០A ១១B'],['start','ថ្ងៃចូលរៀន','','date'],['end','ថ្ងៃបញ្ចប់','','date']];
const PFORM=[['principal','ឈ្មោះនាយកសាលា','សុខ សុភា'],['ptitle','តួនាទី','នាយកសាលា']];
const YEAR=['មករា','កុម្ភៈ','មីនា','មេសា','ឧសភា','មិថុនា','កក្កដា','សីហា','កញ្ញា','តុលា','វិច្ឆិកា','ធ្នូ'];
const kh=n=>String(n).replace(/\d/g,d=>String.fromCharCode(0x17E0+ +d));
function dayText(iso,place){
  const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(iso);if(!m)return null;const[y,o,d]=[+m[1],+m[2],+m[3]];
  const s=(place?place+', ':'')+`ថ្ងៃទី${kh(String(d).padStart(2,'0'))} ខែ${YEAR[o-1]} ឆ្នាំ${kh(y)}`;
  let l='';try{const k=window.momentkh.fromGregorian(y,o,d).khmer;l=`ថ្ងៃ${k.dayOfWeekName} ${kh(k.day)}${k.moonPhaseName} ខែ${k.monthName} ឆ្នាំ${k.animalYearName} ${k.sakName} ព.ស.${kh(k.beYear)}`}catch{}
  return{d:iso,l,s};
}
let isig='';
function info(c){
  const s=JSON.stringify([cid,c.s1.map(m=>m.id),c.s2.map(m=>m.id)]);
  if(s!==isig){
    isig=s;
    $('i-form').innerHTML=FORM.map(([k,n,p,t])=>`<label class="f">${n}<input id="i-${k.replace('@','c-')}" data-i="${k}" type="${t||'text'}" maxlength="120" placeholder="${p?'ឧ. '+p:''}"></label>`).join('');
    const dates=k=>`<div class="d"><label>ចន្ទគតិ<input data-d="${e(k)}" data-f="l" maxlength="160"></label><label>សុរិយគតិ<input data-d="${e(k)}" data-f="s" maxlength="160"></label></div>`;
    const pick=(k,n)=>`<input type="date" data-d="${e(k)}" data-f="d" aria-label="ជ្រើសថ្ងៃ ${e(n)}">`;
    $('i-months').innerHTML=[1,2].map(n=>`<div class="term t${n}"><b>ឆមាសទី${'១២'[n-1]}</b><div>${c['s'+n].map(m=>`<div class="mo"><div class="l"><div><input data-m="${e(m.id)}" maxlength="30" aria-label="ឈ្មោះខែ"><button class="del" data-rm="${e(m.id)}" aria-label="ដកខែ ${e(m.n)}">✕</button></div>${pick(m.id,m.n)}</div>${dates(m.id)}</div>`).join('')}<button class="more" data-more="${n}">+ បន្ថែមខែ</button><div class="mo" style="border-bottom:0;border-top:1px solid var(--rule)"><div class="l"><strong>ប្រឡង និងលទ្ធផលឆមាសទី${'១២'[n-1]}</strong>${pick('x'+n,'ឆមាស')}</div>${dates('x'+n)}</div></div></div>`).join('');
    $('p-form').innerHTML=PFORM.map(([k,n,p])=>`<label class="f">${n}<input id="i-${k}" data-i="${k}" maxlength="120" placeholder="ឧ. ${p}"></label>`).join('');
    $('p-months').innerHTML='<button class="copyd" id="p-copy">ចម្លងថ្ងៃពីគ្រូបន្ទុកថ្នាក់ទៅកន្លែងទទេ</button>'+[1,2].map(n=>`<div class="term t${n}"><b>ឆមាសទី${'១២'[n-1]}</b><div>${[...c['s'+n].map(m=>m.id),'x'+n].map(k=>`<div class="mo"><div class="l"><strong data-n="${e(k)}"></strong>${pick('p_'+k,'សម្រាប់នាយកសាលា')}</div>${dates('p_'+k)}</div>`).join('')}</div></div>`).join('');
  }
  const set=(i,v)=>{if(i!==document.activeElement&&!i.classList.contains('bad')&&i.value!==(v||''))i.value=v||''};
  for(const b of $('p-months').querySelectorAll('[data-n]')){const k=b.dataset.n,m=[...c.s1,...c.s2].find(m=>m.id===k);b.textContent=m?'ខែ'+m.n.replace(/^ខែ/,''):'ប្រឡង និងលទ្ធផលឆមាសទី'+'១២'[k[1]-1]}
  for(const i of $('v-info').querySelectorAll('[data-i]')){const k=i.dataset.i;set(i,k[0]==='@'?c[k.slice(1)]:c.info[k])}
  for(const i of $('v-info').querySelectorAll('[data-m],[data-d]'))set(i,i.dataset.m?[...c.s1,...c.s2].find(m=>m.id===i.dataset.m)?.n:c.dates[i.dataset.d]?.[i.dataset.f]);
}
let it,ijob=null;
const icommit=()=>{clearTimeout(it);const j=ijob;ijob=null;j?.()};
function iedit(i,now){
  const id=cid,v=i.value.trim(),D=i.dataset,c0=C();
  const must=D.m||D.i?.[0]==='@'&&D.i!=='@year';i.classList.toggle('bad',!!must&&!v);if(must&&!v){clearTimeout(it);ijob=null;if(now)toast('ឈ្មោះមិនអាចទទេបានទេ');return}
  if(ijob&&ijob.el!==i)icommit();
  ijob=()=>{const c=classes.get(id);if(!c)return;let o;
    if(D.i)o=D.i[0]==='@'?{...c,[D.i.slice(1)]:v}:{...c,info:{...c.info,[D.i]:v}};
    else if(D.m){const f=a=>a.map(m=>m.id===D.m?{...m,n:v}:m);o={...c,s1:f(c.s1),s2:f(c.s2)}}
    else{const old=c.dates[D.d]||{};o={...c,dates:{...c.dates,[D.d]:D.f==='d'?(dayText(v,c.info.commune)||{...old,d:''}):{...old,[D.f]:v}}}}
    if(JSON.stringify(o)!==JSON.stringify(c)){saveC(o);render()}};
  ijob.el=i;clearTimeout(it);now?icommit():it=setTimeout(icommit,700);
}
function copyDates(){
  icommit();const c=C(),dates={...c.dates};let n=0;
  for(const k of [...c.s1,...c.s2].map(m=>m.id).concat('x1','x2')){const a=dates[k],b=dates['p_'+k];if((a?.l||a?.s)&&!(b?.l||b?.s)){dates['p_'+k]={...a};n++}}
  if(n){saveC({...c,dates});render()}toast(n?`បានចម្លងថ្ងៃ ${n} កន្លែង`:'គ្មានថ្ងៃត្រូវចម្លងទេ');
}
async function dropMonth(id){
  icommit();const c=C();if(!loadedStuds)return toast('សូមរង់ចាំបញ្ជីសិស្សបើករួចសិន។');
  const n=c.s1.some(m=>m.id===id)?'s1':'s2',m=c[n].find(m=>m.id===id),all=[...studs.values()].filter(s=>val(s,id)!=null);
  if(c[n].length<2)return toast('ឆមាសនីមួយៗត្រូវមានយ៉ាងតិចមួយខែ');
  const d=c.dates[id]?.l||c.dates[id]?.s?c.dates[id]:c.dates['p_'+id];
  if((all.length||d?.l||d?.s)&&!await ask(all.length?`ខែ${m.n} មានពិន្ទុសិស្ស ${all.length} នាក់។ ដកចេញ នឹងលុបពិន្ទុខែនោះ។`:`ដកខែ${m.n} និងកាលបរិច្ឆេទរបស់វា?`,'ដកចេញ'))return;
  const now=C();if(!now||now.id!==c.id)return;
  if(all.length)setScores(all.map(s=>[s.id,id,null]));
  const dates={...now.dates};delete dates[id];delete dates['p_'+id];saveC({...now,[n]:now[n].filter(m=>m.id!==id),dates});undo=[];sig='';render();
}
function addMonth(n){
  icommit();const c=C(),k='s'+n,at=YEAR.indexOf(c[k].at(-1).n.replace(/^ខែ/,'')),used=new Set([...c.s1,...c.s2].map(m=>m.n));
  const first=YEAR.indexOf(c[k][0].n.replace(/^ខែ/,'')),free=i=>!used.has(YEAR[(i+12)%12])&&YEAR[(i+12)%12];
  let name=(at>=0&&free(at+1))||(first>=0&&free(first-1))||YEAR.find(t=>!used.has(t))||'ខែថ្មី';
  const id='m'+uid();saveC({...c,[k]:[...c[k],{id,n:name}]});sig='';render();
  const i=$('i-months').querySelector(`[data-m="${id}"]`);i.focus();i.select();toast(`បានបន្ថែមខែ${name.replace(/^ខែ/,'')} ក្នុងឆមាសទី${'១២'[n-1]}`);
}

/* ---------- ទិន្នន័យ ---------- */
function pick(id){
  icommit();isig='';
  off?.();off=null;cid=id;ls('cid',id);studs=new Map();loadedStuds=!db;per=null;undo=[];sig='';$('find').value='';
  if(!db){studs=mem.get(id)||new Map();mem.set(id,studs)}
  else{
    const t=setTimeout(()=>{if(cid===id&&!loadedStuds)toast('មិនទាន់ទាក់ទងកន្លែងផ្ទុកបានទេ។ កំពុងព្យាយាម…')},10000);
    const un=db.collection(cp(id)+'/students').onSnapshot(q=>{
      if(cid!==id)return;
      const m=new Map();
      for(const d of q.docs){const x=over(sp(id,d.id),d.data());if(x)m.set(d.id,norm(x,d.id))}
      for(const[p,o]of[...flying,...Q])if(o.op==='set'&&p.startsWith(cp(id)+'/students/')){const k=p.split('/')[3];if(!m.has(k)){const x=over(p,null);if(x)m.set(k,norm(x,k))}}
      studs=m;if(!q.metadata.fromCache||m.size){if(!loadedStuds)sig='';loadedStuds=true;clearTimeout(t)}
      render();
    },x=>{clearTimeout(t);why(x);toast('បើកបញ្ជីសិស្សមិនបាន។ សូមបើកទំព័រឡើងវិញ។')});
    off=()=>{clearTimeout(t);un()};
  }
  render();
}
const mem=new Map();
const norm=(x,id)=>({id,no:+x.no||0,name:String(x.name??''),sex:x.sex==='ស'?'ស':x.sex==='ប'?'ប':'',scores:x.scores&&typeof x.scores==='object'?x.scores:{}});
function normC(x,id){const b=blank(),ms=(a,d)=>Array.isArray(a)&&a.length?a.map(m=>({id:String(m.id).replace(/[^\w-]/g,''),n:String(m.n)})):d;
  return{id,name:String(x.name||'ថ្នាក់'),subject:String(x.subject||''),year:String(x.year||''),max:+x.max>0?+x.max:100,w:x.w>=0&&x.w<=100?+x.w:50,cut:Array.isArray(x.cut)&&x.cut.length===5?x.cut.map(Number):b.cut,s1:ms(x.s1,b.s1),s2:ms(x.s2,b.s2),t:+x.t||0,sample:!!x.sample,info:strs(x.info),dates:Object.fromEntries(Object.entries(x.dates&&typeof x.dates==='object'?x.dates:{}).map(([k,v])=>[k,strs(v)]))}}
function strs(o){return Object.fromEntries(Object.entries(o&&typeof o==='object'?o:{}).filter(([,v])=>typeof v==='string'))}
const body=({id,...o})=>o;
const saveC=c=>{classes.set(c.id,c);put(cp(c.id),'set',body(c))};
const saveS=(s,c=cid)=>{const m=c===cid?studs:mem.get(c);m?.set(s.id,s);put(sp(c,s.id),'set',body(s))};
function setScores(ch){ // ch: [[sid,key,value]]
  const by={};
  for(const[s,k,v]of ch){const o=studs.get(s);if(!o)continue;studs.set(s,{...o,scores:{...o.scores,[k]:v}});(by[s]??={})[k]=v}
  for(const s in by)put(sp(cid,s),'update',{scores:by[s]});
}
const remember=fn=>{undo.push(fn);if(undo.length>100)undo.shift();$('undo').disabled=false};

/* ---------- ប្រអប់ ---------- */
let tt;
function toast(t,label,fn){const o=$('toast');o.textContent=t;if(label){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{o.hidden=true;fn()};o.append(b)}o.hidden=false;clearTimeout(tt);tt=setTimeout(()=>o.hidden=true,label?8000:4500)}
function ask(t,ok){return new Promise(r=>{$('askt').textContent=t;$('ask1').textContent=ok;const d=$('askd');let v=false;$('ask1').onclick=()=>{v=true;d.close()};$('ask0').onclick=()=>d.close();d.onclose=()=>r(v);d.showModal()})}
const dlg=$('dlg');
function open(html){dlg.innerHTML=html;if(!dlg.open)dlg.showModal();dlg.scrollTop=0;for(const b of dlg.querySelectorAll('[data-x]'))b.onclick=()=>dlg.close()}
dlg.addEventListener('close',()=>{form=null});

function classDlg(id,draft){
  const src=draft||(id?structuredClone(classes.get(id)):{...blank(),from:''});
  form={k:'class',id};
  const row=m=>`<div class="m" data-id="${e(m.id)}"><input value="${e(m.n)}" aria-label="ឈ្មោះខែ"><button type="button" data-rm aria-label="ដកខែ ${e(m.n)}">✕</button></div>`;
  const ms=n=>`<fieldset><legend>ខែក្នុងឆមាសទី${'១២'[n-1]}</legend><div id="ms${n}">${src['s'+n].map(row).join('')}</div><button type="button" data-am="${n}" style="margin-top:6px">បន្ថែមខែ</button></fieldset>`;
  open(`<form id="cf"><h2 id="dh">${id?'កំណត់ថ្នាក់':'បង្កើតថ្នាក់'}</h2><div class="two">
  <label>ឈ្មោះថ្នាក់<input id="c-name" required maxlength="40" placeholder="ឧ. ១១A" value="${e(src.name)}"></label>
  <label>មុខវិជ្ជា<input id="c-sub" maxlength="60" value="${e(src.subject)}"></label>
  <label>ឆ្នាំសិក្សា<input id="c-year" maxlength="20" value="${e(src.year)}"></label>
  <label>ពិន្ទុអតិបរមា<input id="c-max" inputmode="decimal" value="${e(src.max)}"></label>
  <label>ទម្ងន់ប្រឡងឆមាស (%)<input id="c-w" inputmode="decimal" value="${e(src.w)}"></label>
  ${!id&&classes.size?`<label>ចម្លងបញ្ជីសិស្សពី<select id="c-from"><option value="">មិនចម្លង</option>${order().map(c=>`<option value="${e(c.id)}">${e(c.name)}</option>`).join('')}</select></label>`:''}</div>
  <div class="two">${ms(1)}${ms(2)}</div>
  <fieldset><legend>និទ្ទេសចាប់ពី (%)</legend><div class="five">${src.cut.map((t,i)=>`<label>${LET[i]}<input id="c-g${i}" inputmode="decimal" value="${e(t)}"></label>`).join('')}</div></fieldset>
  <p class="err" id="cerr" role="alert"></p>
  <div class="row end">${id?'<button type="button" class="del" id="cdel">លុបថ្នាក់</button>':''}<button type="button" data-x>បោះបង់</button><button class="main">រក្សាទុក</button></div></form>`);
  if(src.from&&$('c-from'))$('c-from').value=src.from;
  const read=()=>{const mm=n=>[...$('ms'+n).children].map(d=>({id:d.dataset.id,n:d.firstElementChild.value.trim()}));
    return{name:$('c-name').value.trim(),subject:$('c-sub').value.trim(),year:$('c-year').value.trim(),max:num($('c-max').value),w:num($('c-w').value),cut:[0,1,2,3,4].map(i=>num($('c-g'+i).value)),s1:mm(1),s2:mm(2),from:$('c-from')?.value||''}};
  form.read=()=>{const o=read();o.max=$('c-max').value;o.w=$('c-w').value;o.cut=[0,1,2,3,4].map(i=>$('c-g'+i).value);return o};
  $('cf').onclick=v=>{const b=v.target.closest('button');if(!b)return;
    if(b.dataset.rm!==undefined)b.parentElement.remove();
    if(b.dataset.am){$('ms'+b.dataset.am).insertAdjacentHTML('beforeend',row({id:'m'+uid(),n:''}));$('ms'+b.dataset.am).lastElementChild.firstElementChild.focus()}};
  $('cf').onsubmit=async v=>{v.preventDefault();const o=read(),bad=t=>$('cerr').textContent=t,from=o.from;delete o.from;
    if(!o.name)return bad('សូមបញ្ចូលឈ្មោះថ្នាក់។');
    if(!(o.max>0))return bad('ពិន្ទុអតិបរមាត្រូវជាលេខធំជាង 0។');
    if(o.w==null||!(o.w>=0&&o.w<=100))return bad('ទម្ងន់ប្រឡងត្រូវនៅចន្លោះ 0 និង 100។');
    if(!o.s1.length||!o.s2.length||[...o.s1,...o.s2].some(m=>!m.n))return bad('ឆមាសនីមួយៗត្រូវមានយ៉ាងតិចមួយខែ ហើយខែនីមួយៗត្រូវមានឈ្មោះ។');
    if(o.cut.some((t,i)=>t==null||!(t>=0&&t<=100)||(i&&t>=o.cut[i-1])))return bad('កម្រិតនិទ្ទេសត្រូវថយចុះពី A ទៅ E ក្នុងចន្លោះ 0–100។');
    if(id){
      if(!loadedStuds)return bad('សូមរង់ចាំបញ្ជីសិស្សបើករួចសិន។');
      const keep=new Set([...o.s1,...o.s2].map(m=>m.id)),old=classes.get(id),all=[...studs.values()];
      const live=[...keep,'x1','x2'];
      if(all.some(s=>live.some(k=>val(s,k)>o.max)))return bad('មានពិន្ទុខ្លះលើសពិន្ទុអតិបរមាថ្មី។');
      const gone=[...old.s1,...old.s2].filter(m=>!keep.has(m.id)&&all.some(s=>val(s,m.id)!=null));
      if(gone.length&&!await ask(`ខែ ${gone.map(m=>m.n).join(', ')} មានពិន្ទុរួចហើយ។ ដកចេញ នឹងលុបពិន្ទុខែនោះ។`,'ដកចេញ'))return;
      if(gone.length)setScores(all.flatMap(s=>gone.filter(m=>val(s,m.id)!=null).map(m=>[s.id,m.id,null])));
      saveC({...old,...o});undo=[];sig='';dlg.close();render();
    }else{
      let copy=[];
      if(from)try{copy=from===cid&&loadedStuds?[...studs.values()]:db?(await db.collection(cp(from)+'/students').get()).docs.map(d=>norm(d.data(),d.id)):[...(mem.get(from)||new Map()).values()]}catch{return bad('ចម្លងបញ្ជីសិស្សមិនបាន។ សូមព្យាយាមម្ដងទៀត។')}
      const n=uid(),pa=classes.get(from)||C();saveC({...o,id:n,t:Date.now(),sample:false,info:{...pa?.info},dates:from?{...pa?.dates}:{}});dlg.close();pick(n);
      for(const s of copy)saveS({id:uid(),no:s.no,name:s.name,sex:s.sex,scores:{}});
      render();
    }};
  if(id)$('cdel').onclick=async()=>{
    if(!await ask(`លុបថ្នាក់ «${classes.get(id).name}» រួមទាំងសិស្ស និងពិន្ទុទាំងអស់? ការលុបនេះយកមកវិញមិនបានទេ។`,'លុបថ្នាក់'))return;
    let ids=[...studs.keys()];
    if(db)try{ids=(await db.collection(cp(id)+'/students').get()).docs.map(d=>d.id)}catch{return $('cerr').textContent='លុបមិនបាន។ សូមព្យាយាមម្ដងទៀត។'}
    off?.();off=null;for(const s of ids)put(sp(id,s),'delete');put(cp(id),'delete');
    classes.delete(id);mem.delete(id);studs=new Map();cid=null;dlg.close();render();
  };
}
const sexOf=t=>/^(ស|ស្រី|f|female)$/i.test(t)?'ស':/^(ប|ប្រុស|m|male)$/i.test(t)?'ប':null;
function parse(t){return t.split(/\r?\n/).map(l=>{
  if(/^\s*(ល\.?\s?រ|no\.?)[\t,;]/i.test(l))return{name:''};
  let sex='',p=l.split(/[\t,;]/).map(x=>x.trim()).filter(Boolean);
  p=p.filter(x=>{const s=sexOf(x);if(s){sex=s;return false}return true});
  if(p.length>1&&/^[\d០-៩.]+$/.test(p[0]))p.shift();
  let n=(p[0]||'').replace(/^[\d០-៩]+[.)។\s-]+/,'').trim();
  const m=!sex&&n.match(/^(.+)\s(\S+)$/),s=m&&sexOf(m[2]);if(s){sex=s;n=m[1].trim()}
  return{name:n.slice(0,80),sex}}).filter(s=>s.name&&!/^[\d០-៩.]+$/.test(s.name)&&!/^(ឈ្មោះ|ឈ្មោះសិស្ស|គោត្តនាម.*|name)$/i.test(s.name))}
function addDlg(t=''){
  form={k:'add',read:()=>$('a-t').value};
  open(`<form id="af"><h2 id="dh">បន្ថែមសិស្ស</h2><label>មួយជួរ ម្នាក់៖ ឈ្មោះ និងភេទ (ប ឬ ស)។ អាចបិទភ្ជាប់ពី Excel បាន។<textarea id="a-t" rows="10" placeholder="ចាន់ សុភា, ស&#10;គឹម វិចិត្រ, ប"></textarea></label><p class="note" id="a-n"></p><div class="row end"><button type="button" data-x>បោះបង់</button><button class="main" id="a-ok">បន្ថែម</button></div></form>`);
  const u=()=>{const p=parse($('a-t').value),x=p.filter(s=>!s.sex).length;$('a-n').textContent=p.length?`រកឃើញសិស្ស ${p.length} នាក់`+(x?` ក្នុងនោះ ${x} នាក់មិនទាន់មានភេទ`:''):'';$('a-ok').disabled=!p.length};
  $('a-t').value=t;$('a-t').oninput=u;u();$('a-t').focus();
  $('af').onsubmit=v=>{v.preventDefault();if(!loadedStuds)return toast('សូមរង់ចាំបញ្ជីសិស្សបើករួចសិន។');
    let n=Math.max(0,...[...studs.values()].map(s=>s.no));const p=parse($('a-t').value);
    for(const s of p)saveS({id:uid(),no:++n,...s,scores:{}});dlg.close();render();toast(`បានបន្ថែមសិស្ស ${p.length} នាក់`)};
}
function who(id){
  const c=C(),s=studs.get(id);if(!s)return;
  const P=periods(c).map(([k,n])=>{const v=pv(c,s,k),r=v==null?null:ranking(c,k)[0].find(r=>r.s.id===id);return{k,n,v,r,x:/^(s[12]|year)$/.test(k)}}).filter(p=>p.v!=null);
  form={k:'who'};
  open(`<form id="sf"><h2 id="dh">${e(s.name)}</h2>
  ${P.length?P.map(p=>`<div class="h${p.r.g===5?' low':''}${p.x?' x':''}" style="grid-template-columns:minmax(0,150px) minmax(0,1fr) 46px 74px"><span>${e(p.n)}</span><i style="width:${p.v/c.max*100}%"></i><b>${f(p.v)}</b><span>${LET[p.r.g]} · លេខ ${p.r.k}</span></div>`).join(''):'<p class="note">សិស្សនេះមិនទាន់មានពិន្ទុទេ។</p>'}
  <fieldset class="two"><label>ឈ្មោះ<input id="s-n" required maxlength="80" value="${e(s.name)}"></label><label>ភេទ<select id="s-x"><option value="">មិនបញ្ជាក់</option><option value="ប">ប្រុស</option><option value="ស">ស្រី</option></select></label></fieldset>
  <div class="row end"><button type="button" class="del" id="s-d">លុបសិស្ស</button>${P.length?'<button type="button" id="s-c">ចម្លងរបាយការណ៍</button>':''}<button type="button" data-x>បិទ</button><button class="main">រក្សាទុក</button></div></form>`);
  $('s-x').value=s.sex;
  if(P.length)$('s-c').onclick=()=>clip(`${s.name}\nថ្នាក់ ${c.name} · ${c.subject} · ${c.year}\n`+P.map(p=>`${p.n}៖ ${f(p.v)}/${c.max} និទ្ទេស ${LET[p.r.g]} ចំណាត់ថ្នាក់ ${p.r.k}/${ranking(c,p.k)[0].length}`).join('\n'));
  $('sf').onsubmit=v=>{v.preventDefault();const n=$('s-n').value.trim(),x=$('s-x').value;if(!n)return;if(n!==s.name||x!==s.sex){const cur=studs.get(id);if(cur){studs.set(id,{...cur,name:n,sex:x});put(sp(cid,id),'update',{name:n,sex:x})}}dlg.close();render()};
  $('s-d').onclick=()=>{const cur=studs.get(id),k=cid;dlg.close();studs.delete(id);put(sp(k,id),'delete');render();toast(`បានលុប ${s.name}`,'យកមកវិញ',()=>{if(cid===k||db)saveS(cur,k);render()})};
}
async function clip(t){try{await navigator.clipboard.writeText(t);toast('បានចម្លង')}catch{toast('ចម្លងមិនបានក្នុងកម្មវិធីរុករកនេះទេ')}}
function rows(){const c=C(),[y,n]=ranking(c,per);return[['ចំណាត់ថ្នាក់','ឈ្មោះសិស្ស','ភេទ','ពិន្ទុ','និទ្ទេស','មូលវិចារ'],...[...y,...n].map(r=>[r.k??'',r.s.name,r.s.sex,r.v??'',r.v==null?'':LET[r.g],r.v==null?'ខ្វះពិន្ទុ':LAB[r.g]])].map(r=>r.map(x=>/^[=+\-@]/.test(x)?"'"+x:x))}

/* ---------- ព្រឹត្តិការណ៍ ---------- */
$('v-info').addEventListener('input',v=>{const i=v.target;if(i.dataset.f!=='d')iedit(i,false)});
$('v-info').addEventListener('change',v=>iedit(v.target,true));
$('v-info').addEventListener('click',v=>{const b=v.target.closest('button');if(b?.id==='p-copy')copyDates();if(b?.dataset.rm)dropMonth(b.dataset.rm);if(b?.dataset.more)addMonth(+b.dataset.more)});
addEventListener('pagehide',()=>{icommit();flush()});
const menu=o=>{if($('app').classList.contains('open')===o)return;$('app').classList.toggle('open',o);$('burger').setAttribute('aria-expanded',o);(o?$('views').querySelector('button:enabled')||$('m-new'):$('burger')).focus()};
$('tabs').onclick=v=>{const b=v.target.closest('button');if(b){menu(false);if(b.dataset.c!==cid)pick(b.dataset.c)}};
$('m-new').onclick=()=>{menu(false);classDlg()};$('m-add').onclick=()=>{menu(false);addDlg()};$('burger').onclick=()=>menu(true);$('scrim').onclick=()=>menu(false);
addEventListener('keydown',v=>{if(v.key==='Escape')menu(false)});
$('v-home').addEventListener('click',v=>{const b=v.target.closest('button');if(!b)return;if(b.dataset.sem){sem=+b.dataset.sem;ls('sem',sem)}if(b.dataset.go)open_(b.dataset.go);if(b.dataset.do)$(b.dataset.do).click()});
$('views').onclick=v=>{const x=v.target.closest('button')?.dataset.v;if(x){menu(false);open_(x)}};
$('sems').onclick=v=>{const x=v.target.dataset.s;if(x){sem=+x;ls('sem',x);render()}};
$('find').oninput=filter;
$('sort').onchange=()=>{sort=$('sort').value;ls('sort',sort);render()};
$('per').onchange=()=>{per=$('per').value;out(C())};
$('add').onclick=()=>addDlg();$('cset').onclick=()=>{menu(false);classDlg(cid)};$('e-new').onclick=()=>classDlg();$('e-demo').onclick=demo;
$('undo').onclick=()=>{undo.pop()?.();render()};
$('copy').onclick=()=>clip(rows().map(r=>r.join('\t')).join('\n'));
$('csv').onclick=async()=>{const c=C(),n=periods(c).find(p=>p[0]===per)[1];
  try{await dl.save({filename:`${c.name} ${n}.csv`.replace(/[\\/:*?"<>|]/g,'-'),data:new Blob(['\ufeff'+rows().map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\r\n')],{type:'text/csv'})})}catch{toast('មិនបានទាញយកឯកសារទេ')}};
document.addEventListener('click',v=>{const b=v.target.closest('[data-who]');if(b)who(b.dataset.who)});
const G=$('grid'),at=i=>[i.closest('tr').dataset.s,i.dataset.k];
let was=null;
G.addEventListener('focusin',v=>{if(v.target.matches('input')){was=val(studs.get(at(v.target)[0]),v.target.dataset.k);v.target.select()}});
const good=(v,c)=>v===null||(v>=0&&v<=c.max);
G.addEventListener('input',v=>{const i=v.target,c=C(),x=num(i.value),ok=good(x,c);i.classList.toggle('bad',!ok);i.setAttribute('aria-invalid',!ok);if(ok){setScores([[...at(i),x]]);grid(c)}});
G.addEventListener('change',v=>{const i=v.target,[s,k]=at(i),old=was;
  if(i.classList.contains('bad'))return toast(`«${i.value}» មិនទាន់រក្សាទុកទេ។ ពិន្ទុត្រូវនៅចន្លោះ 0 និង ${C().max}។`);
  const now=val(studs.get(s),k);if(now!==old){remember(()=>{i.classList.remove('bad');setScores([[s,k,old]])});was=now}});
G.addEventListener('keydown',v=>{const i=v.target;if(!i.matches('input'))return;
  const d={Enter:v.shiftKey?-1:1,ArrowDown:1,ArrowUp:-1}[v.key];
  if(d){v.preventDefault();let t=i.closest('tr');do t=d>0?t.nextElementSibling:t.previousElementSibling;while(t&&t.hidden);t?t.querySelector(`[data-k="${i.dataset.k}"]`).focus():i.blur()}
  const a=i.selectionStart===i.selectionEnd,all=i.selectionEnd-i.selectionStart===i.value.length;
  const h=v.key==='ArrowRight'&&(all||a&&i.selectionEnd===i.value.length)?1:v.key==='ArrowLeft'&&(all||a&&!i.selectionStart)?-1:0;
  if(h){const r=[...i.closest('tr').querySelectorAll('input')],n=r[r.indexOf(i)+h];if(n){v.preventDefault();n.focus()}}});
G.addEventListener('paste',v=>{const i=v.target;if(!i.matches('input'))return;
  const t=v.clipboardData.getData('text').replace(/\r/g,'').replace(/\n$/,'');if(!/[\n\t]/.test(t))return;v.preventDefault();
  const c=C(),R=[...G.querySelectorAll('tr[data-s]')].filter(r=>!r.hidden),y=R.indexOf(i.closest('tr')),K=cols(c).map(k=>k[0]),x=K.indexOf(i.dataset.k),ch=[];let bad=0;
  t.split('\n').forEach((l,a)=>l.split('\t').forEach((q,b)=>{if(!R[y+a]||!K[x+b])return;const n=num(q);if(!good(n,c))return bad++;ch.push([R[y+a].dataset.s,K[x+b],n])}));
  const old=ch.map(([s,k])=>[s,k,val(studs.get(s),k)]);setScores(ch);remember(()=>setScores(old));i.blur();render();
  toast(`បានបិទភ្ជាប់ ${ch.length} ពិន្ទុ`+(bad?`។ ${bad} មិនត្រឹមត្រូវ ត្រូវបានរំលង។`:''))});

function demo(){
  const N='កែវ សុភា ស|ខៀវ ចន្ថា ស|គង់ វិសាល ប|គឹម សុខា ប|ចាន់ ម៉ាលីស ស|ជា រតនៈ ប|ឈឹម ស្រីពៅ ស|ទូច បញ្ញា ប|ទេព សុជាតា ស|នួន សំណាង ប|ប៊ុន ធីតា ស|ផល្លី ដារ៉ា ប|ពេជ្រ មករា ប|មាស កល្យាណ ស|យឹម វុទ្ធី ប|រស់ ចន្ទ្រា ស|លី ហុង ប|សេង សុវណ្ណ ប|សោម បុប្ផា ស|ហេង ពិសិដ្ឋ ប'.split('|'),B=[88,72,64,91,79,55,83,46,76,68,94,59,71,85,42,66,78,52,81,70];
  const n=uid();saveC({...blank(),id:n,name:'១១A គំរូ',t:Date.now(),sample:true,info:{},dates:{}});pick(n);loadedStuds=true;
  N.forEach((t,i)=>{const sc={};['a0','a1','a2','a3','x1'].forEach((k,j)=>sc[k]=Math.max(20,Math.min(100,B[i]+((i*7+j*11)%13)-6)));const p=t.split(' ');saveS({id:uid()+i,no:i+1,name:p[0]+' '+p[1],sex:p[2],scores:sc})});
  sem=1;sig='';render();
}

/* ---------- ចាប់ផ្ដើម ---------- */
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({per,d:form?.read?{k:form.k,id:form.id,v:form.read()}:null}));
let draft=null;
const restore=()=>{if(!draft||!ready)return;const d=draft;draft=null;if(d.k==='add'&&C())addDlg(d.v);if(d.k==='class'&&(!d.id||classes.has(d.id)))classDlg(d.id,d.v)};
const take=d=>{if(d?.d){draft=d.d;restore()}if(d?.per&&!per)per=d.per};
hot?.ready?hot.ready(take):take(hot?.data);
const slow=setTimeout(()=>{if(!ready)$('load').textContent='មិនទាន់ទាក់ទងកន្លែងផ្ទុកបានទេ។ កំពុងព្យាយាមបន្ត…'},10000);
(async()=>{
  const use=async n=>{try{return await window.claude?.use(n)??null}catch{return null}};
  use('downloads').then(d=>{dl=d;$('csv').hidden=!d});
  db=await use('db');
  if(!db){clearTimeout(slow);ready=true;render();restore();return}
  db.collection('classes').onSnapshot(q=>{
    const m=new Map();
    for(const d of q.docs){const x=over(cp(d.id),d.data());if(x)m.set(d.id,normC(x,d.id))}
    for(const[p,o]of[...flying,...Q])if(o.op==='set'&&p.split('/').length===2){const k=p.split('/')[1];if(!m.has(k))m.set(k,normC(o.data,k))}
    classes=m;
    if(!ready){if(q.metadata.fromCache&&!m.size)return;ready=true;clearTimeout(slow);if(m.has(cid))pick(cid);else render();restore()}
    else render();
  },x=>{clearTimeout(slow);if(!ready)$('load').textContent='បើកបញ្ជីពិន្ទុមិនបានទេ។ សូមបើកទំព័រឡើងវិញ។';else toast('ការតភ្ជាប់ត្រូវបានកាត់ផ្ដាច់។ សូមបើកទំព័រឡើងវិញ។')});
})();
}
