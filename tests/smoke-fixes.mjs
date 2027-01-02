/* Browser tests: fixed bugs that need a browser. Run: node tests/ui-smoke.mjs fixes */
import {BASE,passBox,ok,eq,openPage} from "./ui-lib.mjs";

/* bug check 01.01.2027: the fixes that need a browser */
async function runFixes(){
  passBox().name="bug fixes";
  const code="BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a=life|1,0,4,0,0,2,0,0,0,255,3:a=life|1,0,1,0,0,0,0,0,0,255";
  const seed={fn:c=>{try{if(!localStorage.getItem("seeded")){localStorage.setItem("seeded","1");localStorage.setItem("oathfilter4",c);localStorage.removeItem("oathfilter-easy");}}catch(e){}},arg:code};
  const {browser,page,errors}=await openPage("on",1400,seed);
  page.setDefaultTimeout(4000);
  const wait=(ms=250)=>page.waitForTimeout(ms);
  const toastText=()=>page.evaluate(()=>{const g=document.querySelector("#gt");return g&&!g.hidden?g.textContent:"";});
  await page.click("[data-view=edit]");await page.click("#rows .rc:nth-of-type(1) .pickb").catch(()=>{});
  await page.evaluate(()=>document.querySelectorAll("#rows .pickb")[1].click());await wait();
  await page.click("#chkOrder");await wait();
  const off=await page.$(".chk-card .btn:has-text('Remove rule #2'), .chk-card .btn:has-text('Switch off rule #2')");
  ok(!!off,"rule check offers a fix for the second rule");
  if(off){await off.click();await wait();await page.keyboard.press("Escape");await wait();
    const same=await page.evaluate(()=>{const on=document.querySelector("#editor #f-on");if(!on)return true;const row=document.querySelector("#rows .rc.sel");return !row||on.checked===!row.classList.contains("off");});
    ok(same,"the open rule's switch matches its row after a rule check fix");}
  await page.click('#ezMode [data-ezm="loot"]');await wait();
  await page.keyboard.press("Control+k");await page.fill(".qs-input","#1 ");await wait();await page.keyboard.press("Enter");await wait(500);
  ok(await page.isVisible("#edCols"),"Quick Search rule jump leaves Loot and shows the Rule Editor");
  await page.click("[data-view=modules]");await wait(600);
  const col=await page.$eval('.lc[data-md="c:reds"] .lc-label',e=>e.style.getPropertyValue("--c"));
  eq(col.trim(),"#ea6258","the Chase reds card shows the rule's red");
  await page.fill(".mx-q","ring");await wait();
  ok(await page.$$eval("#mdPage .lc",l=>l.length>0),"module search 'ring' finds a card");
  await page.fill(".mx-q","");await wait();
  await page.click('.lc[data-md="c:reds"] .lc-open');await wait();
  await page.keyboard.press("Control+k");await wait();
  ok(!(await page.isVisible(".qs-box")),"Ctrl+K does nothing while a module drawer is open");
  await page.keyboard.press("Escape");await wait();
  await page.click('.lc[data-md="c:reds"] .lc-add');await wait();await page.click(".mx-drawer .mx-add");await wait(500);await page.click(".mx-shut");await wait();
  ok(await page.isVisible(".mx-undo"),"Undo is offered after adding a module");
  await page.click("[data-view=edit]");await wait();
  await page.click("#rows [data-qbeam]");await wait();
  await page.click("[data-view=modules]");await wait(500);
  ok(!(await page.isVisible(".mx-undo")),"Undo goes away after a rule was edited");
  await page.route("**/oathfilter-share.mathiesjng.workers.dev/**",r=>r.fulfill({status:200,contentType:"application/json",headers:{"Access-Control-Allow-Origin":"*"},body:'{"id":"fix123"}'}));
  await page.click("[data-view=edit]");await page.click("#shMake");await wait(800);
  await page.evaluate(()=>[...document.querySelectorAll("#rows .pickb")].pop().click());await wait();
  await page.fill("#f-name","A new name");await wait(900);
  ok(!(await page.isVisible("#shRes")),"the old share link is hidden after renaming a rule");
  await page.click('#ezMode [data-ezm="easy"]');await wait(500);
  await page.click("#copyAdv");await wait(500);
  ok(await page.isVisible("#shrOwn")&&await page.isVisible("#shrPrev"),"Copy in Quick Setup asks which filter is meant");
  await page.click("#shrOwn").catch(()=>{});await wait(500);
  ok(/your filter \(\d+ rules\)|Copy is blocked/.test(await toastText()),"the message names the copied filter ("+await toastText()+")");
  const pl=Buffer.from(JSON.stringify({c:"BOFILTER:1,-1|1,10,4,0,0,3,0,0,0,255",n:{0:"Shared rule"}})).toString("base64").replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  const n0=await page.evaluate(()=>localStorage.getItem("oathfilter4").split("|").length);
  await page.evaluate(h=>{location.hash=h;},"#s=p"+pl+"&m");await wait(900);
  ok(await page.$eval("#shrIns",e=>e.classList.contains("gold")).catch(()=>false),"Insert is the main button for a shared module");
  await page.click("#shrIns").catch(()=>{});await wait(500);
  eq(await page.evaluate(()=>localStorage.getItem("oathfilter4").split("|").length),n0+1,"the shared module was inserted from Quick Setup");
  await page.goto(BASE.replace("index.html","privacy.html")); /* a page without the app, so no second translator touches the same text */
  const tr=await page.evaluate(async()=>{const {createI18n}=await import("/js/i18n.js");const I=createI18n(()=>({"Alpha":"Eins","Beta":"Zwei"}));const a=document.createElement("p"),b=document.createElement("p");document.body.append(a,b);I.start();
    a.textContent="Alpha";await null;b.textContent="Beta";I.apply(a);await new Promise(r=>setTimeout(r,50));return a.textContent+","+b.textContent;});
  eq(tr,"Eins,Zwei","text written next to a translation pass is translated too");
  ok(errors.length===0,"bug fixes: no page errors ("+errors.join("; ")+")");
}

export const PASSES=[["bug fixes",runFixes]];
