/* Shared state of the page: S (editor), V and ui (views, kept in step with the page by initPageState), the translator, and the rule being edited.
   A leaf: it imports no other page part, so every part can use it. */
import {createI18n} from "./i18n.js";
import {F,LX,MAX_RULES,ezUseStorage} from "./filter-engine.js";
import {$,$$} from "./dom.js";

try{ezUseStorage(localStorage);}catch(e){} /* blocked storage: Quick Setup works, nothing is remembered */
const I18N=createI18n(()=>LX.ui3);
const tx=(s,v)=>I18N.tx(s,v);
const S={hlOnly:false,open:false,pal:null,shut:new Set(),looks:new Map(),grp:new Map(),fresh:null,cur:null,items:[],tab:"code"};
/* the module workshop borrows the rule panel: while it is open the panel works on its draft rule, never on the filter */
let wsUi=null;const setWorkshop=u=>{wsUi=u;};
const inWs=()=>!!wsUi&&wsUi.active();
const curRule=()=>inWs()?wsUi.rule():F.rules.find(r=>r.id===S.cur)||null;

/* ---- view ---- */
/* ---- reactive UI state (Vue 3). The DOM that only mirrors this state (tabs, panels, rule filter, Active only, mode switch, rule counter) is driven by synchronous effects below, so it always follows the state and no render function has to remember to update it. If the Vue module cannot be loaded, a tiny stand-in with the same two functions keeps the page working. ---- */
let Vue=null;try{Vue=await import("vue");}catch(e){console.warn("Vue could not be loaded, using the built-in fallback.");}
const _fx=new Set();
const {reactive,watchEffect}=Vue?{reactive:Vue.reactive,watchEffect:f=>Vue.watchEffect(f,{flush:"sync"})}
  :{reactive:o=>new Proxy(o,{set(t,k,v){const ch=t[k]!==v;t[k]=v;if(ch)_fx.forEach(f=>f());return true;}}),watchEffect:f=>{_fx.add(f);f();}};
const V=reactive({filter:"all",q:"",view:"edit",act:false});
const ui=reactive({mode:"adv",count:0,max:MAX_RULES});
S.pk={b:"",a:"",na:"",rn:""};S.fit=1;S.baseFit=true;S.redBase=true;S.sc=""; /* named-line list (default 1, so choosing an item type filters at once): 0 all mods, 1 can roll on the rule's item type, 2 only on it */
S.added=new Set(); /* conditions opened by hand, "ruleId:key" */

/* page parts of this file: called once by app.js, in the order set there */
export function initPageState(){
watchEffect(()=>{const v=V.view;$$(".panel").forEach(p=>p.hidden=p.id!=="p-"+v);queueMicrotask(()=>document.dispatchEvent(new Event("scroll")));$$("#nav button").forEach(b=>{const on=b.dataset.view===v;b.setAttribute("aria-selected",on);b.tabIndex=on?0:-1;});});
watchEffect(()=>{const f=V.filter;$$("#rfilter button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.rf===f));});
watchEffect(()=>{const a=$("#rfAct");if(a)a.setAttribute("aria-pressed",V.act);});
watchEffect(()=>{const m=ui.mode;$$("#ezMode button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.ezm===m?"true":"false"));});
watchEffect(()=>{const n=ui.count,mx=ui.max,cap=$("#cap"),pct=mx>0?Math.min(100,Math.round(n/mx*100)):0;cap.classList.toggle("warn",n>=170&&n<=mx);cap.classList.toggle("over",n>mx);cap.innerHTML=`<span class="hint">Rules</span><span class="cap-bar" aria-hidden="true"><i style="width:${pct}%"></i></span><b class="gold-t" style="font-size:17px">${n} / ${mx}</b>`;});
}

export {I18N,tx,S,wsUi,setWorkshop,inWs,curRule,Vue,watchEffect,V,ui};
