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
let seed=471;
const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const queue=grid.slice();
for(let i=queue.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]];}
let best=base;
const history=[];
for(let i=0;i<queue.length;){
 const end=Math.min(i+120,queue.length);let current=queue[i],chunkBest=null;
 for(;i<end;i++){const q=queue[i];if(q.profit>=0&&q.orders>best.orders){best=q;chunkBest=q;}if(q.orders>current.orders)current=q;}
 history.push({q:chunkBest||current,best,done:i});
}
const final=best,rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const money=v=>(v<0?'−':'')+'$'+Math.abs(Math.round(v)).toLocaleString('en-US'),num=v=>Math.round(v).toLocaleString('en-US');
const sx=v=>40+(v-1000)/1000*316,sy=v=>12+(1200-v)/3000*150;
const dotLayer=get('sol-dots'),frag=document.createDocumentFragment(),ns='http://www.w3.org/2000/svg';
const bars=all('.sol-bar'),values=all('.sol-value'),mark=get('sol-marker'),bestMark=get('sol-best-marker'),trace=get('sol-trace');
for(const q of grid.filter((_,i)=>i%8===0).concat([volume,final])){
 const dot=document.createElementNS(ns,'circle');
 dot.setAttribute('cx',sx(q.orders));dot.setAttribute('cy',sy(q.profit));dot.setAttribute('r',q.profit>=0?'1.6':'1.4');
 dot.setAttribute('class',q.profit>=0?'sol-feasible':'sol-infeasible');frag.appendChild(dot);
}
dotLayer.appendChild(frag);
get('sol-zero').setAttribute('y1',sy(0));get('sol-zero').setAttribute('y2',sy(0));get('sol-zero-label').setAttribute('y',sy(0)-4);
let started=0,active=false,previous='',trail=[];
const show=(q,inc,done,label,kind)=>{
 const key=q.v.join(',')+'|'+inc.v.join(',')+'|'+done+'|'+label;
 if(previous===key)return;previous=key;
 get('sol-orders').textContent=num(q.orders);get('sol-profit').textContent=money(q.profit);
 get('sol-profit').classList.toggle('loss',q.profit<0);
 get('sol-spent').textContent=money(q.spent)+' / $3,000';
 values.forEach((e,i)=>e.textContent=money(q.v[i]));
 bars.forEach((e,i)=>e.style.transform='scaleX('+q.v[i]/limit+')');
 get('sol-status').textContent=label;get('sol-status').dataset.kind=kind;
 get('sol-counter').textContent=num(done)+' / '+num(grid.length);
 get('sol-progress').style.transform='scaleX('+done/grid.length+')';
 get('sol-best').textContent=num(inc.orders)+' orders · '+money(inc.profit)+' profit';
 mark.setAttribute('transform','translate('+sx(q.orders)+' '+sy(q.profit)+')');mark.classList.toggle('loss',q.profit<0);
 bestMark.setAttribute('transform','translate('+sx(inc.orders)+' '+sy(inc.profit)+')');
 trail.push([sx(q.orders),sy(q.profit)]);if(trail.length>8)trail.shift();
 trace.setAttribute('points',trail.map(p=>p.join(',')).join(' '));
};
const restart=now=>{started=now;previous='';trail=[];trace.setAttribute('points','');};
get('sol-replay').addEventListener('click',()=>{restart(performance.now());});
show(base,base,0,'BASELINE','neutral');
window.paintAllocationSolver=(now,on)=>{
 if(!on){active=false;return;}if(!active){active=true;restart(now);}
 if(rm){show(final,final,grid.length,'OPTIMAL FEASIBLE','ok');return;}
 const t=(now-started)/1000;
 if(t<1.1)show(base,base,0,'BASELINE','neutral');
 else if(t<3.1)show(extreme,base,0,'OVER-INCENTIVIZED','bad');
 else if(t<5.3)show(volume,base,0,'VOLUME-ONLY MAXIMUM','bad');
 else if(t<13.8){
  const i=Math.min(history.length-1,Math.floor((t-5.3)/8.5*history.length)),h=history[i];
  show(h.q,h.best,h.done,h.q.profit>=0?'SEARCHING · FEASIBLE':'SEARCHING · REJECT LOSS',h.q.profit>=0?'ok':'bad');
 }else show(final,final,grid.length,'OPTIMAL FEASIBLE','ok');
};
})();