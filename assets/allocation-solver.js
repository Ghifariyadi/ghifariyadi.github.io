/* Illustrative allocation model; all values are synthetic. */
(()=>{
'use strict';
const root=document.querySelector('#allocation-solver');if(!root)return;
const get=id=>root.querySelector('#'+id), all=s=>Array.from(root.querySelectorAll(s));
const limit=3000,step=100;
const evaluate=(a,b,c)=>{
 const d=[520*(1-Math.exp(-a/500)),330*(1-Math.exp(-b/380)),160*(1-Math.exp(-c/400))];
 return {v:[a,b,c],spent:a+b+c,orders:1000+d[0]+d[1]+d[2],profit:600+1.4*d[0]+2*d[1]+2.8*d[2]-a-b-c};
};
const grid=[];
for(let a=0;a<=limit;a+=step)for(let b=0;b<=limit-a;b+=step)for(let c=0;c<=limit-a-b;c+=step)grid.push(evaluate(a,b,c));
const base=grid[0],extreme=evaluate(limit,0,0);
let volume=base;
for(const q of grid)if(q.orders>volume.orders)volume=q;
let best=base;
for(const q of grid)if(q.profit>=0&&q.orders>best.orders)best=q;
const final=best,rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const money=v=>(v<0?'−':'')+'$'+Math.abs(Math.round(v)).toLocaleString('en-US'),num=v=>Math.round(v).toLocaleString('en-US');
const sx=v=>40+(v-1000)/1000*316,sy=v=>12+(1200-v)/3000*150;
const dotLayer=get('sol-dots'),frag=document.createDocumentFragment(),ns='http://www.w3.org/2000/svg';
const bars=all('.sol-bar'),values=all('.sol-value'),mark=get('sol-marker'),bestMark=get('sol-best-marker'),trace=get('sol-trace');
for(const q of grid.filter((_,i)=>i%42===0).concat([volume,final])){
 const dot=document.createElementNS(ns,'circle');
 dot.setAttribute('cx',sx(q.orders));dot.setAttribute('cy',sy(q.profit));dot.setAttribute('r',q.profit>=0?'1.5':'1.2');
 dot.setAttribute('class',q.profit>=0?'sol-feasible':'sol-infeasible');frag.appendChild(dot);
}
dotLayer.appendChild(frag);
get('sol-zero').setAttribute('y1',sy(0));get('sol-zero').setAttribute('y2',sy(0));get('sol-zero-label').setAttribute('y',sy(0)-4);
// One continuous three-second replay; all displayed KPIs are recomputed
// from the interpolated allocation, not independently animated numbers.
const orders=get('sol-orders'),profit=get('sol-profit'),spent=get('sol-spent'),status=get('sol-status'),counter=get('sol-counter'),progress=get('sol-progress'),bestValue=get('sol-best');
const set=(el,v)=>{if(el.textContent!==v)el.textContent=v;};
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const blend=(a,b,t)=>evaluate(...a.v.map((v,i)=>v+(b.v[i]-v)*ease(t)));
let started=0,active=false,lastPhase='',lastKind='',finished=false;
function show(q,inc,done,label,kind){
 set(orders,num(q.orders));set(profit,money(q.profit));profit.classList.toggle('loss',q.profit<0);
 set(spent,money(q.spent)+' / $3,000');
 // Normalize the displayed allocations after rounding so their sum matches the displayed spend.
 const rounded=q.v.map(Math.floor);let rem=Math.round(q.spent)-rounded.reduce((a,b)=>a+b,0);
 const rank=q.v.map((v,i)=>i).sort((a,b)=>(q.v[b]-rounded[b])-(q.v[a]-rounded[a]));
 for(let i=0;i<rem;i++)rounded[rank[i]]++;
 values.forEach((e,i)=>set(e,money(rounded[i])));
 bars.forEach((e,i)=>e.style.transform='scaleX('+q.v[i]/limit+')');
 if(lastPhase!==label){set(status,label);lastPhase=label;}
 if(lastKind!==kind){status.dataset.kind=kind;lastKind=kind;}
 set(counter,num(done)+' / '+num(grid.length));
 progress.style.transform='scaleX('+done/grid.length+')';
 set(bestValue,num(inc.orders)+' orders · '+money(inc.profit)+' profit');
 mark.setAttribute('transform','translate('+sx(q.orders)+' '+sy(q.profit)+')');
 mark.classList.toggle('loss',q.profit<0);
 bestMark.setAttribute('transform','translate('+sx(inc.orders)+' '+sy(inc.profit)+')');
}
trace.setAttribute('points','');
function restart(now){started=now;finished=false;}
get('sol-replay').addEventListener('click',()=>restart(performance.now()));
show(base,base,0,'BASELINE','neutral');
window.paintAllocationSolver=(now,on)=>{
 if(!on){active=false;return;}
 if(!active){active=true;restart(now);}
 if(finished)return;
 if(rm){show(final,final,grid.length,'OPTIMAL FEASIBLE','ok');finished=true;return;}
 const t=Math.max(0,(now-started)/1000);
 if(t<.22)show(base,base,0,'BASELINE','neutral');
 else if(t<1.05){
  const q=blend(base,extreme,(t-.22)/.83);
  show(q,base,0,'INCREASING INCENTIVES',q.profit<0?'bad':'neutral');
 }else if(t<1.8){
  const q=blend(extreme,volume,(t-1.05)/.75);
  show(q,base,0,'MAXIMIZING VOLUME','bad');
 }else if(t<2.05)show(volume,base,0,'VOLUME-ONLY MAXIMUM','bad');
 else if(t<3.25){
  const u=(t-2.05)/1.2,q=blend(volume,final,u);
  show(q,base,Math.floor(grid.length*u),'SEARCHING FEASIBLE ALLOCATIONS',q.profit<0?'bad':'ok');
 }else{show(final,final,grid.length,'OPTIMAL FEASIBLE','ok');finished=true;}
};
})();