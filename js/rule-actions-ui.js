/* Actions on rules that need a question or a start choice: switch on, Sell caution, new rule, clear. */
import {sellKind} from "./modules.js";
import {newRuleIndex} from "./ergo.js";
import {COPY,F,MAX_RULES,mset,newRule,uid} from "./filter-engine.js";
import {S,curRule,V} from "./page-state.js";
import {$,toast} from "./dom.js";
import {ALL_GEAR,summary} from "./rule-text.js";
import {setView,fullRender,touch} from "./page-flow.js";
import {renderRows,revealRule} from "./rule-list-ui.js";

/* Sell confirmation: a Vue dialog; without Vue the browser confirm is used. Resolves true only when the user confirms. */
let showCaution=kinds=>Promise.resolve(window.confirm("Caution: Sell sells matching items automatically when they land. A broad or misordered rule can sell items you wanted. Use Sell?"));const setCaution=f=>{showCaution=f;};
/* asked once per browser session: after the first "yes" the answer is remembered; Cancel is not remembered */
const SELL_OK="oathfilter-sell-ok";let sellOk=false;
async function askCaution(kinds){
  if(sellOk)return true;
  try{if(sessionStorage.getItem(SELL_OK))return true;}catch(e){}
  const ok=await showCaution(kinds);
  if(ok){sellOk=true;try{sessionStorage.setItem(SELL_OK,"1");}catch(e){}}
  return ok;
}
/* turn a rule on or off; switching a Sell rule on asks for the Caution confirmation first. Resolves true when the state changed. */
async function setRuleOn(r,want){
  if(!r||(!!r.on)===!!want)return false;
  if(want){const k=sellKind(Object.assign({},r,{on:1}));if(k&&!(await askCaution([k]))){renderRows();return false;}}
  r.on=want?1:0;if(r===curRule()&&$("#f-on"))$("#f-on").checked=!!r.on;touch();return true;
}

/* "+ New rule": start choices. A blank or base rule stays off until its first condition, a hide rule stays off until the person switches it on. */
const TILES={gear:{rarity:4,action:2},jewellery:{type:3,rarity:4,action:2},uniques:{rarity:5,action:2,m:{r:1}},idols:{type:14,action:2},bases:{action:1,add:"b"},hide:{rarity:3,action:0},blank:{}};
function addRuleFrom(key){
  const t=TILES[key];if(!t||F.rules.length>=MAX_RULES){toast(COPY.limit,true);return;}
  F.preset="-1";const r=newRule({on:0});r.id=uid();["type","rarity","action"].forEach(k=>{if(t[k]!==undefined)r[k]=t[k];});Object.entries(t.m||{}).forEach(([k,v])=>mset(r,k,v));
  F.rules.splice(newRuleIndex(F.rules),0,r);
  const hide=key==="hide",now=summary(r)!==ALL_GEAR&&!hide;r.on=now?1:0;
  S.fresh=now?null:r.id;S.freshOff=hide;S.cur=r.id;S.open=true;if(t.add)S.added.add(r.id+":"+t.add);revealRule(r.id);V.filter="all";V.q="";$("#rq").value="";V.act=false;V.view==="edit"||setView("edit");fullRender();
  const row=document.querySelector('#rows .rc[data-rid="'+r.id+'"]'),f=$("#editor select[data-f]");if(row)row.scrollIntoView({block:"start"});if(f)f.focus({preventScroll:true});
  toast(now?"New rule added.":hide?"New hide rule. It is off until you switch it on.":"New rule. It switches on as soon as you set a condition.");
}

/* page parts of this file: called once by app.js, in the order set there */
export function initRuleActions(){
$("#clearF").onclick=()=>{if(!F.rules.length){toast("The filter is already empty.");return;}F.preset="-1";F.rules=[];S.cur=null;S.open=false;fullRender();toast("Filter cleared. "+COPY.undo);};
}

export {setCaution,askCaution,setRuleOn,addRuleFrom};
