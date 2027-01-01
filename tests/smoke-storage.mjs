/* Browser tests: nothing is lost in silence. Blocked or full browser storage, a language file that does not load, two tabs. Run: node tests/ui-smoke.mjs storage */
import {BASE,BROWSERS,engine,eq,ok,passBox} from "./ui-lib.mjs";

const OWN="BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a=life|1,16,3,6,0,2,0,0,0,255";
const ready=page=>page.waitForFunction(()=>performance.getEntriesByName("of:ready").length>0,null,{timeout:8000}).then(()=>true,()=>false);
const shown=page=>page.evaluate(()=>{const b=document.querySelector("#unsaved");return !!b&&b.getClientRects().length>0;});
const rules=page=>page.evaluate(()=>(localStorage.getItem("oathfilter4")||"").split("|").length-1);
/* a browser with an own filter in Advanced Mode; before: runs in every page of it before the page's own scripts */
async function start(before){
  const browser=await engine.launch();BROWSERS.add(browser);const ctx=await browser.newContext({viewport:{width:1400,height:1000}}),errors=[];
  await ctx.route(u=>!u.href.startsWith("http://127.0.0.1"),r=>r.abort());
  await ctx.addInitScript(c=>{try{if(!localStorage.getItem("oathfilter4")){localStorage.setItem("oathfilter4",c);localStorage.setItem("oathfilter-easy",'{"m":"adv"}');}}catch(e){}},OWN);
  if(before)await ctx.addInitScript(before);
  const open=async()=>{const p=await ctx.newPage();p.setDefaultTimeout(5000);p.on("pageerror",e=>errors.push(String(e).slice(0,160)));await p.goto(BASE);ok(await ready(p),"the page starts completely");return p;};
  return{browser,ctx,errors,open};
}

async function runBlocked(){
  passBox().name="site data blocked";
  const s=await start(()=>{for(const k of ["localStorage","sessionStorage"])Object.defineProperty(window,k,{get(){throw new DOMException("denied","SecurityError");}});}),p=await s.open();
  ok(await shown(p),"says that nothing is saved");
  await p.click("#unsaved .btn:has-text('Close')");await p.click('#nav [data-view="edit"]');await p.click('#ezMode [data-ezm="adv"]');
  const n=await p.$$eval("#rows .rc",l=>l.length);await p.click("#newRule");await p.click('#newDlg [data-tile="blank"]');await p.waitForTimeout(200);
  eq(await p.$$eval("#rows .rc",l=>l.length),n+1,"editing works");ok(!(await shown(p)),"a closed notice stays closed");
  await p.click('#nav [data-view="io"]');await p.evaluate(()=>document.getElementById("bkSave").click());await p.waitForTimeout(200);
  eq(s.errors.join(" | "),"","no script error");await s.browser.close();
}
async function runFull(){
  passBox().name="storage full";
  const s=await start(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(window.full)throw new DOMException("full","QuotaExceededError");return set.call(this,k,v);};}),p=await s.open();
  ok(!(await shown(p)),"no notice while saving works");
  await p.click('#nav [data-view="edit"]');await p.evaluate(()=>{window.full=true;});
  const add=async()=>{await p.click("#newRule");await p.click('#newDlg [data-tile="blank"]');await p.waitForTimeout(200);};
  await add();await p.waitForTimeout(4000);
  ok(await shown(p),"the notice is still there when every short message is gone");eq(await rules(p),2,"the browser kept the old filter");
  await p.evaluate(()=>{navigator.clipboard.writeText=async t=>{window.copied=t;};});await p.click("#unsaved .btn.gold");await p.waitForFunction(()=>window.copied||document.querySelector("#shrT")?.getClientRects().length);
  await p.evaluate(()=>{window.full=false;});await p.keyboard.press("Escape");await add();
  ok(!(await shown(p)),"the notice goes away once saving works");eq(await rules(p),4,"and everything is saved");
  eq(s.errors.join(" | "),"","no script error");await s.browser.close();
}
async function runLanguage(){
  passBox().name="language file missing";
  const s=await start(()=>{if(!localStorage.getItem("oathfilter-lang"))localStorage.setItem("oathfilter-lang","de");});let gone=true;
  await s.ctx.route("**/lang/de.json*",r=>gone?r.fulfill({status:503,body:""}):r.continue());
  const p=await s.open();
  ok(await p.waitForFunction(()=>/Could not load that language/.test(document.getElementById("gt").textContent),null,{timeout:5000}).then(()=>true,()=>false),"says why the page is English");
  eq(await p.evaluate(()=>localStorage.getItem("oathfilter-lang")),"de","the choice stays");
  gone=false;await p.reload();
  ok(await p.waitForFunction(()=>document.documentElement.lang==="de",null,{timeout:5000}).then(()=>true,()=>false),"the next visit is in German again");
  eq(s.errors.join(" | "),"","no script error");await s.browser.close();
}
async function runTabs(){
  passBox().name="two tabs, own filter";
  const s=await start(),a=await s.open(),b=await s.open();
  const pick='#ezBox [data-ez="pre,leveling"]',pre=p=>p.evaluate(()=>JSON.parse(localStorage.getItem("oathfilter-easy")).s?.pre);
  for(const p of [a,b]){await p.click('#nav [data-view="edit"]');await p.click('#ezMode [data-ezm="easy"]');}
  await a.click(pick);eq(await pre(a),"leveling","tab A stored its choice");await b.waitForTimeout(2200);
  eq(await b.getAttribute(pick,"aria-pressed"),"true","tab B shows the choice of tab A");
  await b.click('#ezMode [data-ezm="adv"]');eq(await pre(b),"leveling","switching the view in tab B does not write the old choice back");
  eq(await b.$$eval(".stalebar",l=>l.length),0,"no question: the filter itself is the same");eq(await rules(b),2,"the own filter is unchanged");
  /* applied in tab A: now the filter differs, so tab B asks, and its own version is complete */
  await a.evaluate(()=>{const c=document.querySelector('#ezOut [data-ezact="apply"]');if(c)c.click();});await a.waitForTimeout(200);
  await a.evaluate(()=>{const c=document.querySelector('#ezOut [data-ezact="replace"]');if(c)c.click();});await b.waitForTimeout(2200);
  ok(await rules(a)>2,"tab A applied the Quick Setup filter");eq(await b.$$eval(".stalebar",l=>l.length),1,"a changed filter is still asked about");
  await b.click(".stalebar .btn:not(.gold)");eq(await rules(b),2,"Keep this version brings the own filter back");
  eq(s.errors.join(" | "),"","no script error");await s.browser.close();
}
export const PASSES=[["site data blocked",runBlocked],["storage full",runFull,6],["language file missing",runLanguage],["two tabs",runTabs,6]];
