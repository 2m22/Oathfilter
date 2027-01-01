/* Logic tests: build import measured with random items over every fixture (see bz-measure.mjs). */
import {readFileSync,readdirSync} from "node:fs";
import {MAX_RULES} from "../js/filter-engine.js";
import {ok,eq} from "./lib.mjs";

{ /* build import measurement (tests/bz-lib.mjs, same definitions as tests/bz-measure.mjs): small seeded pools over every fixture, strictness and variant */
  const L=await import("./bz-lib.mjs"),saved=Math.random,dir=new URL("./fixtures/builds/",import.meta.url);
  try{for(const fn of readdirSync(dir).filter(x=>x.endsWith(".json")).sort()){const bd=JSON.parse(readFileSync(new URL(fn,dir),"utf8")),p=L.parse(bd);
    for(const mode of L.MODES){L.seed(7);const P=L.pools(p,mode,150,30);
      for(const [vn,v] of Object.entries(L.variants(bd,mode))){const rules=v.rules,tag=fn+" "+mode+" / "+vn+": ",st=L.rareStats(p,mode,rules,P);
        eq(L.rulesIssues(rules).length,0,tag+"no rule issues");ok(rules.length<=MAX_RULES,tag+"within the rule limit");
        if(st.G){eq(st.shown,100,tag+"every Rare the strictness limit names is shown");eq(st.hl,100,tag+"every such Rare is highlighted (by any rule, not only Build rules)");if(st.mixed)eq(st.mixedShown,100,tag+"every Rare with a mixed (capped plus free) line pair is shown");}
        if(mode!=="leveling"){const g=L.gearStats(rules,150,0);ok(!g.normalShown&&!g.magicShown,tag+"no plain Normal or Magic gear shown");}
        if(vn==="build import"){const u=L.uniqueStats(bd,rules,150);ok(!u.mine||u.mineBeam===100,tag+"the build's reds get a beam");ok(!u.othersCaught,tag+"no other red is caught by Build uniques");
          const id=L.idolStats(rules,150);ok(!id.rareLines||id.rareLineHl===100,tag+"every rare Idol line is highlighted");}}}}}
  finally{Math.random=saved;}}
