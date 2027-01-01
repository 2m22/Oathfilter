/* The rule list: rows, sections, groups, search hits, and the badge of the rule check. */
import {covers} from "./modules.js";
import {TAG_SHOW_MAX} from "./config.js";
import {SECTION_NAMES,ruleIssues,coverKind,sectionsOf,SECTION_COLOUR_KINDS,sectionColour,ruleGroups,ruleLists,cutLines} from "./ergo.js";
import {ALPHA,COLOURS,F,MAX_RULES,colOf,mlist} from "./filter-engine.js";
import {rowSortable} from "./rule-drag-ui.js";
import {li,$} from "./dom.js";
import {esc} from "./texts.js";
import {S,V} from "./page-state.js";
import {summary,actWord,isHl,badges,LIST_EN,listNames} from "./rule-text.js";
import {groundHTML} from "./rule-look.js";
import {renderEditor} from "./rule-edit-ui.js";
import {icRefresh} from "./item-check-ui.js";

function shadowOf(i){for(let k=0;k<i;k++)if(covers(F.rules[k],F.rules[i]))return k;return -1;}
function visibleRules(){const q=V.q.trim().toLowerCase();return F.rules.map((r,i)=>[r,i]).filter(([r])=>{
  if(V.act&&!r.on)return false;
  if(V.filter==="hide"&&r.action!==0)return false;if(V.filter==="show"&&r.action!==1)return false;if(V.filter==="mark"&&!isHl(r.action))return false;if(V.filter==="sell"&&r.action!==4)return false;
  if(q){const h=(summary(r)+" "+actWord(r.action)+" "+(r.name||"")+" "+ruleLists(r).map(l=>listNames(l).concat(l.ids.map(id=>LIST_EN[l.k][id]||id)).join(" ")).join(" ")).toLowerCase();if(!q.split(/\s+/).every(w=>h.includes(w)))return false;}return true;});}
const markHit=(t,w)=>{const i=w.length?t.toLowerCase().indexOf(w[0]):-1;return i<0?esc(t):esc(t.slice(0,i))+"<mark>"+esc(t.slice(i,i+w[0].length))+"</mark>"+esc(t.slice(i+w[0].length));};
/* "any of Life, Fire Resistance, Cold Resistance +9 more": the first names of every longer list, search hits first */
function rowLists(r){
  const w=V.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return ruleLists(r).filter(l=>l.ids.length>1).map(l=>{
    const full=[...new Set(listNames(l))].sort((x,y)=>ALPHA([0,x],[0,y])),short=l.k==="a"||l.k==="na"?cutLines(full):full,hits=t=>w.filter(x=>t.toLowerCase().includes(x));
    const all=full.map((t,i)=>({t:short[i],h:hits(t)})).sort((x,y)=>y.h.length-x.h.length),n=Math.max(3,Math.min(6,all.filter(x=>x.h.length).length)),more=all.length-n,top=all[0].h.length;
    return `<span class="rlist"><i>${esc(l.mode)} of</i> <span class="rln" data-noi18n title="${esc(full.join("\n"))}">${all.slice(0,n).map(x=>markHit(x.t,x.h.length===top?x.h:[])).join(", ")}</span>${more>0?` <i>+${more} more</i>`:""}</span>`;}).join("");
}
function renderRows(){renderRowsRaw();}
function rowBadges(r){const t=document.createElement("template");t.innerHTML=badges(r);const all=[...t.content.children];
  return all.slice(0,TAG_SHOW_MAX).map(x=>x.outerHTML).join("")+(all.length>TAG_SHOW_MAX?`<span class="b any">+${all.length-TAG_SHOW_MAX} more</span>`:"");}
/* beam rules that a weaker rule above takes drops from: rule id -> the id of that rule (filled by chkBadge, shown in the row) */
let DIM=new Map();
function dimHTML(r,i){const k=DIM.has(r.id)?F.rules.findIndex(x=>x.id===DIM.get(r.id)):-1;
  return k>=0&&k<i?`<div class="rhint"><span>Rule ${k+1} catches these first</span><button type="button" class="btn" data-rup="${r.id}">Move above rule ${k+1}</button></div>`:"";}
function rowHTML(r,i,free,hidden){
  const sh=shadowOf(i),AC=["hide","show","highlight","beam","sell","salvage"][r.action]||"show",hex=colOf(r.colour)[2],hl=isHl(r.action),open=S.open&&r.id===S.cur,nm=(r.name||"").trim(),n=i+1;
  const warn=sh>=0?(()=>{const k=coverKind(F.rules[sh],r),N=sh+1;return `<span class="shadow ${k==="opposite"?"conf":""}" title="Rule ${N} is active, comes first and matches at least these items, so this rule may never apply. ${k==="same"?"Both do the same, so this rule is redundant.":k==="similar"?"Both have a similar result, only the look or the kind of hiding differs.":"The two rules do different things, so this one is probably not working as you intend."} Check the order.">${k==="same"?"Redundant: rule "+N+" does the same":k==="similar"?"Covered by rule "+N+" (similar result)":"Overridden by rule "+N+" (different action)"}</span>`;})():"";
  return `<div class="rc ${r.id===S.cur?"sel":""} ${open?"open":""} ${r.on?"":"off"}" data-rid="${r.id}" ${hidden?"hidden":""}>
   <span class="grip" ${free?`title="Drag to reorder (Alt+Shift+Up or Down)"`:`title="Reordering is off in this view"`} aria-hidden="true">${li("grip-vertical")}</span>
   <span class="nb">#${n}</span>
   <button type="button" class="pickb" data-pick="${r.id}" aria-expanded="${open}" aria-label="Edit rule ${n}${nm?" ("+esc(nm)+")":""}: ${esc(summary(r))}">${groundHTML(r)}<span class="conds">${nm?`<span class="rname">${esc(nm)}</span>`:""}<span class="bd">${rowBadges(r)}</span>${rowLists(r)}${warn}</span></button>
   <span class="qa"><span class="action-badge action-badge--${r.on?AC:"off"}">${r.on?actWord(r.action):"Off"}</span>${hl?`<button type="button" class="qb qcol" data-qcol="${r.id}" aria-expanded="${S.pal===r.id}" aria-label="Rule ${n}: highlight colour ${colOf(r.colour)[1]}" title="Highlight colour: ${colOf(r.colour)[1]}"><span class="color-dot" style="background:${hex}"></span></button><button type="button" class="qb qbeam" data-qbeam="${r.id}" aria-pressed="${r.action===3}" aria-label="Rule ${n}: light beam" title="Light beam">${li("sparkles")}</button>`:`<span class="qb gap"></span><span class="qb gap"></span>`}<input class="sw sm" type="checkbox" data-on="${r.id}" ${r.on?"checked":""} aria-label="Rule ${n} active"><span class="rchev" aria-hidden="true">${li("chevron-right")}</span></span>
   ${hl&&S.pal===r.id?`<div class="qpal" role="group" aria-label="Highlight colour">${COLOURS.map(c=>`<button type="button" class="swc" style="--c:${c[2]}" data-qset="${r.id},${c[0]}" aria-pressed="${r.colour===c[0]}" aria-label="${c[1]}" title="${c[1]}"></button>`).join("")}<span class="qpn">${colOf(r.colour)[1]}</span></div>`:""}${dimHTML(r,i)}</div>`;
}
const secIds=s=>F.rules.slice(s.from,s.to+1).map(r=>r.id),isShut=s=>secIds(s).every(id=>S.shut.has(id));
const secHTML=(s,shut,free,shown)=>`<button type="button" class="sech" data-sec="${s.key}" aria-expanded="${!shut}" ${free?"":"disabled"}>${li("chevron-right")}<b>${SECTION_NAMES[s.kind]}</b><span class="secn">${free?s.count+(s.count===1?" rule":" rules"):shown+" of "+s.count+" shown"} · ${s.active} active · #${s.from+1}${s.to>s.from?"–#"+(s.to+1):""}</span></button>`;
/* split rules (n/m) as one row that opens; a group with a warning starts open */
const grpOpen=g=>{const v=S.grp.get(g.key);return v!==undefined?v:F.rules.slice(g.from,g.to+1).some((r,i)=>shadowOf(g.from+i)>=0);};
const grpHTML=(g,open,hidden)=>{const l=F.rules.slice(g.from,g.to+1),r=l[0],ks=ruleLists(r),k=ks.length===1?ks[0].k:"",n=k?new Set(l.flatMap(x=>mlist(x,k))).size:0,AC=["hide","show","highlight","beam","sell","salvage"][r.action]||"show";
  return `<button type="button" class="sech grph" data-grp="${esc(g.key)}" data-first="${r.id}" aria-expanded="${open}" ${hidden?"hidden":""}>${li("chevron-right")}<span class="nb">#${g.from+1}–#${g.to+1}</span>${groundHTML(r)}<b>${esc(g.name)}</b><span class="secn">${n?n+" "+({b:"bases",rn:"reds"}[k]||"affixes")+" in "+l.length+" rules":l.length+" rules"}</span><span class="action-badge action-badge--${r.on?AC:"off"}">${r.on?actWord(r.action):"Off"}</span>${isHl(r.action)?`<span class="color-dot" style="background:${colOf(r.colour)[2]}"></span>`:""}</button>`;};
let SECS=[];
function renderRowsRaw(){
  if(window.hideRuleTip)window.hideRuleTip();
  {const o=$("#chkOut");if(o)o.innerHTML="";}
  const list=visibleRules(),free=V.filter==="all"&&!V.q.trim()&&!V.act,box=$("#rows"),wrap=$("#edWrap");
  SECS=sectionsOf(F.rules);
  const anyShut=free&&SECS.some(isShut),canMove=free&&F.rules.length>1;
  box.classList.toggle("canmove",canMove);if(rowSortable)rowSortable.option("disabled",!canMove);
  const shownSet=new Set(list.map(x=>x[1]));
  const parts=[];let edVisible=false;
  const GRP=free?ruleGroups(F.rules):[];
  SECS.forEach(s=>{
    const inSec=list.filter(([,i])=>i>=s.from&&i<=s.to);if(!inSec.length)return;
    const shut=free&&isShut(s);
    parts.push(secHTML(s,shut,free,inSec.length));
    for(let i=s.from;i<=s.to;i++)if(shownSet.has(i)){const r=F.rules[i],g=GRP.find(x=>i>=x.from&&i<=x.to),gOpen=!g||grpOpen(g);if(g&&i===g.from)parts.push(grpHTML(g,gOpen,shut));if(!shut&&gOpen&&S.open&&r.id===S.cur)edVisible=true;parts.push(rowHTML(r,i,canMove,shut||!gOpen));}
  });
  if(!list.length)parts.push(`<div class="hint norules u-padding-18px-text-align-center">${F.rules.length?'No rules match. <div class="u-margin-top-12px"><button type="button" class="btn" data-clearf="1">Clear search and filters</button></div>':"No rules. The game shows everything."}</div>`);
  /* the editor node never leaves the list: rows are rebuilt around it, so a field in it keeps its focus */
  /* a row whose HTML did not change keeps its node (no new icons, translation or layout for it); a node that something else has styled since is drawn again */
  const old=new Map();[...box.children].forEach(c=>{if(c!==wrap&&c.__h&&c.className===c.__c&&!c.getAttribute("style"))old.set(c.__h,c);});
  const tpl=document.createElement("template"),mk=h=>{const o=old.get(h);if(o){old.delete(h);return o;}tpl.innerHTML=h;const n=tpl.content.firstElementChild;n.__h=h;n.__c=n.className;return n;};
  const nodes=parts.map(mk),at=edVisible?nodes.findIndex(c=>c.dataset.rid===S.cur):nodes.length-1,keep=new Set(nodes);
  [...box.children].forEach(c=>{if(c!==wrap&&!keep.has(c))c.remove();});
  let p=box.firstChild;const put=n=>{if(n===p)p=p.nextSibling;else box.insertBefore(n,p);};
  nodes.slice(0,at+1).forEach(put);p=wrap.nextSibling;nodes.slice(at+1).forEach(put);
  wrap.hidden=!(edVisible||!F.rules.length);
  {const nav=$("#secNav");if(nav)nav.innerHTML=SECS.map(s=>`<button type="button" data-go="${s.key}"><span>${SECTION_NAMES[s.kind]}</span><span class="secc">${s.count}</span></button>`).join("");}
  $("#actCount").textContent=F.rules.filter(r=>r.on).length+" of "+F.rules.length+" rules active";
  $("#rhint").textContent=free?"The numbers show the order the game checks the rules. The top matching rule decides.":"Filtered view. Clear the search and choose All to reorder rules.";
  {const b=$("#secAll");b.textContent=anyShut?"Open all sections":"Collapse all sections";b.disabled=!free||!F.rules.length;}
  {const box=$("#secCols");if(box&&!box.contains(document.activeElement)){box.innerHTML=`<span class="lab">Colour by section</span>`+SECTION_COLOUR_KINDS.map(k=>{const c=sectionColour(F.rules,k);return `<label class="seccol"><span>${esc(SECTION_NAMES[k])}</span><span class="selwrap"><select data-seccol="${k}" ${c===null?"disabled":""}><option value="">${c===-1?"Mixed":"Choose…"}</option>${COLOURS.map(x=>`<option value="${x[0]}" ${x[0]===c?"selected":""}>${esc(x[1])}</option>`).join("")}</select></span></label>`;}).join("")+`<button type="button" class="hlp" data-help="seccol" aria-label="Help: Colour by section" aria-expanded="false">?</button>`;}}
  icRefresh();
}
/* open the section a rule sits in */
function revealRule(id){const i=F.rules.findIndex(r=>r.id===id);if(i<0)return;const s=sectionsOf(F.rules).find(x=>i>=x.from&&i<=x.to);if(s)secIds(s).forEach(x=>S.shut.delete(x));const g=ruleGroups(F.rules).find(x=>i>=x.from&&i<=x.to);if(g)S.grp.set(g.key,true);}
/* open or close the editor under a row; the clicked row keeps its place on screen */
function openRule(id,open){
  const row=()=>document.querySelector('#rows .rc[data-rid="'+id+'"]'),before=row(),top=before?before.getBoundingClientRect().top:null;
  const had=document.activeElement&&before&&before.contains(document.activeElement);
  S.cur=id;S.open=open;S.pal=null;renderRows();renderEditor();
  const after=row();if(after&&top!==null){window.scrollBy(0,after.getBoundingClientRect().top-top);if(had)after.querySelector(".pickb").focus({preventScroll:true});}
}

/* #3: findings badge on the Check rules button. Conflicts (sev "error") turn it orange with a warning icon, notes only keep it neutral with an info icon; no findings, no badge. renderHead() asks for an update after every change of the rules; one pass per tick. */
var chkTm=0;
function chkBadge(){if(chkTm)return;chkTm=setTimeout(()=>{chkTm=0;const b=$("#chkBadge");if(!b)return;
  let is=[];try{is=ruleIssues(F.rules,{maxRules:MAX_RULES});}catch(e){console.warn("Rule check badge failed",e);}
  const dim=new Map(is.filter(x=>x.fix==="move"&&x.a>x.b&&x.b>=0&&F.rules[x.a].action===3).map(x=>[F.rules[x.a].id,F.rules[x.b].id]));
  if(JSON.stringify([...dim])!==JSON.stringify([...DIM])){DIM=dim;renderRows();}
  const bad=is.some(x=>x.sev==="error");b.hidden=!is.length;if(!is.length){b.textContent="";return;}
  b.className="chkbadge "+(bad?"warn":"info");b.title=bad?"Conflicts found. Open the rule check.":"Notes only, no conflicts. Open the rule check.";
  b.innerHTML=li(bad?"triangle-alert":"info")+"<b>"+is.length+"</b>";},60);}

export {renderRows,DIM,secIds,isShut,grpOpen,SECS,revealRule,openRule,chkBadge};
