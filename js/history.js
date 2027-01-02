/* Undo, saving in this browser, and the question when another tab changed the filter. */
import {ezFreeze,ezLoad} from "./easy-state.js";
import {COPY,F,NAME_MAX,clip,decode,encode,EZ,EZ_KEY,ezRestore,ezSave,ezSnap,uid,setF,bumpRev} from "./filter-engine.js";
import {S} from "./page-state.js";
import {$,toast} from "./dom.js";
import {account} from "./modules-page-ui.js";
import {fullRender} from "./page-flow.js";
import {ezT} from "./easy-ui.js";
import {copyFilter} from "./export-ui.js";
import {ezRefresh} from "./easy-view-ui.js";

const H=[];

const packState=f=>JSON.stringify({c:encode(f),n:f.rules.map(r=>r.name||""),e:ezSnap()});
function unpackState(str){let o=null;try{o=JSON.parse(str);}catch(e){}
  const f=decode(o&&typeof o.c==="string"?o.c:str,Infinity).filter;
  if(o&&Array.isArray(o.n))f.rules.forEach((r,i)=>{r.name=clip(o.n[i]||"",NAME_MAX);});
  if(o&&o.e&&typeof o.e==="object")f.e=o.e;
  return f;}
function snap(){const c=packState(F);if(H[H.length-1]!==c){H.push(c);if(H.length>60)H.shift();}$("#undo").disabled=H.length<2;}
function undo(){
  if(nameT){clearTimeout(nameT);nameT=null;save();} /* a name still being typed is its own step, not part of the one before */
  if(H.length<2)return;clearTimeout(ezT);H.pop();const at=Math.max(0,F.rules.findIndex(r=>r.id===S.cur));
  setF(unpackState(H[H.length-1]));ezRestore(F);F.rules.forEach(r=>{r.id=uid();if(!r.extra)r.extra=[];if(!r.m)r.m=[];});
  S.cur=F.rules.length?F.rules[Math.min(at,F.rules.length-1)].id:null;fullRender();toast("Undone.");
}
function save(){snap();if(stale)return;let failed=false;
  try{const c=encode(F);localStorage.setItem("oathfilter4",c);
    if(F.rules.some(r=>r.name))localStorage.setItem("oathfilter-names",JSON.stringify({c,n:F.rules.map(r=>r.name||"")}));else localStorage.removeItem("oathfilter-names");}catch(e){failed=true;}
  unsaved(failed);if(account)account.changed();} /* the account sync still works when this browser keeps nothing */

/* Saving failed: the notice stays until a save works again or the player closes it. A short message was easy to miss, and everything after it was lost. */
let bar=null,closed=false;
function unsaved(on){
  if(!on){closed=false;if(bar){bar.remove();bar=null;}return;}
  if(bar||closed)return;
  bar=document.createElement("div");bar.className="stalebar";bar.id="unsaved";bar.setAttribute("role","alert");
  bar.innerHTML='<span></span><button type="button" class="btn gold">Copy filter code</button><button type="button" class="btn">Close</button>';
  bar.querySelector("span").textContent=COPY.storage+" Copy the filter code to keep it.";
  const[copy,shut]=bar.querySelectorAll("button");
  copy.onclick=()=>copyFilter(F.rules,F.preset);
  shut.onclick=()=>{closed=true;bar.remove();bar=null;};
  document.body.append(bar);
}

/* Another tab saved the filter: this tab stops writing until the person decides, so one click here cannot throw that work away */
let stale=false;
const namesNow=()=>F.rules.some(r=>r.name)?JSON.stringify({c:encode(F),n:F.rules.map(r=>r.name||"")}):null;
function goStale(){
  stale=true;ezFreeze(true);unsaved(false);
  const d=document.createElement("div");d.className="stalebar";d.setAttribute("role","alert");
  d.innerHTML='<span>This filter was changed in another tab. Nothing is saved here until you choose.</span><button type="button" class="btn gold">Reload</button><button type="button" class="btn">Keep this version</button>';
  const[re,keep]=d.querySelectorAll("button");
  re.onclick=()=>location.reload();
  keep.onclick=()=>{d.remove();stale=false;ezFreeze(false);ezSave();save();};
  document.body.append(d);
}
let nameT=null;/* a rule name is saved once the typing pauses */function saveNameSoon(){clearTimeout(nameT);nameT=setTimeout(()=>{nameT=null;save();window.shSync();},500);}

/* Another tab changed the Quick Setup choices but not the filter: take them over, or the next click here would write the old ones back.
   Waits first, because choices that do change the filter save it a moment later, and then goStale() asks instead. */
let adoptT=null;
function adoptChoices(){
  const o=ezLoad(),now=JSON.stringify([EZ.s,EZ.h]);
  if(stale||JSON.stringify([o.s,o.h])===now)return;
  EZ.s=o.s;EZ.h=o.h;bumpRev();ezRefresh();snap();
}

/* page parts of this file: called once by app.js, in the order set there */
export function initHistory(){
addEventListener("storage",e=>{if(stale)return;
  if(e.key===EZ_KEY&&e.newValue){clearTimeout(adoptT);adoptT=setTimeout(adoptChoices,1500);return;}
  if((e.key==="oathfilter4"&&e.newValue!==encode(F))||(e.key==="oathfilter-names"&&e.newValue!==namesNow()))goStale();});
}

export {H,snap,undo,save,stale,saveNameSoon};
