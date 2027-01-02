/* សម្រង់អវត្តមាន៖ តារាងប្រចាំខែ ស្រង់តាមថ្ងៃ និងសរុបឆ្នាំសិក្សា
   ឯកសារនីមួយៗ៖ classes/<ថ្នាក់>/att/<ឆ្នាំ-ខែ> = {<សិស្ស>:{<ថ្ងៃ>:'ច' ឬ 'អ'}}
   ថ្ងៃឈប់សម្រាកដែលកែដោយដៃ រក្សាក្នុងថ្នាក់៖ hol = {'2027-01-07':1, '2027-01-10':0} */
window.attendance=A=>{
const{$,e,C,put,cp,toast}=A;
const MN=['មករា','កុម្ភៈ','មីនា','មេសា','ឧសភា','មិថុនា','កក្កដា','សីហា','កញ្ញា','តុលា','វិច្ឆិកា','ធ្នូ'];
const WD=['អាទិត្យ','ចន្ទ','អង្គារ','ពុធ','ព្រហស្បតិ៍','សុក្រ','សៅរ៍'],WS=['អា','ច','អ','ព','ព្រ','សុ','ស'];
const kh=n=>String(n).replace(/\d/g,d=>'០១២៣៤៥៦៧៨៩'[d]),p2=n=>String(n).padStart(2,'0'),key=(y,m)=>y+'-'+p2(m);
const t0=new Date();let Y=t0.getFullYear(),M=t0.getMonth()+1,D=t0.getDate(),mode=innerWidth<640?'day':'month',top=false,sig='';
try{const v=localStorage.getItem('gb-at');if(['month','day','year'].includes(v))mode=v}catch{}
let cid=null,att=new Map(),known=new Set(),loaded=false,err='',off=null;

/* ---------- ទិន្នន័យ ---------- */
const path=(k,c=cid)=>cp(c)+'/att/'+k;
function open(id){
  off?.();off=null;cid=id;att=new Map();known=new Set();err='';sig='';loaded=!A.db();
  if(!id||!A.db())return;
  off=A.db().collection(cp(id)+'/att').onSnapshot(q=>{
    if(cid!==id)return;
    const m=new Map();known=new Set();
    for(const d of q.docs){known.add(d.id);const x=A.over(path(d.id),d.data());if(x)m.set(d.id,x)}
    for(const[p,o]of A.pending())if(o.op!=='delete'&&p.startsWith(path(''))){const k=p.slice(path('').length);if(!m.has(k)){const x=A.over(p,null);if(x)m.set(k,x)}known.add(k)}
    att=m;loaded=true;err='';if(A.active())draw(C());A.changed();
  },x=>{err=x?.missing?'Supabase មិនទាន់មានតារាង attendance។ សូមរត់ schema_extra.sql ក្នុង SQL Editor សិន។':'បើកទិន្នន័យអវត្តមានមិនបាន។ សូមបើកទំព័រឡើងវិញ។';if(A.active())draw(C());A.changed()});
}
function write(k,ch,c=cid){ // ch: {sid:{day:value}}
  const o={...att.get(k)};for(const s in ch)o[s]={...o[s],...ch[s]};
  att.set(k,o);put(path(k,c),known.has(k)?'update':'set',known.has(k)?ch:o);known.add(k);
}
const dim=(y,m)=>new Date(y,m,0).getDate(),wd=d=>new Date(Y,M-1,d).getDay();
const isOff=(y,m,d)=>{const h=C().hol?.[key(y,m)+'-'+p2(d)];return h===undefined?new Date(y,m-1,d).getDay()===0:!!h};
const mark=(y,m,s,d)=>{if(isOff(y,m,d))return'';const v=att.get(key(y,m))?.[s]?.[d];return v==='ច'||v==='អ'?v:''};
const count=(y,m,s)=>{let p=0,u=0;for(let d=1;d<=dim(y,m);d++){const v=mark(y,m,s,d);if(v==='ច')p++;else if(v==='អ')u++}return[p,u]};
const studs=()=>[...A.studs().values()].sort((a,b)=>a.no-b.no);
const found=()=>{const q=$('t-find').value.trim().toLowerCase();return studs().map((s,i)=>({s,i:i+1})).filter(r=>!q||r.s.name.toLowerCase().includes(q))};
const sy=()=>M>=11?Y:Y-1;
function months(){ // ខែក្នុងតារាងព័ត៌មាន និងខែណាដែលមានកត់អវត្តមាន
  const a=sy(),c=C(),nm=new Set([...c.s1,...c.s2].map(m=>m.n.replace(/^ខែ/,'').trim()));
  return[11,12,1,2,3,4,5,6,7,8,9,10].map(m=>[m>=11?a:a+1,m]).filter(([y,m])=>nm.has(MN[m-1])||studs().some(s=>{const x=count(y,m,s.id);return x[0]+x[1]}));
}
const ready=()=>{if(err){toast(err);return false}if(!loaded||!A.loaded()){toast('សូមរង់ចាំ ទិន្នន័យកំពុងបើក');return false}return true};
function setMark(s,d,v){
  if(!ready())return;if(isOff(Y,M,d))return toast('ថ្ងៃនេះជាថ្ងៃឈប់សម្រាក');
  const k=key(Y,M),old=mark(Y,M,s,d);if(old===v)return;
  write(k,{[s]:{[d]:v}});A.remember(()=>write(k,{[s]:{[d]:old}}));patch(s,d);
}
function toggle(d){
  if(!ready())return;const k=key(Y,M)+'-'+p2(d),was=C().hol?.[k],o=isOff(Y,M,d);
  const set=v=>{const c=C(),h={...c.hol};if(v===undefined)delete h[k];else h[k]=v;A.saveC({...c,hol:h})};
  set(o?0:1);A.remember(()=>set(was));draw(C());toast(`ថ្ងៃទី${d} ${o?'ជាថ្ងៃរៀន':'ជាថ្ងៃឈប់សម្រាក'}`);
}
// លុបសិស្ស រួចយកមកវិញ៖ អវត្តមានត្រូវត្រឡប់មកវិញដែរ
const keep=s=>[...att].filter(([,o])=>o[s]).map(([k,o])=>[k,Object.fromEntries(Object.entries(o[s]).filter(x=>x[1]))]);
const back=(s,l,c)=>{for(const[k,o]of l)if(c===cid)write(k,{[s]:o});else put(path(k,c),'update',{[s]:o})};

// ចំនួនអវត្តមានរបស់សិស្សម្នាក់ តាមឈ្មោះខែ ក្នុងឆ្នាំសិក្សារបស់ថ្នាក់ (សម្រាប់ព្រឹត្តិបត្រពិន្ទុ)
function tally(s,names){
  if(!loaded||err)return null;
  const m0=/[០-៩\d]{4}/.exec(C().year||''),a=m0?+m0[0].replace(/[០-៩]/g,d=>d.charCodeAt(0)-0x17E0):(t0.getMonth()>=9?t0.getFullYear():t0.getFullYear()-1);let p=0,u=0;
  for(const n of names){const i=MN.indexOf(n.replace(/^ខែ/,'').trim());if(i<0)continue;const x=count(i>=9?a:a+1,i+1,s);p+=x[0];u+=x[1]}
  return[p,u];
}
tally.state=()=>err?'error':loaded?'ok':'wait';

/* ---------- តួលេខ តាមរូបមន្តក្នុង Excel ---------- */
function total(){
  const S=studs(),L=mode==='year'?months():[[Y,M]];let p=0,u=0,fem=0,days=0;
  for(const[y,m]of L){let any=mode!=='year';for(const s of S){const c=count(y,m,s.id);p+=c[0];u+=c[1];if(s.sex==='ស')fem+=c[0]+c[1];if(c[0]+c[1])any=true}
    if(any)for(let d=1;d<=dim(y,m);d++)if(!isOff(y,m,d))days++}
  const must=S.length*days,abs=p+u;
  return{n:S.length,girls:S.filter(s=>s.sex==='ស').length,p,u,fem,days,must,abs,come:must-abs,pc:must?abs/must:0};
}
const pct=x=>(x*100).toFixed(2)+'%';
function sum(){const t=total(),b=(l,v,s)=>`<div><span>${l}</span><b>${v}</b><small>${s}</small></div>`;
  $('t-sum').innerHTML=b('ភាគរយអវត្តមាន',pct(t.pc),`រៀន ${t.days} ថ្ងៃ`)+b('ចំនួនពេលអវត្តមាន',t.abs,`ស្រី ${t.fem}`)+b('មានច្បាប់ (ច)',t.p,'ពេល')+b('អត់ច្បាប់ (អ)',t.u,'ពេល')+b('ពេលត្រូវមករៀន',t.must,`សិស្ស ${t.n} នាក់`)+b('ពេលមករៀនពិត',t.come,'ពេល')}

/* ---------- បង្ហាញ ---------- */
const title=()=>mode==='year'?`សរុបអវត្តមានប្រចាំឆ្នាំសិក្សា ${kh(sy())}-${kh(sy()+1)}`:`សម្រង់អវត្តមានប្រចាំខែ${MN[M-1]} ឆ្នាំ${kh(Y)}`;
const cls=v=>v==='អ'?'u':v==='ច'?'p':'';
const now=()=>{const t=new Date();return t.getFullYear()===Y&&t.getMonth()+1===M?t.getDate():0};
const msg=()=>err||(!loaded||!A.loaded()?'កំពុងបើកទិន្នន័យ…':A.studs().size?'រកមិនឃើញឈ្មោះនេះទេ។':'មិនទាន់មានសិស្សទេ។ ចុច «បន្ថែមសិស្ស» ក្នុងផ្ទាំងមុខងារ។');
function draw(c){
  if(cid!==c.id)open(c.id);
  $('t-title').textContent=title();
  if(![...$('t-yr').options].some(o=>+o.value===Y))$('t-yr').add(new Option(kh(Y),Y));$('t-yr').value=Y;$('t-mon').value=M;$('t-mon').hidden=mode==='year';
  for(const b of $('t-mode').children)b.setAttribute('aria-pressed',b.dataset.m===mode);
  $('t-month').hidden=mode!=='month';$('t-day').hidden=mode!=='day';$('t-year').hidden=mode!=='year';
  $('t-x').disabled=$('t-pdf').disabled=!A.studs().size||!loaded;
  sum();body();
}
function body(){mode==='month'?grid():mode==='day'?day():year()}
const dayTot=d=>studs().filter(s=>mark(Y,M,s.id,d)).length;
function grid(){
  const R=found(),n=dim(Y,M),now_=now(),a=document.activeElement?.closest?.('#tgrid td[data-d]'),at=a&&[a.parentNode.dataset.s,a.dataset.d],ds=Array.from({length:n},(_,i)=>i+1),o=ds.map(d=>isOff(Y,M,d)),box=$('t-box');
  if(!R.length||!loaded){sig='';$('tgrid').innerHTML=`<tbody><tr><td style="padding:40px 12px;white-space:normal">${e(msg())}</td></tr></tbody>`;return}
  $('tgrid').innerHTML=`<thead><tr><th class="no">ល.រ</th><th class="name">គោត្តនាម និង នាម</th><th class="sex">ភេទ</th>${ds.map((d,i)=>`<th class="dy${o[i]?' off':''}${d===now_?' now':''}"><button data-h="${d}" aria-label="ថ្ងៃ${WD[wd(d)]} ទី${d}${o[i]?' ឈប់សម្រាក':''}">${d}<small>${WS[wd(d)]}</small></button></th>`).join('')}<th>ច</th><th>អ</th><th>សរុប</th></tr></thead><tbody>${
    R.map(({s,i},r)=>{const k=count(Y,M,s.id);return`<tr data-s="${e(s.id)}"><td class="no">${i}</td><td class="name">${e(s.name)}</td><td class="sex">${e(s.sex)}</td>${ds.map((d,j)=>{const v=mark(Y,M,s.id,d);return`<td data-d="${d}" tabindex="${r||j?-1:0}" class="${o[j]?'off':cls(v)}">${v}</td>`}).join('')}<td class="calc">${k[0]}</td><td class="calc">${k[1]}</td><td class="calc">${k[0]+k[1]}</td></tr>`}).join('')
  }</tbody><tfoot><tr><td class="no"></td><td class="name">អវត្តមានសរុប</td><td class="sex"></td>${ds.map((d,i)=>`<td data-f="${d}" class="${o[i]?'off':''}"></td>`).join('')}<td class="calc"></td><td class="calc"></td><td class="calc"></td></tr></tfoot>`;
  foot();if(at)cell(...at)?.focus({preventScroll:true});
  const s2=cid+key(Y,M);if(sig!==s2){sig=s2;const t=$('tgrid').querySelector('.now');box.scrollLeft=t?Math.max(0,t.offsetLeft-box.clientWidth*.6):0}
}
function foot(){const t=total(),F=$('tgrid').tFoot;for(const q of F.querySelectorAll('[data-f]'))q.textContent=dayTot(+q.dataset.f)||'';[...F.querySelectorAll('.calc')].forEach((q,i)=>q.textContent=[t.p,t.u,t.abs][i])}
const row=s=>[...$('tgrid').querySelectorAll('tr[data-s]')].find(r=>r.dataset.s===s),cell=(s,d)=>row(s)?.querySelector(`td[data-d="${d}"]`);
function patch(s,d){
  sum();if(mode==='day'){const l=[...$('t-list').children].find(x=>x.dataset.s===s);if(l)press(l);return dayHead()}
  const q=cell(s,d);if(!q)return;const v=mark(Y,M,s,d),k=count(Y,M,s);q.textContent=v;q.className=cls(v);
  [...row(s).querySelectorAll('.calc')].forEach((x,i)=>x.textContent=[k[0],k[1],k[0]+k[1]][i]);foot();
}
const press=l=>{const v=mark(Y,M,l.dataset.s,D);for(const b of l.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.k===v)};
function dayHead(){const o=isOff(Y,M,D),c={ច:0,អ:0};for(const s of studs()){const v=mark(Y,M,s.id,D);if(v)c[v]++}
  $('t-date').textContent=`ថ្ងៃ${WD[wd(D)]} ទី${D} ខែ${MN[M-1]}`;$('t-hol').textContent=o?'កំណត់ជាថ្ងៃរៀន':'កំណត់ជាថ្ងៃឈប់';
  $('t-cnt').textContent=o?'ថ្ងៃឈប់សម្រាក':`មក ${A.studs().size-c.ច-c.អ} · ច ${c.ច} · អ ${c.អ}`}
function day(){dayHead();const R=found(),o=isOff(Y,M,D);
  $('t-list').innerHTML=R.length&&loaded?R.map(({s,i})=>`<li data-s="${e(s.id)}"><span><i>${i}</i>${e(s.name)}</span><div role="group" aria-label="${e(s.name)}">${[['','មក'],['ច','ច'],['អ','អ']].map(([k,t])=>`<button data-k="${k}" class="${cls(k)}"${o?' disabled':''}>${t}</button>`).join('')}</div></li>`).join(''):`<li>${e(msg())}</li>`;
  for(const l of $('t-list').querySelectorAll('[data-s]'))press(l)}
function yrows(){const ms=months();return[ms,found().map(({s,i})=>{const c=ms.map(([y,m])=>count(y,m,s.id)),p=c.reduce((a,x)=>a+x[0],0),u=c.reduce((a,x)=>a+x[1],0);return{s,i,c:c.map(x=>x[0]+x[1]),p,u}})]}
function year(){
  let[ms,R]=yrows();if(!R.length||!loaded){$('tyear').innerHTML=`<tbody><tr><td style="padding:40px 12px;white-space:normal">${e(msg())}</td></tr></tbody>`;return}
  if(top)R.sort((a,b)=>b.p+b.u-a.p-a.u||b.u-a.u||a.i-b.i);const S=f=>R.reduce((a,r)=>a+f(r),0);
  $('tyear').innerHTML=`<thead><tr><th class="no">ល.រ</th><th class="name">គោត្តនាម និង នាម</th><th class="sex">ភេទ</th>${ms.map(([y,m])=>`<th><button data-y="${y}" data-m="${m}">${MN[m-1]}</button></th>`).join('')}<th>ច</th><th>អ</th><th>សរុប</th></tr></thead><tbody>${R.map(r=>`<tr><td class="no">${r.i}</td><td class="name">${e(r.s.name)}</td><td class="sex">${e(r.s.sex)}</td>${r.c.map(x=>`<td>${x||''}</td>`).join('')}<td class="calc">${r.p}</td><td class="calc">${r.u}</td><td class="calc">${r.p+r.u}</td></tr>`).join('')}</tbody><tfoot><tr><td class="no"></td><td class="name">សរុប</td><td class="sex"></td>${ms.map((_,i)=>`<td>${S(r=>r.c[i])}</td>`).join('')}<td class="calc">${S(r=>r.p)}</td><td class="calc">${S(r=>r.u)}</td><td class="calc">${S(r=>r.p+r.u)}</td></tr></tfoot>`;
}

/* ---------- ឯកសារ A4 ---------- */
function doc(){
  const c=C(),I=c.info,d='................',id=[...c.s1,...c.s2].find(m=>m.n.replace(/^ខែ/,'').trim()===MN[M-1])?.id,Yr=mode==='year',dt=!Yr&&c.dates[id]||{},pt=!Yr&&c.dates['p_'+id]||{};
  const day_='ថ្ងៃ...............ខែ..............ឆ្នាំ................ព.ស.២៥៧...',sol=`${I.commune||d}, ថ្ងៃទី.........ខែ..............ឆ្នាំ២០២...`,ms=months(),n=Yr?ms.length:dim(Y,M);
  const split=s=>[A.pval(s,'ln'),A.pval(s,'fn')];
  return{c,Yr,n,ms,t:total(),title:title(),sub:`ថ្នាក់ទី ${c.name}      ឆ្នាំសិក្សា ${c.year}`,
    H:Yr?ms.map(x=>MN[x[1]-1]):Array.from({length:n},(_,i)=>i+1),off:Yr?[]:Array.from({length:n},(_,i)=>isOff(Y,M,i+1)),
    L:studs().map((s,i)=>{const k=Yr?ms.map(([y,m])=>count(y,m,s.id)):[count(Y,M,s.id)],p=k.reduce((a,x)=>a+x[0],0),u=k.reduce((a,x)=>a+x[1],0);return{no:i+1,nm:split(s),sex:s.sex,v:Yr?k.map(x=>x[0]+x[1]||''):Array.from({length:n},(_,j)=>mark(Y,M,s.id,j+1)),p,u}}),
    boss:[[0,'បានឃើញ និងឯកភាព'],[1,pt.l||day_],[2,pt.s||sol],[3,I.ptitle||'នាយកសាលា',1],[7,I.principal||'']],teach:[[1,dt.l||day_],[2,dt.s||sol],[3,'គ្រូបន្ទុកថ្នាក់',1],[7,I.teacher||'']]};
}
const facts=t=>[['ចំនួនសិស្សដែលមករៀន',t.n],['ចំនួនថ្ងៃសិក្សា',t.days],['ចំនួនពេលដែលសិស្សត្រូវមករៀន',t.must],['ចំនួនពេលអវត្តមាន',t.abs],['ចំនួនពេលមករៀនពិតប្រាកដ',t.come],['ភាគរយអវត្តមាន',pct(t.pc)]];
async function pdf(){
  const d=doc(),W=210,H=297,X=7,{T,text,rect,blank,push,done}=await A.kit(W,H),HF='#d9edf5',tw=d.Yr?10:8,nw=d.Yr?44:38,fix=6+nw+6+3*tw,w=(W-2*X-fix)/d.n;
  const cw=[6,nw,6,...d.H.map(()=>w),tw,tw,tw],cx=cw.reduce((a,v)=>[...a,a.at(-1)+v],[X]),N=d.L.length,hh=7,head=45,lh=4.4,tail=3+15.5+8*lh,bot=H-7;
  let rh=Math.min(6.2,(bot-head-hh-tail)/(N+1)),slots=[N];
  if(rh<3.5){rh=5;slots=[];let n=N,y=head+hh;for(;;){const t=Math.min(n,Math.floor((bot-5-y)/rh));slots.push(t);n-=t;y+=t*rh;if(!n){if(y+rh+tail>bot-5)slots.push(0);break}y=X+hh}}
  const box=(v,j,y,h,o={},fill,k=1)=>{const ww=cx[j+k]-cx[j];rect(cx[j],y,ww,h,fill);text(v,cx[j],y,ww,h,o)};let r=0;
  for(let p=0;p<slots.length;p++){
    blank();let y=X;
    if(!p){A.leadPdf({text,T},d.c,W,X,y,6);text(d.title,X,y+23.5,W-2*X,7.5,{s:4.5,f:T,col:'#005a7d'});text(d.sub,X,y+30.5,W-2*X,6.5,{s:3.5,f:T});y=head}
    if(slots[p]||!p){['ល.រ','គោត្តនាម និង នាម','ភេទ',...d.H,'ច','អ','សរុប'].forEach((t,j)=>box(t,j,y,hh,{s:d.Yr&&j>2?2.6:2.7,b:true},d.off[j-3]?'#cfd6da':HF));y+=hh}
    for(let i=0;i<slots[p];i++,r++,y+=rh){const o=d.L[r],s=Math.min(2.9,rh*.7);[o.no,o.nm.join(' ').trim(),o.sex,...o.v,o.p,o.u,o.p+o.u].forEach((v,j)=>box(v,j,y,rh,{s,al:j===1?'left':'center',b:j>2,col:v==='អ'?'#d00000':v==='ច'?'#0038c0':'#10222c'},d.off[j-3]?'#e6eaec':r%2?'#f5fafc':'#fff'))}
    if(p===slots.length-1){
      const S=j=>d.Yr?d.L.reduce((a,o)=>a+(+o.v[j]||0),0):d.L.filter(o=>o.v[j]).length;
      box('សរុបអវត្តមាន',0,y,rh,{s:2.8,b:true},HF,3);[...d.H.map((_,j)=>S(j)||''),d.t.p,d.t.u,d.t.abs].forEach((v,j)=>box(v,j+3,y,rh,{s:2.6,b:true},HF));y+=rh+3;
      const fw=(W-2*X)/3;facts(d.t).forEach(([t,v],i)=>{const x=X+i%3*fw,Y_=y+(i>2?7:0);rect(x,Y_,fw,7);text(t,x,Y_,fw-17,7,{s:2.9,al:'left'});text(v,x+fw-17,Y_,17,7,{s:3.2,b:true,col:i===5?'#d00000':'#10222c'})});y+=15.5;
      const hw=(W-2*X)/2;[d.boss,d.teach].forEach((f,i)=>f.forEach(([n,t,m])=>text(t,X+i*hw,y+n*lh,hw,lh,{s:m?3.3:3,f:m?T:undefined,b:n===7})));}
    if(slots.length>1)text(`${p+1} / ${slots.length}`,X,H-7,W-2*X,5,{s:2.6,col:'#4b616c'});
    await push();
  }
  return done();
}
async function xlsx(){
  const X=await A.excel(),d=doc(),z=new X.Workbook(),w=z.addWorksheet((d.Yr?'សរុបឆ្នាំសិក្សា':'អវត្តមាន '+MN[M-1]).slice(0,31),{views:[{state:'frozen',xSplit:5,ySplit:7}]});
  const F=(o={})=>({name:'Khmer OS Battambang',size:9,...o}),MU=(s,c)=>({name:'Khmer OS Muol Light',size:s,...(c?{color:{argb:c}}:{})}),t_={style:'thin',color:{argb:'FF7F9BA8'}},box={top:t_,left:t_,bottom:t_,right:t_},fill=c=>({type:'pattern',pattern:'solid',fgColor:{argb:c}}),HF=fill('FFD9EDF5');
  // ល.រ គោត្តនាម នាម ភេទ | ថ្ងៃ ឬខែ | ច អ សរុប
  const a=5,b=4+d.n,N=b+3,r0=8,r1=Math.max(8,7+d.L.length),T=r1+1,L=i=>w.getColumn(i).letter,half=Math.floor(N/2);
  w.columns=[4.5,10,14,5,...d.H.map(()=>d.Yr?8.5:3.3),...[6,6,6.5]].map(x=>({width:x}));
  const at=(r,i,j,v,font,al='center')=>{if(j>i)w.mergeCells(r,i,r,j);Object.assign(w.getCell(r,i),{value:v===''?null:v,font,alignment:{horizontal:al,vertical:'middle',shrinkToFit:true}})};
  A.leadXlsx(w,d.c,N);at(5,1,N,d.title,MU(13,'FF005A7D'));at(6,1,N,d.sub,MU(10));w.getRow(5).height=27;w.getRow(6).height=21;
  ['ល.រ','គោត្តនាម','នាម','ភេទ',...d.H,'ច','អ','សរុប'].forEach((t,i)=>Object.assign(w.getCell(7,i+1),{value:t,font:F({bold:true}),border:box,fill:d.off[i-4]?fill('FFCFD6DA'):HF,alignment:{horizontal:'center',vertical:'middle',shrinkToFit:true}}));w.getRow(7).height=24;
  d.L.forEach((o,k)=>{const r=r0+k,R=`${L(a)}${r}:${L(b)}${r}`,P=L(b+1)+r,U=L(b+2)+r;w.getRow(r).height=17;
    [o.no,...o.nm,o.sex,...o.v,d.Yr?o.p:{formula:`COUNTIF(${R},"ច")`,result:o.p},d.Yr?o.u:{formula:`COUNTIF(${R},"អ")`,result:o.u},{formula:`${P}+${U}`,result:o.p+o.u}].forEach((v,i)=>{const q=w.getCell(r,i+1);Object.assign(q,{value:v===''?null:v,font:F({bold:i>3,...(v==='អ'?{color:{argb:'FFD00000'}}:v==='ច'?{color:{argb:'FF0038C0'}}:{})}),border:box,alignment:{horizontal:i===1||i===2?'left':'center',vertical:'middle',shrinkToFit:i<4}});if(d.off[i-4])q.fill=fill('FFE6EAEC');if(!d.Yr&&i>3&&i<4+d.n)q.dataValidation={type:'list',allowBlank:true,formulae:['"ច,អ"']}})});
  at(T,1,4,'សរុបអវត្តមាន',F({bold:true}));w.getRow(T).height=19;for(let i=1;i<=N;i++)Object.assign(w.getCell(T,i),{border:box,fill:HF});
  for(let i=a;i<=N;i++){const R=`${L(i)}${r0}:${L(i)}${r1}`,j=i-a,res=i===b+1?d.t.p:i===b+2?d.t.u:i===N?d.t.abs:d.Yr?d.L.reduce((s,o)=>s+(+o.v[j]||0),0):d.L.filter(o=>o.v[j]).length;
    Object.assign(w.getCell(T,i),{value:{formula:i>b||d.Yr?`SUM(${R})`:`COUNTIF(${R},"ច")+COUNTIF(${R},"អ")`,result:res},font:F({bold:true,size:8}),alignment:{horizontal:'center',vertical:'middle',shrinkToFit:true}})}
  const g=T+2,f=[{formula:`COUNTA(A${r0}:A${r1})`,result:d.t.n},d.t.days,{formula:`D${g}*D${g+1}`,result:d.t.must},{formula:`${L(N)}${T}`,result:d.t.abs},{formula:`D${g+2}-D${g+3}`,result:d.t.come},{formula:`IFERROR(D${g+3}/D${g+2},0)`,result:d.t.pc}];
  facts(d.t).forEach(([t],i)=>{at(g+i,1,3,t,F(),'left');at(g+i,4,4,f[i],F({bold:true}));w.getRow(g+i).height=18});w.getCell(g+5,4).numFmt='0.00%';
  const s=g+7;for(let i=0;i<8;i++)w.getRow(s+i).height=18;[[d.boss,1,half],[d.teach,half+1,N]].forEach(([q,i,j])=>q.forEach(([n,t,m])=>at(s+n,i,j,t,m?MU(10):F({bold:n===7}))));
  w.pageSetup={paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:d.L.length>60?0:1,horizontalCentered:true,margins:{left:.3,right:.3,top:.35,bottom:.35,header:.15,footer:.15},printArea:`A1:${L(N)}${s+7}`,printTitlesRow:'7:7'};
  return new Blob([await z.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}

/* ---------- ព្រឹត្តិការណ៍ ---------- */
$('t-mon').innerHTML=MN.map((m,i)=>`<option value="${i+1}">ខែ${m}</option>`).join('');for(let y=Y-2;y<=Y+2;y++)$('t-yr').add(new Option(kh(y),y));
const go=(y,m,d=D)=>{if(m<1){y--;m=12}if(m>12){y++;m=1}Y=y;M=m;D=Math.min(d,dim(y,m));draw(C())},step=n=>{const x=new Date(Y,M-1,D+n);go(x.getFullYear(),x.getMonth()+1,x.getDate())};
const setMode=m=>{mode=m;sig='';try{localStorage.setItem('gb-at',m)}catch{}};
$('t-mode').onclick=v=>{const m=v.target.closest('button')?.dataset.m;if(m){setMode(m);draw(C())}};
$('t-mon').onchange=()=>go(Y,+$('t-mon').value);$('t-yr').onchange=()=>go(+$('t-yr').value,M);
$('t-prev').onclick=()=>mode==='year'?go(Y-1,M):go(Y,M-1);$('t-next').onclick=()=>mode==='year'?go(Y+1,M):go(Y,M+1);
$('t-find').oninput=body;$('t-top').onchange=()=>{top=$('t-top').checked;year()};
$('t-dp').onclick=()=>step(-1);$('t-dn').onclick=()=>step(1);$('t-now').onclick=()=>{const t=new Date();go(t.getFullYear(),t.getMonth()+1,t.getDate())};$('t-hol').onclick=()=>toggle(D);
$('t-list').onclick=v=>{const b=v.target.closest('[data-k]');if(b)setMark(b.closest('li').dataset.s,D,b.dataset.k)};
$('tyear').onclick=v=>{const b=v.target.closest('[data-m]');if(b){setMode('month');go(+b.dataset.y,+b.dataset.m)}};
const turn={'':'អ','អ':'ច','ច':''};
$('tgrid').onclick=v=>{const h=v.target.closest('[data-h]');if(h)return toggle(+h.dataset.h);const q=v.target.closest('td[data-d]');if(!q)return;q.focus({preventScroll:true});const s=q.parentNode.dataset.s,d=+q.dataset.d;setMark(s,d,turn[mark(Y,M,s,d)])};
$('tgrid').onkeydown=v=>{const q=v.target.closest('td[data-d]');if(!q||v.ctrlKey||v.metaKey||v.altKey)return;const s=q.parentNode.dataset.s,d=+q.dataset.d,k=v.key,to=r=>r?.querySelector(`td[data-d="${d}"]`);
  const mv={ArrowLeft:()=>cell(s,d-1),ArrowRight:()=>cell(s,d+1),ArrowUp:()=>to(q.parentNode.previousElementSibling),ArrowDown:()=>to(q.parentNode.nextElementSibling)}[k];
  if(mv){v.preventDefault();mv()?.focus()}
  else if(k==='Enter'||k===' '){v.preventDefault();setMark(s,d,turn[mark(Y,M,s,d)])}
  else if(k==='ច'||k==='c')setMark(s,d,'ច');else if(k==='អ'||k==='a')setMark(s,d,'អ');
  else if(k==='Backspace'||k==='Delete'){v.preventDefault();setMark(s,d,'')}};
$('t-x').onclick=()=>A.save('xlsx',xlsx,$('t-x'),title());$('t-pdf').onclick=()=>A.save('pdf',pdf,$('t-pdf'),title());
return{open,draw,keep,back,tally};
};
