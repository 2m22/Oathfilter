/* Loot view (third mode next to Easy and Advanced): pick an item type, sort its affixes into Beam / Highlight / Show. The rules come from loot.js, this file only draws and listens. */
import {affixPool} from "./affix-pool.js";
import {LANES,LOOT_CATS,colourType,laneRule,lootCount,plainType,putAffix,restRule,setColour,setLaneTier,setRest,testRunes} from "./loot.js";
import {COLL,LINEN} from "./catalog.js";
import {MAXL} from "./config.js";
import {COLOURS,COPY,colOf,mlist,mval,nameOf} from "./rule-format.js";
import {cutLine} from "./ergo.js";
import {dItemName,dl} from "./display-lang.js";
import {NEVER_HIDDEN,genItem,matches,typeMatch} from "./filter-engine.js";

const TIERS=[["","Any tier"],["1","T1 lines"],["2","T2 or better"],["3","T3 or better"],["4","T4 or better"],["5","T5 or better"],["6","Riven Lines"]];
const EMPTY={beam:"The best of the best",hl:"Worth a look",show:"Keep visible"};
const ACT=["Hide","Show","Highlight","Beam","Sell","Salvage"];
const PLAIN="#d9d2c0",PER_TYPE=5000;
const pre=x=>x.pre===3?3:x.pre;

/* o: rules() the live rule list, changed(removedOrAdded) after an edit, openRule(id) opens a rule in Advanced, tx, esc, li, toast, summary(rule) */
export function mountLoot(host,o){
  const {esc,li,tx}=o,st={t:10,lane:"hl",q:"",col:{}};
  let drops=null,timer=0,drag=null;
  /* short chip texts ("maximum Life" for "+X to maximum Life"), English only; the full text stays where two affixes of the type would read the same */
  const labels=new Map();
  function label(t,id){
    const full=LINEN[id]||id,shown=dl(full);if(shown!==full)return shown;
    let m=labels.get(t);if(!m){const n={};m=new Map();affixPool(t).forEach(x=>{const c=cutLine(x.text);n[c]=(n[c]||0)+1;});affixPool(t).forEach(x=>{const c=cutLine(x.text);m.set(x.text,n[c]>1?x.text:c);});labels.set(t,m);}
    return m.get(full)||full;
  }
  const note=x=>x.sizes.length?tx("size {list}",{list:x.sizes.join(", ")}):x.only.length?tx("only on {list}",{list:x.only.map(s=>tx(s)).join(", ")}):x.not.length?tx("not on {list}",{list:x.not.map(s=>tx(s)).join(", ")}):"";
  const chip=(id,from,n)=>`<button type="button" class="lt-af" draggable="true" data-ltaf="${esc(id)}" data-from="${from}" title="${esc(dl(LINEN[id]||id))}"><span>${esc(label(st.t,id))}</span>${n?`<small>${esc(n)}</small>`:""}${from?li("x"):""}</button>`;
  const byLabel=(a,b)=>COLL.compare(label(st.t,a.id),label(st.t,b.id));

  /* colours of one row; without a rule yet the choice waits in st.col until the rule is made */
  const picked=(k,d)=>{const r=LANES.some(l=>l[0]===k)?laneRule(o.rules(),st.t,k):restRule(o.rules(),st.t,k);return r?r.colour:st.col[st.t+k]??d;};
  const swatches=(k,d,name)=>{const v=picked(k,d);return `<div class="lt-sw" role="group" aria-label="Highlight colour">${COLOURS.map(c=>`<button type="button" class="swc" style="--c:${c[2]}" id="lt-c-${k}-${c[0]}" data-ltcol="${k}" data-v="${c[0]}" aria-pressed="${v===c[0]}" aria-label="${c[1]}" title="${c[1]}"></button>`).join("")}</div>`;};
  function laneHtml(l){
    const r=laneRule(o.rules(),st.t,l[0]),pool=affixPool(st.t),c=l[0]==="show"?PLAIN:colOf(picked(l[0],l[3]))[2];
    const items=r?mlist(r,"a").map(id=>pool.find(x=>x.text===LINEN[id])?Object.assign({},pool.find(x=>x.text===LINEN[id]),{id}):{id,pre:0}):[];
    const group=(k,name)=>{const g=items.filter(x=>pre(x)===k).sort(byLabel);return g.length?`<div class="lt-grp"><span class="lt-gn">${name}</span>${g.map(x=>chip(x.id,l[0],"")).join("")}</div>`:"";};
    return `<div class="lt-lane" data-ltlane="${l[0]}" style="--c:${c}"><button type="button" class="lt-pick" id="lt-pick-${l[0]}" data-ltpick="${l[0]}" aria-pressed="${st.lane===l[0]}">${l[1]}</button>
      <div class="lt-drop">${items.length?group(1,"Prefixes")+group(2,"Suffixes")+group(3,"Prefix or suffix")+group(0,""):`<span class="hint">${EMPTY[l[0]]}</span>`}</div>
      <div class="lt-side">${r?`<div class="lt-tr"><span class="hint">${mlist(r,"a").length} / ${MAXL.a}</span><div class="selwrap"><select id="lt-tier-${l[0]}" data-lttier="${l[0]}" aria-label="Tier">${TIERS.map(([v,n])=>`<option value="${v}"${v===mval(r,"t")?" selected":""}>${n}</option>`).join("")}</select></div></div>`:""}${l[0]==="show"?"":swatches(l[0],l[3],l[1])}</div></div>`;
  }
  function poolHtml(){
    const taken=new Set(LANES.flatMap(l=>{const r=laneRule(o.rules(),st.t,l[0]);return r?mlist(r,"a").map(id=>LINEN[id]):[];}));
    const w=st.q.toLowerCase().split(/\s+/).filter(Boolean),hay=x=>(x.text+" "+dl(x.text)).toLowerCase();
    const list=affixPool(st.t).filter(x=>!taken.has(x.text)&&w.every(y=>hay(x).includes(y))).sort(byLabel);
    const group=(name,l,n)=>l.length?`<div class="lt-col"><h4 class="subtitle"><span>${name}</span> <span class="lt-n">${l.length}</span></h4><div class="lt-chips">${l.map(x=>chip(x.id,"",n?note(x):"")).join("")}</div></div>`:"";
    const norm=list.filter(x=>!x.grand);
    return list.length?`<div class="lt-cols">${group("Prefixes",norm.filter(x=>x.pre===1),1)}${group("Suffixes",norm.filter(x=>x.pre===2),1)}</div>${group("Prefix or suffix",norm.filter(x=>x.pre===3),1)}${group("Grand Idols only",list.filter(x=>x.grand),0)}`:`<p class="hint">No affixes found.</p>`;
  }
  function restHtml(k,name){
    const r=restRule(o.rules(),st.t,k),cur=r?String(r.action):"";
    const opts=[["","Use my general rules"],["1","Show"],["2","Highlight"],["3","Beam"],["0","Hide"]];
    if(!opts.some(x=>x[0]===cur))opts.push([cur,ACT[cur]||cur]);
    return `<div class="lt-rest"><b>${name}</b><div class="seg" role="group" aria-label="${name}">${opts.map(([v,n])=>`<button type="button" id="lt-${k}-${v}" data-ltrest="${k}" data-v="${v}" aria-pressed="${v===cur}">${n}</button>`).join("")}</div>${cur==="2"||cur==="3"?swatches(k,4,name):""}</div>`;
  }
  function judge(it){
    const R=o.rules();
    for(let i=0;i<R.length;i++){const r=R[i];if(!r.on||!matches(r,it))continue;const hide=r.action===0||r.action>3;return{i,v:hide&&NEVER_HIDDEN(it)?1:hide?0:r.action,c:colOf(r.colour)[2]};}
    return{i:-1,v:1,c:PLAIN};
  }
  function seenHtml(){
    const t=st.t;
    if(!drops)return `<p class="hint">Making test drops…</p>`;
    const its=t===17?[{kind:"misc",gem:true,name:"Skill Gem",rar:"X",lvl:1,mods:[],sub:"",sock:0,grade:0,req:1}]:drops.filter(it=>typeMatch(t,it));
    if(!its.length)return `<p class="hint">No test drops: the game gives this type no drop chance.</p>`;
    const n=[0,0,0],by=new Map(),show=[[],[],[]],lim=[6,3,3];
    its.forEach(it=>{const j=judge(it),k=j.v>1?0:j.v===1?1:2;n[k]++;by.set(j.i,(by.get(j.i)||0)+1);if(show[k].length<lim[k])show[k].push([it,j]);});
    const R=o.rules(),pc=x=>Math.round(x/Math.max(1,its.length)*100)+"%";
    return `<p class="lt-big">${esc(tx("{a} highlighted, {b} shown, {c} hidden of {n} test drops",{a:pc(n[0]),b:pc(n[1]),c:pc(n[2]),n:its.length}))}</p>
      ${t===33?`<p class="hint">How often each rune drops is a guess. Not tested in the game yet: whether it filters Dwarven Runes by affix.</p>`:""}
      <div class="lt-ground">${show.flat().map(([it,j])=>`<span class="lbl${j.v===3?" lt-beam":""}${j.v===0?" lt-hid":""}" style="--c:${j.v>1?j.c:PLAIN}" title="${esc((it.mods||[]).map(m=>dl(m.lineLabel||m.group)+" (T"+m.tier+")").join("\n"))}">${esc(dItemName(it))}</span>`).join("")}</div>
      <details class="lt-why"><summary>Which rules decide here?</summary>${[...by].sort((a,b)=>b[1]-a[1]).map(([i,c])=>i<0?`<div class="lt-wr"><span>no rule, so shown</span><span class="hint">${c}</span></div>`:`<div class="lt-wr"><button type="button" class="btn" data-ltrule="${R[i].id}">#${i+1} ${esc(R[i].name||o.summary(R[i]))}</button><span class="hint">${c}</span></div>`).join("")}</details>`;
  }
  /* affix rows made before these two types lost them keep working; they stay reachable in Advanced */
  function olderRows(t){
    const R=o.rules(),l=LANES.map(x=>laneRule(R,t,x[0])).filter(Boolean);
    return l.length?`<p class="hint">Affix rules for this type still apply:</p><div class="lt-chips">${l.map(r=>`<button type="button" class="btn" data-ltrule="${r.id}">#${R.indexOf(r)+1} ${esc(r.name||o.summary(r))}</button>`).join("")}</div>`:"";
  }
  function draw(){
    const a=document.activeElement,id=a&&host.contains(a)?a.id:"",pos=id==="lt-q"?a.selectionStart:null,det=host.querySelector(".lt-why"),open=det&&det.open,t=st.t,R=o.rules(),scr=host.querySelector(".lt-pool"),top=scr?scr.scrollTop:0;
    host.innerHTML=`<nav class="lt-types plate" aria-label="Item type">${LOOT_CATS.map(([n,l])=>`<div class="lt-cat"><h3 class="subtitle">${n}</h3>${l.map(c=>{const k=lootCount(R,c);return `<button type="button" id="lt-t-${c}" data-lttype="${c}" aria-current="${c===t}"><span>${esc(nameOf("type",c))}</span>${k?`<small>${k}</small>`:""}</button>`;}).join("")}</div>`).join("")}</nav>
    <div class="lt-sel selwrap"><select id="lt-type" aria-label="Item type">${LOOT_CATS.map(([n,l])=>`<optgroup label="${n}">${l.map(c=>{const k=lootCount(R,c);return `<option value="${c}"${c===t?" selected":""}>${esc(nameOf("type",c))}${k?` (${k})`:""}</option>`;}).join("")}</optgroup>`).join("")}</select></div>
    <section class="lt-main plate" aria-labelledby="h-loot"><div class="lt-head"><h2 id="h-loot">${esc(nameOf("type",t))}</h2><button type="button" class="btn" id="lt-undo"${o.canUndo()?"":" disabled"}>Undo</button></div>
      ${colourType(t)?olderRows(t):plainType(t)?"":`<p class="hint">Drag an affix into a row. Or choose a row and click affixes.</p><div class="lt-lanes">${LANES.map(laneHtml).join("")}</div>
      <div class="lt-pool" data-ltlane=""><input class="field" id="lt-q" type="search" placeholder="Search affixes" aria-label="Search affixes" value="${esc(st.q)}" autocomplete="off">${poolHtml()}</div>`}
      <h3 class="coltitle lt-h">${colourType(t)?"Look":"Everything else"}</h3>${colourType(t)?`<p class="hint">Highlight and Beam go above your other rules.</p>`:""}${plainType(t)||colourType(t)?restHtml("rest","All of them"):[14,33].includes(t)?restHtml("rest","The others"):restHtml("rest","Other rares")+restHtml("low","Normal and magic")}
      <h3 class="coltitle lt-h">What you would see</h3><div id="lt-seen">${seenHtml()}</div></section>`;
    if(open)host.querySelector(".lt-why").open=true;
    if(top&&host.querySelector(".lt-pool"))host.querySelector(".lt-pool").scrollTop=top;
    if(id){const e=document.getElementById(id);if(e){e.focus({preventScroll:true});if(pos!==null)e.setSelectionRange(pos,pos);}}
    if(!drops&&!timer)timer=setTimeout(()=>{timer=0;drops=Array.from({length:PER_TYPE},(_,i)=>genItem({real:true,rl:200,map:i%2?"core":""})).filter(x=>x.kind!=="rune").concat(/** @type {any} */(testRunes(200)));const s=host.querySelector("#lt-seen");if(s)s.innerHTML=seenHtml();},30);
  }
  const NOTE={full:()=>o.toast(tx("This row is full. The game allows {n} affixes in one rule.",{n:MAXL.a}),true),limit:()=>o.toast(COPY.limit,true),off:()=>o.toast("Your own rule is switched off, not deleted. You find it in Rule Editor.")};
  const done=res=>{if(res!=="full"&&res!=="limit")o.changed();if(NOTE[res])NOTE[res]();};
  const put=(id,to)=>done(putAffix(o.rules(),st.t,id,to,st.col[st.t+to]));
  const setType=t=>{st.t=t;st.q="";const s=host.querySelector(".lt-pool");if(s)s.scrollTop=0;draw();};
  host.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;const d=b.dataset;
    if(d.lttype)setType(+d.lttype);
    else if(d.ltpick){st.lane=d.ltpick;draw();}
    else if(d.ltaf){put(d.ltaf,d.from?"":st.lane);if(!host.contains(document.activeElement)){const q=host.querySelector(d.from?"#lt-pick-"+d.from:"#lt-q");if(q)q.focus({preventScroll:true});}}
    else if(d.ltrest)done(setRest(o.rules(),st.t,d.ltrest,d.v));
    else if(d.ltcol){const k=d.ltcol;st.col[st.t+k]=+d.v;const has=LANES.some(l=>l[0]===k)?laneRule(o.rules(),st.t,k):restRule(o.rules(),st.t,k);if(has){setColour(o.rules(),st.t,k,d.v);o.changed();}else draw();}
    else if(d.ltrule)o.openRule(d.ltrule);
    else if(b.id==="lt-undo")o.undo();
  });
  host.addEventListener("change",e=>{if(e.target.id==="lt-type"){setType(+e.target.value);return;}const k=e.target.dataset.lttier;if(k){setLaneTier(o.rules(),st.t,k,e.target.value);o.changed();}});
  host.addEventListener("input",e=>{if(e.target.id==="lt-q"){st.q=e.target.value;draw();}});
  const mark=x=>host.querySelectorAll(".lt-in").forEach(y=>{if(y!==x)y.classList.remove("lt-in");});
  host.addEventListener("dragstart",e=>{const x=e.target.closest&&e.target.closest("[data-ltaf]");if(!x)return;drag={id:x.dataset.ltaf,from:x.dataset.from};e.dataTransfer.setData("text/plain",drag.id);e.dataTransfer.effectAllowed="move";});
  host.addEventListener("dragover",e=>{const x=drag&&e.target.closest("[data-ltlane]");mark(x);if(x){e.preventDefault();x.classList.add("lt-in");}});
  host.addEventListener("drop",e=>{const x=drag&&e.target.closest("[data-ltlane]");if(!x)return;e.preventDefault();const a=drag;drag=null;mark(null);if(x.dataset.ltlane!==a.from)put(a.id,x.dataset.ltlane);});
  host.addEventListener("dragend",()=>{drag=null;mark(null);});
  return{draw};
}
