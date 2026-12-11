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
const SMOOTH=.59;      // seconds for the scroll spring to land (critically damped). Bigger is heavier.
const INTRO=.25;       // short startup label fade
const PARALLAX=2.3;    // how quickly the scene follows the mouse, per second
const TEXT_FADE=2.4;   // outgoing text is gone after 1/TEXT_FADE of a slide of raw scroll
const TEXT_DRIFT=44;   // px the outgoing text drifts per slide of raw scroll
const STAGGER_HOLD=60;// ms the scroll must sit on a new slide before its text starts to reveal

/* ---------- page bits that work without WebGL ---------- */
if(location.hash==='#skim'){try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
const tick=()=>{const t=new Date().toLocaleTimeString('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',minute:'2-digit'});$$('.clk').forEach(c=>c.textContent=t)};
tick();setInterval(tick,15000);
/* Rotating metric names are visual examples, not live business values. */
const metricToggle=$('.metric-toggle');
if(metricToggle)metricToggle.addEventListener('click',()=>{
 const paused=metricToggle.getAttribute('aria-pressed')!=='true';
 metricToggle.setAttribute('aria-pressed',String(paused));
 metricToggle.setAttribute('aria-label',paused?'Resume metric rotation':'Pause metric rotation');
 const line=metricToggle.closest('.metric-line');if(line)line.classList.toggle('is-paused',paused);
});
$$('.copy').forEach(b=>b.addEventListener('click',async()=>{const st=$('.st',b);let ok=false;
 try{await navigator.clipboard.writeText(b.dataset.v);ok=true}catch(e){}
 if(!ok){const r=document.createRange();r.selectNodeContents($('.addr',b));const g=getSelection();g.removeAllRanges();g.addRange(r)}
 st.textContent=ok?'copied':'selected, press copy';clearTimeout(b._t);b._t=setTimeout(()=>st.textContent='copy',1800)}));

const slides=$$('.slide'),NS=slides.length,ins=slides.map(s=>$('.in',s)),tk=$('#ticks');
const go=i=>slides[i].scrollIntoView({behavior:RM?'auto':'smooth'});
const slideIndex=id=>slides.findIndex(el=>el.id===id),SEG=slideIndex('s1'),EXP=slideIndex('s2'),SOLVE=slideIndex('s3'),GLOBE=slideIndex('s4');
slides.forEach((s,i)=>{const b=document.createElement('button');b.type='button';
 b.setAttribute('aria-label',(s.getAttribute('aria-label')||($('h1,h2',s)||{}).textContent||'Slide '+(i+1)).trim());
 b.dataset.index=String(i).padStart(2,'0');b.addEventListener('click',()=>go(i));tk.appendChild(b)});
const tks=$$('button',tk);
// A real chapter counter, not a simulated business KPI.
const hud=document.createElement('div');hud.className='motion-hud';hud.setAttribute('aria-hidden','true');
hud.innerHTML='<span class="mh-k">INDEX</span><span class="mh-count"><span>0</span><span class="mh-window"><span class="mh-reel">'+Array.from({length:NS},(_,i)=>'<span>'+i+'</span>').join('')+'</span></span></span><span class="mh-total"> / '+String(NS-1).padStart(2,'0')+'</span>';
document.body.appendChild(hud);
const reel=$('.mh-reel',hud),rail=document.createElement('div');rail.className='motion-rail';rail.setAttribute('aria-hidden','true');rail.innerHTML='<i></i>';document.body.appendChild(rail);
const railFill=$('i',rail);
let lastHud=-100;
function paintMotion(){
 const n=RM?Math.round(sT):sC;
 if(Math.abs(n-lastHud)<.0001)return;lastHud=n;
 reel.style.transform='translate3d(0,'+(-n*100/NS)+'%,0)';
 railFill.style.transform='scaleX('+clamp(n/Math.max(1,NS-1))+')';
}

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
const RV=slides.map(s=>$$('.name,.l1,.who,.step>*,.ttl,.rows>div,.copy,.links,.foot,.hint,.skill-stack,.skill-theatre,.globe-hint,.proj-sub,.proj-filters,.proj-list>li,.proj-pane',s));
const skillPause=$('#skill-pause');if(skillPause)skillPause.addEventListener('click',()=>{const paused=skillPause.getAttribute('aria-pressed')!=='true';skillPause.setAttribute('aria-pressed',String(paused));skillPause.textContent=paused?'Play':'Pause';$('#skill-reel').classList.toggle('paused',paused);});
RV.forEach(l=>l.forEach((e,j)=>{e.classList.add('rv');e.style.setProperty('--i',j)}));
// Reveal words as a typographic cascade; preserve text, spaces, and accessible headings.
if(!RM)$$('.name,.ttl,.step>b,.l1').forEach(el=>{
 if(el.childElementCount)return;
 const raw=el.textContent,parts=raw.split(/( +)/);
 if(parts.length<2)return;
 const frag=document.createDocumentFragment();let n=0;
 for(const part of parts){if(!part)continue;
  if(/^ +$/.test(part)){frag.appendChild(document.createTextNode(part));continue;}
  const w=document.createElement('span');w.className='kin-word';w.style.setProperty('--w',n++);
  w.textContent=part;frag.appendChild(w);
 }
 el.replaceChildren(frag);el.classList.add('kin-type');
});
const tO=new Float32Array(NS),tY=new Float32Array(NS);
ins.forEach(el=>el.style.opacity='0');
let cur=-1,cand=-1,candAt=0,arrived=false,textGate=0,lastTxt=0;
const setCur=c=>{cur=c;arrived=false;slides.forEach((s,i)=>{s.classList.toggle('on',i===c);s.classList.toggle('past',i<c)});tks.forEach((t,i)=>t.classList.toggle('on',i===c))};
const paintText=now=>{
 paintMotion();
 const dt=lastTxt?Math.min(.1,(now-lastTxt)/1000):0;lastTxt=now;
 const c=Math.round(sT);if(c!==cand){cand=c;candAt=now}
 if(now>=textGate&&cand!==cur&&(RM||now-candAt>STAGGER_HOLD))setCur(cand);
 if(window.paintAllocationSolver){try{window.paintAllocationSolver(now,cur===SOLVE)}catch(err){console.warn('Solver error:',err);window.paintAllocationSolver=null;}}
 for(let i=0;i<NS;i++){let o,y=0;
  if(i===cur){if(!arrived&&Math.abs(sT-i)<.02)arrived=true;
   if(arrived){const d=sT-i;o=clamp(1-Math.abs(d)*TEXT_FADE);y=RM?0:-d*TEXT_DRIFT}else o=1}
  else o=RM?0:Math.max(0,tO[i]-dt*3.2);
  if(o!==tO[i]||y!==tY[i]){tO[i]=o;tY[i]=y;ins[i].style.opacity=o.toFixed(3);ins[i].style.transform=y?`translate3d(0,${y.toFixed(1)}px,0)`:''}}};
/* a link in another slide gets focus: bring that slide in */
document.addEventListener('focusin',e=>{const i=slides.findIndex(s=>s.contains(e.target));if(i>=0&&i!==Math.round(sT))go(i)});

/* ---------- the scene ---------- */
const small=Math.min(innerWidth,innerHeight)<700;
const N=small?14000:17000;
const RP=new Float32Array(N);{const r=rng(1);for(let i=0;i<N;i++)RP[i]=r()}
const perm=R=>{const a=new Uint32Array(N);for(let i=0;i<N;i++)a[i]=i;for(let i=N-1;i>0;i--){const j=Math.floor(R()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a};
const mk=()=>({A:new Float32Array(N*4),B:new Float32Array(N*4)});
const put=(st,i,a0,a1,a2,a3,b0,b1,b2)=>{const j=i*4;st.A[j]=a0;st.A[j+1]=a1;st.A[j+2]=a2;st.A[j+3]=a3;st.B[j]=b0;st.B[j+1]=b1;st.B[j+2]=b2;st.B[j+3]=RP[i]};

/* Natural Earth 1:110m land, rasterized to a 1.5 degree grid, one bit per cell */
const LAND=atob('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPj/z////3EAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/++f///w8AAPADgAEAAOADAAAAAAAAAAAAAAAg3N4f/v///wcAAB8AAAAAAAA4AAAAAAAAAAAAAAADAOAH/P///wcAAA4AAAAAAAAwAAAAAAAAAAAAAAC8cQwBAP///wcAAAAAAIAHAMD/DwDwAAAAAAAAAOAAAAAAAPz//wMAAAAAAGAAAPz/AQAAAAAAAAAAAOBdc/MDAPj//wEAAAAAABjAwP///z9gAAAAA4AAAED8A/P/AOD//wEAAAAAADjg/v///z//HwCAAPj/A0/8X4PwB/D//wAAAOA/AADh/v///////wM+A/7///8Pw56BB+D/DwAAAPz/Y+zf/f//////////N/D///////+Bf/D/AQAAAP7/x////v//////////GP7//////7/wJ+AfAH4AAD9++P//////////////AOD//////88GH8AfAAwAwJ////////////////9/APz//////wNxDIAPAAAA8M///////////////98/APzf/////wHwAwAGAAAA+M///////////////+ADAPAB+P///wHwMwAAAAAA8A//////////////ZBgAAIACgP///wPgfwAAAAAQAAf///////////8fAA4AACAAAP///z/gfwAAAAAwYMf///////////8PAB8AAAQAAP7////5/wMAAABoQOj///////////8DAA8AAAAAgPz////5/wcAAADs+P////////////9/AAcAAAAAAPj////7/wMAAADg+f////////////9/AAEAAAAAAPj/////zwAAAAAw/v////////////+/AAAAAAAAAPD/////Gw4AAACg//////////////8fAAAAAAAAAOD/////HxAAAADA//////////////8fAAAAAAAAAOD//////wAAAACA//9P/vj///////8PAAAAAAAAAOD/////EwAAAACA//wHfPz////////HAAAAAAAAAOD/////AQAAAAD8g/EH8Pj////////gAAAAAAAAAOD/////AAAAAAD8Aebn+fH//////z8AAAAAAAAAAOD///9/AAAAAAD8AGT8//H//////xpgAAAAAAAAAMD///8/AAAAAAD8AMT8//H/////fzggAAAAAAAAAID///8fAAAAAABwdAD8/////////zE4AAAAAAAAAID///8fAAAAAACwfwBD/////////zA/AAAAAAAAAAD+//8PAAAAAAD4fwAA/////////wAHAAAAAAAAAAD8//8DAAAAAAD8/2OA/////////4EAAAAAAAAAAADo//8DAAAAAAD8/+///////////wEAAAAAAAAAAADo/wkCAAAAAAD+//////z//////wEAAAAAAAAAAADYfwACAAAAAID///8///n//////wEAAAAAAAAAAACgfwAWAAAAAMD///9//+H//////wAAAAAAAAAAAAAgfwAAAAAAAMD///9//jPg////fwAAAAAAAAAAAAAAfgAAAAAAAOD//////H/A////PwEAAAAAAAAAAAAAfAAIAAAAAOD//////f/A/+f/BwAAAAAAAAAAAAAAfDBwAAAAAOD/////+X8A/sN/AAAAAAAAAAAAAAAA+DgAAwAAAOD/////+T8A/oB/AwAAAAAAAAAAAAAA4B8AAAAAAOD/////8x8AfoB/AAMAAAAAAAAAAAAAgPwAAAAAAOD/////8wcAPoD+AAEAAAAAAAAAAAAAAPgBAAAAAOD/////7wEAHAD+AQEAAAAAAAAAAAAAAMAAAAAAAOD/////PwAAHAD8AQQAAAAAAAAAAAAAAICAAgAAAMD/////HwMAGADgAAoAAAAAAAAAAAAAAADBfgAAAID//////wMAGABAAAAAAAAAAAAAAAAAAADy/wAAAID//////wEAIAAGAAwAAAAAAAAAAAAAAADw/wEAAAD//////wEAIAAIAAgAAAAAAAAAAAAAAADw/x8AAAD8+P///wAAAAAZYAAAAAAAAAAAAAAAAADg/z8AAAAAwP///wAAAAAbMAAAAAAAAAAAAAAAAADw/z8AAAAAwP//fwAAAAAWfAAAAAAAAAAAAAAAAAD4/38AAAAAwP//HwAAAAAcficAAAAAAAAAAAAAAAD8//8BAAAAwP//DwAAAAAYPiABAAAAAAAAAAAAAAD8//8DAAAAwP//BwAAAAA4vgEaAAAAAAAAAAAAAAD8//8/AAAAgP//BwAAAABwEBL+AAAAAAAAAAAAAAD8////AAAAAP//AwAAAABgAADwAQAAAAAAAAAAAAD8////AQAAAP//AwAAAADABADyAwEAAAAAAAAAAAD4////AQAAAP7/AwAAAAAAHADwBgQAAAAAAAAAAADw////AAAAAP7/BwAAAAAAAAQADAAAAAAAAAAAAADw//9/AAAAAP7/BwAAAAAAAAAAAAAAAAAAAAAAAADg//9/AAAAAP7/BwAAAAAAAICHAAAAAAAAAAAAAADg//8/AAAAAP//BwEAAAAAANDHAAAAAAAAAAAAAADA//8/AAAAAP//hwMAAAAAAPjHAQAAAAAAAAAAAAAA//8/AAAAAP//4QEAAAAAAPzfAQAAAAAAAAAAAAAA/v8/AAAAAP//4AEAAAAAAP7/AwAAAAAAAAAAAAAA/v8fAAAAAP5/wAAAAAAAgP//ByAAAAAAAAAAAAAA/v8fAAAAAP7/4AAAAAAA4P//D0AAAAAAAAAAAAAA/v8HAAAAAPz/4AAAAAAA8P//HwAAAAAAAAAAAAAA/v8AAAAAAPx/YAAAAAAA8P//PwAAAAAAAAAAAAAA/v8AAAAAAPw/AAAAAAAA8P//PwAAAAAAAAAAAAAA/v8AAAAAAPw/AAAAAAAA8P//PwAAAAAAAAAAAAAA/38AAAAAAPgfAAAAAAAA4P//PwAAAAAAAAAAAAAA/z8AAAAAAPAPAAAAAAAA4P//PwAAAAAAAAAAAAAA/x8AAAAAAPAHAAAAAAAA4B/+PwAAAAAAAAAAAAAA/w8AAAAAAPABAAAAAAAA4Af0HwAAAAAAAAAAAAAA/wMAAAAAAAAAAAAAAAAAAADwDwAIAAAAAAAAAACA/wMAAAAAAAAAAAAAAAAAAADgDwAQAAAAAAAAAACA/wEAAAAAAAAAAAAAAAAAAADAAgBwAAAAAAAAAACAfwAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAACAHwAAAAAAAAAAAAAAAAAAAAAABgAQAAAAAAAAAACAHwAAAAAAAAAAAAAAAAAAAAAABgAMAAAAAAAAAADADwAAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAAAADABwAAAAAAAAAAAAAAAAAAAAAAAIADAAAAAAAAAADADwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAgwEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAAAAAAAAAAAADwAAAR4Pv4HAAAAAAAAAAAAAAAACAAAAAAAAAAA4P8/4P//////BwAAAAAAAAAAAAAAPwAAAAAAAADg//8//P///////wMAAAAAAAAAAACAewAAAADI/v////8///////////8BAAAAAAAAABAAeAAAAID///////////////////8DAAAAAAAe4P//fwAAAMD//////////////////38AAADA////////BwAAAPz//////////////////x8AAEDz//////8/AAAA8P///////////////////x8AABj///////8PAIAH/////////////////////38AAADA//////8/gPAD4P///////////////////wcAAAD+////////P4Dx/////////////////////w8AAAD8//////////////////////////////////8A/wMA/v//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////');
const isLand=(la,lo)=>{const x=((Math.floor((lo+180)/1.5)%240)+240)%240,y=clamp(Math.floor((90-la)/1.5),0,119),i=y*240+x;return(LAND.charCodeAt(i>>3)>>(i&7))&1};

/* 0-3 + 6: one set of dots that is always a ball.
   Everyone sits in one big ball; a random sample flows out into a treated ball and a control ball;
   the two balls compare (an illustration, not real data); then the dots become two sliders (price, incentive) whose knobs search for the setting
   that makes the completed-orders ball biggest, settle there, and start again.
   Each point: A = spot on a unit ball + role (0 everyone, 1 treated, 2 control, 3 flows between them),
               B = phase (also picks its part on the lever slide), which side a flowing dot goes to */
function balls(){
 const st=mk(),R=rng(11),ord=perm(R);
 for(let n=0;n<N;n++){const y=1-2*(n+.5)/N,rr=Math.sqrt(1-y*y),a=n*2.39996323,sh=1-.035*R()**2,q=R();
  put(st,ord[n],Math.cos(a)*rr*sh,y*sh,Math.sin(a)*rr*sh,q<.62?0:q<.77?1:q<.92?2:3,R(),R(),0)}
 return st}

/* 3: three-dimensional feasible allocation lattice, based on the same synthetic grid as the readouts. */
function searchField(){
 const st=mk(),R=rng(113),ord=perm(R),source=window.allocationField;
 const grid=source?source.grid:[],nCandidates=Math.min(grid.length,Math.floor(N*.45)),nCore=N-nCandidates;
 // Core is a conceptual metric; each surrounding candidate retains its computed feasibility.
 for(let n=0;n<N;n++){
  const core=n<nCore,k=core?n:n-nCore,count=core?nCore:nCandidates;
  const y=1-2*(k+.5)/count,rr=Math.sqrt(Math.max(0,1-y*y)),a=k*2.39996323;
  const q=core?null:grid[k];
  const band=R(),quality=q?Math.max(0,Math.min(1,(q.orders-1000)/1000)):R();
  put(st,ord[n],Math.cos(a)*rr,y,Math.sin(a)*rr,core?2:q.profit>=0?1:0,band,quality,0);
 }
 return st;
}
/* 4: the globe, Jakarta to Berkeley */
// Homepage globe: geographic point cloud only, no airport route or city markers.
function worldGlobe(){
 const st=mk(),R=rng(91),ord=perm(R),land=[],sea=[];
 const M=Math.ceil(N*4.1),nL=Math.round(N*.86),nO=N-nL;
 for(let k=0;k<M;k++){
  const y=1-2*(k+.5)/M,la=Math.asin(y)*57.2957795,lo=((k*137.507764)%360)-180;
  (isLand(la,lo)?land:sea).push([la,lo]);
 }
 for(let k=0;k<nL;k++){const p=land[Math.floor(k*land.length/nL)];put(st,ord[k],p[0],p[1],0,0,0,0,0)}
 for(let k=0;k<nO;k++){const p=sea[Math.floor(k*sea.length/nO)];put(st,ord[nL+k],p[0],p[1],1,0,0,0,0)}
 return st;
}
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
const sph=(la,lo,t,r)=>{const a=la*Math.PI/180,o=(lo-175)*Math.PI/180;return[Math.cos(a)*Math.sin(o)*r,Math.sin(a)*r,Math.cos(a)*Math.cos(o)*r]};
const glyphLabels=GLYPH.map((g,i)=>({t:g[0],p:[CELLS[i][0],CELLS[i][1]-.36,0]}));
const iv=CELLS[5];['Z','X','Y'].forEach((t,i)=>glyphLabels.push({t,p:[iv[0]+[-.38,0,.38][i]*SX,iv[1]+.02,0],c:'k'}));
const ST=[
 {g:'world',ty:6,cam:{ax:.13,ay:0,sw:.03,off:[.32,-.04],offP:[0,-.09],k:1.05,kP:1.12},L:[]},
 {g:'balls',ty:7,cam:{ax:0,ay:0,sw:0,off:[0,0],offP:[0,0],k:.12,kP:.12},L:[]},
 {g:'balls',ty:7,cam:{ax:.04,ay:0,sw:0,off:[.32,.04],offP:[0,.25],k:.8,kP:.8},L:[]},
 {g:'balls',ty:1,cam:{ax:0,ay:0,sw:0,off:[.30,.06],offP:[0,.26],k:1.06,kP:.94,capP:.57},
  L:[
   {t:'01 / order value',p:[0,1.55,0],c:'k',window:[0,2.15]},
   {t:'low',p:[-1.35,-.83,0],window:[.75,2.15]},{t:'mid',p:[0,-.83,0],window:[.75,2.15]},{t:'high',p:[1.35,-.83,0],window:[.75,2.15]},
   {t:'02 / purchase frequency',p:[0,1.55,0],c:'k',window:[2.15,4.1]},
   {t:'frequent',p:[-1.83,.72,0],al:'r',window:[2.85,4.1]},{t:'occasional',p:[-1.83,0,0],al:'r',window:[2.85,4.1]},{t:'first-time',p:[-1.83,-.72,0],al:'r',window:[2.85,4.1]},
   {t:'03 / price sensitivity',p:[0,1.55,0],c:'k',window:[4.1,5.85]},
   {t:'low · medium · high',p:[0,-1.12,0],c:'a',window:[4.75,5.85]},
   {t:'04 / response to price',p:[0,1.55,0],c:'k',window:[5.85,9.65]},
   {t:'conversion',p:[-1.62,1.13,0],al:'l',window:[6.65,9.65]},
   {t:'price change →',p:[0,-1.32,0],window:[6.65,9.65]},
   {t:'response threshold',p:[-0.20766,0.86100,0],c:'a pin',al:'l',window:[7.85,9.65]}]},
 {g:'balls',ty:2,cam:{ax:.04,ay:0,sw:.012,off:[.27,.06],offP:[0,.23],k:1.1,kP:1.12,capP:.62},
  L:[{t:'control',p:[-.95,-.89,0],c:'pin',window:[1.5,12]},{t:'treatment',p:[.95,-.89,0],c:'a pin',window:[1.5,12]},
  {t:'random assignment',p:[0,1.48,0],window:[0,2.25]},
  {t:'orders per user / week',p:[0,1.48,0],c:'k',window:[2.25,12]},
  {t:'3.5',p:[-.95,.96,0],c:'exp-number',metric:'control',window:[2.25,12]},
  {t:'3.5',p:[.95,.96,0],c:'exp-number a',metric:'treatment',window:[2.25,12]},
  {t:'+1.2 orders / user / week',p:[0,-1.24,0],c:'a',window:[3.9,12]}]},
 {g:'search',ty:3,cam:{ax:.14,ay:0,sw:.07,off:[.32,.01],offP:[0,.22],k:1.08,kP:1.18,capP:.68},L:[]},
 {g:'balls',ty:7,cam:{ax:.04,ay:0,sw:0,off:[0,0],offP:[0,0],k:.14,kP:.14},L:[]},
 {g:'globe',ty:4,cam:{ax:.3,ay:0,sw:0,off:[.34,0],offP:[0,.43],k:1.05,kP:1.23,capP:.64},
  L:[{t:'CGK',p:t=>sph(-6.12556,106.65583,t,1.21),c:'k',al:'r'},{t:'SFO',p:t=>sph(37.61889,-122.375,t,1.21),c:'a',al:'l'}]},
 {g:'balls',ty:5,cam:{ax:.03,ay:0,sw:.03,off:[.34,0],offP:[0,.22],k:.92,kP:1.1},L:[]},
 {g:'balls',ty:7,cam:{ax:.04,ay:0,sw:0,off:[0,0],offP:[0,0],k:.14,kP:.14},L:[]},   // projects: a quiet, mostly empty scene behind the list
 {g:'balls',ty:0,cam:{ax:.2,ay:.1,sw:.06,off:[.36,0],offP:[0,.5],k:.9,kP:.8},L:[]}];

const VS=`precision highp float;
attribute vec4 a0;attribute vec4 b0;attribute vec4 a1;attribute vec4 b1;
uniform float uTy0;uniform float uTy1;uniform float uMix;uniform float uTime;uniform float uIntro;uniform float uSeg;uniform float uExp;uniform float uSolve;
uniform mat3 uRot;uniform float uK;uniform float uAsp;uniform vec2 uOff;uniform float uPx;uniform float uSz;uniform vec2 uMs;
varying vec4 vC;
varying float vSpark;
const vec3 GR=vec3(.47,.52,.58);
const vec3 BL=vec3(.18,.57,.96);
const vec3 WH=vec3(.94,.96,.97);
float eo(float x){x=clamp(x,0.,1.);return 1.-(1.-x)*(1.-x)*(1.-x);}
float s5(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
const vec3 PALE=vec3(.81,.92,1.);
const vec3 GC=vec3(.59,.64,.70);
const vec3 PC=vec3(.72,.81,.91);
vec3 rY(vec3 d,float a){float c=cos(a);float s=sin(a);return vec3(c*d.x+s*d.z,d.y,-s*d.x+c*d.z);}
const vec3 LD=vec3(-.46,.56,.69);
float lt(vec3 d){return max(dot(normalize(d),LD),0.);}
vec3 spectral(vec3 d,float t){vec3 n=normalize(d);float w=.5+.5*sin(3.6*n.x+2.4*n.y+1.8*n.z+t*.23);float q=.5+.5*sin(4.0*n.y-2.2*n.z+t*.16);vec3 c=mix(vec3(.06,.22,.49),vec3(.12,.49,.91),w);c=mix(c,vec3(.34,.72,.98),smoothstep(.2,.95,q)*smoothstep(-.45,.7,n.x));return mix(c,vec3(.82,.94,1.),.65*smoothstep(.5,1.,-n.y)*w);}
vec4 shade(vec3 col,float a,vec3 d){
 vec3 n=normalize(d+vec3(1.e-5));
 float key=max(dot(n,LD),0.);
 float front=smoothstep(-.55,.90,n.z);
 float rim=pow(1.-abs(n.z),3.0);
 float fill=max(dot(n,vec3(.65,-.35,.67)),0.);
 float spec=pow(max(dot(n,normalize(LD+vec3(0.,0.,1.))),0.),18.);
 vec3 light=col*(.36+.58*key+.16*fill)+col*.24*rim;
 light=mix(light,vec3(.92,.97,1.),spec*.48);
 return vec4(min(light,vec3(1.)),a*(.14+.48*key+.29*front+.09*rim));
}
vec3 sph(float la,float lo){float a=radians(la);float o=radians(lo-175.);return vec3(cos(a)*sin(o),sin(a),cos(a)*cos(o))*1.2;}
vec3 pos(float ty,vec4 A,vec4 B,out vec4 c,out float s){
 c=vec4(WH,.5);s=1.;
 if(ty<3.5){
  float ro=A.w;vec3 d=rY(A.xyz,uTime*.16)*(1.+.025*sin(uTime*1.3+A.y*3.));s=.78+.42*smoothstep(-1.,1.,d.z);
  float side=step(.5,B.y);
  bool tr=(ro>.5&&ro<1.5)||(ro>2.5&&side<.5);
  vec3 T1=vec3(1.15,.62,0.);vec3 C1=vec3(1.15,-.62,0.);vec3 E1=vec3(-1.,0.,-.3);
  if(ty<.5){c=shade(spectral(d,uTime),.95,d);return d*1.3;}
  if(ty<1.5){
   float ix=floor(min(B.x,.9999)*3.);float iy=floor(min(B.y,.9999)*3.);float iz=floor(min(B.w,.9999)*3.);
   float u=uSeg;
   float a1=s5(u/.85),a2=s5((u-2.15)/.82),a3=s5((u-4.10)/.78),a4=s5((u-5.85)/.85);
   float reset=s5((u-9.65)/1.25);
   vec3 p1=vec3((ix-1.)*1.35,0.,0.)+d*.51;
   vec3 p2=vec3((ix-1.)*1.35,(1.-iy)*.72,0.)+d*.24;
   vec3 p3=vec3((ix-1.)*1.35,(1.-iy)*.72,(iz-1.)*.52)+d*.17;
   vec3 cold=vec3(.21,.44,.71),med=vec3(.35,.67,.97),hot=vec3(.76,.91,1.);
   vec3 group=ix<.5?cold:ix<1.5?med:hot;
   vec3 sens=iz<.5?cold:iz<1.5?med:hot;
   vec3 p=mix(d*1.25,p1,a1);
   p.z+=sin(a1*3.14159265)*.22*sin(B.w*6.28318);
   p=mix(p,p2,a2);p.z+=sin(a2*3.14159265)*.29*cos(B.w*6.28318);
   p=mix(p,p3,a3);p.x+=sin(a3*3.14159265)*.15*sin(B.x*12.56636);
   vec3 co=mix(spectral(d,uTime),group,a1);co=mix(co,sens,a3);
   // Illustrative decreasing logistic curves; the highlighted threshold is defined
   // as the first 10% decline across the steepest curve's full response range.
   float xx=mix(-1.58,1.58,B.x);
   float mid=iz<.5?.87:iz<1.5?.57:.27;
   float steep=iz<.5?1.05:iz<1.5?2.0:4.6;
   float yy=1.02-2.04/(1.+exp(-steep*(xx-mid)));
   vec3 target=vec3(xx,yy,0.)+d*.018;
   float threshold=.27-log(9.)/4.6;
   float thresholdY=1.02-2.04*.1;
   float scan=mix(-1.58,threshold,s5((u-6.55)/1.30));
   float locked=s5((u-7.85)/.42);
   float role=B.y;
   float ca=iz<1.5?.32:.92;
   float pointSize=iz<1.5?.77:1.12;
   vec3 cc=iz<1.5?mix(cold,med,iz):hot;
   if(role>.965){
    float theta=B.x*6.2831853;
    float rr=.095+.030*sin(uTime*4.);
    target=vec3(threshold+rr*cos(theta),thresholdY+rr*sin(theta),.025);
    cc=vec3(.95,.98,1.);ca=locked*.9;pointSize=1.20;
   }else if(role>.925){
    target=vec3(scan,mix(-1.05,1.05,B.x),.012);
    cc=vec3(.73,.88,1.);ca=.23+.38*locked;pointSize=.68;
   }else if(role>.885){
    target=role>.905?vec3(mix(-1.62,1.62,B.x),-1.09,-.03):vec3(-1.62,mix(-1.09,1.12,B.x),-.03);
    cc=vec3(.38,.48,.60);ca=.31;pointSize=.63;
   }else{
    float scanDist=(xx-scan)*11.;float flash=exp(-scanDist*scanDist)*(1.-locked);
    cc=mix(cc,vec3(.95,.98,1.),flash*.8);
    ca=min(1.,ca+flash*.30);
    pointSize+=flash*.42;
   }
   p=mix(p,target,a4);
   p.z+=sin(a4*3.14159265)*.29*cos(B.w*6.28318);
   c=shade(co,.90,d);
   c=mix(c,vec4(cc,ca),a4);
   s=mix(.95,pointSize,a4);
   // Smoothly reassemble the original population, so the loop never jumps.
   p=mix(p,d*1.25,reset);
   c=mix(c,shade(spectral(d,uTime),.90,d),reset);
   s=mix(s,.95,reset);
   return p;
  }
  if(ty<2.5){
   // Assign a synthetic population at random; then illustrate a change in the treated outcome.
   float split=s5((uExp-.1)/1.65),effect=s5((uExp-2.65)/1.1);
   bool treated=B.w<.5;vec3 center=vec3(treated?.95:-.95,0.,0.);
   float radius=.64*sqrt(treated?(3.5+1.2*effect)/3.5:1.);
   vec3 p=mix(d*1.05,center+d*radius,split);p.z+=sin(split*3.14159265)*.31*sin(B.x*6.28318);p.y+=sin(split*3.14159265)*(treated?.16:-.16);
   c=shade(mix(spectral(d,uTime),treated?vec3(.25,.65,1.):GC,split),.95,d);
   return p;
  }
  // Iterative refinement: a stable core, orbital candidates, then a larger coherent sphere.
  float t=uSolve;
  float grow=s5((t-3.35)/2.20);
  float collect=s5((t-3.35-B.w*.40)/1.75);
  float reject=s5((t-2.10-B.w*.60)/1.20);
  float appear=s5((t+.25-B.w*.60)/.75);
  vec3 n=normalize(A.xyz);
  float radius=.77+.49*grow;
  vec3 normal=rY(n,uTime*.18);
  if(A.w>1.5){
   float wave=exp(-18.*abs(n.y-(1.-2.*grow)))*(1.-s5((t-5.25)/.35))*s5((t-3.3)/.4);
   vec3 base=spectral(normal,uTime);
   c=shade(mix(base,vec3(.76,.92,1.),wave*.65),.94,normal);
   s=.90+.20*wave;return normal*radius;
  }
  bool feasible=A.w>.5;
  float spin=t*1.15+B.x*6.283185;
  float tilt=.42+.75*B.y;
  vec3 q=rY(n,spin);
  q=vec3(q.x,q.y*cos(tilt)-q.z*sin(tilt),q.y*sin(tilt)+q.z*cos(tilt));
  float orbital=1.31+.34*B.x+.08*sin(spin*1.3);
  vec3 p=q*orbital;
  if(feasible){
   p=mix(p,normal*radius,collect);
   c=shade(mix(vec3(.25,.63,.98),spectral(normal,uTime),collect),appear*(.62+.30*collect),mix(q,normal,collect));
   s=.86+.16*collect;
  }else{
   p*=1.+reject*.38;
   c=vec4(vec3(.94,.42,.30),appear*(1.-reject)*.62);
   s=.77;
  }
  return p;
 }
 if(ty<4.5){
  float k=A.z;
  if(k<.5){vec3 p=sph(A.x,A.y);c=vec4(vec3(.52,.69,.86),.85*(.18+.82*smoothstep(-.3,.7,p.z/1.2)));s=1.05;return p;}
  if(k<1.5){vec3 p=sph(A.x,A.y);c=vec4(GR,.07*(.3+.7*smoothstep(-.3,.7,p.z/1.2)));s=.7;return p;}
  vec3 J=sph(-6.12556,106.65583);vec3 K=sph(37.61889,-122.375);
  if(k<2.5){vec3 v0=normalize(J);vec3 v1=normalize(K);float om=acos(clamp(dot(v0,v1),-1.,1.));float u=A.x;
   vec3 d=(sin((1.-u)*om)*v0+sin(u*om)*v1)/sin(om);c=vec4(vec3(.30,.54,.75),.30);s=.78;return d*1.2*(1.+.3*sin(3.14159*u));}
  vec3 cen=A.y<.5?J:K;vec3 n=normalize(cen);vec3 t1=normalize(cross(n,vec3(0.,1.,0.)));vec3 t2=cross(n,t1);
  float ph=fract(uTime*.5+A.y*.5);float a=A.x*6.2832;float r=.045+.06*ph;c=vec4(A.y<.5?WH:BL,.95*(1.-ph*.7));s=1.;
  return cen*1.01+(t1*cos(a)+t2*sin(a))*r;
 }
 if(ty<5.5){vec3 p=rY(A.xyz,uTime*.12)*1.5;c=vec4(vec3(.25,.43,.62),.12);s=.62;return p;}
 if(ty<6.5){
  vec3 p=rY(sph(A.x,A.y),uTime*.105+1.25)*1.10;
  float front=smoothstep(-.75,.8,p.z/1.32);
  if(A.z<.5){
   vec3 col=mix(vec3(.24,.40,.62),vec3(.64,.82,.97),front);
   c=vec4(col,.23+.68*front);s=.72+.27*front;
  }else{
   c=vec4(vec3(.30,.48,.66),.032+.075*front);s=.48;
  }
  return p;
 }
 if(ty>6.5){c=vec4(0.);s=.1;return A.xyz*.08;}
 float cc=A.w;s=.95;
 if(cc<.5)c=vec4(GR,.55);else if(cc<1.5)c=vec4(BL,.85);else if(cc<2.5)c=vec4(WH,.72);else if(cc<3.5)c=vec4(GR,0.);else if(cc<4.5)c=vec4(GR,.2);else c=vec4(BL,.3);
 return A.xyz;
}
void main(){
 vec4 c0;vec4 c1;float s0;float s1;
 vec3 p0=pos(uTy0,a0,b0,c0,s0);
 vec3 p1=pos(uTy1,a1,b1,c1,s1);
 float r=b0.w;
 // Wavefronts carry nearby points into the next form; all land at the exact original endpoints.
 float lane=fract(r*17.13);
 float k=s5(uMix*1.32-(.22*r+.10*lane));
 vec3 p=mix(p0,p1,k);
 vec3 delta=p1-p0;
 vec3 axis=normalize(delta+vec3(.0001));
 vec3 turn=normalize(cross(axis,vec3(.13,.29,1.))+vec3(.0001));
 vec3 binormal=normalize(cross(axis,turn)+vec3(.0001));
 float arc=sin(k*3.14159265);
 float ribbon=floor(lane*7.);
 float handed=mod(ribbon,2.)<.5?-1.:1.;
 float angle=handed*k*5.3+ribbon*.8976;
 float envelope=arc*arc*(.12+.22*lane)*min(length(delta),1.8);
 p+=(turn*cos(angle)+binormal*sin(angle))*envelope;
 p.z+=arc*(.08+.20*r)*sin(6.28318*lane+k*4.);
 p.y+=arc*(r-.5)*.12;
 vec4 c=mix(c0,c1,k);float sz=mix(s0,s1,k);
 float crest=pow(max(0.,1.-abs(k-.5)*2.),4.);
 float strand=pow(.5+.5*sin(lane*43.98+k*7.),8.);
 c.rgb=mix(c.rgb,vec3(.56,.82,1.),crest*strand*.30);
 sz*=1.+crest*strand*.30;
 p+=.006*vec3(sin(uTime*.5+r*40.),cos(uTime*.43+r*31.),sin(uTime*.47+r*23.));
 float it=1.; // Start in the final shape; the canvas fades in using CSS.
 vec3 q=uRot*p;float z=6.-q.z;vec2 v=q.xy*2.2/z;
 vec4 o=vec4(v.x*uK/uAsp+uOff.x,v.y*uK+uOff.y,0.,1.);
 vec2 d=o.xy-uMs;d.x*=uAsp;float f=exp(-dot(d,d)/.015);
 o.xy+=normalize(d+vec2(1e-4))*f*.05*vec2(1./uAsp,1.);
 gl_Position=o;
 float star=step(.985,fract(r*219.71));
 float flash=pow(.5+.5*sin(uTime*.82+r*90.),9.);
 vSpark=star*(.20+.80*flash);
 gl_PointSize=uSz*uPx*sz*(6./z)*(.74+.52*fract(r*3.1))*(1.+.28*vSpark);
 vC=vec4(c.rgb,c.a*(.3+.7*it)*(.83+.17*smoothstep(-1.6,1.6,q.z)));
}`;
const FS=`precision mediump float;varying vec4 vC;varying float vSpark;
void main(){
 float d=length(gl_PointCoord-vec2(.5));
 float core=1.-smoothstep(.06,.27,d);
 float halo=exp(-18.*d*d)*(1.-smoothstep(.34,.5,d));
 float a=(.69*core+.29*halo)*vC.a;
 vec3 col=mix(vC.rgb,vec3(.92,.97,1.),vSpark*core*.42);
 a*=1.+vSpark*.27;
 if(a<.003)discard;
 gl_FragColor=vec4(col*a,a);
}`;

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
 GEO.balls=up(balls());GEO.world=up(worldGlobe());GEO.globe=up(globe());GEO.glyph=up(glyphs());GEO.search=up(searchField());
 const AL={a0:gl.getAttribLocation(pr,'a0'),b0:gl.getAttribLocation(pr,'b0'),a1:gl.getAttribLocation(pr,'a1'),b1:gl.getAttribLocation(pr,'b1')};
 for(const k in AL)gl.enableVertexAttribArray(AL[k]);
 const U={};['uTy0','uTy1','uMix','uTime','uIntro','uSeg','uExp','uSolve','uRot','uK','uAsp','uOff','uPx','uSz','uMs'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));
 const bind=(slot,g)=>{gl.bindBuffer(gl.ARRAY_BUFFER,g.A);gl.vertexAttribPointer(slot?AL.a1:AL.a0,4,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,g.B);gl.vertexAttribPointer(slot?AL.b1:AL.b0,4,gl.FLOAT,false,0,0)};
 gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.clearColor(.039,.039,.043,1);
 const size=()=>{W=cv.clientWidth||innerWidth;H=cv.clientHeight||innerHeight;dpr=Math.min(small?1.75:2,devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);gl.viewport(0,0,cv.width,cv.height);asp=W/H};
 size();if(typeof ResizeObserver!=='undefined')new ResizeObserver(size).observe(cv);else addEventListener('resize',size,{passive:true});

 ST.forEach((s,si)=>s.L.forEach(l=>{const e=document.createElement('span');e.className='lbl '+(l.c||'')+(l.al?' '+l.al:'');e.textContent=l.t;lab.appendChild(e);LBL.push({e,si,j:LBL.filter(q=>q.si===si).length,p:l.p,window:l.window,metric:l.metric,al:l.al||'c',on:false,w:0})}));

 const rot=(ax,ay)=>{const cx=Math.cos(ax),sx=Math.sin(ax),cy=Math.cos(ay),sy=Math.sin(ay);return new Float32Array([cy,sx*sy,-cx*sy,0,cx,sx,sy,-sx*cy,cx*cy])};
 // Fit the world between the actual bio and the section-00 copy on portrait screens.
 const heroTop=$('#s0 .in > .fx'),heroBottom=$('#s0 .hint');
 let heroFit=null;
 function fitHero(){
  if(!heroTop||!H||!W)return;
  const top=heroTop.getBoundingClientRect(),bottom=heroBottom?.getBoundingClientRect();
  const start=top.bottom+Math.max(14,H*.021),end=(bottom&&bottom.height>0?bottom.top:H*.91)-Math.max(17,H*.024);
  const diameter=Math.max(50,Math.min(W*.83,end-start));
  const projectedRadius=2.2*1.32/Math.sqrt(36-1.32*1.32);
  heroFit={k:diameter/(H*projectedRadius),oy:1-2*((start+end)/2)/H};
 }
 const measureHero=()=>{if(Math.abs(sT)<.05)fitHero();};
 addEventListener('resize',()=>requestAnimationFrame(measureHero),{passive:true});
 if(document.fonts?.ready)document.fonts.ready.then(measureHero);
 if(typeof ResizeObserver!=='undefined'){const hr=new ResizeObserver(measureHero);if(heroTop)hr.observe(heroTop);if(heroBottom)hr.observe(heroBottom);}
 const camOf=(c,t,port)=>{
  const v={ax:c.ax,ay:c.ay+c.sw*Math.sin(t*.11),ox:(port?c.offP:c.off)[0],oy:(port?c.offP:c.off)[1],k:port?asp*Math.min(c.kP,c.capP?c.capP/asp:Infinity):c.k};
  if(port&&c===ST[0].cam&&heroFit){v.k=heroFit.k;v.oy=heroFit.oy;}
  return v;
 };
 let Rm=rot(0,0),K=1,OX=0,OY=0;
 const proj=p=>{const x=Rm[0]*p[0]+Rm[3]*p[1]+Rm[6]*p[2],y=Rm[1]*p[0]+Rm[4]*p[1]+Rm[7]*p[2],z=6-(Rm[2]*p[0]+Rm[5]*p[1]+Rm[8]*p[2]),cx=x*2.2/z*K/asp+OX,cy=y*2.2/z*K+OY;return[(cx+1)/2*W,(1-cy)/2*H]};
 let stageIndex=-1,segTime=0,expTime=0;
 let globeYaw=0,globeVelocity=0,globeIdle=0,drag=null;
 const globeDrag=$('#globe-drag');
 if(globeDrag){
  globeDrag.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,active:false};globeVelocity=0;globeIdle=0;});
  globeDrag.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.active){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){drag=null;return;}if(Math.abs(dx)<7)return;drag.active=true;globeDrag.setPointerCapture(e.pointerId);globeDrag.classList.add('dragging');}const delta=e.clientX-drag.last,dt=Math.max(10,e.timeStamp-drag.time);globeYaw+=delta*.009;globeVelocity=clamp(delta*.009*1000/dt,-2.2,2.2);drag.last=e.clientX;drag.time=e.timeStamp;});
  const endDrag=e=>{if(!drag||e.pointerId!==drag.id)return;if(e.type==='pointercancel'||e.timeStamp-drag.time>100)globeVelocity=0;drag=null;globeIdle=0;globeDrag.classList.remove('dragging');};
  for(const type of ['pointerup','pointercancel','lostpointercapture','pointerleave'])globeDrag.addEventListener(type,endDrag);
  globeDrag.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();globeYaw+=(e.key==='ArrowLeft'?-.3:.3);globeVelocity=0;globeIdle=0;}});
 }
 // Lightweight solid aircraft mesh, projected and shaded in a high-DPI 2D canvas.
 const plane=document.createElement('canvas');
 const planeSize=72,planeDpr=Math.min(3,Math.max(2,devicePixelRatio||1));
 plane.width=plane.height=Math.round(planeSize*planeDpr);
 plane.setAttribute('aria-hidden','true');
 plane.style.cssText='position:absolute;left:0;top:0;width:72px;height:72px;pointer-events:none;opacity:0;will-change:transform,opacity';
 lab.appendChild(plane);
 const pc=plane.getContext('2d');
 const mesh=[];
 const face=(v,base)=>mesh.push({v,base});
 // The jet is built in body coordinates: X = wingspan, Y = nose, Z = height.
 const tube=(rings,x,z,base,n=10)=>{
  const ring=(r,i)=>[x+r[1]*Math.cos(i/n*2*Math.PI),r[0],z+r[2]*Math.sin(i/n*2*Math.PI)];
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++)face([ring(rings[j],i),ring(rings[j],i+1),ring(rings[j+1],i+1),ring(rings[j+1],i)],base);
  face(Array.from({length:n},(_,i)=>ring(rings[0],n-1-i)),base);
  face(Array.from({length:n},(_,i)=>ring(rings[rings.length-1],i)),base);
 };
 const slab=(outline,z0,z1,base)=>{
  const lo=outline.map(p=>[p[0],p[1],z0]),hi=outline.map(p=>[p[0],p[1],z1]);
  face(hi,base);face(lo.slice().reverse(),base);
  for(let i=0;i<lo.length;i++){let j=(i+1)%lo.length;face([lo[i],lo[j],hi[j],hi[i]],base);}
 };
 const silver=[231,233,235],wing=[191,199,208],tail=[208,216,224];
 tube([[-2.55,.025,.035],[-2.22,.16,.17],[-1.65,.29,.31],[1.4,.31,.34],[2.02,.24,.28],[2.35,.11,.15],[2.48,.018,.022]],0,0,silver,12);
 for(const sign of [-1,1]){
  slab([[.20*sign,.52],[2.05*sign,-.57],[2.14*sign,-.81],[.32*sign,-.80]],-.10,.015,wing);
  slab([[.1*sign,-1.62],[.84*sign,-2.09],[.9*sign,-2.25],[.12*sign,-2.24]],.02,.09,tail);
  tube([[-.67,.12,.12],[-.49,.19,.19],[.16,.19,.19],[.29,.16,.16]],sign*.91,-.19,[160,181,201],10);
  tube([[.295,.115,.115],[.30,.12,.12]],sign*.91,-.19,[40,61,81],10);
  slab([[.14*sign,1.71],[.24*sign,1.67],[.19*sign,1.96],[.09*sign,2.06]],.23,.255,[55,83,107]);
 }
 // Vertical stabilizer; distinct lit and shadowed sides.
 const fin=[[-.045,-1.32,.19],[-.045,-2.27,.95],[-.045,-2.45,.95],[-.045,-2.34,.12]];
 const fin2=fin.map(p=>[.045,p[1],p[2]]);
 face(fin,tail);face(fin2.slice().reverse(),tail);
 for(let i=0;i<4;i++){let j=(i+1)%4;face([fin[i],fin[j],fin2[j],fin2[i]],tail);}
 const flightPoint=(u,t)=>{
  const a=sph(-6.12556,106.65583,t,1),b=sph(37.61889,-122.375,t,1);
  const om=Math.acos(Math.max(-1,Math.min(1,a.reduce((v,x,i)=>v+x*b[i],0))));
  const h=1.2*(1+.3*Math.sin(Math.PI*u));
  return a.map((x,i)=>(Math.sin((1-u)*om)*x+Math.sin(u*om)*b[i])/Math.sin(om)*h);
 };
 const drawAircraft=(bank,pitch)=>{
  if(!pc)return;
  const cb=Math.cos(bank),sb=Math.sin(bank),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const view=p=>{const x=p[0]*cb+p[2]*sb,z=-p[0]*sb+p[2]*cb;return[x,p[1]*cp-z*sp,p[1]*sp+z*cp];};
  const polys=mesh.map(f=>{
   const v=f.v.map(view),a=v[0],b=v[1],c=v[2];
   const u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]);
   const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
   const nl=Math.hypot(...n)||1;
   // Directional light plus ambient, without bloom or halo.
   const light=.77+.23*Math.abs((n[0]*-.43+n[1]*.32+n[2]*.84)/nl);
   return {v,z:v.reduce((d,p)=>d+p[2],0)/v.length,color:'rgb('+f.base.map(c=>Math.round(Math.min(255,c*light))).join(',')+')'};
  }).sort((a,b)=>a.z-b.z);
  pc.setTransform(planeDpr,0,0,planeDpr,planeSize/2*planeDpr,planeSize/2*planeDpr);
  pc.clearRect(-planeSize/2,-planeSize/2,planeSize,planeSize);
  pc.lineJoin='round';pc.lineWidth=.28;
  for(const f of polys){
   pc.beginPath();f.v.forEach((p,i)=>{const k=10.6*(1+.025*p[2]);const x=p[0]*k,y=-p[1]*k;if(i)pc.lineTo(x,y);else pc.moveTo(x,y);});pc.closePath();
   pc.fillStyle=pc.strokeStyle=f.color;pc.fill();pc.stroke();
  }
 };
 const paintPlane=()=>{
  const vis=clamp((1-Math.abs(sC-GLOBE)-.78)/.12);
  if(vis<=0||RM||!pc){plane.style.opacity='0';return;}
  const u=(T*.16)%1,fade=Math.min(clamp(u/.045),clamp((1-u)/.045));
  const p=proj(flightPoint(u,T)),q=proj(flightPoint(Math.min(1,u+.004),T)),r=proj(flightPoint(Math.max(0,u-.004),T));
  const angle=Math.atan2(q[1]-r[1],q[0]-r[0])*180/Math.PI+90;
  drawAircraft(.38+.22*Math.sin(u*Math.PI*2),.37+.10*Math.cos(u*Math.PI*2));
  plane.style.transform='translate3d('+p[0].toFixed(1)+'px,'+p[1].toFixed(1)+'px,0) translate(-50%,-50%) rotate('+angle.toFixed(1)+'deg)';
  plane.style.opacity=(vis*fade).toFixed(3);
 };
 const paintLabels=()=>{for(const L of LBL){const w=clamp(1-Math.abs(sC-L.si));let o=clamp((w-.77-Math.min(L.j,10)*.006)/.1)*clamp(intro*1.4-.4);if(L.window){const t=L.si===SEG?segTime:expTime;const a=L.window[0],b=L.window[1];o*=Math.min(clamp((t-a+.12)/.38),clamp((b-t)/.38));}
  if(o<=0){if(L.on){L.e.style.opacity='0';L.on=false}continue}
  if(L.metric){const v=(L.metric==='control'?3.5:3.5+1.2*s5((expTime-2.65)/1.1)).toFixed(1);if(L.e.textContent!==v){L.e.textContent=v;L.w=0;}}
  if(!L.on||!L.w)L.w=L.e.offsetWidth;const q=proj(typeof L.p==='function'?L.p(T):L.p),lw=L.w,m=8;
  if(asp<1&&(L.si===SEG||L.si===EXP)){const maxY=H*.57;q[1]=Math.min(q[1],maxY);}
  const x=L.al==='l'?clamp(q[0],m,W-lw-m):L.al==='r'?clamp(q[0]-lw,m,W-lw-m):clamp(q[0]-lw/2,m,W-lw-m);
  L.e.style.opacity=o.toFixed(3);L.e.style.transform=`translate3d(${x.toFixed(1)}px,${(q[1]+(RM?0:(1-o)*8)).toFixed(1)}px,0) translateY(-50%)`;L.on=true}};

 const frame=now=>{
  const dt=Math.min(.08,last?(now-last)/1000:0);last=now;if(!RM)T+=dt;
  spring(dt);
  if(Math.abs(sT)<.01&&(!heroFit||stageIndex!==0))measureHero();
  const si=Math.round(sT);if(si!==stageIndex){stageIndex=si;if(si===SEG)segTime=RM?8.8:0;if(si===EXP)expTime=RM?7:0;}
  if(!RM&&Math.abs(sT-si)<.15){if(si===SEG)segTime=(segTime+dt)%10.9;if(si===EXP)expTime=Math.min(9.5,expTime+dt);}
  if(si===GLOBE){if(!drag&&!RM){globeIdle+=dt;globeYaw+=globeVelocity*dt;globeVelocity*=Math.exp(-dt*3.8);if(globeIdle>2.2)globeYaw+=dt*.045;}}else if(drag){drag=null;globeDrag?.classList.remove('dragging');}
  const pk=1-Math.exp(-dt*PARALLAX);mx+=(tmx-mx)*pk;my+=(tmy-my)*pk;
  const i=Math.min(NS-2,Math.floor(sC)),f=clamp(sC-i),port=asp<1,A=camOf(ST[i].cam,T,port),B=camOf(ST[i+1].cam,T,port);
  const cf=s5(f),sweep=RM?0:Math.sin(Math.PI*cf);
  const globeWeight=1-s5(Math.abs(sC-GLOBE));
  Rm=rot(lerp(A.ax,B.ax,cf)+my*.065+sweep*.045,lerp(A.ay,B.ay,cf)+mx*.16+sweep*.10+globeYaw*globeWeight);
  K=lerp(A.k,B.k,cf)*(1.-.035*sweep);OX=lerp(A.ox,B.ox,cf);OY=lerp(A.oy,B.oy,cf);
  gl.clear(gl.COLOR_BUFFER_BIT);bind(0,GEO[ST[i].g]);bind(1,GEO[ST[i+1].g]);
  gl.uniform1f(U.uTy0,ST[i].ty);gl.uniform1f(U.uTy1,ST[i+1].ty);gl.uniform1f(U.uMix,f);gl.uniform1f(U.uTime,T);gl.uniform1f(U.uIntro,intro);gl.uniform1f(U.uSeg,segTime);gl.uniform1f(U.uExp,expTime);gl.uniform1f(U.uSolve,window.allocationPhase||0);
  gl.uniformMatrix3fv(U.uRot,false,Rm);gl.uniform1f(U.uK,K);gl.uniform1f(U.uAsp,asp);gl.uniform2f(U.uOff,OX,OY);gl.uniform1f(U.uPx,dpr);gl.uniform1f(U.uSz,port?2.25:2.7);gl.uniform2f(U.uMs,ms[0],ms[1]);
  gl.drawArrays(gl.POINTS,0,N);
  paintLabels();paintPlane();paintText(now);
  html.dataset.deckLive='1';
  requestAnimationFrame(safeFrame);
 };
 const safeFrame=now=>{try{frame(now)}catch(err){console.warn('WebGL frame failed:',err);html.classList.add('nogl');requestAnimationFrame(textOnly);}};
 const textOnly=now=>{sC=sT;paintText(now);html.dataset.deckLive='1';requestAnimationFrame(textOnly)};
 addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;tmx=e.clientX/innerWidth*2-1;tmy=e.clientY/innerHeight*2-1;ms=[tmx,-tmy]});
 document.addEventListener('pointerleave',()=>{tmx=tmy=0;ms=[9,9]});
 ok=true;html.classList.add('ready');
 textGate=performance.now()+(RM?0:100);
 if(!RM){const t0=performance.now(),run=now=>{intro=clamp((now-t0)/(INTRO*1000));if(intro<1)requestAnimationFrame(run)};requestAnimationFrame(run)}
 requestAnimationFrame(safeFrame);
}catch(err){html.classList.add('nogl');console.warn('WebGL off, showing text only:',err.message)}
if(!ok){const loop=now=>{sC=sT;paintText(now);html.dataset.deckLive='1';requestAnimationFrame(loop)};requestAnimationFrame(loop)}
})();
