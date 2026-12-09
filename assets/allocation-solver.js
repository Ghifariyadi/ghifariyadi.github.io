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
// Shared synthetic candidate space. The WebGL layer renders these evaluated allocations.
window.allocationField={grid,final,limit};
window.allocationPhase=0;
const orders=get('sol-orders'),profit=get('sol-profit'),status=get('sol-status'),counter=get('sol-counter');
const checks=all('.sol-check');
const set=(el,v)=>{if(el.textContent!==v)el.textContent=v;};
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const blend=(a,b,t)=>evaluate(...a.v.map((v,i)=>v+(b.v[i]-v)*ease(t)));
let started=0,active=false,finished=false;
function show(q,elapsed,label,complete){
 window.allocationPhase=elapsed;
 const oi=Math.round(q.orders/base.orders*100),pi=Math.round(q.profit/base.profit*100);
 if(orders)set(orders,String(oi));if(profit){set(profit,(pi<0?'−':'+')+String(Math.abs(pi)));profit.classList.toggle('loss',q.profit<0);}
 set(status,label);status.dataset.kind=complete?'ok':q.profit<0?'bad':'neutral';
 set(counter,String(Math.min(100,Math.floor(elapsed/5.6*100))).padStart(2,'0')+'%');
 const flags=[complete,complete,complete];
 checks.forEach((e,i)=>e.classList.toggle('passed',flags[i]));
 root.classList.toggle('sol-complete',complete);
}
function restart(now){started=now;finished=false;show(base,0,'EVALUATING CANDIDATES',false);}
get('sol-replay').addEventListener('click',()=>restart(performance.now()));
show(base,0,'EVALUATING CANDIDATES',false);
window.paintAllocationSolver=(now,on)=>{
 if(!on){active=false;return;}
 if(!active){active=true;restart(now);}
 if(finished)return;
 if(rm){show(final,5.6,'BEST FEASIBLE',true);finished=true;return;}
 const t=Math.max(0,(now-started)/1000);
 if(t<1.6)show(blend(base,extreme,t/1.6),t,'EVALUATING CANDIDATES',false);
 else if(t<2.5)show(blend(extreme,volume,(t-1.6)/.9),t,'EVALUATING TRADE-OFFS',false);
 else if(t<3.5)show(volume,t,'REJECTING INFEASIBLE OPTIONS',false);
 else if(t<5.6)show(blend(volume,final,(t-3.5)/2.1),t,'REFINING THE INTERVENTION',false);
 else{show(final,5.6,'BEST FEASIBLE',true);finished=true;}
};
})();