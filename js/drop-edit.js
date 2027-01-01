/* Drop Tester: a click on a dropped item shows the rule that decided it and lets the person change what that rule does.
   It only edits the matched rule (action and colour); nothing is added or deleted, Ctrl+Z takes it back. */
import {COLOURS} from "./rule-format.js";
const ACTS=[[1,"Show"],[2,"Highlight"],[3,"Beam"],[0,"Hide"]];
const NOW=["Hidden","Shown","Highlighted","Highlighted with a beam","Sold","Salvaged"];

/* o: item(id), result(item) -> {e, rule, preview}, changed(), openRule(id), name(item), summary(rule), esc, li */
export function mountDropEdit(dlg,o){
  const {esc}=o;let id="";
  function draw(){
    const it=o.item(id);if(!it){dlg.close();return;}
    const {e,rule,preview}=o.result(it),edit=rule&&!preview,focus=dlg.contains(document.activeElement)?document.activeElement.id:"";
    const name=rule&&(rule.name||"").trim();
    let h=`<h3 id="dropDlgT" class="coltitle">${esc(o.name(it))}</h3><p class="dd-now"><span>${NOW[e.v]}</span></p>`;
    if(!rule)h+=`<p class="hint">No matching rule, so it is shown normally</p>`;
    else h+=`<p class="dd-rule"><b>Rule #${e.i+1}</b>${name?` “${esc(name)}”`:""} <span class="hint">${esc(o.summary(rule))}</span></p>`;
    if(e.guard)h+=`<p class="hint">The game never hides this item, so it stays visible.</p>`;
    if(preview)h+=`<p class="hint">These rules come from Quick Setup. Change them there.</p>`;
    if(edit){
      h+=`<div class="seg" role="group" aria-label="What happens?">${ACTS.map(([v,n])=>`<button type="button" id="dd-a${v}" data-ddact="${v}" aria-pressed="${rule.action===v}">${n}</button>`).join("")}</div>`;
      if(rule.action===2||rule.action===3)h+=`<div class="dd-sw" role="group" aria-label="Highlight colour">${COLOURS.map(c=>`<button type="button" class="swc" id="dd-c${c[0]}" style="--c:${c[2]}" data-ddcol="${c[0]}" aria-pressed="${rule.colour===c[0]}" aria-label="${c[1]}" title="${c[1]}"></button>`).join("")}</div>`;
      h+=`<p class="hint">This changes the rule for every item it catches. Ctrl+Z takes it back.</p>`;
    }
    dlg.innerHTML=h+`<div class="dd-foot">${edit?`<button type="button" class="btn" id="dd-open">Open rule</button>`:""}<button type="button" class="btn gold" id="dd-x">Close</button></div>`;
    if(focus){const f=dlg.querySelector("#"+focus);if(f)f.focus();}
  }
  dlg.addEventListener("click",ev=>{
    if(ev.target===dlg){const r=dlg.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dlg.close();return;}
    const b=ev.target.closest("button");if(!b)return;ev.stopPropagation();
    if(b.id==="dd-x"){dlg.close();return;}
    const it=o.item(id),{rule,preview}=it?o.result(it):{};if(!rule||preview)return;
    if(b.id==="dd-open"){dlg.close();o.openRule(rule.id);return;}
    if(b.dataset.ddact!==undefined)rule.action=+b.dataset.ddact;
    else if(b.dataset.ddcol!==undefined)rule.colour=+b.dataset.ddcol;
    else return;
    o.changed();draw();
  });
  /* Ctrl+Z works while the dialog is open; show the rule as it is after it */
  dlg.addEventListener("keydown",ev=>{if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="z")setTimeout(draw);});
  return{open(x){id=String(x);draw();if(o.item(id)){dlg.showModal();const x=dlg.querySelector("#dd-x");if(x)x.focus();}}};
}
