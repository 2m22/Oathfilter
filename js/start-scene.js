/* START tab: the loot scene. Sample drops from data/start-drops.json lie on the ground; the three strictness cards check them against the real Quick Setup rules, so the scene never promises what the filter would not do. */
import {dItemName,dl,easyGen,ezDef,ezPreset,EZ_PRESETS,EZ_PRE_IDS,matches,NEVER_HIDDEN} from "./filter-engine.js";
import {artOf,beamOf,glyphOf,lookOf,lookVars} from "./item-art.js";
import DROPS from "../data/start-drops.json" with {type:"json"};
export const SCENE_KEYS=["See your loot before you play","Pick a strictness. The drops on the ground react.","sample drops shown","beams","Show hidden","Loot preview","No rule matches, the game shows it."];
const ACT=["Hidden","Shown","Highlighted","Beam","Sold","Salvaged"];

/* place on the ground; css/phone.css uses the phone pair */
const at=d=>`--x:${d.x}%;--y:${d.y}%;--px:${d.px}%;--py:${d.py}%`;

/* first rule that matches wins; like the Drop Tester, uniques and the like are never hidden */
export function verdict(rules,it){
  for(const r of rules){
    if(!r.on||!matches(r,it))continue;
    const out=r.action===0||r.action===4||r.action===5;
    return{v:out&&NEVER_HIDDEN(it)?1:r.action,col:r.colour,rule:r.name};
  }
  return{v:1,col:null,rule:""};
}
/* every sample drop under every preset: {id:{rules:number, drops:[verdict]}} */
export function sceneVerdicts(){
  return Object.fromEntries(EZ_PRE_IDS.map(id=>{const rules=easyGen(ezPreset(id,ezDef())).rules;return[id,{rules:rules.length,drops:DROPS.drops.map(d=>verdict(rules,d.item))}];}));
}

/* host: empty element. onPick(id): the person chose a strictness. */
export function mountScene(host,{onPick,esc}){
  const V=sceneVerdicts();let cur="endgame",hov=-1;
  host.className="stage";host.setAttribute("role","group");host.setAttribute("aria-label","Loot preview");
  host.innerHTML=`<div class="st-head"><div><h2 id="h-start" class="st-title">See your loot before you play</h2><p>Pick a strictness. The drops on the ground react.</p></div>
    <div class="st-stats"><span class="st-chip"><b data-st="show"></b> <span>sample drops shown</span></span><span class="st-chip"><b data-st="beam"></b> <span>beams</span></span><span class="st-chip"><b data-st="rules"></b> <span>rules</span></span><button type="button" class="st-chip st-ghost" aria-pressed="false">Show hidden</button></div></div>
    <div class="st-drops">${DROPS.drops.map((d,i)=>`<div class="st-it" data-i="${i}" style="${at(d)}"><span class="st-beam" aria-hidden="true"></span>${artOf(d.item)?`<img class="st-art" src="${artOf(d.item)}" alt="" width="56" height="56">`:""}<button type="button" class="lbl glbl g-${glyphOf(d.item)}" data-noi18n></button></div>`).join("")}</div>
    <div class="st-tip" hidden></div>
    <div class="st-picks" role="group" aria-label="Strictness">${EZ_PRE_IDS.map((id,k)=>`<button type="button" class="st-pick" data-pre="${id}" aria-pressed="false"><span class="st-n"><span>${esc(EZ_PRESETS[id].name)}</span><span class="st-pips" aria-hidden="true">${EZ_PRE_IDS.map((x,j)=>`<i class="${j<=k?"on":""}"></i>`).join("")}</span></span><small>${esc(EZ_PRESETS[id].short)}</small></button>`).join("")}</div>`;
  const els=[...host.querySelectorAll(".st-it")],tipEl=host.querySelector(".st-tip"),ghost=host.querySelector(".st-ghost");
  const stat=k=>host.querySelector(`[data-st="${k}"]`);
  function tip(){
    if(hov<0){tipEl.hidden=true;return;}
    const it=DROPS.drops[hov].item,o=V[cur].drops[hov],el=els[hov];
    tipEl.innerHTML=`<b data-noi18n style="color:${el.style.getPropertyValue("--lt")}">${esc(dItemName(it))}</b><small>item level ${+it.lvl}</small>${it.mods.length?`<ul data-noi18n>${it.mods.map(m=>`<li>T${m.tier} ${esc(dl(m.lineLabel))}</li>`).join("")}</ul>`:""}<div class="st-why"><b>${ACT[o.v]}</b> · <span>${esc(EZ_PRESETS[cur].name)}</span><br>${o.rule?`<span data-noi18n>${esc(o.rule)}</span>`:"<span>No rule matches, the game shows it.</span>"}</div>`;
    tipEl.hidden=false;
    const r=el.querySelector(".lbl").getBoundingClientRect(),b=host.getBoundingClientRect();
    let x=r.right-b.left+14;if(x+tipEl.offsetWidth>b.width-10)x=r.left-b.left-tipEl.offsetWidth-14;
    tipEl.style.left=Math.max(10,x)+"px";tipEl.style.top=Math.max(10,Math.min(b.height-tipEl.offsetHeight-10,r.top-b.top-30))+"px";
  }
  function set(id){
    cur=id;let show=0,beam=0;
    V[id].drops.forEach((o,i)=>{const it=DROPS.drops[i].item,el=els[i],col=o.v===2||o.v===3?o.col:null,own=o.v===3?lookOf(it.rar,col)[0]:o.v===1||o.v===2?beamOf(it.rar):"";
      el.dataset.v=o.v;el.dataset.r=it.rar;el.dataset.beam=o.v===3?"filter":own?"own":"";el.style.cssText=`${at(DROPS.drops[i])};${lookVars(it.rar,col)};--beam:${own||"transparent"}`;
      if(o.v>0&&o.v<4)show++;if(o.v===3)beam++;});
    stat("show").textContent=show+" / "+els.length;stat("beam").textContent=beam;stat("rules").textContent=V[id].rules;
    host.querySelectorAll(".st-pick").forEach(b=>b.setAttribute("aria-pressed",b.dataset.pre===id?"true":"false"));
    tip();
  }
  /* pointing at a strictness card previews it; a click keeps it */
  let chosen=cur;
  host.querySelectorAll(".st-pick").forEach(b=>{b.addEventListener("pointerenter",()=>set(b.dataset.pre));b.addEventListener("pointerleave",()=>set(chosen));});
  /* item names in the game language; called again after a language change */
  let named="";
  function names(){const n=els.map((el,i)=>dItemName(DROPS.drops[i].item));if(n.join("|")===named)return;named=n.join("|");els.forEach((el,i)=>{el.querySelector(".lbl").textContent=n[i];});tip();}
  host.addEventListener("click",e=>{
    const b=e.target.closest(".st-pick");
    if(b){chosen=b.dataset.pre;set(chosen);onPick(chosen);}
    else if(e.target.closest(".st-ghost"))ghost.setAttribute("aria-pressed",host.classList.toggle("ghosts")?"true":"false");
  });
  els.forEach((el,i)=>{const l=el.querySelector(".lbl"),on=()=>{hov=i;tip();},off=()=>{hov=-1;tip();};
    el.addEventListener("pointerenter",on);el.addEventListener("pointerleave",off);l.addEventListener("focus",on);l.addEventListener("blur",off);});
  names();set(cur);
  return{names};
}
