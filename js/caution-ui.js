/* The Sell warning (Vue 3): a confirm dialog of its own, used by the Rule Editor, the module cards and shared links. */
import {CAUTION} from "./modules.js";
import {cautionView} from "./templates.js";
import {focusables} from "./focus.js";

/* confirm dialog for Sell rules: returns a promise that resolves true only when the user confirms. It layers above the organizer (z-index 120). */
export function mountCaution(Vue,el){
  const {createApp,ref,nextTick}=Vue;
  const state=ref(null),ok=ref(false);
  const app=createApp({
    render:cautionView(Vue),
    setup(){
      const box=ref(null),chk=ref(null);
      const done=v=>{const r=state.value&&state.value.res,back=state.value&&state.value.back;state.value=null;if(back&&back.focus&&document.contains(back))back.focus({preventScroll:true});if(r)r(v);};
      const key=e=>{
        if(e.key==="Escape"){e.preventDefault();done(false);return;}
        if(e.key==="Tab"&&box.value){const f=focusables(box.value);if(!f.length)return;const a=document.activeElement,first=f[0],last=f[f.length-1];
          if(e.shiftKey&&(a===first||a===box.value)){e.preventDefault();last.focus();}else if(!e.shiftKey&&a===last){e.preventDefault();first.focus();}else if(!box.value.contains(a)){e.preventDefault();first.focus();}}
      };
      return {s:state,ok,box,chk,base:CAUTION.base,key,yes(){done(true);},no(){done(false);}};
    }
  });
  app.config.errorHandler=e=>reportError(e); /* Vue swallows errors otherwise: js/errors.js must see them */
  app.mount(el);
  return kinds=>new Promise(res=>{ok.value=false;state.value={texts:kinds.map(k=>CAUTION[k]).filter(Boolean),res,back:document.activeElement};nextTick(()=>{const t=el.querySelector("[role=alertdialog]");if(t)t.focus({preventScroll:true});});});
}
