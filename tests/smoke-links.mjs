/* Browser tests: build link and names with markup in links. Run: node tests/ui-smoke.mjs links */
import zlib from "node:zlib";
import {BASE,passBox,ok,openPage} from "./ui-lib.mjs";

async function runBuildz(){
  passBox().name="build link";
  const {browser,page,errors}=await openPage("normal");
  const zlib=await import("node:zlib");
  const tok=o=>zlib.deflateRawSync(Buffer.from(JSON.stringify(o))).toString("base64url");
  const bd={v:1,name:"Rangtest",level:100,items:[{slot:"MainHand",rarity:"Rare",base:"ct_proj_bow_9",item_level:84,affixes:[{id:"riven95_skill_level_bow",tier:1},{id:"life",tier:2}]},{slot:"Chest",rarity:"Unique",unique:"adders_kiss",affixes:[]}]};
  await page.goto(BASE+"#buildz="+tok(bd));await page.waitForTimeout(900);
  ok(await page.isVisible("#shrLoad"),"a #buildz link opens the import dialog");
  const t=await page.textContent("#shrLoad").catch(()=>"");const dlg=await page.evaluate(()=>document.body.innerText);
  ok(/Import this build/.test(dlg)&&/Rangtest/.test(dlg)&&/Gear pieces/.test(dlg),"the dialog names the build and its gear");ok(/Rule budget/.test(dlg)&&/Gear \d+/.test(dlg)&&/of 200 free/.test(dlg),"the import dialog shows the rule budget by kind");
  await page.selectOption("#bzMode","uber");await page.waitForTimeout(200);
  ok(/best tier only/.test(await page.textContent("#shrBody")),"the strictness select switches the import to Uber Strict");
  await page.selectOption("#bzMode","leveling");await page.waitForTimeout(200);
  ok(await page.isChecked("#bzHide"),"the hide switch is on by default");
  await page.click("#shrLoad");await page.waitForTimeout(500);
  const n=await page.$$eval("#rows .rrow, #rows > *",e=>e.length);
  ok(n>=3,"Replace my filter loads the build rules ("+n+" rows)");
  ok(!/#buildz=/.test(page.url()),"the link is removed from the address bar");
  await page.click("#bzOpen");await page.waitForTimeout(200);
  await page.fill("#bzIn","https://example.test/lootfilter/#buildz="+tok(bd));await page.click("#bzGo");await page.waitForTimeout(500);
  ok(/Import this build\?/.test(await page.evaluate(()=>document.body.innerText)),"pasting the link into Import build opens the import dialog");
  await page.click("#shrNo");await page.waitForTimeout(150);
  await page.click("#bzOpen");await page.fill("#bzIn","nonsense");await page.click("#bzGo");await page.waitForTimeout(200);
  ok(/not a valid build link/.test(await page.textContent("#bzErr")),"a wrong paste shows an error in the dialog");
  await page.click("#shrNo");await page.waitForTimeout(150);
  await page.click("[data-ezm=easy]");await page.waitForTimeout(400);
  ok(await page.isVisible("#ezBzIn")&&await page.isVisible('#ezCtl [data-ezact="bzin"]')&&await page.isVisible('#ezCtl [data-ezact="demo"]'),"Easy Mode: the build field with Import, Demo and Clear sits in Build highlights");
  await page.fill("#ezBzIn",tok(bd));await page.click('#ezCtl [data-ezact="bzin"]');await page.waitForTimeout(500);
  ok(/Use this build in Quick Setup\?/.test(await page.evaluate(()=>document.body.innerText)),"Easy Mode: the build opens the Easy Mode build dialog");
  {const b0=await page.textContent("#bzBd");ok(/^Rule budget after Apply: \d+ \/ 200 · .*Ashen 9/.test(b0),"Easy Mode build dialog: the rule budget is shown ("+b0+")");await page.selectOption("#bzMode","leveling");await page.waitForTimeout(150);const b1=await page.textContent("#bzBd");ok(b1!==b0&&/Rule budget after Apply/.test(b1),"the budget updates when the strictness changes ("+b1+")");}
  await page.click("#bzApply");await page.waitForTimeout(500);
  ok(await page.isVisible("#ezBld")&&/Build/.test(await page.textContent("#ezBld"))&&/\+ Build/.test(await page.textContent("#ezFormula")),"Easy Mode: Apply loads the build (named in Build highlights and in the formula)");
  ok(/Build /.test(await page.textContent("#ezOut2")),"Easy Mode: the preview lists the build's rules");
  await page.click('#ezCtl [data-ezact="clearall"]');await page.waitForTimeout(400);
  ok(!(await page.isVisible("#ezBld"))&&!/Build (Rings|Helms|Body|Amulets|Belts|Weapons|Gloves|Boots|uniques)/.test(await page.textContent("#ezOut2")),"Easy Mode: Clear takes the build rules out");
  await page.click('#ezCtl [data-ezact="demo"]');await page.waitForTimeout(600);
  ok(/Use this build in Quick Setup\?/.test(await page.evaluate(()=>document.body.innerText)),"Easy Mode: Demo loads the example build");
  await page.click("#shrNo");await page.waitForTimeout(200);
  await page.click("[data-ezm=adv]");await page.waitForTimeout(300);
  await page.goto(BASE+"#buildz=AAAA");await page.waitForTimeout(700);
  ok(/cannot be opened/.test(await page.evaluate(()=>document.body.innerText)),"a broken build link shows the error dialog");
  ok(errors.length===0,"no page errors ("+errors.join("; ")+")");
  await browser.close();
}

/* audit Q-03: names with markup are shown as text and never run (rule names, share link, build link, module names) */
async function runEscape(){
  passBox().name="escape";
  const P=n=>`<img src=x onerror="window.__x=(window.__x||[]).concat('${n}')">`;
  const b64u=b=>Buffer.from(b).toString("base64").replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  const code="BOFILTER:1,-1|1,13,0,0,0,3,0,0,0,255|1,4,1,0,0,1,0,0,0,255";
  const names=[P("rule0"),P("rule1")];
  const seed={fn:a=>{try{if(!localStorage.getItem("seeded")){localStorage.setItem("seeded","1");localStorage.setItem("oathfilter4",a.c);localStorage.setItem("oathfilter-names",JSON.stringify({c:a.c,n:a.n}));
    localStorage.setItem("oathfilter-modules",JSON.stringify([{id:"m1",name:a.m,c:a.c,t:1}]));}}catch(e){}},arg:{c:code,n:names,m:P("moduleName")}};
  const share="s"===""?"":"p"+b64u(JSON.stringify({c:code,f:P("filterName"),a:P("author"),n:{0:P("rule0"),1:P("rule1")}}));
  const bz=b64u(zlib.deflateRawSync(JSON.stringify({v:1,name:P("buildName"),level:90,items:[{slot:"MainHand",rarity:"Rare",base:"bow_9",item_level:84,affixes:[{id:"phys_inc_local",tier:1}]}]})));
  for(const [label,hash] of [["rule and module names",""],["share link","#s="+share],["build link","#buildz="+bz]]){
    const {browser,page,errors}=await openPage("on",1400,seed);
    if(hash){await page.goto(BASE+hash);await page.reload();await page.waitForTimeout(1200);}
    for(const v of ["edit","io","info","sim"]){await page.evaluate(v=>{const e=document.querySelector("[data-view="+v+"]");if(e)e.click();},v);await page.waitForTimeout(250);}
    const r=await page.evaluate(()=>({ran:window.__x||[],imgs:document.querySelectorAll('img[src="x"]').length,shown:/<img src=x/.test(document.body.innerText)||[...document.querySelectorAll("input,textarea")].some(e=>/<img src=x/.test(e.value))}));
    if(label!=="build link")ok(r.shown,"escape ("+label+"): the markup is visible as plain text (the name reached the page)");
    ok(r.ran.length===0,"escape ("+label+"): no injected handler ran ("+r.ran.join(",")+")");
    ok(r.imgs===0,"escape ("+label+"): no <img src=x> element in the page");
    ok(errors.length===0,"escape ("+label+"): no page errors ("+errors.join("; ")+")");
    await browser.close();
  }
}

export const PASSES=[["build link",runBuildz],["escape",runEscape]];
