/* Browser tests: Loot view. Run: node tests/ui-smoke.mjs loot */
import {passBox,ok,eq,icons,openPage} from "./ui-lib.mjs";

/* Loot view: the third mode. Affixes per item type split into prefixes and suffixes, rows become rules, undo, reload, jump to Advanced */
async function runLoot(){
  passBox().name="loot view";
  const {browser,page,errors}=await openPage("on");
  await page.click("[data-view=edit]");await page.waitForTimeout(300);
  const codes=()=>page.evaluate(()=>localStorage.getItem("oathfilter4")),count=c=>c.split("|").length-1,before=await codes();
  await page.click('#ezMode [data-ezm="loot"]');await page.waitForSelector("#lt-seen .lt-ground");
  ok(await page.evaluate(()=>document.getElementById("edCols").hidden&&document.getElementById("ezBox").hidden&&!document.getElementById("lootBox").hidden),"only the Loot view is open");
  eq(await codes(),before,"opening the Loot view changes no rule");
  const types=await page.$$eval("[data-lttype]",b=>b.map(x=>x.dataset.lttype)),bad=[];
  for(const t of types){if(["4","17","13","16"].includes(t))continue;await page.click("#lt-t-"+t);const h=await page.$$eval(".lt-cols .lt-col h4 span:first-child",x=>x.map(y=>y.textContent).join());if(h!=="Prefixes,Suffixes")bad.push(t+": "+h);}
  eq(bad.join(" | "),"","every item type with affixes lists prefixes and suffixes apart");
  for(const t of ["13","16"]){await page.click("#lt-t-"+t);eq(await page.locator(".lt-lane,.lt-pool").count(),0,"type "+t+" has no affix rows");}
  await page.click("#lt-rest-2");await page.click("#lt-c-rest-5");eq(await page.getAttribute("#lt-c-rest-5","aria-pressed"),"true","the colour of Truesworn can be picked");
  await page.click("#lt-undo");await page.click("#lt-undo");eq(await codes(),before,"Undo takes the colour and the rule back");
  await page.click("#lt-t-10");await page.click("#lt-pick-beam");
  await page.click(".lt-cols .lt-col:nth-child(1) .lt-af");await page.click(".lt-cols .lt-col:nth-child(2) .lt-af");
  eq(await page.$$eval('[data-ltlane="beam"] .lt-gn',x=>x.map(y=>y.textContent).join()),"Prefixes,Suffixes","a row keeps prefixes and suffixes apart");
  eq(count(await codes()),count(before)+1,"one row is one rule");
  await page.locator(".lt-cols .lt-col:nth-child(2) .lt-af").nth(2).dragTo(page.locator('[data-ltlane="show"]'));
  eq(await page.locator('[data-ltlane="show"] .lt-af').count(),1,"dragging an affix into a row works");
  await page.fill("#lt-q","resist");ok(await page.evaluate(()=>document.activeElement&&document.activeElement.id==="lt-q"),"the search field keeps the focus");
  ok(await page.$$eval(".lt-pool .lt-af",a=>a.length>0&&a.every(x=>/resist/i.test(x.title))),"the search narrows the affixes");
  await page.fill("#lt-q","");await page.click("#lt-rest-0");const full=await codes();
  await page.click("#lt-undo");eq(count(await codes()),count(full)-1,"Undo takes the last step back");
  const saved=await codes();await page.reload();await page.waitForTimeout(700);await page.click("[data-view=edit]");await page.waitForSelector(".lt-lane");
  eq(await codes(),saved,"the rules stay after a reload");await page.click("#lt-t-10");eq(await page.locator(".lt-lane .lt-af").count(),3,"the rows are found again after a reload");
  await page.waitForSelector(".lt-why");await page.click(".lt-why summary");await page.click("[data-ltrule]");await page.waitForTimeout(400);
  ok(await page.evaluate(()=>!document.getElementById("edCols").hidden&&!document.getElementById("edWrap").hidden),"a rule opens in Advanced");
  await icons(page,"loot view");eq(errors.join(" | "),"","no script errors");
  await browser.close();
}

export const PASSES=[["loot view",runLoot]];
