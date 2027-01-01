/* Quick Setup: apply, copy, switch the editor mode, its clicks and the setup wizard. */
import {stats} from "./stats.js";
import {wizMount} from "./wizard.js";
import {EZ_KEY,EZ_IDOLRARE,COPY,EZ,EZ_ARCH,F,MAX_RULES,ezOwnedChanged,EZ_PRESETS,ezPreset,PRESETS,easyGen,ezHashF,ezLinked,ezSane,ezSave,uid,bumpRev} from "./filter-engine.js";
import {S,ui} from "./page-state.js";
import {$,toast} from "./dom.js";
import {askCaution} from "./rule-actions-ui.js";
import {dtOpen,dtModal,renderDrops} from "./drop-test-ui.js";
import {hero} from "./start-ui.js";
import {renderAdvExport,copyFilter,askWhich} from "./export-ui.js";
import {snap} from "./history.js";
import {lootDraw,fullRender} from "./page-flow.js";
import {renderMD} from "./modules-page-ui.js";
import {bzUnpack} from "./share-code.js";
import {bzEasy,bzAsk} from "./share-open-ui.js";
import {EZ_OPEN,ezBuild} from "./easy-build-ui.js";
import {ezBase,ezSync,ezPreview,ezRefresh} from "./easy-view-ui.js";

let ezNew=false;const ezSetNew=v=>{ezNew=v;}; /* the filter is still linked, but Quick Setup writes other rules by now (a page update) */
const ezOutdated=()=>ezNew&&ezLinked();
let ezT=null,ezAsk=false,ezCode="",wizAsk=false; /* wizAsk: the wizard asked "Replace your rules?" and shows its done card after the answer */
function ezShowCode(t){ezCode=t;ezPreview();const x=$("#ez-code");if(x){x.focus();x.select();}}
/* a filter of your own: not empty, not an untouched game preset (such as the start filter) and not what Quick Setup wrote */
const ownFilter=()=>F.rules.length>0&&!ezLinked()&&!PRESETS.some(p=>ezHashF(p.build())===ezHashF(F));
/* sure: the wizard just made this filter, so there is nothing to ask */
function ezCopy(sure){
  const g=easyGen(EZ.s),own=()=>copyFilter(F.rules,F.preset,false,"Copied your filter ("+F.rules.length+" rules)."),prev=()=>copyFilter(g.rules,"-1",false,ezLinked()?"":"Copied the Quick Setup preview ("+g.rules.length+" rules).");
  if(sure!==true&&(ownFilter()||ezOutdated()))askWhich("copy",g.rules,mine=>mine?own():prev());else prev();
}
function ezApply(){
  if(hero)hero.collapse();
  const g=easyGen(EZ.s);
  if(g.rules.length>MAX_RULES){ezAsk=false;ezPreview(g);toast("Not applied. "+COPY.over(g.rules.length),true);return false;}
  F.preset="-1";F.rules=g.rules;F.rules.forEach(r=>{r.id=uid();});
  EZ.h=ezHashF(F);ezNew=false;ezSave();S.cur=F.rules[0]?F.rules[0].id:null;ezAsk=false;fullRender();return true;
}
function ezMode(m,quiet){
  EZ.m=m==="easy"||m==="loot"?m:"adv";
  $("#clearF").style.display=EZ.m==="easy"?"none":"";$("#ezBox").hidden=EZ.m!=="easy";$("#edCols").hidden=EZ.m!=="adv";$("#lootBox").hidden=EZ.m!=="loot";
  ui.mode=EZ.m;
  stats.area(EZ.m==="easy"?"quick":EZ.m==="loot"?"loot":"editor");
  bumpRev();renderAdvExport();renderMD(); /* the module list reads the mode, so it needs a refresh when the mode flips */
  if(!quiet)ezSave();
  if(EZ.m==="easy"&&!quiet)ezRefresh();
  lootDraw();
  if(!quiet&&window.shSync)window.shSync();
}
function ezTouched(){
  bumpRev();ezSave();ezCode="";ezSync();ezPreview();renderAdvExport();if(!ezLinked())snap();if(dtOpen())renderDrops();if(window.shSync)window.shSync();
  clearTimeout(ezT);ezT=setTimeout(()=>{if(ezLinked())ezApply();},250);
}

/* page parts of this file: called once by app.js, in the order set there */
export function initEasy(){
(function ezInit(){
  /* a first visit (no Easy Mode state saved yet) starts from the Endgame defaults; a saved state stays as it is */
  try{if(localStorage.getItem(EZ_KEY)===null&&!EZ.s.pre&&!EZ.h){EZ.s=ezPreset("endgame",EZ.s);EZ.w=1;EZ.m="easy";}}catch(e){}
  ezBuild();
  const bx=$("#ezBox");
  $("#ezMode").addEventListener("click",e=>{const b=e.target.closest("button[data-ezm]");if(b)ezMode(b.dataset.ezm);});
  bx.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b||b.disabled)return;
    if(b.dataset.ezact){
      const a=b.dataset.ezact;
      if(a==="apply"){if(ownFilter()){ezAsk=true;ezPreview();}else if(ezApply())toast("Quick Setup rules applied. Ctrl+Z undoes it.");}
      else if(a==="replace"){if(ezApply()){toast("Quick Setup rules applied. Ctrl+Z undoes it.");if(wizAsk){wizAsk=false;ezCopy(true);if(window.wizFinish)window.wizFinish();}}}
      else if(a==="cancel"){ezAsk=false;wizAsk=false;ezPreview();}
      else if(a==="keep"){EZ.h="";ezSave();ezAsk=false;wizAsk=false;ezMode("adv");}
      else if(a==="adv")ezMode("adv");
      else if(a==="copy")ezCopy();
      else if(a==="bz")bzAsk();
      else if(a==="reset"){EZ.s=ezPreset(ezBase(EZ.s),EZ.s);ezTouched();toast("Reset to "+EZ_PRESETS[EZ.s.pre].name+" defaults. Your highlights and build stay. "+COPY.undo);}
      else if(a==="bzin"){const v=($("#ezBzIn").value||"").trim(),m=v.match(/buildz=([A-Za-z0-9_-]+)/)||v.match(/^([A-Za-z0-9_-]{20,})$/);
        if(!m){toast("This is not a valid build link.",true);return;}
        bzUnpack(m[1]).then(j=>{$("#ezBzIn").value="";bzEasy(j);}).catch(()=>toast("This is not a valid build link.",true));}
      else if(a==="demo"){fetch("data/demo-build.json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(j=>bzEasy(j)).catch(()=>toast("The demo build could not be loaded.",true));}
      else if(a==="clearall"){const s=EZ.s;EZ_ARCH.forEach(x=>{s.arch[x.k]=0;});s.bld=null;EZ.s=ezSane(s);ezTouched();toast("Highlights and build cleared. "+COPY.undo);}
      else if(a==="protect"){const s=EZ.s,all=s.keep.core&&s.keep.runes&&s.keep.tsw&&s.ga,v=all?0:1,before=JSON.parse(JSON.stringify(s));s.keep.core=s.keep.runes=s.keep.tsw=v;s.ga=v;if(ezOwnedChanged(before,s)&&s.pre)s.pre="custom";EZ.s=ezSane(s);ezTouched();}
      return;
    }
    if(b.dataset.ezmore!==undefined){const gi=+b.dataset.ezmore,on=!EZ_OPEN.has(gi);on?EZ_OPEN.add(gi):EZ_OPEN.delete(gi);b.closest(".ezg").classList.toggle("open",on);b.setAttribute("aria-expanded",on);b.textContent=on?"Less":"More ("+b.dataset.n+")";return;}
    const pick=b.dataset.ez||(b.dataset.eztag?"arch,"+b.dataset.eztag:"");
    if(!pick)return;
    const[k,v]=pick.split(","),s=EZ.s,before=JSON.parse(JSON.stringify(s));
    /* Sell needs a confirmation first (Caution); turning it off needs none */
    if((k==="hs"&&!s.hs)||(k==="gems"&&+v===2&&s.gems!==2)){
      const kind=k==="gems"?"gems":s.hn&&!s.hm?"normal":s.hm&&!s.hn?"magic":"normalmagic";
      askCaution([kind]).then(ok=>{if(ok){if(k==="hs")s.hs=1;else s.gems=2;if(s.pre)s.pre="custom";EZ.s=ezSane(s);ezTouched();}});return;}
    if(k==="pre"){if(EZ_PRESETS[v]){EZ.s=ezPreset(v,s);ezTouched();}return;}
    if(k==="nm"){if(v==="sell"&&!s.hs){const kind=s.hn&&!s.hm?"normal":s.hm&&!s.hn?"magic":"normalmagic";askCaution([kind]).then(ok=>{if(ok){s.hs=1;if(s.pre)s.pre="custom";EZ.s=ezSane(s);ezTouched();}});return;}
      if(v==="hide"&&s.hs){s.hs=0;if(s.pre)s.pre="custom";EZ.s=ezSane(s);ezTouched();}return;}
    if(k==="dr"){const want=v==="hide"?1:0;if(s.hr!==want){s.hr=want;if(s.pre)s.pre="custom";EZ.s=ezSane(s);ezTouched();}return;}
    if(k==="clear")EZ_ARCH.forEach(a=>{s.arch[a.k]=0;});
    else if(k==="arch")s.arch[v]=s.arch[v]?0:1;
    else if(k==="keep")s.keep[v]=s.keep[v]?0:1;
    else if(k==="t0"||k==="isz"){if(v==="all")s[k]=[];else s[k]=s[k].includes(v)?s[k].filter(x=>x!==v):s[k].concat(v);}
    else if(k==="ia"){if(v==="auto")s.ia=null;else if(v==="none")s.ia=[];else{const cur=s.ia===null?EZ_IDOLRARE.slice():s.ia;s.ia=cur.includes(v)?cur.filter(x=>x!==v):cur.concat(v);}}
    else if(k==="idol")s.idol=v;
    else if(k==="hn"||k==="hm")s[k]=s[k]?0:1;
    else if(k==="hs")s.hs=s.hs?0:1;
    else if(k==="ga"||k==="hr"||k==="hl")s[k]=s[k]?0:1;
    else if(k==="hls")s.hl=+v?1:0;
    else if(k==="gems")s.gems=s.gems===+v?0:+v;
        if(ezOwnedChanged(before,s)&&s.pre)s.pre="custom"; /* the preset owns these: Custom from here. Build buttons (arch) do not count. */
    EZ.s=ezSane(s);ezTouched();
  });
  const dt=$("#ezDet");dt.open=!!EZ.r;dt.addEventListener("toggle",()=>{EZ.r=dt.open?1:0;ezSave();});
  ezMode(EZ.m,true);
  /* setup wizard: the cockpit one step at a time. First visit (EZ.w) opens it; "Replay Setup Wizard" opens it again. */
  const wiz=wizMount({max:MAX_RULES,
    onOpen:()=>{EZ.w=1;ezSave();},
    onSkip:()=>{EZ.w=0;ezSave();ezPreview();},
    /* a filter of your own (not an untouched game preset such as the start filter, not the last Easy Mode output) is never replaced without asking, even when Easy Mode was never applied (audit E-01) */
    onDone:copy=>{EZ.w=0;ezSave();ezMode("easy");let ok=true;if(ownFilter()){ezAsk=true;wizAsk=true;ezPreview();ok=false;}else if(ezApply())toast("Quick Setup rules applied. Ctrl+Z undoes it.");else{ezPreview();ok=false;}if(copy)ezCopy(true);return ok&&copy;},
    onDrop:()=>dtModal(true),onAdv:()=>ezMode("adv"),onShare:()=>{$("#shMake").click();const p=$("#shPanel");if(p&&p.scrollIntoView)p.scrollIntoView({block:"nearest",behavior:"smooth"});}});
  window.wizRules=(n,b,t)=>{if(wiz)wiz.rules(n,b,t);};
  window.wizFinish=()=>{if(wiz)wiz.finish();};
  /* Start hub / Quick Search: "Quick Filter (Easy Mode)" opens the wizard (EZ.w=1); the cockpit keeps its replay button */
  window.wizStart=step=>{if(!wiz)return false;ezMode("easy");EZ.w=1;ezSave();wiz.open(step||1);ezPreview();return true;};
  if(wiz&&EZ.w&&EZ.m==="easy"){wiz.open(1);ezPreview();}
})();
}

export {ezNew,ezSetNew,ezOutdated,ezT,ezAsk,ezCode,ezShowCode,ownFilter,ezCopy,ezMode,ezTouched};
