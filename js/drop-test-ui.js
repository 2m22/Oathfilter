/* Drop Test: sample drops, map, log, stages, and the same view as a dialog over Quick Setup. */
import {mountDropEdit} from "./drop-edit.js";
import {stats} from "./stats.js";
import {COPY,EZ,F,MAX_RULES,REV,colOf,dItemName,evalC,ezLinked,genItem,ilvlRL,mapMean,mapSizes,mval,simRules} from "./filter-engine.js";
import {artOf,beamOf,glyphOf,lookOf,lookVars} from "./item-art.js";
import {li,$,$$,toast} from "./dom.js";
import {esc} from "./texts.js";
import {S,V} from "./page-state.js";
import {summary,isHl} from "./rule-text.js";
import {setView,fullRender} from "./page-flow.js";
import {icOpen,dcShowRule} from "./item-check-ui.js";

let timer=null;
/* Drop Test: a fold in the Editor (no tab of its own). Drops render while it is open. */
const dtOpen=()=>V.view==="edit"&&!!$("#dtFold")&&$("#dtFold").open;
function openDropTest(target){stats.area("droptest");if(V.view!=="edit")setView("edit");const f=$("#dtFold");if(f&&!f.open)f.open=true;renderDrops();icOpen();const t=$(target||"#dtFold");if(t)t.scrollIntoView({block:"start",behavior:"smooth"});}
const dtModal=on=>window.dtModal(on);

/* ---- test ---- */
/* random test flags are shown only when an active rule looks at them, and are marked as test flags */
let _uf=null,_ufr=-1;
function usedFlags(){
  if(_ufr===REV&&_uf)return _uf;const u=new Set();
  F.rules.forEach(r=>{if(!r.on)return;const m=k=>+mval(r,k)||0;
    if(r.type===13)u.add("core");if(r.type===15||m("s"))u.add("sock");if(r.type===16||m("g")||m("gx"))u.add("grade"),r.type===16&&u.add("truesworn");
    if(m("u"))u.add("unsworn");if(m("r"))u.add("chase");if(r.type===4)u.add("runebase");});
  _uf=u;_ufr=REV;return u;
}
let DROPR=[];
function dropHTML(it,e,anim){
  const hc=colOf(e.col)[2];
  const mods=it.label?it.label:it.mods.length?it.mods.map(m=>`${m.lineLabel||m.group} ${m.t0?"Riven":"T"+m.tier}`).join(" · "):it.rar==="U"?"fixed mods":"no mods";
  const uf=usedFlags(),fa=[];
  if(it.core&&uf.has("core"))fa.push("core-touched");if(it.sock&&uf.has("sock"))fa.push(it.sock+" sockets");if(it.kind!=="misc"&&it.grade&&uf.has("grade"))fa.push("base grade "+it.grade);
  if(it.unsworn&&uf.has("unsworn"))fa.push("unsworn");if(it.chase&&uf.has("chase"))fa.push("chase red");if(it.truesworn&&uf.has("truesworn"))fa.push("truesworn");if(it.runebase&&uf.has("runebase"))fa.push("rune base");
  const fl=fa.length?` · <span class="tf" title="Random test flags. Real drops may differ."><span>test flags:</span> ${fa.map(x=>`<span>${x}</span>`).join(", ")}</span>`:"";
  const WD=["hid it","showed it","highlighted it","highlighted it with a beam","sold it","salvaged it"];
  const rule=e.i>=0?`<span class="rn"><b>Rule #${e.i+1}</b>${(DROPR[e.i].name||"").trim()?` “${esc(DROPR[e.i].name.trim())}”`:""} <span>${e.guard?"matched, but the game never hides this item, so it is shown":WD[DROPR[e.i].action]}</span> · ${summary(DROPR[e.i]).split(" · ").map(x=>`<span>${esc(x)}</span>`).join(" · ")}</span>`:`<span class="rn">No matching rule, so it is shown normally</span>`;
  return `<li class="drop ${anim?"in":""}" data-r="${it.rar}" data-v="${e.v}" style="--hc:${hc};${lookVars(it.rar,isHl(e.v)?e.col:null)}"><span class="rar"></span><span class="art" aria-hidden="true">${artOf(it)?`<img src="${artOf(it)}" alt="" width="44" height="44" loading="lazy">`:""}</span>
   <div style="min-width:0"><button type="button" class="nm glbl g-${glyphOf(it)}" data-drop="${it.id}">${esc(dItemName(it))}</button><div class="meta">${it.cls?`<b class="gold-t">${esc(it.cls)}</b> · `:""}${it.kind==="misc"?"":`<span>item level ${it.lvl}</span> · `}<span>${esc(mods)}</span>${fl}</div>${rule}</div>
   <span class="vd" title="${e.guard?"never hidden":e.v===4?COPY.sell:e.v===5?COPY.salvage:""}">${e.guard?"SHOW*":["HIDE","SHOW","HIGHLIGHT","HIGHLIGHT + BEAM","SELL","SALVAGE"][e.v]}</span></li>`;
}
const sellRel=n=>n>0||DROPR.some(r=>r.on&&(r.action===4||r.action===5));
function renderSimNote(sr){
  const el=$("#simNote");if(!el)return;
  let m;
  if(sr.easy)m=ezLinked()?"Simulating: your active filter, which Quick Setup controls ("+sr.rules.length+" rules).":"Simulating: the Quick Setup preview ("+sr.rules.length+" rules), not applied to your active filter yet.";
  else if(sr.n>MAX_RULES)m="Simulating: your active filter ("+F.rules.length+" rules). The Quick Setup preview has "+sr.n+" rules, over the limit of "+MAX_RULES+", so it cannot be simulated.";
  else m="Simulating: your active filter ("+F.rules.length+" rule"+(F.rules.length===1?"":"s")+").";
  el.textContent=m;el.classList.toggle("easysim",!!sr.easy&&!ezLinked());
}
function renderDrops(animId){
  if(!sp.own)setStage(EZ.s.pre||"uber");
  const sr=simRules();DROPR=sr.rules;renderSimNote(sr);
  const t={all:S.items.length,hl:0,show:0,hide:0,sell:0},ev=S.items.map(it=>evalC(it));
  ev.forEach(e=>{if(e.v===0)t.hide++;else if(e.v===4||e.v===5)t.sell++;else if(isHl(e.v))t.hl++;else t.show++;});
  $("#drops").innerHTML=S.items.slice(0,LOG_SHOWN).map((it,k)=>dropHTML(it,ev[k],it.id===animId)).join("");
  /* hidden, sold and salvaged drops stay on the ground, faded and struck through, so they can be clicked and changed */
  const dps=S.items.slice(0,15).map((it,k)=>({it,e:ev[k]})).filter(o=>!S.hlOnly||isHl(o.e.v)).reverse().map(({it,e})=>{const col=isHl(e.v)?e.col:null,off=e.v===0||e.v>3,beam=e.v===3?lookOf(it.rar,col)[0]:off?"":beamOf(it.rar),art=artOf(it);
    return `<div class="dp${off?" off":""}" style="${lookVars(it.rar,col)}">${beam?`<span class="beam${e.v===3?"":" own"}" style="--c:${beam}"></span>`:""}${art?`<img class="dp-art" src="${art}" alt="" width="48" height="48">`:""}<button type="button" class="lbl glbl g-${glyphOf(it)}${off?" off":""}" data-drop="${it.id}">${esc(dItemName(it))}</button></div>`;}).join("");
  $("#scene").innerHTML=dps||`<p class="empty">${S.items.length?"No highlights or beams in the latest drops.":"Press “Drop 1”, “Drop 25” or a Quick spawn button."}</p>`;
  $("#sceneNote").hidden=S.items.length<=15;
  $$("#sceneMode button").forEach(b=>b.setAttribute("aria-pressed",(b.dataset.sm==="hl")===S.hlOnly));
  const n=t.all||1;
  $("#nAll").textContent=t.all;$("#nHl").textContent=t.hl;$("#nShow").textContent=t.show;$("#nHide").textContent=t.hide;$("#nSell").textContent=t.sell;$("#stSell").classList.toggle("zero",!t.sell);{const g=$("#guardNote");if(g)g.hidden=!ev.some(e=>e.guard);}{const sr=sellRel(t.sell);$("#stSell").hidden=!sr;$("#stats").classList.toggle("has-sell",sr);}
  renderHits(ev);
  $("#bHl").style.width=t.hl/n*100+"%";$("#bShow").style.width=t.show/n*100+"%";$("#bHide").style.width=t.hide/n*100+"%";$("#bSell").style.width=t.sell/n*100+"%";
}
/* how often each rule decided, over all samples in the log, and which rules never did */
function renderHits(ev){
  const box=$("#ruleHits");box.hidden=!ev.length;if(!ev.length)return;
  const hits=DROPR.map(()=>0);let none=0,beams=0;
  ev.forEach(e=>{if(e.v===3)beams++;if(e.i>=0)hits[e.i]++;else none++;});
  const label=r=>(r.name||"").trim()?`<span translate="no">${esc(r.name.trim())}</span>`:`<span>${summary(r)}</span>`;
  const rows=hits.map((n,i)=>({n,i})).filter(x=>x.n).sort((a,b)=>b.n-a.n||a.i-b.i);
  const idle=DROPR.map((r,i)=>({r,i})).filter(x=>x.r.on&&!hits[x.i]);
  $("#hitList").innerHTML=(none?`<li><span>No rule matched</span><b>${none}</b></li>`:"")+rows.map(({n,i})=>`<li><button type="button" class="linkbtn" data-hit="${i}">#${i+1}</button> ${label(DROPR[i])}<b>${n}</b></li>`).join("");
  $("#hitBeams").textContent=beams;
  $("#idleBox").hidden=!idle.length;$("#idleCount").textContent=idle.length;
  $("#idleList").innerHTML=idle.map(({i})=>`<button type="button" class="linkbtn" data-hit="${i}" title="${esc((DROPR[i].name||"").trim())}">#${i+1}</button>`).join(" ");
}
const dropEdit=mountDropEdit($("#dropDlg"),{
  item:id=>S.items.find(x=>String(x.id)===id),
  /* the rule that decided, as it is now; null rules = the Quick Setup preview, which cannot be edited here */
  result:it=>{const sr=simRules(),e=evalC(it);return{e,rule:e.i>=0?sr.rules[e.i]:null,preview:sr.easy};},
  changed:()=>{F.preset="-1";fullRender();},openRule:id=>dcShowRule(id),esc,li,summary,name:dItemName});
/* Drop settings of the sliders. Drop 1 / 25 / Auto-drop roll with the real weights; item level "auto" follows the depth (ilvlRL in js/drop-sim.js). rl past 200 is Riven Tier rl - 200. map: "" normal, core, gnome. hero: whose weapons drop more often */
const sp={n:3,sz:1,c:1,lv:0,rl:200,map:"",hero:"",own:false};
const LOG_SHOWN=60,LOG_KEPT=1000;
/* item level (0 = follows the Rupture Level) and Rupture Level per stage of the game; the numbers are our choice, not a game rule (RL 40 drops item level 40, RL 120 item level 76, RL 200 item level 84). Until the person picks one, the stage follows the Quick Setup strictness. */
const STAGES={leveling:{lv:0,rl:40},endgame:{lv:0,rl:120},uber:{lv:0,rl:200}};
function sliderText(){$("#oN").textContent=sp.n;$("#oI").textContent=sp.sz;$("#oC").textContent=sp.c;$("#oL").textContent=sp.lv||"auto ("+ilvlRL(sp.rl)+")";$("#oR").textContent=sp.rl>200?"RT "+(sp.rl-200):sp.rl;$("#qVal").textContent="Rare valuable "+sp.n+"×T1";$("#qIdol").textContent="Idol size "+sp.sz;
  $$("#stageSeg button").forEach(b=>{const s=STAGES[b.dataset.stage];b.setAttribute("aria-pressed",s.lv===sp.lv&&s.rl===sp.rl);});
  $$("#mapSeg button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.map===sp.map));}
function setStage(id){const s=STAGES[id];if(!s)return;sp.lv=s.lv;sp.rl=s.rl;$("#sL").value=s.lv;$("#sR").value=s.rl;sliderText();}
const realDrop=()=>({real:true,lvl:sp.lv,rl:sp.rl,map:sp.map,hero:sp.hero});
function addDrops(n,f){let last=null;for(let k=0;k<n;k++){last=genItem(f||realDrop());const sl=(S.slot=(S.slot||0)+1)*7%15;last.x=10+(sl%5)*20+(Math.random()*6-3);last.y=6+Math.floor(sl/5)*30+(Math.random()*6-3);S.items.unshift(last);}S.items=S.items.slice(0,LOG_KEPT);renderDrops(n===1?last.id:null);}

/* One map: how many items fall comes from the logged maps (js/drop-sim.js, MAPS). */
function openMap(){
  const core=sp.map==="core",sizes=mapSizes(sp.rl,core),n=sizes[Math.floor(Math.random()*sizes.length)];
  addDrops(n);
  const ev=S.items.slice(0,n).map(it=>evalC(it)),beams=ev.filter(e=>e.v===3).length,hidden=ev.filter(e=>e.v===0).length;
  /* the average comes from 100 maps' worth of extra samples that do not enter the log */
  const avg=mapMean(sp.rl,core);let b=0;const N=Math.round(avg*100);for(let k=0;k<N;k++)if(evalC(genItem(realDrop())).v===3)b++;
  const el=$("#mapNote");el.hidden=false;
  el.innerHTML=`<span>Drops on this map</span>: <b>${n}</b> · <span>Beams</span>: <b>${beams}</b> · <span>Hidden</span>: <b>${hidden}</b> · <span>Beams per map on average</span>: <b>${(b/100).toFixed(1)}</b>`;
}

/* page parts of this file: called once by app.js, in the order set there */
export function initDropTest(){
/* #4: the Drop Test & screenshot check as a dialog over the Setup Wizard. It is the same fold (same controls, same state), only shown as an overlay; closing restores the fold and the wizard step. */
{let opener=null,was=false;
  const FOC="button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex='-1'])";
  const onKey=e=>{const f=$("#dtFold");if(!f||!f.classList.contains("dtmodal")||$("#dropDlg").open)return;
    if(e.key==="Escape"){e.preventDefault();e.stopPropagation();dtModal(false);return;}
    if(e.key==="Tab"){const l=[...f.querySelectorAll(FOC)].filter(x=>x.offsetParent!==null);if(!l.length)return;const a=document.activeElement;
      if(e.shiftKey&&(a===l[0]||!f.contains(a))){e.preventDefault();l[l.length-1].focus();}else if(!e.shiftKey&&(a===l[l.length-1]||!f.contains(a))){e.preventDefault();l[0].focus();}}};
  window.dtModal=function dtModal(on){const f=$("#dtFold");if(!f)return;let bk=$("#dtBack");
    if(on){stats.area("droptest");if(f.classList.contains("dtmodal"))return;opener=document.activeElement;was=f.open;
      if(!bk){bk=document.createElement("div");bk.id="dtBack";bk.addEventListener("mousedown",()=>dtModal(false));f.before(bk);}
      f.open=true;f.classList.add("dtmodal");f.setAttribute("role","dialog");f.setAttribute("aria-modal","true");f.setAttribute("aria-label","Drop Tester & screenshot check");bk.hidden=false;document.body.classList.add("dtlock");
      document.addEventListener("keydown",onKey,true);renderDrops();const c=$("#dtClose");if(c)c.focus();}
    else{if(!f.classList.contains("dtmodal"))return;f.classList.remove("dtmodal");f.removeAttribute("role");f.removeAttribute("aria-modal");f.removeAttribute("aria-label");f.open=was;if(bk)bk.hidden=true;document.body.classList.remove("dtlock");
      document.removeEventListener("keydown",onKey,true);const b=opener;if(b&&b.focus&&document.contains(b))b.focus({preventScroll:true});}};}
{const c=$("#dtClose");if(c)c.onclick=()=>dtModal(false);}
$("#ruleHits").addEventListener("click",e=>{const b=e.target.closest("[data-hit]");if(!b)return;const sr=simRules(),r=sr.rules[+b.dataset.hit];if(!r)return;
  if(sr.easy)toast("These rules come from Quick Setup. Change them there.");else dcShowRule(r.id);});
(function(){
  const upd=sliderText;
  $("#sN").oninput=e=>{sp.n=+e.target.value;upd();};$("#sI").oninput=e=>{sp.sz=+e.target.value;upd();};$("#sC").oninput=e=>{sp.c=+e.target.value;upd();};$("#sL").oninput=e=>{sp.own=true;sp.lv=+e.target.value;upd();};$("#sR").oninput=e=>{sp.own=true;sp.rl=+e.target.value;upd();};
  $("#stageSeg").addEventListener("click",e=>{const b=e.target.closest("[data-stage]");if(b){sp.own=true;setStage(b.dataset.stage);}});
  $("#mapSeg").addEventListener("click",e=>{const b=e.target.closest("[data-map]");if(b){sp.map=b.dataset.map;upd();}});$("#sH").onchange=e=>{sp.hero=e.target.value;};
  $("#qs").addEventListener("click",e=>{const b=e.target.closest("[data-q]");if(b)addDrops(sp.c,{cls:b.dataset.q,n:sp.n,size:sp.sz,lvl:sp.lv,rl:sp.rl,hero:sp.hero});});
})();
$("#roll1").onclick=()=>addDrops(1);$("#roll25").onclick=()=>addDrops(25);$("#roll1000").onclick=()=>{addDrops(1000);$("#ruleHits").open=true;};$("#rollMap").onclick=openMap;$("#clear").onclick=()=>{S.items=[];$("#mapNote").hidden=true;renderDrops();};
$("#auto").onclick=()=>{const b=$("#auto");if(timer){clearInterval(timer);timer=null;b.textContent="Auto-drop: off";b.setAttribute("aria-pressed","false");}else{timer=setInterval(()=>{if(!document.hidden&&dtOpen())addDrops(1);},1100);b.textContent="Auto-drop: on";b.setAttribute("aria-pressed","true");}};
}

export {dtOpen,openDropTest,dtModal,renderDrops,dropEdit};
