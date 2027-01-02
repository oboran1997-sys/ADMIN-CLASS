/* ព្រឹត្តិបត្រពិន្ទុ៖ សិស្សម្នាក់ មួយសន្លឹក A4 សម្រាប់ខែនីមួយៗ
   និទ្ទេសជ្រើសបាន ២ បែប៖ 'l' = A B C D E F, 'w' = ល្អ ល្អបង្គួរ មធ្យម ខ្សោយ */
window.reportCard=A=>{
const{$,e,C,ls,toast}=A,BL='#0a35c8',RD='#e00000',HF='#e8eefc';
let who=null,gk=ls('rg')==='w'?'w':'l',all=false,run=0;
const studs=()=>[...A.studs().values()].sort((a,b)=>a.no-b.no);
const per=()=>{const P=A.aper(C());return P.find(p=>p.id===A.ap())||P[0]};
const title=p=>p.x?`ព្រឹត្តិបត្រពិន្ទុនៃការសិក្សា ប្រឡងឆមាសទី${'១២'[p.n-1]}`:`ព្រឹត្តិបត្រពិន្ទុនៃការសិក្សាប្រចាំ${p.t}`;
const pad4=v=>/^\d{1,4}$/.test(v)?String(v).padStart(4,'0'):v;

/* ទិន្នន័យរួមរបស់ខែ និងរបស់សិស្សម្នាក់ៗ */
function month(){
  const c=C(),p=per(),K=A.calc(c,p.id),S=A.gscale(c,gk),I=c.info,d='................',dt=c.dates[p.id]||{},pt=c.dates['p_'+p.id]||{};
  const day='ថ្ងៃ...............ខែ..............ឆ្នាំ................ព.ស.២៥៧...',sol=`${I.commune||d}, ថ្ងៃទី.........ខែ..............ឆ្នាំ២០២...`;
  return{c,p,S,title:title(p),year:`ឆ្នាំសិក្សា ${c.year}`,n:K.L.length,on:K.L.filter(r=>r.sum!=null).length,top:A.r2(50*c.div),names:p.x?c['s'+p.n].map(m=>m.n):[p.t],K,
    boss:['បានឃើញ និងឯកភាព',pt.l||day,pt.s||sol,I.ptitle||(/^វិទ្យាល័យ/.test(I.school||'')?'នាយកវិទ្យាល័យ':'នាយកសាលា'),I.principal||''],teach:['',dt.l||day,dt.s||sol,'គ្រូទទួលបន្ទុកថ្នាក់',I.teacher||'']};
}
function card(m,r){
  const s=r.s,ab=A.tally(s.id,m.names),g=r.quit?'បោះបង់':r.avg==null?'':A.gof(m.c,r.avg,gk).t;
  return{id:s.id,sid:pad4(A.pval(s,'sid')||String(s.no)),name:(A.pval(s,'ln')+'  '+A.pval(s,'fn')).trim(),sex:s.sex==='ស'?'ស្រី':s.sex==='ប'?'ប្រុស':'',
    // ពិន្ទុ 0 មិនគូសនិទ្ទេស ដូចគំរូ
    rows:m.c.subj.map((j,i)=>{const v=r.v[i];return{n:j.n,max:j.max,v,g:v>0?m.S.indexOf(m.S.find(x=>v/j.max*50>=x.m-1e-9)||m.S.at(-1)):-1}}),
    sum:r.sum==null?null:A.r2(r.sum),avg:r.avg,k:r.k,g,p:ab?ab[0]:null,u:ab?ab[1]:null};
}
const info=(m,d)=>[['អត្តលេខ',d.sid],['ឈ្មោះសិស្ស',d.name],['ភេទ',d.sex],['ថ្នាក់ទី',m.c.name],['សិស្សសរុប',m.n+' នាក់']];
const spans=m=>m.S.length===6?[2,1,2,1]:[1,1,1,1];

/* ---------- គូរលើ canvas៖ ប្រើទាំងមើលលើអេក្រង់ និង PDF ---------- */
function paint(k,m,d){
  const{g,q,T,text,blank}=k,W=210,X=12,w=W-2*X,G=m.S.length,gw=94/G,cw=[10,46,17,19,...m.S.map(()=>gw)],cx=cw.reduce((a,v)=>[...a,a.at(-1)+v],[X]),end=cx.at(-1);
  const box=(t,x,y,ww,h,o={},fill)=>{if(fill){g.fillStyle=fill;g.fillRect(x*q,y*q,ww*q,h*q)}g.strokeStyle=BL;g.lineWidth=.22*q;g.strokeRect(x*q,y*q,ww*q,h*q);text(t,x,y,ww,h,{s:3.4,col:'#10222c',...o})};
  const tick=(x,y,h)=>{const u=Math.min(2.3,h*.3);g.strokeStyle=RD;g.lineWidth=.75*q;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo((x-u)*q,(y+u*.1)*q);g.lineTo((x-u*.3)*q,(y+u*.8)*q);g.lineTo((x+u*1.1)*q,(y-u*.9)*q);g.stroke()};
  blank();let y=9;A.leadPdf(k,m.c,W,X,y,6.2,4);y+=26;
  text(m.title,X,y,w,9,{s:4.8,f:T,col:BL});text(m.year,X,y+9,w,7,{s:3.8,f:T,col:BL});y+=18;
  // ជួរព័ត៌មានសិស្ស៖ ពាក្យខៀវ តម្លៃក្រហម
  {let s=3.5,P=info(m,d),B='"Num","Battambang","Khmer OS Battambang",sans-serif',f=b=>g.font=`${b?700:400} ${s*q}px ${B}`,wd=()=>P.reduce((a,[t,v])=>{f(0);a+=g.measureText(t+' ').width;f(1);return a+g.measureText(v).width},0);while(s>2.4&&wd()>(w-16)*q)s-=.05;
    const gap=(w*q-wd())/(P.length-1);let x=X*q;g.textAlign='left';g.textBaseline='middle';for(const[t,v]of P){f(0);g.fillStyle=BL;g.fillText(t+' ',x,(y+4)*q);x+=g.measureText(t+' ').width;f(1);g.fillStyle=RD;g.fillText(v,x,(y+4)*q);x+=g.measureText(v).width+gap}}
  y+=9;
  const H={f:T,s:3.1,col:BL},hh=7.5;
  box('ល.រ',cx[0],y,cw[0],2*hh,H,HF);box('មុខវិជ្ជា',cx[1],y,cw[1],2*hh,H,HF);box('ពិន្ទុតាមមុខវិជ្ជា',cx[2],y,cw[2]+cw[3],hh,H,HF);box('និទ្ទេស',cx[4],y,end-cx[4],hh,H,HF);
  box('អតិបរមា',cx[2],y+hh,cw[2],hh,{...H,s:2.8},HF);box('ទទួលបាន',cx[3],y+hh,cw[3],hh,{...H,s:2.8},HF);
  m.S.forEach((x,i)=>box(x.t,cx[4+i],y+hh,gw,hh,{s:gk==='l'?4.2:3.5,b:true,col:A.GC[x.k]},HF));y+=2*hh;
  const rh=Math.min(8.2,109/Math.max(1,d.rows.length)),z=Math.min(3.6,rh*.5);
  d.rows.forEach((r,i)=>{box(i+1,cx[0],y,cw[0],rh,{s:z});box(r.n,cx[1],y,cw[1],rh,{s:z,al:'left'});box(r.max,cx[2],y,cw[2],rh,{s:z,col:RD});box(r.v??'',cx[3],y,cw[3],rh,{s:z*1.06,b:true,col:BL});
    m.S.forEach((_,j)=>{box('',cx[4+j],y,gw,rh);if(r.g===j)tick(cx[4+j]+gw/2,y+rh/2,rh)});y+=rh});
  const sh=8,sp=spans(m),a=sp.reduce((o,n)=>[...o,o.at(-1)+n*gw],[cx[4]]),lb={s:3.5,b:true,col:BL},nu={s:3.8,b:true,col:RD};
  box('ពិន្ទុសរុប',cx[0],y,cx[2]-cx[0],sh,lb,HF);box(m.top,cx[2],y,cw[2],sh,nu);box(d.sum??'',cx[3],y,cw[3],sh,nu);
  box('មធ្យមភាគ',cx[0],y+sh,cx[2]-cx[0],sh,lb,HF);box('50.00',cx[2],y+sh,cw[2],sh,nu);box(d.avg==null?'':d.avg.toFixed(2),cx[3],y+sh,cw[3],sh,nu);
  box('ចំណាត់ថ្នាក់',cx[0],y+2*sh,cx[2]-cx[0],sh,lb,HF);box(d.k??'',cx[2],y+2*sh,cw[2]+cw[3],sh,{...nu,s:4.4});
  const wA=a[2]-a[0]-gw*(G===6?0:.35),x1=a[0]+wA,w1=(end-x1)*.62;
  box('អវត្តមាន',a[0],y,wA,2*sh,lb,HF);[['មានច្បាប់',d.p],['ឥតច្បាប់',d.u]].forEach(([t,v],i)=>{box(t,x1,y+i*sh,w1,sh,{s:3.4,col:BL});box(v==null?'':v+' ដង',x1+w1,y+i*sh,end-x1-w1,sh,{...nu,s:3.5})});
  box('ក្នុងចំណោមសិស្ស',a[0],y+2*sh,a[1]-a[0],sh,{...lb,s:3.2},HF);box(m.n,a[1],y+2*sh,a[2]-a[1],sh,nu);box('និទ្ទេសរួម',a[2],y+2*sh,a[3]-a[2],sh,lb,HF);box(d.g,a[3],y+2*sh,end-a[3],sh,{...nu,s:4.2});
  y+=3*sh+2.5;const hw=w/2,lh=5;
  [m.boss,m.teach].forEach((f,i)=>[0,1,2,3,6.4].forEach((n,j)=>text(f[j],X+i*hw,y+n*lh,hw,lh,{s:j===3?3.4:3.1,f:j===3?T:undefined,b:j===4,col:BL})));y+=7.4*lh+2;
  text('មតិរបស់មាតាបិតា ឬអាណាព្យាបាលសិស្ស',X,y,w,6,{s:3.5,f:T,col:BL});y+=6;
  const n=Math.min(4,Math.floor((288-y)/7)),st=Math.min(8,(288-y)/Math.max(1,n));g.strokeStyle=BL;g.lineWidth=.25*q;g.lineCap='round';g.setLineDash([.1*q,1.1*q]);for(let i=1;i<=n;i++){g.beginPath();g.moveTo(X*q,(y+i*st-.5)*q);g.lineTo(end*q,(y+i*st-.5)*q);g.stroke()}g.setLineDash([]);g.lineCap='butt';
}
const sel=m=>all?m.K.L.filter(r=>r.sum!=null):m.K.L.filter(r=>r.s.id===who);
async function pdf(){
  const m=month(),R=sel(m),k=await A.kit(210,297),b=$('r-pdf');
  for(let i=0;i<R.length;i++){paint(k,m,card(m,R[i]));await k.push(R.length>1?.82:.93);if(R.length>1&&i%3===0){b.textContent=`${i+1} / ${R.length}`;await new Promise(r=>setTimeout(r))}}
  return k.done();
}
async function xlsx(){
  const X=await A.excel(),m=month(),z=new X.Workbook(),G=m.S.length,n=4+G;
  const F=(o={})=>({name:'Khmer OS Battambang',size:11,...o}),MU=(s,c='FF0A35C8')=>({name:'Khmer OS Muol Light',size:s,color:{argb:c}}),t_={style:'thin',color:{argb:'FF0A35C8'}},bd={top:t_,left:t_,bottom:t_,right:t_},hf={type:'pattern',pattern:'solid',fgColor:{argb:'FFE8EEFC'}},B={argb:'FF0A35C8'},R_={argb:'FFE00000'};
  for(const r0 of sel(m)){
    const d=card(m,r0),w=z.addWorksheet(`${r0.s.no} ${d.name}`.replace(/[\\/*?:[\]]/g,' ').slice(0,31));w.columns=[6,25,10,11,...m.S.map(()=>54/G)].map(x=>({width:x}));
    const at=(r,a,b,v,font,o={})=>{const r2=o.r2||r;if(b>a||r2>r)w.mergeCells(r,a,r2,b);Object.assign(w.getCell(r,a),{value:v===''||v==null?null:v,font,alignment:{horizontal:o.al||'center',vertical:'middle',shrinkToFit:true}});if(o.box)for(let i=r;i<=r2;i++)for(let j=a;j<=b;j++){w.getCell(i,j).border=bd;if(o.h)w.getCell(i,j).fill=hf}};
    A.leadXlsx(w,m.c,n,12,22);at(5,1,n,m.title,MU(14));at(6,1,n,m.year,MU(11));w.getRow(5).height=32;w.getRow(6).height=24;
    at(7,1,n,{richText:info(m,d).flatMap(([t,v],i)=>[{text:(i?'      ':'')+t+' ',font:F({color:B})},{text:v,font:F({bold:true,color:R_})}])},F());w.getRow(7).height=26;
    const h={box:1,h:1};at(8,1,1,'ល.រ',MU(10),{...h,r2:9});at(8,2,2,'មុខវិជ្ជា',MU(10),{...h,r2:9});at(8,3,4,'ពិន្ទុតាមមុខវិជ្ជា',MU(10),h);at(8,5,n,'និទ្ទេស',MU(10),h);at(9,3,3,'អតិបរមា',MU(9),h);at(9,4,4,'ទទួលបាន',MU(9),h);
    m.S.forEach((x,i)=>at(9,5+i,5+i,x.t,F({bold:true,size:12,color:{argb:'FF'+A.GC[x.k].slice(1).toUpperCase()}}),h));w.getRow(8).height=w.getRow(9).height=23;
    const a=10,b=9+d.rows.length,fr=x=>+(x.m/50).toFixed(6);
    d.rows.forEach((o,i)=>{const r=a+i;w.getRow(r).height=22;at(r,1,1,i+1,F(),{box:1});at(r,2,2,o.n,F(),{box:1,al:'left'});at(r,3,3,o.max,F({color:R_}),{box:1});at(r,4,4,o.v,F({bold:true,color:B}),{box:1});
      m.S.forEach((x,j)=>{const lo=j<G-1?`,D${r}>=ROUND(C${r}*${fr(x)},4)`:'',hi=j?`,D${r}<ROUND(C${r}*${fr(m.S[j-1])},4)`:'';at(r,5+j,5+j,{formula:`IF(AND(D${r}>0${lo}${hi}),"✓","")`,result:o.g===j?'✓':''},{name:'Segoe UI Symbol',size:12,bold:true,color:R_},{box:1})})});
    const T=b+1,lb=F({bold:true,color:B}),nu=F({bold:true,color:R_}),sp=spans(m),c=sp.reduce((o,x)=>[...o,o.at(-1)+x],[5]),bx={box:1};for(let i=0;i<3;i++)w.getRow(T+i).height=24;
    at(T,1,2,'ពិន្ទុសរុប',lb,h);at(T,3,3,m.top,nu,bx);at(T,4,4,d.sum==null?'':{formula:`SUM(D${a}:D${b})`,result:d.sum},nu,bx);
    at(T+1,1,2,'មធ្យមភាគ',lb,h);at(T+1,3,3,50,nu,bx);at(T+1,4,4,d.avg==null?'':{formula:`ROUND(D${T}/${m.c.div},2)`,result:d.avg},nu,bx);w.getCell(T+1,3).numFmt=w.getCell(T+1,4).numFmt='0.00';
    at(T+2,1,2,'ចំណាត់ថ្នាក់',lb,h);at(T+2,3,4,d.k,nu,bx);at(T,5,c[2]-1,'អវត្តមាន',lb,{...h,r2:T+1});
    [['មានច្បាប់',d.p],['ឥតច្បាប់',d.u]].forEach(([t,v],i)=>{at(T+i,c[2],c[3]-1,t,F({color:B}),bx);at(T+i,c[3],n,v,nu,bx);w.getCell(T+i,c[3]).numFmt='0" ដង"'});
    at(T+2,5,c[1]-1,'ក្នុងចំណោមសិស្ស',lb,h);at(T+2,c[1],c[2]-1,m.n,nu,bx);at(T+2,c[2],c[3]-1,'និទ្ទេសរួម',lb,h);at(T+2,c[3],n,d.g,nu,bx);
    let r=T+4;const mid=4;for(let i=0;i<8;i++)w.getRow(r+i).height=20;[[m.boss,1,mid],[m.teach,mid+1,n]].forEach(([f,x,y])=>[0,1,2,3,7].forEach((i,j)=>at(r+i,x,y,f[j],j===3?MU(10):F({size:10,bold:j===4,color:B}))));
    r+=9;at(r,1,n,'មតិរបស់មាតាបិតា ឬអាណាព្យាបាលសិស្ស',MU(10));w.getRow(r).height=22;for(let i=1;i<5;i++){w.mergeCells(r+i,1,r+i,n);for(let j=1;j<=n;j++)w.getCell(r+i,j).border={bottom:{style:'dotted',color:B}};w.getRow(r+i).height=22}
    w.pageSetup={paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:1,horizontalCentered:true,margins:{left:.4,right:.4,top:.4,bottom:.4,header:.15,footer:.15},printArea:`A1:${w.getColumn(n).letter}${r+4}`};
  }
  return new Blob([await z.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}

/* ---------- បង្ហាញ ---------- */
async function draw(c){
  const P=A.aper(c);if(!P.some(p=>p.id===A.ap()))A.ap(P[0].id);
  $('r-per').innerHTML=A.chips(c,P);const p=per(),L=studs();$('v-rc').className='t'+p.n;$('r-title').textContent=title(p);
  for(const b of $('r-gk').children)b.setAttribute('aria-pressed',b.dataset.g===gk);for(const b of $('r-who').children)b.setAttribute('aria-pressed',(b.dataset.a==='1')===all);
  if(!L.some(s=>s.id===who))who=L[0]?.id||null;const ok=L.length&&A.loaded(),me=++run;
  const m=ok&&month();
  $('r-stu').innerHTML=L.map((s,i)=>`<option value="${e(s.id)}">${i+1}. ${e(s.name)}${m&&m.K.L[i]?.sum==null?' (គ្មានពិន្ទុ)':''}</option>`).join('');$('r-stu').value=who||'';
  const i=L.findIndex(s=>s.id===who);$('r-prev').disabled=i<1;$('r-next').disabled=i<0||i>=L.length-1;
  const busy=A.tally.state();$('r-x').disabled=$('r-pdf').disabled=!ok||busy==='wait'||(all&&!m.on);
  $('r-note').textContent=!ok?'':all?(m.on?`នឹងទាញយក ${m.on} សន្លឹក សម្រាប់សិស្សដែលមានពិន្ទុ${m.on<m.n?` (រំលង ${m.n-m.on} នាក់ដែលមិនទាន់មានពិន្ទុ)`:''}។`:'ខែនេះមិនទាន់មានពិន្ទុទេ។ សូមបញ្ចូលក្នុង «ពិន្ទុគ្រប់មុខវិជ្ជា»។'):'';
  $('r-warn').textContent=busy==='error'?'បើកទិន្នន័យអវត្តមានមិនបាន ដូច្នេះប្រអប់អវត្តមានទុកទទេ។':'';
  A.needs('r-need',c);
  if(!ok){$('rcp').innerHTML=`<p>${A.loaded()?'មិនទាន់មានសិស្សទេ។':'កំពុងបើកបញ្ជីសិស្ស…'}</p>`;return}
  const r=m.K.L.find(r=>r.s.id===who),d=card(m,r),k=await A.kit(210,297);if(me!==run)return;
  paint(k,m,d);k.cv.setAttribute('role','img');k.cv.setAttribute('aria-label',`${m.title} ${d.name}៖ ពិន្ទុសរុប ${d.sum??'គ្មាន'} មធ្យមភាគ ${d.avg??'គ្មាន'} ចំណាត់ថ្នាក់ ${d.k??'គ្មាន'} និទ្ទេស ${d.g||'គ្មាន'}`);$('rcp').replaceChildren(k.cv);
}
const redo=()=>draw(C());
$('r-gk').onclick=v=>{const g=v.target.closest('[data-g]')?.dataset.g;if(g){gk=g;ls('rg',g);redo()}};
$('r-who').onclick=v=>{const b=v.target.closest('[data-a]');if(b){all=b.dataset.a==='1';redo()}};
$('r-stu').onchange=()=>{who=$('r-stu').value;redo()};
const step=n=>{const L=studs(),s=L[L.findIndex(s=>s.id===who)+n];if(s){who=s.id;redo()}};$('r-prev').onclick=()=>step(-1);$('r-next').onclick=()=>step(1);
const name=()=>title(per())+(all?'':' '+(A.studs().get(who)?.name||''));
$('r-pdf').onclick=()=>A.save('pdf',pdf,$('r-pdf'),name());$('r-x').onclick=()=>A.save('xlsx',xlsx,$('r-x'),name());
return{draw};
};
