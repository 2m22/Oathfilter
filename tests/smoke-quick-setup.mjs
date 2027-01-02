/* Browser tests: Quick Setup (Easy Mode) and the first-visit wizard, with Share and import while it is on. Run: node tests/ui-smoke.mjs quick-setup */
import {passBox,ok,eq,ROT,ROTATED,icons,openPage} from "./ui-lib.mjs";

async function runQuickSetup(){
  passBox().name="quick setup";
  const {browser,page,errors}=await openPage("on");
  await page.click("[data-view=edit]");await page.waitForTimeout(300);
  /* Easy Mode "Details" keeps its chevron when its text is updated */
  await page.click("#ezMode button:first-child");await page.waitForTimeout(400);
  await icons(page,"Easy Mode");
  ok((await page.$$("#ezDet>summary .fold-chev")).length===1,"Easy Mode Details has one chevron");
  await page.click("#ezDet>summary");await page.waitForTimeout(200);
  ok(await page.$eval("#ezDet",d=>d.open),"Easy Mode Details opens");
  ok(await page.evaluate(ROT,"#ezDet .fold-chev")===ROTATED,"Easy Mode Details chevron turns");
  await page.focus("#ezDet>summary");await page.keyboard.press("Enter");await page.waitForTimeout(150);
  ok(!(await page.$eval("#ezDet",d=>d.open)),"Enter closes Easy Mode Details");

  /* Easy Mode: three steps (strictness, build highlights, economy & always keep) and the live drop preview; a formula pill and a Reset link instead of a Custom badge */
  const pressed=()=>page.$$eval("#ezCtl .ezstrict button",b=>b.filter(x=>x.getAttribute("aria-pressed")==="true").map(x=>x.querySelector(".cn").textContent.trim()));
  const fml=()=>page.$eval("#ezFormula",e=>e.textContent.trim());
  const rst=()=>page.isVisible("#ezReset");
  const ezp=(sel)=>page.$eval(sel,b=>b.getAttribute("aria-pressed"));
  eq((await page.$$eval("#ezCtl .ezstrict button .cn",b=>b.map(x=>x.textContent.trim()))).join("|"),"Leveling|Endgame|Uber Strict","step 1: three strictness buttons");
  ok((await page.$$("#ez-rl,.ezsl,.eztk,.ezcard,#ezState,#ezBuildsB")).length===0,"no Rupture Level slider, no preset cards, no Custom badge");
  eq((await page.$$eval("#ezCtl .ezg .ezgt span",s=>s.map(x=>x.textContent))).join("|"),"Playstyle|Damage|Defense & Util","step 2: three highlight rows");
  eq((await page.$$eval("#ezCtl .ezt",s=>s.map(x=>x.textContent.replace(/^\d/,"").trim()))).join("|"),"Strictness|Build focus|Idols|Economy & always keep|Look|Live drop preview","Easy Mode headings");
  eq((await page.$$eval("#ezCtl .ez3:not(.ezpm) .ezc3 .cb2 span",s=>s.map(x=>x.textContent))).join("|"),"Normal|Magic|Core-touched|Rune bases|Ashen & Gnome","step 3: the cards and their chips");
  ok(/Always Keep overrides Sell & Hide/.test(await page.textContent("#ezCtl .ezprio")),"step 3 names the priority");
  ok((await page.$$eval("#ezSumK,#ezSumH",e=>e.map(x=>x.textContent.length>10))).every(Boolean),"each card has one summary line");
  ok(await page.$$eval("#ezCtl .ezt,#ezCtl .ezc3t",h=>h.every(x=>getComputedStyle(x).whiteSpace==="nowrap")),"section and card headings stay on one line");
  await page.click('#ezCtl [data-ez="pre,uber"]');await page.waitForTimeout(150);
  eq(await page.textContent("#ezSumH"),"Sold: Normal and Magic gear. Weak Normal and Magic Idols are sold too. Normal and Magic Dwarven Runes are hidden. Weak Rares are salvaged: they give affixes for crafting, but the items are gone.","Uber Strict: the summary says what really happens");
  await page.click('#ezCtl [data-ez="pre,endgame"]');await page.waitForTimeout(150);
  ok(JSON.stringify(await pressed())==='["Endgame"]'&&await fml()==="Endgame"&&!await rst(),"Endgame: selected, formula Endgame, no Reset link");
  await page.click('#ezCtl [data-ez="arch,attack"]');await page.waitForTimeout(150);
  ok(JSON.stringify(await pressed())==='["Endgame"]'&&await fml()==="Endgame + 1 Highlight"&&!await rst(),"a highlight shows in the formula and keeps Endgame");
  await page.click('#ezCtl [data-ez="hn"]');await page.waitForTimeout(150);
  ok(JSON.stringify(await pressed())==='["Endgame"]'&&/\(adjusted\)/.test(await fml())&&await rst()&&/Reset to Endgame defaults/.test(await page.textContent("#ezReset")),"changing a preset setting shows (adjusted) and the Reset link");
  await page.click("#ezReset");await page.waitForTimeout(150);
  /* Look (step 5): colour and display per group and per pick: kept, shown, reset; the preset label stays */
  {const sw='#ezLook [data-lkc="g,idols,3"]',rb='#ezLkReset',beam='#ezLook [data-lkm="g,idols,beam"]',show='#ezLook [data-lkm="g,idols,show"]',pr=sel=>page.$eval(sel,b=>b.getAttribute("aria-pressed"));
   {const rows=await page.$eval("#ezLook .ezlkgrid",g=>g.querySelectorAll(".ezlkrow").length),out=await page.$$eval("#ezLook .ezlkout li",l=>l.length);
    ok(rows>=3&&rows+out===7&&(await page.$$eval("#ezLook [data-lkc$=',d']",l=>l.length))>=rows,"Easy Mode Look: a row with a colour choice only for groups that have a rule ("+rows+"), the other "+out+" listed under Not in this filter");
    ok((await page.$$eval("#ezCtl [data-ez='hls,1'],#ezCtl [data-ez='hls,0']",l=>l.length))===2&&(await page.$$eval("#ezGH [data-ez='gems,0']",l=>l.length))===1&&(await page.$$eval("#ezGH [data-ez='hl']",l=>l.length))===0,"Easy Mode: Gems have Show, Hide and Sell; the highlight switch for everything sits in Look");
    if(await page.$("#ezLook [data-lkex='uniques']")){await page.click("#ezLook [data-lkex='uniques']");await page.waitForTimeout(250);ok(!!(await page.$("#ezLook [data-lkc='g,uniques,3']")),"Easy Mode Look: adding Uniques makes a row with a colour choice");await page.click("#ezLook [data-lkex='uniques']");await page.waitForTimeout(250);ok(!(await page.$("#ezLook [data-lkc='g,uniques,3']"))&&!!(await page.$("#ezLook [data-lkex='uniques']")),"Easy Mode Look: removing the rule puts Uniques back under Not in this filter");}}
   ok((await page.$$eval("#ezCtl select[data-ezsc]",l=>l.length))===0,"the colour dropdowns are gone from steps 1 to 4");
   ok(await page.$eval(rb,b=>b.hidden),"no Reset all link before a Look choice");
   await page.click(sw);await page.waitForTimeout(250);
   eq(await pr(sw),"true","the chosen Idol colour stays after the rules are rebuilt");
   ok(!(await page.$eval(rb,b=>b.hidden))&&JSON.stringify(await pressed())==='["Endgame"]',"a Look choice shows Reset all and keeps the preset label");
   await page.click(show);await page.waitForTimeout(250);
   eq(await pr(show),"true","a display choice stays pressed");
   await page.click(show);await page.waitForTimeout(250);
   eq(await pr(show),"false","pressing the chosen display again goes back to the default");
   await page.click(rb);await page.waitForTimeout(250);
   eq(await pr(sw),"false","Reset all puts the Idol colour back");}
  ok(!await rst()&&await fml()==="Endgame + 1 Highlight"&&await ezp('#ezCtl [data-ez="hn"]')==="true","Reset brings back the Endgame settings and keeps the highlight");
  await page.click('#ezCtl [data-ez="pre,uber"]');await page.waitForTimeout(150);
  ok(JSON.stringify(await pressed())==='["Uber Strict"]'&&await ezp('#ezCtl [data-ez="dr,hide"]')==="true","Uber Strict hides Dwarven Runes");
  ok((await page.$$('#ezCtl [data-ez^="dr,"]')).length===2&&!(await page.$('#ezCtl [data-ez="dr,sell"]')),"Dwarven Runes: Show All and Hide only (Sell does not work on them in the game)");
  await page.$eval("#ezPickMore",d=>{d.open=true;});
  ok(await ezp('#ezCtl [data-ez="t0,all"]')==="true"&&await ezp('#ezCtl [data-ez="isz,all"]')==="true","T0 lines and Idol shapes: nothing picked = All is on");
  await page.click('#ezCtl [data-ez="isz,3"]');await page.waitForTimeout(150);
  ok(await ezp('#ezCtl [data-ez="isz,3"]')==="true"&&await ezp('#ezCtl [data-ez="isz,all"]')==="false"&&JSON.stringify(await pressed())==='["Uber Strict"]',"picking an Idol shape turns All off and keeps the preset label");
  await page.click('#ezCtl [data-ez="isz,all"]');await page.waitForTimeout(150);
  ok(await ezp('#ezCtl [data-ez="isz,all"]')==="true"&&await ezp('#ezCtl [data-ez="isz,3"]')==="false","All shapes clears the picks");
  await page.click('#ezCtl [data-ez="pre,leveling"]');await page.waitForTimeout(150);
  ok(await ezp('#ezCtl [data-ez="hn"]')==="false"&&await ezp('#ezCtl [data-ez="hm"]')==="false","Leveling hides no Normal or Magic gear");
  await page.click('#ezCtl [data-ezact="clearall"]');await page.waitForTimeout(150);
  ok(await fml()==="Leveling"&&JSON.stringify(await pressed())==='["Leveling"]',"Clear removes the highlights and keeps the strictness");
  ok(/3\/3 Protected/.test(await page.textContent("#ezProt"))&&await page.$eval("#ezKeep",e=>e.classList.contains("on")),"Always keep: 3/3 Protected, the card is gold");
  await page.click("#ezProt");await page.waitForTimeout(150);
  ok(/0\/3 Protected/.test(await page.textContent("#ezProt"))&&!(await page.$eval("#ezKeep",e=>e.classList.contains("on"))),"0/3 Protected: the card turns grey");
  await page.click("#ezProt");await page.waitForTimeout(150);ok(/3\/3 Protected/.test(await page.textContent("#ezProt")),"the toggle protects all three again");
  eq((await page.$$("#ezDrops .ezdrop")).length,4,"live drop preview: four sample drops");
  ok((await page.$$eval("#ezDrops .ezdrop b",b=>b.map(x=>x.textContent))).every(t=>/^(Hidden|Shown|Highlighted|Beam|Sold|Salvaged)$/.test(t)),"each sample drop shows what the rules do with it");
  ok(/rules?$/.test(await page.textContent("#ezLiveF")),"the live formula names the rule count");
  ok(/\d+ \/ 200/.test(await page.$eval("#cap",e=>e.textContent)),"the header shows the one rule counter, X / 200");
  ok(/\d+ \/ 200 rules/.test(await page.$eval("#ezOut",e=>e.textContent)),"the Easy Mode status bar shows the rule count");
  ok(!/\d+ \/ 200/.test(await page.$eval("#ezDetS",e=>e.textContent)),"the collapsed details do not repeat it");

  /* Share in Easy Mode uses the Easy preview and leaves the active filter alone */
  { await page.route("**/oathfilter-share.mathiesjng.workers.dev/**",r=>r.fulfill({status:200,contentType:"application/json",headers:{"Access-Control-Allow-Origin":"*"},body:JSON.stringify({id:"smoke123",key:r.request().method()==="POST"?"k".repeat(40):undefined})}));
    await page.click('#ezCtl [data-ez="pre,endgame"]');await page.waitForTimeout(500);
    await page.click('#ezMode [data-ezm="adv"]');await page.waitForTimeout(200);
    await page.click("#clearF");await page.waitForTimeout(200); /* own filter: empty, so not linked to Easy Mode */
    await page.click('#ezMode [data-ezm="easy"]');await page.waitForTimeout(500);
    const active=()=>page.evaluate(()=>localStorage.getItem("oathfilter4"));
    const before=await active();
    const sent=page.waitForRequest(q=>q.method()==="POST"&&/\/s$/.test(q.url()),{timeout:5000}).then(q=>JSON.parse(q.postData())).catch(()=>null);
    await page.click("#shMake");
    if(await page.isVisible("#gateGo"))await page.click("#gateGo");
    const body=await sent;await page.waitForTimeout(500);
    ok(!!body&&body.bofilter.split("|").length>1,"Share in Easy Mode sends the Easy preview rules");
    ok(await active()===before,"Share in Easy Mode does not change the active filter");
    ok(await page.isVisible("#shRes")&&/workers\.dev\/v\/smoke123$/.test(await page.inputValue("#shUrl")),"the share link is shown");
    ok(body&&body.filterName===""&&body.live===true&&!(await page.isVisible("#shName")),"one click makes the link; name and update stay folded");
    await page.click('#ezCtl [data-ez="pre,uber"]');await page.waitForTimeout(500);
    ok(!(await page.isVisible("#shRes")),"changing the Easy preview hides the outdated link");
    const upd=page.waitForRequest(q=>q.method()==="PUT"&&/\/s\/smoke123$/.test(q.url()),{timeout:5000}).then(q=>JSON.parse(q.postData())).catch(()=>null);
    await page.click("#shMake");if(await page.isVisible("#gateGo"))await page.click("#gateGo");await page.waitForTimeout(500);
    await page.click("#shMore summary");await page.fill("#shName","My uber");
    await page.click("#shGo");if(await page.isVisible("#gateGo"))await page.click("#gateGo");
    const ub=await upd;await page.waitForTimeout(500);
    ok(!!ub&&ub.key==="k".repeat(40)&&ub.filterName==="My uber"&&ub.bofilter!==body.bofilter&&/Link updated/.test(await page.textContent("#shMsg"))&&/\/v\/smoke123$/.test(await page.inputValue("#shUrl")),"Update link sends name and filter behind the same address");
    await page.$eval("#shPanel",e=>{e.hidden=true;});
    await page.click('#ezCtl [data-ez="pre,leveling"]');await page.waitForTimeout(400);
    await page.click('#ezBox [data-ezact="apply"]');await page.waitForTimeout(300); /* fill the active filter again for the checks below */
  }

  /* Import while Easy Mode is on: the imported filter becomes the active one in Advanced Mode, so Copy and Share use it, not the Easy preview */
  { const own=await page.evaluate(async()=>{const m=await import("/js/filter-engine.js");const g=m.decode(localStorage.getItem("oathfilter4"));g.filter.rules=g.filter.rules.slice(0,2);return m.encode(g.filter);});
    await page.click('#ezMode [data-ezm="easy"]');await page.waitForTimeout(200);
    await page.click("#t-io");await page.fill("#codeIn",own);await page.click("#load");await page.waitForTimeout(300);
    if(await page.isVisible("#loadYes")){await page.click("#loadYes");await page.waitForTimeout(300);}
    await page.click("#t-edit");await page.waitForTimeout(300);
    eq(await page.getAttribute('#ezMode [data-ezm="adv"]',"aria-pressed"),"true","import while in Easy Mode switches to Advanced Mode");
    ok(await page.isHidden("#ezBox"),"the Easy Mode box is hidden after an import");
    eq(await page.$$eval("#rules .rc,.rc",l=>l.length),2,"the imported rules are the active filter");
    await page.click('#ezMode [data-ezm="easy"]');await page.waitForTimeout(300);
  }

  /* Build focus: calm by default, nothing lost */
  { await page.click("[data-view=edit]");await page.click('#ezMode [data-ezm="easy"]');await page.waitForTimeout(300);
    if(await page.isEnabled('#ezCtl [data-ezact="clearall"]'))await page.click('#ezCtl [data-ezact="clearall"]');await page.waitForTimeout(150);
    const vis=()=>page.$$eval('#ezCtl .ezg [data-ez^="arch,"]',b=>b.filter(x=>x.offsetParent!==null).length);
    const all=await page.$$eval('#ezCtl .ezg [data-ez^="arch,"]',b=>b.length);
    eq(all,30,"all focus chips are still there");eq(await vis(),19,"only the core chips show at first");
    eq((await page.$$("#ezCtl .ezmb")).length,3,"three groups have More");
    const mb='#ezCtl .ezg:nth-child(3) .ezmb';
    await page.click(mb);ok(await page.isVisible('#ezCtl [data-ez="arch,orbit"]')&&await page.$eval(mb,b=>b.getAttribute("aria-expanded")==="true"&&/Less/.test(b.textContent)),"More shows the rest");
    await page.click('#ezCtl [data-ez="arch,orbit"]');await page.waitForTimeout(150);await page.click(mb);
    ok(await page.isVisible('#ezCtl [data-ez="arch,orbit"]')&&!(await page.isVisible('#ezCtl [data-ez="arch,chain"]')),"a picked chip stays visible after Less");
    ok(/1 picked/.test(await page.textContent("#ezPicked"))&&/Orbiting/.test(await page.textContent("#ezTags")),"counter and active tags");
    await page.click('#ezTags [data-eztag="orbit"]');await page.waitForTimeout(150);
    ok((await page.textContent("#ezTags")).trim()===""&&await page.$eval('#ezCtl [data-ez="arch,orbit"]',b=>b.getAttribute("aria-pressed")==="false"),"a tag removes its pick");
    await page.click('#ezMode [data-ezm="adv"]');await page.waitForTimeout(150);
  }

  ok(errors.length===0,"script errors: "+errors.join(" | "));
  await browser.close();
}

/* the wizard's own flow on a first visit: highlights mark T0 lines, Generate & Copy ends in the done card, replay and "Skip copying, open Easy Mode" work.
   It applies the Easy Mode rules, so it runs on its own page. */
async function runWizard(){
  passBox().name="wizard";
  const {browser,page,errors}=await openPage("on");
  const r=await page.evaluate(()=>{const q=s=>document.querySelector(s),c=s=>q('#wizNav [data-wiz="'+s+'"]').click(),r={};
    c("next");q('[data-ez="arch,life"]').click();r.hit=document.querySelectorAll("#ezT0 button.hit").length;c("next");c("next");
    r.pre=q("#wizPre").textContent.trim();r.count=/^\d+ \/ 200$/.test(q("#wizRules").textContent.trim());r.bd=q("#wizBd").textContent.trim();
    c("done");r.card=!q("#wizDone").hidden&&getComputedStyle(q("#ezCtl")).display==="none";
    q('#wizDone [data-wiz="replay"]').click();r.replay=!q("#wizBar").hidden&&q("#ezBox").dataset.step==="1"&&getComputedStyle(q("#ezCtl")).display!=="none"&&q("#wizDone").hidden;
    c("next");c("next");c("next");c("open");r.closed=q("#wizBar").hidden&&q("#wizDone").hidden;r.replayBtn=!q("#wizReplay").hidden;return r;});
  const ia=await page.evaluate(()=>{const q=s=>document.querySelector(s),o={};
    const ev=q("[data-view=edit]");if(ev)ev.click();const rep=q("#wizReplay");if(rep)rep.click();q('#wizNav [data-wiz="next"]').click();q('#wizNav [data-wiz="next"]').click();
    const on=s=>q('[data-ez="'+s+'"]').getAttribute("aria-pressed")==="true";
    o.step=q("#ezBox").dataset.step;o.card=!!q("#ezIA")&&q("#ezIA").getBoundingClientRect().width>0;o.auto=on("ia,auto");o.rare=[...document.querySelectorAll('#ezIA [data-ez^="ia,idol_grand"]')].filter(b=>b.getAttribute("aria-pressed")==="true").length;
    const other=q('#ezIA [data-ez^="ia,idol_grand_life_inc"]');other.click();o.autoOff=!on("ia,auto");o.picked=on("ia,idol_grand_life_inc");
    q('[data-ez="ia,none"]').click();o.none=on("ia,none")&&!on("ia,idol_grand_life_inc");q('[data-ez="ia,auto"]').click();o.back=on("ia,auto");
    o.acc=!!q("#wizBar [data-acc]");return o;});
  ok(ia.card&&ia.auto&&ia.rare>=8,"Idols card: Idol lines are listed and the rarest are preselected ("+JSON.stringify(ia)+")");
  ok(ia.autoOff&&ia.picked&&ia.none&&ia.back,"Idols card: a manual pick leaves auto, None clears, Automatic restores");
  ok(ia.acc===false,"no accent swatches in the wizard bar");
  await page.evaluate(()=>{const q=s=>document.querySelector(s);q('#wizNav [data-wiz="next"]').click();q('#wizNav [data-wiz="next"]').click();q('#wizNav [data-wiz="next"]').click();q('#wizNav [data-wiz="next"]').click();q('#wizNav [data-wiz="done"]').click();});
  await page.waitForTimeout(300);
  if(await page.isVisible('[data-ezact="replace"]')){await page.click('[data-ezact="replace"]');await page.waitForTimeout(300);ok(await page.isVisible("#wizDone"),"after confirming 'Replace your rules?' the wizard still ends in the done card");}
  ok(await page.isVisible('#wizDone [data-wiz="share"]'),"done card has a Share button");
  await page.click('#wizDone [data-wiz="share"]');await page.waitForTimeout(400);
  ok(await page.isVisible("#shPanel"),"Share on the done card opens the share panel");
  ok(r.hit>0,"a picked highlight marks T0 lines ("+r.hit+")");ok(r.pre==="Endgame"&&r.count,"the stepper shows the preset and the rule count ("+JSON.stringify(r)+")");ok(/^Gear \d+/.test(r.bd)&&/Ashen 9/.test(r.bd)&&/\d+ of 200 free$/.test(r.bd),"the wizard shows the rule budget by kind ("+r.bd+")");
  ok(r.card,"Generate & Copy ends in the done card");ok(r.replay,"the done card replays the wizard on step 1");
  ok(r.closed&&r.replayBtn,"Skip copying, open Easy Mode closes the wizard and shows the replay button");
  ok(errors.length===0,"wizard: no page errors ("+errors.join("; ")+")");
  await browser.close();
}

/* E-01 (audit): finishing the wizard must not replace an existing filter silently, even when Easy Mode was never applied (empty oathfilter-easy) */
async function runWizardGuard(){
  passBox().name="wizard guard";
  const code="BOFILTER:1,-1|1,13,0,0,0,3,0,0,0,255|1,4,1,0,0,1,0,0,0,255|1,14,0,0,0,3,4,0,0,1";
  const {browser,page,errors}=await openPage("on",1400,{fn:c=>{try{if(!localStorage.getItem("seeded")){localStorage.setItem("seeded","1");localStorage.setItem("oathfilter4",c);localStorage.removeItem("oathfilter-easy");}}catch(e){}},arg:code});
  const rules=()=>page.evaluate(()=>(localStorage.getItem("oathfilter4")||"").split("|").length-1);
  ok(await rules()===3,"wizard guard: the seeded 3-rule filter is loaded ("+await rules()+")");
  await page.evaluate(()=>{const q=s=>document.querySelector(s);const ev=q("[data-view=edit]");if(ev)ev.click();const rep=q("#wizReplay");if(rep)rep.click();
    const c=s=>q('#wizNav [data-wiz="'+s+'"]').click();c("next");c("next");c("next");c("next");c("done");});
  await page.waitForTimeout(400);
  ok(await page.isVisible('[data-ezact="replace"]'),"wizard guard: finishing the wizard asks 'Replace your rules?' when a filter already exists");
  ok(await rules()===3,"wizard guard: the existing filter is untouched until the answer");
  await page.click('[data-ezact="replace"]');await page.waitForTimeout(400);
  ok(await rules()>3,"wizard guard: after Replace the Easy Mode rules are in place ("+await rules()+" rules)");
  ok(await page.isVisible("#wizDone"),"wizard guard: the done card shows after the answer");
  ok(errors.length===0,"wizard guard: no page errors ("+errors.join("; ")+")");
  await browser.close();
}

/* issues #6 and #4: Idol chips that match the build picks, and Drop Test as a dialog over the wizard */
async function runWizardTools(){
  passBox().name="wizard tools";
  const {browser,page,errors}=await openPage("on");
  const mb=()=>page.evaluate(()=>({n:document.querySelectorAll("#ezIA .cb2.mb").length,more:document.querySelectorAll("#ezIA .ezidmore .cb2.mb").length,sum:!document.querySelector("#ezIMn").hidden&&document.querySelector("#ezIMc").textContent,hint:!document.querySelector("#ezIMh").hidden,gold:document.querySelectorAll('#ezIA .cb2[aria-pressed="true"]').length,tag:[...document.querySelectorAll("#ezIA .cb2.mb .mbtag")].every(t=>getComputedStyle(t).display!=="none")}));
  await page.click("[data-view=edit]");await page.evaluate(()=>window.wizStart());await page.waitForTimeout(250);
  await page.click('#wizBar [data-wiz="go,2"]');
  for(const k of ["fire","armour","es"])await page.click('#ezCtl [data-ez="arch,'+k+'"]');
  await page.click('#wizBar [data-wiz="go,3"]');await page.waitForTimeout(250);
  const a=await mb();
  ok(a.n>=3&&a.more>=2&&String(a.sum)===String(a.more)&&a.hint&&a.tag,"Idols: chips that match the picks carry the Matches your picks tag, the More summary counts them ("+JSON.stringify(a)+")");
  ok(await page.$$eval('#ezIA [data-ez="ia,auto"][aria-pressed="true"], #ezIA .cb2.mb',l=>l.length>0)&&a.gold>=8,"Idols: the gold picks (Automatic) stay as they were ("+a.gold+" chips pressed)");
  await page.click('#wizBar [data-wiz="go,2"]');for(const k of ["fire","armour","es"])await page.click('#ezCtl [data-ez="arch,'+k+'"]');await page.click('#wizBar [data-wiz="go,3"]');
  const b=await mb();ok(b.n===0&&!b.hint,"Idols: unpicking the build picks clears the marks ("+JSON.stringify(b)+")");
  await page.click('#wizBar [data-wiz="go,2"]');await page.click('#ezCtl [data-ez="arch,fire"]');await page.click('#wizBar [data-wiz="go,3"]');
  await page.click('#ezCtl [data-ez="idol,none"]');ok((await mb()).n===0,"Idols: Hide leaves nothing marked (no Idol rules)");await page.click('#ezCtl [data-ez="idol,match"]');
  /* #4 */
  await page.click('#wizNav [data-wiz="drop"]');await page.waitForTimeout(300);
  const m=await page.evaluate(()=>{const f=document.querySelector("#dtFold"),r=f.getBoundingClientRect();return{open:f.open,modal:f.classList.contains("dtmodal"),role:f.getAttribute("role"),fixed:getComputedStyle(f).position==="fixed",inView:r.width>300&&r.height>300&&r.top>=0&&r.bottom<=innerHeight+1,focus:document.activeElement.id,lock:document.body.classList.contains("dtlock"),step:document.getElementById("ezBox").dataset.step};});
  ok(m.open&&m.modal&&m.role==="dialog"&&m.fixed&&m.inView&&m.focus==="dtClose"&&m.lock&&m.step==="3","Test a drop: Drop Test opens as a dialog over the same wizard step ("+JSON.stringify(m)+")");
  await page.click("#roll25");await page.waitForTimeout(150);
  ok(+(await page.textContent("#nAll"))>=25,"Test a drop: drops can be rolled in the dialog");
  await page.keyboard.press("Escape");await page.waitForTimeout(200);
  const c=await page.evaluate(()=>({modal:document.querySelector("#dtFold").classList.contains("dtmodal"),open:document.querySelector("#dtFold").open,lock:document.body.classList.contains("dtlock"),step:document.getElementById("ezBox").dataset.step,focus:document.activeElement.dataset.wiz,marks:document.querySelectorAll("#ezIA .cb2.mb").length,pre:document.querySelector('#ezCtl [data-ez="idol,match"]').getAttribute("aria-pressed")}));
  ok(!c.modal&&!c.open&&!c.lock&&c.step==="3"&&c.focus==="drop"&&c.marks>0&&c.pre==="true","Test a drop: Escape returns to the same step with the picks kept and focus back on the button ("+JSON.stringify(c)+")");
  await page.click('#wizNav [data-wiz="drop"]');await page.click("#dtClose");ok(!(await page.$eval("#dtFold",e=>e.classList.contains("dtmodal"))),"Test a drop: the Close button closes the dialog");
  await page.click('#wizNav [data-wiz="drop"]');await page.mouse.click(4,4);ok(!(await page.$eval("#dtFold",e=>e.classList.contains("dtmodal"))),"Test a drop: a click outside closes the dialog");
  ok(errors.length===0,"wizard tools: no page errors ("+errors.join("; ")+")");
  await browser.close();
}

/* audit Q-03: a result over the rule limit is not applied and the filter stays as it was */
async function runOverLimit(){
  passBox().name="over limit";
  const code="BOFILTER:1,4|1,13,0,0,0,3,0,0,0,255";
  const {browser,page,errors}=await openPage("on",1400,{limit:5,fn:c=>{try{if(!localStorage.getItem("seeded")){localStorage.setItem("seeded","1");localStorage.setItem("oathfilter4",c);localStorage.removeItem("oathfilter-easy");}}catch(e){}},arg:code});
  const stored=()=>page.evaluate(()=>localStorage.getItem("oathfilter4"));
  const before=await stored();
  await page.evaluate(()=>{const q=s=>document.querySelector(s);const ev=q("[data-view=edit]");if(ev)ev.click();const rep=q("#wizReplay");if(rep)rep.click();
    const c=s=>q('#wizNav [data-wiz="'+s+'"]').click();c("next");c("next");c("next");c("next");c("done");});
  await page.waitForTimeout(400);
  const t=await page.evaluate(()=>{const g=document.querySelector("#gt");return g&&!g.hidden?g.textContent:"";});
  ok(/^Not applied\./.test(t),"over limit: the toast says 'Not applied.' ("+t.slice(0,60)+")");
  ok(await stored()===before,"over limit: the stored filter is untouched");
  ok(!(await page.isVisible("#wizDone")),"over limit: no 'done' card for a result that was not applied");
  ok(errors.length===0,"over limit: no page errors ("+errors.join("; ")+")");
  await browser.close();
}

export const PASSES=[["quick setup",runQuickSetup],["wizard",runWizard],["wizard guard",runWizardGuard],["wizard tools",runWizardTools],["over limit",runOverLimit]];
