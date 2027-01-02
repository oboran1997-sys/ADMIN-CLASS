/* សៀវភៅតាមដានការសិក្សា៖ សិស្សម្នាក់ មួយឆមាស មួយសន្លឹក A4
   ពិន្ទុយកពី «ពិន្ទុគ្រប់មុខវិជ្ជា» អវត្តមានយកពី «សម្រង់អវត្តមាន» មតិគ្រូវាយនៅទីនេះ (profile: tb_<ខែ>) */
window.followBook=A=>{
const{$,e,C,ls,r2}=A,BL='#0a35c8',RD='#d00000',HF='#e8eefc',B='"Num","Battambang","Khmer OS Battambang",sans-serif';
let who=null,sem=ls('tbs')||'1',all=false,run=0,sig='';
const studs=()=>[...A.studs().values()].sort((a,b)=>a.no-b.no),kn=n=>'១២'[n-1],sems=()=>sem==='3'?[1,2]:[+sem];
const NOTE='មតិគ្រូបន្ទុកថ្នាក់',SIGN='មតិ និងហត្ថលេខាអាណាព្យាបាល';
/* ទិន្នន័យមួយឆមាស៖ គណនាម្ដងសម្រាប់សិស្សទាំងអស់ */
function half(n){
  const c=C(),P=A.aper(c).filter(p=>p.n===n),x=P.find(p=>p.x),I=c.info,d='................',dt=c.dates[x.id]||{},pt=c.dates['p_'+x.id]||{},day='ថ្ងៃ...............ខែ..............ឆ្នាំ................ព.ស.២៥៧...',sol=`${I.commune||d}, ថ្ងៃទី.........ខែ..............ឆ្នាំ២០២...`;
  return{c,n,P:P.map(p=>({...p,s:p.x?'ប្រឡងឆមាស':p.t.replace(/^ខែ/,''),K:new Map(A.calc(c,p.id).L.map(r=>[r.s.id,r]))})),title:`សៀវភៅតាមដានការសិក្សា ឆមាសទី${kn(n)}`,year:`ឆ្នាំសិក្សា ${c.year}`,
    boss:['បានឃើញ និងឯកភាព',pt.l||day,pt.s||sol,I.ptitle||(/^វិទ្យាល័យ/.test(I.school||'')?'នាយកវិទ្យាល័យ':'នាយកសាលា'),I.principal||''],teach:['',dt.l||day,dt.s||sol,'គ្រូទទួលបន្ទុកថ្នាក់',I.teacher||'']};
}
function page(m,s){
  const R=m.P.map(p=>({p,r:p.K.get(s.id),ab:p.x?null:A.tally(s.id,[p.t])})),c=m.c,v=f=>R.map(f);
  return{s,info:[['អត្តលេខ',A.pval(s,'sid')||String(s.no)],['ឈ្មោះសិស្ស',(A.pval(s,'ln')+'  '+A.pval(s,'fn')).trim()],['ភេទ',s.sex==='ស'?'ស្រី':s.sex==='ប'?'ប្រុស':''],['ថ្នាក់ទី',c.name]],
    rows:c.subj.map((j,i)=>({n:j.n,max:j.max,v:v(x=>x.r?.v[i]??null)})),any:R.some(x=>x.r?.sum!=null),
    sum:v(x=>x.r?.sum==null?null:r2(x.r.sum)),avg:v(x=>x.r?.avg??null),k:v(x=>x.r?.k??null),g:v(x=>!x.r||x.r.avg==null?'':x.r.quit?'បោះបង់':A.gof(c,x.r.avg,'l').t),
    p:v(x=>x.ab?x.ab[0]:null),u:v(x=>x.ab?x.ab[1]:null),note:v(x=>s.p?.['tb_'+x.p.id]||'')};
}
/* ---------- គូរ (អេក្រង់ និង PDF) ---------- */
function paint(k,m,d){
  const{g,q,T,text,blank}=k,X=12,w=186,N=m.P.length,cw=[8,38,16,...m.P.map(()=>124/N)],cx=cw.reduce((a,v)=>[...a,a.at(-1)+v],[X]),end=cx.at(-1);
  const box=(t,x,y,ww,h,o={},fill)=>{if(fill){g.fillStyle=fill;g.fillRect(x*q,y*q,ww*q,h*q)}g.strokeStyle=BL;g.lineWidth=.2*q;g.strokeRect(x*q,y*q,ww*q,h*q);text(t,x,y,ww,h,{s:3.2,...o})};
  blank();let y=8;A.leadPdf(k,m.c,210,X,y,5.8,3.7);y+=23;text(m.title,X,y,w,8,{s:4.8,f:T,col:BL});text(m.year,X,y+8,w,6,{s:3.5,f:T,col:BL});y+=15;
  {let s=3.5;const f=b=>g.font=`${b?700:400} ${s*q}px ${B}`,wd=()=>d.info.reduce((a,[t,v])=>{f(0);a+=g.measureText(t+' ').width;f(1);return a+g.measureText(v).width},0);while(s>2.4&&wd()>(w-16)*q)s-=.05;
    const gap=(w*q-wd())/(d.info.length-1);let x=X*q;g.textAlign='left';g.textBaseline='middle';for(const[t,v]of d.info){f(0);g.fillStyle=BL;g.fillText(t+' ',x,(y+3.5)*q);x+=g.measureText(t+' ').width;f(1);g.fillStyle=RD;g.fillText(v,x,(y+3.5)*q);x+=g.measureText(v).width+gap}}
  y+=8;const H={f:T,s:2.9,col:BL},hh=8;
  ['ល.រ','មុខវិជ្ជា','អតិបរមា',...m.P.map(p=>p.s)].forEach((t,i)=>box(t,cx[i],y,cw[i],hh,H,i>2&&m.P[i-3].x?'#fbf3dc':HF));y+=hh;
  const rh=Math.min(6.4,80/Math.max(1,d.rows.length)),z=Math.min(3.3,rh*.52);
  d.rows.forEach((r,i)=>{box(i+1,cx[0],y,cw[0],rh,{s:z});box(r.n,cx[1],y,cw[1],rh,{s:z,al:'left'});box(r.max,cx[2],y,cw[2],rh,{s:z});r.v.forEach((v,j)=>box(v??'',cx[3+j],y,cw[3+j],rh,{s:z,col:v!=null&&v<r.max/2?RD:'#10222c'}));y+=rh});
  const sh=6.2,line=(t,V,o)=>{box(t,cx[0],y,cx[3]-cx[0],sh,{s:3.2,b:true,col:BL},HF);V.forEach((v,j)=>box(v??'',cx[3+j],y,cw[3+j],sh,{s:3.3,b:true,...o}));y+=sh};
  line('ពិន្ទុសរុប',d.sum,{col:BL});line('មធ្យមភាគ (លើ 50)',d.avg.map(v=>v==null?'':v.toFixed(2)),{col:BL});line('ចំណាត់ថ្នាក់',d.k,{col:RD});line('និទ្ទេស',d.g,{col:RD});line('អវត្តមានមានច្បាប់',d.p);line('អវត្តមានឥតច្បាប់',d.u);
  y+=4;const a=[24,81,81],ax=[X,X+a[0],X+a[0]+a[1]];['ខែ',NOTE,SIGN].forEach((t,i)=>box(t,ax[i],y,a[i],7,H,HF));y+=7;
  const sg=35,nh=Math.min(11,(290-sg-y)/N);m.P.forEach((p,i)=>{box(p.s,ax[0],y,a[0],nh,{s:3.1,b:true,col:BL});box(d.note[i],ax[1],y,a[1],nh,{s:3,al:'left'});box('',ax[2],y,a[2],nh);y+=nh});
  y+=2.5;[m.boss,m.teach].forEach((f,i)=>[0,1,2,3,6].forEach((n,j)=>text(f[j],X+i*w/2,y+n*4.7,w/2,4.7,{s:j===3?3.2:2.9,f:j===3?T:undefined,b:j===4,col:BL})));
}
const pick=()=>{const M=sems().map(half),L=studs().filter(s=>all||s.id===who);return{M,L:all?L.filter(s=>M.some(m=>page(m,s).any)):L}};
async function pdf(){
  const{M,L}=pick(),k=await A.kit(210,297),b=$('b-pdf');let i=0;
  for(const s of L){for(const m of M){paint(k,m,page(m,s));await k.push(L.length>1?.82:.93)}if(++i%3===0){b.textContent=`${i} / ${L.length}`;await new Promise(r=>setTimeout(r))}}
  return k.done();
}
async function xlsx(){
  const X=await A.excel(),{M,L}=pick(),z=new X.Workbook();
  const c_=v=>({argb:'FF'+v.slice(1).toUpperCase()}),F=(o={})=>({name:'Khmer OS Battambang',size:10,...o}),MU=s=>({name:'Khmer OS Muol Light',size:s,color:c_(BL)}),t_={style:'thin',color:c_(BL)},bd={top:t_,left:t_,bottom:t_,right:t_},hf={type:'pattern',pattern:'solid',fgColor:c_(HF)};
  for(const s of L)for(const m of M){
    const d=page(m,s),N=m.P.length,n=3+N,w=z.addWorksheet(`${s.no} ${s.name}`.replace(/[\\/*?:[\]]/g,' ').slice(0,25)+(M.length>1?' ឆ'+m.n:''));w.columns=[11,22,10,...m.P.map(()=>Math.max(9,66/N))].map(x=>({width:x}));
    const at=(r,a,b,v,font,o={})=>{if(b>a)w.mergeCells(r,a,r,b);Object.assign(w.getCell(r,a),{value:v===''||v==null?null:v,font,alignment:{horizontal:o.al||'center',vertical:'middle',...(o.wrap?{wrapText:true}:{shrinkToFit:true})}});if(o.box)for(let j=a;j<=b;j++){w.getCell(r,j).border=bd;if(o.h)w.getCell(r,j).fill=hf}},L_=j=>w.getColumn(j).letter,bx={box:1},h={box:1,h:1};
    A.leadXlsx(w,m.c,n,11,21);at(5,1,n,m.title,MU(13));at(6,1,n,m.year,MU(10));w.getRow(5).height=30;w.getRow(6).height=22;
    at(7,1,n,{richText:d.info.flatMap(([t,v],i)=>[{text:(i?'        ':'')+t+' ',font:F({color:c_(BL)})},{text:v,font:F({bold:true,color:c_(RD)})}])},F());w.getRow(7).height=24;
    ['ល.រ','មុខវិជ្ជា','អតិបរមា',...m.P.map(p=>p.s)].forEach((t,i)=>at(8,i+1,i+1,t,MU(9),h));w.getRow(8).height=26;let r=9;const a=r;
    d.rows.forEach((o,i)=>{w.getRow(r).height=20;at(r,1,1,i+1,F(),bx);at(r,2,2,o.n,F(),{...bx,al:'left'});at(r,3,3,o.max,F(),bx);o.v.forEach((v,j)=>at(r,4+j,4+j,v,F(v!=null&&v<o.max/2?{color:c_(RD)}:{}),bx));r++});
    const b=r-1,T=r,row=(t,V,f,fmt)=>{w.getRow(r).height=20;at(r,1,3,t,F({bold:true,color:c_(BL)}),h);V.forEach((v,j)=>{at(r,4+j,4+j,v,F({bold:true,...f}),bx);if(fmt)w.getCell(r,4+j).numFmt=fmt});r++};
    row('ពិន្ទុសរុប',d.sum.map((v,j)=>v==null?null:{formula:`SUM(${L_(4+j)}${a}:${L_(4+j)}${b})`,result:v}),{color:c_(BL)});row('មធ្យមភាគ (លើ 50)',d.avg.map((v,j)=>v==null?null:{formula:`ROUND(${L_(4+j)}${T}/${m.c.div},2)`,result:v}),{color:c_(BL)},'0.00');
    row('ចំណាត់ថ្នាក់',d.k,{color:c_(RD)});row('និទ្ទេស',d.g,{color:c_(RD)});row('អវត្តមានមានច្បាប់',d.p);row('អវត្តមានឥតច្បាប់',d.u);
    r++;const mid=3+Math.floor(N/2);at(r,1,1,'ខែ',MU(9),h);at(r,2,mid,NOTE,MU(9),h);at(r,mid+1,n,SIGN,MU(9),h);w.getRow(r++).height=24;
    m.P.forEach((p,i)=>{at(r,1,1,p.s,F({bold:true,size:9,color:c_(BL)}),{...bx,wrap:1});at(r,2,mid,d.note[i],F(),{...bx,al:'left',wrap:1});at(r,mid+1,n,'',F(),bx);w.getRow(r++).height=32});
    r++;[[m.boss,1,mid-1],[m.teach,mid,n]].forEach(([f,x,y])=>[0,1,2,3,6].forEach((i,j)=>at(r+i,x,y,f[j],j===3?MU(10):F({bold:j===4,color:c_(BL)}))));for(let i=0;i<7;i++)w.getRow(r+i).height=18;
    w.pageSetup={paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:1,horizontalCentered:true,margins:{left:.4,right:.4,top:.4,bottom:.4,header:.15,footer:.15},printArea:`A1:${L_(n)}${r+6}`};
  }
  return new Blob([await z.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
/* ---------- បង្ហាញ ---------- */
async function draw(c){
  const L=studs(),me=++run;if(!['1','2','3'].includes(sem))sem='1';
  for(const b of $('b-sem').children)b.setAttribute('aria-pressed',b.dataset.s===sem);for(const b of $('b-who').children)b.setAttribute('aria-pressed',(b.dataset.a==='1')===all);
  if(!L.some(s=>s.id===who))who=L[0]?.id||null;const s=A.studs().get(who),ok=!!s&&A.loaded(),i=L.indexOf(s);
  $('b-stu').innerHTML=L.map((s,i)=>`<option value="${e(s.id)}">${i+1}. ${e(s.name)}</option>`).join('');$('b-stu').value=who||'';$('b-prev').disabled=i<1;$('b-next').disabled=i<0||i>=L.length-1;
  const st=A.tally.state(),n=ok&&all?pick().L.length:1;$('b-x').disabled=$('b-pdf').disabled=!ok||st==='wait'||!n;
  $('b-note').textContent=!ok||!all?'':n?`នឹងទាញយកសិស្ស ${n} នាក់ ដែលមានពិន្ទុ (${n*sems().length} សន្លឹក)។`:'មិនទាន់មានសិស្សណាមានពិន្ទុក្នុងឆមាសនេះទេ។';
  $('b-warn').textContent=st==='error'?'បើកទិន្នន័យអវត្តមានមិនបាន ដូច្នេះជួរអវត្តមានទុកទទេ។':'';
  if(!ok){sig='';$('b-form').innerHTML='';$('b-page').innerHTML=`<p>${A.loaded()?'មិនទាន់មានសិស្សទេ។':'កំពុងបើកបញ្ជីសិស្ស…'}</p>`;return}
  const M=sems().map(half),k2=JSON.stringify([c.id,who,sem,M.map(m=>m.P.map(p=>[p.id,p.s]))]);
  if(k2!==sig){sig=k2;$('b-form').innerHTML=`<h4>${NOTE}</h4>`+M.map(m=>`<div class="t${m.n}"><b>ឆមាសទី${kn(m.n)}</b>${m.P.map(p=>`<label><span>${e(p.s)}</span><input data-k="tb_${e(p.id)}" maxlength="160"></label>`).join('')}</div>`).join('')}
  for(const x of $('b-form').querySelectorAll('input'))if(x!==document.activeElement)x.value=s.p?.[x.dataset.k]||'';
  const cv=[];for(const m of M){const k=await A.kit(210,297);if(me!==run)return;const d=page(m,s);paint(k,m,d);k.cv.setAttribute('role','img');k.cv.setAttribute('aria-label',`${m.title} ${s.name}`);cv.push(k.cv)}
  $('b-page').replaceChildren(...cv);
}
const redo=()=>draw(C());
$('b-sem').onclick=v=>{const s=v.target.closest('[data-s]')?.dataset.s;if(s){sem=s;ls('tbs',s);redo()}};
$('b-who').onclick=v=>{const b=v.target.closest('[data-a]');if(b){all=b.dataset.a==='1';redo()}};
$('b-form').onchange=v=>{const i=v.target;if(i.dataset.k&&who)A.setP(who,{[i.dataset.k]:i.value.trim()});redo()};
$('b-form').onkeydown=v=>{if(v.key!=='Enter')return;v.preventDefault();const L=[...$('b-form').querySelectorAll('input')],n=L[L.indexOf(v.target)+1];n?n.focus():v.target.blur()};
const go=id=>{document.activeElement?.closest?.('#b-form')&&document.activeElement.blur();who=id;redo()};
$('b-stu').onchange=()=>go($('b-stu').value);
const step=n=>{const L=studs(),s=L[L.findIndex(s=>s.id===who)+n];if(s)go(s.id)};$('b-prev').onclick=()=>step(-1);$('b-next').onclick=()=>step(1);
const name=()=>'សៀវភៅតាមដានការសិក្សា '+(sem==='3'?'ពេញឆ្នាំ':'ឆមាសទី'+kn(+sem))+(all?'':' '+(A.studs().get(who)?.name||''));
$('b-pdf').onclick=()=>A.save('pdf',pdf,$('b-pdf'),name());$('b-x').onclick=()=>A.save('xlsx',xlsx,$('b-x'),name());
return{draw};
};
