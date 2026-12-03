/* Onboarding wizard: the Easy Mode cockpit shown one step at a time (Strictness, Idols & Build, Economy & Keep).
   It adds no controls of its own: the steps are the real cockpit sections, so every choice goes through the same state and generator.
   app.js passes small hooks (state, finish); this file only handles the stepper, the navigation and the wizard classes. */
const ACC=[["gold","#eab308"],["ember","#f97316"],["jade","#34d399"],["frost","#38bdf8"],["blood","#f43f5e"]],ACC_KEY="oathfilter-accent"; /* accent swatches: a UI colour only, kept apart from the Easy Mode state and the filter */
const STEPS=["Strictness","Build","Idols","Misc"],NEXT=["Next: Build →","Next: Idols →","Next: Misc →"],LAST=STEPS.length;
function wizMount(h){
  const box=document.getElementById("ezBox"),ctl=document.getElementById("ezCtl");
  if(!box||!ctl||box.querySelector("#wizBar"))return null;
  const bar=document.createElement("div");bar.id="wizBar";bar.className="wizbar l1-surface";bar.hidden=true;
  bar.innerHTML=`<ol class="wizsteps" aria-label="Onboarding">${STEPS.map((t,i)=>`<li><button type="button" class="wizstep" data-wiz="go,${i+1}"><span class="wizn">${i+1}</span><span>${t}</span></button></li>`).join("")}</ol><span class="wizpills"><span class="ezpill" id="wizPre"></span><span class="ezpill wizrules" aria-live="polite"><b id="wizRules"></b> <span>rules</span></span></span><span class="wizsw" role="group" aria-label="Accent colour">${ACC.map(([n,c])=>`<button type="button" data-acc="${n}" style="--sw:${c}" aria-pressed="false" aria-label="${n}" title="${n}"></button>`).join("")}</span>`;
  const nav=document.createElement("div");nav.id="wizNav";nav.className="wiznav";nav.hidden=true;
  nav.innerHTML=`<button type="button" class="btn" data-wiz="back">← Back</button><button type="button" class="btn gold" data-wiz="next"><span></span></button><button type="button" class="btn gold" data-wiz="done">Generate &amp; Copy Filter</button><button type="button" class="btn" data-wiz="open">Skip copying, open Easy Mode</button><button type="button" class="linkbtn" data-wiz="skip">Skip the wizard</button>`;
  ctl.before(bar);
  const setAcc=n=>{const x=ACC.find(a=>a[0]===n)||ACC[0];box.style.setProperty("--oath-gold",x[1]);box.style.setProperty("--oath-amber",x[1]);bar.querySelectorAll("[data-acc]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.acc===x[0]?"true":"false"));return x[0];};
  {let v="gold";try{v=localStorage.getItem(ACC_KEY)||"gold";}catch(e){}setAcc(v);}
  bar.addEventListener("click",e=>{const b=e.target.closest("[data-acc]");if(!b)return;const n=setAcc(b.dataset.acc);try{localStorage.setItem(ACC_KEY,n);}catch(e){}e.stopPropagation();});
  const live=ctl.querySelector(".ezlive");if(live)ctl.insertBefore(nav,live);else ctl.after(nav);
  const card=document.createElement("section");card.id="wizDone";card.className="wizdonecard l2-panel";card.hidden=true;
  card.innerHTML=`<span class="wizdoneic" aria-hidden="true">✓</span><h3 class="wizdonet">All set, your filter is ready</h3><p class="wizdonep">Have fun with the filter. The filter code is copied: please go in-game and click Paste Filter.</p><p class="wizdoneu">Ctrl+Z brings your previous rules back.</p>
    <div class="wiznav"><button type="button" class="btn gold" data-wiz="cockpit">Fine-tune in Easy Mode</button><button type="button" class="btn" data-wiz="share">Share</button><button type="button" class="btn" data-wiz="adv">Advanced Editor</button><button type="button" class="linkbtn" data-wiz="replay">↺ Replay Onboarding Wizard</button></div>`;
  ctl.after(card);
  const replay=document.createElement("button");replay.type="button";replay.className="linkbtn wizreplay";replay.id="wizReplay";replay.dataset.wiz="replay";replay.textContent="↺ Replay Onboarding Wizard";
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
    go(n){step=Math.max(1,Math.min(LAST,n));sync();},
    isOn:()=>on,
    rules(n,bg){const e=document.getElementById("wizRules"),p=document.getElementById("wizPre");if(e)e.textContent=n+" / "+h.max;if(p)p.innerHTML="<span>"+(bg?bg.label:"Custom")+"</span>";}
  };
  box.addEventListener("click",e=>{
    const b=e.target.closest("[data-wiz]");if(!b)return;
    const[a,v]=b.dataset.wiz.split(",");
    if(a==="go")api.go(+v);else if(a==="next")api.go(step+1);else if(a==="back")api.go(step-1);
    else if(a==="replay"){h.onOpen&&h.onOpen();api.open(1);}
    else if(a==="skip"){api.close();h.onSkip&&h.onSkip();}
    else if(a==="done"){api.close();if(h.onDone&&h.onDone(true))api.finish();}
    else if(a==="cockpit")api.close();
    else if(a==="share")h.onShare&&h.onShare();
    else if(a==="adv"){api.close();h.onAdv&&h.onAdv();}
    else if(a==="open"){api.close();h.onDone&&h.onDone(false);}
  });
  sync();return api;
}
export{wizMount};
