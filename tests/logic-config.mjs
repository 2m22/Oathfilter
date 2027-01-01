/* Logic tests: js/config.js as the one source of limits, and the limit texts filled from it. */
import * as MOD from "../js/modules.js";
import {readFileSync,readdirSync} from "node:fs";
import {ok,eq} from "./lib.mjs";

/* ---- js/config.js: the single source of game and app limits ---- */
const CFG=await import("../js/config.js");
{ const E=await import("../js/filter-engine.js"),src=f=>readFileSync(new URL("../js/"+f,import.meta.url),"utf8");
  ok(!/^\s*import\b/m.test(src("config.js")),"config.js imports nothing (Node and the browser load it as it is)");
  ok(E.MAX_RULES===CFG.MAX_RULES&&E.MAXL===CFG.MAXL&&E.DATA_BUILD===CFG.DATA_BUILD&&E.LVSTEPS===CFG.LVSTEPS&&E.EZ_TMAX===CFG.EZ_TMAX&&E.NAME_MAX===CFG.NAME_MAX,"filter-engine.js re-exports the config values (old imports keep working)");
  eq(MOD.CUSTOM_MAX,CFG.MODULE_MAX,"modules.js re-exports the module limit as CUSTOM_MAX");
  ok(Object.isFrozen(CFG.MAXL)&&Object.isFrozen(CFG.LVSTEPS)&&Object.isFrozen(CFG.DATA_BUILD)&&Object.isFrozen(CFG.SHARE)&&Object.isFrozen(CFG.CDN),"config objects are frozen");
  const defs=/\b(?:const|let|var)\s+(MAX_RULES|MAXL|DATA_BUILD|BUILD_RULES|LVSTEPS|EZ_TMAX|NAME_MAX|TAGMAX|SHARE_URL|SH_NAME_MAX|SH_BY_MAX|SH_MAXZ|DC_TESS|CUSTOM_MAX|MODULE_MAX)\s*=/;
  readdirSync(new URL("../js/",import.meta.url)).filter(f=>f.endsWith(".js")&&f!=="config.js").forEach(f=>ok(!defs.test(src(f)),f+" defines no limit of its own ("+(src(f).match(defs)||[""])[0]+")"));
  ok(!/key:"oathfilter-modules",max:\d/.test(src("app.js")),"the module store takes its limit from config.js");
}
/* ---- limit texts: templates with placeholders, the numbers come from config.js at runtime (js/texts.js) ---- */
{ const TX=await import("../js/texts.js"),{createI18n}=await import("../js/i18n.js"),E=await import("../js/filter-engine.js"),IN=await import("../js/intro.js");
  eq(TX.fill("Rule {n}: {name} {maxRules}",{n:3,maxRules:200}),"Rule 3: {name} 200","fill replaces only the given placeholders, others such as {name} stay");
  eq(TX.fill("{a} {b}",{a:"{b}",b:"x"}),"{b} x","fill makes one pass: a filled-in value is never filled again");
  eq(TX.fill("{n}",{n:0}),"0","fill writes 0");
  eq(JSON.stringify(TX.LIMITS),JSON.stringify({maxRules:CFG.MAX_RULES,maxLines:CFG.MAXL.a,maxBases:CFG.MAXL.b,maxReds:CFG.MAXL.rn,maxNotLines:CFG.MAXL.na}),"LIMITS are taken from config.js");
  ok(Object.isFrozen(TX.LIMITS)&&Object.isFrozen(TX.LIMIT_TEXTS),"LIMITS and LIMIT_TEXTS are frozen");
  const all=[...TX.UI3_LIMIT_KEYS,TX.LIST_LIMITS];
  ok(TX.UI3_LIMIT_KEYS.length===7&&all.every(t=>/\{max\w+\}/.test(t)&&!/\b(200|12|6)\b/.test(t)),"limit texts carry placeholders, no fixed limit numbers");
  const de=JSON.parse(readFileSync(new URL("../lang/de.json",import.meta.url),"utf8")).ui3,I=createI18n(()=>de);
  ok(Object.keys(de).every(k=>!/\b200\b/.test(k)),"no ui3 key carries the number 200");
  TX.UI3_LIMIT_KEYS.forEach(t=>ok(!!de[t],"translated limit text: "+t.slice(0,50)));
  /* the numbers in the translation come from the runtime values, not from the translation */
  const odd={n:2,m:9,maxRules:345,maxLines:17,maxBases:18,maxReds:19,maxNotLines:21};
  TX.UI3_LIMIT_KEYS.forEach(t=>{const en=TX.fill(t,odd),out=I.tx(en),need=(t.match(/\{max\w+\}/g)||[]).map(p=>String(odd[p.slice(1,-1)]));
    ok(out!==en&&!/[{}]/.test(out)&&need.every(v=>out.includes(v)),"German shows the runtime limit: "+out.slice(0,60));});
  /* callers fill the templates with the config values */
  const r=E.newRule({type:0,rarity:4,action:2});E.msetList(r,"b",Array.from({length:CFG.MAXL.b+1},(_,i)=>"b"+i));
  eq(E.rulesIssues([r]).find(x=>x.code==="limit-b").text,TX.fill(TX.LIMIT_TEXTS.issue.b,{n:1,m:CFG.MAXL.b+1,...TX.LIMITS}),"rulesIssues fills the bases template");
  const big=Array.from({length:CFG.MAX_RULES+1},()=>E.newRule({}));
  eq(MOD.moduleSaveError(big),TX.fill(TX.LIMIT_TEXTS.moduleOver,{n:CFG.MAX_RULES+1,...TX.LIMITS}),"moduleSaveError fills its template");
  eq(MOD.importLimitNote(E.encode({preset:"-1",rules:big})),TX.fill(TX.LIMIT_TEXTS.importOver,{n:CFG.MAX_RULES+1,...TX.LIMITS}),"importLimitNote fills its template");
  ok(IN.HERO_KEYS.includes(TX.LIMIT_TEXTS.hero)&&IN.heroValue()===TX.fill(TX.LIMIT_TEXTS.hero,TX.LIMITS)&&IN.heroValue().includes(CFG.MAX_RULES+" rules"),"the intro value line is filled from config.js");
  const wide=E.decode("BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a="+Array.from({length:CFG.MAXL.a+1},(_,i)=>"l"+i).join("+"));
  ok(wide.notes.some(x=>x.includes(TX.fill(TX.LIST_LIMITS,TX.LIMITS))),"the import note lists the limits from config.js");
  /* index.html: limit numbers are placeholders, filled in when the page starts */
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  ok(!/200 rules|200-rule|of 200|up to 200|6 lines, 12 bases|up to 6 more/i.test(html),"index.html has no fixed limit numbers in its texts");
  const ph=[...new Set(html.match(/\{max\w+\}/g)||[])];ok(ph.length>=3&&ph.every(p=>p.slice(1,-1) in TX.LIMITS),"index.html uses only known limit placeholders: "+ph.join(" "));
  const doc={nodes:[{nodeType:3,nodeValue:"Up to {maxRules} rules, {name} stays"}],attr:{title:"max {maxLines}"}};
  eq(TX.fill(doc.nodes[0].nodeValue,TX.LIMITS),"Up to "+CFG.MAX_RULES+" rules, {name} stays","page fill keeps unrelated placeholders");
}
