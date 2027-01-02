/* Onboarding wizard: the Easy Mode cockpit shown one step at a time (Strictness, Build, Idols, Economy & Keep, Look).
   It adds no controls of its own: the steps are the real cockpit sections, so every choice goes through the same state and generator.
   app.js passes small hooks (state, finish); this file only handles the stepper, the navigation and the wizard classes. */
const STEPS=["Strictness","Build","Idols","Economy","Look"],NEXT=["Next: Build →","Next: Idols →","Next: Economy →","Next: Look →"],LAST=STEPS.length;
import {isPhone} from "./dom.js";
function wizMount(h){
  const box=document.getElementById("ezBox"),ctl=document.getElementById("ezCtl");
  if(!box||!ctl||box.querySelector("#wizBar"))return null;
  const bar=document.createElement("div");bar.id="wizBar";bar.className="wizbar l1-surface";bar.hidden=true;
  bar.innerHTML=`<ol class="wizsteps" aria-label="Onboarding">${STEPS.map((t,i)=>`<li><button type="button" class="wizstep" data-wiz="go,${i+1}"><span class="wizn">${i+1}</span><span>${t}</span></button></li>`).join("")}</ol><span class="wizpills"><span class="ezpill" id="wizPre"></span><span class="ezpill wizrules" aria-live="polite"><b id="wizRules"></b> <span>rules</span></span></span><p class="wizbd" id="wizBd" role="status" aria-live="polite"></p>`;
  const nav=document.createElement("div");nav.id="wizNav";nav.className="wiznav";nav.hidden=true;
  nav.innerHTML=`<button type="button" class="btn" data-wiz="back">← Back</button><button type="button" class="btn gold" data-wiz="next"><span></span></button><button type="button" class="btn" data-wiz="drop" aria-haspopup="dialog">Test a drop</button><button type="button" class="btn gold" data-wiz="done">Generate &amp; Copy Filter</button><button type="button" class="btn" data-wiz="open">Skip copying, open Quick Setup</button><button type="button" class="linkbtn" data-wiz="skip">Skip the wizard</button>`;
  ctl.before(bar);
  const live=ctl.querySelector(".ezlive");if(live)ctl.insertBefore(nav,live);else ctl.after(nav);
  const card=document.createElement("section");card.id="wizDone";card.className="wizdonecard l2-panel";card.hidden=true;
  card.innerHTML=`<span class="wizdoneic" aria-hidden="true">✓</span><h3 class="wizdonet">All set, your filter is ready</h3><p class="wizdonep">Have fun with the filter. The filter code is copied: please go in-game and click Paste filter (Settings > Loot Filter).</p><p class="wizdoneu">Ctrl+Z brings your previous rules back.</p>
    <div class="wiznav"><button type="button" class="btn gold" data-wiz="cockpit">Fine-tune in Quick Setup</button><button type="button" class="btn" data-wiz="share">Share</button><button type="button" class="btn" data-wiz="adv">Rule Editor</button><button type="button" class="linkbtn" data-wiz="replay">↺ Replay Setup Wizard</button></div>`;
  ctl.after(card);
  const replay=document.createElement("button");replay.type="button";replay.className="linkbtn wizreplay";replay.id="wizReplay";replay.dataset.wiz="replay";replay.textContent="↺ Replay Setup Wizard";
  const hr=box.querySelector(".hrow");if(hr)hr.append(replay);
  /* the classes of the reference design go onto the real controls */
  ctl.querySelectorAll(".ezstrict button").forEach(b=>b.classList.add("choice-card"));
  ctl.querySelectorAll(".cb2").forEach(b=>b.classList.add("tag-chip"));
  ctl.querySelectorAll(".ezstep").forEach(s=>s.classList.add("l2-panel"));
  let step=1,on=false,done=false;
  const sync=()=>{
    box.classList.toggle("wiz",on);box.classList.toggle("wizdone",done);card.hidden=!done;box.dataset.step=String(step);bar.hidden=!on;nav.hidden=!on;replay.hidden=on||done;
    bar.querySelectorAll(".wizstep").forEach((b,i)=>{b.classList.toggle("active",i+1===step);b.classList.toggle("done",i+1<step);if(i+1===step)b.setAttribute("aria-current","step");else b.removeAttribute("aria-current");});
    nav.querySelector('[data-wiz="back"]').hidden=step===1;nav.querySelector('[data-wiz="next"]').hidden=step===LAST;nav.querySelector('[data-wiz="done"]').hidden=step!==LAST;nav.querySelector('[data-wiz="open"]').hidden=step!==LAST;nav.querySelector('[data-wiz="skip"]').hidden=step===LAST;
    const nx=nav.querySelector('[data-wiz="next"] span');if(step<LAST)nx.textContent=NEXT[step-1];
  };
  const api={
    open(n){on=true;done=false;step=n||1;sync();},
    close(){on=false;done=false;sync();},finish(){on=false;done=true;sync();},
    go(n){step=Math.max(1,Math.min(LAST,n));sync();if(isPhone())box.scrollIntoView({block:"start"});},
    isOn:()=>on,
    rules(n,bg,bd){const e=document.getElementById("wizRules"),p=document.getElementById("wizPre"),d=document.getElementById("wizBd");if(e)e.textContent=n+" / "+h.max;if(d)d.textContent=bd||"";if(p)p.innerHTML="<span>"+(bg?bg.label:"Custom")+"</span>";}
  };
  box.addEventListener("click",e=>{
    const b=e.target.closest("[data-wiz]");if(!b)return;
    const[a,v]=b.dataset.wiz.split(",");
    box.classList.toggle("wizanim",e.detail>0);
    if(a==="go")api.go(+v);else if(a==="next")api.go(step+1);else if(a==="back")api.go(step-1);
    else if(a==="replay"){h.onOpen&&h.onOpen();api.open(1);}
    else if(a==="skip"){api.close();h.onSkip&&h.onSkip();}
    else if(a==="done"){api.close();if(h.onDone&&h.onDone(true))api.finish();}
    else if(a==="cockpit")api.close();
    else if(a==="drop")h.onDrop&&h.onDrop();
    else if(a==="share")h.onShare&&h.onShare();
    else if(a==="adv"){api.close();h.onAdv&&h.onAdv();}
    else if(a==="open"){api.close();h.onDone&&h.onDone(false);}
  });
  sync();return api;
}
export{wizMount};
