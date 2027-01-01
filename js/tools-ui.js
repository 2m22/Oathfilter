/* Connects the rule check, Quick Search and the feedback form with the filter. */
import {mountFeedback} from "./feedback.js";
import {pageSnapshot} from "./snapshot.js";
import {FEEDBACK} from "./config.js";
import {mountCheckUi} from "./check-ui.js";
import {mountQuickSearch,searchBar} from "./quick-search.js";
import {COPY,DATA,EZ,F,LANG,LINEN,LINE_HAY,MAX_RULES,DATA_BUILD,REDLAB,PRESETS,UNIQUES,simRules} from "./filter-engine.js";
import {DC} from "./drop-ocr.js";
import {tx,Vue,V} from "./page-state.js";
import {li,$,$$,toast} from "./dom.js";
import {esc} from "./texts.js";
import {summary,actWord,mdDescribe} from "./rule-text.js";
import {openDropTest} from "./drop-test-ui.js";
import {setView,touch} from "./page-flow.js";
import {tdUi} from "./start-ui.js";
import {renderRows} from "./rule-list-ui.js";
import {renderEditor} from "./rule-edit-ui.js";
import {presetLoad} from "./preset-ui.js";
import {bzAsk} from "./share-open-ui.js";
import {icRender,icShowWay,dcShowRule} from "./item-check-ui.js";
import {ezMode} from "./easy-ui.js";

/* Rule check dialog (js/check-ui.js): conflicts found from the rules alone, Jump to rule, one-click fixes */
let chkUi=null;

/* page parts of this file: called once by app.js, in the order set there */
export function initTools(){
if(Vue){chkUi=mountCheckUi(Vue,{rules:()=>F.rules,easy:()=>typeof EZ!=="undefined"&&EZ.m==="easy",describe:r=>mdDescribe(r).title,icon:n=>li(n),jump:id=>dcShowRule(id,"highlight-flash"),
  apply:(rs,what)=>{F.rules.splice(0,F.rules.length,...rs);touch();renderEditor();toast(what+". "+COPY.undo);}},$("#chkHost"));}
$("#chkOrder").onclick=()=>{if(chkUi)chkUi.open();else toast("The rule check needs the Vue library, which could not be loaded. Check your connection and reload the page.",true);};
/* Quick Search (Ctrl+K): pages, actions, Guide topics and the rules of the active filter */
{
  $("#qsHead").outerHTML=searchBar("qsbar-head");
  const startGo=k=>{
    if(k==="easy"){setView("edit");if(!(window.wizStart&&window.wizStart()))ezMode("easy");$("#ezBox").scrollIntoView({block:"start",behavior:"smooth"});}
    else if(k==="adv"){setView("edit");ezMode("adv");$("#edCols").scrollIntoView({block:"start",behavior:"smooth"});}
    else{setView("edit");bzAsk();}};
  const PAGES=[["start","Start"],["edit","Editor"],["io","Import filter"],["modules","Modules"],["info","Guide"]];
  const qsItems=()=>[
    ...PAGES.map(([v,t])=>({g:"Pages",t,k:"view:"+v,x:{io:"import code share",modules:"module"}[v]||""})),
    {g:"Actions",t:"Quick Setup",k:"easy",x:"preset strictness leveling endgame uber strict"},{g:"Actions",t:"Rule Editor",k:"adv"},{g:"Actions",t:"Import Build",k:"build"},
    {g:"Actions",t:"Check rules",k:"check"},{g:"Actions",t:"Drop Tester & screenshot check",k:"drop"},
    {g:"Actions",t:"Copy filter code",k:"click:copyAdv",x:"export code"},{g:"Actions",t:"Share",k:"click:shMake",x:"share link"},{g:"Actions",t:"Download backup",k:"click:bkSave"},{g:"Actions",t:"Restore Backup",k:"click:bkLoad"},
    ...$$("#p-info [data-gtab]").map(b=>({g:"Guide topics",t:b.textContent.trim(),k:"guide:"+b.dataset.gtab})),
    ...F.rules.map((r,i)=>({g:"Rules",t:"#"+(i+1)+" "+((r.name||"").trim()||summary(r).replace(/<[^>]+>/g,"")),k:"rule:"+r.id,x:summary(r).replace(/<[^>]+>/g,"")+" "+actWord(r.action)}))];
  const qsGo=k=>{
    if(k.startsWith("view:"))setView(k.slice(5));
    else if(k.startsWith("guide:")){setView("info");const b=$('#p-info [data-gtab="'+k.slice(6)+'"]');if(b)b.click();}
    else if(k.startsWith("rule:"))dcShowRule(F.rules.find(r=>String(r.id)===k.slice(5))?.id);
    else if(k==="check"){setView("edit");ezMode("adv");$("#chkOrder").click();}
    else if(k==="drop")openDropTest();
    else if(k.startsWith("click:")){const id=k.slice(6);if(id.startsWith("bk"))setView("io");else{setView("edit");if(id==="shMake")ezMode("adv");}$("#"+id).click();}
    else if(k.startsWith("preset:")){setView("edit");ezMode("adv");presetLoad(+k.slice(7));}
    else if(k.startsWith("affix:")){setView("edit");ezMode("adv");const n=LINEN[k.slice(6)]||"";V.filter="all";V.act=false;V.q=n;$("#rq").value=n;renderRows();$("#edCols").scrollIntoView({block:"start",behavior:"smooth"});}
    else if(k.startsWith("base:"))qsItem({base:k.slice(5),rar:"R"});
    else if(k.startsWith("red:")){const u=UNIQUES.find(x=>x.id===k.slice(4));if(u)qsItem({base:u.base.id,rar:"U",red:u.id,lvl:u.lvl});}
    else startGo(k);};
  /* a base or red opens in the single item check: it answers what the filter does with that item */
  const qsItem=s=>{openDropTest("#itemCheck");icShowWay("build");if(!tdUi.load(Object.assign({lvl:84,lines:[],red:"",sockets:0,truesworn:false,core:false,runebase:false},s)))toast("The item builder cannot show this item.",true);else icRender();};
  mountQuickSearch($("#qsHost"),{items:qsItems,go:qsGo,esc,catalog:()=>({data:{lines:DATA.lines,bases:DATA.bases,reds:DATA.reds.filter(r=>UNIQUES.some(u=>u.id===r[0]))},lineHay:LINE_HAY,redLab:REDLAB,presets:PRESETS}),placeholder:"Search pages, rules, Guide topics, affixes, bases, reds and presets"});
}

/* ---- feedback form (footer): only the context named in the form goes along ---- */
if(FEEDBACK.on){$("#fbWrap").hidden=false;mountFeedback({tx:s=>tx(s),snapshot:()=>pageSnapshot("#fbHost,#gt"),readerImage:()=>DC.file||null,context:()=>{
  const em=!!EZ&&EZ.m==="easy",sr=em?simRules():null,rules=sr&&sr.easy?sr.rules:F.rules;
  return{build:DATA_BUILD.build,mode:em?"easy":"adv",lang:LANG,rules:sr&&sr.n?sr.n:F.rules.length,max:MAX_RULES,modules:rules.some(r=>r.type===17)?["gems"]:[],viewport:innerWidth+"x"+innerHeight};
}},$("#fbHost"),$("#fbOpen"));}
}
