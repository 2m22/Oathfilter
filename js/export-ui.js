/* Copy the filter code, and the check before a filter leaves the page (rule limit, broken order). */
import {exportPlan} from "./modules.js";
import {stats} from "./stats.js";
import {COPY,EZ,F,MAX_RULES,encode,ezLinked,simRules} from "./filter-engine.js";
import {$,toast} from "./dom.js";
import {esc} from "./texts.js";
import {summary,actWord} from "./rule-text.js";
import {V} from "./page-state.js";
import {setView} from "./page-flow.js";
import {shrOnClose,shrShow,shrClose} from "./dialog-ui.js";
import {ezShowCode,ezCopy} from "./easy-ui.js";

/* order check: runs sample drops (random ones plus every quick-spawn class) through the rules and reports rules that never decide anything */
function renderAdvExport(){
  const b=$("#copyAdv");if(!b)return;
  const em=typeof EZ!=="undefined"&&!!EZ&&EZ.m==="easy",n=em?(simRules().n||F.rules.length):F.rules.length,over=n>MAX_RULES;
  b.textContent=over?"Copy filter code ("+n+" / "+MAX_RULES+")":"Copy filter code";b.classList.toggle("over",over);
  const t=$("#copyTop");if(t){t.textContent=b.textContent;t.classList.toggle("over",over);}
  b.title=over?(em?"The Quick Setup preview has ":"Your active filter has ")+n+" rules, but the game takes "+MAX_RULES+". It will not be copied from Quick Setup.":"Copies your active filter ("+n+" rule"+(n===1?"":"s")+"). In Quick Setup it copies the Quick Setup preview.";
}

/* ---- export ---- */
function renderOut(){$("#out").textContent=encode(F);if(window.shSync)window.shSync();}
async function copyCode(arg,adv,said){
  const own=typeof arg==="string",txt=own?arg:encode(F);
  const done=()=>toast(said||"Copied."); /* the 200-rule gate (exportGate) runs before every copy, so no over-limit toast is needed here */
  try{await navigator.clipboard.writeText(txt);done();return;}catch(e){}
  try{const ta=document.createElement("textarea");ta.value=txt;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();const ok=document.execCommand("copy");ta.remove();if(ok){done();return;}}catch(e){}
  if(own&&!adv){ezShowCode(txt);toast(COPY.blocked+" The code is selected below: press Ctrl+C.",true);return;}
  if(V.view!=="edit")setView("edit");$("#shPanel").hidden=false;const o=$("#out");o.hidden=false;o.textContent=txt;const rg=document.createRange();rg.selectNodeContents($("#out"));const s=getSelection();s.removeAllRanges();s.addRange(rg);toast(COPY.blocked+" The code is selected below: press Ctrl+C.",true);
}
/* the 200 rule limit is checked only when the filter leaves the page (Copy / Share), never while editing. The game cuts a pasted filter silently at rule 200. */
async function copyFilter(rules,preset,adv,said){const out=await exportGate(rules,"copy");if(!out)return;stats.copy(EZ.s.pre&&(EZ.m==="easy"||ezLinked())?EZ.s.pre:"custom");copyCode(encode({preset,rules:out}),adv,said||"Copied your filter ("+out.length+" rules).");}
/* the rules past the limit, shown so the person knows where to start. Display only. */
function cutList(rules){
  const li=rules.slice(MAX_RULES).map(r=>`<li><strong>${esc(actWord(r.action))}</strong> · <span>${esc(summary(r))}</span>${r.name?` · <span data-noi18n>${esc(r.name)}</span>`:""}${r.on?"":` <span class="hint">(switched off)</span>`}</li>`).join("");
  return `<p class="shw u-margin-top-8px">Pasted as it is, the game would cut these rules:</p><ol class="shn shcut" start="${MAX_RULES+1}" tabindex="0" aria-label="Rules the game would cut">${li}</ol>`;
}
/* Copy / Share gate: nothing leaves the page with more than 200 rules or a broken order without a clear yes. Resolves to the rules to export, or null. The filter on the page is never changed. */
function exportGate(rules,what){
  const plan=exportPlan(rules);
  if(plan.ok&&!plan.errors.length)return Promise.resolve(rules);
  return new Promise(res=>{
    let done=false;const fin=v=>{if(done)return;done=true;res(v);};
    const list=plan.dropOff?plan.dropOff.errors:plan.errors; /* problems of what a button here would export */
    const errs=list.slice(0,6).map(e=>"<li>"+esc(e.text)+"</li>").join("")+(list.length>6?"<li>+ "+(list.length-6)+" more</li>":"");
    const buttons=[];let body="",title="";
    if(!plan.ok){
      title="Too many rules to "+what;
      body=`<p class="shw">Your filter has ${plan.n} rules. The game takes ${MAX_RULES} and silently cuts everything after rule ${MAX_RULES}, so the Hide and Sell rules at the end would be lost.</p>`;
      if(plan.canMerge){
        body+=`<p class="shw u-margin-top-8px">Safe merge: neighbouring rules that differ only in one any-of list (named affixes, bases or reds) become one rule. ${plan.n} rules become ${plan.after}, and every item is decided the same way. Your filter on this page is not changed; only the ${what==="share"?"shared":"copied"} filter is merged.</p>`;
        buttons.push({id:"gateGo",text:"Merge and "+what,cls:"gold",fn:()=>{fin(plan.rules);shrClose();}});
      }else{
        const d=plan.dropOff,done=what==="share"?"shared":"copied";
        body+=`<p class="shw u-margin-top-8px">Merging neighbouring rules only gets it to ${plan.after} rules, still ${plan.after-MAX_RULES} too many.</p>`;
        if(d){
          body+=`<p class="shw u-margin-top-8px">It fits without the switched-off rules. Left out: ${d.off}. Remaining: ${d.rules.length}. They are not in the ${done} filter, so they cannot be switched on there. Your filter on this page is not changed.</p>`;
          if(d.merged)body+=`<p class="shw u-margin-top-8px">Neighbouring rules that differ only in one any-of list are merged as well. Every item is decided the same way.</p>`;
          buttons.push({id:"gateOff",text:"Leave out switched-off rules and "+what,cls:"gold",fn:()=>{fin(d.rules);shrClose();}});
        }else body+=`<p class="shw u-margin-top-8px">Remove or combine rules, then try again. Nothing was ${done}.</p>`;
        body+=cutList(rules);
      }
    }else{
      title="Check before you "+what;
      body=`<p class="shw">These problems are in the filter you are about to ${what}.</p>`;
      buttons.push({id:"gateGo",text:(what==="share"?"Share":"Copy")+" anyway",cls:"gold",fn:()=>{fin(rules);shrClose();}});
    }
    if(errs)body+=`<p class="shw u-margin-top-8px">Problems in the ${what==="share"?"shared":"copied"} filter:</p><ul class="shn">${errs}</ul>`;
    buttons.push({id:"gateNo",text:"Cancel",fn:()=>shrClose()});
    shrShow({title,desc:"Nothing is "+(what==="share"?"shared":"copied")+" until you choose.",body,focus:buttons[0].id,buttons});
    shrOnClose(()=>fin(null));
  });
}
/* Quick Setup with an own filter beside it: ask which of the two is meant. pick(true) = the own filter */
function askWhich(verb,preview,pick){
  const n=preview.length,m=F.rules.length;
  shrShow({title:verb==="share"?"Which filter do you want to share?":"Which filter do you want to copy?",desc:"Quick Setup shows a preview. It is not the filter in your Rule Editor.",body:"",focus:"shrPrev",buttons:[
    {id:"shrPrev",text:"Quick Setup preview ("+n+" rules)",cls:"gold",fn:()=>{shrClose();pick(false);}},
    {id:"shrOwn",text:"My filter ("+m+" rules)",fn:()=>{shrClose();pick(true);}},
    {id:"shrNo",text:"Cancel",fn:shrClose}]});
}

/* page parts of this file: called once by app.js, in the order set there */
export function initExport(){
$("#copyAdv").onclick=()=>{if(EZ.m==="easy"&&V.view==="edit")ezCopy();else copyFilter(F.rules,F.preset,true);};
}

export {renderAdvExport,renderOut,copyFilter,exportGate,askWhich};
