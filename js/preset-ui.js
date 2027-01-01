/* Game presets: the dropdown and its question before it replaces a filter. */
import {ALPHA,COPY,F,PRESETS} from "./filter-engine.js";
import {$,toast} from "./dom.js";
import {esc} from "./texts.js";
import {setFilter} from "./page-flow.js";
import {ruleBody} from "./rule-text.js";

let presetDone=null;
function presetClose(){const a=$("#presetAsk");if(a){a.hidden=true;a.innerHTML="";}}
function presetShow(){const b=$("#presetLoaded");if(!b)return;const on=presetDone&&presetDone.sig===ruleBody(F);b.hidden=!on;b.textContent=on?"Loaded: "+presetDone.label:"";}
function presetLoad(i){const p=PRESETS[i];presetClose();if(p){setFilter(p.build());presetDone={label:p.label,sig:ruleBody(F)};presetShow();toast("Loaded preset: "+p.label+". "+COPY.undo);}}
function presetPick(i){
  const p=PRESETS[i],a=$("#presetAsk");if(!p){presetClose();return;}
  if(!F.rules.length||PRESETS.some(q=>ruleBody(q.build())===ruleBody(F))||!a){presetLoad(i);return;}
  const n=F.rules.length;a.hidden=false;a.dataset.pick=String(i);
  a.innerHTML=`<div class="ezbanner" role="alert"><b>Replace your current ${n} rule${n===1?"":"s"} with “${esc(p.label)}”?</b><p class="hint u-margin-6px-0-8px">The preset loads instead of your rules. Ctrl+Z brings them back.</p><div class="ezrow"><button type="button" class="btn gold" id="presetYes">Replace my filter</button><button type="button" class="btn" id="presetNo">Cancel</button></div></div>`;
  const y=$("#presetYes");if(y)y.focus();
}

/* page parts of this file: called once by app.js, in the order set there */
export function initPreset(){
$("#preset").innerHTML=`<option value="" disabled selected>Game presets…</option>`+PRESETS.map((p,i)=>[i,p.label]).sort(ALPHA).map(o=>`<option value="${o[0]}">${o[1]}</option>`).join("");
}

export {presetClose,presetShow,presetLoad,presetPick};
