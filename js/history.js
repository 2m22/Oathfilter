/* Undo, saving in this browser, and the question when another tab changed the filter. */
import {ezFreeze} from "./easy-state.js";
import {COPY,F,NAME_MAX,clip,decode,encode,ezRestore,ezSave,ezSnap,uid,setF} from "./filter-engine.js";
import {S} from "./page-state.js";
import {$,toast} from "./dom.js";
import {account} from "./modules-page-ui.js";
import {fullRender} from "./page-flow.js";
import {ezT} from "./easy-ui.js";

const H=[];

const packState=f=>JSON.stringify({c:encode(f),n:f.rules.map(r=>r.name||""),e:ezSnap()});
function unpackState(str){let o=null;try{o=JSON.parse(str);}catch(e){}
  const f=decode(o&&typeof o.c==="string"?o.c:str).filter;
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
function save(){snap();if(stale)return;try{const c=encode(F);localStorage.setItem("oathfilter4",c);
    if(F.rules.some(r=>r.name))localStorage.setItem("oathfilter-names",JSON.stringify({c,n:F.rules.map(r=>r.name||"")}));else localStorage.removeItem("oathfilter-names");if(account)account.changed();}catch(e){if(!save.warned){save.warned=1;toast(COPY.storage+" Copy the filter code to keep it.",true);}}}

/* Another tab saved the filter: this tab stops writing until the person decides, so one click here cannot throw that work away */
let stale=false;
const namesNow=()=>F.rules.some(r=>r.name)?JSON.stringify({c:encode(F),n:F.rules.map(r=>r.name||"")}):null;
function goStale(){
  stale=true;ezFreeze(true);
  const d=document.createElement("div");d.className="stalebar";d.setAttribute("role","alert");
  d.innerHTML='<span>This filter was changed in another tab. Nothing is saved here until you choose.</span><button type="button" class="btn gold">Reload</button><button type="button" class="btn">Keep this version</button>';
  const[re,keep]=d.querySelectorAll("button");
  re.onclick=()=>location.reload();
  keep.onclick=()=>{d.remove();stale=false;ezFreeze(false);ezSave();save();};
  document.body.append(d);
}
let nameT=null;/* a rule name is saved once the typing pauses */function saveNameSoon(){clearTimeout(nameT);nameT=setTimeout(()=>{nameT=null;save();window.shSync();},500);}

/* page parts of this file: called once by app.js, in the order set there */
export function initHistory(){
addEventListener("storage",e=>{if(stale)return;if((e.key==="oathfilter4"&&e.newValue!==encode(F))||(e.key==="oathfilter-names"&&e.newValue!==namesNow()))goStale();});
}

export {H,snap,undo,save,stale,saveNameSoon};
