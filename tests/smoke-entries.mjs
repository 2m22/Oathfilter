/* Browser tests: every special way into the page (Discord sign-in, share, module and build links, import), on the published address.
   Stricter than the other files: any console error, failed or unknown request and any crash report fails the pass. Run: node tests/ui-smoke.mjs entries */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import {ACCOUNT} from "../js/config.js";
import {withHash} from "../tools/csp-hash.mjs";
import {engine,ROOT,MIME,BROWSERS,passBox,ok,eq} from "./ui-lib.mjs";

const SITE="https://2m22.github.io/Oathfilter/",TEST=SITE+"test/",BUILD="abcdef1";
const CODE="BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a=life|1,13,0,0,0,3,0,0,0,255",OWN="BOFILTER:1,-1|1,16,3,6,0,2,0,0,0,255";
const HEAD={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"};
const plain=o=>"p"+Buffer.from(JSON.stringify(o)).toString("base64url");
const buildz=o=>zlib.deflateRawSync(JSON.stringify(o)).toString("base64url");

/* the answers of our services; an entry can replace them */
function service(name,method,p,reply){
  if(reply[name])return reply[name](method,p);
  if(name==="oathfilter-account")return {json:/\/status$/.test(p)?{ready:true,community:true,history:true}:/\/auth\/token$/.test(p)?{token:"t",user:{id:"1",name:"Tester"}}:{items:[]}};
  if(name==="oathfilter-public"&&p==="/count")return {status:204};
  return null;
}
/* opens an address like a player does. o: {at, own (a saved filter, in Advanced Mode), pkce, signedIn, reply, allow (console errors this entry has to cause), robot (stay recognisable as a test browser)}
   The page counts and reports crashes only for people, so this browser poses as one. Its beacons become plain requests: the route below answers
   those, but would not see a real beacon sent while the page closes, and that one would reach the live counter. */
async function enter(hash,o={}){
  const at=o.at||SITE,browser=await engine.launch();BROWSERS.add(browser);
  const page=await (await browser.newContext({viewport:{width:1400,height:1000}})).newPage(),errors=[],sent=[];
  await page.addInitScript(robot=>{if(!robot)Object.defineProperty(Navigator.prototype,"webdriver",{get:()=>false});
    navigator.sendBeacon=(u,body)=>{fetch(u,{method:"POST",body,mode:"no-cors"}).catch(()=>{});return true;};},!!o.robot);
  const bad=t=>{if(!(o.allow&&o.allow.test(t)))errors.push(t.replace(/\s+/g," ").slice(0,200));};
  page.on("pageerror",e=>bad("script error: "+e));
  page.on("console",m=>{if(m.type()==="error")bad("console: "+m.text()+" "+(m.location().url||""));});
  await page.route("**/*",async r=>{
    const q=r.request(),u=new URL(q.url()),name=(/^([\w-]+?)(-test)?\.mathiesjng\.workers\.dev$/.exec(u.hostname)||[])[1];
    if(name){
      if(name==="oathfilter-public")sent.push(u.pathname+" "+q.postData());
      if(name==="oathfilter-public"&&u.pathname==="/error"){bad("crash report: "+q.postData());return r.fulfill({status:204,headers:HEAD});}
      if(q.method()==="OPTIONS")return r.fulfill({status:204,headers:HEAD});
      const a=await service(name,q.method(),u.pathname,o.reply||{});if(a)return r.fulfill({...a,headers:HEAD});
    }else if(u.hostname==="static.cloudflareinsights.com")return r.fulfill({body:"",contentType:"text/javascript",headers:HEAD}); /* visitor count */
    else if(q.url().startsWith(at)){
      const rel=decodeURIComponent(u.pathname.slice(new URL(at).pathname.length))||"index.html",f=path.join(ROOT,rel);
      if(rel==="version.json")return r.fulfill({json:{version:BUILD}});
      if(rel==="empty.html")return r.fulfill({body:"<!DOCTYPE html><title>x</title>",contentType:"text/html"});
      if(fs.existsSync(f)){let body=fs.readFileSync(f);if(rel==="index.html")body=withHash(String(body).replaceAll("__BUILD__",BUILD)); /* as the deploy writes it */
        return r.fulfill({body,contentType:MIME[path.extname(f)]||"application/octet-stream"});}
    }
    bad("unknown request: "+q.method()+" "+q.url());return r.abort();
  });
  /* what the browser already holds from an earlier visit */
  await page.goto(at+"empty.html");
  await page.evaluate(([own,pkce,session])=>{if(own){localStorage.setItem("oathfilter4",own);localStorage.setItem("oathfilter-easy",'{"m":"adv"}');}if(pkce)sessionStorage.setItem("oathfilter-account-pkce","v".repeat(43));if(session)localStorage.setItem(...session);},[o.own,o.pkce,o.signedIn&&[ACCOUNT.key,JSON.stringify({token:"t",user:{id:"1",name:"Tester"}})]]);
  await page.goto(at+"index.html"+hash);
  return {page,errors,sent,
    see:(sel,msg)=>page.waitForSelector(sel,{timeout:8000}).then(()=>ok(true,msg),()=>ok(false,msg)),
    title:async want=>{await page.waitForFunction(t=>document.getElementById("shrT").textContent===t,want,{timeout:8000}).catch(()=>{});
      eq(await page.evaluate(()=>{const t=document.getElementById("shrT");return t.offsetParent||t.getClientRects().length?t.textContent:"no dialog";}),want,"the right dialog opens");},
    rules:()=>page.evaluate(()=>(localStorage.getItem("oathfilter4")||"").split("|").length-1),
    /* the page behind the entry works: it started completely and every tab opens */
    end:async()=>{
      await page.waitForFunction(()=>performance.getEntriesByName("of:ready").length>0,null,{timeout:8000}).catch(()=>{});
      ok(await page.evaluate(()=>performance.getEntriesByName("of:ready").length>0),"the page started completely");
      await page.evaluate(()=>{document.querySelectorAll("dialog[open]").forEach(d=>d.close());const no=document.getElementById("shrNo");if(no&&no.getClientRects().length)no.click();});
      const shut=[];for(const v of ["edit","modules","io","info","start"])if(!(await page.evaluate(v=>{document.getElementById("t-"+v).click();return !document.getElementById("p-"+v).hidden;},v)))shut.push(v);
      eq(shut.join(),"","every tab opens");
      await page.waitForTimeout(300);eq(errors.join(" | "),"","no error of any kind");await browser.close();}
  };
}

/* the page has to start completely and be signed in, and the one-time code must not stay in the address bar */
async function runSignInReturn(){
  for(const at of [SITE,TEST]){
    passBox().name="sign-in return"+(at===TEST?" (test page)":"");
    const e=await enter("#acct=code1",{at,own:OWN,pkce:true});
    await e.see("#accDlg[open] #accOut","the account opens signed in");
    eq(await e.page.evaluate(()=>document.querySelector("#accOpen").textContent+"|"+location.hash),"My account|","signed in, the one-time code is out of the address bar");
    eq(await e.rules(),1,"the filter of this browser is unchanged");await e.end();
  }
  for(const [name,hash,pkce] of [["cancelled","#acct_error=denied",true],["in another tab","#acct=code1",false]]){
    passBox().name="sign-in "+name;
    const e=await enter(hash,{own:OWN,pkce});
    await e.page.waitForFunction(()=>/Sign-in did not finish/.test(document.body.innerText),null,{timeout:8000}).then(()=>ok(true,"says so"),()=>ok(false,"says that the sign-in did not finish"));
    eq(await e.page.evaluate(()=>document.querySelector("#accOpen").textContent+"|"+location.hash),"Sign in|","not signed in, the address bar is clean");await e.end();
  }
}
const share=data=>({"oathfilter-share":(m,p)=>m==="GET"&&p==="/s/abc123"?data:null});
const SHARED={json:{bofilter:CODE,filterName:"Linked filter",authorName:"",ruleNames:["Life","Gold"],views:3}};
async function runShareLink(){
  for(const [name,o] of [["first visit",{}],["own filter",{own:OWN}],["test page",{at:TEST,own:OWN}]]){
    passBox().name="share link, "+name;
    const e=await enter("#f=abc123",{...o,reply:share(SHARED)});
    await e.title("Open this shared filter?");ok(/Linked filter/.test(await e.page.textContent(".shbox[aria-labelledby=shrT]")),"the preview names the filter");
    const before=await e.rules();await e.page.waitForTimeout(200);eq(await e.rules(),before,"nothing changes before the choice");
    await e.page.click("#shrLoad");await e.page.waitForTimeout(300);
    eq(await e.rules(),2,"Replace my filter loads the shared rules");eq(await e.page.evaluate(()=>location.hash),"","the link is out of the address bar");await e.end();
  }
  passBox().name="share link, unknown";
  const e=await enter("#f=abc123",{own:OWN,reply:share({status:404,json:{}}),allow:/status of 404/});
  await e.title("Share link not found");eq(await e.rules(),1,"the own filter stays");await e.end();
}
/* the database behind the links sometimes needs 5 to 12 seconds: wait for it, both when a link is opened and when one is made */
async function runSlowService(){
  passBox().name="share link, slow service";
  const late=a=>new Promise(r=>setTimeout(()=>r(a),10000));
  const o=await enter("#f=abc123",{own:OWN,reply:share(late(SHARED))});
  const e=await enter("",{own:OWN,reply:{"oathfilter-share":m=>m==="POST"?late({json:{id:"slow123",key:"k".repeat(40)}}):null}});
  await e.page.waitForFunction(()=>performance.getEntriesByName("of:ready").length>0);
  await e.page.click("#t-edit");await e.page.click("#shMake");
  await e.page.waitForFunction(()=>document.querySelector("#shUrl").value,null,{timeout:15000}).catch(()=>{});
  ok(/\/v\/slow123$/.test(await e.page.inputValue("#shUrl")),"making a link waits for a slow answer instead of giving an offline link");await e.end();
  await o.title("Open this shared filter?");await o.end();
}
/* links without the service: the filter is inside the address; "&m" marks a module */
async function runOfflineLinks(){
  passBox().name="offline link";
  let e=await enter("#s="+plain({v:1,c:CODE,n:["Life","Gold"]}),{own:OWN});
  await e.title("Open this shared filter?");await e.page.click("#shrLoad");await e.page.waitForTimeout(300);eq(await e.rules(),2,"the rules are loaded");await e.end();
  passBox().name="module link";
  e=await enter("#s="+plain({v:1,c:CODE,n:["Life","Gold"]})+"&m",{own:OWN});
  await e.title("Open this shared module?");await e.page.click("#shrSave");
  eq(await e.page.evaluate(()=>JSON.parse(localStorage.getItem("oathfilter-modules")||"[]").length),1,"Save as module keeps it in the list");eq(await e.rules(),1,"saving leaves the filter alone");
  await e.page.click("#shrIns");await e.page.waitForTimeout(400);eq(await e.rules(),3,"Insert adds the rules to the filter");await e.end();
  passBox().name="broken link";
  e=await enter("#s=pAAAA",{own:OWN});await e.title("Share link cannot be opened");eq(await e.rules(),1,"the own filter stays");
  /* a second link pasted into the open page */
  await e.page.evaluate(h=>{location.hash=h;},"#s="+plain({v:1,c:CODE,n:[]}));await e.title("Open this shared filter?");await e.end();
}
/* the service takes codes up to SHARE.codeMax: a longer filter gets an offline link that says why, and the service is not asked */
async function runLongShare(){
  passBox().name="share link, very long filter";
  const rule="|1,0,4,0,0,2,0,0,0,255,3:a=life+fire_res+cold_res+cast_speed+life_pct_ng+phys_inc_local;n=2;t=1;na=minion_life+minion_dmg;i=1-100",own="BOFILTER:1,-1"+rule.repeat(190);let posts=0;
  const e=await enter("",{own,reply:{"oathfilter-share":m=>{if(m==="POST")posts++;return null;}}});
  await e.page.waitForFunction(()=>performance.getEntriesByName("of:ready").length>0);
  await e.page.click("#t-edit");await e.page.click("#shMake");
  await e.page.waitForFunction(()=>document.querySelector("#shUrl").value,null,{timeout:8000}).catch(()=>{});
  ok(/#s=/.test(await e.page.inputValue("#shUrl")),"a very long filter gets an offline link");
  ok(/too long for a short link/.test(await e.page.textContent("#shMsg")),"the message names the length, not the service");
  eq(posts,0,"the service is not asked");
  const pack=(await e.page.inputValue("#shUrl")).split("#s=")[1],raw=Buffer.from(pack.slice(1),"base64url");
  eq(Object.keys(JSON.parse(String(pack[0]==="z"?zlib.inflateRawSync(raw):raw))).sort().join(),"c,d,n,sv,v","an offline link holds the filter and its rule names, nothing else");await e.end();
  passBox().name="share link, page opened with an address part";
  const q=await enter("?x=1)(2",{own:OWN,reply:{"oathfilter-share":()=>({status:503,json:{}})},allow:/status of 503/});
  await q.page.waitForFunction(()=>performance.getEntriesByName("of:ready").length>0);
  await q.page.click("#t-edit");await q.page.click("#shMake");await q.page.waitForFunction(()=>document.querySelector("#shUrl").value,null,{timeout:8000}).catch(()=>{});
  const made=await q.page.inputValue("#shUrl");ok(/#s=/.test(made)&&!/\?/.test(made),"the made link is the plain address of the page ("+made.slice(0,90)+")");await q.end();
}
async function runImportEntry(){
  const bd={v:1,name:"Linked build",level:90,items:[{slot:"MainHand",rarity:"Rare",base:"bow_9",item_level:84,affixes:[{id:"phys_inc_local",tier:1}]}]};
  passBox().name="build link, advanced";
  let e=await enter("#buildz="+buildz(bd),{own:OWN});
  await e.title("Import this build?");await e.page.click("#shrLoad");await e.page.waitForTimeout(400);ok(await e.rules()>1,"the build becomes rules");await e.end();
  passBox().name="build link, first visit";
  e=await enter("#buildz="+buildz(bd));
  await e.title("Use this build in Quick Setup?");await e.page.click("#bzApply");await e.page.waitForTimeout(400);ok(!(await e.page.isVisible("#bzApply")),"Apply closes the dialog");ok(await e.rules()>1,"Apply writes the filter");await e.end();
  passBox().name="build link, Enter still held";
  e=await enter("",{own:OWN});await e.page.waitForFunction(()=>performance.getEntriesByName("of:ready").length>0);
  await e.page.evaluate(()=>document.getElementById("bzOpen").click());await e.page.fill("#bzIn","https://example.test/#buildz="+buildz(bd));
  await e.page.keyboard.down("Enter");await e.title("Import this build?");await e.page.focus("#shrLoad");
  for(let i=0;i<3;i++)await e.page.keyboard.down("Enter");await e.page.waitForTimeout(300);
  eq(await e.rules(),1,"a held key does not press the next button");await e.page.keyboard.up("Enter");await e.end();
  passBox().name="import filter";
  e=await enter("",{own:OWN});await e.page.waitForFunction(()=>performance.getEntriesByName("of:ready").length>0);
  await e.page.click("#t-io");await e.page.fill("#codeIn",CODE);await e.page.click("#load");await e.page.waitForTimeout(300);if(await e.page.isVisible("#loadYes"))await e.page.click("#loadYes");await e.page.waitForTimeout(300);
  eq(await e.rules(),2,"the pasted filter is loaded");await e.end();
}
/* usage counters and crash reports: sent for a player, never for a test browser */
async function runCounters(){
  for(const robot of [false,true]){
    passBox().name="counters, "+(robot?"test browser":"player");
    const e=await enter("",{own:OWN,robot,reply:{"oathfilter-public":()=>({status:204})}});
    await e.page.waitForFunction(()=>performance.getEntriesByName("of:ready").length>0);
    await e.page.evaluate(()=>{dispatchEvent(new PageTransitionEvent("pagehide"));});await e.page.waitForTimeout(300);
    eq(e.sent.filter(x=>/^\/count \{"c":\{.*"lang:en":1/.test(x)).length,robot?0:1,robot?"nothing is counted":"the visit is counted once");
    if(robot)eq(e.sent.length,0,"nothing at all is sent");
    await e.end();
  }
}
/* a rule name that looks like a link: the page says so and names it, the service is not asked */
async function runCommunityLink(){
  passBox().name="community, rule name like a link";let posts=0;
  const e=await enter("#s="+plain({v:1,c:CODE,n:["Life","For build.me"]})+"&m",{own:OWN,signedIn:true,reply:{"oathfilter-account":(m,p)=>{
    if(p==="/community/submit")posts++;
    return {json:/\/status$/.test(p)?{ready:true,community:true,history:true}:p==="/community"?{modules:[]}:{items:[]}};}}});
  await e.title("Open this shared module?");await e.page.click("#shrSave");await e.page.evaluate(()=>document.getElementById("shrNo").click());
  await e.page.click("#t-modules");await e.page.click("#p-modules .mx-cat:has-text('Community')");
  await e.page.click("#comDlg button:has-text('Submit to Community')");
  eq(await e.page.textContent("#comDlg .acc-msg"),"Links are not allowed in names, descriptions or tags. “For build.me”","says what is wrong and where");
  eq(posts,0,"the service is not asked");await e.end();
}
export const PASSES=[["counters",runCounters],["community module",runCommunityLink],["sign-in return",runSignInReturn],["share link",runShareLink],["slow share service",runSlowService,15],["offline links",runOfflineLinks],["very long share link",runLongShare],["import entry",runImportEntry]];
