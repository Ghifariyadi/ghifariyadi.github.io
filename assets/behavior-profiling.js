/* Original behavioral unit animation; synthetic profiles, no external dependencies. */
(()=>{
const slide=document.querySelector('#s-understand'),scene=slide?.querySelector('.behavior-canvas-scene'),canvas=scene?.querySelector('canvas');
if(!canvas)return;
const ctx=canvas.getContext('2d');if(!ctx)return;
const phase=scene.querySelector('.behavior-canvas-phase'),replay=scene.querySelector('.behavior-replay'),rm=matchMedia('(prefers-reduced-motion: reduce)');
const groups=[
{c:'#B8D8EF',d:['Frequent','Multi-purpose'],m:[['24','visits/mo'],['4','use cases'],['62%','conversion'],['$18','avg. order'],['Weekdays','peak activity'],['1d ago','last active']]},
{c:'#D4D7DB',d:['Routine','Single-purpose'],m:[['12','visits/mo'],['1','use case'],['48%','conversion'],['$11','avg. order'],['Weekdays','peak activity'],['2d ago','last active']]},
{c:'#9DADC0',d:['Occasional','Exploratory'],m:[['3','visits/mo'],['2','use cases'],['20%','conversion'],['$25','avg. order'],['Weekends','peak activity'],['12d ago','last active']]}];
const clamp=x=>Math.max(0,Math.min(1,x)),e=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)},mix=(a,b,t)=>a+(b-a)*t;
const rand=i=>{let n=Math.sin(i*127.1+74.7)*43758.5453;return n-Math.floor(n)};
const people=Array.from({length:30},(_,i)=>{const g=Math.floor(i/10),j=i%10,hero=j===0,k=j-1;return{i,g,j,hero,s:rand(i+8),delay:rand(i+91)*.38,x0:hero?(g-1)*.66:(rand(i+20)-.5)*1.8,y0:hero?.15:(rand(i+70)-.5)*.5+.18,z0:hero?.3:-.65-rand(i+45)*.6,x1:(g-1)*.66+(hero?0:(k%3-1)*.15),y1:hero?.30:-.12+Math.floor(k/3)*.19,z1:hero?.24:-.5+Math.floor(k/3)*.24}});
const body=new Path2D('M15.3 17.8Q22 14.7 28.7 17.8L34.8 33.8Q36 37.2 32.8 38.5Q30.8 39 29.2 35.4L27.5 31.1 28.6 43.6 30.2 58Q30.3 60.1 27.2 60.1Q24.3 60.1 23.9 57.7L22 43.8 20.1 57.7Q19.7 60.1 16.8 60.1Q13.7 60.1 13.8 58L15.4 43.6 16.5 31.1 14.8 35.4Q13.2 39 11.2 38.5Q8 37.2 9.2 33.8Z');
let W=0,H=0,raf=0,start=0,active=false,elapsed=0,lastPhase='';
const duration=7;
function size(){const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return false;W=b.width;H=b.height;const d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0);return true}
function text(str,x,y,font,color,alpha=1,weight=400){ctx.globalAlpha=clamp(alpha);ctx.font=weight+' '+font+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(str,x,y);ctx.globalAlpha=1}
function person(x,y,h,a,col){if(a<=.005)return;const k=h/64;ctx.save();ctx.translate(x-22*k,y-32*k);ctx.scale(k,k);ctx.globalAlpha=a*.23;ctx.fillStyle='#8090A0';ctx.beginPath();ctx.ellipse(22,62,13,2.5,0,0,Math.PI*2);ctx.fill();const grad=ctx.createLinearGradient(8,0,36,0);grad.addColorStop(0,col);grad.addColorStop(.65,col);grad.addColorStop(1,'#718090');ctx.fillStyle=grad;ctx.globalAlpha=a*.88;ctx.fill(body);ctx.globalAlpha=a;ctx.beginPath();ctx.arc(22,8.5,6.3,0,Math.PI*2);ctx.fill();ctx.restore()}
function render(t){if(!W||!H)return;ctx.clearRect(0,0,W,H);const intro=e(t/.5),split=e((t-2.85)/1.7),labels=e((t-4.25)/.6),metrics=e((t-.1)/.6)*(1-e((t-2.55)/.5)),compact=W<420,unit=W*.49;
const title=t<2.85?'Behavior profiling':t<4.6?'Identify shared patterns':'Behavioral segments';if(title!==lastPhase){phase.textContent=title;lastPhase=title}
const project=(x,y,z)=>{const k=4/(4-z);return{x:W/2+x*unit*k,y:H*.49+y*H*.44*k,k}};
const state=people.map(p=>{const f=p.hero?split:e((t-2.85-p.delay)/1.35),arc=Math.sin(Math.PI*f),x=mix(p.x0,p.x1,f)+arc*Math.sin(p.i*2.1)*.065,y=mix(p.y0,p.y1,f)-arc*.11,z=mix(p.z0,p.z1,f)+arc*.32,q=project(x,y,z),a=p.hero?intro:(e((t-1.2-p.delay)/.65)*.3+.7*split),big=Math.min(compact?45:68,H*.22),small=Math.min(compact?24:36,H*.115);return{q,z,a,h:(p.hero?mix(big,small,f):small*(.84+p.s*.22))*q.k,c:p.hero||split>.25?groups[p.g].c:'#788797'}});
state.sort((a,b)=>a.z-b.z).forEach(p=>person(p.q.x,p.q.y,p.h,p.a,p.c));
if(metrics>.002){for(let g=0;g<3;g++){const cx=W/2+(g-1)*unit*.66,dx=Math.min(W/13,42),dy=Math.min(H*.12,36),font=Math.max(9,Math.min(compact?11:15,W/39)),sub=Math.max(8,Math.min(compact?9:11,W/55));groups[g].m.forEach(([v,k],j)=>{const a=metrics*e((t-.12-j*.065)/.34),x=cx+(j%2?-1:1)*dx,y=H*.065+Math.floor(j/2)*dy;text(v,x,y,font,'#EDF1F4',a,550);text(k,x,y+font*.95,sub,'#A0A9B4',a)})}}
if(labels>.002){for(let g=0;g<3;g++){const x=W/2+(g-1)*unit*.66,f=compact?13:18;text('Segment '+String.fromCharCode(65+g),x,H*.79,f,groups[g].c,labels,550);text(groups[g].d[0],x,H*.79+f*1.25,compact?10:12,'#A5AFB8',labels);text(groups[g].d[1],x,H*.79+f*2.2,compact?10:12,'#A5AFB8',labels)}}}
function tick(now){if(!active)return;elapsed=Math.min(duration,(now-start)/1000);render(elapsed);raf=elapsed<duration?requestAnimationFrame(tick):0}
function play(){if(raf)cancelAnimationFrame(raf);raf=0;start=performance.now();elapsed=rm.matches?duration:0;render(elapsed);if(!rm.matches)raf=requestAnimationFrame(tick)}
function update(){const on=slide.classList.contains('on');if(on===active)return;active=on;if(on){size();play()}else if(raf){cancelAnimationFrame(raf);raf=0}}
if(!size())return;scene.classList.add('is-ready');replay?.addEventListener('click',()=>{if(active)play()});new MutationObserver(update).observe(slide,{attributes:true,attributeFilter:['class']});
if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{if(size())render(active?elapsed:duration)}).observe(canvas);else addEventListener('resize',()=>{if(size())render(active?elapsed:duration)},{passive:true});
rm.addEventListener?.('change',()=>{if(active)play();else render(duration)});render(duration);update();
})();