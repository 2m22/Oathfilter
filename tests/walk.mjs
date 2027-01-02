/* One walk through every area of a published page, like a visitor, with an eye on the console:
     node tests/walk.mjs [https://2m22.github.io/Oathfilter/test/]
   Needs Playwright (npm i --no-save playwright). OF_BROWSER=firefox for Firefox. Shared links are really created (the test page uses its own
   service); only the Discord sign-in is answered here, because it needs a real person. */
import {createRequire} from "node:module";
import {readFileSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";

const AT=process.argv[2]||"https://2m22.github.io/Oathfilter/test/",NAME=process.env.OF_BROWSER||"chromium";
const pw=createRequire(import.meta.url)(process.env.OF_PLAYWRIGHT||"playwright");
const browser=await pw[NAME].launch(),ctx=await browser.newContext({viewport:{width:1400,height:1000},acceptDownloads:true});
let failed=0;const noise=[];
const ok=(c,m)=>{console.log((c?"ok    ":"FAIL  ")+m);if(!c)failed++;};
const open=async()=>{const p=await ctx.newPage();p.setDefaultTimeout(15000);
  p.on("pageerror",e=>noise.push("error: "+String(e).slice(0,300)));
  p.on("console",m=>{if(m.type()==="error"||m.type()==="warning")noise.push(m.type()+": "+m.text().slice(0,300));});return p;};
const ready=p=>p.waitForFunction(()=>performance.getEntriesByName("of:boot").length>0);
let p=await open();
const go=v=>p.click(`#nav [data-view="${v}"]`),mode=m=>p.click(`#ezMode [data-ezm="${m}"]`),rules=()=>p.locator("#rows .rc").count();
const step=async(name,f)=>{const n=noise.length;try{const r=await f();ok(r!==false,name+(typeof r==="string"?" ("+r+")":""));}catch(e){ok(false,name+": "+String(e.message).split("\n")[0]);await p.screenshot({path:path.join(tmpdir(),"walk-"+NAME+"-"+failed+".png")}).catch(()=>{});await p.keyboard.press("Escape").catch(()=>{});}
  if(noise.length>n)console.log("      console: "+noise.slice(n).join("\n               "));};

await p.goto(AT);await ready(p);
await step("start tab",async()=>await p.isVisible("#p-start"));
await step("guide: every topic",async()=>{await go("info");for(const b of await p.locator("#p-info [data-gtab]").all())await b.click();return await p.isVisible("#p-info");});
await step("theme there and back",async()=>{await p.click("#themeToggle");const on=await p.evaluate(()=>document.body.classList.contains("theme-neon"));await p.click("#themeToggle");return on;});
await step("quick setup: wizard to the end, filter applied",async()=>{await go("edit");await mode("easy");
  if(!(await p.isVisible("#wizBar")))await p.click("#wizReplay");
  for(let i=0;i<6&&await p.isVisible('#wizNav [data-wiz="next"]');i++)await p.click('#wizNav [data-wiz="next"]');
  await p.click('#wizNav [data-wiz="done"]');if(await p.isVisible('[data-ezact="replace"]'))await p.click('[data-ezact="replace"]');
  return await p.isVisible("#wizDone");});
await step("quick setup: change a preset and the tuning",async()=>{await p.click('#wizDone [data-wiz="cockpit"]');for(const k of ["leveling","uber","endgame"])await p.locator(`#ezBox [data-ez="pre,${k}"]`).first().click();return true;});
await step("rule editor: list, open, edit, undo",async()=>{await mode("adv");const n=await rules();if(!n)return false;
  await p.locator("#rows .pickb").first().click();await p.fill("#f-name","Walk test");await p.waitForTimeout(700);await p.click("#dupRule");const m=await rules();
  await p.keyboard.press("Escape");await p.click("#undo");return m===n+1&&await rules()===n?n+" rules":false;});
await step("rule editor: search, filter, colour, new rule",async()=>{await p.fill("#rq","life");await p.waitForTimeout(300);await p.fill("#rq","");await p.waitForTimeout(300);
  await p.click('#rfilter [data-rf="hide"]');await p.click('#rfilter [data-rf="all"]');const n=await rules();await p.click("#newRule");await p.click('#newDlg [data-tile="gear"]');const m=await rules();await p.click("#undo");return m===n+1;});
await step("rule editor: drag a rule",async()=>{const ids=()=>p.$$eval("#rows .rc:not([hidden])",l=>l.map(x=>x.dataset.rid).join());await p.evaluate(()=>{const r=document.querySelector("#rows .rc.open .pickb");if(r)r.click();});
  const r=p.locator("#rows .rc:not([hidden])"),sig=()=>p.$$eval("#rows .pickb",l=>l.map(x=>x.getAttribute("aria-label").replace(/^Edit rule \d+/,"")).join("|")),before=await sig();await r.nth(2).scrollIntoViewIfNeeded();
  const a=await r.nth(0).locator(".grip").boundingBox(),b=await r.nth(2).boundingBox();await p.mouse.move(a.x+4,a.y+6);await p.mouse.down();await p.mouse.move(a.x+6,a.y+30,{steps:5});await p.mouse.move(a.x+6,b.y+b.height-3,{steps:12});await p.waitForTimeout(250);await p.mouse.up();await p.waitForTimeout(350);
  const moved=await sig()!==before;await p.click("#undo");return moved&&await sig()===before&&!!(await ids());});
await step("loot view",async()=>{await mode("loot");const v=await p.isVisible("#lootBox");await mode("adv");return v;});
await step("rule check",async()=>{await p.click("#chkOrder");await p.waitForTimeout(400);const v=await p.locator("#chkHost dialog[open], #chkHost [role=dialog]").count();await p.keyboard.press("Escape");return v>0;});
await step("quick search",async()=>{await p.keyboard.press("Control+k");await p.keyboard.type("life");await p.waitForTimeout(300);const v=await p.evaluate(()=>document.querySelector("#qsHost").innerText.length>20);await p.keyboard.press("Escape");return v;});
await step("drop tester: 25 drops and a map",async()=>{if(!(await p.evaluate(()=>document.querySelector("#dtFold").open)))await p.click("#dtFold > summary");await p.click("#roll25");await p.click("#rollMap");await p.waitForTimeout(300);return await p.locator("#dtFold [data-drop]").count()>0;});
await step("item builder",async()=>{await p.click('#icWays [data-icway="build"]');return await p.locator("#tdHost select").count()>0;});
await step("screenshot reader: reads a real picture",async()=>{await p.click('#icWays [data-icway="shot"]');
  const q=await ctx.newPage();await q.setViewportSize({width:700,height:420});await q.setContent('<body style="margin:0;background:#111;color:#eee;font:26px Arial;padding:24px;line-height:1.7">Rare<br>Amethyst Ring<br>Item Level 82<br>+52 to maximum Life<br>+38% to Fire Resistance<br>Requires Level 60</body>');
  const f=path.join(tmpdir(),"walk-"+NAME+".png");writeFileSync(f,await q.screenshot());await q.close();
  await p.setInputFiles("#dcFile",f);await p.waitForFunction(()=>/Done|No text|could not/.test(document.querySelector("#dcSt").textContent),null,{timeout:90000});
  const t=await p.inputValue("#dcTxt");return /Amethyst/i.test(t)&&(await p.innerText("#icRes")).length>20?"text found":false;});
await step("copy filter code",async()=>{await p.click("#copyAdv");await p.waitForTimeout(300);return /Copied|blocked/i.test(await p.textContent("#gt"));});
let link="";
await step("share: create a link",async()=>{await p.click("#shMake");await p.waitForFunction(()=>!document.querySelector("#shRes").hidden,null,{timeout:20000});link=await p.inputValue("#shUrl");return /\/v\//.test(link)?"short link":"NOT the service: "+link.slice(0,60);});
await step("share: rename and update the same link",async()=>{if(!/\/v\//.test(link))return false;if(!(await p.isVisible("#shName")))await p.locator("#shMore summary").click();await p.fill("#shName","Walk test");await p.click("#shGo");await p.waitForFunction(()=>/updated/i.test(document.querySelector("#shMsg").textContent));return await p.inputValue("#shUrl")===link;});
await step("share: open the link as somebody else",async()=>{const c=await browser.newContext(),q=await c.newPage();q.on("pageerror",e=>noise.push("error: "+e));await q.goto(link);await q.waitForSelector("#shrLoad",{timeout:20000});await q.click("#shrLoad");await q.waitForTimeout(500);const n=await q.locator("#rows .rc").count();await c.close();return n>0?n+" rules":false;});
await step("modules: page, insert, undo",async()=>{await go("modules");await p.waitForSelector("#mdPage .lc-add");const n=await rules();await p.locator("#mdPage .lc-add").nth(1).click();await p.click(".mx-drawer .mx-add");await p.click(".mx-shut");await p.waitForTimeout(500);const m=await rules();await go("edit");await p.click("#undo");return m>n&&await rules()===n?n+" to "+m+" rules":false;});
await step("module workshop opens and closes",async()=>{await go("modules");await p.click('#mdPage button:has-text("Build a module")');const v=await p.isVisible("#wsPage");await go("edit");return v&&!(await p.isVisible("#wsPage"));});
await step("import: a filter code",async()=>{await go("io");await p.fill("#codeIn","BOFILTER:1,-1|1,13,0,0,0,3,0,0,0,255|1,0,4,7,0,3,0,2,1,255");await p.click("#load");await p.click("#loadYes");return await rules()===2;});
await step("backup: save, change, restore",async()=>{await go("io");const[d]=await Promise.all([p.waitForEvent("download"),p.click("#bkSave")]);const f=path.join(tmpdir(),"walk-"+NAME+".json");await d.saveAs(f);JSON.parse(readFileSync(f,"utf8"));
  await go("edit");await p.click("#clearF");const none=await rules()===0;await go("io");await p.setInputFiles("#bkFile",f);await Promise.all([p.waitForNavigation(),p.click("#bkYes")]);await ready(p);await go("edit");return none&&await rules()===2;});
await step("build import: demo build",async()=>{await mode("easy");if(await p.isVisible('#wizNav [data-wiz="skip"]'))await p.click('#wizNav [data-wiz="skip"]');await p.evaluate(()=>document.querySelector('#ezBox [data-ezact="demo"]').click());await p.waitForTimeout(1500);const t=await p.isVisible("#shr")?await p.innerText("#shr"):"";if(t)await p.keyboard.press("Escape");return t.length>20;});
await step("language: German and back",async()=>{await p.selectOption("#langSel","de");await p.waitForFunction(()=>document.documentElement.lang==="de");await p.waitForTimeout(300);const t=await p.innerText("#nav");await p.selectOption("#langSel","en");await p.waitForFunction(()=>document.documentElement.lang==="en");return t!==await p.innerText("#nav");});
await step("feedback form opens (nothing is sent)",async()=>{await p.click("#fbOpen");await p.waitForTimeout(300);const v=(await p.innerText("#fbHost")).length>20;await p.keyboard.press("Escape");return v;});
await step("another tab changes the filter: this one asks",async()=>{const q=await open();await q.goto(AT);await ready(q);await q.click('#nav [data-view="edit"]');await q.click('#ezMode [data-ezm="adv"]');await q.click("#clearF");await p.waitForSelector(".stalebar");await q.close();return true;});
await p.close();
await step("coming back from the Discord sign-in",async()=>{p=await open();const H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"};
  await p.route(/^https:\/\/oathfilter-account/,r=>r.request().method()==="OPTIONS"?r.fulfill({status:204,headers:H}):r.fulfill({headers:H,json:/\/status$/.test(r.request().url())?{ready:true,community:true,history:true}:/\/auth\/token$/.test(r.request().url())?{token:"t",user:{id:"1",name:"Tester"}}:{items:[]}}));
  await p.goto(AT+"privacy.html");await p.evaluate(()=>sessionStorage.setItem("oathfilter-account-pkce","v".repeat(43)));await p.goto(AT+"index.html#acct=code1");await ready(p);await p.waitForSelector("#accDlg[open] #accOut");return await p.evaluate(()=>location.hash==="");});
console.log(`\n${NAME}: ${failed} failed, ${noise.length} console messages`);
await browser.close();process.exitCode=failed||noise.length?1:0;
