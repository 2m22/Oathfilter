/* Onboarding wizard: the Easy Mode cockpit shown one step at a time (Strictness, Idols & Build, Economy & Keep).
   It adds no controls of its own: the steps are the real cockpit sections, so every choice goes through the same state and generator.
   app.js passes small hooks (state, finish); this file only handles the stepper, the navigation and the wizard classes. */
const STEPS=["Strictness","Build highlights","Economy & always keep"];
function wizMount(h){
  const box=document.getElementById("ezBox"),ctl=document.getElementById("ezCtl");
  if(!box||!ctl||box.querySelector("#wizBar"))return null;
  const bar=document.createElement("div");bar.id="wizBar";bar.className="wizbar l1-surface";bar.hidden=true;
  bar.innerHTML=`<ol class="wizsteps" aria-label="Onboarding">${STEPS.map((t,i)=>`<li><button type="button" class="wizstep" data-wiz="go,${i+1}"><span class="wizn">${i+1}</span><span>${t}</span></button></li>`).join("")}</ol><span class="ezpill wizrules" aria-live="polite"><span>Rules</span> <b id="wizRules"></b></span>`;
  const nav=document.createElement("div");nav.id="wizNav";nav.className="wiznav";nav.hidden=true;
  nav.innerHTML=`<button type="button" class="btn" data-wiz="back">Back</button><button type="button" class="btn gold" data-wiz="next">Next</button><button type="button" class="btn gold" data-wiz="done">Finish</button><button type="button" class="linkbtn" data-wiz="skip">Skip the wizard</button>`;
  ctl.before(bar);ctl.after(nav);
  const replay=document.createElement("button");replay.type="button";replay.className="linkbtn wizreplay";replay.id="wizReplay";replay.dataset.wiz="replay";replay.textContent="↺ Replay Onboarding Wizard";
  const hr=box.querySelector(".hrow");if(hr)hr.append(replay);
  /* the classes of the reference design go onto the real controls */
  ctl.querySelectorAll(".ezstrict button").forEach(b=>b.classList.add("choice-card"));
  ctl.querySelectorAll(".cb2").forEach(b=>b.classList.add("tag-chip"));
  ctl.querySelectorAll(".ezstep").forEach(s=>s.classList.add("l2-panel"));
  let step=1,on=false;
  const sync=()=>{
    box.classList.toggle("wiz",on);box.dataset.step=String(step);bar.hidden=!on;nav.hidden=!on;replay.hidden=on;
    bar.querySelectorAll(".wizstep").forEach((b,i)=>{b.classList.toggle("active",i+1===step);b.classList.toggle("done",i+1<step);if(i+1===step)b.setAttribute("aria-current","step");else b.removeAttribute("aria-current");});
    nav.querySelector('[data-wiz="back"]').hidden=step===1;nav.querySelector('[data-wiz="next"]').hidden=step===3;nav.querySelector('[data-wiz="done"]').hidden=step!==3;
  };
  const api={
    open(n){on=true;step=n||1;sync();},
    close(){on=false;sync();},
    go(n){step=Math.max(1,Math.min(3,n));sync();},
    isOn:()=>on,
    rules(n){const e=document.getElementById("wizRules");if(e)e.textContent=n+" / "+h.max;}
  };
  box.addEventListener("click",e=>{
    const b=e.target.closest("[data-wiz]");if(!b)return;
    const[a,v]=b.dataset.wiz.split(",");
    if(a==="go")api.go(+v);else if(a==="next")api.go(step+1);else if(a==="back")api.go(step-1);
    else if(a==="replay"){h.onOpen&&h.onOpen();api.open(1);}
    else if(a==="skip"){api.close();h.onSkip&&h.onSkip();}
    else if(a==="done"){api.close();h.onDone&&h.onDone();}
  });
  sync();return api;
}
export{wizMount};
