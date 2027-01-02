/* Phones: the Back gesture goes one step back inside the page (window, wizard step, view) instead of leaving it.
   After a tap the place on the page is compared with the last history entry; a new place gets an entry of its own. */
import {$,$$,isPhone} from "./dom.js";
import {V,ui,inWs} from "./page-state.js";
import {setView} from "./page-flow.js";

const WINDOW='dialog[open],[aria-modal="true"],.mx-drawer,.mx-modal';
/* the window on top: the one with the focus, else the last one opened */
const topWindow=()=>{const l=$$(WINDOW).filter(x=>x.getClientRects().length);return l.filter(x=>x.contains(document.activeElement)).pop()||l.pop();};
const steps=()=>$$("#wizBar .wizstep");
const wizStep=()=>V.view==="edit"?steps().findIndex(b=>b.classList.contains("active")&&b.getClientRects().length)+1:0;
const here=()=>({view:V.view,mode:V.view==="edit"?ui.mode:"",step:wizStep(),shop:inWs(),win:!!topWindow()});
const same=(a,b)=>a.view===b.view&&a.mode===b.mode&&a.step===b.step&&a.shop===b.shop;
let cur=null,first=null,skip=false;
const mark=(p,add)=>{cur=p;try{if(add)history.pushState({of:p},"");else history.replaceState({of:p},"");}catch(e){}};

function note(){
  if(!isPhone()||skip)return;
  const p=here();
  if(p.win){if(!cur.win||!same(p,cur))mark(p,true);}
  else if(cur.win){if(same(p,cur)){cur=p;skip=true;history.back();}else mark(p);} /* window closed: its entry goes, or becomes the view it led to */
  else if(!same(p,cur))mark(p,true);
}
function closeWindow(w){
  if(w.matches("dialog")){w.close();return;}
  const a=document.activeElement;(w.contains(a)?a:w).dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}));
}
function go(p){
  if(p.view!==V.view)setView(p.view);
  else if(inWs()&&!p.shop)$('#wsPage [data-ws="back"]').click();
  if(p.step){if(wizStep())steps()[p.step-1].click();else window.wizStart(p.step);}
  else if(p.mode&&p.mode!==ui.mode)$('#ezMode [data-ezm="'+p.mode+'"]').click();
  window.scrollTo(0,0);
}

/* page parts of this file: called once by app.js, after the page is drawn */
export function initBack(){
  mark(first=here());
  document.addEventListener("click",()=>{setTimeout(note,80);setTimeout(note,700);},true); /* the second look catches windows that wait for an answer first */
  window.addEventListener("popstate",e=>{
    if(skip){skip=false;return;}
    const p=e.state?e.state.of:location.hash?null:first; /* closing a shared link clears the state of the first entry */
    if(!p||!isPhone())return;
    const w=topWindow(),own=cur.win;
    if(!w){cur={...p,win:false};go(p);return;}
    closeWindow(w);
    /* another window is open below, or this one had no entry yet: stay on the entry we came from */
    setTimeout(()=>{if(topWindow()||!own){skip=true;cur=here();history.forward();}else cur=p;},60);
  });
}
