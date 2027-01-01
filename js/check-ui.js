/* Rule check: a centred dialog listing what ruleIssues() (ergo.js) finds in the active filter, with Jump to rule and one-click fixes.
   Fixes change the filter through ctx.apply (undo works as for any edit); the list is checked again right after. */
import {ruleIssues,applyRuleFix} from "./ergo.js";
import {MAX_RULES} from "./config.js";
import {PATCH_NEW} from "./patch-check.js";
import {checkView} from "./templates.js";

const FOCUSABLE="button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex='-1'])";
const INTRO=n=>"Checked top to bottom: rules a rule above makes useless, opposite results, rules that cannot match, duplicates and the "+n+"-rule limit. It also tries example drops to find what a hide takes away. It cannot try every possible item.";
const KIND={gone:"Removed by a patch",partial:"Partly hidden",combined:"Hidden together",newkeys:"May be hidden",shadow:"Shadowed",blocks:"Hides too much",contradiction:"Contradiction",dead:"Never matches",duplicate:"Duplicate",budget:"Rule budget",dimmed:"No beam"};

export function mountCheckUi(Vue,ctx,el){
  const {createApp,ref,computed,nextTick}=Vue;
  let vm=null;
  const app=createApp({render:checkView(Vue),setup(){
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
