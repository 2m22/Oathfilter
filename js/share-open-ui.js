/* Open a shared filter or a build link: preview first, nothing changes until the person says so. */
import {sellCaution,moduleSaveError,sharedModuleEntry} from "./modules.js";
import {SHARE} from "./config.js";
import {ruleBudgetBreakdown,budgetText,modulePlan} from "./ergo.js";
import {bzParse,bzPicks,BZ_MODES,COPY,EZ,F,MAX_RULES,EZ_PRESETS,ezPreset,easyGen,uid} from "./filter-engine.js";
import {tx} from "./page-state.js";
import {$,toast} from "./dom.js";
import {esc} from "./texts.js";
import {askCaution} from "./rule-actions-ui.js";
import {setView,setFilter} from "./page-flow.js";
import {MD,renderMD,mdPlace} from "./modules-page-ui.js";
import {SH_ID,shClean,bzUnpack,bzBuild,shUnpack,shBuild} from "./share-code.js";
import {shFetch} from "./share-ui.js";
import {shTok,shrNext,shrShow,shrClose} from "./dialog-ui.js";
import {ezMode,ezTouched,ezApply,ownFilter} from "./easy-ui.js";
import {ezBase} from "./easy-view-ui.js";

const shErr={
  nf:["Share link not found","This link does not exist (any more). Check that it was copied completely."],
  net:["Share service not reachable","The filter could not be loaded. Check your connection and try again."],
  srv:["Share service problem","The share service answered with an error. Try again later."],
  bad:["Share link cannot be opened","This link does not contain a valid filter."]};
function shLfSave(b){
  /* the rule count is checked before anything is written to the module list */
  const s=sharedModuleEntry(MD.all(),b,{max:MD.max,id:"m"+Date.now().toString(36)+uid().slice(0,3),t:Date.now()});
  if(s.err)return {err:s.err};
  if(!MD.put(s.list))return {err:COPY.storage};
  renderMD();return {name:s.name};}
/* rule budget line for the wizard and the build import: "Gear 18 · Idols 15 · ... · 150 free" (read-only count of rules that already exist) */
function budgetLine(rules){const b=ruleBudgetBreakdown(rules,MAX_RULES),t=budgetText({groups:b.groups.map(g=>({...g,label:tx(g.label)}))});return (t||tx("No rules"))+" · "+(b.over?tx("{over} over the limit of {max}",{over:b.over,max:b.max}):tx("{free} of {max} free",{free:b.free,max:b.max}));}
/* rules from a link can sell items: ask first, like the Modules page does */
const sharedSellOk=async rules=>{const k=sellCaution(rules);return !k.length||askCaution(k.map(s=>s.kind));};
function shPreview(b,views){
  const named=b.f.rules.map(r=>r.name).filter(Boolean),cur=F.rules.length;
  const rows=[];if(b.filterName)rows.push(["Filter",b.filterName]);if(b.authorName)rows.push(["Created by",b.authorName]);if(b.bz)rows.push(["Gear pieces",String(b.items)]);rows.push(["Rules",String(b.f.rules.length)]);if(b.f.rules.length)rows.push(["Rule budget",budgetLine(b.f.rules)]);
  if(views!=null)rows.push(["Opened",views+(views===1?" time":" times")]);
  const lst=named.slice(0,8).map(n=>"<li>"+esc(n)+"</li>").join("")+(named.length>8?"<li>+ "+(named.length-8)+" more</li>":"");
  const body=`<dl class="shl">${rows.map(r=>`<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join("")}${b.bz?"":`<dt>Rule names</dt><dd>${named.length?named.length+" included":"none"}</dd>`}</dl>${named.length?`<ul class="shn">${lst}</ul>`:""}`
    +(b.bz?`<p class="u-margin-top-8px"><label for="bzMode">Strictness </label><select id="bzMode">${BZ_MODES.map(([k,n])=>`<option value="${k}"${k===b.mode?" selected":""}>${n}</option>`).join("")}</select></p><p class="u-margin-top-6px"><label class="pkchk"><input type="checkbox" id="bzHide"${b.hide?" checked":""}> Hide everything else (like the Quick Setup preset)</label></p><p class="shw">${b.mode==="endgame"?"Endgame: per gear piece the tier limits of Rupture Level 75; where the build wears a worse tier, that tier counts.":b.mode==="uber"?"Uber Strict: per gear piece the best tier only (Rupture Level 84).":"Leveling: per gear piece, the tier limit opens up step by step with the item level."}</p>`:"")
    +(b.notes.length?`<p class="shw u-margin-top-8px">${b.notes.map(esc).join(" ")}</p>`:"")
    +`<p class="shw u-margin-top-8px" id="shrNote" role="status">${cur?"Loading it replaces your current filter ("+cur+" rule"+(cur===1?"":"s")+"). "+COPY.undo+" (Editor)":"Your current filter is empty."}</p>`
    +(moduleSaveError(b.f.rules)?`<p class="shw" id="shrLim" style="margin-top:6px;color:var(--hide-fg)" role="status">${esc(moduleSaveError(b.f.rules))}</p>`:"");
  shrShow({title:b.bz?"Import this build?":b.isModule?"Open this shared module?":"Open this shared filter?",desc:b.bz?"The rules highlight the affixes on the gear of this build. With the hide switch on, other Normal, Magic and Rare gear is hidden too. Nothing changes until you choose.":"Nothing changes until you choose.",body,focus:"shrNo",buttons:[
    {id:"shrLoad",text:"Replace my filter",cls:b.isModule?"":"gold",fn:async()=>{if(!(await sharedSellOk(b.f.rules)))return;setFilter(b.f);ezMode("adv");setView("edit");shrClose();toast((b.bz?"Imported build":"Loaded shared filter")+(b.filterName?" “"+b.filterName+"”":"")+" ("+b.f.rules.length+" rules).");}},
    {id:"shrIns",text:"Insert into my filter",cls:b.isModule?"gold":"",fn:async()=>{const n=$("#shrNote");
      const rs=JSON.parse(JSON.stringify(b.f.rules));
      if(F.rules.length+rs.length>MAX_RULES){n.textContent=F.rules.length+" + "+rs.length+" = "+(F.rules.length+rs.length)+" / "+MAX_RULES+". Delete "+(F.rules.length+rs.length-MAX_RULES)+" rule"+(F.rules.length+rs.length-MAX_RULES===1?"":"s")+" first, or use Replace my filter.";n.style.color="var(--hide-fg)";return;}
      if(!(await sharedSellOk(rs)))return;
      const was=EZ.m;if(was!=="adv")ezMode("adv");
      const plan=modulePlan(F.rules,rs);if(mdPlace(plan.rules,b.filterName||"",plan.at)){setView("edit");shrClose();}else ezMode(was);}},
    {id:"shrSave",text:"Save as module",fn:()=>{const r=shLfSave(b),n=$("#shrNote");if(r.err){n.textContent=r.err;n.style.color="var(--hide-fg)";return;}n.style.color="";n.textContent="Saved as “"+r.name+"” as a module. Your current filter is unchanged.";$("#shrSave").disabled=true;}},
    {id:"shrNo",text:"Cancel",fn:shrClose}]});if(moduleSaveError(b.f.rules)){const sv=$("#shrSave");if(sv)sv.disabled=true;}const bm=$("#bzMode"),bh=$("#bzHide");if(bm)bm.onchange=()=>shPreview(bzBuild(b.j,bm.value,bh.checked),views);if(bh)bh.onchange=()=>shPreview(bzBuild(b.j,bm.value,bh.checked),views);}
/* the strictness the person last chose (the nearest preset once it was changed by hand); Leveling when they never chose one */
const bzMode=()=>EZ.s.pre?ezBase(EZ.s):"leveling";
function bzEasy(j,mode){
  /* Easy Mode: the build becomes part of the Easy Mode state (its own rules per gear piece, every line at its own tier); the Build focus pills it suggests are an optional extra */
  mode=mode||bzMode();const own=ownFilter(),p=bzParse(j),pk=bzPicks(j),nm=shClean(j.name,SHARE.nameMax);
  if(!p.bld){bzAsk(p.items?"The build has no gear affixes or uniques to highlight.":"The build wears no gear.");return;}
  const nl=p.bld.g.reduce((t,x)=>t+x[1].length,0),nu=p.bld.u.length;
  const body=`<dl class="shl">${nm?`<dt>Build</dt><dd>${esc(nm)}</dd>`:""}<dt>Gear pieces</dt><dd>${p.items}</dd><dt>Gear affixes</dt><dd>${nl}</dd>${nu?`<dt>Uniques</dt><dd>${nu}</dd>`:""}</dl>`
    +`<p class="u-margin-top-8px"><label for="bzMode">Strictness </label><select id="bzMode">${BZ_MODES.map(([k,n])=>`<option value="${k}"${k===mode?" selected":""}>${n}</option>`).join("")}</select></p>`
    +(nu?`<p class="u-margin-top-6px"><label class="pkchk"><input type="checkbox" id="bzU" checked> Highlight the build's uniques</label></p>`:"")
    +(pk.length?`<p class="shw u-margin-8px-0-4px">Also pick these Build focus pills (optional)</p><p class="shw">Only pills with rare affixes (spawn weight under 50) are ticked, so fewer items light up.</p>${pk.map(x=>`<label class="pkchk" style="display:flex;margin:4px 0"><input type="checkbox" class="bzpk" value="${esc(x.k)}"${x.rare?" checked":""}> ${esc(x.n)}${x.rare?" <small>(rare affixes)</small>":""}</label>`).join("")}`:"")
    +(p.notes.length?`<p class="shw u-margin-top-8px">${p.notes.map(esc).join(" ")}</p>`:"")
    +`<p class="shw u-margin-top-8px">Quick Setup writes rules for the affixes on each gear piece of this build, every affix at its own tier. Your Build focus pills stay.</p>`
    +(own?`<p class="shw u-margin-top-8px">Your current filter is replaced. Ctrl+Z brings it back.</p>`:"")
    +`<p class="shw bzbd" id="bzBd" role="status" aria-live="polite"></p>`;
  /* what Easy Mode would build with the choices made so far (the same call Apply makes; nothing is changed here) */
  const bzState=()=>{const arch=Object.assign({},EZ.s.arch);document.querySelectorAll(".bzpk").forEach(c=>{arch[c.value]=c.checked?1:0;});const u=$("#bzU");return ezPreset($("#bzMode").value,Object.assign({},EZ.s,{arch,bld:Object.assign({},p.bld,{ou:u&&!u.checked?0:1})}));};
  const bzBdShow=()=>{const el=$("#bzBd");if(!el)return;try{const n=easyGen(bzState()).rules;el.textContent="Rule budget after Apply: "+n.length+" / "+MAX_RULES+" · "+budgetLine(n);}catch(e){el.textContent="";}};
  shrShow({title:"Use this build in Quick Setup?",desc:"Nothing changes until you choose.",body,focus:"bzApply",buttons:[
    {id:"bzApply",text:own?"Replace my filter":"Apply",cls:"gold",fn:()=>{const arch=Object.assign({},EZ.s.arch);document.querySelectorAll(".bzpk").forEach(c=>{arch[c.value]=c.checked?1:0;});
      const u=$("#bzU"),bld=Object.assign({},p.bld,{ou:u&&!u.checked?0:1});
      EZ.s=ezPreset($("#bzMode").value,Object.assign({},EZ.s,{arch,bld}));ezTouched();shrClose();if(!ezApply())return;setView("edit");toast(nm?tx("Build “{name}” applied to your filter. Ctrl+Z undoes it.",{name:nm}):tx("Build applied to your filter. Ctrl+Z undoes it."));}},
    {id:"shrNo",text:"Cancel",fn:shrClose}]});
  bzBdShow();[$("#bzMode"),$("#bzU"),...document.querySelectorAll(".bzpk")].forEach(e=>{if(e)e.addEventListener("change",bzBdShow);});}
function bzAsk(msg){
  shrShow({title:"Import Build",desc:"Paste the link from the build simulator. It is read in your browser and nothing is uploaded.",
    body:`<label class="sr" for="bzIn">Paste the build link or code</label><input id="bzIn" class="field u-width-100" type="text" autocomplete="off" spellcheck="false" placeholder="Paste the build link or code"><p class="shw" id="bzErr" role="status" style="margin-top:8px;color:var(--hide-fg)">${msg?esc(msg):""}</p>`,focus:"bzGo",
    buttons:[{id:"bzGo",text:"Import Build",cls:"gold",fn:async()=>{
      const v=($("#bzIn").value||"").trim(),m=v.match(/buildz=([A-Za-z0-9_-]+)/)||v.match(/^([A-Za-z0-9_-]{20,})$/);
      if(!m){$("#bzErr").textContent="This is not a valid build link.";return;}
      try{const j=await bzUnpack(m[1]);if(EZ.m==="easy")bzEasy(j);else shPreview(bzBuild(j,bzMode()));}catch(e){$("#bzErr").textContent="This is not a valid build link.";}}},
     {id:"shrNo",text:"Cancel",fn:shrClose}]});
  const i=$("#bzIn");if(i){i.focus();i.onkeydown=e=>{if(e.key==="Enter"&&!e.repeat)$("#bzGo").click();};}}
async function shOpenFromHash(){
  const m=location.hash.match(/^#(f|s|buildz)=([A-Za-z0-9_-]+)(&m)?$/); /* &m: the link was made from a module */if(!m)return;
  const tok=shrNext(),retry=()=>shOpenFromHash();
  shrShow({title:"Opening shared filter…",desc:"",body:"",buttons:[{id:"shrNo",text:"Cancel",fn:shrClose}]});
  let b,views=null;
  try{
    let pl;
    if(m[1]==="f"){
      if(!SH_ID.test(m[2]))throw {kind:"bad"};
      let r;try{r=await shFetch(SHARE.url+"/s/"+encodeURIComponent(m[2]));}catch(e){throw {kind:"net"};}
      if(r.status===404||r.status===410)throw {kind:"nf"};if(!r.ok)throw {kind:"srv",status:r.status};
      let j;try{j=await r.json();}catch(e){throw {kind:"bad"};}
      if(j&&j.data&&typeof j.data==="object"&&!j.bofilter)j=j.data;
      pl={bofilter:j&&(j.bofilter||j.code),filterName:j&&j.filterName,authorName:j&&j.authorName,ruleNames:j&&j.ruleNames};
      if(j&&j.views!=null&&Number.isFinite(+j.views))views=Math.max(0,Math.round(+j.views));
    }else if(m[1]==="buildz"){try{const j=await bzUnpack(m[2]);if(EZ.m==="easy"){if(tok===shTok)bzEasy(j);return;}b=bzBuild(j,bzMode());}catch(e){throw {kind:"bad"};}}
    else{try{pl=await shUnpack(m[2]);}catch(e){throw {kind:"bad"};}}
    if(!b){b=shBuild(pl);b.isModule=!!m[3];}
  }catch(e){
    if(tok!==shTok)return;const k=(e&&shErr[e.kind])?e.kind:"bad";
    shrShow({title:shErr[k][0],desc:shErr[k][1]+(k==="srv"&&e.status?" (HTTP "+e.status+")":""),body:"",buttons:/** @type {any[]} */(k==="net"||k==="srv"?[{id:"shrRetry",text:"Try again",cls:"gold",fn:retry}]:[]).concat([{id:"shrNo",text:"Close",fn:shrClose}])});return;}
  if(tok!==shTok)return;shPreview(b,views);}

/* page parts of this file: called once by app.js, in the order set there */
export function initShareOpen(){
$("#bzOpen").onclick=()=>bzAsk();
window.addEventListener("hashchange",shOpenFromHash);
}

export {budgetLine,bzEasy,bzAsk,shOpenFromHash};
