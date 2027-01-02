/* The prompt for a new version of the page and the list of what is new. */
import {$} from "./dom.js";
import {esc} from "./texts.js";
import {save} from "./history.js";

/* update check: the build step writes the commit id into <meta name="of-build"> and into version.json next to this page */
const metaOf=n=>(/** @type {any} */(document.querySelector('meta[name="'+n+'"]'))||{}).content||"";
export const BUILD=metaOf("of-build");
/* what is new: the build step writes the newest CHANGELOG.md heading into <meta name="of-rel">. Each merge adds a new heading on top, so everything above REL is new to this page. */
const REL=metaOf("of-rel");
const relOk=/^\d{4}-\d{2}-\d{2}/.test(REL);
const topRelOf=md=>((md.match(/^## (.+)$/m)||[])[1]||"").trim();
function newSince(md,rel){
  const secs=md.split(/^## /m).slice(1);let n=secs.findIndex(x=>x.split("\n")[0].trim()===rel);
  if(n<0)n=1; /* release not found: show the newest section only */
  const out=[];
  secs.slice(0,n).forEach(sec=>{let tag="";sec.split("\n").slice(1).forEach(l=>{
    const h=l.match(/^### (.+)/);if(h){tag=h[1].trim();return;}
    const m=l.match(/^- (.+)/);if(!m)return;
    let t=m[1].replace(/\[([^\]]+)\]\([^)]*\)/g,"$1").replace(/[*`_]/g,"").trim(),r="";
    (t.match(/[^.!?]+[.!?]?(\s|$)/g)||[t]).some(x=>{r+=x;return r.length>=40;});
    r=r.trim();if(r.length>130)r=r.slice(0,127).trim()+"…";
    out.push([tag,r]);});});
  return out;
}
function fillLog(ul,all){
  if(!all.length)return false;const MAXN=8;
  ul.innerHTML=all.slice(0,MAXN).map(([t,x])=>`<li><i>${esc(t)}</i>${esc(x)}</li>`).join("")+(all.length>MAXN?`<li class="hint">…and ${all.length-MAXN} more.</li>`:"");
  return true;
}

/* page parts of this file: called once by app.js, in the order set there */
export function initUpdate(){
(function(){
  if(!/^[0-9a-f]{7,40}$/.test(BUILD))return; /* local copy, no build id */
  const MIN=5*60*1000;let outdated=false,until=0,tm=null;
  const box=$("#upd");
  let prevFocus=null;
  const show=()=>{if(outdated&&Date.now()>=until&&box.hidden){prevFocus=document.activeElement;box.hidden=false;$("#updNow").focus();}};
  const later=()=>{box.hidden=true;until=Date.now()+MIN;clearTimeout(tm);tm=setTimeout(show,MIN);if(prevFocus&&prevFocus.focus&&document.contains(prevFocus))prevFocus.focus();};
  box.addEventListener("keydown",e=>{
    if(e.key==="Escape"){e.preventDefault();later();return;}
    if(e.key==="Tab"){const b=[$("#updNow"),$("#updLater")];if(!$("#updLog").hidden)b.push($("#updAll"));const i=b.indexOf(document.activeElement);e.preventDefault();b[(i+(e.shiftKey?-1:1)+b.length)%b.length].focus();}
  });
  /* compact "what is new" in the update prompt: only what is newer than the release this page runs (REL) */
  let logDone=false,topRel="";
  async function loadLog(){
    if(logDone)return;logDone=true;
    try{
      const r=await fetch("CHANGELOG.md?t="+Date.now(),{cache:"no-store"});if(!r.ok)return;
      const md=await r.text();topRel=topRelOf(md);
      if(fillLog($("#updList"),newSince(md,REL)))$("#updLog").hidden=false;
    }catch(e){}
  }
  async function check(){
    try{const r=await fetch("version.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)return;
      const v=(await r.json()).version;if(v&&v!==BUILD){outdated=true;await loadLog();show();}}catch(e){}
  }
  setInterval(check,MIN);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)check();});
  $("#updNow").onclick=()=>{try{save();}catch(e){}try{if(topRel)localStorage.setItem("oathfilter-seen",topRel);}catch(e){}fetch(location.href,{cache:"reload"}).catch(()=>{}).then(()=>location.reload());}; /* refresh the cached page first, or the host cache may serve the old one again */
  $("#updLater").onclick=later;
  window.__updCheck=check;
})();
/* after a reload: if the changes were never shown (the prompt was dismissed), show them once, only what is newer than the last release this browser has seen */
(function(){
  if(!relOk)return;
  const K="oathfilter-seen";let seen=null;
  try{seen=localStorage.getItem(K);}catch(e){}
  const mark=()=>{try{localStorage.setItem(K,REL);}catch(e){}};
  if(!seen||seen===REL){mark();return;}
  const box=$("#upd");let prev=null;const T0=$("#updT").textContent,D0=$("#updD").textContent;
  const done=()=>{$("#updT").textContent=T0;$("#updD").textContent=D0;$("#updLog").hidden=true;box.hidden=true;box.classList.remove("done");["#updNow","#updLater"].forEach(q=>$(q).hidden=false);$("#updOk").hidden=true;mark();if(prev&&prev.focus&&document.contains(prev))prev.focus();};
  box.addEventListener("keydown",e=>{if(!box.classList.contains("done"))return;e.stopImmediatePropagation();if(e.key==="Escape"){e.preventDefault();done();}else if(e.key==="Tab"){const b=[$("#updOk"),$("#updAll")],i=b.indexOf(document.activeElement);e.preventDefault();b[(i+(e.shiftKey?-1:1)+b.length)%b.length].focus();}},true);
  $("#updOk").onclick=done;
  fetch("CHANGELOG.md?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.text():"").then(md=>{
    if(!md)return;
    if(!box.hidden||!fillLog($("#updList"),newSince(md,seen))){mark();return;}
    $("#updLog").hidden=false;box.classList.add("done");
    $("#updT").textContent="Oathfilter was updated";$("#updD").textContent="This is what changed since you were last here.";
    $("#updNow").hidden=true;$("#updLater").hidden=true;$("#updOk").hidden=false;
    prev=document.activeElement;box.hidden=false;$("#updOk").focus();
  }).catch(()=>{});
})();
}
