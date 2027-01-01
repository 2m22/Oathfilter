/* Rule check: a centred dialog listing what ruleIssues() (ergo.js) finds in the active filter, with Jump to rule and one-click fixes.
   Fixes change the filter through ctx.apply (undo works as for any edit); the list is checked again right after. */
import {ruleIssues,applyRuleFix} from "./ergo.js";
import {MAX_RULES} from "./config.js";
import {PATCH_NEW} from "./patch-check.js";

const FOCUSABLE="button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex='-1'])";
const INTRO=n=>"Checked top to bottom: rules a rule above makes useless, opposite results, rules that cannot match, duplicates and the "+n+"-rule limit. It also tries example drops to find what a hide takes away. It cannot try every possible item.";
const KIND={gone:"Removed by a patch",partial:"Partly hidden",combined:"Hidden together",newkeys:"May be hidden",shadow:"Shadowed",blocks:"Hides too much",contradiction:"Contradiction",dead:"Never matches",duplicate:"Duplicate",budget:"Rule budget",dimmed:"No beam"};
const TPL=`
<div v-if="open" class="mdm-back" data-chkui @mousedown.self="close">
 <div class="mdm chk-dlg" role="dialog" aria-modal="true" aria-labelledby="chkT" aria-describedby="chkS" tabindex="-1" ref="dlg" @keydown="onKey">
  <header class="mdm-head">
   <h2 id="chkT" class="mdm-title">Rule check</h2>
   <span id="chkS" class="chk-status" :class="errors?'bad':warns?'warn':'ok'" role="status" aria-live="polite">{{ status }}</span>
   <button type="button" class="btn mdm-x" @click="close" aria-label="Close rule check (Escape)"><span v-html="icon('x')"></span><span>Close</span></button>
  </header>
  <p v-if="easy" class="callout mdm-note">Quick Setup builds its own rules. The check looks at your Rule Editor rules ({{ count }}).</p>
  <p class="hint chk-intro">{{ intro }}</p>
  <p v-if="gone" class="callout mdm-note">{{ "Rules that use affixes, bases or uniques the game no longer has: "+gone }}</p>
  <ol class="chk-list" v-if="issues.length">
   <li v-for="(x,k) in issues" :key="k" class="chk-card" :class="x.sev">
    <div class="chk-top"><span class="chk-kind">{{ kindOf(x) }}</span>
     <span v-if="x.a>=0" class="chk-rule">Rule #{{ x.a+1 }} <span class="chk-name">{{ desc(x.a) }}</span></span>
     <span v-if="x.b>=0" class="chk-rule chk-rb">Rule #{{ x.b+1 }} <span class="chk-name">{{ desc(x.b) }}</span></span></div>
    <p class="chk-why">{{ x.why }}</p>
    <div class="chk-acts">
     <button v-if="x.a>=0" type="button" class="btn" @click="jump(x.a)">Jump to rule #{{ x.a+1 }}</button>
     <button v-if="x.b>=0" type="button" class="btn" @click="jump(x.b)">Jump to rule #{{ x.b+1 }}</button>
     <button v-if="x.fix&&!easy" type="button" class="btn gold" @click="fix(x)">{{ fixLabel(x) }}</button>
    </div>
   </li>
  </ol>
  <p v-else class="chk-none">No conflicts found. The filter is valid.</p>
  <details class="chk-new" v-if="news.groups.length">
   <summary>{{ "New in patch "+news.patch }}</summary>
   <div v-for="g in news.groups" :key="g[0]"><h3><span>{{ g[0] }}</span> <span data-noi18n>({{ g[1].length }})</span></h3><p class="hint" data-noi18n>{{ g[1].join(" · ") }}</p></div>
  </details>
 </div>
</div>`;

export function mountCheckUi(Vue,ctx,el){
  const {createApp,ref,computed,nextTick}=Vue;
  let vm=null;
  const app=createApp({template:TPL,setup(){
    const open=ref(false),tick=ref(0),dlg=ref(null);let opener=null;
    const rules=()=>{tick.value;return ctx.rules();};
    const issues=computed(()=>ruleIssues(rules(),{maxRules:MAX_RULES}));
    const errors=computed(()=>issues.value.filter(x=>x.sev==="error").length),warns=computed(()=>issues.value.length-errors.value);
    const status=computed(()=>!issues.value.length?"0 conflicts – filter valid":errors.value?(errors.value+" conflict"+(errors.value===1?"":"s")+" found"+(warns.value?", "+warns.value+" note"+(warns.value===1?"":"s"):"")):warns.value+" note"+(warns.value===1?"":"s")+", no conflicts");
    const gone=computed(()=>issues.value.filter(x=>x.kind==="gone").length),news=PATCH_NEW;
    const easy=computed(()=>{tick.value;return !!ctx.easy();}),count=computed(()=>rules().length);
    const kindOf=x=>KIND[x.kind]||x.kind;
    const desc=i=>{const r=rules()[i];return r?ctx.describe(r):"";};
    const fixLabel=x=>x.fix==="move"?"Move rule #"+(x.a+1)+" above #"+(x.b+1):x.fix==="down"?"Move rule #"+(x.a+1)+" below #"+(x.b+1):x.fix==="remove"?"Remove rule #"+(x.a+1):x.fix==="off"?"Switch off rule #"+(x.a+1):"";
    const focusFirst=()=>nextTick(()=>{const d=dlg.value;if(!d)return;const f=[...d.querySelectorAll(FOCUSABLE)];(f.find(e=>e.classList.contains("mdm-x"))||d).focus();});
    const doOpen=()=>{opener=document.activeElement;tick.value++;open.value=true;focusFirst();};
    const close=()=>{open.value=false;const b=opener;nextTick(()=>{if(b&&b.focus)b.focus({preventScroll:true});});};
    const jump=i=>{const r=rules()[i];open.value=false;if(r)nextTick(()=>ctx.jump(r.id));};
    const fix=x=>{const next=applyRuleFix(rules(),x);ctx.apply(next,fixLabel(x));tick.value++;focusFirst();};
    const onKey=e=>{e.stopPropagation();
      if(e.key==="Escape"){e.preventDefault();close();return;}
      if(e.key==="Tab"&&dlg.value){const f=[...dlg.value.querySelectorAll(FOCUSABLE)];if(!f.length){e.preventDefault();return;}
        const first=f[0],last=f[f.length-1],a=document.activeElement;
        if(e.shiftKey&&(a===first||a===dlg.value)){e.preventDefault();last.focus();}else if(!e.shiftKey&&a===last){e.preventDefault();first.focus();}}};
    vm={open:doOpen,close,refresh:()=>{tick.value++;},isOpen:()=>open.value,issues:()=>issues.value};
    return{open,dlg,gone,news,issues,errors,warns,status,easy,count,max:MAX_RULES,intro:INTRO(MAX_RULES),kindOf,desc,fixLabel,jump,fix,close,onKey,icon:n=>ctx.icon(n)};
  }});
  app.config.errorHandler=e=>reportError(e); /* Vue swallows errors otherwise: js/errors.js must see them */
  app.mount(el);
  return vm;
}
