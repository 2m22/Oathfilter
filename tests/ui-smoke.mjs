/* Browser tests (Chromium or Firefox).
     node tests/ui-smoke.mjs                  all areas (OF_BROWSER=firefox runs them in Firefox; default chromium)
     node tests/ui-smoke.mjs links entries    only tests/smoke-links.mjs and tests/smoke-entries.mjs
   One file per area: tests/smoke-<area>.mjs exports PASSES=[[name, function, seconds if long], ...]. New files are found on their own, there is no list to edit.
   Needs Playwright (the logic tests in tests/run.mjs do not):  npm i -D playwright && npx playwright install chromium
   Exit code 0 = all checks passed, 1 = a check failed, 2 = Playwright is not installed (nothing was checked).
   The libraries come from vendor/ (self-hosted). Optional: OF_VUE_FILE=/path/vue.runtime.esm-browser.prod.js
   use other copies instead. If Playwright is installed outside the project, OF_PLAYWRIGHT=/path/to/playwright/index.js.
   Passes run side by side in separate browsers: most of the time is spent waiting. OF_SMOKE_JOBS, default 4; 1 = one after another.
   Every pass checks for script errors; most also for icon placeholders, empty icons and leftover text arrows. */
import {readdirSync} from "node:fs";
import {BROWSERS,PASS,ok,result,server} from "./ui-lib.mjs";

const all=readdirSync(new URL(".",import.meta.url)).map(f=>/^smoke-(.+)\.mjs$/.exec(f)?.[1]).filter(Boolean).sort();
const want=process.argv.slice(2),bad=want.filter(a=>!all.includes(a));
if(bad.length||!all.length){console.error(`FAIL: no such area: ${bad.join(", ")}\nAreas: ${all.join(", ")}`);process.exit(1);}
const JOBS=Math.max(1,+process.env.OF_SMOKE_JOBS||4),queue=[],took=[];
for(const a of want.length?all.filter(x=>want.includes(x)):all){
  const {PASSES}=await import(`./smoke-${a}.mjs`);ok(PASSES?.length>0,`tests/smoke-${a}.mjs has passes`);
  for(const [name,fn,sec=0] of PASSES||[])queue.push({name,fn,a,sec});
}
queue.sort((a,b)=>b.sec-a.sec); /* long ones first, so none is left alone at the end */
try{
  const t0=Date.now();
  await Promise.all(Array.from({length:Math.min(JOBS,queue.length)},async()=>{while(queue.length){const {name,fn,a}=queue.shift(),t=Date.now(),n=result.passed+result.failed;
    await PASS.run({name},async()=>{try{await fn();}catch(e){ok(false,`pass crashed (tests/smoke-${a}.mjs): `+String(e&&e.message||e).replace(/\s+/g," ").slice(0,320));}});
    if(result.passed+result.failed===n)ok(false,`${name}: no checks ran`);took.push([name,(Date.now()-t)/1000]);}}));
  console.log("  time: "+((Date.now()-t0)/1000).toFixed(1)+" s with "+JOBS+" passes at a time; longest: "+took.sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x[0]+" "+x[1].toFixed(0)+" s").join(", "));
}finally{await Promise.all([...BROWSERS].map(b=>b.close().catch(()=>{})));server.close();}
console.log(`${result.passed} passed, ${result.failed} failed`);
process.exit(result.failed?1:0);
