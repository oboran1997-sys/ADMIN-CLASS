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
  const db={local:true,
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
const SUBJ=[['kh','ភាសាខ្មែរ',75],['ma','គណិតវិទ្យា',125],['en','អង់គ្លេស',50],['pe','អប់រំកាយ',50],['ph','រូបវិទ្យា',75],['ch','គីមីវិទ្យា',75],['bi','ជីវវិទ្យា',75],['ea','ផែនដីវិទ្យា',50],['mo','សីលធម៌',50],['hi','ប្រវត្តិវិទ្យា',50],['ge','ភូមិវិទ្យា',50],['ic','ICT',50],['fr','ភាសាបារាំង',50]].map(([id,n,max])=>({id,n,max})),DIV=13.4;
const blank=()=>({subj:SUBJ.map(j=>({...j})),div:DIV,name:'',subject:'គណិតវិទ្យា',year:'២០២៦-២០២៧',max:100,w:50,cut:[90,80,70,60,50],
  s1:M1.map((n,i)=>({id:'a'+i,n})),s2:M2.map((n,i)=>({id:'b'+i,n}))});

let db=null,classes=new Map(),studs=new Map(),cid=null,view='in',sem=1,per=null,sort='no',off=null,ready=false,loadedStuds=false,undo=[],sig='',failed=false,dl=null,form=null;
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem('gb-'+k);localStorage.setItem('gb-'+k,v)}catch{return null}};
const ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem('gb-'+k);sessionStorage.setItem('gb-'+k,v)}catch{return null}}; // បើកថ្មី ចាប់ពីទំព័រដើម
cid=ls('cid');view=ss('view');view=view==='prof'?'docs':['info','docs','in','at','all','rk','rc','tb','hb','out','us'].includes(view)?view:'home';sem=ls('sem')==='2'?2:1;sort=ls('sort')==='az'?'az':'no';
const RES=['rk','rc','tb','hb','out']; // ទិដ្ឋភាពក្នុង «លទ្ធផលសិក្សា»
const C=()=>classes.get(cid);
const GB=()=>window.GB,lim=id=>!!GB()&&!GB().full(id); // lim = គ្រូតាមមុខវិជ្ជា៖ ឃើញតែមុខវិជ្ជាខ្លួន
const mine=c=>lim(c.id)?{...c,subj:c.subj.filter(j=>GB().subs(c.id).includes(j.id))}:c;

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
  const c=C(),L=!!c&&lim(c.id);if(view==='us'&&!GB())view='home';if(L)view='all';document.body.classList.toggle('lim',L);$('views').querySelector('[data-v=us]').hidden=!GB();
  if(!c&&GB()&&!GB().admin)$('empty').innerHTML='<div><h2>មិនទាន់មានថ្នាក់</h2><p>Admin មិនទាន់ចាត់តាំងថ្នាក់ ឬមុខវិជ្ជាឲ្យគណនីនេះទេ។ សូមទាក់ទង Admin រួចបើកទំព័រឡើងវិញ។</p></div>';
  $('empty').hidden=!!c;if(!c)document.body.classList.remove('home','soft');$('book').hidden=!c;
  $('tabs').innerHTML=c?order().map(k=>`<button data-c="${e(k.id)}" aria-pressed="${k.id===cid}">${e(k.name)}</button>`).join(''):'';
  for(const b of [...$('views').children,$('m-add'),$('cset')])b.disabled=!c;$('tabs').hidden=!c;
  status();if(!c)return;
  $('cname').innerHTML=e(c.name)+`<small>${e(c.subject)} · ឆ្នាំសិក្សា ${e(c.year)} · សិស្ស ${studs.size} នាក់ ស្រី ${[...studs.values()].filter(s=>s.sex==='ស').length}</small>`;
  $('demo').hidden=!c.sample;
  for(const b of $('views').children)b.setAttribute('aria-pressed',b.dataset.v===(RES.includes(view)?'res':view));
  $('v-res').hidden=!RES.includes(view);for(const b of $('o-tabs').children)b.setAttribute('aria-pressed',b.dataset.v===view);
  for(const b of $('sems').children)b.setAttribute('aria-pressed',+b.dataset.s===sem);
  $('v-in').className='t'+sem;$('v-home').hidden=view!=='home';$('v-docs').hidden=view!=='docs';$('v-all').hidden=view!=='all';$('v-rk').hidden=view!=='rk';$('v-hb').hidden=view!=='hb';$('v-at').hidden=view!=='at';$('v-rc').hidden=view!=='rc';$('v-us').hidden=view!=='us';$('v-tb').hidden=view!=='tb';document.body.classList.toggle('home',view==='home');document.body.classList.toggle('soft',view==='home'||view==='info'||view==='docs'||view==='all'||view==='rk'||view==='hb'||view==='at'||view==='rc'||view==='us'||view==='out'||view==='tb');$('v-info').hidden=view!=='info';$('v-in').hidden=view!=='in';$('v-out').hidden=view!=='out';$('sort').value=sort;$('undo').disabled=$('a-undo').disabled=$('t-undo').disabled=!undo.length;
  view==='home'?home(c):view==='in'?grid(c):view==='info'?info(c):view==='docs'?docs(c):view==='all'?allv(c):view==='rk'?rankv(c):view==='hb'?honorv(c):view==='at'?AT.draw(c):view==='rc'?RC.draw(c):view==='us'?UP.draw(c):view==='tb'?TB.draw(c):out(c);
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
const open_=x=>{if(x==='res')x=RES.includes(view)?view:RES.includes(ls('res'))?ls('res'):'rk';if(RES.includes(x))ls('res',x);if(x!==view)undo=[];view=x;ss('view',x);render();scrollTo(0,0)};
let hhtml='';
function home(c){
  const n=studs.size,girls=[...studs.values()].filter(s=>s.sex==='ស').length,now=new Date(),iso=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(x=>String(x).padStart(2,'0')).join('-'),d=dayText(iso,'');
  const P=periods(c).filter(p=>!/^(s[12]|year)$/.test(p[0])),p=[...P].reverse().find(p=>has(c,p[0])),y=p?ranking(c,p[0])[0]:[],pass=y.filter(r=>r.g<5).length;
  const ic=q=>document.querySelector('#side '+q+' svg').outerHTML;
  const go=[['data-go="info"','[data-v=info]','តារាងព័ត៌មាន'],['data-go="in"','[data-v=in]','បញ្ចូលពិន្ទុ'],['data-go="res"','[data-v=res]','លទ្ធផលសិក្សា'],['data-do="m-add"','#m-add','បន្ថែមសិស្ស'],['data-do="cset"','#cset','កំណត់ថ្នាក់'],['data-do="m-new"','#m-new','បង្កើតថ្នាក់ថ្មី']];
  const sm=p?(c.s2.some(m=>m.id===p[0])||p[0]==='x2'?2:1):1,K=[...c['s'+sm].map(m=>[m.id,'ខែ'+m.n.replace(/^ខែ/,'')]),['x'+sm,'ប្រឡងឆមាស']];
  const t=`<div class="hero"><div class="disc">${document.querySelector('#side .brand svg').outerHTML}</div><div><h2>សូមគោរពស្វាគមន៍${c.info.teacher?' '+e(c.info.teacher):''}</h2><p>${e(d.l)}</p><p>${e(d.s)}</p><p>ថ្នាក់ ${e(c.name)} · ${e(c.subject)} · ឆ្នាំសិក្សា ${e(c.year)}</p></div></div>
  <div class="nums"><div><b>${loadedStuds?n:'…'}</b><span>សិស្សសរុប</span><small>ស្រី ${girls} នាក់</small></div><div><b>${p?f(mean(y.map(r=>r.v))):'–'}</b><span>មធ្យមភាគថ្នាក់</span><small>${p?e(p[1]):'មិនទាន់មានពិន្ទុ'}</small></div><div><b>${p?pass:'–'}</b><span>ជាប់មធ្យមភាគ</span><small>${p?'ក្នុងចំណោម '+y.length+' នាក់':'មិនទាន់មានពិន្ទុ'}</small></div><div><b>${p?n-y.length:'–'}</b><span>នៅខ្វះពិន្ទុ</span><small>${p?e(p[1]):'មិនទាន់មានពិន្ទុ'}</small></div></div>
  <div class="go">${go.map(g=>`<button ${g[0]}><i>${ic(g[1])}</i>${g[2]}</button>`).join('')}</div>
  <div class="duo"><section><h3>ការបញ្ចូលពិន្ទុ ឆមាសទី${'១២'[sm-1]}</h3>${K.map(k=>{const m=[...studs.values()].filter(s=>val(s,k[0])!=null).length;return`<button class="pr" data-go="in" data-sem="${sm}"><span>${e(k[1])}</span><u><i style="width:${n?m/n*100:0}%"></i></u><span>${m}/${n}</span></button>`}).join('')}</section>
  <section><h3>សិស្សពូកែ${p?' '+e(p[1]):''}</h3>${p?`<ol class="top5">${y.slice(0,5).map(r=>`<li><b>${r.k}</b><button data-who="${e(r.s.id)}">${e(r.s.name)}</button><span>${f(r.v)}</span></li>`).join('')}</ol>`:'<p>បញ្ចូលពិន្ទុខែដំបូង នោះចំណាត់ថ្នាក់នឹងបង្ហាញនៅទីនេះ។</p>'}</section></div>`;
  if(t!==hhtml){hhtml=t;$('v-home').innerHTML=t}
}
/* ---------- បញ្ជីប្រវត្តិរូបសិស្ស ---------- */
// [កូនសោ, ក្រុម, ចំណងជើងរង, ទទឹងក្នុង A3 (mm)]
const PC=[['sid','អត្តលេខ','',11],['ln','គោត្តនាម និង នាម','អក្សរខ្មែរ',13],['fn','គោត្តនាម និង នាម','',18],['lln','គោត្តនាម និង នាម','អក្សរឡាតាំង',14],['lfn','គោត្តនាម និង នាម','',21],['sex','ភេទ','',7],['dob','ថ្ងៃខែឆ្នាំកំណើត','',17],
['bv','ទីកន្លែងកំណើត','ភូមិ',17],['bc','ទីកន្លែងកំណើត','ឃុំ',18],['bd','ទីកន្លែងកំណើត','ស្រុក',15],['bp','ទីកន្លែងកំណើត','ខេត្ត',15],
['fl','ព័ត៌មានឪពុក','គោត្តនាមនិងនាម',10],['ff','ព័ត៌មានឪពុក','',13],['fj','ព័ត៌មានឪពុក','មុខរបរ',13],['ml','ព័ត៌មានម្ដាយ','គោត្តនាមនិងនាម',10],['mf','ព័ត៌មានម្ដាយ','',13],['mj','ព័ត៌មានម្ដាយ','មុខរបរ',13],
['av','ទីលំនៅបច្ចុប្បន្ន','ភូមិ',17],['ac','ទីលំនៅបច្ចុប្បន្ន','ឃុំ',19],['ad','ទីលំនៅបច្ចុប្បន្ន','ស្រុក',17],['ap','ទីលំនៅបច្ចុប្បន្ន','ខេត្ត',15],['pf','លេខទូរស័ព្ទ','ឪពុក',18],['pm','លេខទូរស័ព្ទ','ម្ដាយ',18],
['ed','ប្រឡងសញ្ញាបត្រធម្យមសិក្សាបឋមភូមិ','សម័យប្រឡង',17],['ec','ប្រឡងសញ្ញាបត្រធម្យមសិក្សាបឋមភូមិ','មណ្ឌល',20],['er','ប្រឡងសញ្ញាបត្រធម្យមសិក្សាបឋមភូមិ','បន្ទប់',9],['es','ប្រឡងសញ្ញាបត្រធម្យមសិក្សាបឋមភូមិ','លេខតុ',9],['ex','អតីតសិស្ស','',11]];
const DAY=new Set(['dob','ed']);
const joined=i=>i>0&&!!PC[i]&&!PC[i][2]&&PC[i][1]===PC[i-1][1]; // ជួរឈរ «នាម» ដែលភ្ជាប់នឹងគោត្តនាម គ្មានបន្ទាត់កណ្ដាល
const LONG={ln:'គោត្តនាម',fn:'នាម',lln:'គោត្តនាម (ឡាតាំង)',lfn:'នាម (ឡាតាំង)',fl:'គោត្តនាម',ff:'នាម',ml:'គោត្តនាម',mf:'នាម'};
const pval=(s,k)=>{const p=s.p||{};if(k==='sex')return s.sex;if((k==='ln'||k==='fn')&&!p.ln&&!p.fn){const i=s.name.indexOf(' ');return i<0?(k==='ln'?s.name:''):k==='ln'?s.name.slice(0,i):s.name.slice(i+1).trim()}return p[k]||''};
const dmy=v=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(v);return m?`${m[3]}-${m[2]}-${m[1]}`:v};
const pshow=(s,k)=>DAY.has(k)?dmy(pval(s,k)):pval(s,k);
function groups(){const g=[];for(const c of PC){const l=g.at(-1);l&&l.n===c[1]&&c[1]?l.c.push(c):g.push({n:c[1],c:[c]})}return g}
let psig='';
function prof(c){
  const L=list(),s=JSON.stringify([cid,loadedStuds,L.map(x=>[x.id,x.name,x.sex,x.p])]);
  $('p-x').disabled=$('p-pdf').disabled=!L.length;
  const done=L.filter(x=>Object.values(x.p||{}).filter(Boolean).length>5).length;
  $('p-sum').textContent=L.length?`សិស្ស ${L.length} នាក់ ស្រី ${L.filter(x=>x.sex==='ស').length} · មានប្រវត្តិរូប ${done} នាក់`:'';
  if(s===psig)return;psig=s;
  if(!L.length){$('p-tab').innerHTML=`<tbody><tr><td style="padding:40px 14px;white-space:normal">${loadedStuds?'មិនទាន់មានសិស្សទេ។ ចុច «ទាញពី Excel» ឬ «ទាញពី Google Sheet»។':'កំពុងបើកបញ្ជីសិស្ស…'}</td></tr></tbody>`;return}
  const G=groups();
  let h1='<th rowspan="2" class="no">ល.រ</th><th rowspan="2">អត្តលេខ</th><th rowspan="2" class="name">គោត្តនាម - នាម</th>',h2='';
  for(const g of G){const k=g.c[0][0];if(k==='sid')continue;if(g.c.length===1)h1+=`<th rowspan="2">${g.n}</th>`;
    else if(k==='ln'){h1+='<th colspan="2">អក្សរឡាតាំង</th>';h2+='<th>គោត្តនាម</th><th>នាម</th>'}
    else{h1+=`<th colspan="${g.c.length}">${g.n}</th>`;h2+=g.c.map(x=>`<th>${x[2]&&!LONG[x[0]]?x[2]:LONG[x[0]]}</th>`).join('')}}
  const K=PC.map(x=>x[0]).filter(k=>!['sid','ln','fn'].includes(k));
  $('p-tab').innerHTML=`<thead><tr>${h1}</tr><tr>${h2}</tr></thead><tbody>${L.map((x,i)=>`<tr data-s="${e(x.id)}"><td class="no">${i+1}</td><td>${e(pshow(x,'sid'))}</td><td class="name"><button data-prof="${e(x.id)}"><span>${e(pval(x,'ln'))}</span> <span>${e(pval(x,'fn'))}</span></button></td>${K.map(k=>`<td>${e(pshow(x,k))}</td>`).join('')}</tr>`).join('')}</tbody>`;
  pfind();
}
function pfind(){const q=$('p-find').value.trim().toLowerCase();for(const tr of $('p-tab').querySelectorAll('tr[data-s]'))tr.hidden=!!q&&!tr.textContent.toLowerCase().includes(q)}
function profDlg(id){
  const s=studs.get(id);if(!s)return;form={k:'prof'};
  open(`<form id="pf"><h2 id="dh">${e(s.name)}</h2>${groups().filter(g=>g.c.length>1||g.n==='អត្តលេខ').map(g=>{
    const c=g.n==='អត្តលេខ'?PC.filter(x=>['sid','sex','dob','ex'].includes(x[0])):g.c;
    return`<fieldset><legend>${g.n==='អត្តលេខ'?'ព័ត៌មានទូទៅ':g.n}</legend><div class="two">${c.map(([k,n,t])=>k==='sex'?`<label>ភេទ<select id="f-sex"><option value="">មិនបញ្ជាក់</option><option value="ប">ប្រុស</option><option value="ស">ស្រី</option></select></label>`:`<label>${LONG[k]||t||n}<input id="f-${k}" maxlength="120" ${DAY.has(k)?'placeholder="ថ្ងៃ-ខែ-ឆ្នាំ"':k[0]==='p'?'inputmode="tel"':''} value="${e(pshow(s,k))}"></label>`).join('')}</div></fieldset>`}).join('')}
  <p class="err" role="alert"></p><div class="row end"><button type="button" data-x>បោះបង់</button><button class="main">រក្សាទុក</button></div></form>`);
  $('f-sex').value=s.sex;
  $('pf').onsubmit=v=>{v.preventDefault();const o={};for(const[k]of PC)o[k]=$('f-'+k).value.trim();
    for(const k of DAY){const d=toDay(o[k]);if(o[k]&&!/^\d{4}-/.test(d)){dlg.querySelector('.err').textContent='កាលបរិច្ឆេទត្រូវសរសេរ ថ្ងៃ-ខែ-ឆ្នាំ ឧ. 25-04-2010។';$('f-'+k).focus();return}o[k]=d}
    if(!(o.ln+o.fn)){dlg.querySelector('.err').textContent='សូមបញ្ចូលឈ្មោះសិស្ស។';return}
    setProf(id,o);dlg.close();render()};
}
function setProf(id,o){
  const s=studs.get(id);if(!s)return;const{sex,...p}=o,q={...s.p,...p},name=((q.ln||'')+' '+(q.fn||'')).trim()||s.name,n={...s,name,sex:sex??s.sex,p:q};
  studs.set(id,n);put(sp(cid,id),'update',{name:n.name,sex:n.sex,p:q});
}
/* អានតម្លៃ */
function toDay(v){
  if(v instanceof Date&&!isNaN(v))return v.toISOString().slice(0,10); // ExcelJS ផ្ដល់ថ្ងៃជា UTC
  if(/^[2-5]\d{4}$/.test(String(v)))return new Date(Date.UTC(1899,11,30)+v*864e5).toISOString().slice(0,10); // លេខថ្ងៃរបស់ Excel
  const t=String(v??'').trim().replace(/[០-៩]/g,d=>d.charCodeAt(0)-0x17E0);if(!t)return'';
  let m=/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(t),y,o,d;if(m)[,y,o,d]=m;else if(m=/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4})$/.exec(t))[,d,o,y]=m;else return t;
  const x=new Date(Date.UTC(+y,o-1,+d));return x.getUTCMonth()===o-1&&x.getUTCDate()===+d?x.toISOString().slice(0,10):t;
}
const clean=s=>String(s??'').replace(/[\u200b\u200c\ufeff]/g,'').replace(/\s+/g,' ').trim();
// «ស៊ី» និង «សុី» មើលទៅដូចគ្នា តែវាយខុសគ្នា
const same=s=>clean(s).replace(/ /g,'').normalize('NFC').toLowerCase().replace(/[\u17c9\u17ca](?=[\u17b7-\u17ba\u17be])/g,'\u17bb').replace(/្ត/g,'្ដ');
function readRows(R){
  R=R.map(r=>r.map(v=>v instanceof Date||typeof v==='number'?v:clean(v)));
  const T=v=>String(v instanceof Date?'':v??'').replace(/ /g,'').replace(/ម្តាយ/g,'ម្ដាយ');
  const h=R.findIndex(r=>r.some(v=>/^(គោត្តនាម|ឈ្មោះ)/.test(T(v)))&&r.some(v=>/^ភេទ/.test(T(v))));
  const at={};let from=0;
  if(h>=0){
    const sub=(R[h+1]||[]).some(v=>/^(អក្សរ|ភូមិ|មុខរបរ|មណ្ឌល)/.test(T(v)))?R[h+1]:[],W=Math.max(R[h].length,sub.length);let g='';from=h+(sub.length?2:1);
    const set=(k,i)=>{if(!(k in at))at[k]=i},pair=(a,b,i)=>{set(a,i);if(!T(R[h][i+1])&&!T(sub[i+1]))set(b,i+1)};
    for(let i=0;i<W;i++){
      if(T(R[h][i]))g=T(R[h][i]);const t=T(sub[i]),place=(a)=>/^ភូមិ/.test(t)?set(a+'v',i):/^ឃុំ|^សង្កាត់/.test(t)?set(a+'c',i):/^ស្រុក|^ក្រុង|^ខណ្ឌ/.test(t)?set(a+'d',i):/^ខេត្ត/.test(t)&&set(a+'p',i);
      if(/អតីតសិស្ស/.test(t||g)&&(t||T(R[h][i])))set('ex',i);
      else if(/^អត្តលេខ/.test(g)&&T(R[h][i]))set('sid',i);
      else if(/ឪពុក/.test(g)){if(/^គោត្តនាម|^ឈ្មោះ/.test(t))pair('fl','ff',i);else if(/មុខរបរ/.test(t))set('fj',i)}
      else if(/ម្ដាយ/.test(g)){if(/^គោត្តនាម|^ឈ្មោះ/.test(t))pair('ml','mf',i);else if(/មុខរបរ/.test(t))set('mj',i)}
      else if(/^(គោត្តនាម|ឈ្មោះ)/.test(g)){if(/ឡាតាំង/.test(t||g))pair('lln','lfn',i);else if(/ខ្មែរ/.test(t)||T(R[h][i]))pair('ln','fn',i)}
      else if(/^ភេទ/.test(g)&&T(R[h][i]))set('sex',i);
      else if(/ទីកន្លែងកំណើត/.test(g))place('b');
      else if(/កំណើត/.test(g)&&T(R[h][i]))set('dob',i);
      else if(/ទីលំនៅ|អាសយដ្ឋាន/.test(g))place('a');
      else if(/ទូរស័ព្ទ/.test(g)){if(/ឪពុក/.test(t))set('pf',i);else if(/ម្ដាយ/.test(t))set('pm',i)}
      else if(/ប្រឡង/.test(g)){if(/សម័យ/.test(t))set('ed',i);else if(/មណ្ឌល/.test(t))set('ec',i);else if(/បន្ទប់/.test(t))set('er',i);else if(/លេខតុ/.test(t))set('es',i)}
    }
  }else{ // គ្មានក្បាលតារាង៖ រកជួរឈរភេទ រួចយកតាមលំដាប់គំរូ
    const n=Math.max(0,...R.map(r=>r.length));let x=-1;
    for(let i=0;i<n&&x<0;i++){const v=R.map(r=>clean(r[i])).filter(Boolean);if(v.length&&v.filter(t=>t==='ប'||t==='ស').length>=v.length*.8)x=i}
    if(x<4)return null;PC.forEach(([k],i)=>{const j=i+x-5;if(j>=0&&j<n)at[k]=j});
  }
  if(!('ln'in at))return null;
  const out=[];
  for(const r of R.slice(from)){
    const o={};for(const k in at){let v=r[at[k]];if(v==null||v==='')continue;
      if(DAY.has(k))v=toDay(v);else if(k==='pf'||k==='pm')v=typeof v==='number'&&String(v).length<10?'0'+v:clean(v);else if(k==='sex'){v=sexOf(clean(v));if(!v)continue}else v=v instanceof Date?dmy(toDay(v)):clean(v);
      if(v!=='')o[k]=String(v).slice(0,120)}
    const nm=(o.ln||'')+(o.fn||'');if(!nm||/^Column\d+/i.test(nm)||/^(គោត្តនាម|អក្សរខ្មែរ|សរុប)/.test(nm))continue;
    if(!o.fn&&o.ln.includes(' ')){const i=o.ln.indexOf(' ');o.fn=o.ln.slice(i+1).trim();o.ln=o.ln.slice(0,i)}
    out.push(o);
  }
  return out.length?out:null;
}
function csv(t){
  const sep=!/\t/.test(t)?',':'\t',R=[[]];let f='',q=false;
  for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"'&&f==='')q=true;else if(c===sep){R.at(-1).push(f);f=''}else if(c==='\n'){R.at(-1).push(f.replace(/\r$/,''));f='';R.push([])}else f+=c}
  R.at(-1).push(f);return R;
}
let xl;
/* លេខក្នុង Excel ប្រើ Times New Roman អក្សរខ្មែរនៅ font ដដែល */
const TNR='Times New Roman',KHM=/[\u1780-\u17ff]/;
function numRuns(t,font){return t.split(/(\d[\d.,/:%-]*)/).filter(Boolean).map(x=>({text:x,font:/^\d/.test(x)?{...font,name:TNR}:font}))}
function numFonts(wb){wb.eachSheet(w=>w.eachRow(r=>r.eachCell(x=>{
  if(x.master!==x)return;const v=x.value,f=x.font||{size:11};if(v==null||f.name==='Segoe UI Symbol'||v.hyperlink)return;
  if(v.richText)x.value={richText:v.richText.flatMap(o=>numRuns(o.text,o.font||f))};
  else if(typeof v==='string'){if(!/\d/.test(v))return;if(KHM.test(v))x.value={richText:numRuns(v,f)};else x.font={...f,name:TNR}}
  else if(!KHM.test(String(v.result??'')))x.font={...f,name:TNR};
})))}
const withNum=X=>({...X,Workbook:class extends X.Workbook{constructor(){super();const x=this.xlsx,o=x.writeBuffer.bind(x);x.writeBuffer=(...a)=>{numFonts(this);return o(...a)}}}});
const excel=()=>xl||=new Promise((ok,no)=>{if(window.ExcelJS)return ok(withNum(window.ExcelJS));const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';s.integrity='sha384-Pqp51FUN2/qzfxZxBCtF0stpc9ONI6MYZpVqmo8m20SoaQCzf+arZvACkLkirlPz';s.crossOrigin='anonymous';s.onload=()=>ok(withNum(window.ExcelJS));s.onerror=()=>{xl=null;no(new Error('lib'))};document.head.append(s)});
const cell=v=>{if(v&&typeof v==='object'&&!(v instanceof Date)){if('result'in v)return cell(v.result);if(v.richText)return v.richText.map(t=>t.text).join('');if('text'in v)return cell(v.text);return''}return v??''};
async function fromFile(f){
  if(/\.(csv|tsv|txt)$/i.test(f.name))return[csv(await f.text())];
  const X=await excel(),z=new X.Workbook();await z.xlsx.load(await f.arrayBuffer());
  return z.worksheets.map(w=>{const R=[];w.eachRow({includeEmpty:true},r=>{const a=[];for(let i=1;i<=Math.min(r.cellCount,60);i++){const c=r.getCell(i);a.push(c.isMerged&&c.master!==c?'':cell(c.value))}R.push(a)});return R});
}
function review(sheets,src){
  let L=null;for(const R of sheets){const t=readRows(R);if(t&&(!L||t.length>L.length))L=t}
  if(!L)return'រកតារាងសិស្សមិនឃើញ។ តារាងត្រូវមានជួរ «គោត្តនាម និង នាម» និង «ភេទ» ដូចគំរូ Excel។';
  const c=C(),by=new Map();for(const s of studs.values()){const k=same(s.name);by.set(k,by.has(k)?null:s.id)}
  const used=new Set(),hit=[],add=[];
  for(const o of L){const id=by.get(same((o.ln||'')+(o.fn||'')));if(id&&!used.has(id)){used.add(id);hit.push([id,o])}else add.push(o)}
  const miss=[...studs.values()].filter(s=>!used.has(s.id)),names=a=>a.slice(0,8).map(x=>e(x)).join(', ')+(a.length>8?' …':'');
  form={k:'imp'};
  open(`<form id="rf"><h2 id="dh">ពិនិត្យមុនទាញចូល</h2><p>${e(src)}៖ រកឃើញសិស្ស <b>${L.length}</b> នាក់ សម្រាប់ថ្នាក់ ${e(c.name)}។</p>
  <p>ឈ្មោះត្រូវគ្នា <b>${hit.length}</b> នាក់៖ បំពេញប្រវត្តិរូប ហើយពិន្ទុនៅដដែល។</p>
  ${add.length?`<p>ឈ្មោះមិនទាន់មានក្នុងថ្នាក់ <b>${add.length}</b> នាក់៖ ${names(add.map(o=>(o.ln||'')+' '+(o.fn||'')))}</p><label style="display:flex;gap:10px;align-items:center;font-size:16px;color:inherit"><input type="checkbox" id="r-add" ${hit.length?'':'checked'} style="width:22px;min-height:22px">បន្ថែមជាសិស្សថ្មី</label>`:''}
  ${miss.length&&hit.length?`<p class="note">សិស្សក្នុងថ្នាក់ ដែលគ្មានក្នុងឯកសារ ${miss.length} នាក់៖ ${names(miss.map(s=>s.name))}។ មិនមានអ្វីត្រូវលុបទេ។</p>`:''}
  <p class="note">ប្រអប់ទទេក្នុងឯកសារ មិនលុបព័ត៌មានចាស់ទេ។</p><div class="row end"><button type="button" data-x>បោះបង់</button><button class="main">ទាញចូល</button></div></form>`);
  $('rf').onsubmit=v=>{v.preventDefault();const k=cid,old=hit.map(([id])=>studs.get(id)).filter(Boolean),fresh=[];
    for(const[id,o]of hit)setProf(id,o);
    if($('r-add')?.checked){let n=Math.max(0,...[...studs.values()].map(s=>s.no));for(const{sex,...p}of add){const s={id:uid(),no:++n,name:((p.ln||'')+' '+(p.fn||'')).trim(),sex:sex||'',scores:{},p};fresh.push(s.id);saveS(s)}}
    dlg.close();sig='';render();
    toast(`បានទាញចូល ${hit.length+fresh.length} នាក់`,'មិនធ្វើវិញ',()=>{if(cid!==k)return;for(const s of old){const p={...Object.fromEntries(PC.map(x=>[x[0],''])),...s.p};delete p.sex;const n={...studs.get(s.id),name:s.name,sex:s.sex,p};studs.set(s.id,n);put(sp(k,s.id),'update',{name:s.name,sex:s.sex,p})}for(const i of fresh){studs.delete(i);put(sp(k,i),'delete')}sig='';render()})};
  return'';
}
const ready2=()=>loadedStuds||(toast('សូមរង់ចាំបញ្ជីសិស្សបើករួចសិន។'),false);
async function pickFile(f){
  if(!f||!ready2())return;toast('កំពុងអានឯកសារ…');
  try{if(/\.xls$/i.test(f.name))return toast('ឯកសារ .xls ចាស់ពេក។ សូម Save As ជា .xlsx សិន។');const m=review(await fromFile(f),f.name);m?toast(m):$('toast').hidden=true}
  catch(x){console.error(x);toast(x?.message==='lib'?'ទាញយកកម្មវិធី Excel មិនបាន។ សូមពិនិត្យអ៊ីនធឺណិត។':'អានឯកសារនេះមិនបាន។ សូម Save As ជា .xlsx ម្ដងទៀត។')}
}
function gsheet(rv=review,priv='លេខទូរស័ព្ទ និងអាសយដ្ឋានសិស្ស'){ // rv(sheets,ប្រភព) ត្រឡប់សារកំហុស ឬ ''
  if(!ready2())return;form={k:'gs'};
  open(`<form id="gf"><h2 id="dh">ទាញពី Google Sheet</h2>
  <label>វិធីទី១៖ ចម្លងតារាងក្នុង Google Sheet (Ctrl+A, Ctrl+C) រួចបិទភ្ជាប់ទីនេះ<textarea id="g-t" rows="5" placeholder="Ctrl+V"></textarea></label>
  <p class="note">វិធីនេះមិនបាច់ចែករំលែក Sheet ទេ ដូច្នេះព័ត៌មានសិស្សមានសុវត្ថិភាពជាង។</p>
  <label>វិធីទី២៖ តំណ Google Sheet<input id="g-u" type="url" placeholder="https://docs.google.com/spreadsheets/d/…"></label>
  <p class="note">តំណត្រូវកំណត់ Share ជា «Anyone with the link»។ ពេលនោះអ្នកណាមានតំណក៏មើលឃើញ${priv}។ ទាញរួច សូមបិទការចែករំលែកវិញ។</p>
  <p class="err" role="alert"></p><div class="row end"><button type="button" data-x>បោះបង់</button><button class="main">បន្ត</button></div></form>`);
  const er=dlg.querySelector('.err');
  $('gf').onsubmit=async v=>{v.preventDefault();er.textContent='';const t=$('g-t').value,u=$('g-u').value.trim();
    if(t.trim())return void(er.textContent=rv([csv(t)],'Google Sheet'));
    const m=/^https:\/\/docs\.google\.com\/spreadsheets\/d\/([\w-]{20,})/.exec(u);if(!m)return er.textContent='សូមបិទភ្ជាប់តារាង ឬតំណ Google Sheet។';
    const b=$('gf').querySelector('.main');b.disabled=true;b.textContent='កំពុងទាញ…';
    try{const g=/[#?&]gid=(\d+)/.exec(u),r=await fetch(`https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv${g?'&gid='+g[1]:''}`,{credentials:'omit'});if(!r.ok||/html/.test(r.headers.get('content-type')||''))throw 0;const x=rv([csv(await r.text())],'Google Sheet');if(x)er.textContent=x}
    catch{er.textContent='ទាញតាមតំណមិនបាន។ សូមពិនិត្យការ Share ឬប្រើវិធីទី១។'}
    if(b.isConnected){b.disabled=false;b.textContent='បន្ត'}};
}
/* ---------- ក្បាលលិខិតរួម តាមការណែនាំក្រសួង៖ ព្រះរាជាណាចក្រ និងជាតិ នៅកណ្ដាល រួចមន្ទីរ និងសាលា នៅខាងឆ្វេង ---------- */
const KH2=['ព្រះរាជាណាចក្រកម្ពុជា','ជាតិ សាសនា ព្រះមហាក្សត្រ'];
function lead(c){ // ខេត្ត និងសាលា យកពីតារាងព័ត៌មាន
  const p=(c.info.province||'').trim(),d='................';
  return['មន្ទីរអប់រំ យុវជន និងកីឡា '+(/^(ខេត្ត|រាជធានី)/.test(p)?p:(p==='ភ្នំពេញ'?'រាជធានី':'ខេត្ត')+(p||d)),(c.info.school||'').trim()||d];
}
const leadHtml=c=>`${KH2.map(t=>`<p class="mu">${t}</p>`).join('')}<div class="lf">${lead(c).map(t=>`<p class="mu">${e(t)}</p>`).join('')}</div>`;
// PDF៖ u = កម្ពស់មួយបន្ទាត់ (mm) ក្បាលទាំងមូលខ្ពស់ 3.84u
function leadPdf({text,T},c,W,M,y,u=6,s=3.8){
  KH2.forEach((t,i)=>text(t,M,y+i*u,W-2*M,u,{s:i?s*.95:s,f:T}));
  lead(c).forEach((t,i)=>text(t,M,y+(2+i*.92)*u,W/2,u*.92,{s:s*.88,f:T,al:'left'}));
}
// Excel៖ ជួរដេកទី ១ ដល់ ៤
function leadXlsx(w,c,n,size=11,h=21){
  let k=1,a=w.getColumn(1).width||9;while(k<n&&a<size*4.8)a+=w.getColumn(++k).width||9;
  [...KH2,...lead(c)].forEach((t,i)=>{const r=i+1,to=i<2?n:k;if(to>1)w.mergeCells(r,1,r,to);Object.assign(w.getCell(r,1),{value:t,font:{name:'Khmer OS Muol Light',size:i<2?size:size-1},alignment:{horizontal:i<2?'center':'left',vertical:'middle',shrinkToFit:i>1}});w.getRow(r).height=h});
}
/* ទាញយក A3 */
const fname=(x,n='បញ្ជីប្រវត្តិរូបសិស្ស')=>`${n} ${C().name}.${x}`.replace(/[\\/:*?"<>|]/g,'-');
const meta=()=>{const c=C(),L=list();return{c,L,line:[`ថ្នាក់ទី ${c.name}`,`សិស្សសរុប ${L.length} នាក់`,`ស្រី ${L.filter(s=>s.sex==='ស').length} នាក់`,`ឆ្នាំសិក្សា ${c.year}`],today:(()=>{const d=new Date();return dayText([d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-'),c.info.commune)})()}};
async function save(x,data,b,n){
  const o=b.textContent;b.disabled=true;b.textContent='កំពុងរៀបចំ…';
  try{if(!dl)throw new Error('no');const d=await data();await dl.save({filename:fname(x,n),data:d});toast('ឯកសាររួចរាល់')}
  catch(z){console.error(z);toast(z?.message==='lib'?'ទាញយកកម្មវិធី Excel មិនបាន។ សូមពិនិត្យអ៊ីនធឺណិត។':'មិនបានទាញយកឯកសារទេ')}
  b.textContent=o;b.disabled=false;
}
async function xlsx(){
  const X=await excel(),{c,L,line,today}=meta(),z=new X.Workbook(),n=PC.length+1;
  const w=z.addWorksheet('បញ្ជីប្រវត្តិរូប',{views:[{state:'frozen',xSplit:4,ySplit:9}],pageSetup:{paperSize:8,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,horizontalCentered:true,margins:{left:.3,right:.3,top:.4,bottom:.5,header:.2,footer:.2},printTitlesRow:'8:9'},headerFooter:{oddFooter:'&C&P / &N'}});
  const F=(o={})=>({name:'Khmer OS Battambang',size:10,...o}),mid={horizontal:'center',vertical:'middle',wrapText:true},ln={style:'thin',color:{argb:'FF7F9BA8'}},box={top:ln,left:ln,bottom:ln,right:ln};
  w.columns=[{width:5},...PC.map(p=>({width:Math.max(5,p[3]*.78)}))];
  leadXlsx(w,c,n,13,25);w.mergeCells(5,1,5,n);Object.assign(w.getCell(5,1),{value:'បញ្ជីប្រវត្តិរូបសិស្ស',font:F({name:'Khmer OS Muol Light',size:16,color:{argb:'FF005A7D'}}),alignment:mid});w.getRow(5).height=36;
  w.mergeCells(6,1,6,n);Object.assign(w.getCell(6,1),{value:line.join('     '),font:F({size:11,bold:true}),alignment:mid});w.getRow(6).height=24;w.getRow(7).height=6;
  const H=(r,k,v)=>{w.getCell(r,k).value=v};
  w.mergeCells(8,1,9,1);H(8,1,'ល.រ');let k=2;
  for(const g of groups()){const s=g.c.length;if(s===1){w.mergeCells(8,k,9,k);H(8,k,g.n)}else{w.mergeCells(8,k,8,k+s-1);H(8,k,g.n);g.c.forEach((p,i)=>{if(p[2]){if(g.c[i+1]&&!g.c[i+1][2])w.mergeCells(9,k+i,9,k+i+1);H(9,k+i,p[2])}})}k+=s}
  for(const r of[8,9]){w.getRow(r).height=26;for(let i=1;i<=n;i++)Object.assign(w.getCell(r,i),{font:F({bold:true,color:{argb:'FFFFFFFF'}}),alignment:mid,border:box,fill:{type:'pattern',pattern:'solid',fgColor:{argb:'FF0078A4'}}})}
  L.forEach((s,i)=>{const r=10+i;w.getRow(r).height=27;w.getCell(r,1).value=i+1;PC.forEach(([q],j)=>{const v=pval(s,q),d=w.getCell(r,j+2);if(DAY.has(q)&&/^\d{4}-\d\d-\d\d$/.test(v)){d.value=new Date(v+'T00:00:00Z');d.numFmt='dd\\-mm\\-yyyy'}else if(/^(sid|er|es)$/.test(q)&&/^[1-9]\d{0,8}$/.test(v))d.value=+v;else{d.value=v||null;d.numFmt='@'}});
    for(let j=1;j<=n;j++){const left=[3,4,5,6].includes(j);Object.assign(w.getCell(r,j),{font:F(),border:{top:ln,bottom:ln,...(joined(j-2)?{}:{left:ln}),...(joined(j-1)?{}:{right:ln})},alignment:{horizontal:left?'left':'center',vertical:'middle',wrapText:true}});if(i%2)w.getCell(r,j).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFEAF5FA'}}}});
  let r=11+L.length;const S=(row,a,b,v,o)=>{w.mergeCells(row,a,row,b);Object.assign(w.getCell(row,a),{value:v||null,font:F({size:11,...o}),alignment:{horizontal:'center',vertical:'middle'}});w.getRow(row).height=22};
  S(r,20,n,today.l);S(r+1,20,n,today.s);S(r+2,2,10,c.info.ptitle||'នាយកសាលា',{bold:true});S(r+2,20,n,'គ្រូបន្ទុកថ្នាក់',{bold:true});S(r+6,2,10,c.info.principal,{bold:true});S(r+6,20,n,c.info.teacher,{bold:true});
  return new Blob([await z.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
// គូរលើ canvas ដើម្បីឲ្យជើងអក្សរខ្មែរត្រឹមត្រូវ រួចដាក់ចូល PDF (ខ្នាតជា mm)
async function kit(W,H){
  const q=200/25.4,M=8,B='"Num","Battambang","Khmer OS Battambang",sans-serif',T='"Num",Moul,"Khmer OS Muol Light",serif';
  await Promise.all([`400 20px Num`,`700 20px Num`,`400 20px "Battambang"`,`700 20px "Battambang"`,`20px Moul`].map(f=>document.fonts.load(f,'កខ្មែរ A1').catch(()=>{})));
  const cv=document.createElement('canvas');cv.width=Math.round(W*q);cv.height=Math.round(H*q);const g=cv.getContext('2d'),pages=[];
  const font=(s,b,f)=>g.font=`${b?700:400} ${s*q}px ${f||B}`;
  const seg=window.Intl?.Segmenter?new Intl.Segmenter('km',{granularity:'word'}):null;
  function text(t,x,y,w,h,{s=2.75,b=false,al='center',col='#10222c',f}={}){
    t=String(t??'');if(!t)return;g.fillStyle=col;g.textBaseline='middle';g.textAlign=al;const px=(w-1.4)*q;let a=[t],z=s;
    for(;;z-=.15){font(z,b,f);if(g.measureText(t).width<=px){a=[t];break}
      const ws=t.includes(' ')&&!seg?t.split(/(?<= )/):seg?[...seg.segment(t)].map(v=>v.segment):[t],o=[''];for(const v of ws){if(o.at(-1)&&g.measureText(o.at(-1)+v.trimEnd()).width>px)o.push('');o[o.length-1]+=v}
      a=o.map(v=>v.trim()).filter(Boolean);if(a.length<=2&&a.every(v=>g.measureText(v).width<=px)&&a.length*z*1.42<=h)break;if(z<1.7)break}
    const lh=z*1.42,X=(al==='center'?x+w/2:x+.8)*q;a.slice(0,2).forEach((v,i)=>g.fillText(v,X,(y+h/2+(i-(Math.min(a.length,2)-1)/2)*lh)*q,px));
  }
  const rect=(x,y,w,h,fill)=>{if(fill){g.fillStyle=fill;g.fillRect(x*q,y*q,w*q,h*q)}g.strokeStyle='#7f9ba8';g.lineWidth=.18*q;g.strokeRect(x*q,y*q,w*q,h*q)};
  const blank=()=>{g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height)};
  const tick=(x,y,w,h)=>{const u=Math.min(w,h)*.32,X=x+w/2,Y=y+h/2;g.strokeStyle='#0b6b2e';g.lineWidth=.5*q;g.beginPath();g.moveTo((X-u)*q,Y*q);g.lineTo((X-u*.25)*q,(Y+u*.7)*q);g.lineTo((X+u)*q,(Y-u*.8)*q);g.stroke()};
  const push=async(Q=.93)=>{pages.push(new Uint8Array(await(await new Promise(r=>cv.toBlob(r,'image/jpeg',Q))).arrayBuffer()))};
  const done=()=>{
  const E=new TextEncoder(),out=[],off=[];let len=0;const add=x=>{const u=typeof x==='string'?E.encode(x):x;out.push(u);len+=u.length},obj=(n,x)=>{off[n]=len;add(n+' 0 obj\n'+x)};
  const pw=(W/25.4*72).toFixed(2),ph=(H/25.4*72).toFixed(2),N=pages.length;
  add('%PDF-1.4\n%\u00e2\u00e3\n');obj(1,'<</Type/Catalog/Pages 2 0 R>>\nendobj\n');obj(2,`<</Type/Pages/Count ${N}/Kids[${pages.map((_,i)=>3+i*3+' 0 R').join(' ')}]>>\nendobj\n`);
  pages.forEach((d,i)=>{const n=3+i*3,s=`q ${pw} 0 0 ${ph} 0 0 cm /I Do Q`;obj(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pw} ${ph}]/Resources<</XObject<</I ${n+2} 0 R>>>>/Contents ${n+1} 0 R>>\nendobj\n`);obj(n+1,`<</Length ${s.length}>>stream\n${s}\nendstream\nendobj\n`);obj(n+2,`<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${d.length}>>stream\n`);add(d);add('\nendstream\nendobj\n')});
  const x=len,n=3+N*3;add(`xref\n0 ${n}\n0000000000 65535 f \n${off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${n}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(out,{type:'application/pdf'});
  };
  return{cv,g,q,T,text,rect,blank,tick,push,done};
}
async function pdf(){
  const{c,L,line,today}=meta(),W=420,H=297,M=8,{text,rect,blank,push,done,T}=await kit(W,H);
  const top=50,no=8,sum=PC.reduce((a,p)=>a+p[3],no),K=(W-2*M)/sum,cw=[no,...PC.map(p=>p[3])].map(x=>x*K),cx=cw.reduce((a,w)=>[...a,a.at(-1)+w],[M]);
  const head=y=>{const P={b:true,col:'#fff',s:2.7},C0='#0078a4';rect(cx[0],y,cw[0],14,C0);text('ល.រ',cx[0],y,cw[0],14,P);let k=1;
    for(const G of groups()){const n=G.c.length,w=cx[k+n]-cx[k];if(n===1){rect(cx[k],y,w,14,C0);text(G.n,cx[k],y,w,14,P)}else{rect(cx[k],y,w,7,C0);text(G.n,cx[k],y,w,7,P);for(let i=0;i<n;i++){if(!G.c[i][2])continue;const two=G.c[i+1]&&!G.c[i+1][2]?2:1,v=cx[k+i+two]-cx[k+i];rect(cx[k+i],y+7,v,7,C0);text(G.c[i][2],cx[k+i],y+7,v,7,P)}}k+=n}return y+14};
  const rh=7.3,SG=42;let i=0,pg=0,sgn=false;const slots=[];
  {let n=L.length,y=M+top+14;while(true){const room=Math.floor((H-10-y)/rh),t=Math.min(n,room);slots.push(t);n-=t;y+=t*rh;if(!n){if(y+SG>H-8)slots.push(0);break}y=M+14}}
  for(const t of slots){
    blank();let y=M;
    if(!pg){leadPdf({text,T},c,W,M,y,7.4,4.8);text('បញ្ជីប្រវត្តិរូបសិស្ស',M,y+25,W-2*M,13,{s:6.4,f:T,col:'#005a7d'});text(line.join('      '),M,y+39,W-2*M,8,{s:3.8,b:true});y+=top}
    if(t||!pg){y=head(y);for(let r=0;r<t;r++,i++,y+=rh){const s=L[i];[i+1,...PC.map(p=>pshow(s,p[0]))].forEach((v,j)=>{if(!joined(j-1))rect(cx[j],y,cw[j]+(joined(j)?cw[j+1]:0),rh,i%2?'#eaf5fa':'#fff');text(v,cx[j],y,cw[j],rh,{al:j>1&&j<6?'left':'center'})})}}
    pg++;
    if(pg===slots.length){y+=4;const R=W-M-130,l=M+10;text(today.l,R,y,130,6,{s:3.5});text(today.s,R,y+6,130,6,{s:3.5});text(c.info.ptitle||'នាយកសាលា',l,y+12,110,7,{s:3.8,b:true});text('គ្រូបន្ទុកថ្នាក់',R,y+12,130,7,{s:3.8,b:true});text(c.info.principal,l,y+31,110,7,{s:3.8,b:true});text(c.info.teacher,R,y+31,130,7,{s:3.8,b:true})}
    text(`${pg} / ${slots.length}`,M,H-7,W-2*M,5,{s:2.8,col:'#4b616c'});
    await push();
  }
  return done();
}

/* ---------- បញ្ជី និងឯកសារ៖ បញ្ជីឈ្មោះ អាណាព្យាបាល ខ្ចីសៀវភៅ ---------- */
const BOOKS=[['kh','ខ្មែរ'],['Ma','គណិតមូលដ្ឋាន'],['Sa','គណិតខ្ពស់'],['Ph','រូប'],['Ch','គីមី'],['Bi','ជីវ'],['Ea','ផែនដី'],['Mo','សីលធម៌'],['Ge','ភូមិ'],['Hi','ប្រវត្តិ'],['En','អង់គ្លេស'],['Ec','សេដ្ឋកិច្ច'],['Fr','បារាំង'],['Ict','បច្ចេកវិទ្យា']];
const DOCS=[['prof','បញ្ជីប្រវត្តិរូបសិស្ស'],['two','បញ្ជីរាយនាមសិស្ស (៧-៩)'],['list','បញ្ជីរាយនាមសិស្ស (១០-១២)'],['par','បញ្ជីរាយនាមអាណាព្យាបាល'],['book','បញ្ជីខ្ចីសៀវភៅ']];
let dk=DOCS.some(d=>d[0]===ls('doc'))?ls('doc'):'prof',dsig='';
const books=s=>new Set((s.p?.bk||'').split(',').filter(Boolean));
const ymd=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
function docDate(c){const a=c.dates.doc;return a?.l||a?.s?a:dayText(ymd(new Date()),c.info.commune)}
/* col: h ចំណងជើង, sub ចំណងជើងរង, join ភ្ជាប់នឹងជួរមុន, w ទទឹង mm, v តម្លៃ, ed វាយបាន, bk សៀវភៅ */
function doc_(k){
  const c=C(),L=[...studs.values()].sort((a,b)=>a.no-b.no),N=L.length,F=L.filter(s=>s.sex==='ស').length,I=c.info,D=docDate(c),dot='................';
  const lng=v=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(v);return m?`${+m[3]} ${YEAR[m[2]-1]} ${m[1]}`:v},sl=v=>dmy(v).replace(/-/g,' / '),ds=v=>dmy(v).replace(/-/g,' - ');
  const no=o=>({h:'ល.រ',w:8,v:(s,i)=>i+1,o}),nm=(h,o,a,b)=>[{h,w:a,al:'left',v:s=>pval(s,'ln'),o},{join:1,w:b,al:'left',v:s=>pval(s,'fn'),o}],sx=o=>({h:'ភេទ',w:8,v:s=>s.sex,o});
  const T=t=>({t,m:1}),teach=[D.l,D.s,T('គ្រូទទួលបន្ទុកថ្នាក់'),'','','',I.teacher||''];
  const seen=(t,x)=>['បានឃើញ និងឯកភាព','ថ្ងៃ...............ខែ..............ឆ្នាំ................ព.ស.២៥៧...',`${x||dot}, ថ្ងៃទី.........ខែ..............ឆ្នាំ២០២...`,T(t)];
  const count=`បញ្ឈប់បញ្ជីត្រឹមលេខរៀងទី ${kh(N)}        សិស្សសរុបមាន ${kh(N)} នាក់   ស្រី ${kh(F)} នាក់`;
  const base={c,L,rows:N,at:(o,r)=>r,min:3.85,W:210,H:297};
  const cls=c.name,yr=c.year;
  if(k==='list')return{...base,name:'បញ្ជីរាយនាមសិស្ស ១០-១២',title:[`បញ្ជីរាយនាមសិស្សថ្នាក់ទី ${cls}`,`ឆ្នាំសិក្សា ${yr}`],two:1,count,
    cols:[no(),...nm('គោត្តនាម-នាម',0,15,23),sx(),{h:'ថ្ងៃខែឆ្នាំកំណើត',w:26,v:s=>lng(pval(s,'dob'))},...[['ed','សម័យប្រឡង',25],['ec','មណ្ឌល',32],['er','បន្ទប់',13],['es','លេខតុ',13]].map(([f,t,w])=>({h:'ប្រឡងសញ្ញាបត្រមធ្យមសិក្សាបឋមភូមិ',sub:t,w,v:s=>f==='ed'?ds(pval(s,f)):pval(s,f)})),{h:'ផ្សេងៗ',w:23,ed:'nt',v:s=>s.p?.nt||''}],
    foot:[seen('ប្រធានមន្ទីរ',I.province),['','បានឃើញ និងឯកភាព',T('នាយក'),'','','',I.principal||''],teach]};
  if(k==='two'){const h=Math.ceil(N/2),side=o=>[no(o),...nm('គោត្តនាម និង នាម',o,14,19),sx(o),{h:'ថ្ងៃខែឆ្នាំកំណើត',w:23,o,v:s=>sl(pval(s,'dob'))},{h:'អតីតសិស្ស',w:13,o,v:s=>pval(s,'ex')},{h:'ផ្សេងៗ',w:12,o,v:()=>''}];
    return{...base,name:'បញ្ជីរាយនាមសិស្ស ៧-៩',rows:h,at:(o,r)=>o&&r+h<N?r+h:o?-1:r,max:6.6,title:[`បញ្ជីរាយនាមសិស្សថ្នាក់ទី ${cls}`,`ឆ្នាំសិក្សា ៖ ${yr}`],cols:[...side(0),...side(1)],foot:[[...seen('នាយកវិទ្យាល័យ',I.commune),'','','',I.principal||''],teach]}}
  if(k==='par')return{...base,name:'បញ្ជីរាយនាមអាណាព្យាបាល',title:[`បញ្ជីរាយនាមអាណាព្យាបាលសិស្សថ្នាក់ទី ${cls}`,`ឆ្នាំសិក្សា ${yr}`],two:1,count,
    cols:[no(),...nm('គោត្តនាម-នាម',0,15,23),sx(),{h:'ឈ្មោះអាណាព្យាបាលសិស្ស (Telegram)',w:46,ed:'tn',v:s=>s.p?.tn||''},{h:'លេខទូរសព្ទ',sub:'Telegram',w:25,ed:'tp',v:s=>s.p?.tp||''},{h:'លេខទូរសព្ទ',sub:'ឪពុក',w:25,v:s=>pval(s,'pf')},{h:'លេខទូរសព្ទ',sub:'ម្ដាយ',w:25,v:s=>pval(s,'pm')},{h:'ផ្សេងៗ',w:20,ed:'pn',v:s=>s.p?.pn||''}],
    foot:[[...seen('នាយកវិទ្យាល័យ',I.province),'','','',I.principal||''],teach]};
  return{...base,name:'បញ្ជីខ្ចីសៀវភៅ',W:297,H:210,min:5,max:6.6,title:[`តារាងសិស្សខ្ចីសៀវភៅ ថ្នាក់ទី ${cls}`,`ឆ្នាំសិក្សា ៖ ${yr}`],two:1,
    cols:[no(),...nm('គោត្តនាម នាមសិស្ស',0,19,27),...BOOKS.map(([b,t])=>({h:t,sub:b,w:13.6,bk:b,v:s=>books(s).has(b)?'✓':''})),{h:'ហត្ថលេខា',w:26,v:()=>''}],
    total:['សរុប',...BOOKS.map(([b])=>L.filter(s=>books(s).has(b)).length)],
    foot:[['','បានឃើញ និងឯកភាព',T('នាយក'),'','','',I.principal||''],[`ធ្វើនៅ${I.commune||dot} , ថ្ងៃទី.........ខែ..............ឆ្នាំ២០.......`,'',T('គ្រូទទួលបន្ទុកថ្នាក់'),'','','',I.teacher||'']]};
}
function heads(d){ // ក្រឡាចំណងជើង៖ {x, n ជួរឈរ, r ជួរដេក, rs, t}
  const o=[],K=d.cols,R=d.two?2:1;
  for(let i=0;i<K.length;){let n=1;if(K[i].sub===undefined){while(K[i+n]?.join)n++;o.push({x:i,n,r:0,rs:R,t:K[i].h})}
    else{while(K[i+n]?.sub!==undefined&&K[i+n].h===K[i].h)n++;o.push({x:i,n,r:0,rs:1,t:K[i].h,bk:K[i].bk});for(let j=0;j<n;j++)o.push({x:i+j,n:1,r:1,rs:1,t:K[i+j].sub})}i+=n}
  return o;
}
const cellv=(d,k,r)=>{const i=d.at(k.o||0,r),s=d.L[i];return s?k.v(s,i):''};
function docs(c){
  for(const b of $('d-tabs').children)b.setAttribute('aria-pressed',b.dataset.d===dk);
  $('v-prof').hidden=dk!=='prof';$('d-doc').hidden=dk==='prof';if(dk==='prof')return prof(c);
  const s=JSON.stringify([cid,dk,loadedStuds,c.name,c.year,c.info,c.dates.doc,[...studs.values()].map(x=>[x.id,x.no,x.name,x.sex,x.p])]);
  $('d-x').disabled=$('d-pdf').disabled=!studs.size;if($('d-date')!==document.activeElement)$('d-date').value=c.dates.doc?.d||ymd(new Date());
  if(s===dsig||(dsig&&$('paper').contains(document.activeElement)&&document.activeElement.matches('input')))return;dsig=s;
  const need=[['school','ឈ្មោះសាលា'],['province','ខេត្ត'],['commune','ឃុំ'],['teacher','ឈ្មោះគ្រូ']].filter(x=>!c.info[x[0]]).map(x=>x[1]);
  $('d-need').hidden=!need.length;$('d-need').firstChild.textContent=`នៅខ្វះ ${need.join(', ')} លើឯកសារ។ `;
  $('d-hint').textContent=dk==='book'?'ចុចក្នុងប្រអប់ ដើម្បីដាក់ ឬដកសញ្ញាធីក។ ចុចឈ្មោះសៀវភៅ ដើម្បីធីកសិស្សទាំងអស់ម្ដង។':dk==='par'?'វាយឈ្មោះ និងលេខ Telegram អាណាព្យាបាល ផ្ទាល់ក្នុងតារាង។ លេខឪពុកម្ដាយយកពីប្រវត្តិរូប។':dk==='list'?'ជួរ «ផ្សេងៗ» វាយផ្ទាល់បាន។ ព័ត៌មានផ្សេងទៀតយកពីប្រវត្តិរូបសិស្ស។':'ទិន្នន័យទាំងអស់យកពីប្រវត្តិរូបសិស្ស។';
  if(!studs.size){$('paper').innerHTML=`<p style="padding:40px;text-align:center">${loadedStuds?'មិនទាន់មានសិស្សទេ។':'កំពុងបើកបញ្ជីសិស្ស…'}</p>`;return}
  const d=doc_(dk),H=heads(d),sum=d.cols.reduce((a,k)=>a+k.w,0),th=r=>H.filter(h=>h.r===r).map(h=>`<th colspan="${h.n}" rowspan="${h.rs}">${h.bk?`<button data-all="${h.bk}">${e(h.t)}</button>`:e(h.t)}</th>`).join('');
  const ln=l=>typeof l==='object'?`<p class="mu">${e(l.t)}</p>`:`<p>${e(l)}</p>`;
  $('paper').className=d.W>d.H?'wide':'';
  $('paper').innerHTML=`<div class="ph">${leadHtml(c)}${d.title.map(x=>`<p class="mu tt">${e(x)}</p>`).join('')}</div>
  <table><colgroup>${d.cols.map(k=>`<col style="width:${k.w/sum*100}%">`).join('')}</colgroup><thead><tr>${th(0)}</tr>${d.two?`<tr>${th(1)}</tr>`:''}</thead><tbody>${Array.from({length:d.rows},(_,r)=>`<tr>${d.cols.map((k,j)=>{const s=d.L[d.at(k.o||0,r)],v=cellv(d,k,r);
    return k.bk?`<td class="bk"><button data-bk="${k.bk}" data-s="${e(s.id)}" aria-pressed="${!!v}" aria-label="${e(s.name+' '+k.h)}">${v}</button></td>`:k.ed?`<td class="ed"><input data-ed="${k.ed}" data-s="${e(s.id)}" value="${e(v)}" maxlength="80" aria-label="${e(s.name+' '+(k.sub||k.h))}"></td>`:`<td class="${k.al?'l':''}${k.join?' j':d.cols[j+1]?.join?' pj':''}">${e(v)}</td>`}).join('')}</tr>`).join('')}</tbody>${d.total?`<tfoot><tr><td colspan="3">${d.total[0]}</td>${d.total.slice(1).map((n,i)=>`<td data-tot="${BOOKS[i][0]}">${n}</td>`).join('')}<td></td></tr></tfoot>`:''}</table>
  ${d.count?`<p class="ct">${e(d.count)}</p>`:''}<div class="pf">${d.foot.map(f=>`<div>${f.map(ln).join('')}</div>`).join('')}</div>`;
}
function setP(id,o){const s=studs.get(id);if(!s)return;const p={...s.p,...o};studs.set(id,{...s,p});put(sp(cid,id),'update',{p})}
function setBook(id,b,on){const x=books(studs.get(id));on?x.add(b):x.delete(b);setP(id,{bk:BOOKS.map(t=>t[0]).filter(t=>x.has(t)).join(',')})}
function paperClick(v){
  const t=v.target.closest('[data-bk]'),h=v.target.closest('[data-all]');
  if(t){const on=t.getAttribute('aria-pressed')!=='true',b=t.dataset.bk;setBook(t.dataset.s,b,on);t.setAttribute('aria-pressed',on);t.textContent=on?'✓':'';$('paper').querySelector(`[data-tot="${b}"]`).textContent=[...studs.values()].filter(s=>books(s).has(b)).length}
  if(h){const b=h.dataset.all,k=cid,A=[...studs.values()],old=A.filter(s=>books(s).has(b)).map(s=>s.id),on=old.length<A.length;for(const s of A)if(books(s).has(b)!==on)setBook(s.id,b,on);dsig='';render();
    toast(`${BOOKS.find(x=>x[0]===b)[1]}៖ ${on?'ធីកសិស្សទាំងអស់':'ដកធីកទាំងអស់'}`,'មិនធ្វើវិញ',()=>{if(cid!==k)return;for(const s of [...studs.values()])if(books(s).has(b)!==old.includes(s.id))setBook(s.id,b,old.includes(s.id));dsig='';render()})}
}
const FH=4.4,footH=d=>(d.count?6:0)+Math.max(...d.foot.map(f=>f.length))*FH+3;
async function docPdf(){
  const d=doc_(dk),{W,H}=d,M=8,{g,q,T,text,rect,blank,tick,push,done}=await kit(W,H),K=(W-2*M)/d.cols.reduce((a,k)=>a+k.w,0),cw=d.cols.map(k=>k.w*K),cx=cw.reduce((a,w)=>[...a,a.at(-1)+w],[M]);
  const hh=d.two?11:9,top=23+d.title.length*6.5+2,fh=footH(d),tot=d.total?6.5:0,bot=H-9;
  const plan=rh=>{const a=[];let n=d.rows,y=M-2+top+hh;for(;;){const t=Math.min(n,Math.max(0,Math.floor((bot-y)/rh+1e-6)));a.push(t);n-=t;y+=t*rh;if(!n){if(y+tot+fh>bot)a.push(0);return a}y=M+hh}};
  let rh=d.min;const np=plan(rh).length;while(rh+.05<=(d.max||6.2)&&plan(rh+.05).length===np)rh+=.05;const slots=plan(rh);
  const head=y=>{for(const h of heads(d)){const x=cx[h.x],w=cx[h.x+h.n]-x,u=hh/(d.two?2:1),b=u*h.rs;rect(x,y+h.r*u,w,b,'#d9edf5');text(h.t,x,y+h.r*u,w,b,{b:true,s:2.8})}return y+hh};
  let r=0;
  for(let p=0;p<slots.length;p++){
    blank();let y=p?M:M-2;
    if(!p){leadPdf({text,T},d.c,W,M,y,5.9);y+=23;d.title.forEach((t,i)=>text(t,M,y+i*6.5,W-2*M,6.5,{s:i?3.7:4.1,f:T}));y+=d.title.length*6.5+2}
    if(slots[p]||!p)y=head(y);
    for(let i=0;i<slots[p];i++,r++,y+=rh)d.cols.forEach((k,j)=>{if(!k.join)rect(cx[j],y,cw[j]+(d.cols[j+1]?.join?cw[j+1]:0),rh);const v=cellv(d,k,r);k.bk?v&&tick(cx[j],y,cw[j],rh):text(v,cx[j],y,cw[j],rh,{al:k.al||'center',s:Math.min(3.1,rh*.64)})});
    if(p===slots.length-1){
      if(tot){rect(cx[0],y,cx[3]-cx[0],tot,'#eef6fa');text(d.total[0],cx[0],y,cx[3]-cx[0],tot,{b:true,s:3});d.total.slice(1).forEach((n,i)=>{rect(cx[3+i],y,cw[3+i],tot,'#eef6fa');text(n,cx[3+i],y,cw[3+i],tot,{b:true,s:3})});rect(cx.at(-2),y,cw.at(-1),tot,'#eef6fa');y+=tot}
      y+=1.5;if(d.count){text(d.count,M,y,W-2*M,6,{s:3.1,al:'left'});y+=6}
      const n=d.foot.length,fw=(W-2*M)/n;d.foot.forEach((f,i)=>f.forEach((l,j)=>{const m=typeof l==='object';text(m?l.t:l,M+i*fw,y+j*FH,fw,FH,{s:m?3.3:2.95,f:m?T:undefined})}));
    }
    if(slots.length>1)text(`${p+1} / ${slots.length}`,M,H-7,W-2*M,5,{s:2.6,col:'#4b616c'});
    await push();
  }
  return done();
}
async function docXlsx(){
  const X=await excel(),d=doc_(dk),z=new X.Workbook(),n=d.cols.length,land=d.W>d.H;
  const F=(o={})=>({name:'Khmer OS Battambang',size:10,...o}),MU={name:'Khmer OS Muol Light',size:10},mid={horizontal:'center',vertical:'middle',wrapText:true},ln={style:'thin'},box={top:ln,left:ln,bottom:ln,right:ln};
  const w=z.addWorksheet(d.name.slice(0,31));w.columns=d.cols.map(k=>({width:Math.max(5,k.w*.56)}));let r=1;
  const line=(a,b,v,o={})=>{w.mergeCells(r,a,r,b);Object.assign(w.getCell(r,a),{value:v||null,font:o.m?MU:F(o.f),alignment:{horizontal:o.al||'center',vertical:'middle'}})};
  leadXlsx(w,d.c,n);r=5;
  for(const t of d.title){line(1,n,t,{m:1});w.getRow(r++).height=21}
  const h0=r,R=d.two?2:1;for(const h of heads(d)){const a=h0+h.r;if(h.n>1||h.rs>1)w.mergeCells(a,h.x+1,a+h.rs-1,h.x+h.n);w.getCell(a,h.x+1).value=h.t}
  for(let i=0;i<R;i++){w.getRow(h0+i).height=i||!land?27:36;for(let j=1;j<=n;j++)Object.assign(w.getCell(h0+i,j),{font:F({bold:true}),alignment:mid,border:box,fill:{type:'pattern',pattern:'solid',fgColor:{argb:'FFD9EDF5'}}})}
  r=h0+R;const r0=r;
  for(let i=0;i<d.rows;i++,r++){w.getRow(r).height=21;d.cols.forEach((k,j)=>{const v=cellv(d,k,i);Object.assign(w.getCell(r,j+1),{value:v===''?null:v,font:k.bk?{name:'Segoe UI Symbol',size:11}:F(),border:{top:ln,bottom:ln,...(k.join?{}:{left:ln}),...(d.cols[j+1]?.join?{}:{right:ln})},alignment:{horizontal:k.al||'center',vertical:'middle',shrinkToFit:true}})})}
  if(d.total){w.mergeCells(r,1,r,3);w.getCell(r,1).value=d.total[0];for(let j=1;j<=n;j++){const q=w.getCell(r,j);if(d.cols[j-1].bk){const a=w.getColumn(j).letter;q.value={formula:`COUNTIF(${a}${r0}:${a}${r-1},"✓")`,result:d.total[j-3]}}Object.assign(q,{font:F({bold:true}),border:box,alignment:mid})}w.getRow(r++).height=22}
  if(d.count){line(1,n,d.count,{al:'left'});w.getRow(r++).height=21}
  const f0=r,m=d.foot.length,len=Math.max(...d.foot.map(f=>f.length)),cut=[0];{const S=d.cols.reduce((a,k)=>a+k.w,0);let a=0,i=1;d.cols.forEach((k,j)=>{a+=k.w;if(i<m&&a>=S*i/m-3){cut.push(j+1);i++}});cut[m]=n}
  for(let i=0;i<len;i++,r++){w.getRow(r).height=20;d.foot.forEach((f,j)=>{const l=f[i];if(l)line(cut[j]+1,cut[j+1],typeof l==='object'?l.t:l,{m:typeof l==='object'})})}
  w.pageSetup={paperSize:9,orientation:land?'landscape':'portrait',fitToPage:true,fitToWidth:1,fitToHeight:land?0:1,horizontalCentered:true,margins:{left:.3,right:.3,top:.35,bottom:.35,header:.15,footer:.15},printTitlesRow:`${h0}:${h0+R-1}`};
  return new Blob([await z.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}

/* ---------- ពិន្ទុគ្រប់មុខវិជ្ជា៖ មួយតារាងសម្រាប់មួយខែ ---------- */
// ពិន្ទុរក្សាទុកក្នុង scores["<ខែ>.<មុខវិជ្ជា>"]។ ខែយកពីតារាងព័ត៌មាន (c.s1, c.s2)។
let ap=ls('ap'),asig='';
const ak=(p,j)=>p+'.'+j,TOP=50;
const aper=c=>[1,2].flatMap(n=>[...c['s'+n].map(m=>({id:m.id,n,t:'ខែ'+m.n.replace(/^ខែ/,''),x:0})),{id:'x'+n,n,t:'ប្រឡងឆមាស',x:1}]);
const atitle=(c,p)=>p.x?`បញ្ជីពិន្ទុប្រឡងឆមាសទី${'១២'[p.n-1]}`:`បញ្ជីពិន្ទុប្រចាំ${p.t}`;
const mkeys=(s,id)=>Object.keys(s.scores||{}).filter(k=>(k===id||k.startsWith(id+'.'))&&val(s,k)!=null);
const gp=(c,p)=>{const i=c.cut.findIndex(t=>p>=t-1e-9);return i<0?5:i};
// និទ្ទេស ២ ជួរជាប់គ្នា៖ 'w' = ល្អ ល្អបង្គួរ មធ្យម ខ្សោយ, 'l' = A–F។ m = មធ្យមភាគទាបបំផុតលើ 50, k = លេខពណ៌
const GC=['#ff0000','#ff00ff','#c00000','#00b050','#0000ff','#000000','#5b6472']; // A B C D E F បោះបង់ តាមគំរូគ្រូ (ត្រូវគ្នានឹង style.css)
const gscale=(c,gk)=>{const at=q=>q/100*TOP;return gk==='w'?[['ល្អ',at(c.cut[1]),0],['ល្អបង្គួរ',at((c.cut[3]+c.cut[2])/2),3],['មធ្យម',at(c.cut[4]),4],['ខ្សោយ',-1,5]].map(([t,m,k])=>({t,m,k})):LET.map((t,i)=>({t,m:i<5?at(c.cut[i]):-1,k:i}))};
const gof=(c,v,y)=>{const S=gscale(c,y);return S.find(x=>v>=x.m-1e-9)||S.at(-1)};
function calc(c,p){
  const L=[...studs.values()].sort((a,b)=>a.no-b.no).map(s=>{const v=c.subj.map(j=>val(s,ak(p,j.id))),h=v.filter(x=>x!=null);return{s,v,sum:h.length?h.reduce((a,b)=>a+b,0):null}});
  const on=L.filter(r=>r.sum!=null),many=on.length>=L.length/2&&on.length>0;
  for(const r of L){r.avg=r.sum==null?null:r2(r.sum/c.div);r.g=r.avg==null?-1:gp(c,r.avg/TOP*100);r.quit=many&&(r.sum==null||r.sum===0);if(r.quit)r.g=-1}
  for(const r of on)r.k=r.quit?null:1+on.filter(o=>o.avg>r.avg).length;
  const F=a=>a.filter(r=>r.s.sex==='ស').length,two=a=>[a.length,F(a)],ok=L.filter(r=>r.g>=0),at=q=>q/100*TOP;
  const mid=(c.cut[3]+c.cut[2])/2; // ល្អបង្គួរ ចាប់ពី 32.5/50 ដូចគំរូ
  return{L,all:two(L),pass:two(ok.filter(r=>r.g<5)),fail:two(ok.filter(r=>r.g===5)),quit:two(L.filter(r=>r.quit)),
    gr:LET.map((_,i)=>two(ok.filter(r=>r.g===i))),
    lv:[['ល្អ',at(c.cut[1]),1e9],['ល្អបង្គួរ',at(mid),at(c.cut[1])],['មធ្យម',at(c.cut[4]),at(mid)],['ខ្សោយ',-1,at(c.cut[4])]].map(([t,a,b])=>[t,a,b,two(ok.filter(r=>r.avg>=a&&r.avg<b))]),
    sub:c.subj.map((j,x)=>LET.map((_,i)=>two(L.filter(r=>r.v[x]!=null&&gp(c,r.v[x]/j.max*100)===i))))};
}
const glab=(c,r,no='–')=>r.quit?[{t:'បោះបង់',k:6},{t:no,k:''}]:r.g<0?[{t:no,k:''},{t:no,k:''}]:[gof(c,r.avg,'w'),gof(c,r.avg,'l')];
function chips(c,P){ // ប៊ូតុងជ្រើសខែ
  return [1,2].map(n=>`<div class="t${n}"><b>ឆមាសទី${'១២'[n-1]}</b>${P.filter(x=>x.n===n).map(x=>`<button data-p="${e(x.id)}" aria-pressed="${x.id===ap}">${e(x.t)}</button>`).join('')}</div>`).join('');
}
function allv(c){
  const P=aper(c);if(!P.some(p=>p.id===ap))ap=P[0].id;const p=P.find(x=>x.id===ap);
  $('a-per').innerHTML=chips(c,P);
  $('a-title').textContent=atitle(c,p);$('v-all').className='t'+p.n;
  const A=calc(c,ap),s=JSON.stringify([cid,ap,loadedStuds,c.subj,A.L.map(r=>[r.s.id,r.s.name,r.s.sex])]);
  $('a-x').disabled=$('a-pdf').disabled=!A.L.length;
  if(s!==asig){asig=s;
    $('agrid').innerHTML=A.L.length?`<thead><tr><th class="no">ល.រ</th><th class="name">គោត្តនាម និង នាម</th><th class="sex">ភេទ</th>${c.subj.map(j=>`<th class="sj"><span>${e(j.n)}</span><small>/${j.max}</small></th>`).join('')}<th>ពិន្ទុ<br>សរុប</th><th>មធ្យម<br>ភាគ</th><th>ចំណាត់<br>ថ្នាក់</th><th colspan="2">និទ្ទេស</th></tr></thead><tbody>${A.L.map((r,i)=>`<tr data-s="${e(r.s.id)}"><td class="no">${i+1}</td><td class="name"><div><span>${e(pval(r.s,'ln'))}</span><span>${e(pval(r.s,'fn'))}</span></div></td><td class="sex">${e(r.s.sex)}</td>${c.subj.map(j=>`<td><input inputmode="decimal" autocomplete="off" data-k="${e(ak(ap,j.id))}" aria-label="${e(r.s.name+' '+j.n)}"></td>`).join('')}<td class="calc"></td><td class="calc"></td><td class="calc"></td><td class="calc"></td><td class="calc"></td></tr>`).join('')}</tbody>`
    :`<tbody><tr><td style="padding:40px 12px;white-space:normal">${loadedStuds?'ថ្នាក់នេះមិនទាន់មានសិស្សទេ។':'កំពុងបើកបញ្ជីសិស្ស…'}</td></tr></tbody>`;afind()}
  const T=new Map([...$('agrid').querySelectorAll('tr[data-s]')].map(t=>[t.dataset.s,t]));
  for(const r of A.L){const tr=T.get(r.s.id);if(!tr)continue;
    tr.querySelectorAll('input').forEach((i,x)=>{const v=r.v[x];if(i!==document.activeElement&&!i.classList.contains('bad')){const t=v==null?'':String(v);if(i.value!==t)i.value=t}i.classList.toggle('low',v!=null&&gp(c,v/c.subj[x].max*100)===5)});
    const k=tr.querySelectorAll('.calc');[r.sum==null?'–':f(r.sum),r.avg==null?'–':r.avg.toFixed(2),r.k??'–',...glab(c,r).map(x=>x.t)].forEach((t,x)=>{if(k[x].textContent!==t+'')k[x].textContent=t});
    k[1].classList.toggle('low',r.g===5);glab(c,r).forEach((x,i)=>k[3+i].dataset.g=x.k)}
  const c2=([a,b])=>`<td>${a?`<b>${a}</b><small>ស្រី ${b}</small>`:'<span>·</span>'}</td>`;
  $('a-sum').innerHTML=!A.L.length?'':[['ចំនួនសិស្ស',A.all],['ជាប់មធ្យមភាគ',A.pass],['ធ្លាក់មធ្យមភាគ',A.fail],['បោះបង់',A.quit],...A.lv.map((l,i)=>[l[0],l[3],[0,3,4,5][i]])].map(([t,[a,b],k])=>`<div><span${k==null?'':` data-g="${k}"`}>${t}</span><b>${a}</b><small>ស្រី ${b}</small></div>`).join('');
  $('a-stat').innerHTML=!A.L.length?'':`<thead><tr><th class="name">និទ្ទេស</th>${c.subj.map(j=>`<th class="sj"><span>${e(j.n)}</span></th>`).join('')}<th>និទ្ទេសរួម</th></tr></thead><tbody>${LET.map((l,i)=>`<tr><td class="name"><b data-g="${i}">${l}</b> ${LAB[i]}</td>${A.sub.map(x=>c2(x[i])).join('')}${c2(A.gr[i])}</tr>`).join('')}</tbody>`;
  $('a-rule').textContent=`មធ្យមភាគ = ពិន្ទុសរុប ÷ ${c.div} (គិតលើ ${TOP})។ និទ្ទេស៖ ${['w','l'].map(y=>{const S=gscale(c,y);return S.slice(0,-1).map(x=>x.t+' ≥ '+r2(x.m)).join(', ')+' ក្រៅពីនោះ '+S.at(-1).t}).join('។ ')}។ ប្រអប់ទទេ មានន័យថាមិនទាន់មានពិន្ទុ។`;
}
function afind(){const q=$('a-find').value.trim().toLowerCase();for(const t of $('agrid').querySelectorAll('tr[data-s]'))t.hidden=!!q&&!studs.get(t.dataset.s).name.toLowerCase().includes(q)}
function subjDlg(){
  const c=C();form={k:'subj'};const row=j=>`<div class="m" data-id="${e(j.id)}"><input value="${e(j.n)}" maxlength="40" aria-label="ឈ្មោះមុខវិជ្ជា"><input value="${e(j.max)}" inputmode="decimal" style="flex:0 0 92px;text-align:center" aria-label="ពិន្ទុអតិបរមា ${e(j.n)}"><button type="button" data-rm aria-label="ដក ${e(j.n)}">✕</button></div>`;
  open(`<form id="jf"><h2 id="dh">កំណត់មុខវិជ្ជា</h2><p class="note">ឈ្មោះមុខវិជ្ជា និងពិន្ទុអតិបរមា។ ការកំណត់នេះប្រើសម្រាប់គ្រប់ខែក្នុងថ្នាក់ ${e(c.name)}។</p><div id="js">${c.subj.map(row).join('')}</div><button type="button" id="j-add" style="margin-top:8px">+ បន្ថែមមុខវិជ្ជា</button>
  <fieldset><label>មេគុណ (ចែកពិន្ទុសរុប)<input id="j-div" inputmode="decimal" value="${e(c.div)}"></label><p class="note" id="j-n"></p></fieldset><p class="err" role="alert"></p><div class="row end"><button type="button" data-x>បោះបង់</button><button class="main">រក្សាទុក</button></div></form>`);
  const er=dlg.querySelector('.err'),read=()=>[...$('js').children].map(d=>({id:d.dataset.id,n:d.children[0].value.trim(),max:num(d.children[1].value)}));
  const hint=()=>{const t=read().reduce((a,j)=>a+(j.max||0),0);$('j-n').textContent=`បើគ្រប់មុខវិជ្ជាខាងលើមានពិន្ទុ៖ សរុបអតិបរមា ${r2(t)} ÷ ${TOP} = ${r2(t/TOP)}`};hint();
  $('jf').oninput=hint;$('j-add').onclick=()=>{$('js').insertAdjacentHTML('beforeend',row({id:'j'+uid(),n:'',max:50}));$('js').lastElementChild.firstElementChild.focus();hint()};
  $('js').onclick=v=>{if(v.target.closest('[data-rm]')){v.target.closest('.m').remove();hint()}};
  $('jf').onsubmit=async v=>{v.preventDefault();const J=read(),d=num($('j-div').value),A=[...studs.values()],P=aper(c).map(p=>p.id);
    if(!loadedStuds)return er.textContent='សូមរង់ចាំបញ្ជីសិស្សបើករួចសិន។';
    if(!J.length||J.some(j=>!j.n||!(j.max>0)))return er.textContent='មុខវិជ្ជានីមួយៗត្រូវមានឈ្មោះ និងពិន្ទុអតិបរមាធំជាង 0។';
    if(!(d>0))return er.textContent='មេគុណត្រូវធំជាង 0។';
    const over=J.find(j=>A.some(s=>P.some(p=>val(s,ak(p,j.id))>j.max)));if(over)return er.textContent=`${over.n} មានពិន្ទុខ្លះលើស ${over.max}។`;
    const keep=new Set(J.map(j=>j.id)),gone=c.subj.filter(j=>!keep.has(j.id)),ch=A.flatMap(s=>gone.flatMap(j=>P.map(p=>ak(p,j.id)).filter(k=>val(s,k)!=null).map(k=>[s.id,k,null])));
    if(ch.length&&!await ask(`${gone.map(j=>j.n).join(', ')} មានពិន្ទុ ${ch.length} រួចហើយ។ ដកចេញ នឹងលុបពិន្ទុទាំងនោះ។`,'ដកចេញ'))return;
    if(ch.length)setScores(ch);saveC({...C(),subj:J,div:d});undo=[];asig='';dlg.close();render()};
}
/* ទាញពិន្ទុពី Excel ឬ Google Sheet */
function readScores(R,c){
  const T=v=>clean(v instanceof Date?'':v).replace(/ /g,'').toLowerCase(),find=v=>{const t=T(v);return t.length<2?-1:c.subj.findIndex(j=>{const n=T(j.n);return n===t||(t.length>3&&(n.includes(t)||t.includes(n)))})};
  const h=R.findIndex(r=>r.some(v=>T(v)==='ភេទ')&&r.filter(v=>find(v)>=0).length>1);if(h<0)return null;
  const col={},H=R[h];H.forEach((v,i)=>{const x=find(v);if(x>=0&&!(x in col))col[x]=i});
  const nm=H.findIndex(v=>/^(គោត្តនាម|ឈ្មោះ)/.test(T(v))),sx=H.findIndex(v=>T(v)==='ភេទ');if(nm<0)return null;
  const mon=R.slice(0,h).flat().map(v=>clean(v instanceof Date?'':v).replace(/^(បញ្ជីពិន្ទុប្រចាំ)?\s*(ខែ)?\s*/,'')).filter(Boolean),out=[];
  for(const r of R.slice(h+1)){if(!sexOf(clean(r[sx])))continue;const name=clean(r.slice(nm,sx).map(clean).join(' '));if(name)out.push({name,v:Object.entries(col).map(([x,i])=>[+x,typeof r[i]==='number'?r[i]:num(clean(r[i]))])})}
  return out.length?{out,cols:Object.keys(col).map(Number),mon}:null;
}
function scoreReview(sheets,src){
  const c=C();let B=null;for(const R of sheets){const t=readScores(R,c);if(t&&(!B||t.out.length>B.out.length))B=t}
  if(!B)return'រកតារាងពិន្ទុមិនឃើញ។ ត្រូវមានជួរឈ្មោះ ភេទ និងឈ្មោះមុខវិជ្ជា។';
  const P=aper(c),by=new Map();for(const s of studs.values()){const k=same(s.name);by.set(k,by.has(k)?null:s.id)}
  const miss=[],hit=[];let n=0,bad=0;for(const o of B.out){const id=by.get(same(o.name));if(!id){miss.push(o.name);continue}for(const[x,v]of o.v){if(v===null)continue;if(!(v>=0&&v<=c.subj[x].max)){bad++;continue}hit.push([id,c.subj[x].id,v]);n++}}
  const guess=P.find(p=>!p.x&&B.mon.includes(p.t.slice(2)))?.id||ap;form={k:'simp'};
  open(`<form id="zf"><h2 id="dh">ពិនិត្យពិន្ទុមុនទាញចូល</h2><p>${e(src)}៖ រកឃើញ <b>${n}</b> ពិន្ទុ សម្រាប់សិស្ស <b>${B.out.length-miss.length}</b> នាក់ ក្នុង <b>${B.cols.length}</b> មុខវិជ្ជា។</p>
  <label>ដាក់ក្នុង<select id="z-p">${P.map(p=>`<option value="${e(p.id)}">ឆមាសទី${'១២'[p.n-1]} · ${e(p.t)}</option>`).join('')}</select></label><p class="note" id="z-w"></p>
  ${miss.length?`<p>ឈ្មោះមិនមានក្នុងថ្នាក់ ${miss.length} នាក់ (រំលង)៖ ${miss.slice(0,8).map(e).join(', ')}${miss.length>8?' …':''}</p>`:''}${bad?`<p>ពិន្ទុ ${bad} លើសអតិបរមា ឬមិនមែនជាលេខ (រំលង)។</p>`:''}
  <div class="row end"><button type="button" data-x>បោះបង់</button><button class="main" ${n?'':'disabled'}>ទាញចូល</button></div></form>`);
  const sel=$('z-p'),warn=()=>{const q=hit.filter(([s,j,v])=>{const o=val(studs.get(s),ak(sel.value,j));return o!=null&&o!==v}).length;$('z-w').textContent=q?`ខែនេះមានពិន្ទុ ${q} ខុសពីឯកសារ ហើយនឹងត្រូវជំនួស។`:''};sel.value=guess;sel.onchange=warn;warn();
  $('zf').onsubmit=v=>{v.preventDefault();const k=cid,ch=hit.filter(h=>studs.has(h[0])).map(([s,j,x])=>[s,ak(sel.value,j),x]),old=ch.map(([s,q])=>[s,q,val(studs.get(s),q)]),back=()=>{if(cid!==k)return;setScores(old);render()};ap=sel.value;ls('ap',ap);setScores(ch);dlg.close();render();remember(back);toast(`បានទាញចូល ${ch.length} ពិន្ទុ`,'មិនធ្វើវិញ',()=>{undo=undo.filter(x=>x!==back);back()})};
  return'';
}
async function scoreFile(f){
  if(!f||!ready2())return;toast('កំពុងអានឯកសារ…');
  try{
    const m=scoreReview(await fromFile(f),f.name);m?toast(m):$('toast').hidden=true;
  }catch(x){console.error(x);toast(x?.message==='lib'?'ទាញយកកម្មវិធី Excel មិនបាន។ សូមពិនិត្យអ៊ីនធឺណិត។':'អានឯកសារនេះមិនបាន។ សូម Save As ជា .xlsx ម្ដងទៀត។')}
}
/* ទាញយក A3 បញ្ឈរ តាមគំរូ */
function sheetA(){
  const c=C(),p=aper(c).find(x=>x.id===ap),A=calc(c,ap);
  return{c,p,A,title:atitle(c,p),
    sumL:[['ចំនួនសិស្ស'],['សរុប',A.all[0]],['ស្រី',A.all[1]],['ជាប់មធ្យមភាគ'],['សរុប',A.pass[0]],['ស្រី',A.pass[1]],['ធ្លាក់មធ្យមភាគ'],['សរុប',A.fail[0]],['ស្រី',A.fail[1]],['បោះបង់'],['សរុប',A.quit[0]],['ស្រី',A.quit[1]]],
    sumR:[['និទ្ទេសរួម','សរុប','ស្រី'],...LET.map((l,i)=>['និទ្ទេស '+l,...A.gr[i]]),['និទ្ទេសរួម','សរុប','ស្រី'],...A.lv.map(l=>[l[0],...l[3]])],
    cell:r=>[r.sum==null?'':r2(r.sum),r.avg==null?'':r.avg.toFixed(2),r.k??'',...glab(c,r,'').map(x=>x.t)]};
}
async function allPdf(){
  const{c,A,title,sumL,sumR,cell}=sheetA(),W=297,H=420,M=9,{g,q,T,text,rect,blank,push,done}=await kit(W,H),J=c.subj,N=J.length;
  const w0=[9,13,17,27,9,...J.map(()=>12),14,14.5,12,15.5,9],K=(W-2*M)/w0.reduce((a,b)=>a+b),cw=w0.map(x=>x*K),cx=cw.reduce((a,w)=>[...a,a.at(-1)+w],[M]),z=5+N;
  const turn=(t,x,y,w,h,o)=>{g.save();g.translate(x*q,(y+h)*q);g.rotate(-Math.PI/2);text(t,0,0,h,w,o);g.restore()};
  // អក្សរនិទ្ទេសមានពណ៌ខុសពីពាក្យខាងមុខ
  const duo=(t,l,k,x,y,w,h,s,bold)=>{t+=' ';g.font=`${bold?700:400} ${s*q}px "Num","Battambang","Khmer OS Battambang",sans-serif`;const m=g.measureText(t).width;g.font=`700 ${s*1.15*q}px "Num","Battambang",sans-serif`;const n=g.measureText(l).width,X=(x+w/2)*q-(m+n)/2,Y=(y+h/2)*q;g.textAlign='left';g.textBaseline='middle';g.fillStyle=GC[k];g.fillText(l,X+m,Y);g.font=`${bold?700:400} ${s*q}px "Num","Battambang","Khmer OS Battambang",sans-serif`;g.fillStyle='#10222c';g.fillText(t,X,Y)};
  const hh=27,top=51,sr=6.4,st=14*sr+5,bot=H-9;
  const plan=rh=>{const a=[];let n=A.L.length,y=M+top+hh;for(;;){const t=Math.min(n,Math.floor((bot-y)/rh+1e-6));a.push(t);n-=t;y+=t*rh;if(!n){if(y+st>bot)a.push(0);return a}y=M+hh}};
  // ជួរសិស្សខ្ពស់ពី 7.8 ដល់ 9 mm ហើយបន្តទៅសន្លឹកបន្ទាប់តាមចំនួនសិស្ស
  let rh=7.8;const np=plan(rh).length;while(rh+.05<=9&&plan(rh+.05).length===np)rh+=.05;const S=plan(rh);let r=0;
  if(S.length>1&&S.at(-1)<6){S[S.length-2]-=6-S.at(-1);S[S.length-1]=6} // កុំឲ្យសន្លឹកចុងមានតែតារាងសរុប
  const head=y=>{const P={b:true,col:'#fff',s:3.7},B='#0078a4';[['ល.រ',0,1],['អត្តលេខ',1,1],['គោត្តនាម និង នាម',2,2],['ភេទ',4,1]].forEach(([t,i,n])=>{rect(cx[i],y,cx[i+n]-cx[i],hh,B);text(t,cx[i],y,cx[i+n]-cx[i],hh,P)});[...J.map(j=>j.n),'ពិន្ទុសរុប','មធ្យមភាគ','ចំណាត់ថ្នាក់','និទ្ទេស'].forEach((t,i)=>{const w=cw[5+i]+(i===N+3?cw[6+i]:0);rect(cx[5+i],y,w,hh,B);turn(t,cx[5+i],y,w,hh,P)});return y+hh};
  for(let p=0;p<S.length;p++){
    blank();let y=M;
    if(!p){leadPdf({text,T},c,W,M,y,7.3,4.4);text(title,M,y+28,W-2*M,11,{s:5.6,f:T,col:'#005a7d'});text(`ថ្នាក់ទី ${c.name}      ឆ្នាំសិក្សា ${c.year}`,M,y+40,W-2*M,8,{s:3.9,f:T});y+=top}
    if(S[p]||!p)y=head(y);
    for(let i=0;i<S[p];i++,r++,y+=rh){const o=A.L[r],bg=r%2?'#eef7fb':'#fff',s=4.1,v=[r+1,pval(o.s,'sid'),pval(o.s,'ln'),pval(o.s,'fn'),o.s.sex,...o.v.map(x=>x??''),...cell(o)];
      v.forEach((t,j)=>{if(j!==3)rect(cx[j],y,cw[j]+(j===2?cw[3]:0),rh,bg);text(t,cx[j],y,cw[j],rh,{s,al:j===2||j===3?'left':'center',b:j>=z,col:j===z?'#b3142a':j>z+2?GC[glab(c,o)[j-z-3].k]||'#10222c':j>z?'#0b4aa8':'#10222c'})})}
    if(p===S.length-1){y+=5;const B='#d9edf5',o={s:3.5},b={s:3.5,b:true};
      sumL.forEach((t,i)=>{const Y=y+i*sr;if(t.length===1){rect(cx[0],Y,cx[2]-cx[0],sr,B);text(t[0],cx[0],Y,cx[2]-cx[0],sr,b)}else{rect(cx[0],Y,cw[0],sr);text(t[0],cx[0],Y,cw[0],sr,o);rect(cx[1],Y,cw[1],sr);text(t[1],cx[1],Y,cw[1],sr,b)}});
      [...LET,'សរុប'].forEach((l,i)=>{const Y=y+i*2*sr;rect(cx[2],Y,cx[4]-cx[2],2*sr,i%2?'#fff':'#f3f9fc');i<6?duo('សិស្សទទួលបាននិទ្ទេស',l,i,cx[2],Y,cx[4]-cx[2],2*sr,3.5,true):text('សរុប',cx[2],Y,cx[4]-cx[2],2*sr,b);['សរុប','ស្រី'].forEach((t,k)=>{rect(cx[4],Y+k*sr,cw[4],sr);text(t,cx[4],Y+k*sr,cw[4],sr,o);J.forEach((_,x)=>{const n=i<6?A.sub[x][i][k]:A.sub[x].reduce((a,v)=>a+v[k],0);rect(cx[5+x],Y+k*sr,cw[5+x],sr,i===6?B:undefined);text(n,cx[5+x],Y+k*sr,cw[5+x],sr,i===6?b:o)})})});
      sumR.forEach((t,i)=>{const Y=y+i*sr,h=t[1]==='សរុប';[[z,2],[z+2,1],[z+3,2]].forEach(([a,n],k)=>{rect(cx[a],Y,cx[a+n]-cx[a],sr,h?B:undefined);!k&&i>0&&i<7?duo('និទ្ទេស',LET[i-1],i-1,cx[a],Y,cx[a+n]-cx[a],sr,3.5,false):text(t[k],cx[a],Y,cx[a+n]-cx[a],sr,h||k?b:o)})})}
    if(S.length>1)text(`${p+1} / ${S.length}`,M,H-7,W-2*M,5,{s:2.8,col:'#4b616c'});
    await push();
  }
  return done();
}
async function allXlsx(){
  const X=await excel(),{c,A,title,sumL,sumR}=sheetA(),J=c.subj,N=J.length,z=6+N,n=z+4,wb=new X.Workbook(),w=wb.addWorksheet(title.slice(0,31),{views:[{state:'frozen',xSplit:5,ySplit:7}]});
  const F=(o={})=>({name:'Khmer OS Battambang',size:11,...o}),MU=s=>({name:'Khmer OS Muol Light',size:s}),mid={horizontal:'center',vertical:'middle',wrapText:true},t0={style:'thin'},box={top:t0,left:t0,bottom:t0,right:t0},fill=a=>({type:'pattern',pattern:'solid',fgColor:{argb:a}}),lt=j=>w.getColumn(j).letter;
  w.columns=[7,9,10,16,7,...J.map(()=>7),9,10,8,11,7].map(x=>({width:x}));
  const put1=(r,a,b,v,font)=>{if(b>a)w.mergeCells(r,a,r,b);Object.assign(w.getCell(r,a),{value:v,font,alignment:mid})};
  leadXlsx(w,c,n,12,26);put1(5,1,n,title,MU(16));put1(6,1,n,`ថ្នាក់ទី ${c.name}      ឆ្នាំសិក្សា ${c.year}`,MU(12));
  w.getRow(5).height=36;w.getRow(6).height=26;
  w.mergeCells(7,3,7,4);w.mergeCells(7,n-1,7,n);['ល.រ','អត្តលេខ','គោត្តនាម និង នាម',null,'ភេទ',...J.map(j=>j.n),'ពិន្ទុសរុប','មធ្យមភាគ','ចំណាត់ថ្នាក់','និទ្ទេស',null].forEach((t,i)=>{const q=w.getCell(7,i+1);if(t)q.value=t;Object.assign(q,{font:F({bold:true,color:{argb:'FFFFFFFF'}}),border:box,fill:fill('FF0078A4'),alignment:{...mid,textRotation:i>4?90:0}})});w.getRow(7).height=92;
  const dv=w.getCell(7,n+3);w.getCell(7,n+2).value='មេគុណ';dv.value=c.div;const D=`$${lt(n+3)}$7`,a=8,b=7+A.L.length,GW=gscale(c,'w'),GL=gscale(c,'l'),R=j=>`$${lt(j)}$${a}:$${lt(j)}$${b}`;
  A.L.forEach((o,i)=>{const r=a+i,V=lt(z),Wc=lt(z+1),from=`${lt(6)}${r}:${lt(5+N)}${r}`;w.getRow(r).height=20;const sid=pval(o.s,'sid');
    const gf=(S,no)=>({formula:`IF(${Wc}${r}="","",${S.slice(0,-1).reduceRight((x,t)=>`IF(${Wc}${r}>=${r2(t.m)},"${t.t}",${x})`,`IF(${Wc}${r}>0,"${S.at(-1).t}","${no}")`)})`,result:o.avg==null?'':o.avg>0?S.find(x=>o.avg>=x.m-1e-9).t:no});
    [i+1,/^\d{1,9}$/.test(sid)?+sid:sid||null,pval(o.s,'ln'),pval(o.s,'fn'),o.s.sex,...o.v.map(x=>x??null),{formula:`IF(COUNT(${from})=0,"",SUM(${from}))`,result:o.sum==null?'':r2(o.sum)},{formula:`IF(${V}${r}="","",ROUND(${V}${r}/${D},2))`,result:o.avg??''},{formula:`IF(OR(${Wc}${r}="",${Wc}${r}=0),"",RANK(${Wc}${r},${R(z+1)}))`,result:o.k??''},gf(GW,'បោះបង់'),gf(GL,'')]
    .forEach((v,j)=>{const q=w.getCell(r,j+1);Object.assign(q,{value:v,font:F(j>=5+N?{bold:true,color:{argb:j===5+N?'FFB3142A':'FF0B4AA8'}}:{}),alignment:{horizontal:j===2||j===3?'left':'center',vertical:'middle',shrinkToFit:true},border:{top:t0,bottom:t0,...(j===3?{}:{left:t0}),...(j===2?{}:{right:t0})}});if(j===1)q.numFmt='0000';if(j===6+N)q.numFmt='0.00';if(i%2)q.fill=fill('FFEEF7FB')})});
  w.addConditionalFormatting({ref:`${lt(n-1)}${a}:${lt(n)}${b}`,rules:[...GW,...GL,{t:'បោះបង់',k:6}].map((x,i)=>({type:'cellIs',operator:'equal',priority:i+1,formulae:[`"${x.t}"`],style:{font:{bold:true,color:{argb:'FF'+GC[x.k].slice(1).toUpperCase()}}}}))}); // ពណ៌ប្ដូរតាមរូបមន្ត
  const s=b+2,C1=(r,j,v,o={})=>Object.assign(w.getCell(r,j),{value:v,font:F({size:10,bold:!!o.b}),border:box,alignment:mid,...(o.h?{fill:fill('FFD9EDF5')}:{})}),M1=(r1,j1,r2_,j2)=>{w.mergeCells(r1,j1,r2_,j2);for(let r=r1;r<=r2_;r++)for(let j=j1;j<=j2;j++)w.getCell(r,j).border=box};
  sumL.forEach((t,i)=>{const r=s+i;if(t.length===1){C1(r,1,t[0],{b:1,h:1});M1(r,1,r,2)}else{C1(r,1,t[0]);C1(r,2,t[1],{b:1})}});
  const duo=(t,i,bold)=>({richText:[{text:t+' ',font:F({size:10,bold})},{text:LET[i],font:F({size:11,bold:true,color:{argb:'FF'+GC[i].slice(1).toUpperCase()}})}]}),sx=R(5);[...LET,0].forEach((l,i)=>{const r=s+i*2;C1(r,3,l?duo('សិស្សទទួលបាននិទ្ទេស',i,true):'សរុប',{b:1});M1(r,3,r+1,4);['សរុប','ស្រី'].forEach((t,k)=>{C1(r+k,5,t);J.forEach((j,x)=>{const Q=R(6+x),L1=lt(6+x),hi=i?`,${Q},"<${r2(c.cut[i-1]/100*j.max)}"`:'',low=i<5?r2(c.cut[i]/100*j.max):0;
    C1(r+k,6+x,l?{formula:`COUNTIFS(${Q},">=${low}"${hi}${k?`,${sx},"ស"`:''})`,result:A.sub[x][i][k]}:{formula:`SUM(${[0,1,2,3,4,5].map(y=>L1+(s+y*2+k)).join(',')})`,result:A.sub[x].reduce((a,v)=>a+v[k],0)},{b:!l,h:!l})})})});
  sumR.forEach((t,i)=>{const r=s+i,h=t[1]==='សរុប';C1(r,z,i>0&&i<7?duo('និទ្ទេស',i-1,false):t[0],{b:h,h});M1(r,z,r,z+1);C1(r,z+2,t[1],{b:1,h});C1(r,z+3,t[2],{b:1,h});M1(r,z+3,r,z+4)});
  for(let r=s;r<s+14;r++)w.getRow(r).height=19;
  w.pageSetup={paperSize:8,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:A.L.length>56?0:1,horizontalCentered:true,margins:{left:.25,right:.25,top:.3,bottom:.3,header:.1,footer:.1},printArea:`A1:${lt(n)}${s+13}`,printTitlesRow:'7:7'};
  return new Blob([await wb.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
/* ---------- តារាងចំណាត់ថ្នាក់ A4៖ ២ ផ្នែក ចែកតាមចំនួនសិស្ស (៥១ នាក់ = ២៦ + ២៥) ---------- */
function rankDoc(){
  const{c,p,A}=sheetA(),I=c.info,end=r=>r.k==null?1e9:r.k;
  const L=[...A.L].sort((a,b)=>end(a)-end(b)||a.s.no-b.s.no).map((r,i)=>({no:i+1,ln:pval(r.s,'ln'),fn:pval(r.s,'fn'),sex:r.s.sex,sum:r.sum==null?'':r2(r.sum),avg:r.avg==null?'':r.avg.toFixed(2),k:r.k??'',...(x=>({g:x.t,gc:GC[x.k]||'#10222c'}))(glab(c,r,'')[r.quit?0:1])}));
  const dt=c.dates[p.id]||{},pt=c.dates['p_'+p.id]||{},day='ថ្ងៃ...............ខែ..............ឆ្នាំ................ព.ស.២៥៧...',sol=`${I.commune||'................'}, ថ្ងៃទី.........ខែ..............ឆ្នាំ២០២...`;
  return{c,p,L,h:Math.ceil(L.length/2),title:p.x?`ចំណាត់ថ្នាក់ប្រឡងឆមាសទី${'១២'[p.n-1]}`:`ចំណាត់ថ្នាក់ប្រចាំ${p.t}`,sub:`ថ្នាក់ទី ${c.name}      ឆ្នាំសិក្សា៖ ${c.year}`,
    sl:A.gr,sr:[['សិស្សសរុបមានចំនួន',A.all],['សិស្សជាប់មធ្យមភាគចំនួន',A.pass],['សិស្សធ្លាក់មធ្យមភាគចំនួន',A.fail],['សិស្សបោះបង់ការសិក្សា',A.quit]],
    // [ជួរទី, អក្សរ, 1 = Moul]
    boss:[[1,'បានឃើញ និងឯកភាព'],[2,pt.l||day],[3,pt.s||sol],[4,I.ptitle||'នាយកសាលា',1],[8,I.principal||'']],teach:[[0,dt.l||day],[1,dt.s||sol],[2,'គ្រូទទួលបន្ទុកថ្នាក់',1],[6,I.teacher||'']]};
}
const RH=['ល.រ','គោត្តនាម និង នាម','ភេទ','ពិ.សរុប','ម.ភាគ','ចំ.ថ្នាក់','និទ្ទេស'],rcell=o=>o?[o.no,o.ln,o.fn,o.sex,o.sum,o.avg,o.k,o.g]:Array(8).fill('');
const pad=v=>v>0&&v<10?'0'+v:String(v),rside=(d,i)=>[d.L[i],d.L[i+d.h]];
function needs(el,c){ // ប្រាប់ព័ត៌មានដែលនៅខ្វះលើឯកសារ
  const m=aper(c).find(p=>p.id===ap),no=k=>!(c.dates[k]?.l||c.dates[k]?.s),need=[no(ap)&&`កាលបរិច្ឆេទ${m.t} របស់គ្រូបន្ទុកថ្នាក់`,no('p_'+ap)&&`កាលបរិច្ឆេទ${m.t} របស់នាយកសាលា`,!c.info.teacher&&'ឈ្មោះគ្រូ',!c.info.principal&&'ឈ្មោះនាយក',!c.info.province&&'ខេត្ត',!c.info.school&&'ឈ្មោះសាលា'].filter(Boolean);
  $(el).hidden=!need.length;$(el).firstChild.textContent=`នៅខ្វះ ${need.join(', ')}។ `;
}
function rankv(c){
  const P=aper(c);if(!P.some(p=>p.id===ap))ap=P[0].id;$('k-per').innerHTML=chips(c,P);
  $('v-rk').className='t'+P.find(p=>p.id===ap).n;$('k-x').disabled=$('k-pdf').disabled=!studs.size;
  $('k-need').hidden=true;if(!studs.size){$('rkp').innerHTML=`<p style="padding:40px;text-align:center">${loadedStuds?'មិនទាន់មានសិស្សទេ។':'កំពុងបើកបញ្ជីសិស្ស…'}</p>`;return}
  needs('k-need',c);
  const d=rankDoc(),num=(a,t)=>`<b class="r">${a[0]}</b><span>នាក់</span><span>ស្រីចំនួន</span><b class="b">${pad(a[1])}</b><span>នាក់</span>`;
  const sig=f=>`<div>${Array.from({length:9},(_,i)=>{const l=f.find(x=>x[0]===i);return`<p${l?.[2]?' class="mu"':''}>${e(l?.[1]||'')}</p>`}).join('')}</div>`;
  $('rkp').innerHTML=`<div class="ph">${leadHtml(c)}</div><p class="mu tt">${e(d.title)}</p><p class="mu tt">${e(d.sub)}</p>
  <table><colgroup>${[0,1].map(()=>[7,15,20,8,13,13,11,10].map(w=>`<col style="width:${w/1.94}%">`).join('')).join('')}</colgroup><thead><tr>${[0,1].map(()=>RH.map((t,i)=>`<th${i===1?' colspan="2"':''}>${t}</th>`).join('')).join('')}</tr></thead><tbody>${Array.from({length:d.h},(_,i)=>`<tr>${rside(d,i).map(o=>rcell(o).map((v,j)=>`<td class="k${j}"${j===7&&o?` style="color:${o.gc}"`:''}>${e(v)}</td>`).join('')).join('')}</tr>`).join('')}</tbody></table>
  <div class="st"><div>${d.sl.map((a,i)=>`<p><span>សិស្សនិទ្ទេស <b style="color:${GC[i]}">${LET[i]}</b> មានចំនួន</span>${num(a)}</p>`).join('')}</div><div>${d.sr.map(([t,a])=>`<p><span>${t}</span>${num(a)}</p>`).join('')}</div></div><div class="pf">${sig(d.boss)}${sig(d.teach)}</div>`;
}
async function rankPdf(){
  const d=rankDoc(),W=210,H=297,M=8,{g,q,T,text,rect,blank,push,done}=await kit(W,H),BL='#0000ff',HF='#d9e2f3',hw=(W-2*M)/2,cw=[7,15,20,8,13,13,11,10],cx=cw.reduce((a,w)=>[...a,a.at(-1)+w],[0]);
  const top=50,hh=8,sh=5.6,lh=4.8,tail=2+6*sh+1+9*lh,bot=H-7;
  let rh=Math.min(7.4,(bot-tail-top-hh)/Math.max(d.h,1)),slots=[d.h];
  if(rh<4.7){rh=6;slots=[];let n=d.h,y=top+hh;for(;;){const t=Math.min(n,Math.floor((bot-4-y)/rh));slots.push(t);n-=t;y+=t*rh;if(!n){if(y+tail>bot-4)slots.push(0);break}y=M+hh}} // ថ្នាក់ធំ៖ បន្តសន្លឹកទី២
  const run=(a,x,y,h,s)=>{let X=x*q;g.textAlign='left';g.textBaseline='middle';for(const[t,col,b]of a){g.font=`${b?700:400} ${s*q}px "Num","Battambang","Khmer OS Battambang",sans-serif`;g.fillStyle=col||'#10222c';g.fillText(t,X,(y+h/2)*q);X+=g.measureText(t).width}};
  const nums=(a,x,y)=>{[[a[0],8,'#ff0000',1],['នាក់',10],['ស្រីចំនួន',16],[pad(a[1]),8,BL,1],['នាក់',10]].reduce((X,[t,w,col,b])=>{text(t,X,y,w,sh,{s:3,col,b:!!b});return X+w},x)};
  let r=0;
  for(let p=0;p<slots.length;p++){
    blank();let y=M;
    if(!p){leadPdf({text,T},d.c,W,M,y,6.4);text(d.title,M,y+25,W-2*M,8,{s:4.3,f:T,col:BL});text(d.sub,M,y+33,W-2*M,7,{s:3.6,f:T,col:BL});y=top}
    if(slots[p]||!p){for(const x of[M,M+hw])RH.forEach((t,i)=>{const a=i>1?i+1:i,b=i?i+2:1;rect(x+cx[a],y,cx[b]-cx[a],hh,HF);text(t,x+cx[a],y,cx[b]-cx[a],hh,{s:i===1?3:2.6,f:T})});y+=hh}
    for(let i=0;i<slots[p];i++,r++,y+=rh)rside(d,r).forEach((o,z)=>rcell(o).forEach((v,j)=>{const x=M+z*hw+cx[j];if(j!==2)rect(x,y,cw[j]+(j===1?cw[2]:0),rh,j?undefined:HF);text(v,x,y,cw[j],rh,{s:Math.min(3.3,rh*.6),al:j===1||j===2?'left':'center',b:j>5,col:j===7&&o?o.gc:j===6?'#ff0000':'#10222c'})}));
    if(p===slots.length-1){y+=2;
      d.sl.forEach((a,i)=>{const Y=y+i*sh;run([['សិស្សនិទ្ទេស '],[LET[i],GC[i],1],[' មានចំនួន']],M+2,Y,sh,3);nums(a,M+41,Y)});
      d.sr.forEach(([t,a],i)=>{const Y=y+i*sh;run([[t]],M+hw+3,Y,sh,3);nums(a,M+hw+43,Y)});y+=6*sh+1;
      [d.boss,d.teach].forEach((f,i)=>f.forEach(([n,t,m])=>text(t,M+i*hw,y+n*lh,hw,lh,{s:m?3.3:3,f:m?T:undefined})))}
    if(slots.length>1)text(`${p+1} / ${slots.length}`,M,H-7,W-2*M,5,{s:2.6,col:'#4b616c'});
    await push();
  }
  return done();
}
async function rankXlsx(){
  const X=await excel(),d=rankDoc(),z=new X.Workbook(),w=z.addWorksheet(d.title.slice(0,31)),RED='FFFF0000',BLU='FF0000FF';
  const F=(o={})=>({name:'Khmer OS Battambang',size:9,...o}),MU=(s,c)=>({name:'Khmer OS Muol Light',size:s,...(c?{color:{argb:c}}:{})}),t0={style:'thin'},box={top:t0,left:t0,bottom:t0,right:t0},HF={type:'pattern',pattern:'solid',fgColor:{argb:'FFD9E2F3'}};
  w.columns=[0,1].flatMap(()=>[4.5,9,11,5,8,8,7,7]).map(x=>({width:x}));
  const at=(r,a,b,v,font,al='center')=>{if(b>a)w.mergeCells(r,a,r,b);Object.assign(w.getCell(r,a),{value:v===''?null:v,font,alignment:{horizontal:al,vertical:'middle',shrinkToFit:true}})};
  leadXlsx(w,d.c,16);
  at(5,1,16,d.title,MU(12,BLU));at(6,1,16,d.sub,MU(10,BLU));w.getRow(5).height=26;w.getRow(6).height=21;
  for(const o of[0,8]){w.mergeCells(7,o+2,7,o+3);RH.forEach((t,i)=>w.getCell(7,o+(i>1?i+2:i+1)).value=t);for(let j=1;j<9;j++)Object.assign(w.getCell(7,o+j),{font:MU(8),fill:HF,border:box,alignment:{horizontal:'center',vertical:'middle',shrinkToFit:true}})}w.getRow(7).height=22;
  for(let i=0;i<d.h;i++){const r=8+i;w.getRow(r).height=18;rside(d,i).forEach((o,s)=>rcell(o).forEach((v,j)=>{const q=w.getCell(r,s*8+j+1);Object.assign(q,{value:v===''?null:j===5?+v:v,font:F(j>5?{bold:true,color:{argb:j===7&&o?'FF'+o.gc.slice(1).toUpperCase():RED}}:{}),border:{top:t0,bottom:t0,...(j===2?{}:{left:t0}),...(j===1?{}:{right:t0})},alignment:{horizontal:j===1||j===2?'left':'center',vertical:'middle',shrinkToFit:true}});if(j===5)q.numFmt='0.00';if(!j)q.fill=HF}))}
  let r=8+d.h;const nums=(a,o)=>{at(r,o+4,o+4,a[0],F({bold:true,color:{argb:RED}}));at(r,o+5,o+5,'នាក់',F(),'left');at(r,o+6,o+6,'ស្រីចំនួន',F());at(r,o+7,o+7,a[1],F({bold:true,color:{argb:BLU}}));w.getCell(r,o+7).numFmt='0#';at(r,o+8,o+8,'នាក់',F(),'left')};
  d.sl.forEach((a,i)=>{w.getRow(r).height=18;at(r,1,3,{richText:[{text:'សិស្សនិទ្ទេស ',font:F()},{text:LET[i],font:F({bold:true,color:{argb:'FF'+GC[i].slice(1).toUpperCase()}})},{text:' មានចំនួន',font:F()}]},F());nums(a,0);const s=d.sr[i];if(s){at(r,9,11,s[0],F(),'right');nums(s[1],8)}r++});
  for(let i=0;i<9;i++)w.getRow(r+i).height=18;[d.boss,d.teach].forEach((f,i)=>f.forEach(([n,t,m])=>at(r+n,i*8+1,i*8+8,t,m?MU(9):F())));
  w.pageSetup={paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:d.h>33?0:1,horizontalCentered:true,margins:{left:.3,right:.3,top:.35,bottom:.35,header:.15,footer:.15},printArea:`A1:P${r+8}`,printTitlesRow:'7:7'};
  return new Blob([await z.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
/* ---------- តារាងកិត្តិយស៖ សិស្សពូកែ ៥ នាក់ ៥ ទម្រង់ គូរលើ canvas តែមួយ សម្រាប់មើល PDF និងរូបភាព ---------- */
const HD=[['ក្បាច់មាស',210,297,hbKbach],['វេទិកាជ័យ',297,210,hbPodium],['អង្គរ',210,297,hbAngkor],['ទំនើប',297,210,hbModern],['ផ្កាឈូក',210,297,hbLotus]];
const HV=['ល្អប្រសើរ','ល្អណាស់','ល្អ','ល្អបង្គួរ','មធ្យម'],HL=['ការសិក្សា','សីលធម៌','ពលកម្ម'];
let hk=Math.min(4,Math.max(0,+ls('hk')||0)),hsig='',hrun=0,hbox=[];const himg=new Map();
const hphoto=id=>new Promise(ok=>{const u=ls('ph-'+id);if(!u)return ok(null);const h=himg.get(id);if(h?.src===u)return ok(h);const i=new Image();i.onload=()=>{himg.set(id,i);ok(i)};i.onerror=()=>ok(null);i.src=u});
const hrat=(s,id)=>{const a=String(s.p?.['h_'+id]||'').split('|');return HL.map((_,i)=>HV.includes(a[i])?a[i]:'ល្អ')};
function honorDoc(){
  const{c,p,A}=sheetA(),d=rankDoc(),on=A.L.filter(r=>r.k!=null).sort((a,b)=>a.k-b.k||a.s.no-b.s.no);
  const line=(f,i)=>f.find(x=>x[0]===i)?.[1]||'';
  return{c,p,left:lead(c),top:on.slice(0,5).map(r=>({id:r.s.id,name:(pval(r.s,'ln')+'  '+pval(r.s,'fn')).trim(),k:r.k,v:hrat(r.s,p.id)})),tie:on[5]&&on[5].k===on[4].k?on.filter(r=>r.k===on[4].k).length:0,
    when:p.x?`ប្រឡងឆមាសទី${'១២'[p.n-1]}`:`ប្រចាំ${p.t}`,cls:`ថ្នាក់ទី ${c.name}`,year:`ឆ្នាំសិក្សា ${c.year}`,
    boss:[1,2,3,4,8].map(i=>line(d.boss,i)),teach:[0,1,2,6].map(i=>line(d.teach,i))};
}
/* ឧបករណ៍គូរ៖ ឯកតាជា mm */
function hbPen(k,W,H,d,pic){
  const{g,q,T}=k,B='"Num","Battambang","Khmer OS Battambang",sans-serif',box=[];
  const tx=(t,x,y,s,{col='#10222c',f,b,al='center',max}={})=>{t=String(t??'');if(!t)return;g.save();g.setTransform(1,0,0,1,0,0);g.textBaseline='middle';g.textAlign=al;g.fillStyle=col;let z=s;const set=()=>g.font=`${b?700:400} ${z*q}px ${f?T:B}`;set();if(max)while(z>1.6&&g.measureText(t).width>max*q){z-=.1;set()}g.fillText(t,x*q,y*q);g.restore()};
  const grad=(x0,y0,x1,y1,...a)=>{const r=g.createLinearGradient(x0,y0,x1,y1);a.forEach((c,i)=>r.addColorStop(i/(a.length-1),c));return r};
  const rr=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)},circ=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,7)};
  const fill=c=>{g.fillStyle=c;g.fill()},stroke=(c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.stroke()};
  const petal=(x,y,l,w,a,c,o)=>{g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(w*.75,-l*.3,w*.5,-l*.75,0,-l);g.bezierCurveTo(-w*.5,-l*.75,-w*.75,-l*.3,0,0);if(c)fill(c);if(o)stroke(o,.25);g.restore()};
  const lotus=(x,y,r,out,mid,inn,ln)=>{for(const a of[-1.35,1.35,-1.05,1.05])petal(x,y,r,r*.5,a,out,ln);for(const a of[-.7,.7])petal(x,y,r*1.02,r*.52,a,mid,ln);for(const a of[-.34,.34])petal(x,y,r*1.05,r*.5,a,mid,ln);petal(x,y,r*1.1,r*.52,0,inn,ln)};
  const MET={1:['#fff3b0','#e2a411','#8a5a00'],2:['#ffffff','#b4bdc9','#4d5765'],3:['#ffdcc0','#c9783f','#6d3512']};
  const medal=(x,y,r,n)=>{const[a,m,z]=MET[n]||['#dcecff','#3f78c9','#123a75'];g.beginPath();for(let i=0;i<40;i++){const t=i*Math.PI/20,u=i%2?r*1.16:r*1.04;g.lineTo(x+Math.cos(t)*u,y+Math.sin(t)*u)}g.closePath();fill(m);circ(x,y,r*.92);fill(grad(x-r,y-r,x+r,y+r,a,m));stroke('#fff',r*.07);tx(kh(n),x,y+r*.13,r*1.2,{b:true,col:z})};
  const face=(s,x,y,w,h,path,bg,fg)=>{g.save();path();g.clip();g.fillStyle=bg;g.fillRect(x,y,w,h);const i=pic.get(s.id);
    if(i){const u=Math.max(w/i.width,h/i.height),a=i.width*u,b=i.height*u;g.imageSmoothingQuality='high';g.drawImage(i,x+(w-a)/2,y+(h-b)*.3,a,b)}
    else{const X=x+w/2,m=Math.min(w,h);circ(X,y+h*.42,m*.19);fill(fg);g.beginPath();g.ellipse(X,y+h*.42+m*.62,m*.36,m*.37,0,0,7);fill(fg)}g.restore()};
  const rate=(s,x,y,w,o)=>{const c=w/3;HL.forEach((t,i)=>{const X=x-w/2+c*(i+.5);tx(t,X,y,o.s||2.7,{col:o.lab,max:c-.8});tx(s.v[i],X,y+(o.g||4.6),(o.s||2.7)*1.16,{col:o.val,b:true,max:c-.8});if(i&&o.ln){g.beginPath();g.moveTo(x-w/2+c*i,y-1.6);g.lineTo(x-w/2+c*i,y+(o.g||4.6)+1.6);stroke(o.ln,.2)}})};
  const orn=(x,y,c)=>{for(const s of[-1,1]){g.beginPath();g.moveTo(x+s*3,y);g.lineTo(x+s*14,y);stroke(c,.3)}g.beginPath();g.moveTo(x,y-1.5);g.lineTo(x+1.5,y);g.lineTo(x,y+1.5);g.lineTo(x-1.5,y);fill(c)};
  const head=(y,m,cl,cr=cl,s=3.6)=>{KH2.forEach((t,i)=>tx(t,W/2,y+i*6.4,s+.5-i*.2,{f:1,col:cr}));d.left.forEach((t,i)=>tx(t,m,y+13.4+i*6.2,s,{f:1,col:cl,al:'left',max:W/2-m}))};
  const sign=(y,x0,x1,col='#10222c',tc=col)=>{const w=(x1-x0)/2,L=4.7,a=x0+w/2,b=x1-w/2,o={col,max:w-3};[0,1,2].forEach(i=>tx(d.boss[i],a,y+i*L,2.9,o));tx(d.boss[3],a,y+3.1*L,3.2,{f:1,col:tc,max:w-3});tx(d.boss[4],a,y+6.9*L,3.3,{col,b:true});[0,1].forEach(i=>tx(d.teach[i],b,y+i*L,2.9,o));tx(d.teach[2],b,y+2.1*L,3.2,{f:1,col:tc});tx(d.teach[3],b,y+6.9*L,3.3,{col,b:true})};
  const hit=(s,x,y,w,h)=>box.push([s.id,x/W,y/H,w/W,h/H]);
  return{g,W,H,d,tx,grad,rr,circ,fill,stroke,petal,lotus,medal,face,rate,orn,head,sign,hit,box};
}
/* ១. ក្បាច់មាស៖ ស៊ុមក្រហមចាស់ ត្របកឈូកមាស រូបរាងពងក្រពើ */
function hbKbach(z){
  const{g,W,H,d,tx,grad,rr,fill,stroke,petal,lotus,medal,face,rate,head,sign,hit}=z,R='#7d0f24',G='#d9a520',GL='#f8e08e',gold=(x,y,w,h)=>grad(x,y,x+w,y+h,'#b47b0a',GL,'#d09a1c',GL,'#a86f08');
  g.fillStyle='#fff';g.fillRect(0,0,W,H);rr(5,5,W-10,H-10,1);fill(R);
  const m=5,b=9,step=(L)=>L/Math.round(L/6.2);
  for(const[len,f]of[[W-2*m-2*b,(t)=>[[m+b+t,m+b-1,0],[m+b+t,H-m-b+1,Math.PI]]],[H-2*m-2*b,(t)=>[[m+b-1,m+b+t,-Math.PI/2],[W-m-b+1,m+b+t,Math.PI/2]]]]){const u=step(len);for(let t=u/2;t<len;t+=u)for(const[x,y,a]of f(t)){petal(x,y,7,6.6,a,G);petal(x,y,5,4,a,R);petal(x,y,3.2,2.2,a,GL)}}
  for(const[x,y]of[[m+b/2,m+b/2],[W-m-b/2,m+b/2],[m+b/2,H-m-b/2],[W-m-b/2,H-m-b/2]]){g.fillStyle=R;g.fillRect(x-4.5,y-4.5,9,9);for(let i=0;i<8;i++)petal(x,y,4.2,3,i*Math.PI/4,i%2?GL:G)}
  rr(m+b,m+b,W-2*m-2*b,H-2*m-2*b,0);fill('#fff');stroke(gold(0,0,W,H),1.1);rr(m+b+1.8,m+b+1.8,W-2*m-2*b-3.6,H-2*m-2*b-3.6,0);stroke(G,.25);
  head(22,20,R);tx('តារាងកិត្តិយស',W/2,55.5,11.5,{f:1,col:R});tx(`${d.when}     ${d.cls}     ${d.year}`,W/2,67.5,4,{f:1,col:'#9a6a00',max:160});
  const P=[[105,76,34,44],[48,97,28,36],[162,97,28,36],[74,170,28,36],[136,170,28,36]];
  d.top.forEach((s,i)=>{const[x,y,w,h]=P[i],cy=y+h/2,el=(k)=>()=>{g.beginPath();g.ellipse(x,cy,w/2+k,h/2+k,0,0,7)};
    for(const t of[1,-1]){g.save();g.translate(x,cy);g.scale(t,1);for(let j=0;j<9;j++){const o=Math.PI/2+.35+j*.235;petal(Math.cos(o)*(w/2+3.3),Math.sin(o)*(h/2+3.3),i?4.6:5.6,i?2.5:3,o+Math.PI*1.5-.55+Math.PI,j%2?G:'#b98512')}g.restore()}
    el(2.2)();fill(gold(x-w/2,y,w,h));el(1)();fill(R);face(s,x-w/2,y,w,h,el(0),'#fbf1dc','#e3cf9f');medal(x,y+h+1.2,i?4.6:5.6,s.k);
    const Y=y+h+(i?12:13.5),q=i?25:30;g.beginPath();g.moveTo(x-q-4,Y);g.lineTo(x-q,Y-4.2);g.lineTo(x+q,Y-4.2);g.lineTo(x+q+4,Y);g.lineTo(x+q,Y+4.2);g.lineTo(x-q,Y+4.2);g.closePath();fill(R);stroke(G,.5);tx(s.name,x,Y+.2,i?4:4.8,{f:1,col:'#ffe9a8',max:q*2-3});
    rate(s,x,Y+9,i?50:56,{lab:'#6b4a12',val:R,ln:'#d9b65a'});hit(s,x-w/2-3,y-2,w+6,h+26)});
  sign(243,22,W-22,'#3a1a12',R);
}
/* ២. វេទិកាជ័យ៖ កាំពន្លឺខៀវ និងជើងទម្រ ៥ កម្រិត */
function hbPodium(z){
  const{g,W,H,d,tx,grad,rr,circ,fill,medal,stroke,face,rate,head,sign,hit}=z,F=163;
  g.fillStyle='#fff';g.fillRect(0,0,W,H);g.save();g.beginPath();g.rect(0,0,W,F);g.clip();g.fillStyle=grad(0,0,0,F,'#0a1f5c','#1548b8','#3c8df0');g.fillRect(0,0,W,F);
  const X=W/2,Y=84;for(let i=0;i<28;i++){const a=i*Math.PI/14;g.beginPath();g.moveTo(X,Y);g.arc(X,Y,230,a,a+Math.PI/28);g.closePath();g.fillStyle='rgba(255,255,255,.055)';g.fill()}
  const u=g.createRadialGradient(X,Y,5,X,Y,62);u.addColorStop(0,'rgba(255,226,120,.75)');u.addColorStop(1,'rgba(255,226,120,0)');g.fillStyle=u;g.fillRect(0,0,W,F);
  let r=7;const rnd=()=>(r=r*16807%2147483647)/2147483647;for(let i=0;i<70;i++){const x=rnd()*W,y=rnd()*120,c=['#ffd23f','#ffffff','#ff5d8f','#58e0c0'][i%4];if(Math.abs(x-X)<80&&y<52||y<34&&(x<82||x>W-82))continue;g.save();g.translate(x,y);g.rotate(rnd()*3);g.fillStyle=c;g.fillRect(-.9,-.45,1.8,.9);g.restore()}
  g.restore();
  head(8,9,'#fff','#fff',3.4);tx('តារាងកិត្តិយស',X,28,10,{f:1,col:'#ffd84d'});tx(d.when,X,39.5,4.4,{f:1,col:'#fff'});tx(`${d.cls}     ${d.year}`,X,47,3.7,{f:1,col:'#dbe8ff',max:100});
  const P=[[148.5,54,108,20],[95.5,52,118,17],[201.5,52,122,17],[43.5,50,129,15.5],[253.5,50,129,15.5]],C=[['#ffe98a','#f0ac12'],['#eef2f7','#aab6c6'],['#ffd2ad','#d5834a'],['#cfe4ff','#5c9df0'],['#cfe4ff','#5c9df0']],K=['#5b3a00','#26313f','#552608','#0a2f6b','#0a2f6b'];
  for(const i of[3,4,1,2,0]){const s=d.top[i],[x,w,y,rd]=P[i];
    g.fillStyle=grad(0,y,0,F,...C[i]);g.fillRect(x-w/2,y,w,F-y);g.fillStyle='rgba(255,255,255,.65)';g.fillRect(x-w/2,y,w,2.2);g.fillStyle='rgba(0,0,0,.10)';g.fillRect(x-w/2,y,.8,F-y);if(!s)continue;
    const cy=y-rd-1.2;circ(x,cy,rd+1.7);fill('#fff');circ(x,cy,rd+.8);fill(C[i][1]);face(s,x-rd,cy-rd,rd*2,rd*2,()=>circ(x,cy,rd),'#eef4ff','#b9cdec');
    if(!i){g.beginPath();const t=cy-rd-2;g.moveTo(x-7,t);g.lineTo(x-8.5,t-7);g.lineTo(x-4,t-3.4);g.lineTo(x,t-9);g.lineTo(x+4,t-3.4);g.lineTo(x+8.5,t-7);g.lineTo(x+7,t);g.closePath();fill('#ffd23f');stroke('#a86a00',.35)}
    medal(x+rd*.74,cy+rd*.72,i?4.3:5,s.k);tx(s.name,x,y+9.5,i?4.3:5.2,{f:1,col:K[i],max:w-4});rate(s,x,y+19,w-4,{lab:K[i],val:K[i],ln:'rgba(0,0,0,.22)',s:2.7});if(i<3){const v=F-y-27;tx(kh(s.k),x,y+27+v*.55,v*.92,{b:true,col:'rgba(255,255,255,.5)'})}hit(s,x-w/2,cy-rd-2,w,F-cy+rd)}
  g.fillStyle='#0a1f5c';g.fillRect(0,F,W,1.6);sign(170,20,W-20,'#14233f','#0a1f5c');
}
/* ៣. អង្គរ៖ មេឃព្រលប់ ព្រះអាទិត្យមាស និងប្រាសាទ */
function hbAngkor(z){
  const{g,W,H,d,tx,grad,circ,fill,stroke,medal,face,rate,head,sign,hit,petal}=z,F=245,N='#150b38';
  g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle=grad(0,0,0,F,'#1a0f45','#3c1763','#8c2468','#e2603f','#ffb54a');g.fillRect(0,0,W,F);
  let r=11;const rnd=()=>(r=r*16807%2147483647)/2147483647;for(let i=0;i<60;i++){circ(rnd()*W,rnd()*80,.15+rnd()*.3);fill('rgba(255,255,255,.55)')}
  const u=g.createRadialGradient(W/2,200,20,W/2,200,80);u.addColorStop(0,'rgba(255,236,150,.9)');u.addColorStop(1,'rgba(255,200,90,0)');g.fillStyle=u;g.fillRect(0,110,W,F-110);circ(W/2,206,31);fill(grad(0,175,0,237,'#fff3b8','#ffc23d'));
  const pr=new Path2D('M20 0c.6 5 2 8 4 11h2.5c0 5 2.5 7 3.5 11h2.5c0 5 2 7 2.500 11H37.500V64h-35V33H5c.5-4 2.500-6 2.500-11H10c1-4 3.500-6 3.500-11H16c2-3 3.400-6 4-11z'),bs=new Path2D('M62 72h138l5 8H57zM30 80h202l7 9H23zM8 100h246v6H8zM0 109h262v9H0zM14 89h234v11H14zM8 106h246v3H8z');
  g.save();g.translate(W/2,F);g.scale(.41,.41);g.translate(-131,-118);g.fillStyle=N;for(const[x,y,w]of[[111,10,40],[72,30,30],[160,30,30],[38,46,22],[202,46,22]]){g.save();g.translate(x,y);g.scale(w/40,w/40);g.fill(pr);g.restore()}g.fill(bs);g.fillStyle='#ffc23d';for(let x=24;x<240;x+=8)if(x<118||x>140)g.fillRect(x,91,2.4,7);g.beginPath();g.moveTo(125,118);g.lineTo(125,96);g.quadraticCurveTo(131,87,137,96);g.lineTo(137,118);g.fill();g.restore();
  g.fillStyle=N;g.fillRect(0,F-1,W,3);g.fillStyle='#ffc23d';for(let x=3;x<W;x+=6)petal(x,F+6,4.4,4.6,0,'#e2a411');g.fillRect(0,F+5.8,W,.5);
  head(11,12,'#ffe7a6');tx('តារាងកិត្តិយស',W/2,45,12,{f:1,col:'#ffd766'});tx(`${d.when}     ${d.cls}     ${d.year}`,W/2,57.5,4,{f:1,col:'#fff',max:170});
  const P=[[105,69,36,46],[39,84,30,38],[171,84,30,38],[39,158,30,38],[171,158,30,38]];
  d.top.forEach((s,i)=>{const[x,y,w,h]=P[i],arch=k=>()=>{const a=x-w/2-k,b=x+w/2+k,t=y-k*1.5,o=y+h+k;g.beginPath();g.moveTo(a,o);g.lineTo(a,y+h*.34);g.bezierCurveTo(a,y+h*.12,x-w*.16,y+h*.1,x,t);g.bezierCurveTo(x+w*.16,y+h*.1,b,y+h*.12,b,y+h*.34);g.lineTo(b,o);g.closePath()};
    arch(2.6)();fill('#ffc23d');arch(1.5)();fill(N);arch(.7)();fill('#ffe7a6');face(s,x-w/2,y,w,h,arch(0),'#fff6df','#dcc8a4');
    g.fillStyle=N;g.fillRect(x-w/2-4.5,y+h+1.4,w+9,2.2);g.fillStyle='#ffc23d';g.fillRect(x-w/2-4.5,y+h+1.4,w+9,.6);medal(x,y+h+1.6,i?4.6:5.4,s.k);
    const Y=y+h+(i?11.5:12.5),q=i?56:62;g.beginPath();g.roundRect(x-q/2,Y-4.5,q,20.5,2.5);fill('rgba(21,11,56,.86)');stroke('#ffc23d',.35);tx(s.name,x,Y+.2,i?4:4.7,{f:1,col:'#ffe08a',max:q-4});rate(s,x,Y+7.3,q-3,{lab:'#e9dcff',val:'#fff',ln:'rgba(255,255,255,.3)',s:2.65});hit(s,x-w/2-3,y-3,w+6,h+30)});
  sign(258,12,W-12,'#1c1240','#5a1550');
}
/* ៤. ទំនើប៖ ផ្ទៃបៃតងចាស់ លេខធំ និងបន្ទាត់ត្រង់ */
function hbModern(z){
  const{g,W,H,d,tx,rr,circ,fill,stroke,face,rate,head,sign,hit,orn}=z,E='#00584a',Y='#ffb91a',K='#0e2a25',L=108;
  g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle=E;g.fillRect(0,0,L,H);
  g.save();g.beginPath();g.rect(0,0,L,H);g.clip();circ(L,H,62);fill('#00705d');circ(L,H,40);fill(Y);circ(L,H,20);fill(E);g.restore();
  KH2.forEach((t,i)=>tx(t,W/2,9+i*6.4,4.1-i*.2,{f:1,col:K}));d.left.forEach((t,i)=>tx(t,8,22+i*6.6,3.7,{f:1,col:'#fff',al:'left',max:L-14}));
  tx('តារាងកិត្តិយស',L+10,28.5,9.5,{f:1,col:E,al:'left'});tx(d.when,L+10,39,4.6,{f:1,col:'#a86c00',al:'left'});tx(`${d.cls}     ${d.year}`,L+10,47,3.9,{b:true,col:K,al:'left'});
  const a=d.top[0];if(a){const w=54,h=70,x=34,y=41;tx(kh(a.k),19,68,40,{b:true,col:Y});g.fillStyle=Y;g.fillRect(x+4,y+4,w,h);g.fillStyle='#fff';g.fillRect(x-1.2,y-1.2,w+2.4,h+2.4);face(a,x,y,w,h,()=>{g.beginPath();g.rect(x,y,w,h)},'#e3f0ec','#a9cdc3');
    tx(a.name,L/2,127,7.2,{f:1,col:'#fff',max:L-12});rate(a,L/2,139,84,{lab:'#bfe3da',val:Y,ln:'rgba(255,255,255,.3)',s:3.2,g:5.6});hit(a,8,y-2,L-16,112)}
  const P=[[L+10,54],[L+99,54],[L+10,104],[L+99,104]];
  d.top.slice(1).forEach((s,i)=>{const[x,y]=P[i],w=30,h=40;g.fillStyle=Y;g.fillRect(x,y,81,.9);g.fillStyle='#e9eeec';g.fillRect(x,y+4,w,h);face(s,x,y+4,w,h,()=>{g.beginPath();g.rect(x,y+4,w,h)},'#e3f0ec','#a9cdc3');
    tx(kh(s.k),x+w+4,y+13,15,{b:true,col:E,al:'left'});tx(s.name,x+w+4,y+25.5,4.5,{f:1,col:K,al:'left',max:46});
    HL.forEach((t,j)=>{const Z=y+32.6+j*5;tx(t,x+w+4,Z,3,{col:'#48605a',al:'left'});tx(s.v[j],x+80,Z,3.2,{b:true,col:E,al:'right'})});hit(s,x,y,81,h+6)});
  sign(163,L+6,W-6,K,E);
}
/* ៥. ផ្កាឈូក៖ តាមប្លង់គំរូ ស៊ុមផ្កាឈូក និងផ្លាកឆកោន កន្លែងរូប 3×4 cm */
function hbLotus(z){
  const{g,W,H,d,tx,grad,rr,fill,stroke,petal,lotus,face,rate,head,sign,hit}=z,P='#e0218a',B='#2130b8',S='#ffd3e8';
  g.fillStyle=grad(0,0,0,H,'#ffe9f3','#ffffff','#ffffff','#ffeaf4');g.fillRect(0,0,W,H);
  for(const[x,y,a]of[[0,0,2.36],[W,0,-2.36],[0,H,.785],[W,H,-.785]])for(const[l,c]of[[40,'#ffd9ea'],[28,'#ffb3d6'],[16,'#f56fb1']])for(let i=-3;i<4;i++)petal(x,y,l,l*.42,a+i*.3,c,'#fff');
  head(12,18,B);tx('តារាងកិត្តិយស',W/2,46,13,{f:1,col:P});tx(`${d.when}     ${d.cls}     ${d.year}`,W/2,60,4,{f:1,col:B,max:165});
  lotus(W/2,222,25,'#ffb3d6','#f883bd','#f0569f','#fff');for(const s of[-1,1]){g.beginPath();g.moveTo(W/2+s*4,224);g.quadraticCurveTo(W/2+s*18,232,W/2+s*32,224);stroke('#58b48c',1)}
  tx('សូមអបអរសាទរ',W/2,186,5,{f:1,col:P,max:60});
  const Q=[[105,78],[42,90],[168,90],[42,164],[168,164]],w=30,h=40;
  d.top.forEach((s,i)=>{const[x,y]=Q[i],cy=y+h*.52;
    for(let j=-5;j<=5;j++)petal(x,cy+12,38-Math.abs(j)*1.4,13,j*.27,j%2?S:'#ffbfdd','#fff');
    rr(x-w/2-2,y-2,w+4,h+4,3);fill('#fff');stroke(P,1.1);face(s,x-w/2,y,w,h,()=>rr(x-w/2,y,w,h,1.6),'#fff3f9','#f6c3dc');
    const hex=r=>{g.beginPath();for(let k=0;k<6;k++)g.lineTo(x+Math.cos(k*Math.PI/3)*r,y-3+Math.sin(k*Math.PI/3)*r);g.closePath()};hex(6.4);fill('#fff');hex(5.6);fill(s.k===1?'#f0ac12':P);tx(kh(s.k),x,y-2.7,6,{b:true,col:'#fff'});
    const Y=y+h+7,b=28.5;g.beginPath();g.moveTo(x-b+3,Y-4.6);g.lineTo(x+b-3,Y-4.6);g.arc(x+b,Y-4.6,3,Math.PI,Math.PI/2,true);g.lineTo(x+b,Y+1.6);g.arc(x+b,Y+4.6,3,-Math.PI/2,Math.PI,true);g.lineTo(x-b+3,Y+4.6);g.arc(x-b,Y+4.6,3,0,-Math.PI/2,true);g.lineTo(x-b,Y-1.6);g.arc(x-b,Y-4.6,3,Math.PI/2,0,true);g.closePath();fill('#fff');stroke(P,.8);tx(s.name,x,Y+.2,4.3,{f:1,col:B,max:48});
    rate(s,x,Y+9.3,56,{lab:B,val:P,ln:'#f7a9cd'});hit(s,x-20,y-9,40,h+32)});
  sign(246,20,W-20,'#1c2470',P);
}
async function honorDraw(i,d){
  const[,W,H,fn]=HD[i],k=await kit(W,H),pic=new Map();for(const s of d.top)pic.set(s.id,await hphoto(s.id));
  k.blank();k.g.save();k.g.scale(k.q,k.q);const z=hbPen(k,W,H,d,pic);fn(z);k.g.restore();return{k,box:z.box};
}
function honorv(c){
  const P=aper(c);if(!P.some(p=>p.id===ap))ap=P[0].id;$('h-per').innerHTML=chips(c,P);$('v-hb').className='t'+P.find(p=>p.id===ap).n;
  const d=honorDoc(),ok=d.top.length>0;$('h-pdf').disabled=$('h-png').disabled=!ok;$('h-pick').hidden=$('h-hint').hidden=!ok;
  if(!ok){hsig='';hrun++;$('h-need').hidden=true;$('hbp').className='no';$('hbp').innerHTML=`<p>${loadedStuds?`មិនទាន់មានពិន្ទុ${e(d.p.t)}ទេ។ បញ្ចូលពិន្ទុក្នុង «ពិន្ទុគ្រប់មុខវិជ្ជា» ឬជ្រើសខែផ្សេង។`:'កំពុងបើកបញ្ជីសិស្ស…'}</p>`;return}
  needs('h-need',c);
  $('h-tie').textContent=d.tie?`ចំណាត់ថ្នាក់លេខ ${d.top[4].k} មានសិស្ស ${d.tie} នាក់ពិន្ទុស្មើគ្នា។ តារាងយកតែ ៥ នាក់ តាមលំដាប់បញ្ជី។`:'';
  for(const b of $('h-pick').children)b.setAttribute('aria-pressed',+b.dataset.h===hk);
  const s=JSON.stringify([d,d.top.map(x=>(ls('ph-'+x.id)||'').length+(ls('ph-'+x.id)||'').slice(-40))]);
  if(s===hsig)return;hsig=s;honorShow(d,true);
}
async function honorShow(d,all){
  const run=++hrun,put1=async i=>{const{k,box}=await honorDraw(i,d);if(run!==hrun)return;
    if(all){const t=document.createElement('canvas'),b=$('h-pick').children[i].querySelector('canvas');const f=180/Math.max(k.cv.width,k.cv.height);b.width=k.cv.width*f;b.height=k.cv.height*f;const x=b.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(k.cv,0,0,b.width,b.height)}
    if(i===hk){const P=$('hbp');P.className=HD[i][1]>HD[i][2]?'wide':'';P.replaceChildren(k.cv);k.cv.setAttribute('role','img');k.cv.setAttribute('aria-label',`តារាងកិត្តិយស ទម្រង់${HD[i][0]}`);
      for(const[id,x,y,w,h]of box){const b=document.createElement('button');b.dataset.hs=id;b.style.cssText=`left:${x*100}%;top:${y*100}%;width:${w*100}%;height:${h*100}%`;const n=d.top.find(s=>s.id===id).name;b.setAttribute('aria-label','ដាក់រូបថត និងកែការវាយតម្លៃ '+n);b.innerHTML=`<span>${ls('ph-'+id)?'កែ':'+ ដាក់រូប'}</span>`;P.append(b)}}};
  try{await put1(hk);if(all)for(let i=0;i<HD.length;i++)if(i!==hk&&run===hrun)await put1(i)}catch(x){console.error(x);hsig=''}
}
function honorDlg(id){
  const s=studs.get(id);if(!s)return;const m=ap,v=hrat(s,m);let ph=ls('ph-'+id)||'',was=ph;form={k:'hb'};
  open(`<form id="hf"><h2 id="dh">${e(s.name)}</h2><div class="hph"><div id="h-ph"></div><div><input type="file" id="h-file" accept="image/*" hidden><button type="button" id="h-up">ជ្រើសរូបថត</button><button type="button" id="h-rm" class="del">ដករូបចេញ</button><p class="note">រូបថតរក្សាទុកតែក្នុងកម្មវិធីរុករកនេះ មិនផ្ញើទៅ Supabase ទេ។</p></div></div>
  <div class="three">${HL.map((t,i)=>`<label>${t}<select data-hv>${HV.map(x=>`<option${x===v[i]?' selected':''}>${x}</option>`).join('')}</select></label>`).join('')}</div><p class="err" role="alert"></p><div class="row end"><button type="button" data-x>បោះបង់</button><button class="main">រក្សាទុក</button></div></form>`);
  const er=dlg.querySelector('.err'),show=()=>{$('h-ph').innerHTML=ph?`<img alt="រូបថត" src="${e(ph)}">`:'<span>3×4</span>';$('h-rm').hidden=!ph};show();
  $('h-up').onclick=()=>$('h-file').click();$('h-rm').onclick=()=>{ph='';show()};
  $('h-file').onchange=async()=>{const f=$('h-file').files[0];$('h-file').value='';if(!f)return;er.textContent='';const u=URL.createObjectURL(f);
    try{const i=new Image();i.src=u;await i.decode();const t=document.createElement('canvas');t.width=450;t.height=600;const k=Math.max(450/i.naturalWidth,600/i.naturalHeight),a=i.naturalWidth*k,b=i.naturalHeight*k,x=t.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,450,600);x.imageSmoothingQuality='high';x.drawImage(i,(450-a)/2,(600-b)*.3,a,b);ph=t.toDataURL('image/jpeg',.86);show()}
    catch{er.textContent='បើករូបនេះមិនបាន។ សូមប្រើរូប JPG ឬ PNG។'}URL.revokeObjectURL(u)};
  $('hf').onsubmit=x=>{x.preventDefault();
    if(ph!==was){try{ph?localStorage.setItem('gb-ph-'+id,ph):localStorage.removeItem('gb-ph-'+id)}catch{return er.textContent='កន្លែងទុករូបក្នុងកម្មវិធីរុករកពេញហើយ។ សូមដករូបចាស់ខ្លះចេញ។'}himg.delete(id)}
    const n=[...dlg.querySelectorAll('[data-hv]')].map(i=>i.value);if(n.join()!==v.join())setP(id,{['h_'+m]:n.join('|')});dlg.close();render()};
}
async function honorPdf(){const{k}=await honorDraw(hk,honorDoc());await k.push();return k.done()}
async function honorPng(){const{k}=await honorDraw(hk,honorDoc());return new Promise((ok,no)=>k.cv.toBlob(b=>b?ok(b):no(new Error('png')),'image/png'))}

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
  const n=c.s1.some(m=>m.id===id)?'s1':'s2',m=c[n].find(m=>m.id===id),all=[...studs.values()].filter(s=>mkeys(s,id).length);
  if(c[n].length<2)return toast('ឆមាសនីមួយៗត្រូវមានយ៉ាងតិចមួយខែ');
  const d=c.dates[id]?.l||c.dates[id]?.s?c.dates[id]:c.dates['p_'+id];
  if((all.length||d?.l||d?.s)&&!await ask(all.length?`ខែ${m.n} មានពិន្ទុសិស្ស ${all.length} នាក់។ ដកចេញ នឹងលុបពិន្ទុខែនោះ។`:`ដកខែ${m.n} និងកាលបរិច្ឆេទរបស់វា?`,'ដកចេញ'))return;
  const now=C();if(!now||now.id!==c.id)return;
  if(all.length)setScores(all.flatMap(s=>mkeys(s,id).map(k=>[s.id,k,null])));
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
  icommit();isig=psig=dsig=asig='';$('a-find').value='';$('p-find').value='';
  off?.();off=null;cid=id;ls('cid',id);studs=new Map();loadedStuds=!db;per=null;undo=[];sig='';$('find').value='';
  AT.open(id);$('t-find').value='';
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
const norm=(x,id)=>({id,no:+x.no||0,name:String(x.name??''),sex:x.sex==='ស'?'ស':x.sex==='ប'?'ប':'',scores:x.scores&&typeof x.scores==='object'?x.scores:{},p:strs(x.p)});
function normC(x,id){const b=blank(),ms=(a,d)=>Array.isArray(a)&&a.length?a.map(m=>({id:String(m.id).replace(/[^\w-]/g,''),n:String(m.n)})):d;
  return{id,name:String(x.name||'ថ្នាក់'),subject:String(x.subject||''),year:String(x.year||''),max:+x.max>0?+x.max:100,w:x.w>=0&&x.w<=100?+x.w:50,cut:Array.isArray(x.cut)&&x.cut.length===5?x.cut.map(Number):b.cut,s1:ms(x.s1,b.s1),s2:ms(x.s2,b.s2),t:+x.t||0,sample:!!x.sample,div:+x.div>0?+x.div:DIV,subj:Array.isArray(x.subj)&&x.subj.length?x.subj.map(j=>({id:String(j.id).replace(/[^\w-]/g,''),n:String(j.n||''),max:+j.max>0?+j.max:50})):b.subj,info:strs(x.info),dates:Object.fromEntries(Object.entries(x.dates&&typeof x.dates==='object'?x.dates:{}).map(([k,v])=>[k,strs(v)])),hol:Object.fromEntries(Object.entries(x.hol&&typeof x.hol==='object'?x.hol:{}).filter(([k])=>/^\d{4}-\d\d-\d\d$/.test(k)).map(([k,v])=>[k,v?1:0]))}}
function strs(o){return Object.fromEntries(Object.entries(o&&typeof o==='object'?o:{}).filter(([,v])=>typeof v==='string'))}
const body=({id,...o})=>o;
const saveC=c=>{classes.set(c.id,c);put(cp(c.id),'set',body(c))};
const saveS=(s,c=cid)=>{const m=c===cid?studs:mem.get(c);m?.set(s.id,s);put(sp(c,s.id),'set',body(s))};
function setScores(ch){ // ch: [[sid,key,value]]
  const by={};
  for(const[s,k,v]of ch){const o=studs.get(s);if(!o)continue;studs.set(s,{...o,scores:{...o.scores,[k]:v}});(by[s]??={})[k]=v}
  for(const s in by)put(sp(cid,s),'update',{scores:by[s]});
}
const remember=fn=>{undo.push(fn);if(undo.length>100)undo.shift();$('undo').disabled=$('a-undo').disabled=$('t-undo').disabled=false};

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
  <div class="row end">${id&&(!GB()||GB().admin)?'<button type="button" class="del" id="cdel">លុបថ្នាក់</button>':''}<button type="button" data-x>បោះបង់</button><button class="main">រក្សាទុក</button></div></form>`);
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
      const gone=[...old.s1,...old.s2].filter(m=>!keep.has(m.id)&&all.some(s=>mkeys(s,m.id).length));
      if(gone.length&&!await ask(`ខែ ${gone.map(m=>m.n).join(', ')} មានពិន្ទុរួចហើយ។ ដកចេញ នឹងលុបពិន្ទុខែនោះ។`,'ដកចេញ'))return;
      if(gone.length)setScores(all.flatMap(s=>gone.flatMap(m=>mkeys(s,m.id).map(k=>[s.id,k,null]))));
      saveC({...old,...o});undo=[];sig='';dlg.close();render();
    }else{
      let copy=[];
      if(from)try{copy=from===cid&&loadedStuds?[...studs.values()]:db?(await db.collection(cp(from)+'/students').get()).docs.map(d=>norm(d.data(),d.id)):[...(mem.get(from)||new Map()).values()]}catch{return bad('ចម្លងបញ្ជីសិស្សមិនបាន។ សូមព្យាយាមម្ដងទៀត។')}
      const n=uid(),pa=classes.get(from)||C();saveC({...o,id:n,t:Date.now(),sample:false,subj:(pa||blank()).subj.map(j=>({...j})),div:(pa||blank()).div,info:{...pa?.info},dates:from?{...pa?.dates}:{}});dlg.close();pick(n);
      for(const s of copy)saveS({id:uid(),no:s.no,name:s.name,sex:s.sex,scores:{},p:{...s.p}});
      render();
    }};
  if($('cdel'))$('cdel').onclick=async()=>{
    if(!await ask(`លុបថ្នាក់ «${classes.get(id).name}» រួមទាំងសិស្ស និងពិន្ទុទាំងអស់? ការលុបនេះយកមកវិញមិនបានទេ។`,'លុបថ្នាក់'))return;
    let ids=[...studs.keys()],am=[];
    if(db)try{ids=(await db.collection(cp(id)+'/students').get()).docs.map(d=>d.id);if(db.local)am=(await db.collection(cp(id)+'/att').get()).docs.map(d=>d.id)}catch{return $('cerr').textContent='លុបមិនបាន។ សូមព្យាយាមម្ដងទៀត។'}
    off?.();off=null;AT.open(null);for(const s of ids)put(sp(id,s),'delete');for(const m of am)put(cp(id)+'/att/'+m,'delete');put(cp(id),'delete');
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
  $('sf').onsubmit=v=>{v.preventDefault();const n=$('s-n').value.trim(),x=$('s-x').value;if(!n)return;if(n!==s.name||x!==s.sex){const cur=studs.get(id);if(cur){const i=n.indexOf(' '),p=cur.p?.ln||cur.p?.fn?{...cur.p,ln:i<0?n:n.slice(0,i),fn:i<0?'':n.slice(i+1).trim()}:cur.p||{};studs.set(id,{...cur,name:n,sex:x,p});put(sp(cid,id),'update',{name:n,sex:x,p})}}dlg.close();render()};
  $('s-d').onclick=()=>{const cur=studs.get(id),k=cid,ab=AT.keep(id);dlg.close();studs.delete(id);put(sp(k,id),'delete');render();toast(`បានលុប ${s.name}`,'យកមកវិញ',()=>{if(cid===k||db){saveS(cur,k);AT.back(id,ab,k)}render()})};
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
$('o-tabs').onclick=v=>{const x=v.target.closest('button')?.dataset.v;if(x)open_(x)};
$('sems').onclick=v=>{const x=v.target.dataset.s;if(x){sem=+x;ls('sem',x);render()}};
$('find').oninput=filter;
$('sort').onchange=()=>{sort=$('sort').value;ls('sort',sort);render()};
$('per').onchange=()=>{per=$('per').value;out(C())};
$('add').onclick=()=>addDlg();$('cset').onclick=()=>{menu(false);classDlg(cid)};$('e-new').onclick=()=>classDlg();$('e-demo').onclick=demo;
$('d-tabs').innerHTML=DOCS.map(d=>`<button data-d="${d[0]}">${d[1]}</button>`).join('');
$('d-tabs').onclick=v=>{const x=v.target.dataset.d;if(x){document.activeElement.blur?.();dk=x;ls('doc',x);dsig='';render()}};
$('d-date').onchange=()=>{const c=C(),t=dayText($('d-date').value,c.info.commune),dates={...c.dates};if(t)dates.doc=t;else delete dates.doc;saveC({...c,dates});render()};
$('d-x').onclick=()=>save('xlsx',docXlsx,$('d-x'),doc_(dk).name);$('d-pdf').onclick=()=>save('pdf',docPdf,$('d-pdf'),doc_(dk).name);
$('h-need').querySelector('button').onclick=$('r-need').querySelector('button').onclick=$('k-need').querySelector('button').onclick=$('v-docs').querySelector('[data-goinfo]').onclick=()=>open_('info');
$('paper').onclick=paperClick;$('paper').onchange=v=>{const i=v.target;if(i.dataset.ed)setP(i.dataset.s,{[i.dataset.ed]:i.value.trim()})};
$('paper').onkeydown=v=>{const i=v.target;if(i.dataset.ed&&(v.key==='Enter'||v.key==='ArrowDown'||v.key==='ArrowUp')){v.preventDefault();const A=[...$('paper').querySelectorAll(`[data-ed="${i.dataset.ed}"]`)];A[A.indexOf(i)+(v.key==='ArrowUp'?-1:1)]?.focus()}};
$('p-find').oninput=pfind;$('p-in').onclick=()=>$('p-file').click();$('p-file').onchange=()=>{const f=$('p-file').files[0];$('p-file').value='';pickFile(f)};$('p-gs').onclick=()=>gsheet();$('p-x').onclick=()=>save('xlsx',xlsx,$('p-x'));$('p-pdf').onclick=()=>save('pdf',pdf,$('p-pdf'));
$('p-tab').onclick=v=>{const b=v.target.closest('[data-prof]');if(b)profDlg(b.dataset.prof)};
$('undo').onclick=$('a-undo').onclick=$('t-undo').onclick=()=>{undo.pop()?.();render()};
$('a-per').onclick=$('k-per').onclick=$('r-per').onclick=$('h-per').onclick=v=>{const p=v.target.closest('[data-p]')?.dataset.p;if(p){ap=p;ls('ap',p);undo=[];render()}};$('a-find').oninput=afind;$('a-set').onclick=subjDlg;$('a-in').onclick=()=>$('a-file').click();$('a-gs').onclick=()=>gsheet(scoreReview,'ឈ្មោះ និងពិន្ទុសិស្ស');$('a-file').onchange=()=>{const f=$('a-file').files[0];$('a-file').value='';scoreFile(f)};
const aname=()=>{const c=C();return atitle(c,aper(c).find(p=>p.id===ap))};$('a-x').onclick=()=>save('xlsx',allXlsx,$('a-x'),aname());$('a-pdf').onclick=()=>save('pdf',allPdf,$('a-pdf'),aname());
const hname=()=>{const d=honorDoc();return`តារាងកិត្តិយស${d.when}`};
$('h-pick').innerHTML=HD.map((d,i)=>`<button data-h="${i}"><canvas width="${d[1]>d[2]?180:127}" height="${d[1]>d[2]?127:180}" aria-hidden="true"></canvas><span>${i+1}. ${d[0]}</span></button>`).join('');
$('h-pick').onclick=v=>{const b=v.target.closest('[data-h]');if(b){hk=+b.dataset.h;ls('hk',hk);for(const x of $('h-pick').children)x.setAttribute('aria-pressed',x===b);honorShow(honorDoc(),true)}};
$('hbp').onclick=v=>{const b=v.target.closest('[data-hs]');if(b)honorDlg(b.dataset.hs)};
$('h-pdf').onclick=()=>save('pdf',honorPdf,$('h-pdf'),hname());$('h-png').onclick=()=>save('png',honorPng,$('h-png'),hname());
$('k-x').onclick=()=>save('xlsx',rankXlsx,$('k-x'),rankDoc().title);$('k-pdf').onclick=()=>save('pdf',rankPdf,$('k-pdf'),rankDoc().title);
$('copy').onclick=()=>clip(rows().map(r=>r.join('\t')).join('\n'));
$('csv').onclick=async()=>{const c=C(),n=periods(c).find(p=>p[0]===per)[1];
  try{await dl.save({filename:`${c.name} ${n}.csv`.replace(/[\\/:*?"<>|]/g,'-'),data:new Blob(['\ufeff'+rows().map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\r\n')],{type:'text/csv'})})}catch{toast('មិនបានទាញយកឯកសារទេ')}};
document.addEventListener('click',v=>{const b=v.target.closest('[data-who]');if(b)who(b.dataset.who)});
const at=i=>[i.closest('tr').dataset.s,i.dataset.k];
const good=(v,m)=>v===null||(v>=0&&v<=m);
function typing(G,max,keys,draw){
let was=null;
G.addEventListener('focusin',v=>{if(v.target.matches('input')){was=val(studs.get(at(v.target)[0]),v.target.dataset.k);v.target.select()}});
G.addEventListener('input',v=>{const i=v.target,c=C(),x=num(i.value),ok=good(x,max(c,i.dataset.k));i.classList.toggle('bad',!ok);i.setAttribute('aria-invalid',!ok);if(ok){setScores([[...at(i),x]]);draw(c)}});
G.addEventListener('change',v=>{const i=v.target,[s,k]=at(i),old=was;
  if(i.classList.contains('bad'))return toast(`«${i.value}» មិនទាន់រក្សាទុកទេ។ ពិន្ទុត្រូវនៅចន្លោះ 0 និង ${max(C(),k)}។`);
  const now=val(studs.get(s),k);if(now!==old){remember(()=>{i.classList.remove('bad');setScores([[s,k,old]])});was=now}});
G.addEventListener('keydown',v=>{const i=v.target;if(!i.matches('input'))return;
  const d={Enter:v.shiftKey?-1:1,ArrowDown:1,ArrowUp:-1}[v.key];
  if(d){v.preventDefault();let t=i.closest('tr');do t=d>0?t.nextElementSibling:t.previousElementSibling;while(t&&t.hidden);t?t.querySelector(`[data-k="${i.dataset.k}"]`).focus():i.blur()}
  const a=i.selectionStart===i.selectionEnd,all=i.selectionEnd-i.selectionStart===i.value.length;
  const h=v.key==='ArrowRight'&&(all||a&&i.selectionEnd===i.value.length)?1:v.key==='ArrowLeft'&&(all||a&&!i.selectionStart)?-1:0;
  if(h){const r=[...i.closest('tr').querySelectorAll('input')],n=r[r.indexOf(i)+h];if(n){v.preventDefault();n.focus()}}});
G.addEventListener('paste',v=>{const i=v.target;if(!i.matches('input'))return;
  const t=v.clipboardData.getData('text').replace(/\r/g,'').replace(/\n$/,'');if(!/[\n\t]/.test(t))return;v.preventDefault();
  const c=C(),R=[...G.querySelectorAll('tr[data-s]')].filter(r=>!r.hidden),y=R.indexOf(i.closest('tr')),K=keys(c),x=K.indexOf(i.dataset.k),ch=[];let bad=0;
  t.split('\n').forEach((l,a)=>l.split('\t').forEach((q,b)=>{if(!R[y+a]||!K[x+b])return;const n=num(q);if(!good(n,max(c,K[x+b])))return bad++;ch.push([R[y+a].dataset.s,K[x+b],n])}));
  const old=ch.map(([s,k])=>[s,k,val(studs.get(s),k)]);setScores(ch);remember(()=>setScores(old));i.blur();render();
  toast(`បានបិទភ្ជាប់ ${ch.length} ពិន្ទុ`+(bad?`។ ${bad} មិនត្រឹមត្រូវ ត្រូវបានរំលង។`:''))});
}
typing($('grid'),c=>c.max,c=>cols(c).map(k=>k[0]),grid);
typing($('agrid'),(c,k)=>c.subj.find(j=>j.id===k.slice(k.lastIndexOf('.')+1))?.max??0,c=>c.subj.map(j=>ak(ap,j.id)),allv);
function demo(){
  const N='កែវ សុភា ស|ខៀវ ចន្ថា ស|គង់ វិសាល ប|គឹម សុខា ប|ចាន់ ម៉ាលីស ស|ជា រតនៈ ប|ឈឹម ស្រីពៅ ស|ទូច បញ្ញា ប|ទេព សុជាតា ស|នួន សំណាង ប|ប៊ុន ធីតា ស|ផល្លី ដារ៉ា ប|ពេជ្រ មករា ប|មាស កល្យាណ ស|យឹម វុទ្ធី ប|រស់ ចន្ទ្រា ស|លី ហុង ប|សេង សុវណ្ណ ប|សោម បុប្ផា ស|ហេង ពិសិដ្ឋ ប'.split('|'),B=[88,72,64,91,79,55,83,46,76,68,94,59,71,85,42,66,78,52,81,70];
  const n=uid();saveC({...blank(),id:n,name:'១១A គំរូ',t:Date.now(),sample:true,info:{},dates:{}});pick(n);loadedStuds=true;
  N.forEach((t,i)=>{const sc={};['a0','a1','a2','a3','x1'].forEach((k,j)=>sc[k]=Math.max(20,Math.min(100,B[i]+((i*7+j*11)%13)-6)));const p=t.split(' ');saveS({id:uid()+i,no:i+1,name:p[0]+' '+p[1],sex:p[2],scores:sc})});
  sem=1;sig='';render();
}

/* ---------- សម្រង់អវត្តមាន (attend.js) ---------- */
const AT=window.attendance({$,e,C,put,over,cp,toast,remember,saveC,save,excel,kit,pval,leadPdf,leadXlsx,studs:()=>studs,db:()=>db,loaded:()=>loadedStuds,active:()=>view==='at'&&!!C(),changed:()=>{if(!C())return;if(view==='rc')RC.draw(C());if(view==='us')UP.draw(C());if(view==='tb')TB.draw(C())},pending:()=>[...flying,...Q]});
/* ---------- ព្រឹត្តិបត្រពិន្ទុ (report.js) ---------- */
const RC=window.reportCard({$,e,C,ls,toast,save,excel,kit,pval,leadPdf,leadXlsx,calc,aper,gscale,gof,GC,chips,needs,r2,studs:()=>studs,loaded:()=>loadedStuds,tally:AT.tally,ap:v=>{if(v!==undefined)ap=v;return ap}});

/* ---------- ចាប់ផ្ដើម ---------- */
/* ---------- សៀវភៅតាមដាន (book.js) ---------- */
const TB=window.followBook({$,e,C,ls,save,excel,kit,pval,leadPdf,leadXlsx,calc,aper,gof,r2,setP,studs:()=>studs,loaded:()=>loadedStuds,tally:AT.tally});
/* ---------- តួនាទីអ្នកប្រើប្រាស់ (roles.js) ---------- */
const UP=window.rolesPanel({$,e,C,ls,toast,ask,open,save,excel,calc,aper,gof,chips,r2,order,classes:()=>classes,studs:()=>studs,loaded:()=>loadedStuds,tally:AT.tally,active:()=>view==='us'&&!!C(),ap:v=>{if(v!==undefined)ap=v;return ap}});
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
    for(const d of q.docs){const x=over(cp(d.id),d.data());if(x)m.set(d.id,mine(normC(x,d.id)))}
    for(const[p,o]of[...flying,...Q])if(o.op==='set'&&p.split('/').length===2){const k=p.split('/')[1];if(!m.has(k))m.set(k,normC(o.data,k))}
    classes=m;
    if(!ready){if(q.metadata.fromCache&&!m.size)return;ready=true;clearTimeout(slow);if(m.has(cid))pick(cid);else render();restore()}
    else render();
  },x=>{clearTimeout(slow);if(!ready)$('load').textContent='បើកបញ្ជីពិន្ទុមិនបានទេ។ សូមបើកទំព័រឡើងវិញ។';else toast('ការតភ្ជាប់ត្រូវបានកាត់ផ្ដាច់។ សូមបើកទំព័រឡើងវិញ។')});
})();
}
