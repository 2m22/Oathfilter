/* Shared by all tests/logic-*.mjs: ok / eq, fixed random numbers, and the result line when the file ends. */
import {readFileSync,readdirSync} from "node:fs";
/* the source of the whole page: js/app.js and every part it starts (js/*-ui.js and the helpers they share) */
export const PAGE=["app","page-prep","page-state","page-flow","dom","texts","history","rule-text","rule-look","share-code"].map(n=>n+".js")
  .concat(readdirSync(new URL("../js/",import.meta.url)).filter(f=>f.endsWith("-ui.js")).sort())
  .map(f=>readFileSync(new URL("../js/"+f,import.meta.url),"utf8")).join("\n");
let failed=0,passed=0;
export const ok=(c,msg)=>{if(c){passed++;}else{failed++;console.error("FAIL: "+msg);}};
export const eq=(a,b,msg)=>ok(a===b,msg+(a===b?"":"\n   got:      "+String(a).slice(0,160)+"\n   expected: "+String(b).slice(0,160)));

/* fixed random numbers, so the item sample is the same every run; every file starts at the same point */
let seed=123456789;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};

/* tests/run.mjs reads this line; a crash keeps its own exit code */
process.on("exit",code=>{console.log(passed+" passed, "+failed+" failed");if(!code&&failed)process.exitCode=1;});
