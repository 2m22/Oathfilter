/* Speed limit of the rule check: node tests/speed.mjs (part of tools/qa.mjs).
   Not in tests/run.mjs on purpose: how long something takes depends on the machine, so a busy GitHub runner could stop a release or a game patch without any fault in the code. */
import * as E from "../js/filter-engine.js";
import * as G from "../js/ergo.js";
import {ok} from "./lib.mjs";

/* speed: the badge runs this check after every edit, so a large filter must not freeze the page (1.3 s before, about 0.1 s now; the limit leaves room for a slow machine) */
{ const {EZ_ARCH,decode,easyGen,ezPreset,ezSane}=E;
  const big=easyGen(ezPreset("leveling",ezSane({arch:Object.fromEntries(EZ_ARCH.map(g=>[g.k,1]))}))).rules,ms=[];
  ok(big.length>120,"the largest Quick Setup filter has many rules ("+big.length+")");
  /* another level each time, so no example drop comes from the cache */
  for(const top of [91,92,93]){const rs=big.concat(decode("BOFILTER:1,-1|1,0,4,0,0,0,0,0,0,255,3:i=1-"+top).filter.rules),t=performance.now();G.ruleIssues(rs);ms.push(performance.now()-t);}
  ok(Math.min(...ms)<500,"the rule check of "+big.length+" rules stays quick: "+Math.round(Math.min(...ms))+" ms, limit 500 ms"); }
