/* Build import measurement (not part of run.mjs; tests/run.mjs runs a small, strict version of the same checks). Run: node tests/bz-measure.mjs [SEED=n] [N=samples]
   The definitions live in tests/bz-lib.mjs: a "spec" Rare is one the documented strictness limit says must be caught (see there). Reported per build, strictness and variant:
     spec   = Rares that must be caught: shown / highlighted by any rule / highlighted by a "Build" rule. Shown and highlighted must be 100 %: anything lower is a rule bug.
     mixed  = Leveling only: items whose only qualifying pair is one line without tier limit plus one with limit. A rule has one tier limit, so such a pair cannot be written; counted apart, not an error (engine limit).
     wish   = the older, looser reading (Endgame: build tier + 1, Uber: T1 at item level 82+); it asks more than the preset allows, so below 100 % is expected, not a bug.
     noise  = other Rares that are shown / highlighted (any rule) / highlighted by a Build rule (lower is quieter).
     uniq   = the build's reds that get a beam (100 %) and other reds caught by "Build uniques" (0).
     gear   = Normal / Magic gear still shown (plain items; Rune bases and Core-touched are kept on purpose; Leveling shows item levels under 20 on purpose).
     idols  = Idols with a rare Grand line that are highlighted (100 %) and other Idols highlighted (Show T1 / Top-roll Idols and the like).
   Samples are random but seeded (SEED), so a rerun gives the same numbers. */
import fs from "node:fs";
import * as L from "./bz-lib.mjs";
const SEED=+(process.env.SEED||1),N=+(process.env.N||3000),DIR=new URL("./fixtures/builds/",import.meta.url).pathname;
const f1=x=>x===null||x===undefined?"  -  ":String(x).padStart(5)+"%";
let bad=0;
for(const f of fs.readdirSync(DIR).sort()){const bd=JSON.parse(fs.readFileSync(DIR+f));const p=L.parse(bd);
  console.log("\n## "+f.replace(".json","")+"  item types "+p.core.size+", core lines "+[...p.core.values()].map(c=>c.size).join("/"));
  for(const mode of L.MODES){L.seed(SEED);const P=L.pools(p,mode,N,N);
    for(const [k,v] of Object.entries(L.variants(bd,mode))){const iss=L.rulesIssues(v.rules).filter(x=>x.level==="error").length,s=L.rareStats(p,mode,v.rules,P);
      const u=L.uniqueStats(bd,v.rules,N/5),g=L.gearStats(v.rules,N,mode==="leveling"?20:0),i=L.idolStats(v.rules,N/5);
      if(s.G&&(s.shown<100||s.hl<100)||iss||u.mineBeam<100&&u.mine||u.othersCaught||i.rareLineHl<100||(mode!=="leveling"&&(g.normalShown||g.magicShown)))bad++;
      console.log("  "+mode.padEnd(8)+k.padEnd(14)+" rules "+String(v.rules.length).padStart(3)+(iss?" ERR"+iss:"")+
        " | mixed "+s.mixed+"("+f1(s.mixedShown).trim()+") spec "+String(s.G).padStart(4)+" shown"+f1(s.shown)+" hl"+f1(s.hl)+" build-hl"+f1(s.hlBuild)+
        " | wish "+String(s.wishG).padStart(4)+" shown"+f1(s.wishShown)+" hl"+f1(s.wishHl)+
        " | noise shown"+f1(s.noiseShown)+" hl"+f1(s.noiseHl)+" build-hl"+f1(s.noiseBuildHl)+
        " | uniq "+f1(u.mineBeam)+"/"+u.othersCaught+" | gear N"+f1(g.normalShown)+" M"+f1(g.magicShown)+" | idols "+f1(i.rareLineHl)+" other"+f1(i.otherHl));}}}
console.log("\n"+(bad?bad+" scenario(s) break an expectation (spec Rares 100 %, build reds 100 % with a beam, no other red caught, rare Idol lines 100 %, no Normal/Magic gear shown in Endgame and Uber Strict)":"all expectations hold"));
process.exit(bad?1:0);
