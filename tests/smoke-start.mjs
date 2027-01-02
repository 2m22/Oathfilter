/* Browser tests: Start page and narrow windows. Run: node tests/ui-smoke.mjs start */
import {passBox,ok,eq,icons,openPage,box,newRule} from "./ui-lib.mjs";

async function runHero(){ passBox().name="hero";
  const {browser,page,errors}=await openPage("normal");
  /* cache busting and timing: every own module / data file loads once, through the import map (?v=), and the start-up marks exist */
  { const res=await page.evaluate(()=>performance.getEntriesByType("resource").map(r=>r.name).filter(n=>/\/(js|data)\/[^/]+\.(js|json)(\?|$)/.test(n)));
    const bare=res.filter(n=>!/\?v=/.test(n)),seen={};res.forEach(n=>{const k=n.split("?")[0];seen[k]=(seen[k]||0)+1;});
    eq(bare.join(" "),"","every own module and data file is loaded with ?v=");
    eq(Object.entries(seen).filter(([k,n])=>n>1).map(([k])=>k).join(" "),"","no module is loaded twice");
    ok(Object.keys(seen).length>=11,"all own modules come through the import map ("+Object.keys(seen).length+")");
    const t=await page.evaluate(()=>Object.fromEntries(["of:modules","of:init","of:boot"].map(n=>{const e=performance.getEntriesByName(n)[0];return[n,e?Math.round(e.duration):null];})));
    ok(t["of:modules"]!==null&&t["of:init"]!==null&&t["of:boot"]!==null&&t["of:boot"]>=t["of:init"],"start-up is measured (of:modules / of:init / of:boot)");
    console.log("  timing (local, CDN files from disk): modules "+t["of:modules"]+" ms, init "+t["of:init"]+" ms, boot "+t["of:boot"]+" ms");
  }
  /* START tab: first visit lands here; three equal quick actions; every visit, also with a saved filter, lands here */
  ok(await page.isVisible("#p-start")&&await page.$eval("#t-start",b=>b.getAttribute("aria-selected"))==="true","first visit: the Start tab is open");
  eq((await page.$$eval("#p-start .quick-card b",b=>b.map(x=>x.textContent))).join("|"),"Quick Setup|Rule Editor|Import Build","three quick actions");
  eq((await page.$$("#p-start .quick-card .icon-badge svg,#p-start .quick-card .icon-badge i")).length,3,"each card has its gold icon badge");
  {const w=await page.$$eval("#p-start .quick-card",c=>c.map(x=>Math.round(x.getBoundingClientRect().width)));ok(Math.abs(w[1]-w[2])<=2&&w[0]>w[1],"Quick Filter is the main card, the other two are the same width ("+w.join("/")+")");}
  ok(/200 rules/.test(await page.textContent("#p-start"))&&/when you share it or save it to your account/.test(await page.textContent("#p-start")),"value line names the limit and what leaves the browser");
  ok(!/Drop Test/i.test(await page.textContent("#p-start")),"no Drop Test on the Start page");
  /* START structure: loot scene, three ways in, 3-step line, Quick Search in the header */
  eq(await page.textContent("#h-start"),"See your loot before you play","scene heading");
  ok(await page.isVisible(".header-right .qsbar-head")&&!(await page.$("#p-start .qsbar-hero")),"Quick Search is the Ctrl+K bar in the header only (no second search on Start)");
  eq(await page.textContent("#p-start .qcta"),"Open Quick Setup \u2192","the main card carries the call to action");
  eq((await page.$$eval("#p-start .how-line span",b=>b.map(x=>x.textContent))).join("|"),"Pick Strictness & Highlights|Tune Economy & Rule Editor|Copy & Paste In-Game","step titles");
  ok(await page.$eval("#p-start .start-resume",e=>e.hidden),"first visit: no 'Pick up where you left off' strip");
  {const p2=await page.context().newPage();await p2.goto(page.url());await p2.waitForTimeout(800);
   const vis=await p2.isVisible("#p-start .start-resume"),txt=vis?await p2.textContent("#p-start .start-resume"):"";
   ok(vis&&/Pick up where you left off/.test(txt)&&/\d+\s*rules/.test(txt),"returning visitor (saved filter): the strip shows the rule count");
   await p2.close();}
  {const vis=()=>page.$$eval("#p-start .st-it",l=>l.filter(e=>getComputedStyle(e).visibility==="visible").length),stat=()=>page.textContent('#p-start [data-st="show"]');
   const end=await vis();ok((await stat()).startsWith(end+" / "),"the counter matches the labels on the ground ("+end+")");
   await page.hover('#p-start .st-pick[data-pre="uber"]');await page.waitForTimeout(300);
   ok(await vis()<end,"pointing at Uber Strict previews it");
   await page.mouse.move(2,2);await page.waitForTimeout(300);
   eq(await vis(),end,"leaving the card goes back to the chosen strictness");
   await page.click('#p-start .st-pick[data-pre="uber"]');await page.waitForTimeout(300);
   ok(await vis()<end,"Uber Strict leaves fewer labels than Endgame");
   eq(await page.textContent("#p-start .qcta"),"Start with Uber Strict \u2192","the main card takes the picked strictness");
   await page.click("#p-start .st-ghost");await page.waitForTimeout(200);
   eq(await vis(),await page.$$eval("#p-start .st-it",l=>l.length),"Show hidden brings back every drop");
   /* the drops never cover each other, the head or the cards, from phone to wide screen (pictures and labels) */
   const size=page.viewportSize();await page.click('#p-start .st-pick[data-pre="leveling"]');
   for(const w of [390,800,1024,1400,1920]){await page.setViewportSize({width:w,height:900});await page.mouse.move(2,2);await page.waitForTimeout(300);
    eq(await page.evaluate(()=>{const R=e=>e.getBoundingClientRect(),hit=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>6&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>6;
      const B=[...document.querySelectorAll("#p-start .st-it")].filter(e=>getComputedStyle(e).visibility==="visible").flatMap(e=>[...e.querySelectorAll(".lbl,.st-art")].map(x=>[e.dataset.i,R(x)]));
      for(const x of document.querySelectorAll("#p-start .st-title,#p-start .st-stats,#p-start .st-pick"))B.push([x.className,R(x)]);
      return B.flatMap(([n,a],i)=>B.slice(i+1).filter(([m,b])=>n!==m&&hit(a,b)).map(([m])=>n+"/"+m)).join(" ");}),"","start scene at "+w+" px: nothing lies on top of each other");}
   /* the longest tab names of any language stay clear of the logo and the search */
   await page.setViewportSize({width:1250,height:900});await page.evaluate(()=>{["Начало","Редактор","Модули","Импортиране на филтър","Ръководство"].forEach((t,i)=>{document.querySelector("nav.nav").children[i].textContent=t;});});await page.waitForTimeout(300);
   ok(await page.evaluate(()=>{const R=s=>document.querySelector(s).getBoundingClientRect();return R("#t-start").left>=R(".brand-center").right-1&&R("#t-info").right<=R(".header-right").left+1;}),"long tab names do not run into the logo or the search");
   await page.setViewportSize(size);
   await page.reload();await page.waitForTimeout(900);}
  /* Quick Search: Ctrl+K opens, typing filters, Esc closes, Enter runs */
  await page.keyboard.press("Control+k");await page.waitForTimeout(200);
  ok(await page.isVisible(".qs-box"),"Ctrl+K opens Quick Search");
  await page.fill(".qs-input","import");await page.waitForTimeout(150);
  ok((await page.$$(".qs-item")).length>=1,"typing filters the list");
  await page.fill(".qs-input","zzzqqq");await page.waitForTimeout(150);
  ok(await page.isVisible(".qs-none"),"no match shows the empty note");
  await page.keyboard.press("Escape");await page.waitForTimeout(150);
  ok(!(await page.isVisible(".qs-box")),"Esc closes Quick Search");
  await page.click(".header-right .qsbar-head");await page.waitForTimeout(200);
  await page.fill(".qs-input","Rule Editor");await page.waitForTimeout(150);await page.keyboard.press("Enter");await page.waitForTimeout(300);
  ok(!(await page.isVisible(".qs-box"))&&await page.isVisible("#edCols"),"Enter on Rule Editor opens the Rule Editor");
  await page.keyboard.press("Control+k");await page.waitForTimeout(200);await page.fill(".qs-input","Quick Setup");await page.waitForTimeout(150);await page.keyboard.press("Enter");await page.waitForTimeout(300);
  ok(await page.isVisible("#ezBox"),"Enter on Quick Setup in Quick Search opens it");
  await page.click('[data-wiz="skip"]').catch(()=>{});await page.waitForTimeout(200);
  await page.click("#t-start");await page.waitForTimeout(200);
  await page.click('#p-start .qcta');await page.waitForTimeout(300);
  ok(await page.isVisible("#ezBox"),"main card button Open Quick Filter works");
  await page.click("#t-start");await page.waitForTimeout(200);
  await page.click('#p-start .quick-card[data-start="easy"]');await page.waitForTimeout(300);
  ok(await page.isVisible("#ezBox")&&await page.isVisible("#p-edit"),"Quick Filter opens the Editor in Easy Mode");
  ok(await page.evaluate(()=>document.querySelector("#ezBox").classList.contains("wiz")&&document.querySelector("#ezBox").dataset.step==="1")&&await page.isVisible("#wizBar"),"Quick Filter card on START opens the onboarding wizard at step 1");
  await page.click('[data-wiz="skip"]');await page.waitForTimeout(200);
  ok(await page.isVisible("#wizReplay"),"after skipping, the cockpit keeps the Replay Setup Wizard button");
  await page.click("#t-start");await page.waitForTimeout(200);
  await page.click('#p-start .qcta');await page.waitForTimeout(300);
  ok(await page.isVisible("#wizBar"),"the Open Quick Filter button also opens the wizard");
  await page.click('[data-wiz="skip"]');await page.waitForTimeout(200);
  await page.click("#t-start");await page.waitForTimeout(200);await page.click('#p-start .st-pick[data-pre="leveling"]');await page.click('#p-start .qcta');await page.waitForTimeout(300);
  eq(await page.evaluate(()=>JSON.parse(localStorage.getItem("oathfilter-easy")).s.pre),"leveling","the strictness picked on Start is set in Quick Setup");
  eq(await page.$eval("#ezBox",e=>e.dataset.step),"2","the wizard does not ask for the strictness again: it starts at Build");
  await page.click('[data-wiz="skip"]');await page.waitForTimeout(200);
  await page.click("#t-start");await page.waitForTimeout(200);await page.click('#p-start .quick-card[data-start="adv"]');await page.waitForTimeout(300);
  ok(await page.isVisible("#edCols")&&!(await page.isVisible("#ezBox")),"Advanced Rule Editor opens the Editor in Advanced Mode");
  await page.click("#t-start");await page.waitForTimeout(200);await page.click('#p-start .quick-card[data-start="build"]');await page.waitForTimeout(300);
  ok(await page.isVisible("#p-edit")&&await page.isVisible("#bzIn"),"Import Build Link opens the build dialog");
  await page.keyboard.press("Escape");await page.waitForTimeout(150);
  await newRule(page).catch(()=>{});await page.waitForTimeout(200);
  await page.reload();await page.waitForTimeout(900);
  ok(await page.isVisible("#p-start")&&!(await page.isVisible("#p-edit")),"a returning visitor with a saved filter also lands on Start");await page.click("[data-view=edit]");await page.waitForTimeout(200);ok(await page.isVisible("#p-edit"),"the saved filter is still there: the Editor is one click away");
  /* Import tab: a code over 200 rules is named right away, a normal one is not */
  { await page.click("[data-view=io]");const code=n=>"BOFILTER:1,-1"+"|1,0,4,0,0,2,0,0,0,255".repeat(n);
    await page.fill("#codeIn",code(201));await page.waitForTimeout(450);
    ok(await page.isVisible("#impLim")&&/201 rules/.test(await page.textContent("#impLim")),"Import tab: a 201-rule code gets a note");
    await page.fill("#codeIn",code(3));await page.waitForTimeout(450);ok(!(await page.isVisible("#impLim")),"Import tab: a 3-rule code gets no note");
    await page.fill("#codeIn",code(201));await page.waitForTimeout(450);
  }
  /* Copy and Share warn about an over-long imported list, but do not block */
  { const thirteen="BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a="+[...Array(13)].map((_,i)=>"l"+i).join("+"),keepIn=await page.inputValue("#codeIn");
    await page.fill("#codeIn",thirteen);await page.click("#load");await page.waitForTimeout(250);
    if(await page.isVisible("#loadYes"))await page.click("#loadYes");await page.waitForTimeout(300);
    await page.click("[data-view=edit]");await page.click('#ezMode [data-ezm="adv"]');await page.waitForTimeout(300);
    await page.click("#copyAdv");await page.waitForTimeout(300);
    ok(await page.isVisible("#gateGo")&&/Rule 1: 13 named affixes, the game allows 12 per rule\./.test(await page.textContent("#shrBody")),"Copy: an over-long named-line list is reported before copying");
    ok(/Copy anyway/.test(await page.textContent("#gateGo")),"Copy: the warning offers Copy anyway (no hard block)");
    await page.click("#gateGo");await page.waitForTimeout(300);ok(!(await page.isVisible("#gateGo")),"Copy anyway closes the warning");
    await page.click("#shMake");await page.waitForTimeout(300);
    ok(await page.isVisible("#gateGo")&&/Share anyway/.test(await page.textContent("#gateGo"))&&/13 named affixes/.test(await page.textContent("#shrBody")),"Share: the same warning before anything is sent");
    await page.click("#gateNo");await page.waitForTimeout(200);
    await page.click("[data-view=io]");await page.fill("#codeIn",keepIn);await page.waitForTimeout(450);
  }
  /* over the limit and merging does not help: leave out switched-off rules, and show what would be cut */
  { const row=on=>"|"+on+",0,4,0,0,2,0,0,0,255",long="BOFILTER:1,-1"+row(0).repeat(40)+row(1).repeat(190),keepIn=await page.inputValue("#codeIn");
    await page.fill("#codeIn",long);await page.click("#load");await page.waitForTimeout(250);
    if(await page.isVisible("#loadYes"))await page.click("#loadYes");await page.waitForTimeout(600);
    await page.click("[data-view=edit]");await page.click('#ezMode [data-ezm="adv"]');await page.waitForTimeout(600);
    await page.evaluate(()=>{window.__copied="";Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async t=>{window.__copied=t;}}});});
    await page.click("#copyAdv");await page.waitForTimeout(400);
    const body=await page.textContent("#shrBody");
    ok(await page.isVisible("#gateOff")&&/Leave out switched-off rules and copy/.test(await page.textContent("#gateOff"))&&/Left out: 40\. Remaining: 190\./.test(body),"Copy: over the limit offers to leave out switched-off rules");
    ok(await page.locator("#shrBody .shcut li").count()===30&&await page.getAttribute("#shrBody .shcut","start")==="201","Copy: the 30 rules past the limit are listed from 201");
    ok(await page.evaluate(()=>{const l=document.querySelector("#shrBody .shcut");return l.scrollHeight>l.clientHeight&&l.clientHeight<=170;}),"Copy: the list of cut rules scrolls inside the dialog");
    ok(await page.evaluate(()=>window.__copied===""),"Copy: nothing is copied before the choice");
    await page.click("#gateOff");await page.waitForTimeout(400);
    ok(await page.evaluate(()=>(window.__copied.match(/\|/g)||[]).length===190&&!/\|0,/.test(window.__copied)),"Copy: the copied code holds the 190 switched-on rules only");
    ok(/230/.test(await page.textContent("#cap")),"Copy: the filter on the page keeps all 230 rules");
    await page.click("[data-view=io]");await page.fill("#codeIn",keepIn);await page.waitForTimeout(450);
  }
  /* the same dialog in German: title, texts, button and list heading are translated, numbers stay */
  { const row=on=>"|"+on+",0,4,0,0,2,0,0,0,255",long="BOFILTER:1,-1"+row(0).repeat(40)+row(1).repeat(190),keepIn=await page.inputValue("#codeIn"),keepLang=await page.inputValue("#langSel");
    await page.click("[data-view=io]");await page.fill("#codeIn",long);await page.click("#load");await page.waitForTimeout(250);
    if(await page.isVisible("#loadYes"))await page.click("#loadYes");await page.waitForTimeout(600);
    await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));await page.selectOption("#langSel","de");await page.waitForTimeout(700);
    await page.click("[data-view=edit]");await page.click('#ezMode [data-ezm="adv"]');await page.waitForTimeout(600);
    await page.click("#copyAdv");await page.waitForTimeout(500);
    const t=await page.textContent("#shr");
    ok(["Zu viele Regeln zum Kopieren","Dein Filter hat 230 Regeln","Weggelassen: 40. Übrig: 190.","Ausgeschaltete Regeln weglassen und kopieren","Regeln abschneiden"].every(x=>t.includes(x)),"export dialog is translated into German with the right numbers");
    ok(!/Too many rules|switched-off|Nothing is copied|would cut/.test(t),"export dialog has no English leftovers in German");
    await page.click("#gateNo");await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));await page.selectOption("#langSel",keepLang);await page.waitForTimeout(500);
    await page.click("[data-view=io]");await page.fill("#codeIn",keepIn);await page.waitForTimeout(450);
  }
  /* a shared filter with 201 rules: the preview names the limit, Save as module is off, nothing is written */
  { const big="BOFILTER:1,-1"+"|1,0,4,0,0,2,0,0,0,255".repeat(201),hash="#s=p"+Buffer.from(JSON.stringify({v:1,c:big,n:[]})).toString("base64url");
    const mods=()=>page.evaluate(()=>localStorage.getItem("oathfilter-modules")),m0=await mods();
    await page.evaluate(h=>{location.hash=h;},hash);await page.waitForTimeout(900);
    ok(await page.isVisible("#shrLim")&&/201 rules/.test(await page.textContent("#shrLim")),"shared 201-rule filter: the preview names the 200 limit");
    ok(await page.isDisabled("#shrSave"),"shared 201-rule filter: Save as module is off");
    ok(await mods()===m0,"shared 201-rule filter: no module was written");
    await page.click("#shrNo");await page.waitForTimeout(200);await page.evaluate(()=>history.replaceState(null,"",location.pathname));
  }
  await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));await page.selectOption("#langSel","de");await page.waitForTimeout(700);
  ok((await page.textContent("#t-start")).trim().length>0,"the Start tab label is there after the language switch");
  ok(/201/.test(await page.textContent("#impLim"))&&!/This code has/.test(await page.textContent("#impLim")),"the Import tab note is translated: "+(await page.textContent("#impLim")).slice(0,60));
  ok(errors.length===0,"no script errors: "+errors.join(" | "));
  await browser.close();
}

async function runNarrow(){
  passBox().name="420px";
  const {browser,page,errors}=await openPage("on",420);
  await page.click("[data-view=edit]");await page.waitForTimeout(300);
  {const sh=await box(page,"#shMake"),cl=await box(page,"#clearF");
   ok(cl.t>=sh.b,"Clear filter sits on its own row below Copy and Share");
   ok(cl.r<=420,"Clear filter is inside the viewport");}
  ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),"editor: no horizontal scroll");
  await page.click("#mdOpen");await page.waitForTimeout(700);
  await icons(page,"modules at 420px");
  ok(await page.evaluate(()=>{const m=document.querySelector(".mx-scroll");return m.scrollWidth<=m.clientWidth+1;}),"modules: no horizontal scroll");
  await page.keyboard.press("Escape");await page.waitForTimeout(250);
  ok(errors.length===0,"script errors: "+errors.join(" | "));
  await browser.close();
}

export const PASSES=[["hero",runHero,28],["420px",runNarrow]];
