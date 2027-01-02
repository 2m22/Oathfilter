/* Import tab: load a filter code. */
import {importLimitNote,sellCaution} from "./modules.js";
import {F,decode} from "./filter-engine.js";
import {$,toast} from "./dom.js";
import {setView,setFilter} from "./page-flow.js";
import {ezMode} from "./easy-ui.js";
import {askCaution} from "./rule-actions-ui.js";

let pendingImport=null;
/* a pasted code can sell items: ask first, like a shared link does */
const doLoad=async g=>{const k=sellCaution(g.filter.rules);if(k.length&&!(await askCaution(k.map(s=>s.kind))))return;const m=$("#loadMsg");setFilter(g.filter);ezMode("adv");/* an imported code is an Advanced filter: Copy and Share must use it, not the Easy preview (Easy choices stay saved) */m.className="toast";m.textContent="Loaded "+g.filter.rules.length+" rules. "+g.notes.join(" ")+" Undo is in the Editor.";$("#loadConf").hidden=true;pendingImport=null;setView("edit");toast("Loaded "+g.filter.rules.length+" rules.");$("#edCols").scrollIntoView({block:"start"});};
/* Import tab: name a code over the rule limit right away (Copy and Share still run the full check) */
let impLimT=null;function impLimit(){const w=$("#impLim"),t=importLimitNote($("#codeIn").value);w.textContent=t;w.hidden=!t;}

/* page parts of this file: called once by app.js, in the order set there */
export function initImport(){
$("#load").onclick=()=>{const m=$("#loadMsg");try{const g=decode($("#codeIn").value);
  if(!g.filter.rules.length){$("#loadConf").hidden=true;pendingImport=null;m.className="toast bad";m.textContent="This code holds no rules, so nothing was loaded.";return;}
  if(F.rules.length){pendingImport=g;$("#loadConfT").textContent="This replaces your current filter ("+F.rules.length+" rule"+(F.rules.length>1?"s":"")+") with "+g.filter.rules.length+" imported rule"+(g.filter.rules.length===1?"":"s")+". Copy its filter code first if you want to keep it.";$("#loadConf").hidden=false;m.textContent="";m.className="toast";}
  else doLoad(g);}catch(err){$("#loadConf").hidden=true;m.className="toast bad";m.textContent=err.message;}};
$("#loadYes").onclick=()=>{if(pendingImport)doLoad(pendingImport);};
$("#loadNo").onclick=()=>{$("#loadConf").hidden=true;pendingImport=null;};
$("#codeIn").addEventListener("input",()=>{$("#loadConf").hidden=true;pendingImport=null;clearTimeout(impLimT);impLimT=setTimeout(impLimit,250);});
}
