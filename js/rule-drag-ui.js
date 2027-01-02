/* Reorder rules: drag and drop, Alt+Shift+Up / Down. */
import {moveRule,sectionsOf,ruleGroups} from "./ergo.js";
import {F} from "./filter-engine.js";
import {S} from "./page-state.js";
import {renderRows,grpOpen} from "./rule-list-ui.js";
import {touch} from "./page-flow.js";
import {hdrH} from "./header-ui.js";

/* SortableJS instance for the rule list (null while the library is not loaded: the built-in pointer drag below then stays active) */
let rowSortable=null;

/* page parts of this file: called once by app.js, in the order set there */
export function initRuleDrag(){
/* drag and drop reordering: the whole rule row follows the pointer and the other rows make room (mouse, pen; touch needs a short press and hold). Alt+Shift+Up/Down moves the focused rule. */
(function(){
  const rows=document.getElementById("rows");let dr=null,suppress=false;
  const sy=()=>window.pageYOffset||0,NODRAG="input,.qb,.qpal";
  function drop(id,next){const out=moveRule(F.rules,id,next);if(out.every((r,i)=>r===F.rules[i])){renderRows();return;}F.rules.splice(0,F.rules.length,...out);touch();}
  function reset(){rows.querySelectorAll(".rc,.sech").forEach(e=>{e.classList.remove("drag","shift");e.style.transform="";});document.body.classList.remove("dragging");}
  function begin(){
    if(!dr||dr.on)return;
    const els=[...rows.querySelectorAll(".rc:not([hidden]),.sech")]; /* section headers are drop targets too */
    if(els.length<2){end(false);return;}
    document.body.classList.add("dragging"); /* closes the editor before the rows are measured */
    dr.rects=els.map(el=>{const b=el.getBoundingClientRect();return{el,id:el.dataset.rid,sec:el.dataset.sec,first:el.dataset.first,top:b.top+sy(),h:b.height};});
    dr.from=dr.rects.findIndex(r=>r.id===dr.id);if(dr.from<0){end(false);return;}
    const g=6;dr.step=dr.rects[dr.from].h+Math.max(0,g);
    dr.s0=sy();dr.on=true;dr.to=dr.from;
    dr.rects.forEach((r,i)=>{r.el.classList.add(i===dr.from?"drag":"shift");});
    dr.scroll=setInterval(function(){if(!dr||!dr.on)return;const h=window.innerHeight,y=dr.lastY;if(y<70+hdrH())window.scrollBy(0,-14);else if(y>h-70)window.scrollBy(0,14);place();},40);
  }
  function place(){
    if(!dr||!dr.on)return;
    const dy=(dr.lastY-dr.y0)+(sy()-dr.s0),f=dr.rects[dr.from];
    f.el.style.transform="translateY("+dy+"px)";
    const c=f.top+f.h/2+dy;let to=0;
    dr.rects.forEach((r,i)=>{if(i!==dr.from&&r.top+r.h/2<c)to++;});
    dr.to=to;
    dr.rects.forEach((r,i)=>{if(i===dr.from)return;const o=i<dr.from?i:i-1;let m=0;
      if(i<dr.from&&o>=to)m=dr.step;else if(i>dr.from&&o<to)m=-dr.step;
      r.el.style.transform=m?"translateY("+m+"px)":"";});
  }
  function stop(){window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up);window.removeEventListener("pointercancel",cancel);window.removeEventListener("keydown",key,true);window.removeEventListener("touchmove",tm);}
  function end(save){
    if(!dr)return;const d=dr;dr=null;stop();clearTimeout(d.hold);clearInterval(d.scroll);
    if(!d.on){reset();return;}
    suppress=true;setTimeout(()=>{suppress=false;},0);
    if(!save||d.to===d.from){reset();return;}
    const below=d.rects.filter((r,i)=>i!==d.from)[d.to];
    reset();drop(d.id,below?(below.sec?{sec:below.sec}:{rule:below.id||below.first}):null);
  }
  function move(e){
    if(!dr)return;dr.lastY=e.clientY;
    if(!dr.on){const dy=Math.abs(e.clientY-dr.y0),dx=Math.abs(e.clientX-dr.x0);
      if(dr.touch){if(dy>8||dx>8){end(false);}return;}   /* finger moved before the hold: it is a scroll */
      if(dy<5)return;begin();}
    place();
  }
  function tm(e){if(dr&&dr.on)e.preventDefault();}
  function up(){end(true);}function cancel(){end(false);}
  function key(e){if(e.key==="Escape"){e.preventDefault();e.stopPropagation();end(false);}}
  if(!window.Sortable)rows.addEventListener("pointerdown",function(e){
    if(!rows.classList.contains("canmove")||(e.button!==undefined&&e.button>0))return;
    if(!e.target.closest||e.target.closest(NODRAG))return; /* the whole row drags, its controls do not */
    const row=e.target.closest&&e.target.closest(".rc");if(!row)return;
    dr=/** @type {any} */({id:row.dataset.rid,x0:e.clientX,y0:e.clientY,lastY:e.clientY,on:false,touch:e.pointerType==="touch"});
    window.addEventListener("pointermove",move);window.addEventListener("pointerup",up);window.addEventListener("pointercancel",cancel);window.addEventListener("keydown",key,true);
    window.addEventListener("touchmove",tm,{passive:false});
    if(dr.touch)dr.hold=setTimeout(function(){if(dr){begin();place();}},320);
  });
  /* a drag must not also select the rule */
  rows.addEventListener("click",function(e){if(suppress){e.stopPropagation();e.preventDefault();}},true);
  /* keyboard: Alt+Shift+Up / Alt+Shift+Down on a focused rule */
  rows.addEventListener("keydown",function(e){
    if(!e.altKey||!e.shiftKey||(e.key!=="ArrowUp"&&e.key!=="ArrowDown")||!rows.classList.contains("canmove"))return;
    const row=e.target.closest&&e.target.closest(".rc");if(!row)return;
    const i=F.rules.findIndex(r=>r.id===row.dataset.rid),step=e.key==="ArrowUp"?-1:1;let j=i+step;if(i<0||j<0||j>=F.rules.length)return;
    {const s=sectionsOf(F.rules).find(x=>j>=x.from&&j<=x.to);if(s&&(i<s.from||i>s.to)&&F.rules.slice(s.from,s.to+1).every(r=>S.shut.has(r.id)))j=step>0?s.to:s.from;}
    {const g=ruleGroups(F.rules).find(x=>j>=x.from&&j<=x.to);if(g&&(i<g.from||i>g.to)&&!grpOpen(g))j=step>0?g.to:g.from;} /* a closed group is one step */
    e.preventDefault();const id=row.dataset.rid;const[r]=F.rules.splice(i,1);F.rules.splice(j,0,r);touch();
    const b=rows.querySelector('.rc[data-rid="'+id+'"] .pickb');if(b)b.focus();
  });
  /* SortableJS: mouse, pen and touch (short press and hold). Rows drag from anywhere but their controls; headers are only drop targets. The DOM order after a drop is read back by rule id, so the rule list in the state is always rebuilt from what the user sees: no lost rules, no index drift. */
  if(window.Sortable){
    let swallow=false;
    rowSortable=Sortable.create(rows,{
      draggable:".rc,.sech",filter:NODRAG+",.sech",preventOnFilter:false,animation:150,forceFallback:true,fallbackTolerance:5,
      delay:320,delayOnTouchOnly:true,touchStartThreshold:8,
      chosenClass:"sort-chosen",ghostClass:"sort-ghost",dragClass:"sort-drag",fallbackClass:"sort-fallback",
      disabled:!rows.classList.contains("canmove"),
      onStart(){document.body.classList.add("dragging");},
      onEnd(ev){
        document.body.classList.remove("dragging");swallow=true;setTimeout(()=>{swallow=false;},0);
        const el=ev.item;let n=el.nextElementSibling;while(n&&(n.id==="edWrap"||n.hidden))n=n.nextElementSibling;
        /* the order in the state is the truth: work out the new place from what is visibly below the dropped row, then redraw */
        if(ev.oldIndex===ev.newIndex){renderRows();return;}
        drop(el.dataset.rid,n?(n.dataset.sec?{sec:n.dataset.sec}:{rule:n.dataset.rid||n.dataset.first}):null);
      }
    });
    rows.addEventListener("click",function(e){if(swallow){e.stopPropagation();e.preventDefault();}},true);
  }
  window.__dragEnd=end;
})();
}

export {rowSortable};
