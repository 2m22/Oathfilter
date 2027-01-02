/* Browser tests: module cards, own modules, module workshop. Run: node tests/ui-smoke.mjs modules */
import {passBox,ok,eq,icons,openPage} from "./ui-lib.mjs";

async function runModules(){
  passBox().name="modules";
  const {browser,page,errors}=await openPage("on");
  /* Modules (needs Vue): the cards as an overlay over the Rule Editor and on their own page */
  await page.click("[data-view=edit]");await page.waitForTimeout(300);
  await page.click("#ezMode button:last-child");await page.waitForTimeout(400); /* Advanced Mode: the Modules button lives there */
  await page.click("#mdOpen");await page.waitForTimeout(700);
  await icons(page,"modules overlay, opened");
  eq(await page.$$eval(".mx-back .lc[data-md^='c:']",c=>c.length),12,"modules: twelve built-in cards");
  {const rules=()=>page.$$eval("#rows [data-id], #rows .rrow",r=>r.length);
   const count=async()=>parseInt(await page.textContent(".mx-count"),10);
   const before=await count();
   await page.click('[data-md="c:rare"] .lc-scene');await page.waitForTimeout(400);
   ok(await page.isVisible(".mx-drawer"),"modules: a card opens its drawer");
   await page.click('.mx-drawer .seg button:has-text("Caster")');await page.waitForTimeout(150);
   await page.click('.mx-drawer .seg button:has-text("Cold")');await page.waitForTimeout(150);
   await page.click('.mx-drawer .seg button:has-text("Hide")');await page.waitForTimeout(150);
   eq(await page.$$eval(".mx-drawer .mx-rules li",r=>r.length),2,"modules: the choices decide the rules");
   await page.click(".mx-drawer .mx-add");await page.waitForTimeout(500);
   eq(await count(),before+2,"modules: Add puts both rules into the filter");
   ok(/In your filter/.test(await page.textContent('[data-md="c:rare"]')),"modules: the card says it is in the filter");
   await page.keyboard.press("Escape");await page.waitForTimeout(200);
   ok(!(await page.isVisible(".mx-drawer"))&&await page.isVisible(".mx-back"),"Esc closes the drawer first");
   await page.click(".mx-bar .mx-undo");await page.waitForTimeout(400);
   eq(await count(),before,"modules: Undo removes them again");
   ok(!/In your filter/.test(await page.textContent('[data-md="c:rare"]')),"modules: the card can be added again after Undo");
   await page.fill(".mx-q","gem");await page.waitForTimeout(300);
   ok(await page.isVisible('[data-md="c:gems"]')&&!(await page.isVisible('[data-md="c:riven"]')),"modules: search filters the cards");
   await page.fill(".mx-q","");await page.waitForTimeout(200);
   /* an own module: save, see it, delete it */
   await page.click("#mxSaveOpen");await page.fill("#mdName","Smoke own");
   ok(await page.locator("#mdPick input").count()===await count(),"modules: save lists every rule with a tick box");
   await page.click("#mdAll");await page.waitForTimeout(300);
   ok(await page.isVisible('[data-md^="m:"]'),"modules: a saved own module gets a card");
   await page.click('[data-md^="m:"] .lc-scene');await page.waitForTimeout(400);
   await page.click(".mx-own .danger");await page.click(".mx-drawer .mx-row .danger");await page.waitForTimeout(300);
   eq(await page.$$eval('[data-md^="m:"]',c=>c.length),0,"modules: an own module can be deleted");
  }
  await icons(page,"modules overlay, used");
  await page.keyboard.press("Escape");await page.waitForTimeout(250);
  ok(!(await page.isVisible(".mx-back")),"Esc closes the overlay");
  ok(await page.evaluate(()=>document.activeElement&&document.activeElement.id==="mdOpen"),"focus returns to the Modules button");
  await page.click("#t-modules");await page.waitForTimeout(600);
  ok(await page.isVisible("#p-modules .mx-inline .lc"),"the Modules page shows the cards");
  await page.click('#p-modules .mx-bar .gold');await page.waitForTimeout(400);
  ok(await page.isVisible("#p-edit")&&!(await page.isVisible("#p-modules")),"Open Rule Editor goes back to the editor");
  /* module workshop: the Rule Editor's own panel edits a draft, the filter stays untouched */
  {
    const filterBefore=await page.evaluate(()=>localStorage.getItem("oathfilter4"));
    await page.click("#t-modules");await page.click("#mxBuild");await page.waitForTimeout(300);
    ok(await page.isVisible("#wsPage .ws")&&!(await page.isVisible("#mdPage")),"workshop: opens in place of the cards");
    await page.click('[data-ws="add"]');await page.waitForTimeout(300);
    ok(await page.isVisible(".ws-body #editor #f-type"),"workshop: the rule panel sits under the new rule");
    ok(!(await page.$(".ws-body .edfoot")),"workshop: no filter-only buttons in the panel");
    await page.click('.ws-body [data-set="action,0"]');await page.fill("#wsName","Smoke workshop");await page.fill(".ws-body #f-name","Hide rares");
    eq(await page.textContent(".ws-rule .ws-t"),"Hide rares","workshop: the row follows the panel");
    eq(await page.textContent("#wsCard .lc-name"),"Smoke workshop","workshop: the card follows the name");
    await page.click('[data-ws="pick"]');await page.check('.ws-pick input[value="0"]');await page.click('[data-ws="copyIn"]');await page.waitForTimeout(200);
    eq(await page.$$eval(".ws-rule",r=>r.length),2,"workshop: a rule is copied from the filter");
    await page.click('[data-ws="save"]');await page.waitForTimeout(200);
    const m=await page.evaluate(()=>JSON.parse(localStorage.getItem("oathfilter-modules"))[0]);
    ok(m.name==="Smoke workshop"&&m.n[0]==="Hide rares","workshop: saved as own module with rule names");
    eq(await page.evaluate(()=>localStorage.getItem("oathfilter4")),filterBefore,"workshop: the filter is unchanged");
    await page.click("#t-edit");await page.waitForTimeout(300);
    ok(await page.evaluate(()=>document.querySelector("#edWrap > #editor")!==null),"workshop: the panel is back in the Rule Editor");
    await page.click("#t-modules");await page.waitForTimeout(200);
    await page.click('[data-md^="m:"] .lc-scene');await page.click('.mx-own button:has-text("Edit")');await page.waitForTimeout(300);
    eq(await page.inputValue("#wsName"),"Smoke workshop","workshop: Edit opens the saved module");
    await page.click('[data-ws="open"]');
    if(process.env.OF_SHOT)await page.screenshot({path:process.env.OF_SHOT,fullPage:true});
    await page.click('[data-ws="back"]');await page.waitForTimeout(200);
    await page.click('[data-md^="m:"] .lc-scene');await page.click(".mx-own .danger");await page.click(".mx-drawer .mx-row .danger");
    await page.click("#t-edit");await page.waitForTimeout(200);
  }

  ok(errors.length===0,"script errors: "+errors.join(" | "));
  await browser.close();
}

export const PASSES=[["modules",runModules,16]];
