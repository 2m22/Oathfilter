/* The editor of one rule: its fields and conditions. */
import {COLOURS,COPY,F,LVSTEPS,MAX_RULES,NAME_MAX,T,hasRaw,mlist,mrng,mset,msetList,msetRng,mval} from "./filter-engine.js";
import {li,$,$$} from "./dom.js";
import {esc} from "./texts.js";
import {hb} from "./page-prep.js";
import {S,inWs,curRule} from "./page-state.js";
import {actWord,condParts} from "./rule-text.js";
import {labelHTML} from "./rule-look.js";
import {msel,pickHTML,renderPickList} from "./rule-pick-ui.js";

/* ---- editor ---- */
/* Truesworn items do not exist (Mathies, 02.01.2027): the type is only listed for a rule that already has it */
const offered=(k,r)=>k==="type"&&r.type!==16?T[k].filter(o=>o[0]!==16):T[k];
const chipRow=(k,r)=>`<div class="chips">${offered(k,r).map(o=>`<button type="button" class="cb2" data-set="${k},${o[0]}" aria-pressed="${r[k]===o[0]}">${esc(o[1])}</button>`).join("")}</div>`;
const segRow=(k,r,lab,help)=>`<div><div class="labrow"><span class="lab">${lab}</span>${help?hb(help):""}</div><div class="seg" role="group" aria-label="${lab}">${T[k].map(o=>`<button type="button" data-set="${k},${o[0]}" aria-pressed="${r[k]===o[0]}">${esc(o[1])}</button>`).join("")}</div></div>`;
function sel(k,r){return `<div class="selwrap"><select id="f-${k}" data-f="${k}">${offered(k,r).map(o=>`<option value="${o[0]}" ${r[k]===o[0]?"selected":""}>${esc(o[1])}</option>`).join("")}${T[k].some(o=>o[0]===r[k])?"":`<option value="${r[k]}" selected>value ${r[k]}</option>`}</select></div>`;}
const chgMark=t=>{const w=t.closest(".selwrap");if(w)w.classList.toggle("chg",!(t.value===""||t.value==="0"));};
const nOpts=(any,f)=>[["",any]].concat([1,2,3,4,5,6].map(n=>[n,f(n)]));
const lvOpts=(any,f)=>[["0",any]].concat(LVSTEPS.map(v=>[v,f(v)]));
/* conditions of the rule editor: only used (or just added) ones are shown, the rest is offered as "+ condition". Nothing is offered that cannot work (idol: no item level, sockets, defence, grade; no reds on Normal/Magic/Rare, Core-touched, Riven Lines), but a set value always stays visible. */
const unset=v=>v===""||String(v)==="0";
const noRedFor=r=>r.type===13||(r.rarity>=1&&r.rarity<=4)||mval(r,"t")==="6";
const isIdol=r=>r.type===14,normalOnly=r=>r.rarity===1;
const rng=(r,k)=>!unset(mrng(r,k)[0])||!unset(mrng(r,k)[1]);
const has=(r,...ks)=>ks.some(k=>!unset(mval(r,k)));
const fieldM=(r,k,label,opts)=>{const v=mval(r,k);return `<div><label class="lab" for="m-${k}">${label}</label>${msel("m-"+k,`data-m="${k}"`,v==="0"?"":v,opts)}</div>`;};
const rangeF=(r,k,a,b,from,to)=>{const[lo,hi]=mrng(r,k);return `<div><label class="lab" for="m-${k}0">${a}</label>${msel("m-"+k+"0",`data-mr="${k},0"`,lo,lvOpts(from[0],from[1]))}</div><div><label class="lab" for="m-${k}1">${b}</label>${msel("m-"+k+"1",`data-mr="${k},1"`,hi,lvOpts(to[0],to[1]))}</div>`;};
const CONDS=[
  {k:"line",n:"Affix group",used:r=>!!r.line,clr:r=>r.line=0,html:r=>`<div><label class="lab" for="f-line">Affix group</label>${sel("line",r)}</div>`},
  {k:"count",n:"Affixes needed",used:r=>!!r.count,ok:r=>!normalOnly(r),clr:r=>r.count=0,html:r=>segRow("count",r,"Affixes needed")},
  {k:"quality",n:"Roll quality",used:r=>!!r.quality,ok:r=>!normalOnly(r),clr:r=>r.quality=0,html:r=>segRow("quality",r,"Roll quality","roll")},
  {k:"a",n:"Named affixes",used:r=>!!mlist(r,"a").length,clr:r=>{msetList(r,"a",[]);mset(r,"all","");mset(r,"an","");},html:r=>pickHTML(r,"a")},
  {k:"na",n:"Not these affixes",used:r=>!!mlist(r,"na").length,clr:r=>msetList(r,"na",[]),html:r=>pickHTML(r,"na")},
  {k:"tier",n:"Affix tier",used:r=>has(r,"t","n","k"),clr:r=>["t","n","k"].forEach(k=>mset(r,k,"")),html:r=>`<div class="mgrid mg3">${fieldM(r,"t","Tier",[["","Any tier"],[1,"T1 lines"]].concat([2,3,4,5].map(n=>[n,"T"+n+" or better"]),[[6,"Riven Lines"]]))}${fieldM(r,"n","Affixes of that tier",nOpts("Any affixes",n=>n+"+ affixes"))}${fieldM(r,"k","Count affixes of type",[["","Prefixes and suffixes"],[1,"Prefix affixes only"],[2,"Suffix affixes only"]])}</div>`},
  {k:"level",n:"Item level",used:r=>!!r.level||rng(r,"i"),clr:r=>{r.level=0;msetRng(r,"i",0,0);},html:r=>`<div class="mgrid mg3"><div><label class="lab" for="f-level">Item level</label>${sel("level",r)}</div>${isIdol(r)&&!rng(r,"i")?"":rangeF(r,"i","Item level from","Item level to",["Any item level",v=>"Item level "+v+"+"],["No max item level",v=>"Item level "+v+" or lower"])}</div>`},
  {k:"q",n:"Required level",used:r=>rng(r,"q"),ok:r=>!isIdol(r),clr:r=>msetRng(r,"q",0,0),html:r=>`<div class="mgrid">${rangeF(r,"q","Required level from","Required level to",["Any required level",v=>"Requires level "+v+"+"],["No max required level",v=>"Requires level "+v+" or lower"])}</div>`},
  {k:"b",n:"Bases",used:r=>!!mlist(r,"b").length,clr:r=>{msetList(r,"b",[]);mset(r,"nb","");},html:r=>pickHTML(r,"b")},
  {k:"r",n:"Red",used:r=>has(r,"r"),ok:r=>!noRedFor(r),clr:r=>mset(r,"r",""),html:r=>`<div class="mgrid">${fieldM(r,"r","Red",[["","Red or not"],[1,"Reds only"],[2,"Chase reds"]])}</div>`},
  {k:"rn",n:"Named reds",used:r=>!!mlist(r,"rn").length,ok:r=>!noRedFor(r),clr:r=>{msetList(r,"rn",[]);mset(r,"nr","");},html:r=>pickHTML(r,"rn")},
  {k:"d",n:"Defence type",used:r=>has(r,"d"),ok:r=>!isIdol(r),clr:r=>mset(r,"d",""),html:r=>`<div class="mgrid">${fieldM(r,"d","Defence type",[["","Any defence type"],[1,"Armour"],[2,"Evasion"],[3,"Energy shield"],[4,"Armour + Evasion"],[5,"Armour + Energy shield"],[6,"Evasion + Energy shield"]])}</div>`},
  {k:"s",n:"Sockets",used:r=>has(r,"s"),ok:r=>!isIdol(r),clr:r=>mset(r,"s",""),html:r=>`<div class="mgrid">${fieldM(r,"s","Sockets",nOpts("Any sockets",n=>n+"+ sockets"))}</div>`},
  {k:"g",n:"Grade",used:r=>has(r,"g","gx"),ok:r=>!isIdol(r),clr:r=>{mset(r,"g","");mset(r,"gx","");},html:r=>`<div class="mgrid">${fieldM(r,"g","Grade",[["","Any grade"],[50,"Grade 50+"],[70,"Grade 70+"],...(+mval(r,"g")>=90?[[+mval(r,"g"),"Grade "+mval(r,"g")+"+"]]:[])])}${fieldM(r,"gx","Top grade",[["","Any top grade"],[50,"Under grade 50"],[70,"Under grade 70"],[90,"Under grade 90"]])}</div>`},
  {k:"u",n:"Unsworn",used:r=>has(r,"u"),clr:r=>mset(r,"u",""),html:r=>`<div class="mgrid">${fieldM(r,"u","Unsworn",[["","Unsworn or not"],[1,"Not unsworn"],[2,"Unsworn only"]])}</div>`},
  {k:"rt",n:"Gear or runes",used:r=>has(r,"rt"),clr:r=>mset(r,"rt",""),html:r=>`<div class="mgrid">${fieldM(r,"rt","Gear or runes",/** @type {any} */([["","Gear row"]]).concat([1,2,3,4,5,6].map(n=>[n,"Runes up to T"+n])))}</div><p class="hint u-margin-4px-0-0">Runes up to a tier turns this rule into a rune rule.</p>`}
];
/* shown = set in the rule, or opened by hand while this rule is open */
const condShown=(c,r)=>c.used(r)||(S.added.has(r.id+":"+c.k)&&(!c.ok||c.ok(r)));
const condSig=r=>CONDS.map(c=>condShown(c,r)?"2":!c.ok||c.ok(r)?"1":"0").join("")+(isIdol(r)?"i":"");
/* keep every list, and the page, exactly where the user is across a re-render; anchor = a list whose on-screen position must not move */
function keepScroll(fn,anchor){
  const wx=window.scrollX,wy=window.scrollY,ae=document.activeElement,fid=ae&&ae.id&&ae.closest&&ae.closest("#editor")?ae.id:"",fset=ae&&ae.dataset&&ae.closest&&ae.closest("#editor")?ae.dataset.set:"",
    ss=fid&&ae.selectionStart!=null?[ae.selectionStart,ae.selectionEnd]:null,
    lists=$$(".pklist,#rows,#drops").map(l=>[l.id,l.scrollTop]),a=anchor?$(anchor):null,top=a?a.getBoundingClientRect().top:0;
  fn();
  lists.forEach(([id,st])=>{const l=id&&document.getElementById(id);if(l)l.scrollTop=st;});
  if(window.scrollX!==wx||window.scrollY!==wy)window.scrollTo({left:wx,top:wy,behavior:"instant"});
  if(a){const b=$(anchor);if(b){const dy=b.getBoundingClientRect().top-top;if(dy)window.scrollBy({left:0,top:dy,behavior:"instant"});}}
  if(fset){const f=$('#editor [data-set="'+fset+'"]');if(f)f.focus({preventScroll:true});}
  if(fid){const f=document.getElementById(fid);if(f&&f!==document.activeElement){f.focus({preventScroll:true});if(ss&&f.setSelectionRange)try{f.setSelectionRange(ss[0],ss[1]);}catch(e){}}}
}
function renderEditor(anchor){keepScroll(renderEditorRaw,typeof anchor==="string"?anchor:null);}
function renderEditorRaw(){
  const r=curRule(),ed=$("#editor"),i=F.rules.indexOf(r);
  $("#edTitle").textContent=r?"Rule Editor · rule "+(i+1):"Rule Editor";
  if(!r){ed.innerHTML=`<p class="hint">No rule selected. The game shows everything while there are no rules.</p><div class="u-margin-top-16px"><button type="button" class="btn gold" id="addRule">Add new rule</button></div>`;return;}
  CONDS.forEach(c=>{if(c.used(r))S.added.add(r.id+":"+c.k);}); /* a condition set to "Any" stays in place until it is removed */
  ed.dataset.sig=condSig(r);
  const shown=CONDS.filter(c=>condShown(c,r)),free=CONDS.filter(c=>!condShown(c,r)&&(!c.ok||c.ok(r)));
  ed.innerHTML=`
   <div class="edtop"><div class="edname"><label class="lab" for="f-name">Rule name (optional)</label><input id="f-name" class="field" type="text" maxlength="${NAME_MAX}" placeholder="e.g. Good rares" value="${esc(r.name||"")}" autocomplete="off" title="Only for you. Names stay in this browser and in saved local filters. They are never part of the game code."></div><label class="edon"><input id="f-on" class="sw" type="checkbox" ${r.on?"checked":""}> Rule is active</label><span class="hint" id="posInfo"></span></div>
   <div class="edgrid">
   <section class="edbox" aria-labelledby="h-which"><h4 id="h-which" class="edh">Which items?</h4>
    <span class="lab">Rarity</span>${chipRow("rarity",r)}
    <div class="u-margin-top-12px"><label class="lab" for="f-type">Item type</label>${sel("type",r)}</div>
    ${shown.map(c=>`<div class="cond" data-cond="${c.k}">${c.k==="count"||c.k==="quality"?`<div class="${normalOnly(r)?"dim":""}">${c.html(r)}</div>`:c.html(r)}<button type="button" class="cx" data-cdel="${c.k}" aria-label="Remove condition" title="Remove condition">${li("x")}</button></div>`).join("")}
    <p class="hint lknote" id="qcNote" ${normalOnly(r)&&(r.quality||r.count)?"":"hidden"}>${li("info")}Normal items have no affixes, so Roll quality and Affixes needed do not apply to them. Your settings stay saved.</p>
    ${free.length?`<div class="addc"><div class="hrow"><span class="lab">Add a condition</span>${hb("more")}</div><div class="chips">${free.map(c=>`<button type="button" class="cb2 addb" data-cadd="${c.k}">${c.n}</button>`).join("")}</div></div>`:""}
   </section>
   <section class="edbox" aria-labelledby="h-what"><h4 id="h-what" class="edh">What happens?</h4>
    <div class="hrow u-margin-bottom-6px-justif-641f8f">${hb("hide")}${hb("sell")}</div><div class="seg actseg" role="group" aria-label="Action">${T.action.map(o=>`<button type="button" data-set="action,${o[0]}" aria-pressed="${r.action===o[0]}">${o[1]}</button>`).join("")}</div>
    <div class="hint u-margin-top-6px" id="actHint"></div>
    <p class="hint lknote" id="lkNote" hidden>Not used: hidden and sold items show no label and play no sound.</p>
    <div id="lookWrap"><div id="lookBox" class="u-margin-top-10px"><span class="lab">Highlight colour</span><div class="swatches">${COLOURS.map(c=>`<button type="button" class="swc" style="--c:${c[2]}" data-col="${c[0]}" aria-pressed="${r.colour===c[0]}" aria-label="${c[1]}" title="${c[1]}"></button>`).join("")}</div></div>
    <div class="u-margin-top-10px"><label class="lab" for="f-sound">Sound</label><div style="display:flex;gap:8px;align-items:center"><div class="u-flex-1-1-auto">${sel("sound",r)}</div><button type="button" class="btn" id="sndPlay" title="Play this sound">${li("play")}Play</button></div><p class="hint u-margin-4px-0-0" id="sndMsg" role="status" aria-live="polite"></p></div>
    <div class="u-margin-top-10px"><span class="lab">Ground preview</span><div class="ground" id="ground"></div></div></div>
    <p class="rsum" id="rsum" aria-live="polite"></p>
   </section></div>
   ${(r.extra&&r.extra.length)||hasRaw(r)?`<div class="flag">This rule has fields this page does not know. They stay in the export as they are.</div>`:""}
   ${inWs()?"":`<div class="edfoot"><button type="button" class="btn" data-mv="-1" ${i>0?"":"disabled"}>${li("arrow-up")}Move up</button><button type="button" class="btn" data-mv="1" ${i<F.rules.length-1?"":"disabled"}>${li("arrow-down")}Move down</button><button type="button" class="btn" id="dupRule">${li("copy")}Duplicate</button><span></span><button type="button" class="btn" id="addRule">${li("plus")}Add new rule</button><button type="button" class="btn danger" id="delRule">${li("trash")}Remove rule</button></div>`}`;
  syncEditor();
  ["b","a","na","rn"].forEach(renderPickList);
}
function syncEditor(){
  const r=curRule();if(!r||!$("#f-on"))return;
  if($("#editor").dataset.sig!==condSig(r)){renderEditor();return;}
  $("#posInfo").textContent="Rule "+(F.rules.indexOf(r)+1)+" of "+F.rules.length;
  $$("#editor [data-set]").forEach(b=>{const[k,v]=b.dataset.set.split(",");b.setAttribute("aria-pressed",r[k]===+v);});
  $$("#editor [data-col]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.col===r.colour));
  $("#qcNote").hidden=!(normalOnly(r)&&(r.quality||r.count));
  $("#lookBox").hidden=r.action===1;const dim=r.action===0||r.action===4||r.action===5;$("#lookWrap").classList.toggle("dim",dim);$("#lkNote").hidden=!dim;
  {const c=condParts(r),sm=$("#rsum");if(sm)sm.textContent=actWord(r.action)+": "+(c.length?c.join(" · "):"all gear (not Idols or Runes)")+(r.on?"":" (rule is off)");}
  $("#actHint").textContent=["Matching items are hidden, except the always-visible items (see ?).","Matching items are shown as normal.","The item name is drawn in the chosen colour.","Colour plus a light beam on the ground.",COPY.sell,COPY.salvage][r.action]||"";
  for(const b of [$("#addRule"),$("#dupRule")].filter(Boolean)){b.disabled=F.rules.length>=MAX_RULES;b.title=b.disabled?COPY.limit:"";}
  $("#ground").innerHTML=labelHTML(r);
}

export {chgMark,CONDS,renderEditor,syncEditor};
