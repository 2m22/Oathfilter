/* Start of the page: load the saved filter, mount the Start tab, the item builder and the Guide. */
import {mountStart,mountGuideTabs} from "./intro.js";
import {mountGuideVideos} from "./guide-video.js";
import {mountTestDrop} from "./testdrop-ui.js";
import {EZ,F,NAME_MAX,clip,EZ_PRESETS,ezPreset,PRESETS,decode,easyGen,ezHashF,ezLinked,uid,setF} from "./filter-engine.js";
import {li,$,toast} from "./dom.js";
import {esc} from "./texts.js";
import {S} from "./page-state.js";
import {PL} from "./rule-pick-ui.js";
import {openDropTest,renderDrops} from "./drop-test-ui.js";
import {fixOldFilter,setView,fullRender} from "./page-flow.js";
import {bzAsk,shOpenFromHash} from "./share-open-ui.js";
import {icRender,icOpen} from "./item-check-ui.js";
import {ezSetNew,ezMode,ezTouched} from "./easy-ui.js";

let hero=null,resumable=false; /* a filter was saved in this browser before this visit */ /* landing header, mounted in init */
let tdUi=null;

/* page parts of this file: called once by app.js, in the order set there */
export function initStart(){
(function init(){
  let start=null;
  let initWarn="";
  try{const c=localStorage.getItem("oathfilter4");if(c){resumable=true;const d=decode(c,Infinity);start=d.filter;initWarn=d.warn.join(" ");}}catch(e){try{const raw=localStorage.getItem("oathfilter4");if(raw)localStorage.setItem("oathfilter4-unreadable",raw);}catch(x){} /* the next save would overwrite the unreadable filter: keep its text */ initWarn="Your saved filter could not be read, so the default preset was loaded. The old text was kept in this browser.";}
  setF(start||PRESETS[4].build());F.rules.forEach(r=>{r.id=uid();if(!r.extra)r.extra=[];if(!r.m)r.m=[];});
  try{const nm=JSON.parse(localStorage.getItem("oathfilter-names")||"null");if(nm&&Array.isArray(nm.n)&&nm.c===localStorage.getItem("oathfilter4"))F.rules.forEach((r,i)=>{r.name=clip(nm.n[i]||"",NAME_MAX);});}catch(e){}
  fixOldFilter();
  S.cur=F.rules[0]?F.rules[0].id:null;
  ezSetNew(ezLinked()&&ezHashF({preset:"-1",rules:easyGen(EZ.s).rules})!==EZ.h);
  tdUi=mountTestDrop($("#tdHost"),{esc,li,onChange:icRender});
  /* START tab: every visit opens on it (a saved filter stays loaded; the Editor is one click away) */
  hero=mountStart($("#startHost"),{li,esc,go:(k,pre)=>{
    setView("edit");
    /* a strictness picked in the Start scene is set like a click on it in Quick Setup; without a pick the saved settings stay */
    if(k==="easy"){if(pre&&EZ_PRESETS[pre]){EZ.s=ezPreset(pre,EZ.s);ezTouched();}if(!(window.wizStart&&window.wizStart(pre?2:1)))ezMode("easy");$("#ezBox").scrollIntoView({block:"start",behavior:"smooth"});}
    else if(k==="adv"){ezMode("adv");$("#edCols").scrollIntoView({block:"start",behavior:"smooth"});}
    else if(k==="resume"){window.scrollTo({top:0});}
    else bzAsk();
  }});
  fullRender();setView("start");
  try{performance.mark("of:ready");performance.measure("of:init","of:app","of:ready");performance.measure("of:boot",{start:0,end:"of:ready"});}catch(e){}
  if(initWarn)toast(initWarn,true);
  if(PL.salvage())setTimeout(toast,initWarn?3700:0,"Some of your saved lists could not be read. The old text was kept in this browser.",true); /* after the other message, not over it */
  setTimeout(shOpenFromHash,0);
})();

{const f=$("#dtFold");if(f)f.addEventListener("toggle",()=>{if(f.open){renderDrops();icOpen();}});}
/* Guide topics are tabs; About shows its cards open */
const guideGo=k=>{if(k==="drop")openDropTest();else if(k==="io"||k==="modules")setView(k);else if(k==="copy"){setView("edit");$("#copyAdv").click();}else{setView("edit");ezMode(k);$(k==="easy"?"#ezBox":"#edCols").scrollIntoView({block:"start"});}};
mountGuideTabs($("#p-info"),{go:guideGo});
mountGuideVideos($("#gVid"),$("#gvDlg"),{li,go:guideGo,show:()=>setView("info")});
}

export {hero,resumable,tdUi};
