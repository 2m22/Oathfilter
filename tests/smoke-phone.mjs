/* Browser tests: the page on a phone (css/phone.css, touch). Run: node tests/ui-smoke.mjs phone */
import {engine,BROWSERS,BASE,ok,eq} from "./ui-lib.mjs";

const e="[data-view=edit]",n='#wizNav [data-wiz="next"]',adv='#ezMode [data-ezm="adv"]';
/* view -> taps from the one before */
const WALK=[["start",["#t-start"]],["wizard 1",[e]],["wizard 2",[n]],["wizard 3",[n]],["wizard 4",[n]],["wizard 5",[n]],["quick setup",[e,'#wizNav [data-wiz="open"]']],
  ["loot",['#ezMode [data-ezm="loot"]']],["rules",[adv]],["rule editor",["#rows .pickb"]],["modules",["[data-view=modules]"]],["import",["[data-view=io]"]],["guide",["[data-view=info]"]]];

async function open(width,lang){
  const browser=await engine.launch();BROWSERS.add(browser);
  const firefox=engine.name()==="firefox"; /* Firefox has no isMobile */
  const page=await (await browser.newContext({viewport:{width,height:780},hasTouch:true,...(firefox?{}:{isMobile:true})})).newPage(),errors=[];
  page.on("pageerror",x=>errors.push(String(x).slice(0,160)));page.setDefaultTimeout(6000);
  await page.route("**/*",r=>{const u=r.request().url();return u.startsWith("http://127.0.0.1")&&!/version\.json/.test(u)?r.continue():r.abort();});
  await page.addInitScript(l=>{navigator.share=async d=>{window.__shared=d.url;};if(l)localStorage.setItem("oathfilter-lang",l);},lang);
  await page.goto(BASE);await page.waitForFunction(()=>performance.getEntriesByName("of:ready").length>0);await page.waitForTimeout(400);
  return {page,browser,errors};
}
const tap=async(page,s)=>{await page.locator(s).first().click();await page.waitForTimeout(200);};

/* no view is wider than the screen: that would shrink the page and move the bar at the bottom away from the finger */
const fits=(width,lang)=>async()=>{
  const {page,browser,errors}=await open(width,lang);
  if(lang)eq(await page.evaluate(()=>document.documentElement.lang),lang,"the page is in "+lang);
  for(const [name,steps] of WALK){
    for(const s of steps)await tap(page,s);
    const w=await page.evaluate(()=>{const b=document.querySelector("#nav").getBoundingClientRect();return {page:document.documentElement.scrollWidth,bar:Math.round(b.width),gap:Math.round(innerHeight-b.bottom)};});
    ok(w.page<=width&&w.bar===width&&w.gap===0,`${name} fits ${width}px${lang?" in "+lang:""}: ${JSON.stringify(w)}`);
    const cut=await page.evaluate(()=>[...document.querySelectorAll("#nav button,.ezbar button,.wiznav button,.edbar button,.st-pick")].filter(b=>b.checkVisibility()&&b.scrollWidth>b.clientWidth+2).map(b=>b.textContent.trim()));
    eq(cut.join(" | "),"",`${name}: no button text is cut off`);
  }
  eq(errors.join(" | "),"","no script errors");await browser.close();
};

async function runUse(){
  const {page,browser,errors}=await open(390);
  await tap(page,e);
  await page.evaluate(()=>window.scrollTo(0,900));await tap(page,n);
  ok(await page.evaluate(()=>{const t=document.querySelector("#wizBar").getBoundingClientRect().top;return t>=0&&t<200;}),"Next shows the top of the new step");
  const nx=await page.evaluate(()=>{const r=document.querySelector('#wizNav [data-wiz="next"]').getBoundingClientRect(),b=document.querySelector("#nav").getBoundingClientRect();return Math.round(b.top-r.bottom);});
  ok(nx>=0&&nx<40,"Next stays right above the page bar ("+nx+")");
  for(const s of [n,n,n,'#wizNav [data-wiz="open"]','#ezMode [data-ezm="loot"]'])await tap(page,s);
  /* Loot: the type list is a select, the long list is gone, tapping an affix puts it into the chosen row */
  ok(!(await page.isVisible(".lt-types"))&&await page.isVisible("#lt-type"),"item types are a select");
  await page.selectOption("#lt-type","5");
  eq(await page.textContent("#h-loot"),await page.$eval("#lt-type",s=>s.selectedOptions[0].textContent),"the chosen type opens");
  await tap(page,".lt-pool .lt-af");
  eq(await page.locator('[data-ltlane="hl"] .lt-af').count(),1,"a tap puts the affix into the chosen row");
  ok(/\(1\)/.test(await page.$eval("#lt-type",s=>s.selectedOptions[0].textContent)),"the select counts the rules of a type");
  /* Rule Editor: tools closed, switch and row reachable */
  await tap(page,adv);
  eq(await page.locator(".edside>details[open]").count(),0,"the tools above the list start closed");
  const top=await page.evaluate(()=>document.querySelector("#rows .rc").getBoundingClientRect().top+scrollY);
  ok(top<900,"the first rule is near the top ("+Math.round(top)+")");
  const sw=page.locator("#rows .sw").first(),was=await sw.isChecked(),b=await sw.boundingBox();
  await page.evaluate(y=>window.scrollTo(0,y-300),b.y+await page.evaluate(()=>scrollY));
  const c=await sw.boundingBox();await page.touchscreen.tap(c.x+c.width/2,c.y-7);await page.waitForTimeout(200);
  eq(await page.locator("#rows .sw").first().isChecked(),!was,"a tap just beside the switch still hits it");
  /* Share: the share window of the phone */
  await page.evaluate(()=>window.scrollTo(0,0));await tap(page,"#shMake");await page.waitForSelector("#shRes:not([hidden])");
  await tap(page,"#shNat");eq(await page.evaluate(()=>window.__shared),await page.inputValue("#shUrl"),"Share hands the link to the phone");
  /* a page opens at its top */
  await page.evaluate(()=>window.scrollTo(0,800));await tap(page,"[data-view=io]");eq(await page.evaluate(()=>scrollY),0,"a page opens at its top");
  const zoom=await page.evaluate(()=>[...document.querySelectorAll("input:not([type=checkbox]),select,textarea")].filter(x=>x.checkVisibility()&&parseFloat(getComputedStyle(x).fontSize)<16).map(x=>x.id).join());
  eq(zoom,"","no field is small enough to make an iPhone zoom in");
  eq(errors.join(" | "),"","no script errors");await browser.close();
}

/* the Back gesture: one step back per gesture, a window closes first, and the start page is left like any other page */
async function runBack(){
  const {page,browser,errors}=await open(390);
  /* a page before this one: Firefox keeps no entry for the empty first tab */
  await page.goto(new URL("privacy.html",BASE).href);await page.goto(BASE);await page.waitForFunction(()=>performance.getEntriesByName("of:ready").length>0);await page.waitForTimeout(400);
  const at=()=>page.evaluate(()=>{const vis=x=>x.getClientRects().length>0,w=[...document.querySelectorAll("#wizBar .wizstep")].findIndex(b=>b.classList.contains("active")&&vis(b))+1;
    return document.querySelector('#nav [aria-selected="true"]').dataset.view+(w?" "+w:"")+([...document.querySelectorAll('dialog[open],[aria-modal="true"],.mx-drawer,.mx-modal')].some(vis)?" window":"");});
  const go=async s=>{await tap(page,s);await page.waitForTimeout(700);},back=async()=>{await page.evaluate(()=>history.back());await page.waitForTimeout(350);return at();};
  for(const s of [e,n,n])await go(s);
  eq(await at(),"edit 3","wizard step 3");eq(await back(),"edit 2","back: the step before");
  await go("#fbOpen");eq(await at(),"edit 2 window","the feedback window is open");eq(await back(),"edit 2","back closes the window and stays");
  await go("#fbOpen");await go(".fb-dlg button:has-text('Close')");eq(await back(),"edit 1","a window closed by its button leaves no empty step");
  await go("[data-view=modules]");await go(".lc .lc-open");eq(await at(),"modules window","a module is open");
  eq(await back(),"modules","back closes the module");eq(await back(),"edit 1","then the view before");eq(await back(),"start","then the start page");
  await page.evaluate(()=>{setTimeout(()=>history.back(),50);});await page.waitForTimeout(700);ok(/privacy\.html/.test(page.url()),"back on the start page leaves to the page before");
  eq(errors.filter(x=>!/SecurityError/.test(x)).join(" | "),"","no script errors");await browser.close();
}

export const PASSES=[["phone-use",runUse],["phone-back",runBack,12],["phone-360",fits(360),12],["phone-de",fits(390,"de"),12],["phone-ru",fits(360,"ru"),12]];
