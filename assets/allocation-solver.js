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
// Illustrative indices rather than business results; no actual company data.
const orders=get('sol-orders'),profit=get('sol-profit'),status=get('sol-status'),counter=get('sol-counter'),progress=get('sol-progress');
const bars=all('.sol-bar'),checks=all('.sol-check');
const set=(el,v)=>{if(el.textContent!==v)el.textContent=v;};
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const blend=(a,b,t)=>evaluate(...a.v.map((v,i)=>v+(b.v[i]-v)*ease(t)));
let started=0,active=false,finished=false;
function show(q,done,label,complete){
 const oi=Math.round(q.orders/base.orders*100),pi=Math.round(q.profit/base.profit*100);
 set(orders,String(oi).padStart(3,'0'));set(profit,(pi<0?'−':'+')+String(Math.abs(pi)).padStart(3,'0'));
 profit.classList.toggle('loss',q.profit<0);
 bars.forEach((e,i)=>e.style.transform='scaleX('+q.v[i]/limit+')');
 set(status,label);status.dataset.kind=complete?'ok':q.profit<0?'bad':'neutral';
 set(counter,String(Math.floor(done*100)).padStart(2,'0')+'%');
 progress.style.transform='scaleX('+done+')';
 const flags=[complete,q.profit>=0&&done>.70,q.spent<=limit&&done>.82];
 checks.forEach((e,i)=>e.classList.toggle('passed',flags[i]));
 root.classList.toggle('sol-complete',complete);
}
function restart(now){started=now;finished=false;show(base,0,'INITIALIZING',false);}
get('sol-replay').addEventListener('click',()=>restart(performance.now()));
show(base,0,'INITIALIZING',false);
window.paintAllocationSolver=(now,on)=>{
 if(!on){active=false;return;}
 if(!active){active=true;restart(now);}
 if(finished)return;
 if(rm){show(final,1,'OPTIMIZED',true);finished=true;return;}
 const t=Math.max(0,(now-started)/1000);
 if(t<.85)show(blend(base,extreme,t/.85),t/3.2,'EXPLORING ALLOCATIONS',false);
 else if(t<1.55)show(blend(extreme,volume,(t-.85)/.70),t/3.2,'TESTING VOLUME',false);
 else if(t<1.8)show(volume,t/3.2,'PROFIT CONSTRAINT BREACHED',false);
 else if(t<3.2)show(blend(volume,final,(t-1.8)/1.4),t/3.2,'BALANCING TRADE-OFFS',false);
 else{show(final,1,'OPTIMIZED',true);finished=true;}
};
})();