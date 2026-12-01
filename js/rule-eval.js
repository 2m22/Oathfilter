/* Rule evaluation for the Drop Test: which rules apply (Easy preview or the active filter), evaluate() and its cache (REV).
   Part of the filter engine (split from js/filter-engine.js, which re-exports everything as before). */
import {MAX_RULES} from "./config.js";
import {easyGen} from "./easy-gen.js";
import {EZ} from "./easy-state.js";
import {F} from "./presets.js";
import {NEVER_HIDDEN,matches} from "./rule-match.js";
/* Drop Test source: in Easy Mode the Easy preview rules (when they fit the rule limit), otherwise the active filter F. Cached per REV. */
const SIM={rev:-1,m:"",rules:null,easy:false,n:0};
function simRules(){
  const em=typeof EZ!=="undefined"&&!!EZ&&EZ.m==="easy",k=em?"e":"a";
  if(SIM.rules&&SIM.rev===REV&&SIM.m===k)return SIM;
  SIM.rev=REV;SIM.m=k;SIM.rules=F.rules;SIM.easy=false;SIM.n=0;
  if(em){try{const g=easyGen(EZ.s);SIM.n=g.rules.length;if(g.rules.length<=MAX_RULES){SIM.rules=g.rules;SIM.easy=true;}}catch(e){}}
  return SIM;
}
function evaluate(it){
  const RL=simRules().rules;
  for(let i=0;i<RL.length;i++){
    const r=RL[i];if(!r.on)continue;
    if(matches(r,it)){
      if((r.action===0||r.action===4||r.action===5)&&NEVER_HIDDEN(it))return{v:1,i,guard:true,col:r.colour};
      return{v:r.action,i,col:r.colour};
    }
  }
  return{v:1,i:-1,col:0};
}

/* evaluation cache: results are reused until a rule changes (REV goes up) */
let REV=0;
const evalC=it=>{if(it._rv!==REV){it._e=evaluate(it);it._rv=REV;}return it._e;};
function bumpRev(){return ++REV;}

export {SIM,simRules,evaluate,REV,evalC,bumpRev};
