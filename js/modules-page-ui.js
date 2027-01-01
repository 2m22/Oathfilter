/* Connects the module pages, the workshop, the community modules and the account with the filter. */
import {fitRules,placeAt} from "./modules.js";
import {MODULE_MAX,LEGACY_SAVED_MAX} from "./config.js";
import {mountModuleUi} from "./module-ui.js";
import {mountCaution} from "./caution-ui.js";
import {mountWorkshop} from "./workshop.js";
import {initAccount} from "./account.js";
import {initCommunity} from "./community.js";
import {COPY,EZ,F,MAX_RULES,decode,easyGen,encode,ezRestore,ezSane,ezSnap,uid} from "./filter-engine.js";
import {tx,S,wsUi,setWorkshop,inWs,Vue,watchEffect,V} from "./page-state.js";
import {li,$,toast} from "./dom.js";
import {setCaution,askCaution} from "./rule-actions-ui.js";
import {setView,setFilter,fullRender} from "./page-flow.js";
import {renderEditor} from "./rule-edit-ui.js";
import {undo,stale} from "./history.js";
import {mdDescribe} from "./rule-text.js";
import {mdShare} from "./share-ui.js";
import {ownFilter,ezMode} from "./easy-ui.js";

let account; /* set by initAccount below; save() tells it about edits (opt-in sync) */
/* ---- modules: reusable groups of rules (localStorage only, same code format as local filters) ---- */
const MD={key:"oathfilter-modules",max:MODULE_MAX,
  all(){try{const a=JSON.parse(localStorage.getItem(this.key)||"[]");return Array.isArray(a)?a.filter(x=>x&&typeof x.id==="string"&&typeof x.name==="string"&&typeof x.c==="string"):[];}catch(e){return [];}},
  put(a){try{localStorage.setItem(this.key,JSON.stringify(a));return true;}catch(e){return false;}}};
let mdUi=null;
function renderMD(){if(mdUi)mdUi.refresh();}
/* the workshop replaces the card page while it is open */
function wsShow(id){$("#mdPage").hidden=true;wsUi.show(id);}
/* insert rules into the filter (the module cards and the pre-insert check are in module-ui.js; shared links use this too) */
function mdPlace(rs,name,pos="after",tail=[]){ /* pos: "top" | "after" | "end" | a rule index (0 = before the first rule) */
  if(typeof EZ!=="undefined"&&EZ.m==="easy")return false;
  const n=rs.length+tail.length,tot=F.rules.length+n;
  if(tot>MAX_RULES){toast(F.rules.length+" + "+n+" = "+tot+" / "+MAX_RULES+". Delete "+(tot-MAX_RULES)+" rule"+(tot-MAX_RULES===1?"":"s")+" first.",true);return false;}
  const fit=fitRules(rs),end=fitRules(tail);rs=fit.rules;fit.notes.push(...end.notes);
  const at=placeAt(F.rules,pos,S.cur);
  rs.concat(end.rules).forEach(r=>{r.id=uid();if(!r.extra)r.extra=[];if(!r.m)r.m=[];});
  F.preset="-1";F.rules.splice(at,0,...rs);F.rules.push(...end.rules);rs=rs.concat(end.rules);S.cur=rs[0].id;S.open=true;S.shut.clear();V.filter="all";V.q="";$("#rq").value="";
  fullRender();toast("Inserted "+rs.length+" rule"+(rs.length===1?"":"s")+(name?" from “"+name+"”":"")+". "+COPY.undo);
  if(fit.notes.length)toast(fit.notes[0],true);
  return true;
}
let openCommunity=null;
/* ---- old local filters: read-only, copied into modules once ---- */
const LF={key:"oathfilter-saved",max:LEGACY_SAVED_MAX,
  all(){try{const a=JSON.parse(localStorage.getItem(this.key)||"[]");return Array.isArray(a)?a.filter(x=>x&&typeof x.id==="string"&&typeof x.name==="string"&&typeof x.c==="string"):[];}catch(e){return [];}},
  put(a){try{localStorage.setItem(this.key,JSON.stringify(a));return true;}catch(e){return false;}}};

/* page parts of this file: called once by app.js, in the order set there */
export function initModulesPage(){
if(Vue){
  mdUi=mountModuleUi(Vue,{F:()=>F,curId:()=>S.cur,easy:()=>typeof EZ!=="undefined"&&EZ.m==="easy",insert:(rs,pos,name,tail)=>mdPlace(rs,name,pos,tail),tx:s=>tx(s),
    undo,go:v=>setView(v),toRules:()=>ezMode("adv"),describe:r=>mdDescribe(r).title,caution:kinds=>askCaution(kinds),icon:n=>li(n),opener:()=>$("#mdOpen"),
    replace:(rs,name)=>{setFilter({preset:"-1",rules:fitRules(rs).rules});toast("Started from “"+name+"” ("+rs.length+" rule"+(rs.length===1?"":"s")+"). "+COPY.undo);},
    toast,share:mdShare,community:()=>openCommunity,workshop:id=>{setView("modules");wsShow(id);},hasDraft:()=>!!wsUi&&wsUi.hasDraft(),store:MD,storageMsg:COPY.storage,copyBlocked:COPY.blocked+" Select the text and press Ctrl+C."},$("#mdHost"));
  setWorkshop(mountWorkshop({store:MD,filter:()=>F.rules,describe:r=>mdDescribe(r).title,paintEditor:()=>renderEditor(),share:mdShare,editor:$("#editor"),home:$("#edWrap"),
    changedList:()=>{if(!wsUi.active()){$("#mdPage").hidden=false;renderEditor();}renderMD();},storageMsg:COPY.storage,copyBlocked:COPY.blocked+" Select the text and press Ctrl+C."},$("#wsPage")));
  setCaution(mountCaution(Vue,$("#cautionHost")));
  $("#mdOpen").onclick=()=>mdUi.open();
  watchEffect(()=>mdUi.setPage(V.view==="modules"));
}else{
  $("#t-modules").hidden=true;
  $("#mdOpen").onclick=()=>toast("The module organizer needs the Vue library, which could not be loaded. Check your connection and reload the page.",true);
}
$("#mdOpen .mdm-ei").innerHTML=li("layers");
account=initAccount({snapshot:()=>JSON.stringify({c:encode(F),names:F.rules.map(r=>r.name||""),e:ezSnap()}),
  recipe:t=>{try{const e=JSON.parse(t);return JSON.stringify([ezSane(e.s),e.h||""]);}catch(x){return "";}},
  apply:(g,data)=>{g.filter.e=JSON.parse(data).e;ezRestore(g.filter);setFilter(g.filter);},
  disposable:()=>!ownFilter()&&!F.rules.some(r=>r.name),held:()=>stale||inWs(),filter:()=>F,own:()=>ownFilter(),preview:()=>EZ.m==="easy"&&V.view==="edit"?{preset:"-1",rules:easyGen(EZ.s).rules}:null,encode,decode,uid,toast,modules:MD,refreshModules:renderMD,
  load:g=>{setFilter(g.filter);ezMode("adv");setView("edit");},
  community:api=>{openCommunity=initCommunity(api,{modules:MD,refreshModules:renderMD,uid,toast,caution:kinds=>askCaution(kinds)});if(mdUi)mdUi.refresh();}},$("#accHead"));
(function(){try{if(localStorage.getItem("oathfilter-lf-moved"))return;const old=LF.all();if(old.length){const a=MD.all();old.slice().reverse().forEach(x=>{if(a.length>=MD.max)return;let n=x.name,k=2;while(a.some(y=>y.name.toLowerCase()===n.toLowerCase()))n=x.name.slice(0,34)+" ("+k++ +")";a.unshift({id:"m"+x.id,name:n,c:x.c,n:x.n,t:x.t||Date.now()});});if(!MD.put(a))return;}localStorage.setItem("oathfilter-lf-moved","1");renderMD();}catch(e){}})();
}

export {account,MD,renderMD,mdPlace};
