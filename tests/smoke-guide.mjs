/* Browser tests: language selector, Guide, About. Run: node tests/ui-smoke.mjs guide */
import {passBox,ok,eq,icons,openPage} from "./ui-lib.mjs";

async function runLanguage(){
  passBox().name="language";
  const {browser,page,errors}=await openPage("on");
  await page.click("[data-view=edit]");await page.waitForTimeout(300);
  await page.click('#ezMode [data-ezm="easy"]');await page.waitForTimeout(400);
  /* Language selector translates the page, also text the app renders later, and restores English */
  { const txt=()=>page.evaluate(()=>document.body.textContent);
    await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));await page.selectOption("#langSel","de");await page.waitForTimeout(700);
    let d=await txt();
    ok(/Anleitung/.test(d)&&/Drop-Test/.test(d),"German replaces the tabs and the Drop Test fold title");
    await page.click('#ezCtl [data-ez="pre,endgame"]');await page.waitForTimeout(300);
    ok(/Blendet minderwertige/.test(await page.textContent("#ezPreDesc")),"the strictness text is translated");
    await page.click('#ezCtl [data-ez="arch,cold"]');await page.waitForTimeout(300);
    d=await txt();
    ok(/gewählt/.test(d),"text rendered after the switch (picked) is translated");
    await page.click('#ezCtl [data-ezact="clearall"]');await page.waitForTimeout(200);
    await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));await page.selectOption("#langSel","en");await page.waitForTimeout(700);
    d=await txt();
    ok(/Strictness/.test(d)&&/Build focus/.test(d)&&/Guide/.test(d)&&!/Anleitung/.test(d),"switching back restores English");
    ok(await page.$eval("#langSel",e=>e.value)==="en","the selector shows English again");
  }

  ok(errors.length===0,"script errors: "+errors.join(" | "));
  await browser.close();
}

async function runGuide(){
  passBox().name="guide";
  const {browser,page,errors}=await openPage("on");
  /* Guide: side list, stepper, search, accordions. About: privacy card and status badges. */
  { await page.click("[data-view=info]");await page.waitForTimeout(300);
    ok((await page.$$("#p-info .gkey")).length===0,"no key cards above the Guide");
    ok(await page.evaluate(()=>{const s=document.querySelector("#p-info .gside").getBoundingClientRect(),m=document.querySelector("#p-info .gmain").getBoundingClientRect();return innerWidth<=760?m.top>=s.bottom-1:m.left>=s.right-1;}),"topic list beside the content");
    const tabs=await page.$$eval("#p-info [role=tab][data-gtab]",t=>t.map(x=>x.textContent.trim()));
    eq(tabs.join("|"),"Quick start & Quick Setup|Rule order & 200-rule limit|More conditions|Import filter, export & saving|Drop Tester & screenshot OCR|Real vs. guessed|Shortcuts","Guide topic tabs");
    const shown=()=>page.$$eval("#p-info [data-gpanel]",p=>p.filter(x=>!x.hidden).map(x=>x.dataset.gpanel));
    eq((await shown()).join(),"start","one Guide topic is visible");
    /* the five videos: loaded only after a click, chapters, next, the button opens the place, a link opens one */
    { const vid=()=>page.$eval("#gvDlg video",v=>v.getAttribute("src")),isOpen=()=>page.$eval("#gvDlg",d=>d.open),title=()=>page.textContent("#gvDlgT");
      eq(await page.$$eval("#gVid .gvc",c=>c.length),5,"five video cards");
      ok(await page.evaluate(()=>!performance.getEntriesByType("resource").some(r=>/\.mp4/.test(r.name)))&&await vid()===null,"no video is loaded before a click");
      await page.click('#gVid [data-gv="1"]');ok(await isOpen()&&await vid()==="video/into-the-game.mp4","a card opens the player with its video");
      eq(await page.$$eval("#gvDlg [data-gvt]",b=>b.length),4,"the chapters are listed");
      await page.click("#gvDlg [data-gvnext]");ok(/3\. Change a rule/.test(await title())&&await vid()==="video/change-a-rule.mp4","Next plays the following video");
      await page.keyboard.press("Escape");await page.waitForTimeout(100);ok(!(await isOpen())&&await vid()===null,"Esc closes the player and stops the video");
      eq(await page.evaluate(()=>document.activeElement.dataset.gv),"1","the focus returns to the card");
      await page.click('#gVid [data-gv="4"]');ok(!(await page.isVisible("#gvDlg [data-gvnext]")),"the last video has no Next");
      await page.click("#gvDlg [data-gvgo]");await page.waitForTimeout(200);ok(!(await isOpen())&&await page.isVisible("#p-modules"),"the gold button opens the place from the video");
      await page.evaluate(()=>{location.hash="#video=4";});await page.waitForTimeout(200);ok(await isOpen()&&/4\. Test your filter/.test(await title())&&await page.isVisible("#p-info"),"#video=4 opens the Guide with video 4");
      await page.click("#gvDlg [data-gvx]");await page.waitForTimeout(100);eq(await page.evaluate(()=>location.hash),"","closing takes the video out of the address"); }
    await page.click('#p-info [data-gtab="more"]');eq((await shown()).join(),"more","a click switches the topic");ok(await page.isVisible("#gVid")===await page.evaluate(()=>innerWidth<=760),"on a PC the videos belong to the first topic");
    ok((await page.$$("#p-info [data-gpanel=more] table.gtable tr")).length>=6,"MORE fields are a table");
    /* limit numbers come from js/config.js: no placeholder is left anywhere, the Guide and About show the config values */
    const left=await page.evaluate(()=>{const t=document.body.textContent.match(/\{max\w+\}/g)||[];document.querySelectorAll("[title],[aria-label],[placeholder]").forEach(e=>["title","aria-label","placeholder"].forEach(a=>{const v=e.getAttribute(a);if(v&&/\{max\w+\}/.test(v))t.push(v);}));return t;});
    eq(left.join(" "),"","no {max…} placeholder is left on the page");
    const cfg=await page.evaluate(async()=>{const c=await import("./js/config.js");return{r:c.MAX_RULES,l:c.MAXL};});
    ok((await page.textContent("#g-order")).includes("Up to "+cfg.r+" rules"),"the Guide card names the rule limit from config.js");
    const moreTxt=await page.$$eval("#p-info [data-gpanel=more] table.gtable",t=>t.map(x=>x.textContent).join(" "));
    ok(moreTxt.includes("Name up to "+cfg.l.a+" affixes, "+cfg.l.b+" bases and "+cfg.l.rn+" reds in one rule")&&moreTxt.includes("takes up to "+cfg.l.na+" more"),"the MORE table names the list limits from config.js");
    ok((await page.textContent("#g-real")).includes("Limit of "+cfg.r+" rules."),"Guide (Real vs. guessed) names the rule limit from config.js");
    await page.focus('#p-info [data-gtab="more"]');await page.keyboard.press("ArrowRight");eq((await shown()).join(),"io","arrow keys move between topics");
    await page.click('#p-info [data-gtab="keys"]');ok((await page.$$("#p-info [data-gpanel=keys] table.gtable tr")).length>=7,"shortcuts are a table");
    await page.click('#p-info [data-gtab="start"]');const acc="#p-info [data-gpanel=start] details.gacc";
    await page.focus(acc+">summary");await page.keyboard.press("Enter");await page.waitForTimeout(150);ok(await page.$eval(acc,d=>d.open),"accordions open by keyboard");
    ok(/SHOW\*/.test(await page.textContent("#g-order"))&&/Copy filter code/.test(await page.textContent("#g-start")),"SHOW* and the Easy preview are explained");
    eq((await page.$$eval("#g-start [data-gsp]",s=>s.filter(x=>!x.hidden).length)),1,"one quick start step at a time");
    await page.click("#g-start [data-gnext]");ok(await page.isVisible('#g-start [data-gsp="1"]'),"Next goes to step two");
    await page.click('#g-start [data-gstep="3"]');ok(await page.isDisabled("#g-start [data-gnext]"),"a step number jumps, Next stops at the end");
    await page.click("#g-start [data-gprev]");ok(await page.isVisible('#g-start [data-gsp="2"]'),"Back goes one step");
    await page.click('#g-start [data-gsp="2"] [data-ggo="drop"]');await page.waitForTimeout(300);ok(await page.$eval("#dtFold",d=>d.open),"a step button opens the Drop Test");
    await page.click("#dtFold>summary");await page.click("[data-view=info]");await page.waitForTimeout(200);
    await page.keyboard.press("Control+k");eq(await page.evaluate(()=>document.activeElement.id),"gq","Ctrl+K goes to the Guide search");
    await page.fill("#gq","rupture");await page.waitForTimeout(150);
    ok((await shown()).join()==="drop"&&/Matches: \d+/.test(await page.textContent("#gqCount")),"search jumps to the topic with hits and counts them");
    ok(await page.evaluate(()=>!window.CSS.highlights||CSS.highlights.get("gsearch").size>0),"hits are highlighted");
    await page.fill("#gq","zzqq");ok(/No matches/.test(await page.textContent("#gqCount")),"no hits are said so");
    await page.press("#gq","Escape");ok(await page.$eval("#gq",e=>e.value==="")&&!(await page.isVisible("#gqCount")),"Esc clears the search");
    await page.click('#p-info [data-gtab="start"]');
    ok((await page.$$eval("#p-info [data-copy]",e=>e.every(x=>x.textContent.length>20))),"shared texts are filled in");
    await icons(page,"info");
    await page.click("[data-view=about]");await page.waitForTimeout(300);
    const card=await page.textContent("#p-about .aproj");
    ok(/screenshots/i.test(card)&&/patch \d{3}/.test(card)&&/GPL-3\.0/.test(card)&&/Lilshrimper/.test(card)&&/Crater Studios/.test(card)&&/Share/.test(card),"About: project and privacy card");
    eq((await page.$$eval("#g-real .abadge",b=>b.map(x=>x.textContent))).join("|"),"Verified|From data|Assumed|Assumed|Unchecked","Guide, Real vs. guessed: status badges");
    await icons(page,"about");
  }

  ok(errors.length===0,"script errors: "+errors.join(" | "));
  await browser.close();
}

export const PASSES=[["language",runLanguage],["guide",runGuide]];
