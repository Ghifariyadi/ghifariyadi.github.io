/* Projects slide: a filterable list on the left, the open project on the right (an accordion on phones). */
(()=>{
'use strict';
const P=[
 {
  "g": "gojek",
  "org": "Gojek",
  "ctx": "Ride-hailing",
  "tag": "Supply / Reliability",
  "title": "Cutting airport pickup waits ~42% at Jakarta’s busiest airport",
  "desc": "Cut customer waiting time by ~42% at Soekarno-Hatta International Airport (CGK), Indonesia’s busiest airport (~90% of JFK’s passenger traffic), by positioning drivers ahead of passenger demand. Built the ride-hailing demand forecasting model behind it with LightGBM and XGBoost, at 12% MAPE.",
  "tools": [
   "LightGBM",
   "XGBoost",
   "Forecasting"
  ]
 },
 {
  "g": "gojek",
  "org": "Gojek",
  "ctx": "Ride-hailing",
  "tag": "Demand",
  "title": "Growing rides by segmenting users on price sensitivity",
  "desc": "Improved completed orders by building sharper user segmentation based on price sensitivity and other relevant signals, refined over several projects and iterations across cities and use cases. Results varied, but on average lifted completed orders by tens of percent.",
  "tools": [
   "Segmentation",
   "Pricing"
  ]
 },
 {
  "g": "gojek",
  "org": "Gojek",
  "ctx": "Ride-hailing",
  "tag": "Demand",
  "title": "One source of truth for marketplace health",
  "desc": "Built a single-source-of-truth dashboard for the Strategy & Planning demand team, covering economics metrics from number of orders and GMV to several conversion metrics, to monitor marketplace health across slices such as trip distance. Mostly used to understand user behavior within each slice and to track these metrics during pricing or product experiments.",
  "tools": [
   "Dashboards",
   "Experiments"
  ]
 },
 {
  "g": "ucb",
  "org": "UC Berkeley",
  "ctx": "Class project",
  "tag": "Consumer Insights (Text Data)",
  "title": "Mapping toxicity in multilingual game reviews with LLMs",
  "desc": "Built a pipeline to uncover toxicity patterns in Steam game reviews that can improve content moderation. Gemini labeled each review against a codebook first tested by human annotators (Cohen’s kappa 0.85–0.90), then Google’s Sensemaker handled further topic modeling. The same approach can uncover patterns in any text data, from trust and safety to app reviews and customer feedback.",
  "tools": [
   "Gemini",
   "Sensemaker",
   "Codebook"
  ],
  "link": "https://ghifariyadi.github.io/team-steam/",
  "img": "peek-steam.jpg"
 },
 {
  "g": "ucb",
  "org": "UC Berkeley",
  "ctx": "Class project",
  "tag": "Data Visualization",
  "title": "How California’s public libraries changed after COVID",
  "desc": "Analyzed how California public libraries changed from 2019 to 2023 from three angles, spending, visits, and programs, using the IMLS Public Libraries Survey. Built the analysis in R and SQL and turned the findings into explanatory charts.",
  "tools": [
   "R",
   "SQL"
  ],
  "link": "https://ghifariyadi.github.io/california-library/",
  "img": "peek-lib.jpg"
 },
 {
  "g": "ucb",
  "org": "UC Berkeley",
  "ctx": "Class project",
  "tag": "Pricing & Promotions",
  "title": "Finding which product categories respond to discounts",
  "desc": "Estimated how discount sensitivity differs across six product categories, using 24 months of point-of-sale data from 30 stores (a synthetic dataset, N = 4,320 store-category months). A discount × category regression in R showed Apparel and Footwear with the steepest discount–sales slopes, 4.0× and 1.8× that of Accessories. Power analysis put Apparel first and Footwear behind more testing, which became a phased budget reallocation plan validated by controlled experiments.",
  "tools": [
   "R",
   "Regression",
   "emmeans",
   "Power analysis"
  ],
  "link": "discount-sensitivity/",
  "img": "peek-discount.jpg"
 },
 {
  "g": "gojek",
  "org": "Gojek",
  "ctx": "Ride-hailing",
  "tag": "ETL",
  "title": "Automating manual reporting with Airflow pipelines",
  "desc": "Automated several manual data processes by developing ETL pipelines using Optimus (an Airflow-based orchestration framework) to push data into the MaxCompute data warehouse for production use.",
  "tools": [
   "Airflow",
   "MaxCompute"
  ]
 },
 {
  "g": "gojek",
  "org": "Gojek",
  "ctx": "Ride-hailing",
  "tag": "ETL",
  "title": "Moving a dozen-plus queries from BigQuery to MaxCompute",
  "desc": "Migrated more than a dozen queries, including dashboard queries, from BigQuery to MaxCompute for the Strategy & Planning demand team.",
  "tools": [
   "BigQuery",
   "MaxCompute"
  ]
 }
];
const list=document.getElementById('proj-list'),pane=document.getElementById('proj-pane');if(!list||!pane)return;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ext=l=>/^https?:/.test(l);
const arrow='<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12 12 4M5 4h7v7"/></svg>';
const chev='<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';
const go=p=>p.link?`<a class="proj-go" href="${esc(p.link)}"${ext(p.link)?' target="_blank" rel="noopener"':''}><span>View project</span>${arrow}</a>`:'';
const num=i=>String(i+1).padStart(2,'0');
list.innerHTML=P.map((p,i)=>`<li data-g="${p.g}">
 <button class="proj-row" type="button" id="pr${i}" aria-expanded="false" aria-controls="px${i}">
  <span class="n">${num(i)}</span>
  <span><span class="t">${esc(p.title)}</span><span class="m"><i>${esc(p.org)}</i> · ${esc(p.ctx)} · ${esc(p.tag)}</span></span>
  <span class="ar">${chev}</span>
 </button>
 <div class="proj-inl" id="px${i}" role="region" aria-labelledby="pr${i}"><div>
  ${p.img?`<img src="${esc(p.img)}" alt="Preview of the ${esc(p.title)} project page" loading="lazy" decoding="async">`:''}
  <p>${esc(p.desc)}</p>${go(p)}
 </div></div></li>`).join('');
const rows=[...list.querySelectorAll('.proj-row')],wide=matchMedia('(min-width:861px)');let cur=0;
const show=i=>{cur=i;const p=P[i];
 rows.forEach((r,j)=>r.setAttribute('aria-expanded',j===i?'true':'false'));
 pane.innerHTML=`<div class="proj-shot">${p.img?`<img src="${esc(p.img)}" alt="Preview of the ${esc(p.title)} project page" decoding="async">`:`<div class="proj-card"><span>${esc(p.tag)}</span><small>${esc(p.org)} · ${esc(p.ctx)}</small></div>`}</div>
  <div class="proj-body proj-fade">
   <div class="proj-meta"><b>${num(i)}</b><span>${esc(p.org)} · ${esc(p.ctx)}</span><span>${esc(p.tag)}</span></div>
   <h3>${esc(p.title)}</h3><p>${esc(p.desc)}</p>
   <div class="proj-tools">${p.tools.map(t=>`<span>${esc(t)}</span>`).join('')}</div>
   ${p.link?go(p):'<span class="proj-note">Internal work at Gojek, so there’s no public page.</span>'}
  </div>`;};
const closeAll=()=>rows.forEach((x,j)=>{x.setAttribute('aria-expanded','false');document.getElementById('px'+j).style.maxHeight='0px'});
const toggle=i=>{const open=rows[i].getAttribute('aria-expanded')==='true';
 rows.forEach((x,j)=>{const on=j===i&&!open;x.setAttribute('aria-expanded',on?'true':'false');const b=document.getElementById('px'+j);b.style.maxHeight=on?b.scrollHeight+'px':'0px'})};
rows.forEach((r,i)=>{
 r.addEventListener('click',()=>wide.matches?show(i):toggle(i));
 r.addEventListener('mouseenter',()=>{if(wide.matches&&matchMedia('(hover:hover)').matches)show(i)});
 r.addEventListener('focus',()=>{if(wide.matches)show(i)});});
const flt=[...document.querySelectorAll('.proj-flt')];
flt.forEach(b=>b.addEventListener('click',()=>{
 flt.forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));
 const f=b.dataset.f;let first=-1;
 list.querySelectorAll('li').forEach((li,i)=>{const on=f==='all'||li.dataset.g===f;li.hidden=!on;if(on&&first<0)first=i});
 if(wide.matches)show(first);else closeAll();}));
const sync=()=>{if(wide.matches)show(cur);else closeAll()};
(wide.addEventListener?wide.addEventListener('change',sync):wide.addListener(sync));sync();
})();
