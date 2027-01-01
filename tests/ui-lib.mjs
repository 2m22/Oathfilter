/* Shared by all tests/smoke-*.mjs: browser, local server, checks, opening a page, small helpers. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {AsyncLocalStorage} from "node:async_hooks";
import {fileURLToPath,pathToFileURL} from "node:url";
import {withHash} from "../tools/csp-hash.mjs";

const NAME=process.env.OF_BROWSER||"chromium";
export let engine;
try{const m=await import(process.env.OF_PLAYWRIGHT?pathToFileURL(process.env.OF_PLAYWRIGHT).href:"playwright");engine=m[NAME]||m.default[NAME];}
catch(e){console.error("SKIPPED: Playwright is not installed (npm i -D playwright && npx playwright install chromium).");process.exit(2);}

export const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
export const MIME={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".json":"application/json",".svg":"image/svg+xml",".png":"image/png",".ico":"image/x-icon"};
export const server=http.createServer((req,res)=>{
  const p=path.join(ROOT,decodeURIComponent(req.url.split("?")[0]).replace(/\/$/,"/index.html"));
  if(!p.startsWith(ROOT)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){res.writeHead(404);res.end();return;}
  res.writeHead(200,{"Content-Type":MIME[path.extname(p)]||"application/octet-stream"});
  if(p===path.join(ROOT,"index.html"))res.end(withHash(fs.readFileSync(p,"utf8"))); /* the script rules of the live page */
  else fs.createReadStream(p).pipe(res);
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
export const BASE="http://127.0.0.1:"+server.address().port+"/index.html";

export const PASS=new AsyncLocalStorage();
export const result={failed:0,passed:0};
/* the current pass name: each pass runs inside PASS.run({name}) and may rename itself (passBox().name=...); read by ok() */
export const passBox=()=>PASS.getStore()||{name:""};
export const ok=(c,msg)=>{if(c){result.passed++;}else{result.failed++;console.error(`FAIL [${passBox().name}]: ${msg}`);}};

export const eq=(a,b,msg)=>ok(a===b,msg+" (got "+String(a).slice(0,120)+", want "+String(b).slice(0,120)+")");

const localFile=n=>process.env[n]&&fs.existsSync(process.env[n])?fs.readFileSync(process.env[n],"utf8"):null;

const ICON_STATE=()=>({
  placeholders:document.querySelectorAll("i[data-lucide]").length,
  emptyIcons:[...document.querySelectorAll("svg.li")].filter(s=>!s.children.length).length,
  tinyIcons:[...document.querySelectorAll("svg.li")].filter(s=>{const r=s.getBoundingClientRect();return r.width&&(r.width<8||r.height<8);}).length,
  glyphs:/[▸▾↑↓▶]/.test(document.body.innerText),
  chevrons:document.querySelectorAll(".fold-chev").length
});
export const ROT=sel=>{const e=document.querySelector(sel);return e?getComputedStyle(e).transform:"missing";};
export const ROTATED="matrix(0, 1, -1, 0, 0, 0)"; /* 90 degrees */

export async function icons(page,label){
  await page.waitForTimeout(150);
  const s=await page.evaluate(ICON_STATE);
  ok(s.placeholders===0,`${label}: ${s.placeholders} icon placeholder(s) left`);
  ok(s.emptyIcons===0,`${label}: ${s.emptyIcons} empty icon(s)`);
  ok(s.tinyIcons===0,`${label}: ${s.tinyIcons} icon(s) smaller than 8px`);
  ok(!s.glyphs,`${label}: text arrow glyph in the page`);
  return s;
}

/* every browser a pass opens; closed at the end even when a pass crashed */
export const BROWSERS=new Set();
export async function openPage(mode,width=1400,init){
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
export const box=(page,sel)=>page.$eval(sel,e=>{const r=e.getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height};});

export const addCond=async(page,...ks)=>{for(const k of ks){const b=await page.$(`#editor [data-cadd="${k}"]`);if(b){await b.click();await page.waitForTimeout(100);}}};
export const newRule=async(page,sel="#newRule",tile="blank")=>{await page.click(sel);await page.click(`#newDlg [data-tile="${tile}"]`);await page.waitForTimeout(150);};
