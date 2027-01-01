/* Visual check: does any view of the page look different from its approved look?
     node tests/visual.mjs                        compare (OF_BROWSER, OF_PLAYWRIGHT as in ui-smoke.mjs)
     node tests/visual.mjs --accept "why"         compare and approve every view that changed (adds a line to visual-approved.md; commit it)
     node tests/visual.mjs --ref origin/main      compare with another state instead of the approved one
   No pictures are stored: the approved look of a view is the commit that last named it in tests/visual-approved.md.
   That commit and the working tree are both rendered here, in the same browser, so fonts and systems cannot differ.
   The old code runs with today's data/, so a game patch alone is not a change of the look.
     --only start,rules                           only these views, for a quick look while building
     OF_VISUAL_KEEP=1                             also keep the pictures of unchanged views
   Not covered: hover states, running animations (they are frozen), phones, Firefox.
   Result: before / after / diff pictures of changed views in tools/.qa/visual/, index.html shows them side by side.
   Exit code 0 = same look (or approved now), 1 = changed or broken, 2 = Playwright is not installed (nothing was checked). */
import fs from "node:fs";
import path from "node:path";
import {execFileSync} from "node:child_process";
import {fileURLToPath,pathToFileURL} from "node:url";

let engine;
try{const m=await import(process.env.OF_PLAYWRIGHT?pathToFileURL(process.env.OF_PLAYWRIGHT).href:"playwright");const n=process.env.OF_BROWSER||"chromium";engine=m[n]||m.default[n];}
catch(e){console.error("SKIPPED: Playwright is not installed (npm i -D playwright && npx playwright install chromium).");process.exit(2);}

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const LIST="tests/visual-approved.md",OUT=path.join(ROOT,"tools",".qa","visual");
const arg=n=>{const i=process.argv.indexOf(n);return i<0?null:process.argv[i+1]||"";};
const WHY=arg("--accept"),REF=arg("--ref");
if(WHY!==null&&(!WHY.trim()||WHY.startsWith("--")||REF!==null)){console.error('Say why: node tests/visual.mjs --accept "new icon on the Share button" (not together with --ref)');process.exit(1);}

/* ---- the views: name -> steps from a fresh visit. Each one runs in its own page. ---- */
const click=(p,...sels)=>sels.reduce((a,s)=>a.then(()=>p.click(s)).then(()=>p.waitForTimeout(150)),Promise.resolve());
const edit="[data-view=edit]",next='#wizNav [data-wiz="next"]',skip='#wizNav [data-wiz="skip"]';
const adv=async p=>{await click(p,edit,next,next,next,skip,'#ezMode [data-ezm="adv"]');};
const VIEWS={
  start:p=>click(p,"#t-start"),
  "wizard-1":p=>click(p,edit),
  "wizard-2":p=>click(p,edit,next),
  "wizard-3":p=>click(p,edit,next,next),
  "wizard-4":p=>click(p,edit,next,next,next),
  "wizard-5":p=>click(p,edit,next,next,next,next),
  easy:p=>click(p,edit,skip),
  loot:async p=>{await adv(p);await click(p,'#ezMode [data-ezm="loot"]');},
  rules:adv,
  "rule-editor":async p=>{await adv(p);await click(p,"#rows .pickb");},
  "new-rule":async p=>{await adv(p);await click(p,"#newRule");},
  "drop-test":async p=>{await adv(p);await click(p,"#dtFold>summary");await p.evaluate(()=>window.__seed());await click(p,"button:has-text('Drop 25')");},
  modules:async p=>{await adv(p);await click(p,"[data-view=modules]");},
  "module-open":async p=>{await adv(p);await click(p,"[data-view=modules]",'.lc[data-md="c:reds"] .lc-open');},
  "import-export":async p=>{await adv(p);await click(p,"[data-view=io]");},
  share:async p=>{await adv(p);await click(p,"#shMake");},
  account:async p=>{await adv(p);await click(p,"#accOpen");},
  guide:async p=>{await adv(p);await click(p,"[data-view=info]");},
  about:async p=>{await adv(p);await click(p,"[data-view=about]");},
  privacy:async p=>{await p.goto(new URL("privacy.html",p.url()).href);}
};
const ONLY=arg("--only"),NAMES=Object.keys(VIEWS).filter(v=>!ONLY||ONLY.split(",").includes(v));

/* ---- which commit holds the approved look of each view ---- */
const git=(...a)=>execFileSync("git",a,{cwd:ROOT,maxBuffer:1<<28,stdio:["ignore","pipe","pipe"]});
const HERE=path.join(ROOT,LIST);
const names=line=>{const m=/^- \d{4}-\d\d-\d\d \[([^\]]*)\]/.exec(line);return m?m[1].split(",").map(s=>s.trim()):[];};
const lines=s=>s.split("\n").filter(l=>l.startsWith("- "));
let committed="";try{committed=git("show","HEAD:"+LIST).toString();}catch{/* not committed yet */}
const fresh=new Set(lines(fs.existsSync(HERE)?fs.readFileSync(HERE,"utf8"):"").filter(l=>!lines(committed).includes(l)).flatMap(names));
const approvedIn=v=>REF!==null?git("rev-parse","--verify",REF+"^{commit}").toString().trim()
  :git("log","-1","--format=%H","-G","^- [0-9-]+ \\[([^]]*, *)?"+v+"( *,[^]]*)?\\]","--",LIST).toString().trim();
if(git("rev-parse","--is-shallow-repository").toString().trim()==="true"){console.error("The git history is cut off (shallow clone): git fetch --unshallow (in CI: fetch-depth: 0)");process.exit(1);}

/* ---- serve a tree; an old one gets today's data/ and, for pictures new in that data, today's files ---- */
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
const MIME={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg",".ico":"image/x-icon",".woff2":"font/woff2"};
/* the live address, but every request is answered or stopped here, nothing reaches the network: some parts only show there, and it appears in share links */
const BASE="https://2m22.github.io/Oathfilter/";
function serve(dir){
  /* the patch number in the texts comes from the data, not from the look */
  const build=(/DATA_BUILD=Object\.freeze\(\{build:(\d+)/.exec(fs.readFileSync(path.join(dir,"js","config.js"),"utf8"))||[])[1];
  return route=>{
    const u=route.request().url();
    if(u.startsWith("data:"))return route.continue();
    /* the account service says it is there, so the page shows "Sign in" and the community like for a player; nothing else leaves this test */
    if(/^https:.*\/status$/.test(u))return route.fulfill({json:{ready:true,community:true},headers:{"access-control-allow-origin":"*"}});
    if(!u.startsWith(BASE)||/version\.json|CHANGELOG\.md/.test(u))return route.abort();
    const rel=decodeURIComponent(new URL(u).pathname).slice(new URL(BASE).pathname.length);
    let f=path.join(rel.startsWith("data/")?ROOT:dir,rel);
    if(!fs.existsSync(f)&&rel.startsWith("img/"))f=path.join(ROOT,rel);
    if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return route.fulfill({status:404,body:""});
    let b=fs.readFileSync(f);
    if(build&&/\.html$|config\.js$/.test(f))b=b.toString().replace(new RegExp("(patch |build:|apiChecked:)"+build+"\\b","gi"),"$1999");
    return route.fulfill({body:b,contentType:MIME[path.extname(f)]||"application/octet-stream"});
  };
}
const trees=new Map();
const tree=sha=>{if(!trees.has(sha)){
  const d=path.join(OUT,".ref-"+sha.slice(0,10));fs.mkdirSync(d);
  execFileSync("tar",["-x","-C",d],{input:git("archive","--format=tar",sha)});
  trees.set(sha,serve(d));}
  return trees.get(sha);};

/* ---- one picture: fixed clock, fixed dice, no network, animations at their end ---- */
const browser=await engine.launch();
async function shot(site,view){
  const ctx=await browser.newContext({viewport:{width:1400,height:1000},locale:"en-US",timezoneId:"UTC",colorScheme:"dark"});
  try{
    const page=await ctx.newPage();
    page.setDefaultTimeout(8000);
    await page.addInitScript(()=>{const D=Date,at=D.UTC(2027,0,1,12);window.Date=class extends D{constructor(...a){super(...(a.length?a:[at]));}static now(){return at;}};
      let s;window.__seed=()=>{s=12345;};window.__seed();
      Math.random=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};});
    await page.route("**/*",site);
    await page.goto(BASE+"index.html");
    await page.waitForFunction(()=>performance.getEntriesByName("of:ready").length>0);
    await page.waitForTimeout(300);
    await VIEWS[view](page);
    await page.mouse.move(0,0);
    await page.evaluate(async()=>{window.scrollTo(0,0);if(document.activeElement)document.activeElement.blur();
      await document.fonts.ready;
      await Promise.all([...document.images].map(i=>{i.loading="eager";return i.decode().catch(()=>{});}));});
    await page.waitForTimeout(700);
    return await page.screenshot({fullPage:true,animations:"disabled",caret:"hide"});
  }finally{await ctx.close();}
}

/* ---- compare two pictures in the browser (no image library needed) ---- */
const TOL=12; /* per colour channel: below this nobody sees it */
let cmpPage;
const compare=async(a,b)=>{
  if(a.equals(b))return {px:0};
  return cmpPage.evaluate(async([a,b,TOL])=>{
    const load=async s=>{const i=new Image();i.src="data:image/png;base64,"+s;await i.decode();return i;};
    const [A,B]=await Promise.all([load(a),load(b)]),w=Math.max(A.width,B.width),h=Math.max(A.height,B.height);
    const px=i=>{const c=new OffscreenCanvas(w,h),g=c.getContext("2d",{willReadFrequently:true});g.fillStyle="#f0f";g.fillRect(0,0,w,h);g.drawImage(i,0,0);return g.getImageData(0,0,w,h);};
    const p=px(A),q=px(B),x=p.data,y=q.data;let n=0,x0=w,y0=h,x1=0,y1=0;
    for(let k=0;k<x.length;k+=4){
      if(Math.abs(x[k]-y[k])>TOL||Math.abs(x[k+1]-y[k+1])>TOL||Math.abs(x[k+2]-y[k+2])>TOL){
        n++;const i=k/4,cx=i%w,cy=(i-cx)/w;if(cx<x0)x0=cx;if(cx>x1)x1=cx;if(cy<y0)y0=cy;if(cy>y1)y1=cy;
        y[k]=255;y[k+1]=0;y[k+2]=80;
      }else{y[k]=y[k]*.25;y[k+1]=y[k+1]*.25;y[k+2]=y[k+2]*.25;}
    }
    if(!n)return {px:0};
    const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").putImageData(q,0,0);
    return {px:n,box:`x ${x0}-${x1}, y ${y0}-${y1}`,size:A.width===B.width&&A.height===B.height?"":`, height ${A.height} -> ${B.height}`,diff:c.toDataURL("image/png").split(",")[1]};
  },[a.toString("base64"),b.toString("base64"),TOL]);
};

/* ---- run ---- */
const now=serve(ROOT),results={};
async function check(view){
  if(fresh.has(view)){results[view]={state:"ok",info:"approved in this change"};return;}
  const sha=approvedIn(view);
  let after,before;
  try{after=await shot(now,view);}catch(e){results[view]={state:"broken",info:"cannot be opened: "+String(e.message).split("\n")[0]};return;}
  const save=(n,b)=>fs.writeFileSync(path.join(OUT,`${view}-${n}.png`),b);
  if(!sha){save("after",after);results[view]={state:"changed",info:"new view, no approved look yet"};return;}
  try{before=await shot(tree(sha),view);}catch(e){save("after",after);results[view]={state:"changed",info:`the approved state ${sha.slice(0,8)} has no such view or cannot open it`};return;}
  const d=await compare(before,after);
  if(process.env.OF_VISUAL_KEEP)save("after",after);
  if(!d.px){results[view]={state:"ok",info:""};return;}
  save("before",before);save("after",after);save("diff",Buffer.from(d.diff,"base64"));
  results[view]={state:"changed",info:`${d.px} pixels differ from ${sha.slice(0,8)} (${d.box}${d.size})`};
}
try{
  cmpPage=await browser.newPage();
  const todo=[...NAMES],jobs=Math.max(1,+process.env.OF_VISUAL_JOBS||4);
  await Promise.all(Array.from({length:jobs},async()=>{for(let v;(v=todo.shift());)await check(v);}));
}finally{await browser.close();fs.readdirSync(OUT).filter(f=>f.startsWith(".ref-")).forEach(f=>fs.rmSync(path.join(OUT,f),{recursive:true,force:true}));}

/* ---- report ---- */
const of=s=>NAMES.filter(v=>results[v].state===s),changed=of("changed"),broken=of("broken");
for(const v of [...broken,...changed])console.log(`${results[v].state.toUpperCase().padEnd(7)}  ${v}: ${results[v].info}`);
if(changed.length){
  const pic=(v,n)=>fs.existsSync(path.join(OUT,`${v}-${n}.png`))?`<figure><figcaption>${n}</figcaption><a href="${v}-${n}.png"><img src="${v}-${n}.png"></a></figure>`:"";
  fs.writeFileSync(path.join(OUT,"index.html"),`<!doctype html><meta charset="utf-8"><title>Visual check</title><style>body{background:#111;color:#ddd;font:15px sans-serif}section{display:flex;gap:12px}figure{flex:1;margin:0}img{width:100%}</style>`
    +changed.map(v=>`<h2>${v}</h2><p>${results[v].info.replace(/</g,"&lt;")}</p><section>${["before","after","diff"].map(n=>pic(v,n)).join("")}</section>`).join(""));
  if(WHY!==null){
    fs.appendFileSync(HERE,`- ${new Date().toISOString().slice(0,10)} [${changed.join(", ")}] ${WHY.trim().replace(/\s+/g," ")}\n`);
    console.log(`Approved ${changed.length} view(s). Look at tools/.qa/visual/index.html, then commit ${LIST} together with the change.`);
  }else console.log(`Pictures: tools/.qa/visual/index.html. Wanted? node tests/visual.mjs --accept "why"`);
}
const bad=broken.length+(WHY===null?changed.length:0);
console.log(`${NAMES.length-changed.length-broken.length} of ${NAMES.length} views passed, ${changed.length} changed, ${broken.length} broken`);
process.exitCode=bad?1:0;
