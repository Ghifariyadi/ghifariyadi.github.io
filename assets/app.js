/* Ghif's deck: one WebGL scene that morphs between seven slides as you scroll. No libraries. */
(()=>{
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const s5=t=>{t=clamp(t);return t*t*t*(t*(t*6-15)+10)};
const eo=t=>{t=clamp(t);return 1-(1-t)**3};
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const gauss=r=>{let u=0;while(!u)u=r();return Math.sqrt(-2*Math.log(u))*Math.cos(6.2832*r())};
const html=document.documentElement;

/* ---------- motion, all in one place ---------- */
const SMOOTH=.65;      // seconds for the scroll spring to land (critically damped). Bigger is heavier.
const INTRO=4.2;       // seconds for the particles to gather on first load
const PARALLAX=1.1;    // how quickly the scene follows the mouse, per second
const TEXT_FADE=2.4;   // outgoing text is gone after 1/TEXT_FADE of a slide of raw scroll
const TEXT_DRIFT=34;   // px the outgoing text drifts per slide of raw scroll
const STAGGER_HOLD=110;// ms the scroll must sit on a new slide before its text starts to reveal

/* ---------- page bits that work without WebGL ---------- */
if(location.hash==='#skim'){try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
const tick=()=>{const t=new Date().toLocaleTimeString('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',minute:'2-digit'});$$('.clk').forEach(c=>c.textContent=t)};
tick();setInterval(tick,15000);
$$('.copy').forEach(b=>b.addEventListener('click',async()=>{const st=$('.st',b);let ok=false;
 try{await navigator.clipboard.writeText(b.dataset.v);ok=true}catch(e){}
 if(!ok){const r=document.createRange();r.selectNodeContents($('.addr',b));const g=getSelection();g.removeAllRanges();g.addRange(r)}
 st.textContent=ok?'copied':'selected, press copy';clearTimeout(b._t);b._t=setTimeout(()=>st.textContent='copy',1800)}));

const slides=$$('.slide'),NS=slides.length,ins=slides.map(s=>$('.in',s)),tk=$('#ticks');
const go=i=>slides[i].scrollIntoView({behavior:RM?'auto':'smooth'});
slides.forEach((s,i)=>{const b=document.createElement('button');b.type='button';
 b.setAttribute('aria-label',(s.getAttribute('aria-label')||($('h1,h2',s)||{}).textContent||'Slide '+(i+1)).trim());
 b.addEventListener('click',()=>go(i));tk.appendChild(b)});
const tks=$$('button',tk);

/* raw scroll (sT), and a critically damped spring (sC, sV) that the scene follows */
let sT=0,sC=0,sV=0;
const readS=()=>{const h=slides[0].offsetHeight||innerHeight;sT=clamp(scrollY/h,0,NS-1)};
addEventListener('scroll',readS,{passive:true});addEventListener('resize',readS);readS();sC=sT;
const spring=dt=>{
 if(RM){sC=sT;sV=0;return}if(dt<=0)return;
 const w=2/SMOOTH,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x),ch=sC-sT,tmp=(sV+w*ch)*dt;
 sV=(sV-w*tmp)*e;let o=sT+(ch+tmp)*e;
 if((sT-sC>0)===(o>sT)){o=sT;sV=0}   // never overshoot
 sC=o;if(Math.abs(sC-sT)<1e-4&&Math.abs(sV)<1e-3){sC=sT;sV=0}};

/* text: fixed layers. The one you leave fades and drifts with raw scroll; the one you reach reveals line by line */
const RV=slides.map(s=>$$('.name,.l1,.who,.step>*,.ttl,.rows>div,.copy,.links,.foot,.hint',s));
RV.forEach(l=>l.forEach((e,j)=>{e.classList.add('rv');e.style.setProperty('--i',j)}));
const tO=new Float32Array(NS),tY=new Float32Array(NS);
ins.forEach(el=>el.style.opacity='0');
let cur=-1,cand=-1,candAt=0,arrived=false,textGate=0,lastTxt=0;
const setCur=c=>{cur=c;arrived=false;slides.forEach((s,i)=>{s.classList.toggle('on',i===c);s.classList.toggle('past',i<c)});tks.forEach((t,i)=>t.classList.toggle('on',i===c))};
const paintText=now=>{
 const dt=lastTxt?Math.min(.1,(now-lastTxt)/1000):0;lastTxt=now;
 const c=Math.round(sT);if(c!==cand){cand=c;candAt=now}
 if(now>=textGate&&cand!==cur&&(RM||now-candAt>STAGGER_HOLD))setCur(cand);
 for(let i=0;i<NS;i++){let o,y=0;
  if(i===cur){if(!arrived&&Math.abs(sT-i)<.02)arrived=true;
   if(arrived){const d=sT-i;o=clamp(1-Math.abs(d)*TEXT_FADE);y=RM?0:-d*TEXT_DRIFT}else o=1}
  else o=RM?0:Math.max(0,tO[i]-dt*3.2);
  if(o!==tO[i]||y!==tY[i]){tO[i]=o;tY[i]=y;ins[i].style.opacity=o.toFixed(3);ins[i].style.transform=y?`translate3d(0,${y.toFixed(1)}px,0)`:''}}};
/* a link in another slide gets focus: bring that slide in */
document.addEventListener('focusin',e=>{const i=slides.findIndex(s=>s.contains(e.target));if(i>=0&&i!==Math.round(sT))go(i)});

/* ---------- the scene ---------- */
const small=Math.min(innerWidth,innerHeight)<700;
const N=small?9000:15000;
const RP=new Float32Array(N);{const r=rng(1);for(let i=0;i<N;i++)RP[i]=r()}
const perm=R=>{const a=new Uint32Array(N);for(let i=0;i<N;i++)a[i]=i;for(let i=N-1;i>0;i--){const j=Math.floor(R()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a};
const mk=()=>({A:new Float32Array(N*4),B:new Float32Array(N*4)});
const put=(st,i,a0,a1,a2,a3,b0,b1,b2)=>{const j=i*4;st.A[j]=a0;st.A[j+1]=a1;st.A[j+2]=a2;st.A[j+3]=a3;st.B[j]=b0;st.B[j+1]=b1;st.B[j+2]=b2;st.B[j+3]=RP[i]};

/* Natural Earth 1:110m land, rasterized to a 1.5 degree grid, one bit per cell */
const LAND=atob('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPj/z////3EAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/++f///w8AAPADgAEAAOADAAAAAAAAAAAAAAAg3N4f/v///wcAAB8AAAAAAAA4AAAAAAAAAAAAAAADAOAH/P///wcAAA4AAAAAAAAwAAAAAAAAAAAAAAC8cQwBAP///wcAAAAAAIAHAMD/DwDwAAAAAAAAAOAAAAAAAPz//wMAAAAAAGAAAPz/AQAAAAAAAAAAAOBdc/MDAPj//wEAAAAAABjAwP///z9gAAAAA4AAAED8A/P/AOD//wEAAAAAADjg/v///z//HwCAAPj/A0/8X4PwB/D//wAAAOA/AADh/v///////wM+A/7///8Pw56BB+D/DwAAAPz/Y+zf/f//////////N/D///////+Bf/D/AQAAAP7/x////v//////////GP7//////7/wJ+AfAH4AAD9++P//////////////AOD//////88GH8AfAAwAwJ////////////////9/APz//////wNxDIAPAAAA8M///////////////98/APzf/////wHwAwAGAAAA+M///////////////+ADAPAB+P///wHwMwAAAAAA8A//////////////ZBgAAIACgP///wPgfwAAAAAQAAf///////////8fAA4AACAAAP///z/gfwAAAAAwYMf///////////8PAB8AAAQAAP7////5/wMAAABoQOj///////////8DAA8AAAAAgPz////5/wcAAADs+P////////////9/AAcAAAAAAPj////7/wMAAADg+f////////////9/AAEAAAAAAPj/////zwAAAAAw/v////////////+/AAAAAAAAAPD/////Gw4AAACg//////////////8fAAAAAAAAAOD/////HxAAAADA//////////////8fAAAAAAAAAOD//////wAAAACA//9P/vj///////8PAAAAAAAAAOD/////EwAAAACA//wHfPz////////HAAAAAAAAAOD/////AQAAAAD8g/EH8Pj////////gAAAAAAAAAOD/////AAAAAAD8Aebn+fH//////z8AAAAAAAAAAOD///9/AAAAAAD8AGT8//H//////xpgAAAAAAAAAMD///8/AAAAAAD8AMT8//H/////fzggAAAAAAAAAID///8fAAAAAABwdAD8/////////zE4AAAAAAAAAID///8fAAAAAACwfwBD/////////zA/AAAAAAAAAAD+//8PAAAAAAD4fwAA/////////wAHAAAAAAAAAAD8//8DAAAAAAD8/2OA/////////4EAAAAAAAAAAADo//8DAAAAAAD8/+///////////wEAAAAAAAAAAADo/wkCAAAAAAD+//////z//////wEAAAAAAAAAAADYfwACAAAAAID///8///n//////wEAAAAAAAAAAACgfwAWAAAAAMD///9//+H//////wAAAAAAAAAAAAAgfwAAAAAAAMD///9//jPg////fwAAAAAAAAAAAAAAfgAAAAAAAOD//////H/A////PwEAAAAAAAAAAAAAfAAIAAAAAOD//////f/A/+f/BwAAAAAAAAAAAAAAfDBwAAAAAOD/////+X8A/sN/AAAAAAAAAAAAAAAA+DgAAwAAAOD/////+T8A/oB/AwAAAAAAAAAAAAAA4B8AAAAAAOD/////8x8AfoB/AAMAAAAAAAAAAAAAgPwAAAAAAOD/////8wcAPoD+AAEAAAAAAAAAAAAAAPgBAAAAAOD/////7wEAHAD+AQEAAAAAAAAAAAAAAMAAAAAAAOD/////PwAAHAD8AQQAAAAAAAAAAAAAAICAAgAAAMD/////HwMAGADgAAoAAAAAAAAAAAAAAADBfgAAAID//////wMAGABAAAAAAAAAAAAAAAAAAADy/wAAAID//////wEAIAAGAAwAAAAAAAAAAAAAAADw/wEAAAD//////wEAIAAIAAgAAAAAAAAAAAAAAADw/x8AAAD8+P///wAAAAAZYAAAAAAAAAAAAAAAAADg/z8AAAAAwP///wAAAAAbMAAAAAAAAAAAAAAAAADw/z8AAAAAwP//fwAAAAAWfAAAAAAAAAAAAAAAAAD4/38AAAAAwP//HwAAAAAcficAAAAAAAAAAAAAAAD8//8BAAAAwP//DwAAAAAYPiABAAAAAAAAAAAAAAD8//8DAAAAwP//BwAAAAA4vgEaAAAAAAAAAAAAAAD8//8/AAAAgP//BwAAAABwEBL+AAAAAAAAAAAAAAD8////AAAAAP//AwAAAABgAADwAQAAAAAAAAAAAAD8////AQAAAP//AwAAAADABADyAwEAAAAAAAAAAAD4////AQAAAP7/AwAAAAAAHADwBgQAAAAAAAAAAADw////AAAAAP7/BwAAAAAAAAQADAAAAAAAAAAAAADw//9/AAAAAP7/BwAAAAAAAAAAAAAAAAAAAAAAAADg//9/AAAAAP7/BwAAAAAAAICHAAAAAAAAAAAAAADg//8/AAAAAP//BwEAAAAAANDHAAAAAAAAAAAAAADA//8/AAAAAP//hwMAAAAAAPjHAQAAAAAAAAAAAAAA//8/AAAAAP//4QEAAAAAAPzfAQAAAAAAAAAAAAAA/v8/AAAAAP//4AEAAAAAAP7/AwAAAAAAAAAAAAAA/v8fAAAAAP5/wAAAAAAAgP//ByAAAAAAAAAAAAAA/v8fAAAAAP7/4AAAAAAA4P//D0AAAAAAAAAAAAAA/v8HAAAAAPz/4AAAAAAA8P//HwAAAAAAAAAAAAAA/v8AAAAAAPx/YAAAAAAA8P//PwAAAAAAAAAAAAAA/v8AAAAAAPw/AAAAAAAA8P//PwAAAAAAAAAAAAAA/v8AAAAAAPw/AAAAAAAA8P//PwAAAAAAAAAAAAAA/38AAAAAAPgfAAAAAAAA4P//PwAAAAAAAAAAAAAA/z8AAAAAAPAPAAAAAAAA4P//PwAAAAAAAAAAAAAA/x8AAAAAAPAHAAAAAAAA4B/+PwAAAAAAAAAAAAAA/w8AAAAAAPABAAAAAAAA4Af0HwAAAAAAAAAAAAAA/wMAAAAAAAAAAAAAAAAAAADwDwAIAAAAAAAAAACA/wMAAAAAAAAAAAAAAAAAAADgDwAQAAAAAAAAAACA/wEAAAAAAAAAAAAAAAAAAADAAgBwAAAAAAAAAACAfwAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAACAHwAAAAAAAAAAAAAAAAAAAAAABgAQAAAAAAAAAACAHwAAAAAAAAAAAAAAAAAAAAAABgAMAAAAAAAAAADADwAAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAAAADABwAAAAAAAAAAAAAAAAAAAAAAAIADAAAAAAAAAADADwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAgwEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAAAAAAAAAAAADwAAAR4Pv4HAAAAAAAAAAAAAAAACAAAAAAAAAAA4P8/4P//////BwAAAAAAAAAAAAAAPwAAAAAAAADg//8//P///////wMAAAAAAAAAAACAewAAAADI/v////8///////////8BAAAAAAAAABAAeAAAAID///////////////////8DAAAAAAAe4P//fwAAAMD//////////////////38AAADA////////BwAAAPz//////////////////x8AAEDz//////8/AAAA8P///////////////////x8AABj///////8PAIAH/////////////////////38AAADA//////8/gPAD4P///////////////////wcAAAD+////////P4Dx/////////////////////w8AAAD8//////////////////////////////////8A/wMA/v//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////');
const isLand=(la,lo)=>{const x=((Math.floor((lo+180)/1.5)%240)+240)%240,y=clamp(Math.floor((90-la)/1.5),0,119),i=y*240+x;return(LAND.charCodeAt(i>>3)>>(i&7))&1};

/* 0 + 1: a city of trips. Streets, moving rides, hexbin demand columns, CGK airport, a ring road */
function city(){
 const st=mk(),R=rng(11),ord=perm(R);let n=0;
 const segs=[];for(let k=0;k<10;k++)segs.push([-2.2,-1.5+k/9*3,4.4,0]);for(let k=0;k<14;k++)segs.push([-2.2+k/13*4.4,-1.5,0,3]);
 segs.push([-2.2,1.5,4.4,-3],[-2.2,-.45,3.3,1.95],[-.2,-1.5,2.4,3]);
 const dem0=(x,z)=>{const g=(cx,cz,w)=>Math.exp(-((x-cx)**2+(z-cz)**2)/w);return .95*g(.25,.15,.45)+.45*g(1.35,.85,.22)+.32*g(-.6,.9,.25)+.25*g(1.5,-.9,.2)+1.2*g(-1.62,-1.08,.05)};
 const HX=[0,1,2,3,4,5].map(k=>[Math.cos(k*Math.PI/3)*.06,Math.sin(k*Math.PI/3)*.06]),colPts=[];
 for(let r=0;r<11;r++)for(let q=0;q<16;q++){const x=-2.03+q*.27+(r%2)*.135,z=-1.37+r*.274,d=dem0(x,z);if(x>2.15||d<.07)continue;
  const lv=Math.min(18,Math.ceil(d/.07)+1);for(let l=0;l<lv;l++)for(const h of HX)colPts.push([x,z,l,h[0],h[1]])}
 const nC=Math.min(colPts.length,Math.round(N*.42)),nA=Math.round(N*.05),nR=Math.round(N*.06),rest=N-nC-nA-nR,nS=Math.round(rest*.56),nT=rest-nS;
 for(let k=0;k<nS;k++){const s=segs[Math.floor(R()*segs.length)];put(st,ord[n++],s[0],s[1],s[2],s[3],R(),0,0)}
 for(let k=0;k<nT;k++){const s=segs[Math.floor(R()*segs.length)];put(st,ord[n++],s[0],s[1],s[2],s[3],(.02+.04*R())*(R()<.5?1:-1),R(),1)}
 for(let k=0;k<nC;k++){const c=colPts[Math.floor(k*colPts.length/nC)];put(st,ord[n++],c[0],c[1],c[2],c[3],c[4],0,2)}
 const air=[[-2.12,-1.4,.8,.2],[-2.08,-1.2,.8,.2],[-1.66,-.98,.34,0],[-1.66,-.98,0,.13],[-1.32,-.98,0,.13],[-1.66,-.85,.34,0]];
 for(let k=0;k<nA;k++){const s=air[k%air.length];let u=R();if(k%air.length<2)u=(Math.floor(u*8)*2+R())/16;put(st,ord[n++],s[0]+s[2]*u,s[1]+s[3]*u,0,0,0,0,3)}
 for(let k=0;k<nR;k++){const mov=k%3===0;put(st,ord[n++],.25,.15,.95,0,mov?(.015+.02*R())*(R()<.5?1:-1):0,R(),4)}
 return st}

/* 2: two ribbons over time. Control stays put, treated drops after t0 */
function ribbon(){
 const st=mk(),R=rng(13),ord=perm(R);let n=0;const nM=Math.round(N*.04);
 for(let k=0;k<N-nM;k++)put(st,ord[n++],R(),R()<.5?0:1,(R()-.5)*.8,gauss(R)*.022,0,0,0);
 for(let k=0;k<nM;k++)put(st,ord[n++],k/nM,0,0,0,1,0,0);
 return st}

/* 3: a response surface. Price and incentive in, completed orders up, one best setting */
function surface(){
 const st=mk(),R=rng(17),ord=perm(R);let n=0;
 const nAx=Math.round(N*.05),nPk=Math.round(N*.025),nG=N-nAx-nPk,side=Math.floor(Math.sqrt(nG)),a3=Math.ceil(nAx/3),p2=Math.ceil(nPk/2);
 for(let k=0;k<nG;k++){const a=k%side,b=Math.floor(k/side)%side,j=k>=side*side?(R()-.5)*.04:0;put(st,ord[n++],-1.8+3.6*a/(side-1)+j,-1.8+3.6*b/(side-1)+j,0,0,0,0,0)}
 for(let k=0;k<nAx;k++)put(st,ord[n++],(k%a3)/a3,Math.floor(k/a3),1,0,0,0,0);
 for(let k=0;k<nPk;k++)put(st,ord[n++],(k%p2)/p2,k<p2?0:1,2,0,0,0,0);
 return st}

/* 4: the globe, Jakarta to Berkeley */
function globe(){
 const st=mk(),R=rng(19),ord=perm(R);let n=0;
 const nL=Math.round(N*.6),nO=Math.round(N*.1),nArc=Math.round(N*.12),nP=N-nL-nO-nArc,p2=Math.ceil(nP/2);
 const M=Math.round(nL/.27),land=[],sea=[];
 for(let k=0;k<M;k++){const y=1-2*(k+.5)/M,la=Math.asin(y)*57.29578,lo=((k*137.50776)%360)-180;(isLand(la,lo)?land:sea).push([la,lo])}
 for(let k=0;k<nL;k++){const p=land[Math.floor(k*land.length/nL)];put(st,ord[n++],p[0],p[1],0,0,0,0,0)}
 for(let k=0;k<nO;k++){const p=sea[Math.floor(k*sea.length/nO)];put(st,ord[n++],p[0],p[1],1,0,0,0,0)}
 for(let k=0;k<nArc;k++)put(st,ord[n++],k/(nArc-1),0,2,0,0,0,0);
 for(let k=0;k<nP;k++)put(st,ord[n++],(k%p2)/p2,k<p2?0:1,3,0,0,0,0);
 return st}

/* 5: a specimen drawer of methods, one small glyph per method */
const CELLS=[[-1.32,.9],[0,.9],[1.32,.9],[-1.32,-.05],[0,-.05],[1.32,-.05],[-1.32,-1],[0,-1],[1.32,-1]],SX=1.05,SY=.62;
const GLYPH=[
 ['A/B test',(b,p)=>{const f=(x,m)=>.42*Math.exp(-(((x-m)/.13)**2)/2)-.3;
  b.fn(x=>f(x,-.12),-.48,.48,p*.22,0);b.fn(x=>f(x,.12),-.48,.48,p*.22,1);
  for(let i=0;i<p*.2;i++){let x=-.12+gauss(b.R)*.13;x=clamp(x,-.48,.48);b.o.push([x,-.3+b.R()*(f(x,-.12)+.3),4])}
  for(let i=0;i<p*.2;i++){let x=.12+gauss(b.R)*.13;x=clamp(x,-.48,.48);b.o.push([x,-.3+b.R()*(f(x,.12)+.3),5])}
  b.seg(-.48,-.3,.48,-.3,p*.08,4)}],
 ['Diff-in-diff',(b,p)=>{b.seg(-.46,-.34,.46,-.16,p*.24,0);b.seg(-.46,-.11,0,-.02,p*.15,2);b.seg(0,.2,.46,.29,p*.2,1);b.seg(0,-.02,.46,.07,p*.12,2,6);b.seg(0,-.42,0,.42,p*.08,4,8)}],
 ['Matching',(b,p)=>{const xs=[-.42,-.28,-.14,0,.14,.28,.42],pi=[1,0,3,2,6,4,5];
  xs.forEach((x,i)=>{b.disc(x,.25,.035,p*.05,0);b.disc(xs[pi[i]],-.25,.035,p*.05,1);b.seg(x,.21,xs[pi[i]],-.21,p*.035,4)})}],
 ['Synthetic control',(b,p)=>{const S=40,R=b.R,walk=k=>{let y=0;const a=[];for(let i=0;i<=S;i++){y+=gauss(R)*.025;a.push(y+(k-2)*.07)}return a};
  const ds=[0,1,2,3,4].map(walk),mean=ds[0].map((_,i)=>ds.reduce((s,a)=>s+a[i],0)/5),tr=mean.map((v,i)=>v+gauss(R)*.006+(i/S>.6?(i/S-.6)/.4*.28:0));
  ds.forEach(a=>b.poly(a,S,p*.1,4));b.poly(mean,S,p*.14,2,6);b.poly(tr,S,p*.26,1);b.seg(.092,-.42,.092,.42,p*.06,4,8)}],
 ['RDD',(b,p)=>{for(let i=0;i<p*.66;i++){const x=-.46+.92*b.R();b.o.push([x,.28*x+gauss(b.R)*.045+(x>0?-.2:.05),x<0?0:1])}
  b.seg(-.46,-.079,0,.05,p*.1,2);b.seg(0,-.15,.46,-.021,p*.1,1);b.seg(0,-.42,0,.42,p*.08,4,8)}],
 ['IV',(b,p)=>{const Z=[-.38,-.14],X=[0,-.14],Y=[.38,-.14],U=[.19,.26];
  b.ring(Z[0],Z[1],.06,p*.09,1);b.ring(X[0],X[1],.06,p*.09,2);b.ring(Y[0],Y[1],.06,p*.09,2);b.ring(U[0],U[1],.06,p*.07,4);
  b.seg(-.31,-.14,-.07,-.14,p*.12,1);b.seg(.07,-.14,.31,-.14,p*.12,2);b.seg(.15,.2,.03,-.07,p*.09,4,6);b.seg(.23,.2,.35,-.07,p*.09,4,6);
  b.seg(-.07,-.14,-.11,-.1,p*.02,1);b.seg(-.07,-.14,-.11,-.18,p*.02,1);b.seg(.31,-.14,.27,-.1,p*.02,2);b.seg(.31,-.14,.27,-.18,p*.02,2)}],
 ['Forecasting',(b,p)=>{const R=b.R;let y=-.05;const past=[];for(let i=0;i<=24;i++){y+=gauss(R)*.03;past.push(y)}
  for(let i=0;i<p*.2;i++){const u=R()*24,j=Math.floor(u),f=u-j;b.o.push([-.46+.41*u/24,lerp(past[j],past[Math.min(24,j+1)],f),2])}
  const y0=past[24];for(let i=0;i<p*.5;i++){const x=-.05+.51*R(),s=.02+.42*(x+.05);b.o.push([x,y0+.12*(x+.05)+gauss(R)*s*.5,4])}
  for(let i=0;i<p*.22;i++){const x=-.05+.51*R(),s=.02+.42*(x+.05),sg=R()<.5?1:-1;b.o.push([x,y0+.12*(x+.05)+sg*1.645*s*.5,1])}}],
 ['Segmentation',(b,p)=>{b.gs(-.26,.12,.075,.08,p*.32,0);b.gs(.04,-.16,.075,.065,p*.32,1);b.gs(.3,.14,.065,.075,p*.32,2)}],
 ['Optimization',(b,p)=>{const f=x=>.28-2.4*(x-.06)**2;
  b.fn(f,-.36,.46,p*.34,0);for(let i=0;i<p*.26;i++){const x=-.36+.82*b.R();b.o.push([x,-.38+b.R()*Math.max(0,f(x)+.38),4])}
  b.disc(.06,.28,.03,p*.08,1);b.seg(.06,.24,.06,-.38,p*.1,2,6);b.seg(-.46,-.38,.46,-.38,p*.08,4)}]];
function glyphs(){
 const st=mk(),R=rng(23),ord=perm(R);let n=0;const per=Math.floor(N*.065);
 GLYPH.forEach((g,gi)=>{
  const o=[],b={R,o,
   seg(x0,y0,x1,y1,c,cc,d){for(let i=0;i<c;i++){let u=R();if(d)u=(Math.floor(u*d)*2+R())/(d*2);o.push([x0+(x1-x0)*u,y0+(y1-y0)*u,cc])}},
   fn(f,x0,x1,c,cc){for(let i=0;i<c;i++){const x=x0+(x1-x0)*R();o.push([x,f(x),cc])}},
   disc(cx,cy,r,c,cc){for(let i=0;i<c;i++){const a=R()*6.2832,q=r*Math.sqrt(R());o.push([cx+q*Math.cos(a),cy+q*Math.sin(a),cc])}},
   ring(cx,cy,r,c,cc){for(let i=0;i<c;i++){const a=R()*6.2832;o.push([cx+r*Math.cos(a),cy+r*Math.sin(a),cc])}},
   gs(cx,cy,sx,sy,c,cc){for(let i=0;i<c;i++)o.push([cx+gauss(R)*sx,cy+gauss(R)*sy,cc])},
   poly(a,S,c,cc,d){for(let i=0;i<c;i++){let u=R();if(d)u=(Math.floor(u*d)*2+R())/(d*2);const v=u*S,j=Math.min(S-1,Math.floor(v)),f=v-j;o.push([-.46+.92*u,lerp(a[j],a[j+1],f),cc])}}};
  g[1](b,per);const c=CELLS[gi];
  for(let i=0;i<per;i++){const q=o.length?o[Math.floor(i*o.length/per)]:[0,0,3];put(st,ord[n++],c[0]+q[0]*SX,c[1]+q[1]*SY,0,q[2],0,0,0)}});
 while(n<N)put(st,ord[n++],(R()-.5)*5,(R()-.5)*3.4,-1.5,3,0,0,0);
 return st}

/* where each label sits, per slide */
const hgt=(x,z)=>1.15*Math.exp(-((x-.55)**2+(z+.25)**2)/.55)+.42*Math.exp(-((x+.95)**2+(z-.75)**2)/.45)+.06*Math.sin(x*3.1)*Math.cos(z*2.7);
const sph=(la,lo,t,r)=>{const a=la*Math.PI/180,o=(lo-175)*Math.PI/180+.3*Math.sin(t*.1);return[Math.cos(a)*Math.sin(o)*r,Math.sin(a)*r,Math.cos(a)*Math.cos(o)*r]};
const pk=hgt(.55,-.25)-.55;
const glyphLabels=GLYPH.map((g,i)=>({t:g[0],p:[CELLS[i][0],CELLS[i][1]-.36,0]}));
const iv=CELLS[5];['Z','X','Y'].forEach((t,i)=>glyphLabels.push({t,p:[iv[0]+[-.38,0,.38][i]*SX,iv[1]+.02,0],c:'k'}));
const ST=[
 {g:'city',ty:0,cam:{ax:.62,ay:.38,sw:.1,off:[.3,-.08],offP:[0,-.1],k:.95,kP:1.15},
  L:[{t:'CGK airport',p:[-1.62,.62,-1.08],c:'k pin'},{t:'downtown',p:[.25,.5,.15]}]},
 {g:'city',ty:1,cam:{ax:.68,ay:.3,sw:.06,off:[.22,-.02],offP:[0,-.06],k:1,kP:1.15},
  L:[{t:'treated zones',p:[-1.2,-.4,.5],c:'a pin'},{t:'control zones',p:[1,-.4,-.6],c:'pin'}]},
 {g:'ribbon',ty:2,cam:{ax:.2,ay:-.42,sw:.06,off:[.2,.06],offP:[0,.08],k:1.05,kP:1.12},
  L:[{t:'t₀ · drivers go out ahead of the forecast',p:[-.4,1,0],c:'k'},{t:'what would have happened',p:[1.3,.66,0]},{t:'−42%',p:[1.12,-.24,0],c:'big'},{t:'airport pickup wait, CGK',p:[1.12,-.44,0],c:'a'},{t:'with the forecast',p:[1.3,-1.12,0],c:'a'}]},
 {g:'surface',ty:3,cam:{ax:.5,ay:.3,sw:.1,off:[.24,0],offP:[0,.08],k:.86,kP:1.02},
  L:[{t:'price →',p:[2.02,-.6,-1.85],al:'l'},{t:'incentive →',p:[-1.85,-.6,2.02],al:'r'},{t:'completed orders ↑',p:[-1.85,1.18,-1.85]},{t:'best setting',p:[.55,pk+.92,-.25],c:'a pin'}]},
 {g:'globe',ty:4,cam:{ax:.3,ay:0,sw:0,off:[.34,0],offP:[0,.28],k:1.05,kP:1.55},
  L:[{t:'Jakarta · 2020–26',p:t=>sph(-6.2,106.8,t,1.21),c:'k',al:'r'},{t:'Berkeley · now',p:t=>sph(37.87,-122.27,t,1.21),c:'a',al:'l'}]},
 {g:'glyph',ty:5,cam:{ax:.03,ay:0,sw:.03,off:[.34,0],offP:[0,.33],k:.92,kP:1.33},L:glyphLabels},
 {g:'city',ty:0,cam:{ax:.8,ay:.12,sw:.08,off:[.32,-.14],offP:[0,.14],k:1.05,kP:1.2},L:[]}];

const VS=`precision highp float;
attribute vec4 a0;attribute vec4 b0;attribute vec4 a1;attribute vec4 b1;
uniform float uTy0;uniform float uTy1;uniform float uMix;uniform float uTime;uniform float uIntro;
uniform mat3 uRot;uniform float uK;uniform float uAsp;uniform vec2 uOff;uniform float uPx;uniform float uSz;uniform vec2 uMs;
varying vec4 vC;
const vec3 GR=vec3(.5,.52,.58);
const vec3 BL=vec3(.33,.45,1.);
const vec3 WH=vec3(.9,.91,.95);
float eo(float x){x=clamp(x,0.,1.);return 1.-(1.-x)*(1.-x)*(1.-x);}
float s5(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
float g2(float x,float y,float cx,float cy,float s){float dx=x-cx;float dy=y-cy;return exp(-(dx*dx+dy*dy)/s);}
float dem(vec2 c){
 float d=.95*g2(c.x,c.y,.25,.15,.45)+.45*g2(c.x,c.y,1.35,.85,.22)+.32*g2(c.x,c.y,-.6,.9,.25)+.25*g2(c.x,c.y,1.5,-.9,.2);
 float ap=1.2*g2(c.x,c.y,-1.62,-1.08,.05)*(.8+.2*sin(uTime*.8));
 return d*(.82+.18*sin(uTime*1.2+c.x*2.+c.y))+ap;
}
float zone(vec2 p){return mod(floor((p.x+2.2)/.88)+floor((p.y+1.6)/.8),2.);}
float hgt(vec2 g){return 1.15*g2(g.x,g.y,.55,-.25,.55)+.42*g2(g.x,g.y,-.95,.75,.45)+.06*sin(g.x*3.1)*cos(g.y*2.7);}
vec3 sph(float la,float lo){float a=radians(la);float o=radians(lo-175.)+.3*sin(uTime*.1);return vec3(cos(a)*sin(o),sin(a),cos(a)*cos(o))*1.2;}
vec3 pos(float ty,vec4 A,vec4 B,out vec4 c,out float s){
 c=vec4(WH,.5);s=1.;
 if(ty<1.5){
  float k=B.z;float Y=-.55;vec3 p=vec3(0.);
  if(k<.5){p=vec3(A.x+A.z*B.x,Y,A.y+A.w*B.x);c=vec4(GR,.2);s=.8;}
  else if(k<1.5){float u=fract(B.y+uTime*B.x);p=vec3(A.x+A.z*u,Y+.01,A.y+A.w*u);c=vec4(WH,.85);s=1.15;}
  else if(k<2.5){float H=dem(A.xy);float lv=A.z*.07;p=vec3(A.x+A.w,Y+lv,A.y+B.x);float f=lv/max(H,.01);
   c=vec4(mix(vec3(.26,.36,.95),vec3(.82,.87,1.),clamp(f,0.,1.)),.9*clamp((H-lv)/.07,0.,1.));s=1.2;}
  else if(k<3.5){p=vec3(A.x,Y,A.y);c=vec4(WH,.5);s=.9;}
  else{float a=(B.y+uTime*B.x)*6.2832;bool mv=abs(B.x)>.0001;p=vec3(A.x+A.z*cos(a),Y,A.y+A.z*.75*sin(a));c=mv?vec4(WH,.8):vec4(GR,.22);s=mv?1.1:.8;}
  if(ty>.5){float l=clamp(dot(c.rgb,vec3(.33)),0.,1.);vec3 zc=zone(p.xz)>.5?BL:vec3(.62,.63,.68);c.rgb=zc*(.45+.85*l);}
  return p;
 }
 if(ty<2.5){
  if(B.x<.5){float u=fract(A.x+uTime*.012);float yb=.35+.06*sin(u*11.+.4)+.035*sin(u*23.+1.7);
   c=A.y>.5?vec4(BL,.72):vec4(vec3(.78,.79,.84),.5);s=.95;
   return vec3(-2.+4.*u,yb-A.y*1.25*eo((u-.4)/.28)+A.w,A.z);}
  c=vec4(WH,.32*step(.5,fract(A.x*28.)));s=.9;
  return vec3(-.4,mix(-1.1,.85,A.x),0.);
 }
 if(ty<3.5){
  float k=A.z;
  if(k<.5){float h=hgt(A.xy);float f=clamp(h/1.2,0.,1.);
   c=vec4(mix(GR*.85,BL,smoothstep(.25,.9,f)),.58);c.rgb=mix(c.rgb,vec3(.85,.9,1.),smoothstep(.9,1.,f));s=1.05;
   return vec3(A.x,h-.55+.015*sin(uTime*1.4+A.x*4.+A.y*3.),A.y);}
  if(k<1.5){c=vec4(WH,.42);s=.8;
   if(A.y<.5)return vec3(mix(-1.85,1.9,A.x),-.6,-1.85);
   if(A.y<1.5)return vec3(-1.85,-.6,mix(-1.85,1.9,A.x));
   return vec3(-1.85,mix(-.6,1.05,A.x),-1.85);}
  float h=hgt(vec2(.55,-.25))-.55;s=1.1;
  if(A.y<.5){c=vec4(WH,.8*step(.45,fract(A.x*18.)));return vec3(.55,h+A.x*.75,-.25);}
  float a=A.x*6.2832;float r=.13+.04*sin(uTime*3.);c=vec4(vec3(.8,.86,1.),.9);
  return vec3(.55+r*cos(a),h+.02,-.25+r*sin(a));
 }
 if(ty<4.5){
  float k=A.z;
  if(k<.5){vec3 p=sph(A.x,A.y);c=vec4(vec3(.66,.72,.9),.85*(.18+.82*smoothstep(-.3,.7,p.z/1.2)));s=1.05;return p;}
  if(k<1.5){vec3 p=sph(A.x,A.y);c=vec4(GR,.07*(.3+.7*smoothstep(-.3,.7,p.z/1.2)));s=.7;return p;}
  vec3 J=sph(-6.2,106.8);vec3 K=sph(37.87,-122.27);
  if(k<2.5){vec3 v0=normalize(J);vec3 v1=normalize(K);float om=acos(clamp(dot(v0,v1),-1.,1.));float u=A.x;
   vec3 d=(sin((1.-u)*om)*v0+sin(u*om)*v1)/sin(om);float pu=fract(uTime*.16);float gw=exp(-(u-pu)*(u-pu)*120.);
   c=vec4(mix(BL,WH,gw),.35+.65*gw);s=1.+gw;return d*1.2*(1.+.3*sin(3.14159*u));}
  vec3 cen=A.y<.5?J:K;vec3 n=normalize(cen);vec3 t1=normalize(cross(n,vec3(0.,1.,0.)));vec3 t2=cross(n,t1);
  float ph=fract(uTime*.5+A.y*.5);float a=A.x*6.2832;float r=.045+.06*ph;c=vec4(A.y<.5?WH:BL,.95*(1.-ph*.7));s=1.;
  return cen*1.01+(t1*cos(a)+t2*sin(a))*r;
 }
 float cc=A.w;s=.95;
 if(cc<.5)c=vec4(GR,.55);else if(cc<1.5)c=vec4(BL,.85);else if(cc<2.5)c=vec4(WH,.72);else if(cc<3.5)c=vec4(GR,0.);else if(cc<4.5)c=vec4(GR,.2);else c=vec4(BL,.3);
 return A.xyz;
}
void main(){
 vec4 c0;vec4 c1;float s0;float s1;
 vec3 p0=pos(uTy0,a0,b0,c0,s0);
 vec3 p1=pos(uTy1,a1,b1,c1,s1);
 float r=b0.w;
 float k=s5(uMix*1.3-r*.3);
 vec3 p=mix(p0,p1,k);
 p.y+=sin(k*3.14159)*(r-.5)*.14;
 vec4 c=mix(c0,c1,k);float sz=mix(s0,s1,k);
 p+=.01*vec3(sin(uTime*.5+r*40.),cos(uTime*.43+r*31.),sin(uTime*.47+r*23.));
 vec3 sc=(vec3(fract(r*91.7),fract(r*47.3),fract(r*13.9))-.5)*vec3(13.,8.,5.);
 float it=s5(uIntro*1.35-fract(r*7.3)*.35);
 p=mix(sc,p,it);
 vec3 q=uRot*p;float z=6.-q.z;vec2 v=q.xy*2.2/z;
 vec4 o=vec4(v.x*uK/uAsp+uOff.x,v.y*uK+uOff.y,0.,1.);
 vec2 d=o.xy-uMs;d.x*=uAsp;float f=exp(-dot(d,d)/.015);
 o.xy+=normalize(d+vec2(1e-4))*f*.05*vec2(1./uAsp,1.);
 gl_Position=o;
 gl_PointSize=uSz*uPx*sz*(6./z)*(.75+.5*fract(r*3.1));
 vC=vec4(c.rgb,c.a*(.3+.7*it));
}`;
const FS=`precision mediump float;varying vec4 vC;
void main(){float d=length(gl_PointCoord-vec2(.5));float a=(1.-smoothstep(.25,.5,d))*vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb*a,a);}`;

const cv=$('#gl'),lab=$('#labels');
let gl=null;try{gl=cv.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'})}catch(e){}
let ok=false,T=RM?7:0,intro=RM?1:0,last=0,mx=0,my=0,tmx=0,tmy=0,ms=[9,9],asp=1,dpr=1,W=1,H=1;
const LBL=[];
try{
 if(!gl)throw new Error('no webgl');
 const comp=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
 const pr=gl.createProgram();gl.attachShader(pr,comp(gl.VERTEX_SHADER,VS));gl.attachShader(pr,comp(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
 const GEO={};
 const up=st=>{const mkb=d=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return b};return{A:mkb(st.A),B:mkb(st.B)}};
 GEO.city=up(city());GEO.ribbon=up(ribbon());GEO.surface=up(surface());GEO.globe=up(globe());GEO.glyph=up(glyphs());
 const AL={a0:gl.getAttribLocation(pr,'a0'),b0:gl.getAttribLocation(pr,'b0'),a1:gl.getAttribLocation(pr,'a1'),b1:gl.getAttribLocation(pr,'b1')};
 for(const k in AL)gl.enableVertexAttribArray(AL[k]);
 const U={};['uTy0','uTy1','uMix','uTime','uIntro','uRot','uK','uAsp','uOff','uPx','uSz','uMs'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));
 const bind=(slot,g)=>{gl.bindBuffer(gl.ARRAY_BUFFER,g.A);gl.vertexAttribPointer(slot?AL.a1:AL.a0,4,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,g.B);gl.vertexAttribPointer(slot?AL.b1:AL.b0,4,gl.FLOAT,false,0,0)};
 gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.clearColor(.039,.039,.043,1);
 const size=()=>{W=cv.clientWidth||innerWidth;H=cv.clientHeight||innerHeight;dpr=Math.min(small?1.75:2,devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);gl.viewport(0,0,cv.width,cv.height);asp=W/H};
 size();new ResizeObserver(size).observe(cv);

 ST.forEach((s,si)=>s.L.forEach(l=>{const e=document.createElement('span');e.className='lbl '+(l.c||'')+(l.al?' '+l.al:'');e.textContent=l.t;lab.appendChild(e);LBL.push({e,si,j:LBL.filter(q=>q.si===si).length,p:l.p,al:l.al||'c',on:false,w:0})}));

 const rot=(ax,ay)=>{const cx=Math.cos(ax),sx=Math.sin(ax),cy=Math.cos(ay),sy=Math.sin(ay);return new Float32Array([cy,sx*sy,-cx*sy,0,cx,sx,sy,-sx*cy,cx*cy])};
 const camOf=(c,t,port)=>({ax:c.ax,ay:c.ay+c.sw*Math.sin(t*.11),ox:(port?c.offP:c.off)[0],oy:(port?c.offP:c.off)[1],k:port?asp*c.kP:c.k});
 let Rm=rot(0,0),K=1,OX=0,OY=0;
 const proj=p=>{const x=Rm[0]*p[0]+Rm[3]*p[1]+Rm[6]*p[2],y=Rm[1]*p[0]+Rm[4]*p[1]+Rm[7]*p[2],z=6-(Rm[2]*p[0]+Rm[5]*p[1]+Rm[8]*p[2]),cx=x*2.2/z*K/asp+OX,cy=y*2.2/z*K+OY;return[(cx+1)/2*W,(1-cy)/2*H]};
 const paintLabels=()=>{for(const L of LBL){const w=clamp(1-Math.abs(sC-L.si)),o=clamp((w-.8-Math.min(L.j,10)*.01)/.1)*clamp(intro*1.4-.4);
  if(o<=0){if(L.on){L.e.style.opacity='0';L.on=false}continue}
  if(!L.on||!L.w)L.w=L.e.offsetWidth;const q=proj(typeof L.p==='function'?L.p(T):L.p),lw=L.w,m=8;
  const x=L.al==='l'?clamp(q[0],m,W-lw-m):L.al==='r'?clamp(q[0]-lw,m,W-lw-m):clamp(q[0]-lw/2,m,W-lw-m);
  L.e.style.opacity=o.toFixed(3);L.e.style.transform=`translate3d(${x.toFixed(1)}px,${q[1].toFixed(1)}px,0) translateY(-50%)`;L.on=true}};

 const frame=now=>{
  const dt=Math.min(.05,last?(now-last)/1000:0);last=now;if(!RM)T+=dt;
  spring(dt);
  const pk=Math.min(1,dt*PARALLAX);mx+=(tmx-mx)*pk;my+=(tmy-my)*pk;
  const i=Math.min(NS-2,Math.floor(sC)),f=clamp(sC-i),port=asp<1,A=camOf(ST[i].cam,T,port),B=camOf(ST[i+1].cam,T,port);
  Rm=rot(lerp(A.ax,B.ax,f)+my*.1,lerp(A.ay,B.ay,f)+mx*.24);K=lerp(A.k,B.k,f);OX=lerp(A.ox,B.ox,f);OY=lerp(A.oy,B.oy,f);
  gl.clear(gl.COLOR_BUFFER_BIT);bind(0,GEO[ST[i].g]);bind(1,GEO[ST[i+1].g]);
  gl.uniform1f(U.uTy0,ST[i].ty);gl.uniform1f(U.uTy1,ST[i+1].ty);gl.uniform1f(U.uMix,f);gl.uniform1f(U.uTime,T);gl.uniform1f(U.uIntro,intro);
  gl.uniformMatrix3fv(U.uRot,false,Rm);gl.uniform1f(U.uK,K);gl.uniform1f(U.uAsp,asp);gl.uniform2f(U.uOff,OX,OY);gl.uniform1f(U.uPx,dpr);gl.uniform1f(U.uSz,port?2.05:2.35);gl.uniform2f(U.uMs,ms[0],ms[1]);
  gl.drawArrays(gl.POINTS,0,N);
  paintLabels();paintText(now);
  requestAnimationFrame(frame);
 };
 addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;tmx=e.clientX/innerWidth*2-1;tmy=e.clientY/innerHeight*2-1;ms=[tmx,-tmy]});
 document.addEventListener('pointerleave',()=>{tmx=tmy=0;ms=[9,9]});
 ok=true;html.classList.add('ready');
 textGate=performance.now()+(RM?0:900);
 if(!RM){const t0=performance.now(),run=now=>{intro=clamp((now-t0)/(INTRO*1000));if(intro<1)requestAnimationFrame(run)};requestAnimationFrame(run)}
 requestAnimationFrame(frame);
}catch(err){html.classList.add('nogl');console.warn('WebGL off, showing text only:',err.message)}
if(!ok){const loop=now=>{sC=sT;paintText(now);requestAnimationFrame(loop)};requestAnimationFrame(loop)}
})();
