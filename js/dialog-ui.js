/* The dialog shared by links, build import, backup and the export check. */
import {$} from "./dom.js";
import {shBase} from "./share-ui.js";

/* opening a share link: preview first, nothing changes until the person says so */
let shTok=0,shPrev=null;const shrNext=()=>++shTok; /* a new link is being opened: older answers no longer count */
const shr=$("#shr");
let shrCb=null;const shrOnClose=f=>{shrCb=f;}; /* called once when the dialog closes or another dialog replaces it (the export gate waits on it) */
function shrShow(o){
  if(shrCb){const f=shrCb;shrCb=null;f();}
  if(shr.hidden)shPrev=document.activeElement;
  $("#shrT").textContent=o.title||"";$("#shrD").textContent=o.desc||"";$("#shrBody").innerHTML=o.body||"";
  const bt=$("#shrBt");bt.innerHTML="";
  (o.buttons||[]).forEach(b=>{const e=document.createElement("button");e.type="button";e.className="btn"+(b.cls?" "+b.cls:"");e.textContent=b.text;e.id=b.id||"";e.onclick=b.fn;bt.appendChild(e);});
  shr.hidden=false;const f=(o.focus&&bt.querySelector("#"+o.focus))||bt.querySelector("button");if(f)f.focus();}
function shrClose(){
  shTok++;shr.hidden=true;
  if(/^#(f|s|buildz)=/.test(location.hash)){try{history.replaceState(null,"",shBase());}catch(e){}}
  if(shPrev&&shPrev.focus&&shPrev.isConnected){try{shPrev.focus({preventScroll:true});}catch(e){}}shPrev=null;
  if(shrCb){const f=shrCb;shrCb=null;f();}}

/* page parts of this file: called once by app.js, in the order set there */
export function initDialog(){
shr.addEventListener("keydown",e=>{
  if(e.key==="Escape"){e.preventDefault();e.stopPropagation();shrClose();return;}
  if(e.key==="Enter"&&e.repeat){e.preventDefault();return;} /* still held from the step before: must not press the next dialog's button */
  if(e.key==="Tab"){const b=[...shr.querySelectorAll(".shcut,a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])")];if(!b.length)return;const i=b.indexOf(document.activeElement);e.preventDefault();b[(i+(e.shiftKey?-1:1)+b.length)%b.length].focus();}});
shr.addEventListener("pointerdown",e=>{if(e.target===shr)shrClose();});
}

export {shTok,shrNext,shrOnClose,shrShow,shrClose};
