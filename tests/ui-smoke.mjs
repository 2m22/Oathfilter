/* Browser smoke check for the collapsible UI and the icons.
     node tests/ui-smoke.mjs            (OF_BROWSER=firefox runs it in Firefox; default chromium)
   Needs Playwright (the logic tests in tests/run.mjs do not):  npm i -D playwright && npx playwright install chromium
   Exit code 0 = all checks passed, 1 = a check failed, 2 = Playwright is not installed (nothing was checked).
   The libraries come from vendor/ (self-hosted). Optional: OF_VUE_FILE=/path/vue.runtime.esm-browser.prod.js
   use other copies instead. If Playwright is installed outside the project, OF_PLAYWRIGHT=/path/to/playwright/index.js.
   Passes run side by side in separate browsers (OF_SMOKE_JOBS, default 4; 1 = one after another). It runs the main pass, a 420px-wide pass for the top bar and the Organizer modal, and one pass per feature.
   Checked per pass: no script errors, no icon placeholders or empty icons, no leftover text arrows,
   fold toggling by mouse and keyboard (Advanced folds, "More conditions", Easy Mode "Details"), landing hero, calm Build focus, Guide topic tabs, About cards,
   fold chevrons turning with the state, the module cards (drawer, add, undo, own module, Esc, focus return), the inline notes (game code vs share link, SHOW*, Sell caution), the separate Clear filter button and the 420px layout. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import {fileURLToPath,pathToFileURL} from "node:url";
import {withHash} from "../tools/csp-hash.mjs";

const NAME=process.env.OF_BROWSER||"chromium";
let engine;
try{const m=await import(process.env.OF_PLAYWRIGHT?pathToFileURL(process.env.OF_PLAYWRIGHT).href:"playwright");engine=m[NAME]||m.default[NAME];}
catch(e){console.error("SKIPPED: Playwright is not installed (npm i -D playwright && npx playwright install chromium).");process.exit(2);}

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const MIME={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".json":"application/json",".svg":"image/svg+xml",".png":"image/png",".ico":"image/x-icon"};
const server=http.createServer((req,res)=>{
  const p=path.join(ROOT,decodeURIComponent(req.url.split("?")[0]).replace(/\/$/,"/index.html"));
  if(!p.startsWith(ROOT)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){res.writeHead(404);res.end();return;}
  res.writeHead(200,{"Content-Type":MIME[path.extname(p)]||"application/octet-stream"});
  if(p===path.join(ROOT,"index.html"))res.end(withHash(fs.readFileSync(p,"utf8"))); /* the script rules of the live page */
  else fs.createReadStream(p).pipe(res);
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const BASE="http://127.0.0.1:"+server.address().port+"/index.html";

import {AsyncLocalStorage} from "node:async_hooks";
const PASS=new AsyncLocalStorage();
let failed=0,passed=0;
/* the current pass name: each pass runs inside PASS.run({name}) and may rename itself (passBox().name=...); read by ok() */
const passBox=()=>PASS.getStore()||{name:""};
const ok=(c,msg)=>{if(c){passed++;}else{failed++;console.error(`FAIL [${passBox().name}]: ${msg}`);}};

const eq=(a,b,msg)=>ok(a===b,msg+" (got "+String(a).slice(0,120)+", want "+String(b).slice(0,120)+")");

const localFile=n=>process.env[n]&&fs.existsSync(process.env[n])?fs.readFileSync(process.env[n],"utf8"):null;

const ICON_STATE=()=>({
  placeholders:document.querySelectorAll("i[data-lucide]").length,
  emptyIcons:[...document.querySelectorAll("svg.li")].filter(s=>!s.children.length).length,
  tinyIcons:[...document.querySelectorAll("svg.li")].filter(s=>{const r=s.getBoundingClientRect();return r.width&&(r.width<8||r.height<8);}).length,
  glyphs:/[▸▾↑↓▶]/.test(document.body.innerText),
  chevrons:document.querySelectorAll(".fold-chev").length
});
const ROT=sel=>{const e=document.querySelector(sel);return e?getComputedStyle(e).transform:"missing";};
const ROTATED="matrix(0, 1, -1, 0, 0, 0)"; /* 90 degrees */

async function icons(page,label){
  await page.waitForTimeout(150);
  const s=await page.evaluate(ICON_STATE);
  ok(s.placeholders===0,`${label}: ${s.placeholders} icon placeholder(s) left`);
  ok(s.emptyIcons===0,`${label}: ${s.emptyIcons} empty icon(s)`);
  ok(s.tinyIcons===0,`${label}: ${s.tinyIcons} icon(s) smaller than 8px`);
  ok(!s.glyphs,`${label}: text arrow glyph in the page`);
  return s;
}

/* every browser a pass opens; closed at the end even when a pass crashed */
const BROWSERS=new Set();
async function openPage(mode,width=1400,init){
  const browser=await engine.launch();BROWSERS.add(browser);
  const page=await (await browser.newContext({viewport:{width,height:width<600?860:1000}})).newPage();
  const errors=[];
  page.on("pageerror",e=>errors.push(String(e).slice(0,160)));
  /* requests this test blocks itself show up as "Cross-Origin Request Blocked" in Firefox */
  page.on("console",m=>{if(m.type()==="error"&&!/Failed to load|ERR_|net::|Cross-Origin Request Blocked/.test(m.text()))errors.push(m.text().slice(0,160));});
  await page.route("**/*",async route=>{
    const u=route.request().url();
    if(/version\.json/.test(u))return route.abort(); /* no update window: a local copy has no build id */
    if(/vendor\/sortable/.test(u))return route.abort(); /* Sortable is not needed for these checks */
    try{
      /* Vue comes from vendor/ (served locally); OF_VUE_FILE can still point at another copy */
      if(/vue-[\d.]+\.runtime\.esm-browser/.test(u)){const f=localFile("OF_VUE_FILE");if(f!==null)return route.fulfill({body:f,contentType:"application/javascript"});}
    }catch(e){return route.abort();}
    if(u.startsWith("http://127.0.0.1"))return route.continue();
    return route.abort(); /* fonts and anything else off the local server */
  });
  if(init&&init.limit){const cfg=fs.readFileSync(path.join(ROOT,"js","config.js"),"utf8").replace("MAX_RULES=200","MAX_RULES="+init.limit);
    await page.route("**/js/config.js*",r=>r.fulfill({body:cfg,contentType:"application/javascript"}));} /* a tiny rule limit: every Easy Mode result is over it */
  if(init)await page.addInitScript(init.fn,init.arg); /* optional state seeded before the first load, e.g. an existing filter */
  /* the app sets the of:ready mark after its first full render; a short pause after it lets late updates settle */
  await page.goto(BASE);
  try{await page.waitForFunction(()=>performance.getEntriesByName("of:ready").length>0,null,{timeout:5000});}catch(e){errors.push("the app did not reach its of:ready mark within 5 s");}
  await page.waitForTimeout(300);
  /* a first visit opens the onboarding wizard on step 1 (Strictness only); the other checks start from the usual Advanced Mode */
  const w1=await page.evaluate(()=>({bar:!document.getElementById("wizBar").hidden,step:document.getElementById("ezBox").dataset.step,vis:[...document.querySelectorAll("#ezCtl>.ezstep")].map(e=>getComputedStyle(e).display!=="none").join(),pre:document.querySelector('#ezCtl [data-ez="pre,endgame"]').getAttribute("aria-pressed")}));
  if(!w1.bar||w1.step!=="1"||w1.vis!=="true,false,false,false,false"||w1.pre!=="true")errors.push("first visit does not open the wizard on step 1 with Endgame: "+JSON.stringify(w1));
  const w3=await page.evaluate(()=>{const c=s=>document.querySelector('#wizNav [data-wiz="'+s+'"]').click();c("next");c("next");c("next");const shown=id=>getComputedStyle(document.getElementById(id).closest(".ezstep")).display!=="none";const keep=shown("ezKeep")&&!shown("ezLook");c("next");
    const r={done:!document.querySelector('#wizNav [data-wiz="done"]').hidden,step:document.getElementById("ezBox").dataset.step,keep:keep,look:shown("ezLook")&&!shown("ezKeep")};
    c("skip");document.querySelector('#ezMode [data-ezm="adv"]').click();return r;});
  if(!w3.done||w3.step!=="5"||!w3.keep||!w3.look)errors.push("wizard last step shows no Finish button or Always keep: "+JSON.stringify(w3));
  await page.waitForTimeout(200);
  return {browser,page,errors};
}
const box=(page,sel)=>page.$eval(sel,e=>{const r=e.getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height};});

const addCond=async(page,...ks)=>{for(const k of ks){const b=await page.$(`#editor [data-cadd="${k}"]`);if(b){await b.click();await page.waitForTimeout(100);}}};
const newRule=async(page,sel="#newRule",tile="blank")=>{await page.click(sel);await page.click(`#newDlg [data-tile="${tile}"]`);await page.waitForTimeout(150);};

async function run(name,mode){
  passBox().name=name;
  const {browser,page,errors}=await openPage(mode);
  await page.click("[data-view=edit]");await page.waitForTimeout(300);
  await icons(page,"editor, first load");
  { /* Content-Security-Policy: no text becomes code; the OCR core (WebAssembly in a blob worker) still may run */
    const r=await page.evaluate(async()=>{const o={};
      /* in a timer: what Playwright runs itself may use eval */
      await new Promise(f=>setTimeout(()=>{try{new Function("return 1")();o.fn="ran";}catch(e){o.fn="blocked";}f();}));
      const s=document.createElement("script");s.textContent="window.__inl=1";document.head.append(s);s.remove();o.inline=window.__inl?"ran":"blocked";
      const b=document.createElement("b");b.setAttribute("onclick","window.__att=1");b.click();o.attr=window.__att?"ran":"blocked";
      const u=URL.createObjectURL(new Blob(["WebAssembly.compile(new Uint8Array([0,97,115,109,1,0,0,0])).then(()=>postMessage('ran'),()=>postMessage('blocked'))"]));
      o.wasm=await new Promise(f=>{const w=new Worker(u);w.onmessage=e=>f(e.data);w.onerror=()=>f("no worker");});
      return o;});
    eq(JSON.stringify(r),'{"fn":"blocked","inline":"blocked","attr":"blocked","wasm":"ran"}',"script rules of the live page");
    for(let i=errors.length;i--;)if(/Content.Security.Policy/i.test(errors[i]))errors.splice(i,1); /* the three blocks above report themselves */}

  /* warnings and the Clear filter button where they matter */
  {const sh=await box(page,"#shMake"),cl=await box(page,"#clearF");
   ok(cl.l-sh.r>=60,"Clear filter sits well apart from Copy and Share ("+Math.round(cl.l-sh.r)+"px)");
   ok(await page.$eval("#clearF",e=>e.classList.contains("danger")),"Clear filter has the danger style");}
  await page.click('#rows .pickb');await page.waitForTimeout(200); /* open the editor under the first rule */
  await page.click('button[data-set="action,4"]');await page.waitForTimeout(300);
  ok(await page.isVisible("#cautionHost [role=alertdialog]"),"choosing Sell opens the caution dialog");
  ok(/Dwarven Runes give no gold/.test(await page.textContent("#cautionHost [role=alertdialog]")),"the Sell caution says what Sell does in the game");
  await page.click("#cautionHost [role=alertdialog] button:has-text('Cancel')");await page.waitForTimeout(250);
  ok(!(await page.isVisible("#cautionHost [role=alertdialog]")),"Cancel closes the Sell caution");
  { /* named lines: show only the mods that fit the rule's item type */
    await addCond(page,"a","b");
    const list=()=>page.$$eval("#pl-a button[data-padd]",b=>b.map(x=>x.textContent));
    await page.selectOption("#f-type","0");await page.waitForTimeout(150);
    ok(!(await page.$("#pkfitsel-a")),"no mod filter while the rule is on Any gear");
    const all=(await list()).length,baseList=()=>page.$$eval("#pl-b button[data-padd]",b=>b.map(x=>x.textContent)),allB=(await baseList()).length;
    await page.selectOption("#f-type","10");await page.waitForTimeout(200);
    ok(!!(await page.$("#pkfitsel-a")),"the mod filter shows for a specific item type (Rings)");
    const fit=await list();
    ok(fit.length>0&&fit.length<all,"choosing an item type filters the mods at once ("+fit.length+" of "+all+")");
    ok(!fit.some(t=>/to Armour/.test(t))&&fit.some(t=>/Life/.test(t)),"Rings: no Armour line, Life is there");
    const bl=await baseList();
    ok(bl.length>0&&bl.length<allB&&!bl.some(t=>/Boots|Helm|Bow/.test(t)),"the base list follows the item type too ("+bl.length+" of "+allB+")");
    await page.selectOption("#pkfitsel-a","0");await page.waitForTimeout(200);
    ok((await list()).length===all,"All mods shows every mod again");
    await page.selectOption("#pkfitsel-a","1");await page.waitForTimeout(100);
    await page.selectOption("#f-type","0");await page.waitForTimeout(200);
    ok((await list()).length===all&&(await baseList()).length===allB,"back on Any gear the full lists return");
    /* item type + defence type combine for the base list */
    await page.selectOption("#f-type","6");await page.waitForTimeout(200);
    await addCond(page,"d");
    const body=(await baseList()).length;
    await page.selectOption("#m-d","1");await page.waitForTimeout(250);
    const bodyPlate=await baseList();
    ok(bodyPlate.length>0&&bodyPlate.length<body&&body>bodyPlate.length,"body armour + defence type Armour: fewer bases ("+bodyPlate.length+" of "+body+")");
    ok(!bodyPlate.some(t=>/Silk|Leather|Helm|Gloves|Boots/.test(t)),"only plate body armours are listed");
    await page.selectOption("#m-d","");await page.selectOption("#f-type","0");await page.waitForTimeout(200);
    /* Idol-Uniques: the red list is offered on Idol rules */
    await page.selectOption("#f-type","14");await page.waitForTimeout(200);
    ok(!(await page.$('#editor [data-cadd="s"]')),"Idol rule: sockets are not offered");
    await addCond(page,"r","rn");
    ok(await page.isVisible('[data-pkbox="rn"]')&&await page.isVisible("#m-r")&&(await page.$$("#pl-rn button[data-padd]")).length===50,"Idol rule: Red field and the 50 Idol reds are offered");
    await page.selectOption("#f-type","0");await page.waitForTimeout(200);
    /* named reds follow the item type and the picked bases */
    const redList=()=>page.$$eval("#pl-rn button[data-padd]",b=>b.map(x=>x.textContent));
    const allR=(await redList()).length;
    await page.selectOption("#f-type","18");await page.waitForTimeout(250);
    const bowR=await redList();
    ok(bowR.length>0&&bowR.length<allR,"named reds follow the item type ("+bowR.length+" of "+allR+")");
    await page.fill("#pk-b","Hunter's Bow");await page.waitForTimeout(150);
    await page.click('#pl-b button[data-padd]');await page.waitForTimeout(300);
    const oneR=await redList();
    ok(!!(await page.$("#pkfit-rn input[data-pkbase]")),"a switch for reds appears once a base is picked");
    ok(oneR.length<bowR.length,"picked base narrows the reds further ("+oneR.length+" of "+bowR.length+")");
    await page.uncheck("#pkfit-rn input[data-pkbase]");await page.waitForTimeout(150);
    ok((await redList()).length===bowR.length,"switch off: back to the item type's reds");
    await page.click('[data-pclr="b"]');await page.selectOption("#f-type","0");await page.waitForTimeout(250);
    ok((await redList()).length===allR,"Any gear: every red again");
    /* type 9 is split into shields, foci and quivers for the mod check */
    await page.selectOption("#f-type","9");await page.waitForTimeout(200);
    ok(!!(await page.$("#pkscope-a")),"shields/foci/quivers: an item-kind select shows");
    const k0=(await list()).length;
    await page.selectOption("#pkscope-a","quiver");await page.waitForTimeout(200);
    const kq=await list();await page.selectOption("#pkscope-a","shield");await page.waitForTimeout(200);const ks=await list();
    ok(kq.length>0&&ks.length>0&&kq.length<k0&&ks.length<k0&&kq.join("|")!==ks.join("|"),"quivers and shields list different mods ("+kq.length+" / "+ks.length+" of "+k0+")");
    await page.selectOption("#pkscope-a","");await page.selectOption("#f-type","0");await page.waitForTimeout(150);
    /* bases picked: the list hides the mods that cannot roll on them */
    await page.selectOption("#f-type","0");await page.waitForTimeout(150);
    const full=(await list()).length;
    await page.fill("#pk-b","Hunter");await page.waitForTimeout(150);
    await page.click('#pl-b button[data-padd]');await page.waitForTimeout(300);
    ok(!!(await page.$("#pkfit-a input[data-pkbase]")),"a checkbox appears once a base is picked");
    const some=await list();
    ok(some.length>0&&some.length<full&&!some.some(t=>/to Armour/.test(t)),"with a bow picked, mods it cannot roll are hidden ("+some.length+" of "+full+")");
    await page.uncheck("#pkfit-a input[data-pkbase]");await page.waitForTimeout(150);
    ok((await list()).length===full,"unchecking shows every mod again");
    await page.check("#pkfit-a input[data-pkbase]");await page.waitForTimeout(100);
    await page.click('[data-pclr="b"]');await page.waitForTimeout(250);
    ok(!(await page.$("#pkfit-a input[data-pkbase]")),"no bases: no checkbox");
    await page.selectOption("#f-type","10");await page.selectOption("#pkfitsel-a","0").catch(()=>{});await page.waitForTimeout(100);
  }

  /* Advanced folds: mouse, keyboard, remembered state */
  const sum="details.fold[data-fold=preset]>summary",det="details.fold[data-fold=preset]";
  ok(await page.$eval(det,d=>d.open),"preset fold starts open");
  /* #7: loading a game preset over your own rules asks first; an untouched preset or an empty filter loads straight away */
  {const cnt=()=>page.evaluate(()=>document.querySelectorAll("#rows .rc,#rows [data-rid]").length),ask=()=>page.$("#presetAsk:not([hidden]) #presetYes"),
   pick=async i=>{await page.selectOption("#preset",String(i));await page.waitForTimeout(100);},load=async()=>{await page.click("#presetLoad");await page.waitForTimeout(250);};
   ok(await page.$eval("#presetLoad",b=>b.disabled),"Load preset is disabled until a preset is chosen");
   await pick(0);const before=await cnt();
   ok(!(await page.$eval("#presetLoad",b=>b.disabled))&&!(await ask())&&await cnt()===before,"choosing a preset only selects it");
   await load();if(await ask()){await page.click("#presetYes");await page.waitForTimeout(250);}
   ok(/^Loaded: /.test(await page.textContent("#presetLoaded"))&&(await page.$eval("#preset",e=>e.value))==="0","after loading the card shows Loaded: name and keeps the choice");
   await pick(1);await load();
   ok(!(await ask()),"an untouched game preset is replaced by another one without asking");
   await pick(0);await load();
   await page.$eval("#addRule",b=>b.click());await page.$eval("#newDlg [data-tile=blank]",b=>b.click());await page.waitForTimeout(150);const mine=await cnt(); /* DOM click: a toast can sit over the button */
   ok(await page.$eval("#presetLoaded",e=>e.hidden),"changing a rule hides the Loaded note");
   await pick(1);
   ok(!(await ask())&&await cnt()===mine,"nothing happens before Load preset is pressed");
   await load();
   ok(!!(await ask())&&/Replace your current \d+ rules? with/.test(await page.textContent("#presetAsk")),"your own rules: the preset asks first");
   ok(await cnt()===mine,"nothing changed while the question is open");
   await page.click("#presetNo");await page.waitForTimeout(150);
   ok(!(await ask())&&await cnt()===mine&&(await page.$eval("#preset",e=>e.value))==="1","Cancel keeps the filter and the choice");
   await load();await page.click("#presetYes");await page.waitForTimeout(250);
   ok(!(await ask())&&await cnt()!==mine&&/Ctrl\+Z|Undo/i.test(await page.evaluate(()=>document.body.innerText)),"Replace loads the preset and the toast names Undo");
   await page.keyboard.press("Control+z");await page.waitForTimeout(200);}
  ok(await page.evaluate(ROT,det+" .fold-chev")===ROTATED,"open fold: chevron is turned down");
  await page.click(sum);await page.waitForTimeout(200);
  ok(!(await page.$eval(det,d=>d.open)),"click closes the fold");
  ok(await page.evaluate(ROT,det+" .fold-chev")!==ROTATED,"closed fold: chevron points right");
  await page.focus(sum);await page.keyboard.press("Enter");await page.waitForTimeout(150);
  ok(await page.$eval(det,d=>d.open),"Enter on the heading opens the fold");
  await page.keyboard.press("Space");await page.waitForTimeout(150);
  ok(!(await page.$eval(det,d=>d.open)),"Space on the heading closes the fold");
  await page.reload();await page.waitForTimeout(900);await page.click("[data-view=edit]");await page.waitForTimeout(300);
  ok(!(await page.$eval(det,d=>d.open)),"a closed fold stays closed after a reload");
  await page.click(sum);await page.waitForTimeout(150);
  await page.click('#rows .pickb');await page.waitForTimeout(200); /* the reload closed the editor */

  /* conditions: only used or added ones show; removing one brings its "+" button back */
  {const had=await page.$$eval("#editor [data-cond]",c=>c.map(x=>x.dataset.cond));
   const k=(await page.$("#editor [data-cadd=s]"))?"s":"u";await addCond(page,k);
   ok(!!(await page.$(`#editor [data-cond="${k}"]`))&&!(await page.$(`#editor [data-cadd="${k}"]`)),"+ condition shows its fields");
   await icons(page,"editor, with an added condition");
   await page.click(`#editor [data-cdel="${k}"]`);await page.waitForTimeout(150);
   ok(!(await page.$(`#editor [data-cond="${k}"]`))&&!!(await page.$(`#editor [data-cadd="${k}"]`))&&(await page.$$("#editor [data-cond]")).length===had.length,"removing a condition offers it again");}

  /* Drop Test: the SHOW* legend is shown whenever a SHOW* sample is on screen; the Sell tile says unconfirmed */
  ok((await page.$$("#nav [data-view=test],#nav [data-view=about]")).length===0,"the top tabs have no Drop Test or About tab");
  eq((await page.$$eval("#nav [role=tab]",b=>b.map(x=>x.textContent.trim()))).join("|"),"Start|Editor|Modules|Import filter|Guide","five top tabs: Start, Editor, Modules, Paste Filter, Guide");
  await page.click("#dtFold>summary");await page.waitForTimeout(300);
  ok(await page.$eval("#dtFold",d=>d.open)&&await page.isVisible("#h-dc"),"the Drop Test is a fold in the Editor, with the single item check");
  for(let i=0;i<8;i++){await page.click("button:has-text('Drop 25')");await page.waitForTimeout(120);}
  const guarded=await page.$$eval(".vd",v=>v.some(x=>x.textContent.trim()==="SHOW*"));
  ok(!guarded||await page.isVisible("#guardNote"),"SHOW* samples are explained by a visible note");
  ok(await page.$eval("#guardNote",e=>e.hidden)===!guarded||guarded,"the SHOW* note stays hidden when no SHOW* sample exists");
  ok(!/unconfirmed/.test(await page.$eval("#stSell",e=>e.textContent)),"the Sell result tile has no unconfirmed note");
  await icons(page,"Drop Test");
  await page.click("#dtFold>summary");await page.waitForTimeout(200);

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
  eq((await page.$$eval("#ezCtl .ez3:not(.ezpm) .ezc3 .cb2 span",s=>s.map(x=>x.textContent))).join("|"),"Normal|Magic|Core-touched|Rune bases|Truesworn|Ashen & Gnome","step 3: the cards and their chips");
  ok(/Always Keep overrides Sell & Hide/.test(await page.textContent("#ezCtl .ezprio")),"step 3 names the priority");
  ok((await page.$$eval("#ezSumK,#ezSumH",e=>e.map(x=>x.textContent.length>10))).every(Boolean),"each card has one summary line");
  ok(await page.$$eval("#ezCtl .ezt,#ezCtl .ezc3t",h=>h.every(x=>getComputedStyle(x).whiteSpace==="nowrap")),"section and card headings stay on one line");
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
    ok(rows>=3&&rows+out===8&&(await page.$$eval("#ezLook [data-lkc$=',d']",l=>l.length))>=rows,"Easy Mode Look: a row with a colour choice only for groups that have a rule ("+rows+"), the other "+out+" listed under Not in this filter");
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
  ok(/4\/4 Protected/.test(await page.textContent("#ezProt"))&&await page.$eval("#ezKeep",e=>e.classList.contains("on")),"Always keep: 4/4 Protected, the card is gold");
  await page.click("#ezProt");await page.waitForTimeout(150);
  ok(/0\/4 Protected/.test(await page.textContent("#ezProt"))&&!(await page.$eval("#ezKeep",e=>e.classList.contains("on"))),"0/4 Protected: the card turns grey");
  await page.click("#ezProt");await page.waitForTimeout(150);ok(/4\/4 Protected/.test(await page.textContent("#ezProt")),"the toggle protects all four again");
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

  /* Guide: side list, stepper, search, accordions. About: privacy card and status badges. */
  { await page.click("[data-view=info]");await page.waitForTimeout(300);
    ok((await page.$$("#p-info .gkey")).length===0,"no key cards above the Guide");
    ok(await page.evaluate(()=>{const s=document.querySelector("#p-info .gside").getBoundingClientRect(),m=document.querySelector("#p-info .gmain").getBoundingClientRect();return innerWidth<=760?m.top>=s.bottom-1:m.left>=s.right-1;}),"topic list beside the content");
    const tabs=await page.$$eval("#p-info [role=tab][data-gtab]",t=>t.map(x=>x.textContent.trim()));
    eq(tabs.join("|"),"Quick start & Quick Setup|Rule order & 200-rule limit|More conditions|Import filter, export & saving|Drop Tester & screenshot OCR|Real vs. guessed|Shortcuts","Guide topic tabs");
    const shown=()=>page.$$eval("#p-info [data-gpanel]",p=>p.filter(x=>!x.hidden).map(x=>x.dataset.gpanel));
    eq((await shown()).join(),"start","one Guide topic is visible");
    await page.click('#p-info [data-gtab="more"]');eq((await shown()).join(),"more","a click switches the topic");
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

  /* Modules (needs Vue): the cards as an overlay over the Rule Editor and on their own page */
  await page.click("[data-view=edit]");await page.waitForTimeout(300);
  await page.click("#ezMode button:last-child");await page.waitForTimeout(400); /* Advanced Mode: the Modules button lives there */
  await page.click("#mdOpen");await page.waitForTimeout(700);
  await icons(page,"modules overlay, opened");
  eq(await page.$$eval(".mx-back .lc[data-md^='c:']",c=>c.length),12,"modules: twelve built-in cards");
  {const rules=()=>page.$$eval("#rows [data-id], #rows .rrow",r=>r.length);
   const count=async()=>parseInt(await page.textContent(".mx-count"),10);
   const before=await count();
   await page.click('[data-md="c:caster"] .lc-scene');await page.waitForTimeout(400);
   ok(await page.isVisible(".mx-drawer"),"modules: a card opens its drawer");
   await page.click('.mx-drawer .seg button:has-text("Cold")');await page.waitForTimeout(150);
   await page.click('.mx-drawer .seg button:has-text("Hide")');await page.waitForTimeout(150);
   eq(await page.$$eval(".mx-drawer .mx-rules li",r=>r.length),2,"modules: the choices decide the rules");
   await page.click(".mx-drawer .mx-add");await page.waitForTimeout(500);
   eq(await count(),before+2,"modules: Add puts both rules into the filter");
   ok(/In your filter/.test(await page.textContent('[data-md="c:caster"]')),"modules: the card says it is in the filter");
   await page.keyboard.press("Escape");await page.waitForTimeout(200);
   ok(!(await page.isVisible(".mx-drawer"))&&await page.isVisible(".mx-back"),"Esc closes the drawer first");
   await page.click(".mx-bar .mx-undo");await page.waitForTimeout(400);
   eq(await count(),before,"modules: Undo removes them again");
   ok(!/In your filter/.test(await page.textContent('[data-md="c:caster"]')),"modules: the card can be added again after Undo");
   await page.fill(".mx-q","gem");await page.waitForTimeout(300);
   ok(await page.isVisible('[data-md="c:gems"]')&&!(await page.isVisible('[data-md="c:chase"]')),"modules: search filters the cards");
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
  const col=await page.$eval('.lc[data-md="c:chase"] .lc-label',e=>e.style.getPropertyValue("--c"));
  eq(col.trim(),"#ea6258","the Chase reds card shows the rule's red");
  await page.fill(".mx-q","ring");await wait();
  ok(await page.$$eval("#mdPage .lc",l=>l.length>0),"module search 'ring' finds a card");
  await page.fill(".mx-q","");await wait();
  await page.click('.lc[data-md="c:reds"] .lc-open');await wait();
  await page.keyboard.press("Control+k");await wait();
  ok(!(await page.isVisible(".qs-box")),"Ctrl+K does nothing while a module drawer is open");
  await page.keyboard.press("Escape");await wait();
  await page.click('.lc[data-md="c:reds"] .lc-add');await wait(500);
  ok(await page.isVisible(".mx-undo"),"Undo is offered after adding a module");
  await page.click("[data-view=edit]");await wait();
  await page.click("#rows [data-qbeam]");await wait();
  await page.click("[data-view=modules]");await wait(500);
  ok(!(await page.isVisible(".mx-undo")),"Undo goes away after a rule was edited");
  await page.route("**/oathfilter-share.mathiesjng.workers.dev/**",r=>r.fulfill({status:200,contentType:"application/json",headers:{"Access-Control-Allow-Origin":"*"},body:'{"id":"fix123"}'}));
  await page.click("[data-view=edit]");await page.click("#shMake");await wait(800);
  await page.evaluate(()=>document.querySelectorAll("#rows .pickb")[0].click());await wait();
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

/* ---- full-width rule list: slim rows, editor under the row, sections, style themes, Test a drop ---- */
async function runRules(mode){
  passBox().name="rule list ("+mode+")";
  const {browser,page,errors}=await openPage(mode);
  await page.click("[data-view=edit]");await page.waitForTimeout(400);
  const codes=()=>page.evaluate(()=>localStorage.getItem("oathfilter4"));
  const ids=()=>page.$$eval("#rows .rc",r=>r.map(x=>x.dataset.rid));
  const N=(await ids()).length,start=await codes();
  {const list=await box(page,"#edCols>.plate.l"),all=await box(page,"#edCols");ok(all.w-list.w<2,"the rule list takes the full width ("+Math.round(list.w)+" of "+Math.round(all.w)+"px)");}
  ok(await page.$eval("#edWrap",e=>e.hidden),"the editor is closed at first");
  eq(await page.$$eval("#rows .rc .nb",n=>n.map(x=>x.textContent).join()),Array.from({length:N},(_,i)=>"#"+(i+1)).join(),"every row shows its real rule number");
  ok(await page.$$eval("#rows .rc",r=>r.every(x=>x.querySelectorAll("button,input").length<=4&&x.getBoundingClientRect().height<=90)),"rows stay slim: toggle, name, at most two quick actions");
  ok(!(await page.$("#rows .rc [data-rm]")),"no remove button in the row");
  /* open under the row, close again */
  await page.click("#rows .rc:nth-of-type(1) .pickb").catch(()=>{});
  const second=(await ids())[1];
  await page.click(`#rows .rc[data-rid="${second}"] .pickb`);await page.waitForTimeout(200);
  ok(await page.$eval("#edWrap",(e,id)=>!e.hidden&&e.previousElementSibling.dataset.rid===id,second),"the editor opens directly under the clicked row");
  await page.click("#f-name");await page.keyboard.type("My rule",{delay:20});await page.waitForTimeout(150);
  ok(await page.evaluate(()=>document.activeElement.id==="f-name"&&document.activeElement.value==="My rule"),"typing a rule name keeps the focus while the list redraws");
  eq(await page.textContent(`#rows .rc[data-rid="${second}"] .rname`),"My rule","the row shows the name");
  await page.click(`#rows .rc[data-rid="${second}"] .pickb`);await page.waitForTimeout(150);
  ok(await page.$eval("#edWrap",e=>e.hidden),"clicking the row again closes the editor");
  /* sections */
  const heads=await page.$$("#rows .sech");ok(heads.length>=2,"section headers are there ("+heads.length+")");
  eq((await ids()).length,N,"headers add no rules");
  await heads[0].click();await page.waitForTimeout(150);
  ok(await page.$eval("#rows .rc",e=>e.hidden&&getComputedStyle(e).display==="none"),"a collapsed section hides its rows");
  ok(await page.$eval("#rows",e=>e.classList.contains("canmove")),"rules stay movable while a section is collapsed");
  eq((await ids()).length,N,"collapsed rows stay in the list");
  await page.click("#secAll");await page.waitForTimeout(150);
  ok(await page.$$eval("#rows .rc",r=>r.every(x=>!x.hidden)),"Open all sections");
  await page.click("#secAll");await page.waitForTimeout(150);
  ok(await page.$$eval("#rows .rc",r=>r.every(x=>x.hidden)),"Collapse all sections");
  await page.fill("#rq","a");await page.waitForTimeout(150);
  ok(await page.$$eval("#rows .rc",r=>r.every(x=>!x.hidden)),"a search shows its hits even in collapsed sections");
  await page.fill("#rq","");await page.waitForTimeout(100);await page.click("#secAll");await page.waitForTimeout(150);
  /* reorder by handle, row and keyboard */
  {const a=await ids(),h=await box(page,`#rows .rc[data-rid="${a[0]}"] .grip`),t=await box(page,`#rows .rc[data-rid="${a[2]}"]`);
   await page.mouse.move(h.l+h.w/2,h.t+h.h/2);await page.mouse.down();await page.mouse.move(h.l+h.w/2,t.t+t.h*.8,{steps:20});await page.waitForTimeout(200);await page.mouse.up();await page.waitForTimeout(400);
   const b=await ids();ok(b.indexOf(a[0])>0&&b.length===N,"dragging the handle moves the rule (now #"+(b.indexOf(a[0])+1)+")");
   await page.focus(`#rows .rc[data-rid="${b[0]}"] .pickb`);await page.keyboard.press("Alt+Shift+ArrowDown");await page.waitForTimeout(200);
   eq((await ids())[1],b[0],"Alt+Shift+Down moves the focused rule");}
  /* the whole row is draggable, its controls are not */
  {const pull=async(sel,toId)=>{const h=await box(page,sel);await page.mouse.move(h.l+h.w/2,h.t+h.h/2);await page.mouse.down();await page.mouse.move(h.l+h.w/2,h.t+h.h/2+8,{steps:3});
     const t=await box(page,`#rows .rc[data-rid="${toId}"]`);await page.mouse.move(h.l+h.w/2,t.t+t.h*.85,{steps:30});await page.waitForTimeout(300);await page.mouse.up();await page.waitForTimeout(400);};
   let a=await ids();await pull(`#rows .rc[data-rid="${a[0]}"] .pickb`,a[1]);let b=await ids();
   ok(b.indexOf(a[0])>0&&b.length===N,"drag a row by its middle");
   ok(!(await page.isVisible("#edWrap")),"dragging a row does not open it");
   a=b;await pull(`#rows .rc[data-rid="${a[0]}"] input[data-on]`,a[2]);eq((await ids()).join(),a.join(),"pulling the switch does not move the row");
   await page.click(`#rows .rc[data-rid="${a[0]}"] .pickb`);ok(await page.isVisible("#edWrap"),"a plain click still opens the rule");
   await page.click(`#rows .rc[data-rid="${a[0]}"] .pickb`);}
  /* drag past collapsed sections */
  {const secOf=()=>page.$$eval("#rows .sech",h=>h.map(x=>x.dataset.sec));
   const drag=async(id,toSel,frac)=>{const h=await box(page,`#rows .rc[data-rid="${id}"] .grip`);await page.mouse.move(h.l+h.w/2,h.t+h.h/2);await page.mouse.down();await page.mouse.move(h.l+h.w/2,h.t+h.h/2-8,{steps:3});
     const t=await box(page,toSel);await page.mouse.move(h.l+h.w/2,t.t+t.h*frac,{steps:30});await page.waitForTimeout(300);await page.mouse.up();await page.waitForTimeout(400);};
   const keys=await secOf(),lastKey=keys[keys.length-1];
   /* close every section but the last one */
   for(const k of keys.slice(0,-1))await page.click(`#rows [data-sec="${k}"]`);
   await page.waitForTimeout(150);
   const before=await ids(),vis=await page.$$eval("#rows .rc:not([hidden])",r=>r.map(x=>x.dataset.rid)),mover=vis[vis.length-1];
   await drag(mover,`#rows [data-sec="${keys[0]}"]`,.2);
   const after=await ids();
   ok(after.indexOf(mover)===0&&after.length===N,"drag a rule above a collapsed section (now #"+(after.indexOf(mover)+1)+")");
   eq(after.filter(x=>x!==mover).join(),before.filter(x=>x!==mover).join(),"the other rules keep their order");
   ok((await page.$$eval("#rows .rc[hidden]",r=>r.length))>0,"closed sections stay closed after the drop");
   await page.focus(`#rows .rc[data-rid="${mover}"] .pickb`);await page.keyboard.press("Alt+Shift+ArrowDown");await page.waitForTimeout(200);
   ok((await ids()).indexOf(mover)>1&&await page.isVisible(`#rows .rc[data-rid="${mover}"]`),"Alt+Shift+Down jumps over a collapsed section");
   await page.click("#secAll");await page.waitForTimeout(150);ok(await page.$$eval("#rows .rc",r=>r.every(x=>!x.hidden)),"open again");}
  /* quick actions */
  {const id=await page.$eval("#rows [data-qbeam]",e=>e.dataset.qbeam),sel=`#rows [data-qbeam="${id}"]`,was=await page.getAttribute(sel,"aria-pressed");
   await page.click(sel);await page.waitForTimeout(150);ok(await page.getAttribute(sel,"aria-pressed")!==was,"the beam button toggles the beam");
   await page.click(`#rows [data-qcol="${id}"]`);await page.waitForTimeout(150);ok(await page.isVisible("#rows .qpal"),"the colour dot opens the swatches");
   await page.click(`#rows .qpal [data-qset="${id},2"]`);await page.waitForTimeout(150);
   ok(!(await page.$("#rows .qpal"))&&/Frost/.test(await page.getAttribute(`#rows [data-qcol="${id}"]`,"title")),"a swatch sets the colour and closes");
   await page.click(`#rows [data-qcol="${id}"]`);await page.keyboard.press("Escape");await page.waitForTimeout(150);ok(!(await page.$("#rows .qpal")),"Esc closes the swatches");}
  /* #2: colour per section changes only the colour of that section's highlight rules (beam and sound stay), Original look brings it back */
  {const snap=()=>page.evaluate(()=>[...document.querySelectorAll("#secCols select")].map(e=>e.dataset.seccol+":"+e.value+(e.disabled?"x":"")).join(","));
   await page.click("details.fold[data-fold=secs]>summary");await page.waitForTimeout(150);
   ok(await page.$$eval("#secCols select",l=>l.length)===6,"one colour choice per section");
   const sec=await page.$eval("#secCols select:not([disabled])",e=>e.dataset.seccol),before=await codes();
   await page.selectOption('#secCols select[data-seccol="'+sec+'"]',"3");await page.waitForTimeout(250);
   const after=await codes();
   ok(after!==before&&after.split("|").length===before.split("|").length,"a section colour changes the look, not the number of rules");
   eq(await page.$eval('#secCols select[data-seccol="'+sec+'"]',e=>e.value),"3","the section select shows the chosen colour");
   await page.focus('#secCols select[data-seccol="'+sec+'"]'); /* undo must also work while a dropdown holds the focus */
   await page.keyboard.press("Control+z");await page.waitForTimeout(250);
   eq(await codes(),before,"Ctrl+Z undoes the section colour");}
  /* Test a drop */
  await page.click("#tdOpen");await page.waitForTimeout(300);
  ok(await page.$eval("#dtFold",d=>d.open)&&await page.isVisible("#tdHost")&&!(await page.isVisible("#icShot")),"Test a drop opens the single item check on the builder");
  ok(/Rule #\d+|No rule matches/.test(await page.textContent("#icRes")),"Test a drop answers at once");
  await page.selectOption("#td-cat","ring");await page.selectOption("#td-rar","R");await page.fill("#td-lvl","84");await page.click("#tdHost [data-tdadd]");await page.waitForTimeout(150);
  ok(!!(await page.$("#tdHost [data-tdtier]")),"a line with a tier can be added");
  {const go=await page.$("#icRes [data-icshow]");ok(!!go,"the result links to a rule");
   const id=await go.getAttribute("data-icshow");await page.click("#secAll");await page.click(`#icRes [data-icshow="${id}"] >> nth=0`);await page.waitForTimeout(500);
   ok(await page.$eval("#edWrap",(e,id)=>!e.hidden&&e.previousElementSibling.dataset.rid===id&&!e.previousElementSibling.hidden,id),"Show rule opens that rule, also in a collapsed section");}
  /* editing a rule updates the result */
  {await page.click("#clearF");await page.waitForTimeout(250);
   ok(/no rules yet/.test(await page.textContent("#icRes")),"the result follows the rules");
   ok(await page.isVisible("#addRule"),"an empty filter offers Add new rule");
   await newRule(page,"#addRule");await page.waitForTimeout(250);
   ok(await page.isVisible("#f-name")&&!/Rule #1/.test(await page.textContent("#icRes")),"a new rule opens its editor and catches nothing while it has no condition");
   await page.selectOption("#f-type","10");await page.waitForTimeout(250);ok(/Rule #1/.test(await page.textContent("#icRes")),"with its first condition it catches the drop");}
  /* screenshot way: same result view, and the read values can be taken into the builder */
  {await page.click('#icWays [data-icway="shot"]');
   ok(await page.isVisible("#dcZone")&&!(await page.isVisible("#tdHost"))&&/Add a screenshot/.test(await page.textContent("#icRes"))&&await page.$eval("#dcToBuild",b=>b.disabled),"screenshot way starts empty");
   await page.fill("#dcTxt","Rare Ring\nItem Level 77\nRequires Level 20");await page.waitForTimeout(700);
   ok(/Rare/.test(await page.textContent("#icRes .dcdet"))&&/Rule #1|No rule matches|could match/.test(await page.textContent("#icRes")),"tooltip text is checked into the shared result");
   await page.click("#dcToBuild");await page.waitForTimeout(250);
   ok(await page.isVisible("#tdHost")&&await page.inputValue("#td-lvl")==="77"&&await page.inputValue("#td-cat")==="ring"&&await page.isVisible("#icCarry"),"Use in item builder takes the values over and says so");
   {const keep=await page.inputValue("#langSel"),chips=async t=>{await page.click('#icWays [data-icway="shot"]');await page.fill("#dcTxt",t);await page.waitForTimeout(800);return page.$$eval("#icRes .dcchip",l=>l.map(x=>x.textContent));};
    await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));await page.selectOption("#langSel","es-ES");await page.waitForTimeout(700);
    const rc=await chips("Fehu Rune\nTier 3"),gc=await chips("Fireball\nSkill Gem");
    ok(rc.includes("Runa T3"),"the rune chip is translated: "+rc.join(", "));
    ok(gc.includes("Gema"),"the gem chip is translated: "+gc.join(", "));
    await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));await page.selectOption("#langSel",keep);await page.waitForTimeout(500);}
   await page.click('#icWays [data-icway="shot"]');await page.click("#dcClear");ok(/Add a screenshot/.test(await page.textContent("#icRes")),"Clear empties the result");
   await page.click('#icWays [data-icway="build"]');}
  {const many="BOFILTER:1,-1"+"|1,0,4,0,0,3,0,0,0,255|1,0,1,0,0,0,0,0,0,255".repeat(100);
   await page.click("[data-view=io]");await page.fill("#codeIn",many);await page.click("#load");await page.waitForTimeout(200);
   if(await page.isVisible("#loadYes"))await page.click("#loadYes");await page.waitForTimeout(500);
   await page.click("[data-view=edit]");await page.waitForTimeout(400);
   eq((await ids()).length,200,"200 rules render");await page.click("#newRule");await page.waitForTimeout(300);ok(!(await page.isVisible("#newDlg")),"no start choice at the limit");eq((await ids()).length,200,"the 200 rule limit holds");}
  ok(errors.length===0,"no script errors: "+errors.join(" / "));
  await browser.close();
}

/* ---- rule check dialog: status, Jump to rule (scroll + gold flash), one-click fix, Escape and focus return ---- */
async function runCheck(){
  const {browser,page,errors}=await openPage("normal");
  await page.click("[data-view=io]");await page.fill("#codeIn","BOFILTER:1,-1|1,0,2,0,0,4,0,0,0,255|1,1,2,0,0,1,0,0,0,255|1,0,4,0,0,2,0,0,0,255");await page.click("#load");await page.waitForTimeout(200);
  if(await page.isVisible("#loadYes"))await page.click("#loadYes");await page.waitForTimeout(300);
  await page.click("[data-view=edit]");await page.waitForTimeout(300);
  {const bd=await page.$eval("#chkBadge",e=>({hidden:e.hidden,cls:e.className,txt:e.textContent.trim(),icon:!!e.querySelector("svg,i")}));
   ok(!bd.hidden&&/warn/.test(bd.cls)&&bd.txt==="1"&&bd.icon,"rule check: the button badge shows the finding, orange with an icon for a conflict ("+JSON.stringify(bd)+")");}
  await page.click("#chkOrder");await page.waitForTimeout(250);
  ok(await page.isVisible(".chk-dlg"),"rule check: the dialog opens");
  ok(/1 conflict found/.test(await page.textContent("#chkS")),"rule check: status names one conflict ("+(await page.textContent("#chkS"))+")");
  ok(/Shadowed/i.test(await page.textContent(".chk-card"))&&/Rule #1 above catches every item/.test(await page.textContent(".chk-card")),"rule check: the shadowed rule and why");
  {const nm=await page.$$eval(".chk-name",l=>l.map(e=>e.textContent.trim()));ok(nm.length===2&&nm.every(t=>t&&!/[{}]|action-badge/.test(t)),"rule check: names the rules in words, no raw data ("+nm.join(" | ")+")");}
  const box=await page.$eval(".chk-dlg",e=>{const r=e.getBoundingClientRect();return{c:Math.abs((r.left+r.right)/2-innerWidth/2),w:r.width};});
  ok(box.c<4,"rule check: the dialog is centred");
  await page.click(".chk-card .btn:has-text('Jump to rule #2')");await page.waitForTimeout(250);
  ok(!(await page.isVisible(".chk-dlg")),"rule check: Jump closes the dialog");
  ok(await page.$$eval("#rows .rc",l=>l.length>1&&l[1].classList.contains("highlight-flash")&&l.filter(x=>x.classList.contains("highlight-flash")).length===1),"rule check: rule #2's row flashes gold");
  await page.click("#chkOrder");await page.waitForTimeout(250);
  await page.click(".chk-card .btn.gold");await page.waitForTimeout(300);
  ok(/0 conflicts/.test(await page.textContent("#chkS")),"rule check: after Move above the filter is valid");
  ok(await page.isVisible(".chk-none"),"rule check: the empty state is shown");
  await page.keyboard.press("Escape");await page.waitForTimeout(200);
  ok(!(await page.isVisible(".chk-dlg"))&&await page.evaluate(()=>document.activeElement&&document.activeElement.id)==="chkOrder","rule check: Escape closes and focus returns to the button");
  eq((await page.$$eval("#rows .rc",r=>r.length)),3,"rule check: the fix keeps every rule");
  /* example drops: a broad Hide above two Show rules gets one card that moves it down */
  await page.click("[data-view=io]");await page.fill("#codeIn","BOFILTER:1,-1|1,0,0,0,0,0,0,0,0,255|1,0,4,0,0,3,5,0,0,255,3:a=life;t=1|1,8,4,0,0,2,5,0,0,255");await page.click("#load");await page.waitForTimeout(200);
  if(await page.isVisible("#loadYes"))await page.click("#loadYes");await page.waitForTimeout(300);
  await page.click("[data-view=edit]");await page.waitForTimeout(300);await page.click("#chkOrder");await page.waitForTimeout(400);
  ok(await page.$$eval(".chk-card",l=>l.length===1&&/Hides too much/i.test(l[0].textContent)&&/for example/.test(l[0].textContent)),"rule check: one card for the Hide, with an example drop");
  await page.click(".chk-card .btn.gold:has-text('Move rule #1 below #3')");await page.waitForTimeout(300);
  ok(await page.isVisible(".chk-none"),"rule check: after Move down the filter is valid");
  /* a Sell below a beam with the same conditions: the button switches it off and never moves it up */
  await page.keyboard.press("Escape");await page.click("[data-view=io]");await page.fill("#codeIn","BOFILTER:1,-1|1,0,4,0,0,3,3,0,0,255|1,0,4,0,0,4,0,0,0,255");await page.click("#load");await page.waitForTimeout(200);
  if(await page.isVisible("#loadYes"))await page.click("#loadYes");await page.waitForTimeout(300);
  await page.click("[data-view=edit]");await page.waitForTimeout(300);await page.click("#chkOrder");await page.waitForTimeout(400);
  ok(await page.$$eval(".chk-card .btn.gold",l=>l.length===1&&/Switch off rule #2/.test(l[0].textContent)),"rule check: a Sell under a beam is switched off, not moved up");
  ok(errors.length===0,"no script errors: "+errors.join(" | "));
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
/* Rule list: search inside the lists, names in the row, split rules as a group; "+ New Rule" lands above the Hide block and in view */
async function runRuleRows(){
  passBox().name="rule rows";
  const {browser,page,errors}=await openPage("on"),names=["Good affixes","Ash 1/2","Ash 2/2","Everything else"];
  const code="BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a=life+fire_res+cold_res+lightning_res+poison_res|1,0,0,0,0,2,6,0,0,255,3:b=ring_1+ring_2|1,0,0,0,0,2,6,0,0,255,3:b=amulet_1+amulet_2|1,0,4,0,0,0,0,0,0,255";
  await page.evaluate(([c,n])=>{localStorage.setItem("oathfilter4",c);localStorage.setItem("oathfilter-names",JSON.stringify({c,n}));},[code,names]);
  await page.reload();await page.waitForTimeout(700);await page.click("[data-view=edit]");await page.click('#ezMode [data-ezm="adv"]');await page.waitForTimeout(200);
  const codes=()=>page.evaluate(()=>localStorage.getItem("oathfilter4")),shown=()=>page.$$eval("#rows .rc:not([hidden]) .nb",x=>x.map(y=>y.textContent).join());
  eq(await page.locator("#rows .grph").count(),1,"split rules are one group");eq(await shown(),"#1,#4","a closed group hides its rules");
  ok(/2 rules/.test(await page.textContent("#rows .grph")),"the group says how many rules it holds");
  await page.click("#rows .grph");eq(await shown(),"#1,#2,#3,#4","the group opens");await page.click("#rows .grph");eq(await codes(),code,"opening a group changes nothing");
  ok(/any of/.test(await page.textContent("#rows .rlist"))&&/\+2 more/.test(await page.textContent("#rows .rlist")),"a row names the first affixes and counts the rest");
  await page.fill("#rq","poison resist");await page.waitForTimeout(150);eq(await shown(),"#1","the search finds an affix inside a list");ok(/poison/i.test(await page.textContent("#rows mark")),"and marks it");await page.fill("#rq","");
  await page.evaluate(()=>window.scrollTo(0,0));await newRule(page);await page.waitForTimeout(300);
  const at=await page.evaluate(()=>{const r=document.querySelector("#rows .rc.open"),b=r.getBoundingClientRect();return{n:r.querySelector(".nb").textContent,y:b.top,h:innerHeight,f:document.activeElement.id,on:r.querySelector(".sw").checked};});
  eq(at.n,"#4","a new rule lands above the closing Hide rule");ok(at.y>=0&&at.y<at.h/2,"it opens in view ("+Math.round(at.y)+"px)");eq(at.f,"f-type","the first condition has the focus");ok(!at.on,"without a condition it is off");
  await page.selectOption("#f-type","10");await page.waitForTimeout(150);ok(await page.isChecked("#f-on"),"the first condition switches it on");
  await icons(page,"rule rows");eq(errors.join(" | "),"","no script errors");await browser.close();
}
/* unchanged rows keep their node when a rule changes; a changed row, the order and the open editor stay right */
async function runRowReuse(){
  passBox().name="row reuse";
  const {browser,page,errors}=await openPage("on");await page.click("[data-view=edit]");await page.waitForTimeout(300);
  await page.evaluate(()=>{document.querySelectorAll("#rows .rc").forEach((r,i)=>{r.__n=i+1;});});
  await page.evaluate(()=>document.querySelectorAll("#rows .pickb")[1].click());await page.waitForTimeout(150);
  await page.evaluate(()=>{const b=[...document.querySelectorAll("#editor [data-set^='action,']")].find(x=>x.getAttribute("aria-pressed")!=="true"&&/action,[0-3]/.test(x.dataset.set));b.click();});await page.waitForTimeout(250);
  const r=await page.evaluate(()=>{const l=[...document.querySelectorAll("#rows .rc")];return {n:l.length,kept:l.filter((x,i)=>x.__n===i+1).length,nbs:l.map(x=>x.querySelector(".nb").textContent).join(),ed:document.querySelector("#edWrap").previousElementSibling===l[1]};});
  ok(r.kept>0&&r.kept<r.n,"unchanged rows keep their node, the changed one is new ("+r.kept+" of "+r.n+")");
  eq(r.nbs,Array.from({length:r.n},(_,i)=>"#"+(i+1)).join(),"rows stay in order");ok(r.ed,"the editor sits under its rule");
  if(await page.$("#rows [data-qcol]")){await page.click("#rows [data-qcol]");await page.waitForTimeout(100);
    const t=await page.evaluate(()=>{const c=document.querySelectorAll("#rows input[data-on]"),x=c[c.length-1],was=x.checked,id=x.dataset.on;x.click();return {was,now:document.querySelector('#rows input[data-on="'+id+'"]').checked,pal:!!document.querySelector("#rows .qpal")};});
    ok(t.was!==t.now&&!t.pal,"with the colour palette open, a click on a rule switch works at once and closes the palette");}
  eq(errors.join(" | "),"","no script errors");await browser.close();
}
/* coming back from the Discord sign-in: the page has to start completely and be signed in (only on the published address, so this pass serves the files there) */
async function runSignInReturn(){
  const AT="https://2m22.github.io/Oathfilter/",browser=await engine.launch();BROWSERS.add(browser);
  const page=await (await browser.newContext({viewport:{width:1400,height:1000}})).newPage(),errors=[],H={"access-control-allow-origin":"*","access-control-allow-headers":"*"};
  page.on("pageerror",e=>errors.push(String(e).slice(0,160)));
  await page.route("**/*",r=>{
    const u=r.request().url();
    if(u.startsWith("https://oathfilter-account.")){
      if(r.request().method()==="OPTIONS")return r.fulfill({status:204,headers:H});
      return r.fulfill({headers:H,json:/\/status$/.test(u)?{ready:true,community:true,history:true}:/\/auth\/token$/.test(u)?{token:"t",user:{id:"1",name:"Tester"}}:{items:[]}});}
    const f=path.join(ROOT,new URL(u).pathname.slice("/Oathfilter/".length));
    if(!u.startsWith(AT)||/version\.json/.test(u)||!fs.existsSync(f))return r.abort();
    return r.fulfill({body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||"application/octet-stream"});
  });
  await page.goto(AT+"privacy.html");await page.evaluate(()=>sessionStorage.setItem("oathfilter-account-pkce","v".repeat(43)));
  await page.goto(AT+"index.html#acct=code1");
  await page.waitForSelector("#accDlg[open] #accOut",{timeout:8000}).catch(()=>{});
  eq(await page.evaluate(()=>[performance.getEntriesByName("of:ready").length>0,(document.querySelector("#accOpen")||{}).textContent,!!document.querySelector("#accDlg[open] #accOut"),location.hash].join()),"true,My account,true,","after the Discord sign-in the page starts, is signed in and the one-time code is out of the address bar");
  eq(errors.join(" | "),"","no script errors");await browser.close();
}
/* Passes run side by side (each in its own browser): most of the time is spent waiting, so this cuts the run time.
   Default 4 at a time (about 45 s instead of about 2 min 20 s one after another); OF_SMOKE_JOBS=1 runs them one after another. Each pass keeps its own label for the FAIL lines. */
const PASSES=[["main",()=>run("main","on")],["row reuse",runRowReuse],["sign-in return",runSignInReturn],
  ["build link",runBuildz],["420px",runNarrow],["wizard",runWizard],["wizard guard",runWizardGuard],["wizard tools",runWizardTools],["over limit",runOverLimit],["loot view",runLoot],["rule rows",runRuleRows],["escape",runEscape],["hero",runHero],["rule list (normal)",()=>runRules("normal")],["rule list (none)",()=>runRules("none")],["rule check",()=>{passBox().name="rule check";return runCheck();}],["bug fixes",runFixes]];
const JOBS=Math.max(1,+process.env.OF_SMOKE_JOBS||4);
try{
  const queue=PASSES.slice(),t0=Date.now();
  await Promise.all(Array.from({length:Math.min(JOBS,queue.length)},async()=>{while(queue.length){const [name,fn]=queue.shift();await PASS.run({name},async()=>{try{await fn();}catch(e){ok(false,"pass crashed: "+String(e&&e.message||e).replace(/\s+/g," ").slice(0,320));}});}}));
  console.log("  time: "+((Date.now()-t0)/1000).toFixed(1)+" s with "+JOBS+" passes at a time");

}finally{await Promise.all([...BROWSERS].map(b=>b.close().catch(()=>{})));server.close();}
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed?1:0);
