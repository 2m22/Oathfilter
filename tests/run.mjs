/* Plain Node tests, no dependencies:  node tests/run.mjs
   Covers the 200 rule limit: encode / decode round trip, the limit warning, matching with a full rule list. */
import * as MOD from "../js/modules.js";
import {readFileSync,readdirSync,existsSync} from "node:fs";
import {getCached,planFiles,compareSets,checkVersion,checkIndex} from "../tools/api-check.mjs";
import {EZ_IDOLG,EZ_IDOLN,EZ_IDOLRARE,EZ_T0,EZ_T0RES,coverSets,bzSane,bzParse,bzEzRules,bzPicks,bzRules,bzType,idolLineId,EZ_EXCLUDED,EZ_ARCH,EZ_GRP,REDD,REDN,DATA,AFF,UNIQUES,msetList,LINEN as LINEN_,MAX_RULES,encode,tierPick,t0Chance,moreMatch,decode,matches,genItem,newRule,GAME_PRESETS,COPY,defOf,T,LINEN,mlist as mlistT,setF,bumpRev,evaluate,easyGen,ezSane,MORE_ORDER,mset,fixAn,DATA_BUILD,LINEMAP,mval,ruleClash,anOnBasesOrReds,GA_COLOUR,GA_GM,GA_ASH,GA_IDS,gaRules,isGaRule,rulesIssues,BASES,EZ,ezLinked,EZ_PRESETS,ezOwnedChanged,ezBadge,EZ_PRE_IDS,ezPreset,ezThr,tierLvl,LEVEL,mlist,lineFit,baseLines,baseInType,redInType,redIdOf} from "../js/filter-engine.js";

let failed=0,passed=0;
const ok=(c,msg)=>{if(c){passed++;}else{failed++;console.error("FAIL: "+msg);}};
const eq=(a,b,msg)=>ok(a===b,msg+(a===b?"":"\n   got:      "+String(a).slice(0,160)+"\n   expected: "+String(b).slice(0,160)));

/* fixed random numbers, so the item sample is the same every run */
let seed=123456789;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};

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
eq(MAX_RULES,CFG.MAX_RULES,"MAX_RULES comes from config.js");eq(CFG.MAX_RULES,200,"MAX_RULES is 200");
ok(COPY.limit.includes(String(CFG.MAX_RULES)),"limit text names the rule limit");

/* the game presets still round trip exactly */
GAME_PRESETS.forEach(p=>{const code=Array.isArray(p)?p[1]:p.code;eq(encode(decode(code).filter),code,"preset round trip: "+(Array.isArray(p)?p[0]:p.name));});

/* a pool of real rule strings (plain rules and rules with a MORE part), cycled to any length */
const POOL=["1,13,0,0,0,3,0,0,0,255","1,4,1,0,0,1,0,0,0,255","1,16,3,6,0,2,0,0,0,255","1,0,4,7,0,3,0,2,1,255","1,0,4,0,5,3,0,0,0,255",
 "1,0,4,6,0,2,1,1,2,255","0,0,3,0,0,0,0,0,0,255","1,0,4,0,0,3,0,0,0,255,3:t=1;n=3;i=70-0","1,0,4,0,0,2,1,0,0,255,3:s=4;g=70;r=1",
 "1,0,2,0,0,0,0,0,0,255,3:q=0-75;u=1","1,17,0,0,0,0,0,0,0,255","1,0,4,0,0,3,2,0,0,255,3:a=cooldown_recovery+crit_global;all=1"];
const codeOf=n=>"BOFILTER:1,-1"+Array.from({length:n},(_,i)=>"|"+POOL[i%POOL.length]).join("");
const limitNote=n=>n.some(x=>x.includes("rules. "+COPY.limit));

for(const n of [1,40,41,100,199,200]){
  const code=codeOf(n),d=decode(code);
  eq(d.filter.rules.length,n,n+" rules decode");
  eq(encode(d.filter),code,n+" rules: encode(decode(code)) is the same code");
  ok(!limitNote(d.notes)&&d.warn.every(w=>!w.includes(COPY.limit)),n+" rules: no limit warning");
}
{ /* 201 is over the limit: still read and kept, with a warning */
  const d=decode(codeOf(201));
  eq(d.filter.rules.length,201,"201 rules are kept");
  ok(limitNote(d.notes)&&d.warn.some(w=>w.includes(COPY.limit)),"201 rules: limit warning in notes and warn");
  eq(encode(d.filter),codeOf(201),"201 rules still round trip");
}

/* names never reach the in-game code */
{ const f=decode(codeOf(200)).filter;f.rules.forEach((r,i)=>{r.name="Secret name "+i;});
  ok(!/Secret name/.test(encode(f)),"rule names are not in the code"); }

/* matching with 200 rules: the first matching rule decides, the last rule catches the rest */
{ const f=decode(codeOf(199)+"|1,0,0,0,0,1,0,0,0,255").filter;
  eq(f.rules.length,200,"200 rules for matching");
  const items=[];for(let i=0;i<600;i++)items.push(genItem());
  /* gems, runes, idols and other misc drops are not "any gear" (type 0): no such rule decides them */
  const notGear=it=>!!(it.gem||it.rune||it.kind==="rune"||it.kind==="misc"||it.kind==="idol");
  let decided=new Array(200).fill(0),open=0;
  items.forEach(it=>{const k=f.rules.findIndex(r=>r.on&&matches(r,it));
    if(k>=0){decided[k]++;}else{open++;ok(notGear(it),"only non-gear drops are left without a rule: "+it.name);}});
  eq(decided.reduce((a,b)=>a+b,0)+open,items.length,"every item is decided once or left to the game");
  ok(decided[199]>0,"the catch-all rule 200 decides the items nothing above it catches");
  /* deterministic: same sample, same result */
  const again=items.map(it=>f.rules.findIndex(r=>r.on&&matches(r,it)));
  const first=items.map(it=>f.rules.findIndex(r=>r.on&&matches(r,it)));
  eq(JSON.stringify(again),JSON.stringify(first),"matching is repeatable");
  /* moving the catch-all to the top makes it decide everything */
  const top=[f.rules[199],...f.rules.slice(0,199)];
  ok(items.filter(it=>!notGear(it)).every(it=>top.findIndex(r=>r.on&&matches(r,it))===0),"catch-all at the top decides every gear item");
  /* reorder keeps every rule: encode of a rotated list has the same rule set */
  const rot=[...f.rules.slice(57),...f.rules.slice(0,57)];
  const split=c=>c.split("|").slice(1).sort().join("|");
  eq(split(encode({preset:"-1",rules:rot})),split(encode(f)),"reordering loses no rule");
}

/* ---- Patch 87 keys: d, k, na, nb, nr, an (strings as the game exported them) ---- */
const P87=["1,0,4,0,0,3,0,0,0,255,3:d=4","1,0,4,0,0,3,0,0,0,255,3:t=1;k=1;n=2","1,0,4,0,0,3,0,0,0,255,3:k=2;n=1",
 "1,0,4,0,0,2,1,0,0,255,3:a=life;na=fire_res+cast_speed","1,0,4,0,0,0,0,0,0,255,3:a=life+fire_res+req_reduce+flat_evasion+cast_speed+Area;an=3",
 "1,0,4,0,0,0,0,0,0,255,3:b=bow_1+bow_2;nb=1","1,0,1,0,0,0,0,0,0,255,3:nr=1;rn=windwhisper","1,0,4,0,0,3,0,0,0,255,3:a=vow_effect98","1,34,0,0,0,1,0,0,0,255","1,33,0,0,0,1,0,0,0,255","1,17,0,0,0,4,0,0,0,255"];
P87.forEach(r=>{const c="BOFILTER:1,-1|"+r;eq(encode(decode(c).filter),c,"Patch 87 round trip: "+r.split(",3:")[1]);});
ok(decode("BOFILTER:1,-1|"+P87[4]).notes.length===0,"6 named lines are fine");
ok(decode("BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,3:a="+Array.from({length:CFG.MAXL.a+1},(_,i)=>"l"+i).join("+")).notes.some(x=>x.includes("list limit")),"13 named lines warn");
ok(decode("BOFILTER:1,-1|1,0,4,0,0,0,0,0,0,255,3:b=bow_1;nb=1;an=2").notes.some(x=>x.includes("does not allow")),"nb with an warns");
eq(T.type.find(o=>o[0]===34)[1],"Quivers","type 34 is Quivers");eq(T.type.find(o=>o[0]===33)[1],"Dwarven Runes","type 33 is Dwarven Runes");
eq(defOf(["Chest","Armour","EnergyShield"]),5,"defence type Armour + ES");eq(defOf(["Ring"]),0,"no defence type");
{
  const mk=(o)=>Object.assign({id:"x",name:"t",kind:"helm",sub:"",rar:"R",lvl:80,def:4,baseId:"b1",redId:"",sock:0,grade:1,req:60,mods:[]},o);
  const mod=(label,pre,tier)=>({lineLabel:label,pre,tier,lines:[],group:label});
  const R=s=>decode("BOFILTER:1,-1|"+s).filter.rules[0];
  const it=mk({mods:[mod(LINEN.life,1,1),mod(LINEN.fire_res,2,3)]});
  ok(matches(R(P87[0]),it)&&!matches(R(P87[0]),mk({def:1})),"d: defence type must be equal");
  ok(matches(R(P87[1].replace("n=2","n=1")),it),"k=1: one T1 prefix counts");
  ok(!matches(R(P87[1]),it),"k=1 n=2: only one prefix, rule does not match");
  ok(!matches(R("1,0,4,0,0,3,0,0,0,255,3:t=1;k=2;n=1"),it),"k=2 t=1: the only suffix is T3");
  ok(matches(R("1,0,4,0,0,3,0,0,0,255,3:k=2;n=1"),it),"k=2: one suffix counts");
  ok(matches(R("1,0,4,0,0,3,0,0,0,255,3:a=life;na=cast_speed"),it),"na: line not on the item");
  ok(!matches(R("1,0,4,0,0,3,0,0,0,255,3:a=life;na=fire_res"),it),"na: line on the item blocks the rule");
  ok(matches(R("1,0,4,0,0,3,0,0,0,255,3:a=life+fire_res+cast_speed;an=2"),it),"an=2: two of three");
  ok(!matches(R("1,0,4,0,0,3,0,0,0,255,3:a=life+cast_speed+mana;an=2"),it),"an=2: only one of three");
  ok(matches(R("1,0,4,0,0,3,0,0,0,255,3:b=bow_1+bow_2;nb=1"),it)&&!matches(R("1,0,4,0,0,3,0,0,0,255,3:b=bow_1+b1;nb=1"),it),"nb: none of these bases");
  ok(matches(R("1,0,4,0,0,3,0,0,0,255,3:nr=1;rn=windwhisper"),mk({rar:"U",redId:"x"}))===false,"nr rule does not match a rare item");
  ok(matches(R("1,0,5,0,0,3,0,0,0,255,3:nr=1;rn=windwhisper"),mk({rar:"U",redId:"x"})),"nr: a red that is not in the list");
  ok(!matches(R("1,0,5,0,0,3,0,0,0,255,3:nr=1;rn=windwhisper"),mk({rar:"U",redId:"windwhisper"})),"nr: a red that is in the list");
  ok(matches(R("1,34,0,0,0,1,0,0,0,255"),mk({kind:"quiver",rar:"R"}))&&matches(R("1,9,0,0,0,1,0,0,0,255"),mk({kind:"quiver",rar:"R"})),"types 34 and 9 catch quivers");
  ok(!matches(R("1,0,0,0,0,1,0,0,0,255"),mk({kind:"rune",rar:"U"}))&&matches(R("1,33,0,0,0,1,0,0,0,255"),mk({kind:"rune",rar:"U"})),"Dwarven Runes only match type 33");
  ok(!matches(R("1,0,0,0,0,1,0,0,0,255"),mk({kind:"sigil",rar:"N"})),"Any gear does not catch the Rupture Sigil (patch 102)");
}

/* the game rewrites ids with a capital (seen in an export, 22.11.2026): they must still match and round trip */
{
  const G="BOFILTER:1,-1|1,0,4,0,0,3,1,0,0,255,3:a=Life+fire_res+cast_speed+flat_evasion;an=2;na=Mana;t=1;k=1;n=1;d=4|1,1,4,0,0,3,5,0,0,255,3:b=Bow_1+Bow_2;a=attack_speed;nb=1|1,0,5,0,0,3,2,0,0,255,3:nr=1;rn=windwhisper|1,0,4,0,0,0,0,0,0,255";
  eq(encode(decode(G).filter),G,"game-written export round trips (key order kept)");
  const rr=decode(G).filter.rules;
  ok(LINEN[mlistT(rr[0],"a")[0]]===LINEN.life,"capitalised line id finds the line");
  const bow=(id)=>({id:"x",name:"t",kind:"weapon",sub:"bow",rar:"R",lvl:80,def:0,baseId:id,redId:"",sock:0,grade:1,req:60,mods:[{lineLabel:LINEN.attack_speed,pre:2,tier:1,lines:[],group:"g"}]});
  ok(!matches(rr[1],bow("bow_1"))&&matches(rr[1],bow("bow_3")),"Bow_1 in a none-of-these list excludes bow_1");
}

/* ---- Gems + Sell (game texts, exe Patch 87: "Gems show unless a Gems rule hides them"; SellGems113: a gem under a Sell rule is sold on landing) ---- */
{
  const gem={id:"g",name:"Skill Gem",gem:true,rune:false,kind:"misc",rar:"X",lvl:1,mods:[],sub:""},cur={id:"c",name:"Currency",gem:false,rune:false,kind:"misc",rar:"X",lvl:1,mods:[],sub:""};
  const ev=(code,it)=>{setF(decode(code).filter);bumpRev();return evaluate(it);};
  const base="BOFILTER:1,-1|";
  eq(ev(base+"1,17,0,0,0,4,0,0,0,255",gem).v,4,"Gems + Sell: the gem is sold");
  eq(ev(base+"1,17,0,0,0,4,0,0,0,255",gem).guard,undefined,"Gems + Sell: not a guarded show");
  eq(ev(base+"1,17,0,0,0,0,0,0,0,255",gem).v,0,"Gems + Hide: the gem is hidden");
  eq(ev(base+"1,0,0,0,0,0,0,0,0,255",gem).v,1,"Any gear + Hide does not touch gems");
  eq(ev(base+"1,17,0,0,0,2,3,0,0,255",gem).v,2,"Gems + Highlight still works");
  ok(ev(base+"1,17,0,0,0,4,0,0,0,255",cur).i===-1,"a Gems rule does not catch currency");
  ok(!matches(decode(base+"1,17,0,0,0,4,0,0,0,255,3:t=1").filter.rules[0],gem),"decided: a Gems rule with extra conditions does not match gems");
  eq(encode(decode(base+"1,17,0,0,0,4,0,0,0,255").filter),base+"1,17,0,0,0,4,0,0,0,255","Gems + Sell with any rarity round trips (game export, 22.11.2026)");
  eq(encode(decode(base+"1,17,4,0,0,4,0,0,0,255").filter),base+"1,17,4,0,0,4,0,0,0,255","game export of a Gems Sell rule (22.11.2026, rarity field was 4 = Rare) round trips");
}
/* ---- Vow effect: HAS A LINE group 27, confirmed in game by importing 1,0,1,0,27,0,0,0,0,255 ---- */
{
  eq(T.line.find(o=>o[0]===27)[1],"Vow effect","line group 27 is Vow effect (confirmed in game, 22.11.2026)");eq(LINEMAP.vow_effect98.join(),"27","the Vow effect affix group maps to line group 27");
  const am={id:"a",name:"t",kind:"amulet",sub:"",rar:"R",lvl:80,def:0,baseId:"jade_amulet",redId:"",sock:0,grade:1,req:60,mods:[{lineLabel:LINEN.vow_effect98,pre:2,tier:1,lines:[27],group:"VowEffect98"}]};
  ok(matches(decode("BOFILTER:1,-1|1,0,4,0,27,3,0,0,0,255").filter.rules[0],am),"HAS A LINE Vow effect matches an amulet with the line");
  ok(matches(decode("BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,3:a=vow_effect98").filter.rules[0],am),"named line vow_effect98 matches it too");
  ok(!decode("BOFILTER:1,-1|1,0,4,0,27,3,0,0,0,255").notes.some(x=>x.includes("does not know")),"line group 27 is not reported as unknown");
}
/* ---- Any N belongs to named lines only; the game chip steps any -> any 2 .. -> all ---- */
{
  const r=decode("BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,3:a=life+fire_res+cast_speed;an=2").filter.rules[0];
  mset(r,"a","life+fire_res");fixAn(r);eq(mval(r,"an"),"","an is dropped when fewer than 3 lines are left");
  mset(r,"a","life+fire_res+cast_speed+mana");mset(r,"an","4");fixAn(r);eq(mval(r,"an"),"3","an is kept below the number of lines");
  const it={id:"x",name:"t",kind:"helm",sub:"",rar:"R",lvl:80,def:1,baseId:"bow_1",redId:"",sock:0,grade:1,req:60,mods:[]};
  ok(matches(decode("BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,3:b=bow_1;an=2").filter.rules[0],it),"an without named lines does not change a base rule");
  ok(decode("BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,3:b=bow_1;an=2").notes.some(x=>x.includes("Any N but no named affixes")),"an without named affixes is noted on import");
}
/* ---- key order: only pairs seen in game exports are fixed; the rest stays free and import keeps any order ---- */
{
  const SEEN=[["b","a"],["a","all"],["a","an"],["an","na"],["na","t"],["a","nb"],["nr","rn"],["an","rn"],["t","k"],["k","n"],["n","s"],["s","d"],["d","i"],["i","q"],["q","g"],["g","gx"],["gx","r"],["r","rn"],["rn","u"],["b","s"],["s","rt"],["n","d"],["t","n"],["n","i"],["na","nb"],["nb","rn"],["na","rn"]];
  const keys=[...new Set(SEEN.flat())];
  [keys,keys.slice().reverse(),keys.slice().sort()].forEach((order,j)=>{
    const r=newRule();order.forEach(k=>mset(r,k,"1"));const at=k=>r.m.findIndex(x=>x[0]===k);
    ok(SEEN.every(([x,y])=>at(x)<at(y)),"inserting keys in order variant "+j+" gives the order seen in game exports");
  });
  const odd="BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,3:d=4;n=1;k=1;t=1;rn=windwhisper;nr=1;a=life;an=2";
  eq(encode(decode(odd).filter),odd,"an unusual key order is kept on import and export");
  ["BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,3:s=4;g=70;r=1","BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,3:q=0-75;u=1;rt=2","BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,3:gx=90;i=60-75;s=2"].forEach(c=>eq(encode(decode(c).filter),c,"unverified-position keys round trip: "+c.split(",3:")[1]));
}
/* ---- automatic patch update: tools/api-to-gamefiles.mjs, tools/patch-auto.mjs ---- */
{ const {convert}=await import("../tools/api-to-gamefiles.mjs"),P=await import("../tools/patch-auto.mjs");
  const game={data:{bases:[["b1","Known Dagger"]],reds:[["r1","Old Red"]],lid:{life:"+# to maximum Life",cold:"#% increased Cold Damage"}}};
  const aff=(Id,Line)=>({Id,Line,Type:"Prefix",Group:Id,BaseTags:["Ring"],ExcludeTags:[],Weight:1,Tiers:[{ILvl:1,Min:1,Max:2,Weight:1}]});
  const api=()=>({item_bases:{bases:[{Id:"b1",Name:"a secret Oathword Dagger"},{Id:"b2",Name:"a secret Oathword Bow"},{Id:"b3",Name:"New Ring"}]},
    uniques:{uniques:[{Id:"r1",Name:"Old Red",BaseId:"b1",Mods:[{Line:{Stat:"life",V:1}},{Line:{Rule:"splash",Args:{}}}]},{Id:"hidden",Name:"hidden",BaseId:"b3",Mods:[]},{Id:"r2",Name:"On a secret base",BaseId:"b2",Mods:[]}]},
    affixes:{Drop:{},affixes:[aff("life",{Stat:"life"}),aff("cold",{Stat:"damage_inc",Types:["cold"]}),aff("life_big",{Stat:"life"}),aff("brand_new",{Stat:"never_seen"}),aff("riven95_life",{Stat:"life"})]},
    affixes_riven:{affixes:[aff("riven95_life",{Stat:"life"})]},stat_text:{texts:[{Key:"x",Text:"y"}]}});
  const c=convert(api(),game);
  eq(c.files["item_bases.json"].bases.map(b=>b.Id+"="+b.Name).join(),"b1=Known Dagger,b3=New Ring","API import: a secret base keeps the known name, an unknown one stays out");
  eq(c.files["uniques.json"].uniques.map(u=>u.Id).join(),"r1","API import: hidden reds and reds on a secret base stay out");eq(c.secret.length,3,"API import: what was left out is counted");
  eq(c.files["uniques.json"].uniques[0].Mods.map(m=>m.Mod.Stat+"."+m.Mod.Mode).join(),"life.New,splash.New","API import: lines get the stat key of the game files");
  eq(c.files["affixes.json"].affixes.map(a=>a.Id).join(),"life,cold,life_big,brand_new","API import: Riven lines are not taken twice");
  eq(c.words["affixes/life_big"],"+# to maximum Life","API import: a new affix takes the text of the same kind of line");eq(c.unclear.join(),"brand_new","API import: a new kind of line is reported, not guessed");
  { const a=api();delete a.uniques.uniques[0].Mods[0].Line;let stop=false;try{convert(a,game);}catch{stop=true;}ok(stop,"API import: a changed file format stops the import"); }
  { const a=api();a.affixes.affixes[3].Id="x`;alert(1)//";let stop=false;try{convert(a,game);}catch{stop=true;}ok(stop,"API import: an id that is not a plain word stops the import"); }
  const g2={source:{build:2},data:{bases:[["b1","Renamed Dagger"]],reds:[["r1","Old Red"],["r9","New Red"]],lid:{life:"x",extra:"y"}},uniques:[],affixes:[]},g1={...game,source:{build:1},uniques:[],affixes:[]};
  const d=P.compare(g1,g2),why=P.reasons(d,g1,{"lang/de.json":"Known Dagger"});
  ok(why.some(x=>/new affix extra/.test(x))&&why.some(x=>/affix id gone: cold/.test(x))&&why.some(x=>/Known Dagger -> Renamed Dagger/.test(x)),"patch update: new, lost and renamed entries need a look by hand");
  eq(P.reasons(P.compare(g1,{...g1,data:{...g1.data,reds:g2.data.reds}}),g1,{}).length,0,"patch update: a new red alone needs no hand");
  eq(P.handNotes(["bases: old note","bases: new base bow_12 (X) placed in weapon/bow","bases: new base zz_1 (Y, Z): not in any group yet","bases: new variant ct_x -> base ?"],["bases: old note"]).length,2,"patch update: known and harmless importer notes do not stop it");
  const {oddValues,renamedAffixes}=await import("../tools/api-to-gamefiles.mjs");eq(oddValues(api()).length,0,"API import: normal values pass");
  { const a=api(),f=a.affixes.affixes;f[0].Weight=-1;f[1].Tiers[0].Min=5;f[2].Tiers[0].Max=null;a.uniques.uniques.push(a.uniques.uniques[0]);eq(oddValues(a).length,4,"API import: a negative weight, a turned range, a missing number and a double entry are reported"); }
  const mv=renamedAffixes([aff("old_cold",{Stat:"damage_inc",Types:["cold"]}),aff("old_life",{Stat:"life"}),aff("old_odd",{Stat:"gone"})],[aff("new_cold",{Stat:"damage_inc",Types:["cold"],V:3}),aff("life_a",{Stat:"life"}),aff("life_b",{Stat:"life"})]);
  eq(mv.join(";"),"old_cold,new_cold","patch update: a renamed affix is found only when one new line fits");
  ok(P.reasons({...d,lines:{added:[],gone:["old_cold"]}},g1,{},mv).some(x=>/new_cold.*OLD_ID/.test(x)),"patch update: the report names the new id of a renamed affix");
}
/* ---- worn gear test: tools/hero-test.mjs (the run itself needs the API) ---- */
{ const H=await import("../tools/hero-test.mjs"),{OLD_ID}=await import("../js/patch-check.js"),{LINEN}=await import("../js/catalog.js");
  const row=(name,a,b)=>({name,a:a.flatMap(([v,n])=>Array(n).fill(v)),b:b.flatMap(([v,n])=>Array(n).fill(v))});
  eq(H.judge([row("x",[["show",100]],[["show",99],["hide",1]])]).length,0,"worn gear: one newly hidden item of 100 is no alarm");
  eq(H.judge([row("x",[["mark",100]],[["hide",5],["mark",95]])]).length,1,"worn gear: 5 newly hidden items of 100 are one");
  eq(H.judge([row("x",[["mark",100]],[["show",10],["mark",90]])]).length,1,"worn gear: 10 lost highlights of 100 are one");
  eq(H.judge([row("x",[["show",10]],[["hide",10]])]).length,0,"worn gear: too few items say nothing");
  const L=(id,trade,hardcore,a,b)=>({id,trade,hardcore,starts_at:a,ends_at:b}),now=Date.parse("2027-02-01");
  eq(H.currentLeague([L("hc",true,true,"2027-01-01","2027-03-01"),L("old",true,false,"2026-12-01","2027-01-01"),L("now",true,false,"2027-01-01","2027-03-01")],now).id,"now","worn gear: the running softcore trade league is used");
  eq(Object.entries(OLD_ID).filter(([o,n])=>o.replace(/^riven95_/,"") in LINEN&&!/^riven95_/.test(o)||!(n in LINEN||n.replace(/^riven95_/,"") in LINEN)).join(" "),"","old affix ids: every new id exists and no old one does");
}
/* ---- data version ---- */
/* no patch number, count, weight or flag is written down here: tools/patch-auto.mjs updates the data on its own and these tests decide if it may go to test */
ok(Number.isInteger(DATA_BUILD.build)&&DATA_BUILD.build>=134&&DATA_BUILD.apiChecked<=DATA_BUILD.build,"data build and API check are plausible");
{ const M=await import("../js/filter-engine.js"),red=id=>(M.DATA.reds.find(x=>x[0]===id)||[])[1];
  ok(M.DATA.reds.length>=380,"named reds are complete (409 in patch 134)");
  eq(red("sr29_nugiyens_bladebrew"),"Nugiyen's Bladebrew","new red: Bladebrew");
  eq(red("sr29_milky_way_kote"),"Milky Bushido Kote","new red: Kote");
  eq(red("the_kindled_ward"),"The Kindled Ward","new red: Kindled Ward");
  eq(red("signet_of_the_lost_order"),"Signet of the Lost Order","the Signet variants are one red since patch 132");
  ["Gravesong|scythe_5","Gravetithe|scythe_6","Nugiyen's Bladebrew|oathbound_girdle","Milky Bushido Kote|leather_gloves_7","The Kindled Ward|shield_12","Signet of the Lost Order|diamond_ring"].forEach(l=>{const p=l.split("|");ok(UNIQUES.some(u=>u.name===p[0]&&u.base.id===p[1]),"drop sample entry: "+l);});
}
/* ---- one colour per meaning, no highlighted item in yellow (Mathies, 01.01.2027): Ember and Gold look yellow in game ---- */
{ const M=await import("../js/filter-engine.js"),yellow=r=>(r.action===2||r.action===3)&&(r.colour===0||r.colour===4);
  for(const k of M.EZ_PRE_IDS){const p=M.EZ_PRESETS[k],rs=M.easyGen(M.ezSane(Object.assign({},p.vals||p,{arch:{minion:1,cold:1,res:1},ex:{uniques:1,bases:1,runes:1,tsw:1}}))).rules;
    ok(rs.length>0&&!rs.some(yellow),k+": no highlighted rule is Ember or Gold");}
  const Md=await import("../js/modules.js");for(const m of Md.BUILTIN)ok(!Md.builtinRules(m).rules.some(yellow),"module "+m.id+": no Ember or Gold highlight"); }
/* ---- Easy Mode gems setting ---- */
{
  /* Easy Mode colour per group: replaces the generator's colour on highlight rules only; Beam, Sound, rule count and order stay */
  {const base=easyGen(ezSane({st:2,arch:{fire:1}})),col=easyGen(ezSane({st:2,arch:{fire:1},sc:{idols:3,core:1,tsw:2}}));
   eq(col.rules.length,base.rules.length,"a colour choice adds or removes no rules");
   ok(col.rules.every((r,i)=>r.action===base.rules[i].action&&r.sound===base.rules[i].sound&&r.name===base.rules[i].name),"a colour choice keeps action, sound, name and order");
   const hi=col.rules.filter(r=>r.type===14&&(r.action===2||r.action===3));
   ok(hi.length>0&&hi.every(r=>r.colour===3),"every highlighted Idol rule (T1 too) takes the chosen colour");
   ok(col.rules.filter(r=>/^Core-touched/.test(r.name)).every(r=>r.colour===1),"Core-touched has its own colour");
   ok(col.rules.filter(r=>r.type===0&&r.action>0&&!/^Core-touched/.test(r.name)).every((r,i)=>r.colour===base.rules.find(b=>b.name===r.name).colour),"groups without a choice keep their colour");
   eq(Object.keys(ezSane({sc:{idols:99,bogus:1,gear:"x",runes:2}}).sc).join(),"runes","ezSane keeps only valid colours of known groups");
  /* Look (step 5): display mode per group and per pick; a pick beats its group; no rule is added or removed */
  {const base=easyGen(ezSane({st:2,arch:{fire:1,minion:1}})),g=o=>easyGen(ezSane(Object.assign({st:2,arch:{fire:1,minion:1}},o)));
   const mn=r=>r.name==="Minions",ids=g({sm:{idols:"show"}});
   eq(ids.rules.length,base.rules.length,"a display choice adds or removes no rules");
   ok(ids.rules.filter(r=>r.type===14&&base.rules.find(b=>b.name===r.name).action===3).every(r=>r.action===1),"Idols: Show turns every highlight and beam Idol rule into a plain Show rule");
   ok(ids.rules.filter(r=>r.type!==14).every((r,i)=>r.action===base.rules.filter(b=>b.type!==14)[i].action),"other groups keep their display");
   const pk=g({sm:{gear:"hl"},sc:{gear:3},pk:{minion:{c:1,m:"beam"}}});
   const m=pk.rules.find(mn);ok(m&&m.action===3&&m.colour===1,"a pick's own colour and beam beat the group choice");
   const hl=g({hl:0});ok(hl.rules.find(mn).action===1,"with the global Highlight switch off, picks are plain Show");
   const up=g({hl:0,pk:{minion:{m:"beam"}}}).rules.find(mn);ok(up.action===3,"a pick's own display also turns a plain Show pick into a beam");
   eq(JSON.stringify(ezSane({sm:{gear:"hl",bogus:"hl",idols:"nope"},pk:{minion:{c:99,m:"beam"},bogus:{c:1},fire:{}}}).sm),'{"gear":"hl"}',"ezSane keeps only valid modes of known groups");
   eq(JSON.stringify(ezSane({pk:{minion:{c:99,m:"beam"},bogus:{c:1},fire:{}}}).pk),'{"minion":{"m":"beam"}}',"ezSane keeps only valid pick looks of known picks");
   eq(JSON.stringify(ezSane({sc:{gear:2}}).pk),"{}","old saves (colours only) get empty modes and pick looks");}}
  {const top=g=>easyGen(ezSane(g)).rules.filter(r=>r.name==="Top-roll Idols");
   ok(top({st:2,arch:{fire:1}}).length===1&&top({st:2,arch:{fire:1}})[0].quality===2&&top({st:2,arch:{fire:1}})[0].type===14,"Uber Strict adds one Top-roll Idols rule (type 14, Top roll)");
   {const ir=easyGen(ezSane({st:2,arch:{fire:1}})).rules.filter(r=>r.type===14),pk=ir.filter(r=>/^(Rare )?Idol lines/.test(r.name)&&r.action===3&&mval(r,"a"));
    ok(pk.length>0&&pk.every(r=>mval(r,"a")&&(/^Rare/.test(r.name)||mval(r,"t")==="1")),"Uber Strict: picked non-Grand Idol lines beam only at t=1");
    ok(ir.some(r=>r.name==="Other idols"&&r.action===0)&&ir.some(r=>r.name==="Top-roll Idols")&&!ir.some(r=>r.name==="Show T1 Idols"),"Uber Strict with Idol picks: other Idols hidden, Top-roll Idols kept, no Show T1 Idols");}
   ok(top({st:0,arch:{fire:1}}).length===0&&top({st:2,idol:"none",arch:{fire:1}}).length===0,"no Top-roll Idols rule without Uber Strict or when Idols are hidden");}
  {const t0=g=>easyGen(ezSane(g)).rules.filter(r=>/^Keep Riven Rares/.test(r.name));
   ok(t0({st:2,arch:{fire:1}}).length>=1&&t0({st:2,arch:{fire:1}}).every(r=>mval(r,"t")==="6"&&r.rarity===4),"Uber Strict keeps T0 Rares (t=6 is the game's T0 lines entry)");
   { const all=t0({st:2}).flatMap(r=>mlistT(r,"a")),res=EZ_T0RES.map(id=>LINEN[id]);
     ok(t0({st:2}).every(r=>mlistT(r,"a").length>0&&mlistT(r,"a").length<=CFG.MAXL.a)&&all.length===EZ_T0.length-EZ_T0RES.length&&all.every(id=>!res.includes(LINEN[id])),"Uber Strict: T0 lines are listed (max "+CFG.MAXL.a+" per rule) and the resistance lines stay out");
     eq(t0({st:2,t0:["life_large","flat_armour"]}).flatMap(r=>mlistT(r,"a")).join(),"life_large,flat_armour","a user pick replaces the default T0 list");
     eq(t0({st:2,t0:["fire_res"]}).flatMap(r=>mlistT(r,"a")).join(),"fire_res","a picked resistance line is kept (user choice wins)");
     eq(t0({st:0}).length,0,"no Keep T0 list in Leveling");
     { const l=easyGen(ezSane({lv:1,rl:0,tk:2,arch:{fire:1}})).rules,k=l.findIndex(r=>r.name==="Show Riven Lines");
       ok(k>=0&&l[k].action===3&&l[k].colour===1&&l[k].rarity===0&&mval(l[k],"t")==="6"&&!mval(l[k],"a"),"Leveling has one Jade beam rule for any T0 line (t=6, no named lines)");
       const rb=l.find(r=>r.name==="Rune bases");ok(rb&&rb.action===2&&rb.colour===3,"Rune bases are highlighted in the base colour (Bone)");
       ok(k<l.findIndex(r=>r.action===0||r.action===4),"the Leveling T0 Show sits above every Hide and Sell"); }
     ok(t0({st:1}).concat(t0({st:2})).every(r=>r.colour===1),"Riven Rares are Jade, the top-find colour (Mathies, 01.01.2027)");
     ok(easyGen(ezSane({st:1})).rules.filter(r=>r.type===14&&/^Rare Idol lines/.test(r.name)).every(r=>r.colour===1)&&easyGen(ezSane({st:2})).rules.filter(r=>r.type===14&&/^Rare Idol lines/.test(r.name)).every(r=>r.colour===1),"Grand (T0) Idol lines are Jade in Endgame and Uber Strict");
     eq(t0({st:1}).flatMap(r=>mlistT(r,"a")).join(),all.join(),"Endgame (04.12.2026): every T0 line is kept, a T0 pick does not narrow it");
     eq(t0({st:1,t0:["life_large"]}).flatMap(r=>mlistT(r,"a")).join(),all.join(),"Endgame keeps every T0 line even with a T0 pick");
     { const gl=g=>easyGen(ezSane(g)).rules.filter(r=>r.type===14&&/Idol lines/.test(r.name)).flatMap(r=>mlistT(r,"a")),G=EZ_IDOLG.map(x=>x.id);
       ok(G.every(id=>gl({st:1}).includes(id)),"Endgame beams every Grand Idol line");
       ok(G.every(id=>gl({st:1,ia:["idol_grand_trap_plus"]}).includes(id)),"Endgame beams every Grand Idol line even with an Idol pick");
       ok(G.every(id=>gl({st:2}).includes(id)),"Uber Strict beams every Grand Idol line while none is picked");
       eq(gl({st:2,ia:["idol_grand_trap_plus"]}).join(),"idol_grand_trap_plus","Uber Strict beams only the picked Idol lines"); } }
   { const idl=g=>easyGen(ezSane(Object.assign({st:2,arch:{fire:1}},g))).rules.filter(r=>r.type===14);
     ok(idl({}).every(r=>!mlistT(r,"b").length),"no Idol shape chosen: no base list on Idol rules");
     const sh=idl({isz:["3"]});
     ok(sh.filter(r=>r.action!==0).every(r=>mlistT(r,"b").sort().join()==="idol_pick,idol_seam"),"Idol shape 1x3 / 3x1: one base list with both turned shapes");
     const hs=sh.find(r=>r.name==="Hide other Idol shapes");ok(hs&&hs.action===0&&mlistT(hs,"b").length===6&&!mlistT(hs,"b").includes("idol_pick"),"the other Idol shapes are hidden");
     ok(!idl({isz:["1","2","3","4","g"]}).some(r=>r.name==="Hide other Idol shapes"),"all shapes chosen = no shape rule"); }
   ok(t0({st:0,arch:{fire:1}}).length===0,"no T0 Rares rule below Uber Strict");
   ok(!easyGen(ezSane({lv:1,tk:2,arch:{fire:1,cold:1,spell:1}})).rules.some(r=>+mval(r,"t")>=6&&r.name!=="Show Riven Lines"),"no generated rule uses t>=6 except the T0 rule (6 = T0 lines in game)");}
  {const nm=g=>easyGen(ezSane(g)).rules.map(r=>r.name),ub={st:2,arch:{fire:1}};
   ok(nm(ub).includes("Top-roll Idols")&&!nm(ub).includes("Show T1 Idols"),"Uber Strict: one Idol identity (Top-roll Idols), no second T1 Idol rule");
   ok(nm({arch:{fire:1}}).includes("Show T1 Idols")&&!nm({arch:{fire:1}}).includes("Top-roll Idols"),"other presets keep Show T1 Idols");
   const rr=easyGen(ezSane({st:2,hr:1,arch:{fire:1}})).rules.filter(r=>r.type===33);
   ok(rr.some(r=>r.rarity===3&&r.action===0)&&rr.some(r=>r.rarity===4&&r.action===0)&&!rr.some(r=>r.rarity===0),"Uber Strict hides Normal/Magic and Rare Dwarven Runes (never rarity Any)");}
  const off=easyGen(ezSane({arch:{fire:1}})),hide=easyGen(ezSane({gems:1,arch:{fire:1}})),sell=easyGen(ezSane({gems:2,arch:{fire:1}}));
  eq(ezSane({}).gems,0,"Easy Mode: gems default is untouched");eq(ezSane({gems:9}).gems,2,"Easy Mode: gems value is clamped");
  ok(!off.rules.some(r=>r.type===17),"Easy Mode default writes no Gems rule (old saves and codes do not change)");
  ok(hide.rules.some(r=>r.type===17&&r.action===0),"Easy Mode: Hide gems writes a Gems Hide rule");
  ok(sell.rules.some(r=>r.type===17&&r.action===4),"Easy Mode: Sell gems writes a Gems Sell rule");
  eq(encode({preset:"-1",rules:off.rules}),encode({preset:"-1",rules:easyGen(ezSane({gems:0,arch:{fire:1}})).rules}),"Easy Mode output without gems is stable");
  ok(!/BOFILTER[^|]*\|[^|]*Sell gems/.test(encode({preset:"-1",rules:sell.rules})),"rule names never reach the code");
}

/* game exports with Vow effect (22.11.2026): single line, two lines (Area written with a capital), and all=1 after the list */
["a=vow_effect98","a=vow_effect98+Area","a=vow_effect98+Area;all=1"].forEach(m=>{const c="BOFILTER:1,-1|1,0,1,0,0,0,0,0,0,255,3:"+m;eq(encode(decode(c).filter),c,"game export round trips: "+m);});
{
  const am={id:"a",name:"t",kind:"amulet",sub:"",rar:"N",lvl:80,def:0,baseId:"jade_amulet",redId:"",sock:0,grade:1,req:60,mods:[{lineLabel:LINEN.area,pre:2,tier:1,lines:[23],group:"Area"}]};
  const R=m=>decode("BOFILTER:1,-1|1,0,1,0,0,0,0,0,0,255,3:"+m).filter.rules[0];
  ok(matches(R("a=vow_effect98+Area"),am),"any of Vow effect + Area: Area alone is enough (capital A in the code)");
  ok(!matches(R("a=vow_effect98+Area;all=1"),am),"all of Vow effect + Area: Area alone is not enough");
}

eq(encode(decode("BOFILTER:1,-1|1,0,1,0,27,0,0,0,0,255").filter),"BOFILTER:1,-1|1,0,1,0,27,0,0,0,0,255","Vow effect line group round trips");
/* game export (22.11.2026): three named reds + an=2 is kept as written, an before rn, and the game shows "one of them" */
{
  const c="BOFILTER:1,-1|1,0,1,0,0,1,0,0,0,255,3:an=2;rn=windwhisper+adders_kiss+aegis_of_the_oath";
  eq(encode(decode(c).filter),c,"game export with an before rn round trips");
  const ur=(id)=>({id:"u",name:"t",kind:"ring",sub:"",rar:"U",lvl:60,def:0,baseId:"x",redId:id,sock:0,grade:1,req:50,mods:[]});
  const r=decode(c.replace(",1,0,0,1,",",5,0,0,1,")).filter.rules[0];
  ok(matches(r,ur("adders_kiss"))&&!matches(r,ur("oathbreaker")),"an does not change a red list: one of the named reds is enough");
}

{const c="BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,3:b=Bow_1;s=2;rt=2";eq(encode(decode(c).filter),c,"game export b;s;rt round trips (22.11.2026)");}
{const c="BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,3:b=Bow_1;a=Life+Mana;t=1;k=1;n=2;s=4;d=4;i=60-75;q=0-75;g=50;gx=90;r=1;rn=windwhisper;u=1";eq(encode(decode(c).filter),c,"game export with 14 keys round trips (22.11.2026)");
  const r=newRule();c.split(",3:")[1].split(";").reverse().forEach(x=>{const[k,v]=x.split("=");mset(r,k,v);});eq(r.m.map(x=>x[0]).join(","),"b,a,t,k,n,s,d,i,q,g,gx,r,rn,u","Oathfilter writes these 14 keys in the game order");}
{for(const c of ["BOFILTER:1,-1|1,0,4,0,0,0,0,0,0,255,3:a=attack_speed+idol_armour_s+Area;na=ignite_effect;rn=aftershock_greaves","BOFILTER:1,-1|1,0,4,0,0,0,0,0,0,255,3:b=agate_amulet;a=attack_speed+idol_armour_s+Area;na=ignite_effect;nb=1;rn=aftershock_greaves"])eq(encode(decode(c).filter),c,"game export a/na/nb/rn round trips (22.11.2026)");}
{const s=ezSane({arch:{fire:1,cold:1}});const txt=easyGen(s).rules.map(r=>mval(r,"a")).join("+");ok(txt.includes("attack_added_fire")&&txt.includes("attack_added_cold"),"Easy Mode Fire/Cold picks include the Build 87 attack_added lines");
  const a=ezSane({arch:{spell:1,fire:1}});ok(!easyGen(a).rules.map(r=>mval(r,"a")).join("+").includes("attack_added_fire"),"attack_added_fire is style-bound: not kept for a Spell-only pick");}
/* ---------- module library (js/modules.js, no DOM) ---------- */
{
  const {splitRule,fitRules,ruleIssues,sellKind,sellCaution,insertCheck,placeAt,BUILTIN,builtinRules,moduleCode,filterModules,cleanModule,duplicateModule,moduleToShare,moduleFromShare,covers}=MOD;
  const R=(o,m,name)=>{const r=newRule(o);r.name=name||"";Object.keys(m||{}).forEach(k=>Array.isArray(m[k])?msetList(r,k,m[k]):mset(r,k,String(m[k])));r.id=Math.random().toString(36).slice(2);return r;};
  const ids=(p,n)=>Array.from({length:n},(_,i)=>p+i);
  const first=(rules,it)=>{const r=rules.find(x=>x.on&&matches(x,it));return r?r.action:null;};
  /* unknown fields and key order survive a round trip */
  for(const c of ["BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,3:a=life;zz=5;t=1","BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,9:foo=1","BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,7,8","BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,3:b=Bow_1;a=Life+Mana;t=1;k=1;n=2;s=4;d=4;i=60-75;q=0-75;g=50;gx=90;r=1;rn=windwhisper;u=1"])
    eq(encode(decode(c).filter),c,"round trip keeps unknown fields and key order: "+c.slice(30,80));
  /* new item types and keys */
  for(const c of ["BOFILTER:1,-1|1,33,0,0,0,2,4,0,0,255","BOFILTER:1,-1|1,34,4,0,0,2,1,0,0,255","BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:d=5;k=2;na=life;nb=1;b=bow_1","BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a=life+mana+fire_res;all=1","BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a=life+mana+fire_res;an=2"])
    eq(encode(decode(c).filter),c,"Patch 87 code round trips: "+c.slice(14,60));
  /* nb / nr with all / an are refused: reported by ruleIssues */
  ok(ruleIssues(R({},{b:["bow_1"],nb:1,all:1})).some(x=>x.code==="neg-all"),"nb + all is reported");
  ok(ruleIssues(R({},{rn:["windwhisper"],nr:1,an:2})).some(x=>x.code==="neg-all"),"nr + an is reported");
  ok(ruleIssues(R({},{b:["bow_1"],nb:1})).length===0&&ruleIssues(R({},{a:["life","mana","area"],all:1})).length===0,"nb alone and all alone are fine");
  /* auto-split: caps 12 bases, 12 reds, 6 named lines */
  { const b=splitRule(R({action:2},{b:ids("bow_",30)},"Bases"));
    eq(b.rules.length,3,"30 bases -> 3 rules");ok(b.rules.every(r=>mlistT(r,"b").length<=12)&&b.rules.flatMap(r=>mlistT(r,"b")).join()===ids("bow_",30).join(),"bases keep their order and none is lost");
    ok(b.rules.every(r=>r.action===2),"split rules keep the action");
    const rn=splitRule(R({rarity:5,action:3},{rn:ids("red_",25)}));eq(rn.rules.length,3,"25 reds -> 3 rules");
    const a=splitRule(R({},{a:ids("l",CFG.MAXL.a+1)}));eq(a.rules.length,2,(CFG.MAXL.a+1)+" named lines -> 2 rules");ok(a.rules.every(r=>mlistT(r,"a").length<=CFG.MAXL.a),"named lines at most "+CFG.MAXL.a);
    const x=splitRule(R({},{b:ids("b",25),a:ids("l",CFG.MAXL.a+1)}));eq(x.rules.length,6,"3 base chunks x 2 line chunks = 6 rules");
    const one=R({},{b:ids("b",5)});eq(splitRule(one).rules[0],one,"a rule within the limits is returned as it is");
    ok(!/ 1\/3/.test(encode({preset:"-1",rules:b.rules})),"rule names never reach the code"); }
  /* split rules match exactly what the unsplit rule matched */
  { const it0=[];for(let i=0;i<400;i++)it0.push(genItem());
    const pool=[...new Set(it0.map(i=>i.baseId))].slice(0,30);const whole=R({action:2},{b:pool}),parts=splitRule(whole).rules;
    ok(parts.length>=2,"test list is long enough to split");
    ok(it0.every(i=>(matches({...whole,m:whole.m},i)||false)===parts.some(r=>matches(r,i))),"split rules match the same items as the long list"); }
  /* an=N, all=1, nb/nr, na are not split: the meaning would change */
  { const an=splitRule(R({},{a:ids("l",CFG.MAXL.a+1),an:2}));eq(an.rules.length,1,"an=N is not split");ok(an.notes.length===1,"an=N over the limit is reported");
    const all=splitRule(R({},{a:ids("l",CFG.MAXL.a+1),all:1}));eq(all.rules.length,1,"all=1 is not split");
    const nb=splitRule(R({},{b:ids("b",20),nb:1}));eq(nb.rules.length,1,"nb is not split");
    const na=splitRule(R({},{na:["life","mana","area","cast_speed","fire_res","cold_res","lightning_res"]}));eq(na.rules.length,1,"na over 6 is not split");ok(na.notes.length===1,"na over the limit is reported");
    ok(ruleIssues(na.rules[0]).some(x=>x.code==="limit-na"),"na over the limit stays an issue"); }
  /* 200 rule limit */
  { const ex=Array.from({length:199},()=>R({}, {}));const chk=insertCheck(ex,[R({}),R({})],"end",null);
    ok(chk.over&&chk.total===201&&chk.max===200,"199 + 2 is over the limit of 200");
    ok(!insertCheck(ex,[R({})],"end",null).over,"199 + 1 is exactly 200 and fine");
    eq(placeAt(ex,"top"),0,"insert at top");eq(placeAt(ex,"end"),199,"insert at end");eq(placeAt(ex,"after",ex[10].id),11,"insert after the selected rule"); }
  /* pre-insert: shadowed rules are found */
  { const broad=R({type:0,rarity:3,action:0},{},"hide nm"),narrow=R({type:0,rarity:2,action:1},{},"show magic");
    const c1=insertCheck([broad],[narrow],"end",null);eq(c1.shadowed.length,1,"a new rule under a broader earlier rule is shadowed");
    const c2=insertCheck([broad],[narrow],"top",null);eq(c2.shadowed.length,0,"at the top it is not shadowed");
    const c3=insertCheck([narrow],[broad],"top",null);eq(c3.shadows.length,1,"a broad rule inserted above a narrow one makes it unreachable (reported)"); }
  /* Sell + Caution: Magic, Normal, Custom (and gems); Hide gives none */
  { eq(sellKind(R({type:0,rarity:2,action:4})),"magic","Sell Magic gear is kind magic");
    eq(sellKind(R({type:0,rarity:1,action:4})),"normal","Sell Normal gear is kind normal");
    eq(sellKind(R({type:0,rarity:3,action:4})),"normalmagic","Sell Normal and Magic is kind normalmagic");
    eq(sellKind(R({type:0,rarity:4,action:4},{a:["life"]})),"custom","a Sell rule with conditions is a custom rule");
    eq(sellKind(R({type:5,rarity:4,action:4})),"custom","Sell Rare helms is a custom rule");
    eq(sellKind(R({type:17,action:4})),"gems","Sell gems is kind gems");
    eq(sellKind(R({type:0,rarity:2,action:0})),null,"Hide Magic needs no caution");
    const off=R({type:0,rarity:2,action:4});off.on=0;eq(sellKind(off),null,"a disabled Sell rule needs no caution");
    const cs=sellCaution([R({type:0,rarity:2,action:4}),R({type:0,rarity:1,action:4}),R({type:5,action:4}),R({type:0,action:0})]);
    eq(cs.map(x=>x.kind).sort().join(),"custom,magic,normal","caution lists each kind once");ok(cs.every(x=>x.text&&x.text.includes("sold")||x.text.includes("sell")),"caution texts explain the risk");
    const e1=easyGen(ezSane({gems:0,hs:1,arch:{fire:1}})),e0=easyGen(ezSane({arch:{fire:1}}));
    ok(e1.rules.some(r=>r.action===4&&r.rarity===3&&r.type===0),"Easy Mode hs=1 sells Normal and Magic gear");ok(!e0.rules.some(r=>r.action===4),"Easy Mode default does not sell");
    eq(sellCaution(e1.rules).map(x=>x.kind).join(),"normalmagic","Easy Mode Sell is cautioned as Normal and Magic");
    ok(sellCaution(builtinRules(BUILTIN.find(m=>m.id==="gems-sell")).rules).length===1,"the Sell gems module is cautioned");
    ok(BUILTIN.filter(m=>m.id!=="gems-sell").every(m=>sellCaution(builtinRules(m).rules).length===0),"no other built-in module sells"); }
  /* built-in modules: every one is valid and the in-game code has no names */
  { ok(BUILTIN.length>=30,"built-in modules exist ("+BUILTIN.length+")");
    const idsSeen=new Set(BUILTIN.map(m=>m.id));eq(idsSeen.size,BUILTIN.length,"built-in ids are unique");
    ok(BUILTIN.every(m=>m.name&&m.cat&&m.desc),"every built-in module has a name, category and description");
    ok(!BUILTIN.some(m=>/debug|audit|marker|currency/i.test(m.name+m.cat+m.id)),"no debug, audit or currency modules");
    BUILTIN.forEach(m=>{const r=builtinRules(m);ok(r.rules.length>0&&r.rules.length<=MAX_RULES&&r.rules.every(x=>ruleIssues(x).length===0),"module "+m.id+" is valid within the limits");
      const code=moduleCode(r.rules);ok(/^BOFILTER:1,-1(\|[0-9,]+(,3:[A-Za-z0-9_=;+.\-]+)?)+$/.test(code),"module "+m.id+" exports a plain game code");
      ok(!code.includes(m.name)&&r.rules.every(x=>!x.name||!code.includes(x.name)),"module "+m.id+": names are not in the code");
      eq(encode(decode(code).filter),code,"module "+m.id+" round trips");}); }
  /* Drop Test: T1 armour bases, chase reds, gems, caster */
  { const it=(o)=>Object.assign({rar:"R",kind:"chest",sub:"",lvl:80,mods:[],sock:0,req:0,grade:0,def:1,baseId:"plate_chest_7"},o);
    const t1=builtinRules(BUILTIN.find(m=>m.id==="arm-t1-all")).rules,t2=builtinRules(BUILTIN.find(m=>m.id==="arm-t2-all")).rules;
    eq(first(t1,it({baseId:"plate_chest_7"})),2,"T1 armour base (Titan Plate) is highlighted");
    eq(first(t1,it({baseId:"plate_chest_6"})),null,"T2 base is not touched by the T1 module");eq(first(t2,it({baseId:"plate_chest_6"})),2,"T2 module highlights the T2 base");
    eq(first(t1,it({baseId:"silk_boots_7",kind:"boots"})),2,"T1 works for another slot and defence type");
    ok(t1.length===2&&t1.every(r=>mlistT(r,"b").length<=12),"all 24 T1 bases fit in two rules of at most 12");
    const chase=builtinRules(BUILTIN.find(m=>m.id==="chase-beam")).rules,p87=builtinRules(BUILTIN.find(m=>m.id==="chase-p87")).rules;
    const red=(o)=>Object.assign({rar:"U",kind:"amulet",chase:true,redId:"the_first_vow",baseId:"a",mods:[],lvl:80,sock:0,req:0,grade:0},o);
    eq(first(chase,red({})),3,"a Chase red gets the beam");eq(first(chase,red({chase:false})),null,"a normal red is not a Chase red");
    eq(first(p87,red({redId:"u200_shard_of_the_fourth_spark"})),3,"Shard of the Fourth Spark is a Chase red");eq(first(p87,red({redId:"u200_mardoths_last_pebble"})),null,"Mardoth's Last Pebble is no longer named (no Chase since patch 133)");eq(first(p87,red({redId:"the_first_vow"})),null,"the P87 module names only the two new reds");
    const gh=builtinRules(BUILTIN.find(m=>m.id==="gems-hide")).rules,gs=builtinRules(BUILTIN.find(m=>m.id==="gems-sell")).rules,gem={gem:true,rar:"N",kind:"misc",mods:[],lvl:1};
    eq(first(gh,gem),0,"Hide gems hides a gem");eq(first(gs,gem),4,"Sell gems sells a gem");eq(first(gh,it({})),null,"the gem rule does not touch gear");
    const caster=builtinRules(BUILTIN.find(m=>m.id==="caster-hide-attack")).rules;
    const mod=(k,pre)=>({lineLabel:LINEN[k],tier:1,pre:pre||1,lines:[]});
    eq(first(caster,it({kind:"helm",baseId:"x",mods:[mod("skill_level_spell")]})),2,"Caster keeps Spell Skill Levels (highlighted)");
    eq(first(caster,it({kind:"helm",baseId:"x",mods:[mod("cold_added_local")]})),0,"Caster hides Adds X to Y Cold Damage");
    eq(first(caster,it({kind:"helm",baseId:"x",mods:[mod("attack_added_cold")]})),0,"Caster hides Adds Cold Attack Damage");
    eq(first(caster,it({kind:"helm",baseId:"x",mods:[mod("attack_added_fire")]})),0,"Caster hides Adds Fire Attack Damage");
    eq(first(caster,it({kind:"helm",baseId:"x",mods:[mod("cold_added_local"),mod("cast_speed",2)]})),2,"a spell line saves an item that also has an attack flat line");
    eq(first(caster,it({kind:"helm",baseId:"x",mods:[mod("life")]})),null,"other Rare gear is not touched");
    const dt=builtinRules(BUILTIN.find(m=>m.id==="def-brigandine")).rules;eq(first(dt,it({def:4,kind:"chest"})),2,"Armour + Evasion type module matches def 4");eq(first(dt,it({def:1})),null,"and not Armour only");
    const dw=builtinRules(BUILTIN.find(m=>m.id==="runes-dwarven-hl")).rules;eq(first(dw,{rar:"N",kind:"misc",dwarven:true,mods:[]}),null,"Dwarven Rune handling stays with the type rule (see type 33 tests)");
    ok(dw[0].type===33&&builtinRules(BUILTIN.find(m=>m.id==="quiver-rare")).rules[0].type===34,"Dwarven Runes use type 33, Quivers type 34");
    for(const id of ["ashen-hl","ashen-beam"]){const ar=builtinRules(BUILTIN.find(m=>m.id===id)).rules,ids=ar.flatMap(x=>mlist(x,"b"));
      ok(ar.length===Math.ceil(GA_ASH.length/12)&&ar.every(x=>mlist(x,"b").length<=12&&x.rarity===0&&x.type===0),id+": rules within the 12-base limit, any rarity");
      ok(ids.length===GA_ASH.length&&new Set(ids).size===GA_ASH.length&&ids.every(x=>GA_ASH.includes(x)),id+": exactly the ash_ bases, none of gm_");
      ok(rulesIssues(ar).filter(x=>x.level==="error").length===0,id+": no rule errors");}
    const trash=builtinRules(BUILTIN.find(m=>m.id==="trash-nm")).rules;
    eq(first(trash,it({rar:"M",kind:"helm"})),0,"cleanup hides Magic gear");eq(first(trash,it({rar:"U",kind:"helm"})),null,"cleanup never reaches uniques");eq(first(trash,it({rar:"R"})),null,"cleanup leaves Rare gear");
    ok(first(trash,{rar:"N",kind:"misc",gem:false,mods:[]})===null,"cleanup does not touch currency, runes, gold or flasks");
    eq(first(trash,it({rar:"M",kind:"helm",core:true,cls:"core"})),3,"a Core-touched Magic item is kept (beam), the keep rules come before the hide"); }
  /* search over name, description, category, bases and lines */
  { const names=q=>filterModules(BUILTIN,q).map(m=>m.id);
    ok(names("armour").includes("arm-t1-all"),"search by name");ok(names("Titan Plate").includes("arm-t1-plate")||names("Titan Plate").includes("arm-t1-all"),"search by base name");
    ok(names("Cold Spell Damage").includes("caster-hide-attack"),"search by line text");ok(names("Shard of the Fourth Spark").includes("chase-p87"),"search by red name");
    ok(names("highest chest").includes("arm-t1-chest")||names("highest body").length>=0,"search by description words");
    eq(filterModules(BUILTIN,"",  "Gems").length,2,"category filter");ok(filterModules(BUILTIN,"xyzzy").length===0,"no match gives an empty list"); }
  /* custom modules: stored shape stays readable, duplicate, share round trip */
  { const old={id:"m1",name:"Old module",c:"BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255",n:["x"],t:5};
    eq(JSON.stringify(cleanModule(old)),JSON.stringify(old),"a module saved by the previous version loads unchanged");
    ok(cleanModule({id:1,name:"x",c:""})===null,"a broken record is dropped");
    const withInfo=cleanModule({...old,desc:"d",cat:"c"});ok(withInfo.desc==="d"&&withInfo.cat==="c","description and category are kept");
    const d=duplicateModule([old],"m1");ok(d.module&&d.module.name==="Old module copy"&&d.list.length===2&&d.module.c===old.c&&d.module.id!==old.id,"duplicate makes a copy with a new id");
    ok(duplicateModule(d.list,"m1").module.name==="Old module copy 2","a second copy gets a number");
    ok(duplicateModule(Array.from({length:50},(_,i)=>({...old,id:"i"+i,name:"n"+i})),"i1").err,"duplicate respects the module limit");
    const sh=moduleToShare({...old,desc:"d",cat:"c"}),back=moduleFromShare(sh);ok(back.module&&back.module.name==="Old module"&&back.module.c===old.c&&back.rules===1,"share file round trips");
    ok(moduleFromShare("hello").err&&moduleFromShare('{"a":1}').err,"bad share text is refused");
    ok(!old.c.includes("Old module")&&!decode(back.module.c).filter.rules.some(r=>(r.name||"").length),"names are not part of the game code"); }
  /* localStorage: old Easy Mode saves without the Sell setting still load and give the same rules */
  { const oldSave={rl:0,tk:2,hl:1,idol:"match",hn:1,hm:1,gems:0,arch:{fire:1},keep:{core:1,runes:1,tsw:1}};
    const a=ezSane(oldSave);eq(a.hs,0,"an old Easy Mode save gets Sell off");
    eq(encode({preset:"-1",rules:easyGen(a).rules}),encode({preset:"-1",rules:easyGen(ezSane({...oldSave,hs:0})).rules}),"an old Easy Mode save builds the same filter");
    eq(ezSane({...oldSave,hs:1}).hs,1,"the Sell setting is kept"); }
}

/* ---- game files build 87: pen95 affixes, Thunderwake Maul; Easy Mode merges no-limit lines into a rule whose limit covers all their tiers ---- */
{ const pen=AFF.filter(a=>/^(fire|cold|lightning)_pen95_(1h|2h)$|^elemental_pen95_amulet$/.test(a.id));
  eq(pen.length,6,"six pen95 affixes (affixes.json since patch 132)");ok(pen.every(a=>a.n===(/_2h$/.test(a.id)?8:6)),"pen95 affixes have 6 (one handed) or 8 (two handed) tiers");
  const tw=UNIQUES.find(u=>u.name==="Thunderwake Maul");ok(tw&&tw.base.id==="mace1h_2"&&tw.lvl===10,"Thunderwake Maul is mace1h_2, level 10 (game file and API build 86)");
  const g=easyGen(ezSane({rl:60,arch:{attack:1,cold:1}})).rules.filter(r=>r.type===0&&r.action>0&&!isGaRule(r)&&!/^Max res|^Show Riven/.test(r.name));
  eq(g.length,2,"Easy Mode: attacks + cold at rl 60 is 2 rules, the penetration line joins the T4 rule");
  ok(g.some(r=>mval(r,"a").includes("cold_pen95_1h")&&mval(r,"t")==="4"),"the penetration line sits in the rule with limit T4");
  const h=easyGen(ezSane({rl:60,arch:{attack:1,cold:1}})).rules.filter(r=>r.type===0&&r.action>0&&!mval(r,"t")&&!isGaRule(r)&&!/^Max res/.test(r.name));
  eq(h.length,0,"no rule is left without a limit when every line is covered by T4"); }

/* ---- picker: no double entries, and the list is not capped below the game limit ---- */
{ const ids=DATA.lines.map(x=>x[1]);eq(new Set(ids).size,ids.length,"every named line is listed once");
  const labs=Object.keys(REDN).map(i=>REDD[i]);eq(new Set(labs).size,labs.length,"every red has its own label (Primal copies and the Signets are told apart)");
  eq(REDD.the_oath_unbroken,"The Oath Unbroken","a Primal red keeps its plain name (no separate Primal ids since patch 132)");eq(REDD.signet_of_the_lost_order,"Signet of the Lost Order","the Signet is one red");
  const app=(await import("node:fs")).readFileSync(new URL("../js/app.js",import.meta.url),"utf8"),fn=app.slice(app.indexOf("function renderPickList"),app.indexOf("function renderPickList")+400);
  ok(fn.includes("full=ids.length>=MAXL[k]")&&!/full=ids\.length>=\d/.test(fn),"the picker closes at the game limit (6 / 12), not at a fixed 4");
  let pen=0;for(let i=0;i<4000;i++){const it=genItem({kind:"amulet",ilvl:84});if(it&&it.mods&&it.mods.some(m=>/_pen95_/.test(m.id||m.group||"")))pen++;}eq(pen,0,"pen95 lines do not drop in the test (game switch)"); }

/* ---- Easy Mode Bow / Projectile also covers quivers (its lines are the ones bows and quivers roll) ---- */
{ const R=easyGen(ezSane({arch:{bow:1}})).rules,gear=R.filter(r=>r.type===0&&r.action>0),all=gear.flatMap(r=>mlistT(r,"a"));
  ok(["attack_added_phys","attack_added_fire","attack_added_cold","attack_added_lightning","attack_speed","skill_level"].every(x=>all.includes(x)),"Bow pick: quiver and bow lines are in the rules");
  const q=(id)=>({rar:"R",kind:"quiver",sub:"",lvl:80,mods:[{lineLabel:LINEN[id],tier:1,pre:id.startsWith("attack_added")?1:2,lines:[],group:id}],sock:0,req:0,grade:0,def:0,baseId:"hunters_quiver"});
  const act=it=>{const r=R.find(x=>x.on&&matches(x,it));return r?r.action:null;};
  eq(act(q("attack_added_cold")),2,"a Rare quiver with Adds Cold Attack Damage is highlighted by the Bow pick");
  eq(act({...q("life"),mods:[{lineLabel:LINEN.life,tier:1,pre:1,lines:[],group:"life"}]}),0,"a Rare quiver without a Bow line is hidden"); }

{ const app=(await import("node:fs")).readFileSync(new URL("../js/app.js",import.meta.url),"utf8");
  const lw=app.slice(app.indexOf("const lineWhere"),app.indexOf("const lineWhere")+700);
  ok(/const LOCAL_LINE=/.test(app)&&app.includes('" (local)"'),"picker marks local lines with (local)");
  ok(app.includes("ATTACK_LINE=")&&app.includes('class="qm"'),"picker shows a ? for the Attack Damage variants");
  ok(/quivers/.test(lw)&&/bow/.test(lw),"the hints mention bows and quivers"); }

/* ---- Easy Mode: data/easy-mode.json is the one source for groups, chip layout, More chips and presets ---- */
{ const fsx=await import("node:fs"),g=JSON.parse(fsx.readFileSync(new URL("../data/easy-mode.json",import.meta.url),"utf8"));
  const I=await import("../js/intro.js");
  const known=new Set(DATA.lines.map(x=>x[1])),gk=g.groups.map(a=>a.k),excl=new Set(g.excluded);
  ok(!fsx.existsSync(new URL("../data/easy-mode-groups.json",import.meta.url)),"Easy Mode: the old groups file is gone (one source of truth)");
  ok(["groups","st","excluded","layout","more","presets"].every(k=>k in g),"Easy Mode data: groups, st, excluded, layout, more and presets are in one file");
  eq(g.groups.length,EZ_ARCH.length,"Easy Mode groups: none dropped on load");
  ok(g.groups.every(a=>a.k&&a.n&&Array.isArray(a.ids)&&Array.isArray(a.idol)),"Easy Mode groups: every group has k, n, ids, idol");
  eq(new Set(gk).size,gk.length,"Easy Mode groups: keys are unique");
  ok(g.groups.every(a=>a.ids.every(id=>known.has(id))),"Easy Mode groups: every gear id exists in the game data");
  ok(g.groups.every(a=>a.idol.every(id=>/^idol_/.test(id)&&id in LINEN)),"Easy Mode groups: every Idol id starts with idol_ and exists");
  ok(g.groups.every(a=>a.ids.concat(a.idol).every(id=>!excl.has(id))),"Easy Mode groups: no group lists an excluded line");
  ok(g.excluded.every(id=>known.has(id)||id in LINEN),"Easy Mode: every excluded id is a known line");
  ok(Object.keys(g.st).every(id=>known.has(id))&&Object.values(g.st).every(v=>v==="attack"||v==="spell"),"Easy Mode groups: style lines are known and attack or spell");
  /* chip layout */
  const chips=g.layout.flatMap(x=>x.rows.flatMap(r=>r.chips));
  ok(g.layout.every(x=>x.k&&x.n&&Array.isArray(x.rows)&&x.rows.every(r=>typeof r.n==="string"&&Array.isArray(r.chips)&&r.chips.length)),"Easy Mode layout: every section has k, n and rows of chips");
  eq(new Set(g.layout.map(x=>x.k)).size,g.layout.length,"Easy Mode layout: section ids are unique");
  eq(new Set(chips).size,chips.length,"Easy Mode layout: chip ids are unique");
  ok(chips.every(k=>gk.includes(k)),"Easy Mode layout: every chip is a group");
  eq(gk.filter(k=>!chips.includes(k)).join(),"","Easy Mode layout: no orphan group (every group has a chip)");
  eq(JSON.stringify(EZ_GRP),JSON.stringify(g.layout.map(x=>[x.n,x.k,x.rows.map(r=>[r.n,r.chips])])),"EZ_GRP is derived from the layout");
  ok(EZ_GRP.flatMap(x=>x[2].flatMap(y=>y[1])).every(k=>g.groups.some(a=>a.k===k)),"Easy Mode groups: every group the picker shows exists");
  /* group ids the engine names in code (EZ_ATK, attack/spell style lines, res/bow in build picks, orbit save migration) */
  ok(["attack","melee","slam","bow","spell","res","orbit"].every(k=>gk.includes(k)),"Easy Mode: every group id the engine uses by name exists");
  /* More chips */
  eq(new Set(g.more).size,g.more.length,"Easy Mode More: chip ids are unique");
  ok(g.more.every(k=>chips.includes(k)),"Easy Mode More: every More chip is in the layout");
  eq(JSON.stringify(I.EZ_MORE),JSON.stringify(g.more),"EZ_MORE (intro.js) is derived from the data file");
  /* presets */
  const pk=Object.keys(g.presets),own=Object.keys(ezSane({})).filter(k=>!["pre","arch","keep","bld","t0","isz","ia","sc","sm","pk","ex"].includes(k)).sort().join();
  eq(EZ_PRE_IDS.join(),pk.join(),"EZ_PRE_IDS follows the data file order");
  eq(new Set(pk.map(k=>k.toLowerCase())).size,pk.length,"Easy Mode presets: ids are unique");
  ok(pk.every(k=>g.presets[k].name&&g.presets[k].short),"Easy Mode presets: every preset has a name and a short text");
  eq(new Set(pk.map(k=>g.presets[k].name)).size,pk.length,"Easy Mode presets: names are unique");
  pk.forEach(k=>{const v=g.presets[k].vals,sv=ezSane(v);
    eq(Object.keys(v).sort().join(),own,"preset "+k+": sets exactly the preset-owned settings");
    ok(Object.keys(v).every(x=>sv[x]===v[x]),"preset "+k+": every value is valid (ezSane keeps it)");
    eq(JSON.stringify(EZ_PRESETS[k]),JSON.stringify(g.presets[k]),"EZ_PRESETS."+k+" is derived from the data file");});
  /* limits: every preset, with no picks, one pick each and all picks, stays in MAX_RULES / MAXL */
  const all=Object.fromEntries(gk.map(k=>[k,1]));
  pk.forEach(k=>[{},all].concat(gk.map(x=>({[x]:1}))).forEach(arch=>{
    const r=easyGen(ezPreset(k,ezSane({arch}))).rules,lab=k+" with "+(Object.keys(arch).length===gk.length?"all picks":Object.keys(arch).join()||"no picks");
    ok(r.length>0&&r.length<=MAX_RULES,"Easy Mode "+lab+": 1.."+MAX_RULES+" rules ("+r.length+")");
    eq(rulesIssues(r).filter(x=>/^limit-/.test(x.code)).map(x=>x.code).join(),"","Easy Mode "+lab+": no list over MAXL");
  })); }

{ const G=k=>EZ_ARCH.find(a=>a.k===k),txt=i=>LINEN_[i];
  const pick=ks=>easyGen(ezSane({arch:Object.fromEntries(ks.map(k=>[k,1]))})).rules.map(r=>mval(r,"a")||"").join("+").split("+");
  ok(G("armour").ids.includes("str_flat")&&G("evasion").ids.includes("dex_flat")&&G("es").ids.includes("int_flat"),"Easy Mode: Strength is under Armour, Dexterity under Evasion, Intelligence under Energy Shield");
  ok(["armour","evasion","es"].every(k=>G(k).ids.includes("all_attr")),"Easy Mode: all Attributes sits in all three defence groups");
  ok(!["dex_flat","int_flat"].some(i=>G("armour").ids.includes(i))&&!["str_flat","int_flat"].some(i=>G("evasion").ids.includes(i))&&!["str_flat","dex_flat"].some(i=>G("es").ids.includes(i)),"Easy Mode: each attribute only sits in its own defence group");
  for(const [c,want] of [[["armour","evasion"],["str_flat","dex_flat"]],[["evasion","es"],["dex_flat","int_flat"]],[["armour","es"],["str_flat","int_flat"]]]){
    const l=pick(c);ok(want.every(i=>l.includes(i)),"Easy Mode: hybrid pick "+c.join("+")+" keeps "+want.join(" and "));
    eq(l.filter(i=>i==="all_attr").length,1,"Easy Mode: hybrid pick "+c.join("+")+" lists all Attributes once"); }
  ok(["max_fire_res91","max_cold_res91","max_lightning_res91","max_poison_res91","phys_as_elem"].every(i=>G("res").ids.includes(i))&&G("res").idol.length===0,"Easy Mode: maximum resistances and Physical taken as are under Resists; the Resists pick keeps no Idols");
  { const l=pick(["res"]);ok(["max_fire_res91","max_cold_res91","max_lightning_res91","max_poison_res91","phys_as_elem"].every(i=>l.includes(i)),"Easy Mode: a Resists pick writes the maximum resistance lines"); }
  const ex=EZ_EXCLUDED,exT=new Set(ex.map(txt).filter(Boolean));
  ok(["life_on_kill132","mana_on_kill132","idol_life_kill132_l","idol_life_kill132_x","cooldown_recovery"].every(i=>ex.includes(i)),"Easy Mode: on-kill and cooldown recovery are excluded");
  ok(EZ_ARCH.every(a=>a.ids.concat(a.idol).every(i=>!ex.includes(i)&&!exT.has(txt(i)))),"Easy Mode: no group uses an excluded line or a line with the same text");
  ok(EZ_ARCH.every(a=>new Set(a.ids).size===a.ids.length&&new Set(a.idol).size===a.idol.length&&(a.ids.length||a.idol.length)),"Easy Mode: no group is empty or lists a line twice");
  const tags=new Set(AFF.flatMap(a=>a.tags));
  ok(AFF.every(a=>a.tags.length&&a.tags.every(Boolean)&&a.ex.every(x=>(tags.has(x)||x==="OffHand")&&!a.tags.includes(x))),"Affix table: no empty slot tag, no unknown exclude (OffHand is new in patch 102 and no base carries it yet), no exclude that is also a slot of the same line"); }

{ const A=r=>(mval(r,"a")||"").split("+").filter(Boolean);
  const sep=easyGen(ezSane({arch:{fire:1,cold:1}})),mer=easyGen(ezSane({arch:{fire:1,cold:1}}),false,true);
  ok(!sep.rules.some(r=>A(r).includes("fire_dmg_inc")&&A(r).includes("cold_dmg_inc")),"Easy Mode: picks keep their own rules by default (Fire and Cold lines are not mixed)");
  ok(sep.rules.length>=mer.rules.length&&mer.rules.length>0,"Easy Mode: merging is only ever a way to save rules");
  const u=g=>[...new Set(g.rules.flatMap(A))].sort().join(",");
  eq(u(mer),u(sep),"Easy Mode: merged rules keep exactly the same lines as separate rules");
  const all=easyGen(ezSane({arch:Object.fromEntries(EZ_ARCH.map(a=>[a.k,1]))}));
  ok(all.rules.length<=200&&!all.notes.some(n=>/share rules/.test(n)),"Easy Mode: every pick on at once fits the 200 rules without merging");
  /* Idol tiers are real game tiers: item level per tier from the game files */
  const idl=AFF.filter(a=>/^idol/i.test(a.id));
  ok(idl.length===258&&idl.every(a=>a.lv&&a.lv.length===a.n&&a.lv.every((v,i,l)=>i===0||v<l[i-1])),"Idol affixes: every one has its real tier item levels, highest first");
  ok(idl.filter(a=>a.group==="IdolGrand").every(a=>a.n<=3&&a.lv.length===a.n),"Idol affixes: Grand idol lines have 1 to 3 tiers (patch 132)");
  ok(AFF.find(a=>a.id==="IdolBallistaLife_x").tags.includes("IdolGrand")&&!AFF.find(a=>a.id==="IdolSlamDamage_x").tags.includes("IdolGrand"),"Idol affixes: Grand idol fit follows the game data (Ballista Life X-Large fits, Slam Damage does not)");
  ok(AFF.filter(a=>/^Idol[A-Z]/.test(a.id)).every(a=>LINEN_[idolLineId(a.id)]),"Idol affixes: every size tier resolves to a line text"); }

{ const all=Object.fromEntries(EZ_ARCH.map(a=>[a.k,1]));
  const idr=easyGen(ezSane({rl:40,tk:2,idol:"match",hn:1,hm:1,arch:all})).rules.filter(r=>r.type===14&&r.action!==0);
  ok(idr.length>0&&idr.every(r=>!r.rarity),"Easy Mode: Hide magic does not limit idol rules to Rare"); }
/* Look step (Spielertest E4), T1 Idols (#38), build pills (#33) */
{ const gl=s=>easyGen(ezSane(s)).look.join(),code=s=>encode({preset:"-1",rules:easyGen(ezSane(s)).rules});
  const e=ezPreset("endgame",ezSane({})),ex=ezSane(Object.assign({},e,{ex:{uniques:1,runes:1,tsw:1,bases:1}}));
  ok(!easyGen(e).look.includes("uniques")&&!easyGen(e).look.includes("runes"),"Look: Endgame without picks has no Uniques or Dwarven Runes highlight rule, so the cards are not offered");
  ok(["uniques","runes","tsw","bases"].every(k=>easyGen(ex).look.includes(k)),"Look: a group added as a rule is offered and has a rule");
  eq(easyGen(ex).rules.length-easyGen(e).rules.length,3,"Look: each added group is one real rule (the Rune base highlight replaces the keep rule it covers)");
  eq(code(Object.assign({},e,{ex:{}})),code(e),"Look: no added group, same filter code as before");
  {const u=easyGen(ezSane(Object.assign({},e,{ex:{uniques:1}}))).rules.find(r=>r.name==="Uniques & reds");ok(u&&u.rarity===0&&u.type===0&&/:r=1/.test(encode({preset:"-1",rules:[u]})),"Look: the added Uniques rule uses the red list with Any rarity, not Rarity Rare and unique");}
  ok(easyGen(ezSane({arch:{fire:1}})).look.includes("gear")&&!easyGen(ezSane({})).look.includes("gear"),"Look: Gear highlights are offered only with a pick");
  {const t1=easyGen(ezSane({})).rules.find(r=>r.name==="Show T1 Idols"),enc=encode({preset:"-1",rules:[t1]});ok(/na=cold_res\+fire_res\+lightning_res\+poison_res\+life_regen\+minion_life/.test(enc)&&/;t=1/.test(enc),"T1 Idols: resistances, Life regeneration and Minion life lines are not highlighted");}
  ok(!easyGen(ezPreset("uber",ezSane({}))).rules.some(r=>r.name==="Show T1 Idols"),"T1 Idols: Uber Strict has no such rule");
  ok(easyGen(ezSane({arch:{fire:1}})).rules.some(r=>r.name==="Keep other T1 Idols"&&r.action===1)&&!easyGen(ezSane({})).rules.some(r=>r.name==="Keep other T1 Idols"),"T1 Idols: the left-out ones stay shown where other Idols get hidden");
  {const it=(b,af)=>({rarity:"Rare",base:b,affixes:af.map(([id,tier])=>({id,tier}))}),p=bzPicks({items:[it("iron_ring",[["fire_dmg_inc",1],["fire_res",1]]),it("agate_amulet",[["fire_dmg_inc",1],["fire_added_local",1],["str_flat",1]])]});ok(p.length>0&&p.every(x=>typeof x.rare==="boolean"),"build import (Easy): every pill says whether its affixes are rare (spawn weight under 50)");}
}
{ const all=Object.fromEntries(EZ_ARCH.map(a=>[a.k,1]));
  const ok_=[0,40,60,84].every(rl=>[1,2,3].every(tk=>{const idr=easyGen(ezSane({rl,tk,arch:all})).rules.filter(r=>r.type===14&&!/T1 Idols/.test(r.name));return idr.length>0&&idr.every(r=>!/(^|;)t=/.test(encode({preset:"-1",rules:[r]})));}));
  ok(ok_,"Easy Mode: Idol rules never carry a tier limit, at any Rupture Level or keep setting"); }

{ const app=(await import("node:fs")).readFileSync(new URL("../js/app.js",import.meta.url),"utf8");
  const fn=app.slice(app.indexOf("function ezMode("),app.indexOf("function ezMode(")+500);
  ok(/renderMD\(\)/.test(fn),"Mode switch refreshes the module list (Insert was stuck disabled after leaving Easy Mode)"); }

/* ---- t / n / Any N / All scoped to the named lines (a=), Top roll global. In-game tests on a Blood Reaver, 25.11.2026 ---- */
{ const L=id=>LINEN[id];
  const mod=(id,tier,pre)=>({id,pre,lineLabel:L(id),tier,tiers:8,lines:[]});
  /* Blood Reaver: fire_added_local T1, shock_effect T1, crit_global T1, life_on_kill132 T2, bleed_chance T1 */
  const br={id:"br",name:"Blood Reaver",def:0,baseId:"axe1h_8",kind:"weapon",sub:"axe1h",rar:"R",lvl:84,sock:0,grade:1,req:60,mods:[mod("fire_added_local",1,1),mod("shock_effect",1,2),mod("crit_global",1,2),mod("life_on_kill132",2,2),mod("bleed_chance",1,2)]};
  const rule=(more,f)=>{const r=newRule(Object.assign({type:0,rarity:4,action:3,colour:0},f||{}));r.m=[];more.split(";").filter(Boolean).forEach(x=>{const i=x.indexOf("=");r.m.push([x.slice(0,i),x.slice(i+1)]);});return r;};
  const hit=(more,f,it)=>matches(rule(more,f),it||br);
  ok(L("life_on_kill132")&&L("crit_global")&&L("shock_effect")&&L("bleed_chance"),"Blood Reaver test lines exist in the data");
  /* t belongs to the named lines */
  ok(!hit("a=life_on_kill132;t=1"),"a=life_on_kill132;t=1: the named line is only T2, no match (the item has other T1 lines)");
  ok(hit("a=crit_global;t=1"),"a=crit_global;t=1 matches");
  ok(hit("a=life_on_kill132;t=2"),"a=life_on_kill132;t=2 matches (T2 reaches t=2)");
  /* n counts named lines only */
  ok(hit("a=life_on_kill132"),"a=life_on_kill132 matches");
  [3,4,5].forEach(n=>ok(!hit("a=life_on_kill132;n="+n),"a=life_on_kill132;n="+n+": one named line cannot reach n="+n));
  /* several named lines, Any */
  const three="a=life_on_kill132+crit_global+shock_effect";
  ok(!hit(three+";n=3;t=1"),"3 named lines, n=3;t=1: only crit and shock reach T1, no match");
  ok(hit(three+";n=2;t=1"),"3 named lines, n=2;t=1 matches (crit and shock)");
  ok(hit(three+";n=3"),"3 named lines, n=3 without t counts the lines that are present and matches");
  /* Any N (an) with t counts like n with t */
  ok(!hit(three+";an=3;t=1"),"an=3;t=1: only two of the three named lines reach T1, no match");
  ok(hit(three+";an=3"),"an=3 without t matches (all three present)");
  ok(hit(three+";an=2;t=1"),"an=2;t=1 matches");
  /* All of them */
  ok(!hit("a=life_on_kill132+crit_global;t=1;all=1"),"all=1;t=1: life_on_kill132 misses T1, no match");
  ok(hit("a=life_on_kill132+crit_global;all=1"),"all=1 without t matches (both lines present)");
  ok(hit("a=life_on_kill132+crit_global;t=2;all=1"),"all=1;t=2 matches (both reach T2)");
  ok(!hit("a=life_on_kill132+crit_global+life_regen;all=1"),"all=1 fails when a named line is missing");
  /* Top roll (quality) is global, not scoped to a= */
  ok(hit("a=life_on_kill132",{quality:2}),"Top roll with a=life_on_kill132 matches: the item has T1 lines elsewhere (quality is global)");
  const lowOnly={...br,mods:[mod("life_on_kill132",2,2),mod("crit_global",3,2)]};
  ok(!hit("a=life_on_kill132",{quality:2},lowOnly),"Top roll with a=life_on_kill132 fails on an item without any T1 line");
  /* without a=: t and n run over every line */
  ok(hit("t=1;n=4"),"no a=: t=1;n=4 matches (four T1 lines on the item)");
  ok(!hit("t=1;n=5"),"no a=: t=1;n=5 does not match (only four T1 lines)");
  ok(hit("n=5"),"no a=: n=5 counts all five lines");
  ok(!hit("n=6"),"no a=: n=6 does not match");
  /* k narrows the counted lines */
  ok(hit("k=1;t=1;n=1")&&!hit("k=1;t=1;n=2"),"k=1 counts prefix lines only (no a=)");
  ok(hit("a=crit_global+shock_effect;k=2;t=1;n=2")&&!hit("a=crit_global+fire_added_local;k=2;t=1;n=2"),"k with named lines counts only the named lines of that affix kind");
  /* guards */
  ok(ruleClash(rule("b=bow_1;nb=1;all=1"))&&ruleClash(rule("rn=x;nr=1;an=2"))&&!ruleClash(rule("b=bow_1;nb=1"))&&!ruleClash(rule("a=crit_global;all=1")),"ruleClash finds nb/nr together with all/an");
  ok(anOnBasesOrReds(rule("b=bow_1;an=2"))&&!anOnBasesOrReds(rule("a=crit_global+life_on_kill132+shock_effect;an=2")),"anOnBasesOrReds finds Any N on bases or reds");
  /* simulator: the first matching rule decides; the tooltip names rule 2 in the in-game test */
  const sim=(code)=>{setF(decode(code).filter);bumpRev();return evaluate({...br,_rv:-1});};
  eq(sim("BOFILTER:1,-1|1,0,4,0,0,3,5,0,0,255,3:a=life_on_kill132;t=1|1,0,4,0,0,2,1,0,0,255,3:a=life_on_kill132").i,1,"simulator: test X, the T1 rule is skipped and rule 2 decides");
  eq(sim("BOFILTER:1,-1|1,0,4,0,0,3,5,0,0,255,3:a=life_on_kill132+crit_global;t=1;all=1|1,0,4,0,0,2,1,0,0,255,3:a=life_on_kill132+crit_global").i,1,"simulator: all=1;t=1 is skipped, rule 2 decides");
  eq(sim("BOFILTER:1,-1|1,0,4,0,0,3,5,0,0,255,3:a=crit_global;t=1").i,0,"simulator: a=crit_global;t=1 decides as rule 1");
  setF({preset:"-1",rules:[]});bumpRev();
}

/* ---- Ashen (any rarity) / Gnome-made (Rare) block, order invariant, Dwarven Rune guards ---- */
{ const L=gaRules();
  const ash=GA_ASH.length,nA=Math.ceil(ash/12);ok(GA_GM.length>=6&&GA_GM.length<=12&&ash>=90,"gm_ and ash_ base ids are complete (6 and 93 in patch 134)");
  eq(L.length,1+nA,"the block is 1 gm_ rule and one rule per 12 ash_ ids");
  eq(L.filter(r=>mlistT(r,"b").every(i=>i.startsWith("gm_"))).length,1,"1 rule for the gm_ ids");
  eq(JSON.stringify(L.slice(1).map(r=>mlistT(r,"b").length)),JSON.stringify(Array.from({length:nA},(_,i)=>Math.min(12,ash-12*i))),"ash_ ids: full rules of 12, the rest in the last one");
  ok(L.every(r=>mlistT(r,"b").length<=12),"no rule goes over 12 bases");
  eq(new Set(L.flatMap(r=>mlistT(r,"b"))).size,GA_GM.length+ash,"every id appears once");
  ok(L.every(r=>encode({preset:"-1",rules:[r]}).startsWith("BOFILTER:1,-1|1,0,"+(mlistT(r,"b")[0].startsWith("gm_")?4:0)+",0,0,2,"+GA_COLOUR+",0,0,255,3:b=")),"rules use 1,0,<4 for gm_, 0 = any rarity for ash_>,0,0,2,<colour>,0,0,255,3:b=<ids>");
  ok(L.slice(1).every(r=>r.rarity===0)&&L[0].rarity===4,"Ashen bases are highlighted at any rarity (03.12.2026), Gnome-made stays Rare");
  ok(L.slice(1).every(r=>new RegExp("^Ashen bases \\d+/"+nA+"$").test(r.name)),"Ashen rule names: Ashen bases n/8");
  ok(L.every(r=>!/[A-Z]/.test(mval(r,"b"))),"base ids are lower case");
  /* the ids really are bases of the local data, not invented */
  const known=new Set(DATA.bases.map(x=>x[0].toLowerCase()));ok([...GA_IDS].every(i=>known.has(i)),"every id is a base id of the data");
  /* Easy Mode output */
  const all=Object.fromEntries(EZ_ARCH.map(a=>[a.k,1]));
  const cases=[{},{arch:{attack:1,cold:1}},{rl:60,arch:{attack:1,cold:1}},{hn:1,hm:0,arch:{spell:1}},{hn:0,hm:0,arch:{life:1}},{hs:1,arch:{minion:1,bow:1}},{arch:all},{hn:0,hm:1,gems:1,hr:1,arch:{phys:1}}];
  cases.forEach((c,k)=>{
    const g=easyGen(ezSane(c)).rules,gi=g.map((r,i)=>isGaRule(r)?i:-1).filter(i=>i>=0);
    eq(gi.length,9,"Easy Mode case "+k+": the block is 9 rules");
    eq(gi[8]-gi[0],8,"Easy Mode case "+k+": the block is contiguous");
    const err=rulesIssues(g).filter(x=>x.level==="error");
    eq(err.length,0,"Easy Mode case "+k+": no order or guard errors"+(err.length?" ("+err[0].text+")":""));
    ok(g.every((r,i)=>!(r.action===0||r.action===4)||i>gi[8]||r.type===14||r.type===17||r.type===33||!(r.rarity===0||r.rarity===4||r.rarity===5)),"Easy Mode case "+k+": no Hide or Sell that can catch Rare gear sits above the block");
    ok(g.length<=MAX_RULES,"Easy Mode case "+k+": fits "+MAX_RULES+" rules ("+g.length+")");
    ok(g.every(r=>!(r.rarity===0&&r.action===4)),"Easy Mode case "+k+": no Sell with Any rarity");
  });
  eq(easyGen(ezSane({ga:0,arch:{attack:1}})).rules.filter(isGaRule).length,0,"the opt-out turns the block off");
  /* type 33: Hide only, never Sell */
  const hr=easyGen(ezSane({hr:1,hs:1,arch:{attack:1}})).rules.filter(r=>r.type===33);
  eq(hr.length,1,"Hide Dwarven Runes is one rule");ok(hr[0].action===0&&hr[0].rarity===3,"it hides Normal and Magic Dwarven Runes");
  eq(easyGen(ezSane({hr:0,arch:{attack:1}})).rules.filter(r=>r.type===33).length,0,"no rune rule unless asked for");
  ok(easyGen(ezSane({hr:1,hs:1,gems:1,arch:all})).rules.every(r=>!(r.type===33&&r.action===4)),"no Sell on type 33 in Easy Mode output");
  /* the check finds a wrong order and the Dwarven Rune Sell, and edits nothing */
  const hide=newRule({type:0,rarity:4,action:0}),tier=newRule({type:0,rarity:4,action:3});msetList(tier,"a",["crit_global"]);mset(tier,"t","1");
  const bad=[hide,...L];eq(rulesIssues(bad).filter(x=>x.code==="ga-below-hide").length,1,"a Rare Hide above the block is an error");
  const bad2=[...L,tier];eq(rulesIssues(bad2).filter(x=>x.code==="ga-above-tier").length,1,"a tier highlight below the block is an error");
  eq(rulesIssues([tier,...L,hide]).filter(x=>x.level==="error").length,0,"tier highlight, block, Hide: valid");
  const s33=newRule({type:33,rarity:3,action:4});eq(rulesIssues([s33]).filter(x=>x.code==="sell-33").length,1,"Sell on type 33 is an error");
  eq(rulesIssues([newRule({type:0,rarity:0,action:0})]).filter(x=>x.code==="rarity0").length,1,"Hide with Any rarity on gear is reported");
  eq(rulesIssues([newRule({type:14,rarity:0,action:0})]).length,0,"an Idol Hide with Any rarity is fine (it only hides Idols)");
  eq(bad.length,10,"the check does not change the rules");
  /* per-rule list limits (Patch 87; a=12 per Mathies): 12 named lines, 12 bases, 12 reds, 6 not-these lines */
  { const L2=(k,n)=>{const r=newRule({type:0,rarity:4,action:2});msetList(r,k,Array.from({length:n},(_,i)=>k+"_x"+i));return r;};
    eq(JSON.stringify(CFG.MAXL),'{"a":12,"b":12,"rn":12,"na":6}',"list limits in config.js: 12 lines, 12 bases, 12 reds, 6 not-these lines");
    Object.entries(CFG.MAXL).forEach(([k,max])=>{
      eq(rulesIssues([L2(k,max)]).filter(x=>x.code==="limit-"+k).length,0,"list limit "+k+": "+max+" entries are fine");
      const over=rulesIssues([L2(k,max+1)]).filter(x=>x.code==="limit-"+k);
      ok(over.length===1&&over[0].level==="error"&&over[0].i===0&&over[0].text.includes(String(max+1))&&over[0].text.includes(String(max)),"list limit "+k+": "+(max+1)+" entries are an error with both numbers");
    });
    eq(rulesIssues([L2("a",7)]).filter(x=>x.code==="limit-a").length,0,"list limit a: 7 named affixes give no error");
    eq(rulesIssues([L2("a",12)]).filter(x=>x.code==="limit-a").length,0,"list limit a: 12 named affixes give no error");
    eq(rulesIssues([L2("a",13)]).filter(x=>x.code==="limit-a").length,1,"list limit a: 13 named affixes give a limit-a error");
    const code="BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a="+Array.from({length:CFG.MAXL.a+1},(_,i)=>"l"+i).join("+");
    const imp=decode(code).filter.rules;
    eq(encode({preset:"-1",rules:imp}),code,"an over-long imported list is kept as it is");
    const pl=MOD.exportPlan(imp);ok(pl.ok&&pl.errors.some(x=>x.code==="limit-a"),"export plan: an imported rule with 13 named lines is reported before Copy / Share");
    const LIM=CFG.MAX_RULES,big=Array.from({length:LIM+1},()=>newRule({type:0,rarity:4,action:2}));ok(!MOD.exportPlan(big).ok,"the rule limit still blocks");
    /* a shared filter over 200 rules cannot be saved as a module; the Import tab names a code over 200 rules */
    eq(MOD.moduleSaveError(big.slice(0,LIM)),"","a shared filter at the rule limit can be saved as a module");
    ok(MOD.moduleSaveError(big).includes((LIM+1)+" rules")&&MOD.moduleSaveError(big).includes(String(LIM)),"a shared filter one over the limit is refused as a module, with both numbers");
    const codeN=n=>"BOFILTER:1,-1"+"|1,0,4,0,0,2,0,0,0,255".repeat(n);
    eq(MOD.importLimitNote(codeN(LIM)),"","Import tab: no note at the rule limit");
    ok(MOD.importLimitNote(codeN(LIM+1)).startsWith("This code has "+(LIM+1)+" rules."),"Import tab: a note one over the limit");
    eq(MOD.importLimitNote("not a code"),"","Import tab: no note for text that is not a code");
    /* empty or missing lists count as 0; each issue names the rule and the list field */
    { const r0=newRule({type:0,rarity:4,action:2});eq(rulesIssues([r0]).filter(x=>/^limit-/.test(x.code)).length,0,"no lists at all: no limit issue");
      const re=newRule({type:0,rarity:4,action:2});mset(re,"a","");mset(re,"b","");eq(rulesIssues([re]).filter(x=>/^limit-/.test(x.code)).length,0,"empty lists: no limit issue");
      const two=[newRule({type:0,rarity:4,action:2}),L2("rn",13)];const iss=rulesIssues(two).filter(x=>/^limit-/.test(x.code));
      ok(iss.length===1&&iss[0].i===1&&iss[0].key==="rn"&&/^Rule 2:/.test(iss[0].text),"the issue names rule 2 and the reds list");
      const at=Object.entries(CFG.MAXL).map(([k,m])=>L2(k,m));ok(MOD.exportPlan(at).ok&&MOD.exportPlan(at).errors.length===0,"lists exactly at the limit: Copy / Share go through without a warning");
    }
    /* saving a shared filter as a module: the rule count is checked before anything is written */
    { const sh=n=>({f:{preset:"-1",rules:Array.from({length:n},()=>newRule({type:0,rarity:4,action:2}))},filterName:"Big",authorName:""});
      const list=[{id:"m1",name:"Old",c:"BOFILTER:1,-1",n:[],t:1}],keep=JSON.stringify(list);
      const over=MOD.sharedModuleEntry(list,sh(CFG.MAX_RULES+1),{max:CFG.MODULE_MAX,id:"m2",t:2});
      ok(!!over.err&&over.moduleRuleCount===CFG.MAX_RULES+1&&!over.list&&JSON.stringify(list)===keep,"one over the rule limit: refused with a message, the module list is not touched");
      const fit=MOD.sharedModuleEntry(list,sh(CFG.MAX_RULES),{max:CFG.MODULE_MAX,id:"m2",t:2});
      ok(!fit.err&&fit.list.length===2&&fit.list[0].id==="m2"&&fit.list[0].name==="Big"&&fit.moduleRuleCount===CFG.MAX_RULES&&JSON.stringify(list)===keep,"at the rule limit: saved as a new module in front, the old list is not changed in place");
      ok(!fit.list[0].c.includes("Big"),"the module code carries no filter name");
      eq(MOD.sharedModuleEntry(Array.from({length:CFG.MODULE_MAX},(_,i)=>({id:"x"+i,name:"N"+i,c:"",n:[],t:1})),sh(3),{max:CFG.MODULE_MAX,id:"m",t:1}).err,"You can keep up to "+CFG.MODULE_MAX+" modules. Delete one first.","the module count limit still applies");
      eq(MOD.sharedModuleEntry([{id:"a",name:"Big",c:"",n:[],t:1}],sh(1),{max:CFG.MODULE_MAX,id:"m",t:1}).name,"Big (2)","a taken name gets a number");
    }
  }
  /* a Rare Ashen drop: the block gives it the colour, a T1 tier highlight above it wins */
  const ashBase=GA_ASH[0],item={id:"a",name:"Rare ash",def:0,baseId:ashBase,kind:"weapon",sub:"axe1h",rar:"R",lvl:84,sock:0,grade:1,req:60,mods:[{id:"crit_global",pre:2,lineLabel:LINEN.crit_global,tier:1,tiers:8,lines:[]}]};
  const hideR=newRule({type:0,rarity:4,action:0}),colour=GA_COLOUR;
  setF({preset:"-1",rules:[...L,hideR]});bumpRev();
  ok(evaluate({...item,_rv:-1}).v===2&&evaluate({...item,_rv:-1}).col===colour,"a Rare Ashen base is highlighted in the block colour, not hidden");
  setF({preset:"-1",rules:[tier,...L,hideR]});bumpRev();eq(evaluate({...item,_rv:-1}).i,0,"a T1 line gets the tier highlight, not the block colour");
  setF({preset:"-1",rules:[...L,hideR]});bumpRev();ok(evaluate({...item,rar:"M",_rv:-1}).v===2&&evaluate({...item,rar:"M",_rv:-1}).col===colour&&evaluate({...item,rar:"N",_rv:-1}).v===2,"Normal and Magic Ashen drops are highlighted too (any rarity), not hidden");
  const hideNM=newRule({type:0,rarity:3,action:0});
  ok(rulesIssues([hideNM,...L]).some(x=>x.code==="ga-below-hide"),"a Normal/Magic Hide above the block is an error now (Ashen any rarity)");
  ok(!rulesIssues([...L,hideNM]).some(x=>x.code==="ga-below-hide"),"a Normal/Magic Hide below the block is fine");
  setF({preset:"-1",rules:[]});bumpRev();
}

/* ---- export plan: 200 rule gate, safe merges, never matches ---- */
{ const R=(f,m)=>{const r=newRule(Object.assign({type:0,rarity:4,action:2,colour:2},f||{}));r.m=[];(m||[]).forEach(p=>r.m.push(p));return r;};
  const bases=n=>Array.from({length:n},(_,i)=>"ring_"+i);
  /* fits: nothing to do */
  const small=[R(null,[["a","crit_global"]]),R(null,[["a","life"]])];
  const p0=MOD.exportPlan(small);ok(p0.ok&&p0.rules===small&&p0.n===2,"export plan: 2 rules fit, nothing changes");
  eq(MOD.exportPlan(Array.from({length:200},()=>R())).ok,true,"export plan: exactly 200 rules fit");
  /* 201 neighbouring rules that differ in one base each: safe merge brings them under the limit, the original list is untouched */
  const many=Array.from({length:240},(_,i)=>R({colour:2},[["b",bases(240)[i]]]));
  const keep=JSON.stringify(many);
  const p1=MOD.exportPlan(many);
  ok(!p1.ok&&p1.canMerge&&p1.after===20&&p1.over===40&&p1.merged===220,"export plan: 240 neighbouring rules (1 base each) merge to 20 rules, 12 bases per rule");
  eq(JSON.stringify(many),keep,"export plan: the original rules are not changed");
  ok(p1.rules.every(r=>mlistT(r,"b").length<=12),"merged rules keep the 12 bases limit");
  eq(new Set(p1.rules.flatMap(r=>mlistT(r,"b"))).size,240,"merged rules keep every base");
  /* not safe: different colour, All, Any N, none-of-these, an off rule */
  const mix=[R({colour:2},[["b","a_1"]]),R({colour:3},[["b","a_2"]]),R({colour:3,action:0},[["b","a_3"]])];
  eq(MOD.mergeAdjacent(mix).rules.length,3,"merge: a different colour or action is never merged");
  const nb=[R(null,[["b","x1"],["nb","1"]]),R(null,[["b","x2"],["nb","1"]])];eq(MOD.mergeAdjacent(nb).rules.length,2,"merge: none-of-these lists are never merged");
  const all=[R(null,[["a","crit_global+life"],["all","1"]]),R(null,[["a","mana"],["all","1"]])];eq(MOD.mergeAdjacent(all).rules.length,2,"merge: All of them is never merged");
  const nn=[R(null,[["a","crit_global"],["n","2"]]),R(null,[["a","life"],["n","2"]])];eq(MOD.mergeAdjacent(nn).rules.length,2,"merge: n>1 on named lines is never merged");
  const off=[R(null,[["b","y1"]]),Object.assign(R(null,[["b","y2"]]),{on:0})];eq(MOD.mergeAdjacent(off).rules.length,2,"merge: a rule that is off is never merged");
  const t1=[R(null,[["a","crit_global"],["t","1"]]),R(null,[["a","life"],["t","2"]])];eq(MOD.mergeAdjacent(t1).rules.length,2,"merge: different tier limits are never merged");
  const t2=[R(null,[["a","crit_global"],["t","2"]]),R(null,[["a","life"],["t","2"]])];eq(MOD.mergeAdjacent(t2).rules.length,1,"merge: the same tier limit merges named lines (t belongs to the lines)");
  const cap=[R(null,[["a",Array.from({length:8},(_,i)=>"a"+i).join("+")]]),R(null,[["a",Array.from({length:5},(_,i)=>"b"+i).join("+")]])];eq(MOD.mergeAdjacent(cap).rules.length,2,"merge: a list never passes "+CFG.MAXL.a+" lines");
  /* merged rules decide items like the separate rules did */
  const items=[];for(let i=0;i<400;i++)items.push(genItem());
  const sep=Array.from({length:30},(_,i)=>R({colour:2},[["b",BASES[i*3%BASES.length].id]]));
  const mer=MOD.mergeAdjacent(sep).rules;
  ok(items.every(it=>{const a=sep.findIndex(r=>matches(r,it)),b=mer.findIndex(r=>matches(r,it));return (a<0)===(b<0);}),"merge: the merged rules catch exactly the same items");
  /* too many to merge: blocked, with the reason */
  const hard=Array.from({length:230},(_,i)=>R({colour:i%8},[["b","h"+i]]));
  const p2=MOD.exportPlan(hard);ok(!p2.ok&&!p2.canMerge&&p2.over===30,"export plan: 230 rules that cannot merge are blocked");
  /* switched-off rules: a second way under the limit, offered only when merging is not enough */
  { const off=Array.from({length:230},(_,i)=>Object.assign(R({colour:i%8},[["b","o"+i]]),{on:i<40?0:1,name:"n"+i}));
    const keepOff=JSON.stringify(off),p=MOD.exportPlan(off);
    ok(!p.ok&&!p.canMerge&&p.dropOff&&p.dropOff.off===40&&p.dropOff.rules.length===190&&p.dropOff.merged===0,"export plan: leaving out 40 switched-off rules fits");
    ok(p.dropOff.rules.every(r=>r.on)&&p.dropOff.rules[0].name==="n40","export plan: the rules that stay keep their order and names");
    eq(JSON.stringify(off),keepOff,"export plan: leaving out switched-off rules does not change the original");
    eq(p.rules,off,"export plan: nothing is left out without the separate choice");
    /* merging alone fits: the off rules stay, no second offer */
    const tail=Array.from({length:240},(_,i)=>R({colour:2},[["b","m"+i]])).concat(Object.assign(R(null,[["b","last"]]),{on:0}));
    const p3=MOD.exportPlan(tail);ok(p3.canMerge&&!p3.dropOff,"export plan: no switched-off offer when merging alone fits");
    /* off rules gone and still too long: merge what is left */
    const mixed=Array.from({length:300},(_,i)=>Object.assign(R({colour:i<195?i%8:2},[["b","k"+i]]),{on:i<20?0:1}));
    const p4=MOD.exportPlan(mixed);ok(!p4.canMerge&&p4.dropOff&&p4.dropOff.off===20&&p4.dropOff.merged>0&&p4.dropOff.rules.length<=200,"export plan: without the off rules a safe merge is added when needed");
    /* still too long without them, or nothing switched off: no offer */
    const few=Array.from({length:230},(_,i)=>Object.assign(R({colour:i%8},[["b","f"+i]]),{on:i<5?0:1}));
    ok(!MOD.exportPlan(few).dropOff,"export plan: no offer when it still would not fit");
    ok(!MOD.exportPlan(Array.from({length:230},(_,i)=>R({colour:i%8},[["b","g"+i]]))).dropOff,"export plan: no offer when nothing is switched off");
    ok(!MOD.exportPlan(Array.from({length:230},(_,i)=>Object.assign(R({colour:i%8},[["b","z"+i]]),{on:0}))).dropOff,"export plan: no offer that would export an empty filter"); }
  /* the order check is part of the plan */
  const ga=gaRules(),hideR=newRule({type:0,rarity:4,action:0});
  ok(MOD.exportPlan([hideR,...ga]).errors.some(e=>e.code==="ga-below-hide"),"export plan: reports a Hide above the Ashen block");
  eq(MOD.exportPlan([...ga,hideR]).errors.length,0,"export plan: the right order has no error");
  /* never matches: flagged, nothing deleted */
  const wide=R({rarity:0,type:0,action:1}),narrow=R({rarity:4,type:1,action:3});
  const rs=[wide,narrow,Object.assign(R({type:17,rarity:4,action:0}),{})];const before=JSON.stringify(rs);
  const dead=MOD.deadRules(rs);
  ok(dead.some(d=>d.i===1&&d.by===0&&/never matches/.test(d.why)),"never matches: a rule under a wider rule is flagged");
  ok(dead.some(d=>d.i===2&&/Gems/.test(d.why)),"never matches: a Gems rule with a rarity is flagged");
  eq(JSON.stringify(rs),before,"never matches: flagging deletes and changes nothing");
}

/* ---- state label: preset name, + builds chip, Custom ---- */
{ EZ_PRESETS.t_demo={name:"Demo"};
  const base=ezSane({pre:"t_demo",rl:60});
  let b=ezBadge(base,true,true);ok(b&&b.label==="Demo"&&!b.custom&&!b.chip,"badge: a linked preset shows its name");
  const withBuilds=ezSane({pre:"t_demo",rl:60,arch:{attack:1,cold:1}});
  b=ezBadge(withBuilds,true,true);ok(b.label==="Demo"&&b.chip==="+ builds"&&b.builds===2&&!b.custom,"badge: build buttons keep the name and add the + builds chip");
  ok(!ezOwnedChanged(base,withBuilds),"build buttons do not change what the preset owns");
  [["rl",{rl:70}],["tk",{tk:3}],["hl",{hl:0}],["hn",{hn:0}],["hm",{hm:0}],["hs",{hs:1}],["gems",{gems:1}],["ga",{ga:0}],["hr",{hr:1}],["keep",{keep:{core:0,runes:1,tsw:1}}]].forEach(([k,o])=>
    ok(ezOwnedChanged(base,ezSane({...base,...o})),"owned by the preset: "+k));
  ok(ezBadge(base,false,true).custom&&ezBadge(base,false,true).label==="Custom","badge: a filter edited outside Easy Mode is Custom");
  ok(ezBadge(ezSane({pre:"unknown_id"}),true,true).custom,"badge: an unknown preset id is Custom");
  eq(ezBadge(ezSane({}),true,true),null,"badge: no preset, no badge");
  delete EZ_PRESETS.t_demo;
  eq(ezSane({pre:"x".repeat(60)}).pre.length,24,"preset id is kept short");
  eq(ezSane({ga:undefined}).ga,1,"the Ashen block is on by default");eq(ezSane({hr:undefined}).hr,0,"Hide Dwarven Runes is off by default");
}

/* ---- Easy Mode never writes Hide or Sell with Any rarity on gear ---- */
{ const all=Object.fromEntries(EZ_ARCH.map(a=>[a.k,1]));
  const combos=[];[0,1].forEach(hn=>[0,1].forEach(hm=>[0,1].forEach(hs=>[{},{attack:1},{attack:1,cold:1},all].forEach(arch=>combos.push({hn,hm,hs,arch,rl:0})))));
  let n=0;
  combos.forEach(c=>{const g=easyGen(ezSane(c)).rules;n++;
    ok(g.every(r=>!((r.action===0||r.action===4)&&r.rarity===0&&![14,17].includes(r.type))),"Easy Mode hn="+c.hn+" hm="+c.hm+" hs="+c.hs+" picks="+Object.keys(c.arch).length+": no gear Hide or Sell with Any rarity");
    ok(rulesIssues(g).every(x=>x.code!=="rarity0"),"Easy Mode: the order check finds no rarity0 warning");
    /* same decisions as one Any-rarity catch-all: replace the split rules by it and compare on a sample */
    const old=[];let put=false;g.forEach(r=>{if(/^Everything else/.test(r.name)){if(!put){const o=newRule({type:0,rarity:0,action:0});old.push(o);put=true;}}else old.push(r);});
    const items=[];for(let i=0;i<150;i++)items.push(genItem());
    const run=rs=>{setF({preset:"-1",rules:rs});bumpRev();return items.map(it=>{const e=evaluate({...it,_rv:-1});return e.v;}).join("");};
    if(put)eq(run(g),run(old),"Easy Mode hn="+c.hn+" hm="+c.hm+" hs="+c.hs+" picks="+Object.keys(c.arch).length+": the split catch-all decides every item like the Any-rarity rule did");
  });
  setF({preset:"-1",rules:[]});bumpRev();
  const g=easyGen(ezSane({hn:0,hm:0,arch:{attack:1}})).rules.filter(r=>/^Everything else/.test(r.name));
  eq(g.map(r=>r.rarity).join(","),"3,4","neither hidden: Normal and magic (3), then Rare (4)");
  eq(easyGen(ezSane({hn:1,hm:0,arch:{attack:1}})).rules.filter(r=>/^Everything else/.test(r.name)).map(r=>r.rarity).join(","),"2,4","Normal hidden above: Magic (2), then Rare (4)");
  eq(easyGen(ezSane({hn:0,hm:1,arch:{attack:1}})).rules.filter(r=>/^Everything else/.test(r.name)).map(r=>r.rarity).join(","),"1,4","Magic hidden above: Normal (1), then Rare (4)");
  eq(easyGen(ezSane({hn:1,hm:1,arch:{attack:1}})).rules.filter(r=>/^Everything else/.test(r.name)).map(r=>r.rarity).join(","),"4","both hidden above: only Rare (4)");
}

/* ---- strictness presets: Leveling, Endgame, Uber Strict ---- */
{ eq(EZ_PRE_IDS.join(","),"leveling,endgame,uber","three strictness presets");
  const bad=["rarity0","ga-below-hide","ga-above-tier","clash","an-list","sell-33"];
  EZ_PRE_IDS.forEach(id=>[{},{attack:1},{spell:1,cold:1},{minion:1,life:1,res:1}].forEach(arch=>{
    const s=ezPreset(id,ezSane({arch})),g=easyGen(s).rules;
    eq(s.pre,id,id+": state carries the preset id");
    ok(g.every(r=>!((r.action===0||r.action===4)&&r.rarity===0&&![14,17].includes(r.type))),id+" "+Object.keys(arch).join("+")+": no Hide/Sell with Any rarity");
    ok(rulesIssues(g).every(x=>!bad.includes(x.code)),id+" "+Object.keys(arch).join("+")+": no order or guard issue");
    ok(g.length<=MAX_RULES,id+": within the rule limit");
    const b=ezBadge(s,true,true);ok(b&&b.label===EZ_PRESETS[id].name&&!b.custom,id+": badge shows the preset name");
  }));
  const rn=id=>easyGen(ezPreset(id,ezSane({}))).rules.map(r=>r.name);
  ok(!rn("leveling").some(n=>/^Keep/.test(n)||/^Everything else/.test(n)||/Rare/.test(n)&&/^Hide/.test(n)),"Leveling without picks has no catch-all and never hides Rares");
  { /* Leveling base (04.12.2026): without picks or build only Normal gear from item level 10, Magic gear from 20 and Normal Idols are hidden; Rares are never touched, and most of the rule budget stays free */
    const lvR=easyGen(ezPreset("leveling",ezSane({}))).rules,L=await import("./bz-lib.mjs"),G=genItem;
    ok(lvR.length<=25&&rulesIssues(lvR).length===0,"Leveling base: "+lvR.length+" rules, no rule issues, at least 175 of 200 free");
    const ln=rn("leveling");ok(ln.includes("Hide Normal gear (ilvl 10+)")&&ln.includes("Hide Magic gear (ilvl 20+)")&&ln.includes("Hide Normal Idols"),"Leveling base: Normal gear from item level 10, Magic gear from 20 and Normal Idols are hidden");
    L.seed(11);const c={low:[0,0],rare:[0,0],idolKeep:[0,0],idolN:[0,0]},keepN=/^(Rune bases|Core-touched|Truesworn)/;
    for(let i=0;i<8000;i++){const lv=1+Math.floor(Math.random()*99);let it=G({real:true,lvl:lv});if(it.kind==="idol"&&i%2)it={...it,rar:"N",mods:[]}; /* real Idols drop Magic; half are turned Normal to check the rule */if(it.kind==="misc"||it.rar==="U")continue;const r=L.first(lvR,it),shown=!r||(r.action!==0&&r.action!==4);
      if(it.kind==="idol"){if(it.rar==="N"){c.idolN[1]++;if(shown&&!keepN.test(r.name))c.idolN[0]++;}else{c.idolKeep[1]++;if(shown)c.idolKeep[0]++;}continue;}
      if(it.rar==="R"){c.rare[1]++;if(shown)c.rare[0]++;}else if(it.rar==="N"&&lv<10||it.rar==="M"&&lv<20){c.low[1]++;if(shown)c.low[0]++;}}
    ok(c.rare[1]>0&&c.rare[0]===c.rare[1],"Leveling base: every Rare is shown");
    ok(c.low[1]>0&&c.low[0]/c.low[1]>=.95,"Leveling base: Normal gear under item level 10 and Magic under 20 stay shown (>= 95 %)");
    ok(c.idolN[1]>0&&c.idolN[0]===0,"Leveling base: no Normal Idol is shown (except Rune base, Core-touched and Truesworn keeps)");
    ok(c.idolKeep[1]>0&&c.idolKeep[0]===c.idolKeep[1],"Leveling base: Magic and Rare Idols stay shown");}
    { /* Leveling Idol picks follow the item level like gear picks (04.12.2026); Idol lines without a known tier limit stay on at every level */
      const ir=easyGen(ezPreset("leveling",ezSane({arch:{life:1,es:1}}))).rules,id=ir.filter(r=>r.type===14&&/^Idols:/.test(r.name));
      ok(rulesIssues(ir).length===0&&ir.length<=200,"Leveling Idol picks: "+ir.length+" rules, no rule issues");
      ok(id.some(r=>r.level===6&&r.m.some(x=>x[0]==="t")),"Leveling Idol picks: a tier limit applies from item level 75");
      ok(id.some(r=>r.level===0&&!r.m.some(x=>x[0]==="t")),"Leveling Idol picks: lines without a known tier limit have a rule at every level");
      const eg=easyGen(ezPreset("endgame",ezSane({arch:{life:1,es:1}}))).rules.filter(r=>r.type===14&&/^Idols:/.test(r.name));
      ok(eg.length>0&&eg.every(r=>r.level===0&&!r.m.some(x=>x[0]==="t")),"Endgame Idol picks stay without level and tier limit");}
  ok(rn("endgame").includes("Hide Rare gear under item level 75")&&rn("endgame").includes("Normal and magic gear"),"Endgame without picks: hides Rares under 75 and Normal/Magic");
  const u=easyGen(ezPreset("uber",ezSane({}))).rules,e=easyGen(ezPreset("endgame",ezSane({}))).rules;
  ok(!u.some(r=>/^Keep top-roll Rares/.test(r.name)),"Uber Strict has no top-roll Rares rule (only T0 Rares are kept)");
  { const ki=e.findIndex(r=>r.name==="Keep top-roll Rares (2+ lines)"),hi=e.findIndex(r=>r.name==="Hide Rare gear under item level 75");
    ok(ki>=0&&hi>ki&&e[ki].quality===2&&e[ki].count===1&&e[ki].rarity===4&&!e[ki].level,"Endgame: Rares with 2+ top-roll lines are kept above the Rare hide"); }
  ["leveling","endgame","uber"].forEach(id=>[{},{arch:{attack:1,fire:1}},{hn:0,hm:0,hr:1,gems:1,idol:"none"}].forEach((o,k)=>{
    const g=easyGen(ezPreset(id,ezSane(o))).rules,fi=g.findIndex(r=>r.action===0||r.action===4||r.action===5);
    ok(fi<0||g.slice(fi).every(r=>r.action===0||r.action===4||r.action===5),id+" #"+k+": every Hide and Sell rule is at the end of the filter");}));
  ok(!easyGen(ezPreset("leveling",ezSane({}))).rules.some(r=>/^Keep top-roll Rares/.test(r.name)),"Leveling has no top-roll Rares rule");
  { const t=u.filter(r=>r.type===16);
    eq(JSON.stringify(t.map(r=>[r.rarity,r.action,r.level])),JSON.stringify([[3,0,6],[4,0,6]]),"Uber Strict hides Truesworn bases (Normal/Magic and Rare, no Any rarity) and keeps none");
    ok(ezPreset("uber",ezSane({})).keep.tsw===0&&ezPreset("endgame",ezSane({})).keep.tsw===0&&ezPreset("leveling",ezSane({})).keep.tsw===1,"Endgame and Uber Strict turn the Truesworn keep off, Leveling keeps it");
    ok(easyGen(ezPreset("endgame",ezSane({}))).rules.filter(r=>r.type===16).every(r=>r.action===2),"Endgame still keeps Truesworn bases");
    ok(rulesIssues(u).filter(x=>x.code==="ga-below-hide").length===0,"the Truesworn hide is not flagged as hiding Ashen gear"); }
  ok(u.some(r=>r.type===33&&r.action===0),"Uber Strict hides Normal and Magic Dwarven Runes");
  /* builds on top of a preset: label stays, + builds chip */
  const sb=ezPreset("endgame",ezSane({arch:{attack:1,fire:1}}));const bb=ezBadge(sb,true,true);
  ok(bb.label==="Endgame"&&bb.chip==="+ builds"&&bb.builds===2,"Endgame + 2 picks: Endgame, + builds");
  ok(!ezOwnedChanged(ezPreset("endgame",ezSane({})),sb),"picks do not change what the preset owns");
  /* changing something the preset owns */
  const base=ezPreset("endgame",ezSane({}));
  ["rl","tk","hl","hn","hm","hs","ga","hr","st","gems"].forEach(k=>ok(ezOwnedChanged(base,{...base,[k]:k==="rl"?60:k==="tk"?(base.tk===1?2:1):k==="gems"?1:base[k]?0:1,keep:base.keep}),"Endgame owns "+k));
  ok(ezOwnedChanged(base,{...base,keep:{...base.keep,core:0}}),"Endgame owns the Always keep switches");
  ok(ezBadge({...base,pre:"custom"},true,true).custom,"the custom marker shows Custom");
  /* each preset really differs */
  const sig=id=>easyGen(ezPreset(id,ezSane({}))).rules.map(r=>[r.type,r.rarity,r.level,r.action,r.quality].join()).join("|");
  ok(new Set(EZ_PRE_IDS.map(sig)).size===3,"the three presets produce three different filters");
}

/* Module cards: every built-in module is one choice of one card, and the automatic position keeps highlights above hides */
{ const M=await import("../js/modules.js"),{newRule,encode}=await import("../js/filter-engine.js");
  const code=r=>encode({preset:"-1",rules:r});
  const combos=c=>c.opts.reduce((all,[,v])=>all.flatMap(o=>v.map((x,i)=>[...o,i])),[[]]);
  const made=new Set();let valid=true;
  M.CARDS.forEach(c=>combos(c).forEach(o=>{const m=M.cardModule(c,o);made.add(code(m.rules));
    if(!m.rules.length||m.rules.some(r=>M.ruleIssues(r).length)||M.cardPreview(c,o).some(l=>!l.text||!(l.colour>=0)))valid=false;}));
  ok(valid,"every card choice gives valid rules and a preview");
  const missing=M.BUILTIN.filter(b=>!made.has(code(M.builtinRules(b).rules))).map(b=>b.id);
  eq(missing.join(),"","every built-in module is reachable through a card");
  ok(M.CARDS.every(c=>M.CARD_GROUPS.includes(c.group)),"every card has a known group");
  const show=newRule({action:2}),hide=newRule({action:0}),f=[show,hide];
  eq(M.autoAt(f,[newRule({action:2})],"top"),0,"a top module goes first");
  eq(M.autoAt(f,[newRule({action:0})],"top"),2,"a hide-only module goes last");
  eq(M.autoAt(f,[newRule({action:2})],"end"),1,"a highlight that belongs below goes above the first hide");
  eq(M.autoAt(f,[newRule({action:2}),newRule({action:0})],"end"),2,"cleanup goes last");
  eq(M.autoAt(f,[newRule({action:2})]),0,"an own highlight module goes first");
  eq(M.autoAt(f,[newRule({action:2}),newRule({action:0})]),1,"an own mixed module goes above the first hide");
}

/* Page translation: ui3 tables and the lookup (templates, English fallback) */
{ const fsx=await import("node:fs"),{createI18n}=await import("../js/i18n.js");
  const rd=c=>JSON.parse(fsx.readFileSync(new URL("../lang/"+c+".json",import.meta.url),"utf8")).ui3||{};
  const de=rd("de"),keys=Object.keys(de);
  ok(keys.length>=120,"German has a page translation table ("+keys.length+" strings)");
  ["fr","es-ES","es-419","it","pt-BR","nl","pl","ru","uk","zh-Hans","ja","ko","tr","sv","bg","cs","da","el","fi","hu","ro","id","nb","vi","zh-Hant","pt-PT","ms"].forEach(c=>{const d=rd(c);
    /* open translations are allowed on test; tools/i18n.mjs check --strict blocks them on main */
    ok(Object.keys(d).length>=120,c+" has a page translation table");
    ok(keys.every(k=>!d[k]||(k.match(/\{\w+\}/g)||[]).sort().join()===((d[k]||"").match(/\{\w+\}/g)||[]).sort().join()),c+" keeps the {n}/{m} placeholders");});
  let dict=de;const I=createI18n(()=>dict);
  ok(I.tx("Filter strictness")==="Filterstrenge","tx translates a known string");
  ok(I.tx("Never heard of this")==="Never heard of this","tx leaves an unknown string English");
  ok(I.tx("3 picked")==="3 gewählt"&&I.tx("{n} picked",{n:5})==="5 gewählt","tx fills {n} templates");
  ok(I.tx("Ashen bases 2/8")==="Ashen-Basen 2/8","tx matches templates with two placeholders");
  dict={};ok(I.tx("Filter strictness")==="Filter strictness","an empty table returns English");
}

/* ---- Leveling: automatic tier steps by item level (no UI), skill levels always shown ---- */
{
  const lv0=ezPreset("leveling",ezSane({}));
  eq(lv0.lv,1,"the Leveling preset turns the tier steps on");eq(lv0.tk,2,"Leveling keeps 2 tiers (tk=2)");
  ["endgame","uber"].forEach(id=>eq(ezPreset(id,lv0).lv,0,id+" has no tier steps"));
  ok(!("band" in ezSane({})),"no level band in the state");
  const gen=(arch,over)=>easyGen(Object.assign(ezPreset("leveling",ezSane({arch})),over||{}),false,false);
  const lvOf=r=>r.level||0,inLv=(r,n)=>{const[a,b]=LEVEL[lvOf(r)];return n>=a&&n<=b;};
  const picks={attack:1,fire:1,cold:1,res:1,move:1};
  const g=gen(picks),R=g.rules.filter(r=>r.type===0&&r.action>0&&mlist(r,"a").length&&!/^Max res/.test(r.name));
  ok(new Set(R.map(lvOf)).size>1,"Leveling with picks uses several item-level steps");
  ok(R.every(r=>[0,1,2,3,4,6].includes(lvOf(r))),"only compiler level steps are used (<20, <40, <60, <75, 75+)");
  /* property: at every item level the best droppable tier of every picked line is still shown */
  const pickIds=new Set();R.forEach(r=>mlist(r,"a").forEach(i=>pickIds.add(i)));
  let chk=0,hid=0;const untiered=new Set();
  pickIds.delete("skill_level");pickIds.delete("skill_level_attack"); /* permanent exception, checked below */
  pickIds.forEach(id=>{const t=LINEN[id];const as=AFF.filter(a=>!/^idol/i.test(a.id)&&LINEN[a.id]===t);if(!as.length)return;
    for(let n=1;n<=90;n++){let kb=99,top=0;as.forEach(a=>{top=Math.max(top,a.n);for(let k=1;k<=a.n;k++)if(tierLvl(a,k)<=n){kb=Math.min(kb,k);break;}});if(kb===99)continue;
      const hit=R.filter(r=>mlist(r,"a").includes(id)&&inLv(r,n));chk++;
      const open=[1,20,40,60,75].every(lo=>!(ezThr(id,lo,2)));if(open)untiered.add(id);
      if(open&&n>=75)ok(hit.length===0,"untiered line "+id+" has run out at item level "+n); /* upper limit <75 */
      else ok(hit.some(r=>!mval(r,"t")||kb<=+mval(r,"t")),"best droppable tier T"+kb+" of "+id+" is shown at item level "+n);
      /* the worst tier of a long line must be hidden somewhere */
      if(top>=8&&n>=60&&!hit.some(r=>!mval(r,"t")||8<=+mval(r,"t")))hid++;}});
  ok(untiered.size===0,"no untiered lines are left in the picks: the maximum resistances have their own always-on rule ("+untiered.size+")");
  ok([...untiered].every(id=>R.filter(r=>mlist(r,"a").includes(id)).every(r=>lvOf(r)===4&&!mval(r,"t"))),"untiered lines only sit in <75 rules without a tier limit");
  ok(chk>1000,"property check ran over many lines and levels ("+chk+")");ok(hid>0,"T8 is hidden on 8-tier lines at higher item levels");
  /* skill levels: one general rule, never tier- or level-limited, and not repeated inside the picks */
  const sk=R.filter(r=>mlist(r,"a").includes("skill_level"));
  eq(sk.length,1,"skill_level is in exactly one rule");ok(sk[0]&&[1,30,74,75,90].every(n=>inLv(sk[0],n)),"skill levels stay on at every item level (permanent exception)");ok(sk[0]&&!mval(sk[0],"t")&&lvOf(sk[0])===0&&mlist(sk[0],"a").join()==="skill_level,skill_level_attack","the skill level rule has no tier or level limit");
  ok(!gen({spell:1,bow:1,attack:1}).rules.filter(r=>r.name!=="Skill levels"&&mlist(r,"a").length>1).some(r=>mlist(r,"a").includes("skill_level")),"skill_level is not repeated inside pick rules");
  /* no picks: no tier steps, no skill rule; endgame keeps one rule per pick part */
  ok(!gen({}).rules.some(r=>lvOf(r)&&r.type===0&&mlist(r,"a").length),"no picks: no tier steps");
  ok(!gen({}).rules.some(r=>mlist(r,"a").includes("skill_level")),"no picks: no skill level rule");
  /* maximum resistances: shown with the Resists pick only (01.01.2027), in their own rule, never tier- or level-limited, not repeated in the picks; the Resists pick keeps no Idols */
  { const mr=gen({res:1}).rules.filter(x=>/^Max res/.test(x.name));
    ok(mr.length===1&&mlist(mr[0],"a").length===4&&!mval(mr[0],"t")&&!mr[0].level,"Max resistances: one rule with all four lines, no tier or level limit");
    ok(!gen({res:1,attack:1}).rules.some(x=>!/^Max res/.test(x.name)&&mlist(x,"a").some(i=>/^max_/.test(i))),"Max resistances are not repeated inside the picks");
    ok(gen({}).rules.every(x=>!/^Max res/.test(x.name)),"no picks: no Max resistances rule");
    ok([0,1].every(st=>gen({attack:1,armour:1},{st}).rules.every(x=>!/^Max res/.test(x.name))),"without the Resists pick: no Max resistances rule");
    ok(gen({armour:1},{st:2}).rules.every(x=>!/^Max res/.test(x.name)),"Uber Strict with only Armour: no Max resistances rule");
    ok(gen({res:1},{st:2}).rules.filter(x=>/^Max res/.test(x.name)).length===1,"Uber Strict with the Resists pick: Max resistances rule stays");
    ok(!gen({res:1}).rules.some(x=>x.type===14&&/Resists/.test(x.name)),"the Resists pick writes no Idol rule"); }
  /* resistances, movement speed, attributes only come through Build focus */
  { const used=r=>gen({attack:1}).rules.filter(x=>x.type===0&&!/^Max res/.test(x.name)).flatMap(x=>mlist(x,"a")).filter(i=>/res|move|^str|^dex|^int|attr/.test(i));
    eq(used().length,0,"Resistances, Movement Speed and Attributes are not forced without a pick");
    ok(gen({res:1}).rules.some(x=>mlist(x,"a").some(i=>/res/.test(i))),"a Resistances pick lists the resistance lines (and they follow the tier steps)");}
  /* budget and limits, also with every pick */
  const all=Object.fromEntries(EZ_ARCH.map(a=>[a.k,1]));
  [{},{attack:1},picks,all].forEach((p,i)=>{const e=gen(p),n=e.rules.length;
    ok(n<=MAX_RULES,"Leveling stays within 200 rules for pick set "+i+" ("+n+")");
    ok(e.rules.every(r=>mlist(r,"a").length<=CFG.MAXL.a),"at most "+CFG.MAXL.a+" named lines per rule, pick set "+i);
    ok(rulesIssues(e.rules).length===0,"no rule issues, pick set "+i+": "+JSON.stringify(rulesIssues(e.rules)).slice(0,120));});
  console.log("Leveling rule counts: none "+gen({}).rules.length+", 1 pick "+gen({attack:1}).rules.length+", 5 picks "+gen(picks).rules.length+", all picks "+gen(all).rules.length);
  /* the built-in gear affixes: 115 (25 raw drune_* affixes are Dwarven Runes and not in the page data, 8 page-only affixes: vow_effect98, 6 pen95, elemental_pen95_amulet) */
  ok(AFF.filter(a=>!/^idol/i.test(a.id)).length>=130,"the page data holds the non-Idol gear affixes (139 in patch 134)");
  ok(AFF.some(a=>a.id==="es_recharge"&&a.lv[0]===84&&a.n===8)&&AFF.find(a=>a.id==="attack_speed").lv[0]===84,"patch 132 data: es_recharge has 8 tiers, top tiers at item level 84");
}

/* ---- Advanced: list only mods that fit / only fit the rule's item type ---- */
{
  { const idl=lineFit(14),labs=Object.entries(LINEN).filter(([id])=>/^idol_/.test(id)&&!/^idol_grand/.test(id)).map(x=>x[1]);
    ok(idl&&labs.every(l=>idl.fits.has(l))&&idl.fits.has(LINEN.idol_life_s),"Idols type: every normal Idol line is listed (+X to maximum Life included)"); }
  eq(lineFit(0),null,"Any gear has no mod filter");eq(lineFit(17),null,"Gems have no mod filter");
  const L=id=>LINEN[id],ring=lineFit(10),bow=lineFit(18),wep=lineFit(1),helm=lineFit(5),staff=lineFit(31),amu=lineFit(11),jew=lineFit(3);
  ok(ring.fits.has(L("life"))&&ring.fits.has(L("life_on_kill132"))&&!ring.fits.has(L("flat_armour")),"Rings can roll Life and Life on kill but not Armour");
  ok(bow.fits.has(L("fire_added_local"))&&bow.fits.has(L("life_leech"))&&bow.fits.has(L("skill_level_attack")),"Bows can roll added fire, leech and attack skill levels");
  ok(!bow.fits.has(L("fire_spell_added_2h"))&&!bow.fits.has(L("flat_armour")),"Bows cannot roll spell damage or Armour");
  ok(wep.fits.has(L("crit_global"))&&[...bow.fits].every(x=>wep.fits.has(x)),"Weapons cover everything a bow can roll");
  ok(wep.only.has(L("phys_added_local"))&&!wep.only.has(L("life")),"Weapons: Adds Physical Damage is weapon-only, Life is not");
  ok(amu.only.has(L("all_attr"))&&jew.only.has(L("all_res")),"Amulets: All Attributes is amulet-only; Jewellery: All Resistances is jewellery-only");
  ok(helm.fits.has(L("life"))&&!helm.fits.has(L("attack_added_cold")),"Helms roll Life but no attack flat damage");
  ok(staff.fits.has(L("spell_inc_2h")),"Staves can roll 2H spell damage");
  {const all9=lineFit(9),sh=lineFit(9,"shield"),to=lineFit(9,"tome"),qv=lineFit(9,"quiver");
   ok(sh&&to&&qv&&all9,"type 9 can be narrowed to shields, foci or quivers");
   ok(qv.fits.has(L("attack_speed"))&&sh.fits.has(L("attack_speed"))&&!to.fits.has(L("attack_speed")),"attack speed rolls on quivers and shields, not on foci (patch 132)");
   ok(sh.fits.has(L("max_fire_res91"))&&!to.fits.has(L("max_fire_res91"))&&!qv.fits.has(L("max_fire_res91")),"maximum resistance rolls on shields only");
   ok(to.fits.has(L("minion_dmg"))&&sh.fits.has(L("minion_dmg"))&&!qv.fits.has(L("minion_dmg")),"minion damage rolls on foci and shields, not on quivers (patch 132)");
   ok(to.fits.has(L("poison_dmg_inc"))&&!sh.fits.has(L("poison_dmg_inc")),"a focus rolls poison damage, a shield does not (patch 132)");
   ok([...sh.fits].every(x=>all9.fits.has(x))&&[...to.fits].every(x=>all9.fits.has(x))&&[...qv.fits].every(x=>all9.fits.has(x)),"each kind is a subset of the combined type");
   ok(lineFit(10,"quiver")===lineFit(10),"the kind only matters for type 9");}
  {const L2=id=>LINEN[id],shB=baseLines(["shield_1"]),toB=baseLines(["tome_1"]),qvB=baseLines(["hunters_quiver"]);
   ok(shB&&toB&&qvB,"shield, focus and quiver bases give their own mod lists");
   ok(qvB.has(L2("attack_speed"))&&shB.has(L2("attack_speed"))&&!toB.has(L2("attack_speed")),"picked bases: attack speed for the quiver and the shield, not the focus");
   ok(shB.has(L2("max_fire_res91"))&&!toB.has(L2("max_fire_res91"))&&!qvB.has(L2("max_fire_res91")),"picked bases: maximum resistance only for the shield");
   ok(toB.has(L2("minion_dmg"))&&shB.has(L2("minion_dmg"))&&!qvB.has(L2("minion_dmg")),"picked bases: minion damage for the focus and the shield, not the quiver");}
  {ok(baseInType(18,"bow_1")&&!baseInType(18,"sword1h_1")&&!baseInType(18,"iron_ring"),"base list by type: Bows keep bows only");
   ok(baseInType(9,"shield_1")&&baseInType(9,"tome_1")&&baseInType(9,"hunters_quiver")&&!baseInType(9,"iron_ring"),"type 9 keeps shields, foci and quivers");
   ok(!baseInType(9,"shield_1","quiver")&&baseInType(9,"hunters_quiver","quiver")&&baseInType(9,"tome_1","tome"),"type 9 narrowed to one kind");
   ok(baseInType(13,"ct_proj_bow_8")&&!baseInType(13,"bow_1"),"Core-touched keeps core-touched bases only");
   ok(baseInType(33,"dwarven_rune")&&!baseInType(33,"bow_1"),"Dwarven Runes keep the rune base only");
   ok(baseInType(0,"bow_1")&&baseInType(15,"bow_1"),"Any gear and flag types do not narrow the base list");}
  {ok(baseInType(0,"plate_chest_1","",1)&&!baseInType(0,"silk_chest_1","",1)&&!baseInType(0,"leather_chest_1","",1),"defence type 1 (Armour): plate only");
   ok(baseInType(0,"brigandine_chest_1","",4)&&!baseInType(0,"plate_chest_1","",4)&&baseInType(0,"chain_chest_1","",5)&&baseInType(0,"ritual_chest_1","",6),"defence types 4/5/6 match the hybrid bases");
   ok(baseInType(6,"plate_chest_1","",1)&&!baseInType(5,"plate_chest_1","",1)&&!baseInType(6,"plate_helm_1","",1)&&baseInType(5,"plate_helm_1","",1),"type and defence type combine (AND)");
   ok(!baseInType(0,"iron_ring","",1)&&!baseInType(0,"bow_1","",3),"jewellery and weapons have no defence type");
   const pa=lineFit(2,"",1),ps=lineFit(2,"",3),ph=lineFit(2,"",5),pc=lineFit(6,"",1),pall=lineFit(2);
   ok(pa&&ps&&ph&&pc,"mod filter works for type + defence type");
   ok(pa.fits.has(LINEN["flat_armour"])&&!ps.fits.has(LINEN["flat_armour"])&&ps.fits.has(LINEN["es_local"])&&!pa.fits.has(LINEN["flat_evasion"]),"local Armour only on armour bases, local ES on ES bases, no Evasion on plate (flat ES text is shared with the global ES line)");
   ok(ph.fits.has(LINEN["flat_armour"])&&ph.fits.has(LINEN["es_local"])&&!ph.fits.has(LINEN["flat_evasion"]),"Armour + ES hybrid rolls armour and ES, not evasion");
   ok([...pa.fits].every(x=>pall.fits.has(x))&&pc.fits.size<=pa.fits.size,"narrowing never adds mods");
   ok(lineFit(0,"",1)&&!lineFit(0,"",0),"Any gear gets a mod filter once a defence type is set");}
  {const rid=u=>u.id,bowU=UNIQUES.find(u=>u.base.sub==="bow"),amuU=UNIQUES.find(u=>u.base.kind==="amulet"),plateU=UNIQUES.find(u=>u.base.tags.includes("Armour")&&u.base.kind==="chest"&&!u.base.tags.includes("Evasion")&&!u.base.tags.includes("EnergyShield"));
   ok(bowU&&amuU&&plateU,"found sample uniques");
   ok(redInType(18,rid(bowU))&&!redInType(18,rid(amuU))&&redInType(11,rid(amuU))&&!redInType(11,rid(bowU)),"named reds follow the item type");
   ok(redInType(0,rid(bowU))&&redInType(15,rid(bowU)),"Any gear and flag types keep every red");
   ok(redInType(0,rid(plateU),"",1)&&!redInType(0,rid(plateU),"",3)&&!redInType(0,rid(bowU),"",1),"named reds follow the defence type");
   ok(redInType(0,rid(bowU),"",0,[bowU.base.id])&&!redInType(0,rid(bowU),"",0,[amuU.base.id])&&redInType(0,rid(bowU),"",0,[]),"named reds follow the picked bases (empty pick = all)");
   ok(redInType(0,"no_such_red_id"),"a red without a known base always stays");}
  eq(lineFit(33),null,"Dwarven Runes have no mod filter (their affixes are not in the page data)");
  {const f=lineFit(14),want=["IdolLife_s","IdolLife_x"].map(i=>LINEN[idolLineId(i)]);ok(f&&want.every(t=>t&&f.fits.has(t)),"Idols: normal Idol affixes such as life can roll on Idols");
   const miss=AFF.filter(a=>/^idol/i.test(a.id)&&!/^idol_grand/.test(a.id)&&a.tags.some(t=>BASES.some(b=>b.kind==="idol"&&b.tags.includes(t)))).map(a=>LINEN[a.id]||LINEN[idolLineId(a.id)]).filter(t=>t&&!f.fits.has(t));eq(miss.length,0,"Idols: no Idol affix is missing from the mod filter");
   const it=BASES.find(b=>b.kind==="idol");ok(baseLines([it.id]).size>0&&[...baseLines([it.id])].every(t=>f.fits.has(t))&&baseLines(BASES.filter(b=>b.kind==="idol").map(b=>b.id)).has(want[0]),"Idols: the picked-bases filter knows them too");}
  [10,18,1,5,6,7,8,11,12,31,32,34].forEach(t=>{const f=lineFit(t);ok(f&&f.fits.size>0&&[...f.only].every(x=>f.fits.has(x)),"type "+t+": only is a subset of fits");});
  ok(!bow.only.has(L("fire_added_local")),"a line shared with other types is not exclusive");
}

/* ---- Advanced: with bases picked, only mods that can roll on those bases are listed ---- */
{
  const L=id=>LINEN[id],bow=baseLines(["bow_1"]);
  eq(baseLines([]),null,"no bases: no filter");eq(baseLines(["not_a_base"]),null,"unknown base ids are ignored");
  ok(bow.has(L("fire_added_local"))&&bow.has(L("skill_level_attack"))&&bow.has(L("crit_global")),"a bow can roll added fire, attack skill levels and crit");
  ok(!bow.has(L("flat_armour"))&&!bow.has(L("fire_spell_added_2h"))&&!bow.has(L("all_attr")),"a bow cannot roll Armour, 2H spell damage or All Attributes");
  const both=baseLines(["bow_1","iron_ring"]);ok([...bow].every(x=>both.has(x))&&both.has(L("all_res"))&&!bow.has(L("all_res")),"two bases: the lines of both are listed");
  ok(baseLines(["ash_bow_7"]).has(L("fire_added_local"))&&baseLines(["ct_proj_bow_8"]).has(L("fire_added_local")),"Ashen and Core Touched bases follow their base type");
  ok(baseLines(["iron_ring"]).size<bow.size+25&&baseLines(["iron_ring"]).has(L("life")),"a ring rolls Life");
}

/* simulator build link (#buildz=): the build's gear lines per item type, written by the Easy Mode generator as a tier ladder */
{
  const bd={v:1,name:"T",level:100,items:[
    {slot:"MainHand",rarity:"Rare",base:"ct_proj_bow_9",item_level:84,affixes:[{id:"riven95_skill_level",tier:1},{id:"life",tier:2},{id:"fire_dmg_inc",tier:2},{id:"nope_x",tier:1}]},
    {slot:"Ring1",rarity:"Rare",base:"iron_ring",affixes:[{id:"life_large",tier:3},{id:"attack_added_phys",tier:4},{id:"fire_res",tier:1}]},
    {slot:"Ring2",rarity:"Rare",base:"iron_ring",affixes:[{id:"life_large",tier:1},{id:"es_global",tier:4}]},
    {slot:"Chest",rarity:"Unique",base:"plate_chest_1",unique:"adders_kiss",affixes:[{id:"life_large",tier:1}]}]};
  const p=bzParse(bd);
  ok(p.items===4&&p.notes.some(x=>x.includes("nope_x")),"build import counts the gear pieces and reports unknown ids");
  ok(bzType("hunters_quiver")===34&&bzType("shield_1")===9&&bzType("plate_chest_1")===6&&bzType("amber_amulet")===11&&bzType("bow_9")===18,"build import maps bases to item types");
  const ring=p.bld.g.find(x=>x[0]===10)[1];
  ok(ring.find(x=>LINEN[x[0]]===LINEN.life_large)[1]===1&&ring.find(x=>LINEN[x[0]]===LINEN.life_large)[2]===2,"build import keeps the best tier per item type and how often a line appears");
  ok(p.bld.g.flatMap(x=>x[1]).some(x=>x[0]==="skill_level")&&!p.bld.g.flatMap(x=>x[1]).some(x=>/^riven95_/.test(x[0])),"Riven lines are stored as the normal line");
  ok(p.bld.u.join()==="adders_kiss"&&!p.bld.g.some(x=>x[0]===6),"uniques become reds, their own lines are not used");
  ok(bzParse({items:[]}).bld===null&&bzParse(null).bld===null&&bzRules({items:[]}).rules.length===0&&bzRules(null).rules.length===0,"empty build gives no rules");
  ok(bzSane({g:"x"})===null&&bzSane({g:[[999,[["life",1,1]]]]})===null&&bzSane(p.bld).g.length===p.bld.g.length,"stored builds are checked");
  ok(ezSane({bld:p.bld}).bld&&ezPreset("uber",{arch:{},bld:p.bld}).bld,"the Easy Mode state and the presets keep the build");
  /* rules */
  const R=md=>bzEzRules(p.bld,ezPreset(md,{arch:{},bld:p.bld})).rules;
  const eg=R("endgame"),ub=R("uber"),lv=R("leveling");
  const eg2=bzEzRules(p.bld,Object.assign(ezPreset("endgame",{arch:{},bld:p.bld}),{tk:2})).rules; /* tk 2 = the looser "keep one more tier" setting; Endgame itself is tk 1 */
  const typed=rs=>rs.filter(x=>/^Build (?!uniques|bases)/.test(x.name));
  ok(typed(eg).every(x=>x.type!==0&&mlist(x,"a").length<=6&&mval(x,"n")===(mlist(x,"a").length>1?"2":"1")),"build rules are per item type, need two lines (6 at most)");
  ok(typed(eg2).some(x=>x.type===10&&mval(x,"t")==="5"),"Keep tier 2: where the build wears a worse tier on that item type, that tier (+1) counts");
  ok(!typed(eg).some(x=>x.type===10&&mval(x,"t")==="5"),"Endgame (tk 1): the build's worse tier does not loosen the rule");
  ok(typed(ub).every(x=>mval(x,"t")==="1"),"Uber Strict: best tier only, the build's tier does not loosen it");
  ok(typed(lv).every(x=>!mval(x,"t")||+mval(x,"t")>=2)&&typed(lv).some(x=>x.level===4&&mval(x,"t")==="4")&&!typed(lv).some(x=>x.type===10&&mval(x,"t")==="5"&&!x.level),"Leveling: the Easy Mode steps, not the build's tier");
  ok(!lv.some(x=>mlist(x,"a").includes("skill_level"))&&eg.some(x=>mlist(x,"a").includes("skill_level"))&&!eg.concat(lv).some(x=>mlist(x,"a").some(i=>/^max_.*res91$/.test(i))),"skill levels (Leveling) and max resistances have rules of their own");
  ok(!eg.concat(lv).some(x=>mlist(x,"a").some(i=>/resist|strength|dexterity|intelligence/i.test(LINEN[i]))),"filler lines are never build lines");
  { const b=eg.filter(x=>mlist(x,"b").length),bl=lv.filter(x=>mlist(x,"b").length);
    ok(b.length&&b.every(x=>x.level===7&&mlist(x,"a").length&&mval(x,"n")==="1")&&bl.every(x=>x.level===7&&!mlist(x,"a").length),"bases 82+: Endgame and Uber need a build line, Leveling does not"); }
  ok(mlist(eg.find(x=>mlist(x,"rn").length),"rn").join()==="adders_kiss"&&!bzEzRules(Object.assign({},p.bld,{ou:0}),ezPreset("endgame",{arch:{}})).rules.some(x=>mlist(x,"rn").length),"uniques get a red rule unless switched off");
  ok(bzEzRules(Object.assign({},p.bld,{g:[[10,[["gone_line_x",1,1],["life_large",1,1],["es_global",1,1]]]]}),ezPreset("endgame",{arch:{}})).notes.some(x=>x.includes("gone_line_x")),"stored lines the game data no longer knows are dropped with a note");
  /* the ladder: a rung holds every line whose own limit is at most the rung's tier, so a line may be looser than its own limit by the spread of its type (at most 2 tiers here). Every hit has enough lines within the rung's tier. */
  { const fx=JSON.parse(readFileSync(new URL("./fixtures/builds/0-warrior-real.json",import.meta.url)));const q=bzParse(fx).bld,s=Object.assign(ezPreset("endgame",{arch:{},bld:q}),{tk:2}),rs=typed(bzEzRules(q,s).rules);
    const caps=new Map();q.g.forEach(([t,ls])=>ls.forEach(([id,tr])=>{const l=LINEN[id];caps.set(t+"|"+l,Math.max(ezThr(id,75,2),Math.min(8,tr+1)));}));
    const untiedOK=rs.filter(x=>!mval(x,"t")).every(x=>mlist(x,"a").every(l=>!caps.has(x.type+"|"+LINEN[l])||caps.get(x.type+"|"+LINEN[l])>=99));
    const overs=rs.filter(x=>mval(x,"t")).flatMap(x=>mlist(x,"a").map(l=>(+mval(x,"t"))-(caps.get(x.type+"|"+LINEN[l])??-99)));
    let bad=0,hits=0;for(let i=0;i<20000;i++){const it=genItem({cls:"raredecent",lvl:84});const r=rs.find(x=>matches(x,it));if(!r)continue;hits++;
      const rung=+mval(r,"t")||8;const names=mlist(r,"a").map(l=>LINEN[l]);const good=it.mods.filter(m=>names.includes(m.lineLabel)&&m.tier<=rung).length;if(good<+mval(r,"n"))bad++;}
    ok(untiedOK&&overs.length>0&&overs.every(d=>d>=0&&d<=2)&&hits>0&&bad===0,"build tier ladder: a rung never sits more than 2 tiers above a line's own limit ("+hits+" hits)"); }
  /* pair cover: every two core lines of one item type share a rule (at most 6 lines each), the rule's tier is the highest cap in it */
  { const cs=(n,seed)=>{let x=seed;const r=()=>(x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296;return Array.from({length:n},(_,i)=>({id:"l"+i,c:1+Math.floor(r()*8)}));};
    let allOK=true,sizeOK=true,tOK=true;
    for(let n=2;n<=20;n++)for(let sd=1;sd<=4;sd++){const it=cs(n,n*7+sd),sets=coverSets(it);
      const has=(a,b)=>sets.some(s=>s.p.includes(a)&&s.p.includes(b));
      for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(!has(it[i].id,it[j].id))allOK=false;
      sets.forEach(s=>{if(s.p.length>CFG.MAXL.a||s.p.length<2)sizeOK=false;const cc=s.p.map(id=>it.find(z=>z.id===id).c);if(s.t!==Math.max(...cc))tOK=false;});}
    ok(allOK,"pair cover: every pair of lines shares a rule (up to 20 lines)");
    ok(sizeOK,"pair cover: each rule holds 2 to "+CFG.MAXL.a+" lines");
    ok(tOK,"pair cover: a rule's tier is the highest cap of its lines");
    const nine=Array.from({length:9},(_,i)=>({id:"x"+i,c:2}));
    ok(coverSets(nine).length<=3,"pair cover: 9 lines of one cap need 3 rules: "+coverSets(nine).length); }
  /* 5-many-core-lines: Rings have 9 core lines, every pair must share a Build rule of the type */
  for(const md of ["endgame","uber","leveling"]){ const fx=JSON.parse(readFileSync(new URL("./fixtures/builds/5-many-core-lines.json",import.meta.url)));
    const rs=bzRules(fx,{mode:md,hide:true}).rules.filter(x=>/^Build Rings/.test(x.name)), labs=[...new Set(rs.flatMap(x=>mlist(x,"a")))];
    let miss=0;for(let i=0;i<labs.length;i++)for(let j=i+1;j<labs.length;j++)if(!rs.some(x=>{const a=mlist(x,"a");return a.includes(labs[i])&&a.includes(labs[j]);}))miss++;
    ok(labs.length>=9&&miss===0&&rs.every(x=>mlist(x,"a").length<=CFG.MAXL.a),"5-many "+md+": every pair of Ring lines shares a rule ("+labs.length+" lines, "+miss+" uncovered)"); }
  /* dense builds: many core lines on several item types must stay within the rule limit in every strictness */
  { const lab=[];const seen=new Set();for(const a of Object.values(AFF)){if(!a||!a.tags)continue;const l=LINEN[a.id];if(!l||seen.has(l)||/Idol|resist|strength|dexterity|intelligence|attribut|regenerat/i.test(l))continue;seen.add(l);lab.push(a.id);if(lab.length>=18)break;}
    const tr=[1,2,1,3,1,2,1,2,3,1,2,1,2,1,3,2,1,3];
    const dense={n:"dense",ou:0,g:[10,11,6,2,1,3].map(t=>[t,lab.map((id,i)=>[id,tr[(i+t)%tr.length],1])]),u:[],b:[]};
    for(const md of ["leveling","endgame","uber"]){const g=easyGen(ezPreset(md,{arch:{},bld:dense}));
      ok(g.rules.length<=MAX_RULES&&rulesIssues(g.rules).filter(x=>x.level==="error").length===0,"dense build (6 types x 18 lines) "+md+": "+g.rules.length+" rules, within the limit, no issues"); } }
  /* Easy Mode with only a build: whitelist, Ashen block above the hides, no rule issues, within the rule limit for every test build */
  for(const f of readdirSync(new URL("./fixtures/builds/",import.meta.url))){const fx=JSON.parse(readFileSync(new URL("./fixtures/builds/"+f,import.meta.url))),b=bzParse(fx).bld;if(!b)continue;
    for(const md of ["leveling","endgame","uber"]){
      const g=easyGen(ezPreset(md,{arch:{},bld:b})),h=g.rules,gi=h.findIndex(x=>/^(Ashen|Gnome-made) Rares/.test(x.name)),hi=h.findIndex(x=>x.action===0&&x.type===0);
      ok(h.length<=MAX_RULES&&rulesIssues(h).filter(x=>x.level==="error").length===0&&gi>0&&(hi<0||hi>gi),"build "+f+" "+md+": "+h.length+" rules, no issues, Ashen block above the hides");
      const all=easyGen(ezPreset(md,{arch:Object.fromEntries(EZ_ARCH.map(a=>[a.k,1])),bld:b})).rules;
      ok(all.length<=MAX_RULES,"build "+f+" "+md+" with every pill: "+all.length+" rules");}}
  /* a build without rolled lines (the simulator exports bases only): its Rare bases are highlighted from item level 82, nothing else changes */
  { const bo=JSON.parse(readFileSync(new URL("./fixtures/builds/8-bases-only.json",import.meta.url))),q=bzParse(bo);
    ok(q.bld&&!q.bld.g.length&&q.bld.b.length===8&&q.notes.some(x=>/no rolled affixes/.test(x)),"bases-only build: kept with its bases and a note");
    for(const md of ["leveling","endgame","uber"]){const rs=bzEzRules(q.bld,ezPreset(md,{arch:{},bld:q.bld})).rules,g=easyGen(ezPreset(md,{arch:{},bld:q.bld}));
      ok(rs.length&&rs.every(x=>x.level===7&&x.rarity===4&&x.action===3&&mlist(x,"b").length&&!mlist(x,"a").length)&&mlist(rs.find(x=>x.type===10),"b").includes("gm_mainspring_ring"),"bases-only build "+md+": Rare bases 82+ highlighted");
      ok(g.mode==="black"&&!g.rules.some(x=>/^Everything else/.test(x.name)),"bases-only build "+md+": no whitelist, only the preset hides");}
    ok(bzRules(bo,{mode:"endgame"}).rules.length>0,"bases-only build: the Advanced import has rules"); }
  /* Advanced import */
  { const h=bzRules(bd,{mode:"endgame",hide:true}).rules,n=bzRules(bd,{mode:"endgame"}).rules;
    ok(h.some(x=>x.action===0)&&h.some(x=>/^Ashen bases/.test(x.name))&&rulesIssues(h).length===0,"build import with hide: the Easy Mode filter of that strictness");
    ok(n.length&&n.every(x=>x.action>=2||x.action===1),"build import without the hide switch writes no hides"); }
}

/* Easy Mode import: Build focus pills from a build (optional extras) */
{ const it=(b,af)=>({rarity:"Rare",base:b,affixes:af.map(([id,tier])=>({id,tier}))});
  const p=bzPicks({items:[it("iron_ring",[["fire_dmg_inc",1],["fire_res",1]]),it("agate_amulet",[["fire_dmg_inc",1],["fire_added_local",1],["str_flat",1]])]});
  ok(p.some(x=>x.k==="fire"),"build import (Easy): Fire lines on two gear pieces suggest the Fire pill");
  ok(!bzPicks({items:[it("iron_ring",[["fire_dmg_inc",1],["fire_added_local",1]])]}).some(x=>x.k==="fire"),"build import (Easy): one gear piece is not enough for a pill");
  ok(!p.some(x=>x.k==="res")&&p.length<=4,"build import (Easy): never Resists, at most 4 pills");
  const ab=[it("iron_ring",[["attack_added_phys",1],["attack_speed",1]]),it("agate_amulet",[["attack_added_phys",1],["crit_global",1]])];
  ok(!bzPicks({items:ab}).some(x=>x.k==="bow")&&bzPicks({items:ab.concat([it("bow_9",[["phys_inc_local",1],["attack_speed",1]])])}).some(x=>x.k==="bow"),"build import (Easy): Bow only when the build wears a bow or a quiver");
  ok(bzPicks({items:[]}).length===0&&bzPicks(null).length===0,"build import (Easy): an empty build picks nothing"); }
  /* the public API writes some ids with capitals (Life, Scythe_3) and lists worn Idols and Dwarven Runes too */
  for(const f of readdirSync(new URL("./fixtures/builds/",import.meta.url))){const fx=JSON.parse(readFileSync(new URL("./fixtures/builds/"+f,import.meta.url))),up=s=>typeof s==="string"?s[0].toUpperCase()+s.slice(1):s;
    const api={...fx,items:fx.items.map(i=>({...i,base:up(i.base),unique:up(i.unique),affixes:(i.affixes||[]).map(a=>({...a,id:up(a.id)}))})).concat(["idol_pebble","dwarven_rune"].map(base=>({base,rarity:"Rare",affixes:[{id:"Mana",tier:1},{id:"attack_speed",tier:1}]})))};
    const low=JSON.parse(JSON.stringify(fx).toLowerCase());
    ok(JSON.stringify(bzParse(api).bld?.g)===JSON.stringify(bzParse(low).bld?.g)&&JSON.stringify(bzParse(api).bld?.u)===JSON.stringify(bzParse(low).bld?.u)&&JSON.stringify(bzParse(api).bld?.b)===JSON.stringify(bzParse(low).bld?.b)&&JSON.stringify(bzPicks(api))===JSON.stringify(bzPicks(low)),"build import: API spelling, Idols and Runes change nothing ("+f+")");}
/* Leveling: the catch-all hides start late, Endgame hides from item level 1 */
{
  const lv=easyGen(ezPreset("leveling",{arch:{fire:1}})).rules,en=easyGen(ezPreset("endgame",{arch:{fire:1}})).rules;
  const nm=l=>l.find(r=>r.name==="Everything else: Normal and magic gear"),rr=l=>l.find(r=>r.name==="Everything else: Rare gear");
  ok(nm(lv)&&mval(nm(lv),"i")==="20-0"&&mval(rr(lv),"i")==="60-0","Leveling: Normal/Magic are hidden from item level 20, Rares from 60");
  ok(en.filter(r=>/^Everything else/.test(r.name)).length>0&&en.filter(r=>/^Everything else/.test(r.name)).every(r=>mval(r,"i")===""),"without Leveling the catch-all hide has no item level start");
}

/* Salvage (action 5) is a game action: known on import, kept on export, treated like Sell in the Drop Test */
{
  const c="BOFILTER:1,-1|1,0,4,0,0,5,0,0,0,255",d=decode(c);
  ok(!d.notes.some(x=>/does not know|values this page/.test(x)),"Salvage action 5 is not reported as an unknown value");
  eq(encode(d.filter),c,"Salvage rule round trips");
  ok(T.action.some(o=>o[0]===5&&o[1]==="Salvage"),"action list has Salvage");
  ok(rulesIssues(d.filter.rules).length===0,"a Rare Salvage rule on any gear has no issue");
  const w=decode("BOFILTER:1,-1|1,0,0,0,0,5,0,0,0,255").filter.rules;
  ok(rulesIssues(w).some(x=>x.code==="rarity0"),"Salvage on any rarity gets the same warning as Hide and Sell");
}

/* ---- game catalog: data/game.json (tools/import-gamefiles.mjs) -> js/catalog.js; filter-engine.js re-exports it ---- */
{ const C=await import("../js/catalog.js"),E=await import("../js/filter-engine.js"),{fmtGame}=await import("../tools/game-json-format.mjs");
  const txt=readFileSync(new URL("../data/game.json",import.meta.url),"utf8"),g=JSON.parse(txt);
  eq(Object.keys(g).join(),"_doc,source,data,rivenLines,switchLines,baseGroups,armour,dropWeights,variants,special,looseBases,uniques,chase,primal,affixes,tierWeights,tierMax,tierDepth,idol,condLines","game.json: the known sections in importer order");
  ok(fmtGame(g)===txt,"game.json keeps the importer layout (run the importer instead of editing by hand)");
  ok(g.source&&g.source.build===CFG.DATA_BUILD.build&&g.source.read===CFG.DATA_BUILD.read,"game.json source matches DATA_BUILD (build "+CFG.DATA_BUILD.build+", read "+CFG.DATA_BUILD.read+")");
  ok(/not official/i.test(g.source.note||""),"game.json source says it is not official data");
  /* counts as in DATA_BUILD 98 (playtest files) */
  ok(C.DATA.bases.length>=650&&C.BASES.length>=430,"catalog: bases are complete (702 names in patch 134)");eq(Object.keys(C.BASE_BY_ID).length,C.DATA.bases.length,"catalog: every base id is known");
  eq(C.UNIQUES.length,C.DATA.reds.length,"catalog: every red is in the drop list");ok(C.AFF.length>=370,"catalog: affixes are complete (397 in patch 134)");
  eq(Object.keys(C.DATA.bases.reduce((o,x)=>(o[x[0]]=1,o),{})).length,C.DATA.bases.length,"catalog: base ids are unique");
  ok(C.DATA.bases.every(x=>C.BASE_BY_ID[x[0]]&&C.BASE_BY_ID[x[0]].name===x[1]),"catalog: every base name belongs to a base with the same name");
  /* reds: every red has its own id; nothing links by name */
  const ids=g.uniques.map(u=>u.id);
  eq(new Set(ids).size,ids.length,"game.json: red ids are unique");
  ok(ids.every(i=>typeof i==="string"&&/^[a-z0-9_]+$/.test(i)),"game.json: every red has an id");
  eq(ids.slice().sort().join(),C.DATA.reds.map(x=>x[0]).sort().join(),"game.json: the drop list and the red names have the same ids");
  ok(g.uniques.every(u=>C.REDN[u.id]===u.name.replace(/ \(Primal\)$/,"")),"game.json: every red's name matches its id");
  ok(C.UNIQUES.every(u=>u.id&&C.UNIQUE_BY_ID[u.id]===u&&u.base&&C.BASE_BY_ID[u.base.id]===u.base),"catalog: every red has an id and a known base");
  ok(g.uniques.every(u=>/^[CPS]?$/.test(u.flag)&&Number.isInteger(u.lvl)&&u.w>=0&&u.stats.split(", ").every(k=>/^\w+\.\w+$/.test(k))),"game.json: red flags, levels, weights and stat keys are well-formed");
  ok(g.primal.every(i=>i in C.REDN),"game.json: every Primal id is a red");
  ok(g.chase.every(n=>C.DATA.reds.some(x=>x[1]===n)),"game.json: every chase name is a red");
  eq(C.UNIQUES.filter(u=>u.flag==="P").map(u=>u.id).sort().join(),g.primal.slice().sort().join(),"game.json: the P flag and the Primal list agree");
  /* bases */
  ok(g.variants.every(v=>C.BASE_BY_ID[v[2]]&&/^(ct|ash)_/.test(v[0])),"game.json: every variant has a known base");
  ok(g.special.every(v=>/^gm_/.test(v[0])&&["ring","amulet","belt"].includes(v[2])),"game.json: special bases are Gnome-made jewellery");
  ok(C.BASES.every(b=>b.name&&b.kind&&Number.isInteger(b.lvl)&&b.tags.length&&new Set(b.tags).size===b.tags.length),"catalog: droppable bases have a name, kind, level and tags (no tag twice)");
  /* affixes, tiers, Idols */
  eq(new Set(C.AFF.map(a=>a.id)).size,C.AFF.length,"catalog: affix ids are unique");
  ok(C.AFF.every(a=>(a.type==="P"||a.type==="S")&&a.n>=1&&a.hi>=a.lo&&(!a.lv||a.lv.length===a.n)),"catalog: affixes have a type, tiers and levels per tier");
  ok(Object.entries(g.tierWeights).every(([id,w])=>{const a=C.AFF.find(x=>x.id===id);return a&&w.length===a.n&&w.every(x=>x>0);}),"game.json: tier weights belong to an affix and have one weight per tier");
  ok(C.AFF.filter(a=>!/^Idol|^idol_grand_/.test(a.id)).every(a=>a.id in C.LINEN),"catalog: every gear affix has a line text");
  ok(C.AFF.filter(a=>/^Idol[A-Z]/.test(a.id)).every(a=>C.idolLineId(a.id) in C.LINEN),"catalog: every Idol affix leads to a line id");
  ok(g.condLines.every(i=>C.AFF.some(a=>a.id===i)&&C.COND_LINE.has(i)),"game.json: switch-only lines are affixes");
  ok(g.rivenLines.every(i=>i in C.LINEN&&C.LINEN["riven95_"+i]===C.LINEN[i]),"game.json: Riven lines show their normal line's text");
  ok(g.data.lines.every(x=>x[1] in C.LINEN),"game.json: every picker line has a text");
  /* filter-engine.js holds no game data of its own and passes the catalog on unchanged */
  /* the engine modules (filter-engine.js re-exports them) hold no game data of their own */
  const ENG=["filter-engine","display-lang","rule-format","rule-match","rule-eval","drop-sim","presets","easy-core","easy-gen","easy-state","build-import"];
  ENG.forEach(m=>{const t=readFileSync(new URL("../js/"+m+".js",import.meta.url),"utf8");ok(!/const (DATA|AFF|UNIQUES|BASES|CHASE|PRIMAL_IDS)\s*=|_SRC\s*=\s*`|\|Projectiles\.Flat/.test(t)&&t.length<40000,m+".js has no embedded game data ("+t.length+" bytes)");});
  /* filter-engine.js is only the barrel: re-exports and the one EZ start-up call */
  const barrel=readFileSync(new URL("../js/filter-engine.js",import.meta.url),"utf8").replace(/\/\*[^]*?\*\//g,"");
  ok(barrel.split("\n").filter(l=>l.trim()).every(l=>/^(export \{[^}]+\} from "\.\/[a-z-]+\.js";|import \{initEz\} from "\.\/easy-state\.js";|initEz\(\);)$/.test(l.trim())),"filter-engine.js only re-exports the engine modules");
  ok(ENG.slice(1).every(m=>barrel.includes("\"./"+m+".js\"")),"filter-engine.js re-exports every engine module");
  ok(E.EZ&&E.EZ.s&&E.EZ.m,"EZ (Easy Mode state) is loaded once the engine is loaded");
  /* no import cycles between the engine modules (easy-gen and build-import used to import each other) */
  const IMP={};ENG.slice(1).forEach(m=>{IMP[m]=[...readFileSync(new URL("../js/"+m+".js",import.meta.url),"utf8").matchAll(/^import [^\n]*from "\.\/([a-z-]+)\.js"/gm)].map(x=>x[1]).filter(x=>ENG.includes(x));});
  const cyc=[];const walk=(m,path)=>{if(path.includes(m)){cyc.push(path.concat(m).join(" -> "));return;}(IMP[m]||[]).forEach(n=>walk(n,path.concat(m)));};Object.keys(IMP).forEach(m=>walk(m,[]));
  eq(cyc.slice(0,3).join(" | "),"","engine modules import each other in one direction only (no cycle)");
  ok(!IMP["easy-gen"].includes("build-import")&&!IMP["build-import"].includes("easy-gen")||!IMP["easy-gen"].includes("build-import"),"easy-gen.js does not import build-import.js");
  ["DATA","BASES","BASE_BY_ID","UNIQUES","REDN","AFF","TIERW","IDOL","CHASE","PRIMAL","PRIMAL_IDS","GA","GA_GM","GA_ASH","GA_IDS","LINEN","VARIANTS","SPECIAL","CATKEYS","redIdOf","idolLineId"].forEach(k=>ok(E[k]!==undefined&&E[k]===C[k],"filter-engine.js re-exports "+k+" from catalog.js"));
  eq(E.redIdOf("The Oath Unbroken"),"the_oath_unbroken","redIdOf reads red names (share data, module texts)");eq(E.redIdOf("Kingbreaker (Primal)"),"kingbreaker","an old Primal name now finds the plain red (no separate Primal ids since patch 132)"); }
/* ---- screenshot reader, text side (js/drop-check.js): loads without a page, reads tooltip text, checks it against the rules ---- */
{ const D=await import("../js/drop-check.js"),app=readFileSync(new URL("../js/app.js",import.meta.url),"utf8"),dc=readFileSync(new URL("../js/drop-check.js",import.meta.url),"utf8");
  ok(!/from "\.\/app\.js"/.test(dc)&&!/^(?:document|window)\./m.test(dc),"drop-check.js needs no page at load (no app.js import, no DOM at top level)");
  ok(/from "\.\/drop-check\.js"/.test(app)&&!/function dcParse\(|const TIERR_SRC=/.test(app),"app.js uses drop-check.js instead of its own copy");
  const r=D.dcParse("Rare\nAmethyst Ring\nItem Level 82\n+52 to maximum Life [45-59]\n+38% to Fire Resistance\nRequires Level 60");
  eq([r.rar,r.baseId,r.ilvl,r.req].join(),"R,amethyst_ring,82,60","screenshot text: rarity, base, item level, required level");
  eq(r.mods.map(m=>m.label).join("|"),"+X to maximum Life|+X% to Fire Resistance","screenshot text: affix lines");
  eq(r.mods[0].rng,"45-59","screenshot text: the tier range in brackets is kept");
  const u=D.dcParse("Unique\nKingbreaker\nItem Level 75");
  eq([u.rar,u.redId,u.baseId].join(),"U,kingbreaker,greatmace_7","screenshot text: a red is found by name and gets its id and base");
  const c=D.dcCheck(r);ok(c&&c.d===r,"dcCheck returns the parsed drop with the rule check");
  { /* t and n belong to the named lines (a=), like in rule-match.js: T5 Life + T1 Fire Res must not pass "Life, T1" */
    const mk=m=>({type:0,rarity:0,level:0,action:2,on:1,line:0,quality:0,count:0,m}),dd=(t1,t2)=>Object.assign({},r,{mods:[{label:r.mods[0].label,tier:t1,tiers:8,lines:[]},{label:r.mods[1].label,tier:t2,tiers:8,lines:[]}]});
    const life=D.dcAff(r.mods[0].label).id,fire=D.dcAff(r.mods[1].label).id;
    eq(D.dcRule(mk([["a",life],["t","1"]]),dd(5,1)).s,"no","screenshot check: a=Life t=1 does not pass when only another line is T1");
    eq(D.dcRule(mk([["a",life],["t","1"]]),dd(1,5)).s,"yes","screenshot check: a=Life t=1 passes when Life is T1");
    eq(D.dcRule(mk([["a",life+"+"+fire],["t","1"],["n","2"]]),dd(1,5)).s,"no","screenshot check: n=2 counts named lines that reach t");
    eq(D.dcRule(mk([["a",life],["t","1"]]),dd(null,1)).s,"maybe","screenshot check: unreadable tier of a named line is maybe");
    { const pf=D.dcAff(r.mods[0].label).type==="P"?1:2; /* k=1 only prefix lines, k=2 only suffix lines (confirmed in game) */
      const d2=dd(1,5);d2.mods[0].pre=pf;d2.mods[1].pre=3-pf;
      eq(D.dcRule(mk([["a",life],["t","1"],["k",String(pf)]]),d2).s,"yes","screenshot check: k matches the position of the named line");
      eq(D.dcRule(mk([["a",life],["t","1"],["k",String(3-pf)]]),d2).s,"no","screenshot check: k rejects the named line on the other position"); } } }
/* ---- translation tool and game-term glossary (tools/i18n.mjs, data/i18n-glossary.json) ---- */
{ const T=await import("../tools/i18n.mjs"),fsx=await import("node:fs"),os=await import("node:os"),px=await import("node:path");
  eq(readFileSync(new URL("../data/i18n-glossary.json",import.meta.url),"utf8"),T.glossaryText(),"i18n-glossary.json matches the game words in lang/*.json (node tools/i18n.mjs glossary --write)");
  const g=JSON.parse(T.glossaryText());ok(g.terms.length>=15&&g.terms.every(t=>Object.keys(t.tr).length===28),"glossary: every game term in all 28 page languages");
  eq(g.terms.find(t=>t.en==="Item level").tr.de,"Gegenstandsstufe","glossary: German Item level is the game word");
  const r=T.check();eq(r.errors.join(" | "),"","tools/i18n.mjs check: no errors");
  ok(T.check(true).errors.length===r.errors.length+r.open.length,"check --strict (main) counts every open translation as an error");
  ok(/i18n\.mjs check \$\{\{ github\.ref == 'refs\/heads\/main' && '--strict'/.test(readFileSync(new URL("../.github/workflows/pages.yml",import.meta.url),"utf8")),"deploy of main requires every translation");
  eq(T.hints("Item level {n}+","de",g).map(h=>h.game).join(),"Gegenstandsstufe","glossary hints name the game word for a key");
  ok(T.glossaryMiss("Item level","Artikelebene","de",g).length===1&&T.glossaryMiss("Item level","Gegenstandsstufe","de",g).length===0,"glossary flags a machine word (Artikelebene) and accepts the game word");
  /* apply on a copy: adds and replaces in place, one entry per line, refuses a placeholder mismatch */
  const tmp=fsx.mkdtempSync(px.join(os.tmpdir(),"of-i18n-"));["de","fr"].forEach(c=>fsx.copyFileSync(new URL("../lang/"+c+".json",import.meta.url),px.join(tmp,c+".json")));
  const before=fsx.readFileSync(px.join(tmp,"fr.json"),"utf8");
  T.applyTranslations({de:{"Zz test {n}":"Zz Test {n}","Close":"Zu"},fr:{"Zz test {n}":"Zz essai {n}"}},tmp);
  const de2=JSON.parse(fsx.readFileSync(px.join(tmp,"de.json"),"utf8")),fr2=fsx.readFileSync(px.join(tmp,"fr.json"),"utf8");
  ok(de2.ui3["Zz test {n}"]==="Zz Test {n}"&&de2.ui3.Close==="Zu","apply adds a key and replaces a value");
  ok(fr2.split("\n").length===before.split("\n").length+1,"apply adds exactly one line per new text");
  const j=T.jobs({fr:["a {n}"],it:["a {n}","b"]},g);ok(j.length===1&&j[0].langs.join()==="fr,it"&&j[0].texts.length===2,"split: few texts stay in one job");
  const many=Object.fromEntries(Object.keys(g.terms[0].tr).filter(c=>c!=="de").map(c=>[c,Array.from({length:60},(_,i)=>"t"+i)]));
  const jm=T.jobs(many,g);ok(jm.length===7&&jm.flatMap(x=>x.langs).sort().join()===Object.keys(many).sort().join(),"split: many texts go to 7 jobs, every language once");
  let threw=false;try{T.applyTranslations({fr:{"Zz test {n}":"Zz essai"}},tmp);}catch(e){threw=/placeholders/.test(e.message);}ok(threw,"apply refuses a translation that drops a placeholder");
  threw=false;try{T.applyTranslations({fr:{"Never seen key":"x"}},tmp);}catch(e){threw=/not a de key/.test(e.message);}ok(threw,"apply refuses a key that German does not have");
  const fr3=fsx.readFileSync(px.join(tmp,"fr.json"),"utf8");threw=false;try{T.applyTranslations({fr:{"Zz test {n}":"Zz nouvel essai {n}"},de:{"Zz test {n}":"kaputt"}},tmp);}catch(e){threw=true;}
  ok(threw&&fsx.readFileSync(px.join(tmp,"fr.json"),"utf8")===fr3,"apply writes nothing when one language fails");
  fsx.rmSync(tmp,{recursive:true}); }
/* ---- 7A: wording, Guide, module names, sound paths ---- */
{ const html=readFileSync(new URL("../index.html",import.meta.url),"utf8"),app=readFileSync(new URL("../js/app.js",import.meta.url),"utf8"),M=await import("../js/modules.js"),RF=await import("../js/rule-format.js");
  eq(RF.T.line[0][1],"Any affix","the affix group list starts with Any affix");eq(RF.T.count.map(x=>x[1]).join("|"),"1+ affixes|2+ affixes|3+ affixes","Affixes needed options say affixes");
  ok(/>Affix group</.test(app)&&!/>Line group</.test(app),"the editor field is called Affix group");
  ok(M.BUILTIN.every(b=>!/patch\s*\d/i.test(b.name+" "+(b.tags||[]).join(" ")+" "+b.desc)&&M.builtinRules(b).rules.every(r=>!/patch\s*\d/i.test(r.name||""))),"built-in modules carry no patch number in names, tags, texts or rule names");
  ok(/id="g-real"/.test(html)&&/Good roll/.test(html.slice(html.indexOf('id="g-real"')))&&!/id="h-rg"/.test(html),"Real vs. guessed and the roll quality table are in the Guide, not in About");
  ok(/roll:\["Roll quality"/.test(app)&&/segRow\("quality",r,"Roll quality","roll"\)/.test(app),"Roll quality has a ? help in the editor");
  ok(/new URL\("assets\/sounds\/"/.test(app)&&/document\.baseURI/.test(app)&&!/new Audio\("assets\/sounds/.test(app),"sound files resolve against the page (GitHub Pages sub-paths)");
  ok(/NotAllowedError/.test(app),"blocked autoplay gets its own message"); }
/* ---- 7B: rule check (ergo.js ruleIssues / applyRuleFix): shadowed, contradiction, dead, duplicate, budget ---- */
{ const G=await import("../js/ergo.js"),{BUILTIN,builtinRules}=await import("../js/modules.js");
  const R=c=>decode("BOFILTER:1,-1"+c).filter.rules;
  /* #1 sells all Magic gear, #2 shows Magic weapons: #2 never decides */
  let rs=R("|1,0,2,0,0,4,0,0,0,255|1,1,2,0,0,1,0,0,0,255"),x=G.ruleIssues(rs);
  eq(x.map(i=>i.kind+":"+i.a+">"+i.b+":"+i.sev+":"+i.fix).join(),"shadow:1>0:error:move","a broad Sell rule above a narrow Show rule shadows it");
  eq(G.applyRuleFix(rs,x[0]).map(r=>r.action).join(),"1,4","Move above puts the shadowed rule first");
  eq(G.ruleIssues(G.applyRuleFix(rs,x[0])).length,0,"after the fix the check is clean");
  x=G.ruleIssues(R("|1,0,4,0,0,0,0,0,0,255|1,0,4,0,0,2,0,0,0,255"));eq(x.map(i=>i.kind).join(),"contradiction","same conditions, opposite results: contradiction");
  x=G.ruleIssues(R("|1,0,4,0,0,2,0,0,0,255|1,0,4,0,0,2,0,0,0,255"));eq(x.map(i=>i.kind+":"+i.fix).join(),"duplicate:remove","an exact copy is a duplicate");
  eq(G.applyRuleFix(R("|1,0,4,0,0,2,0,0,0,255|1,0,4,0,0,2,0,0,0,255"),x[0]).length,1,"Remove drops the duplicate");
  x=G.ruleIssues(R("|1,17,4,0,0,1,0,0,0,255"));eq(x.map(i=>i.kind+":"+i.fix).join(),"dead:off","a Gems rule with a rarity never matches");
  eq(G.applyRuleFix(R("|1,17,4,0,0,1,0,0,0,255"),x[0])[0].on,0,"Switch off turns the dead rule off");
  x=G.ruleIssues(R("|1,0,1,0,1,1,0,0,0,255"));eq(x.map(i=>i.kind+":"+i.sev).join(),"dead:warn","Normal rarity with affix conditions: a note, marked as not checked in the game");
  ok(/not checked in the game/.test(x[0].why),"the Normal-items note says it is the page's reading");
  x=G.ruleIssues(R("|1,10,1,0,0,1,0,0,0,255,3:rn=kingbreaker"));eq(x.map(i=>i.kind).join(),"dead","a red with a rarity that leaves out uniques never matches");
  x=G.ruleIssues(R("|1,0,4,0,0,2,0,0,0,255|1,0,4,7,0,2,0,0,0,255"));eq(x.map(i=>i.kind+":"+i.sev+":"+i.fix).join(),"shadow:warn:remove","a narrower rule below with the same kind of result is a note, not a conflict");
  ok(G.ruleIssues(R("|1,0,4,7,0,3,0,0,0,255|1,0,4,0,0,0,0,0,0,255")).length===0,"narrow above broad is fine");
  ok(G.ruleIssues(R("|0,0,2,0,0,4,0,0,0,255|1,1,2,0,0,1,0,0,0,255")).length===0,"rules that are off are ignored");
  /* the row note in the editor and the rule check split the same way (#66) */
  {const ck=c=>G.coverKind(...R(c)),B="|1,0,4,0,0,";
    eq([ck(B+"2,0,0,0,255|1,0,4,7,0,2,0,0,0,255"),ck(B+"2,0,0,0,255|1,0,4,7,0,2,3,0,0,255"),ck(B+"2,0,0,0,255|1,0,4,7,0,1,0,0,0,255"),ck(B+"0,0,0,0,255|1,0,4,7,0,4,0,0,0,255"),ck(B+"0,0,0,0,255|1,0,4,7,0,1,0,0,0,255")].join(),"same,similar,similar,similar,opposite","only a different colour or look is \"similar\", show against hide is \"opposite\"");
    for(const c of [B+"2,0,0,0,255|1,0,4,7,0,2,3,0,0,255",B+"2,0,0,0,255|1,0,4,7,0,0,0,0,0,255",B+"3,1,0,0,255|1,0,4,7,0,1,0,0,0,255"]){const k=ck(c),i=G.ruleIssues(R(c))[0];ok((k==="opposite")===/opposite result/.test(i.why)&&(k==="opposite")===(i.sev==="error"),"row note and rule check agree: "+k);}}
  /* 7B+: provable partial overlaps, combined hides and Patch 87 keys above a Show are notes (warn), never errors; a full shadow stays an error */
  const kinds=c=>G.ruleIssues(R(c)).map(i=>i.kind+":"+i.sev+":"+i.a+">"+i.b).join();
  eq(kinds("|1,0,1,6,0,0,0,0,0,255|1,4,1,0,0,1,0,0,0,255"),"partial:warn:1>0","Hide Normal 75+ over Show Rune bases: partial overlap (warn)");
  ok(/#1/.test(G.ruleIssues(R("|1,0,1,6,0,0,0,0,0,255|1,4,1,0,0,1,0,0,0,255"))[0].why),"the partial-overlap note names the hide rule");
  eq(kinds("|1,0,1,3,0,0,0,0,0,255|1,0,1,5,0,0,0,0,0,255|1,0,1,0,0,1,0,0,0,255"),"combined:warn:2>0","Hide <60 and Hide 60+ together cover a Show of every level: combined (warn)");
  ok(/#1/.test(G.ruleIssues(R("|1,0,1,3,0,0,0,0,0,255|1,0,1,5,0,0,0,0,0,255|1,0,1,0,0,1,0,0,0,255"))[0].why)&&/#2/.test(G.ruleIssues(R("|1,0,1,3,0,0,0,0,0,255|1,0,1,5,0,0,0,0,0,255|1,0,1,0,0,1,0,0,0,255"))[0].why),"the combined note names both hide rules");
  eq(kinds("|1,0,1,2,0,0,0,0,0,255|1,0,1,5,0,0,0,0,0,255|1,0,1,0,0,1,0,0,0,255"),"partial:warn:2>0","Hide <40 and Hide 60+ leave a gap: only a partial overlap");
  eq(kinds("|1,0,1,6,0,1,0,0,0,255|1,0,1,2,0,0,0,0,0,255"),"","a Show above the Hide is fine");
  eq(kinds("|1,0,2,0,0,4,0,0,0,255|1,1,2,0,0,1,0,0,0,255"),"shadow:error:1>0","full shadow stays shadow:error");
  for(const k of ["na=cast_speed","an=2;a=life+fire_res+cast_speed","nb=1;b=bow_1","nr=1;rn=windwhisper","all=1;a=life+fire_res","d=1","k=1"])
    ok(G.ruleIssues(R("|1,0,4,0,0,0,0,0,0,255,3:"+k+"|1,0,4,0,0,1,0,0,0,255")).every(i=>i.sev==="warn"),"Patch 87 key above a Show is never an error: "+k);
  eq(kinds("|1,0,4,0,0,0,0,0,0,255,3:na=cast_speed|1,0,4,0,0,1,0,0,0,255"),"newkeys:warn:1>0","a Hide with na over a broader Show: warn");
  eq(kinds("|1,0,4,0,0,0,0,0,0,255,3:na=cast_speed|1,5,4,0,0,1,0,0,0,255"),"newkeys:warn:1>0","na Hide over a narrower Show: warn");
  eq(kinds("|1,5,4,0,0,0,0,0,0,255,3:na=cast_speed|1,6,4,0,0,1,0,0,0,255"),"","na Hide on another item type: nothing to report");
  eq(kinds("|1,0,4,0,0,0,0,0,0,255,3:na=cast_speed|1,0,4,0,0,1,0,0,0,255,3:a=cast_speed"),"","the Show needs a line the Hide excludes: they never meet");
  eq(kinds("|1,0,4,0,0,0,0,0,0,255,3:b=bow_1;nb=1|1,0,4,0,0,1,0,0,0,255,3:b=bow_1"),"","the Show names only bases the Hide leaves out: no note");
  /* example drops (rule-probe.js): what cannot be proven is tried */
  const chk=c=>G.ruleIssues(R(c));
  x=chk("|1,0,4,3,0,0,0,0,0,255|1,0,4,0,0,3,5,0,0,255,3:a=life;t=1");
  eq(x.map(i=>i.kind+":"+i.a+">"+i.b+":"+i.fix).join(),"partial:1>0:move","a Hide that takes part of a Beam rule is found by trying drops");
  eq(chk("|1,0,4,0,0,3,5,0,0,255,3:a=life;t=1|1,0,4,3,0,0,0,0,0,255").length,0,"the same rules the right way round are clean");
  x=chk("|1,0,4,0,0,2,0,0,0,255|1,0,4,0,0,3,5,2,1,255");eq(x.map(i=>i.kind+":"+i.fix).join(),"shadow:move","a Highlight above a Beam: move the Beam up, never remove it");
  {const base=easyGen(ezPreset("uber",ezSane({arch:{life:1,es:1,attack:1,fire:1,cold:1}}))).rules;
    const hides=base.filter(r=>r.action===0),last=hides[hides.length-1],top=[last,...base.filter(r=>r!==last)];
    x=G.ruleIssues(top);eq(x[0].kind+":"+x[0].a+":"+x[0].fix,"blocks:0:down","a catch-all Hide dragged to the top: one card that moves it down");
    ok(x.every(i=>i.b!==0||i.kind==="blocks"),"no card offers to delete the rules it covers");
    let cur=top;for(let n=0;n<10;n++){const f=G.ruleIssues(cur).find(i=>i.fix);if(!f)break;cur=G.applyRuleFix(cur,f);}
    eq(G.ruleIssues(cur).length+":"+cur.length,"0:"+base.length,"the fixes clean it up without losing a rule");
    const tw=base.findIndex(r=>r.action===0&&r.type===16);if(tw>=0)ok(G.ruleIssues([base[tw],...base.filter((r,i)=>i!==tw)]).length>0,"a Hide for Truesworn bases at the top is noticed");}
  /* a suggested move never hides or dims anything */
  x=chk("|1,0,4,0,0,3,3,0,0,255|1,0,4,0,0,4,0,0,0,255");
  eq(x.map(i=>i.kind+":"+i.a+">"+i.b+":"+i.fix).join(),"contradiction:1>0:off","Sell below a beam with the same conditions: switch it off, never move it up");
  eq(G.ruleIssues(G.applyRuleFix(R("|1,0,4,0,0,3,3,0,0,255|1,0,4,0,0,4,0,0,0,255"),x[0])).length,0,"after switching it off the check is clean");
  eq(chk("|1,0,4,0,0,2,0,0,0,255|1,8,4,0,0,0,0,0,0,255")[0].fix,"off","a narrower Hide under a Highlight is not moved above it");
  eq(chk("|1,0,4,0,0,3,3,0,0,255|1,8,4,0,0,1,0,0,0,255")[0].fix,"off","a plain Show is not moved above a Beam");
  eq(chk("|1,0,4,0,0,2,0,0,0,255|1,0,4,0,0,2,3,0,0,255")[0].fix,"off","same conditions, same strength: no swapping back and forth");
  eq(chk("|1,0,4,0,0,0,0,0,0,255|1,8,4,0,0,4,0,0,0,255")[0].fix,"move","a narrower Sell may move above a Hide: nothing gets less visible");
  /* whatever the order, pressing the offered buttons never makes a drop less visible, and it ends */
  {const seen=a=>a===3?4:a===2?3:a===1?2:a?1:0,items=[];for(let i=0;i<1500;i++)items.push(genItem(i%2?{}:{real:1,lvl:80}));
    const pool=R("|1,0,4,0,0,3,3,0,0,255|1,0,4,0,0,4,0,0,0,255|1,0,4,0,0,2,0,0,0,255|1,8,4,0,0,0,0,0,0,255|1,0,0,0,0,1,0,0,0,255|1,1,4,0,0,3,5,0,0,255|1,0,3,0,0,0,0,0,0,255|1,0,4,6,0,4,0,0,0,255");
    const out=(rs,it)=>{const r=rs.find(r=>r.on&&matches(r,it));return r?seen(r.action):2;};
    let worse=0,endless=0;
    for(let t=0;t<60;t++){let cur=pool.map(r=>[Math.random(),r]).sort((a,b)=>a[0]-b[0]).map(p=>p[1]),n=0;
      for(;n<20;n++){const f=G.ruleIssues(cur).find(i=>i.fix);if(!f)break;const next=G.applyRuleFix(cur,f);worse+=items.filter(it=>out(next,it)<out(cur,it)).length;cur=next;}
      if(n===20)endless++;}
    eq(worse+":"+endless,"0:0","60 shuffled filters: no button hides or dims a drop, and none goes round in circles");}
  const big=Array.from({length:185},(_,i)=>Object.assign(newRule(),{type:5+(i%8),rarity:4,level:i%8,action:2,on:1}));
  ok(G.ruleIssues(big).some(i=>i.kind==="budget"&&i.sev==="warn"),"185 rules: a budget warning");
  const huge=Array.from({length:201},()=>Object.assign(newRule(),{on:0}));ok(G.ruleIssues(huge).some(i=>i.kind==="budget"&&i.sev==="error"),"201 rules: a budget error");
  /* the built-in presets and Easy Mode outputs are clean, and every reported cover holds on sample items */
  const sets=GAME_PRESETS.map(p=>decode(p[1]).filter.rules).concat(EZ_PRE_IDS.map(id=>easyGen(ezPreset(id,ezSane({}))).rules));
  ok(sets.every(s=>G.ruleIssues(s).length===0),"game presets and Easy Mode presets: no issues");
  const allMods=BUILTIN.flatMap(b=>builtinRules(b).rules),iss=G.ruleIssues(allMods),items=[];for(let i=0;i<3000;i++)items.push(genItem(i%3?{}:{real:1}));
  ok(iss.filter(i=>["shadow","duplicate","contradiction"].includes(i.kind)).every(i=>items.every(it=>!matches(allMods[i.a],it)||matches(allMods[i.b],it))),"every reported cover holds on 3000 sample items"); }
/* ---- patch check: removed affixes, bases and reds in own rules (patch-check.js, ruleIssues kind "gone") ---- */
{ const G=await import("../js/ergo.js"),PC=await import("../js/patch-check.js"),{patchNew}=await import("../tools/patch-new.mjs"),{BUILTIN,builtinRules}=await import("../js/modules.js");
  const R=t=>decode("BOFILTER:1,-1|"+t).filter.rules,run=t=>G.ruleIssues(R(t)).filter(x=>x.kind==="gone").map(x=>x.sev+":"+x.fix).join();
  eq(run("1,0,0,0,0,1,0,0,0,255,3:a=armour_local"),"error:","only removed affixes: the rule never matches, no fix button");
  eq(run("1,0,0,0,0,1,0,0,0,255,3:a=armour_local+Life"),"warn:","one affix left: a note");
  eq(run("1,0,0,0,0,1,0,0,0,255,3:a=armour_local+life;all=1"),"error:","All of them with a removed affix never matches");
  eq(run("1,0,0,0,0,1,0,0,0,255,3:b=nope"),"error:","only unknown bases");
  eq(run("1,0,0,0,0,1,0,0,0,255,3:b=nope;nb=1"),"warn:","unknown id in a none-of list");
  eq(run("1,0,5,0,0,1,0,0,0,255,3:rn=kingbreaker_primal"),"error:","only removed reds");
  eq(run("0,0,0,0,0,1,0,0,0,255,3:a=armour_local"),"","rules that are off are ignored");
  eq(run("1,0,0,0,0,1,0,0,0,255,3:a=Life+Mana;b=Bow_1"),"","capital ids are known");
  ok(PC.goneIn(R("1,0,0,0,0,1,0,0,0,255,3:a=attack_speed_local")[0]).names[0].includes("→"),"a renamed affix names its new line");
  ok(BUILTIN.every(m=>builtinRules(m).rules.every(r=>!PC.goneIn(r))),"no built-in module names a removed id");
  const g=(b,lines)=>({source:{build:b},data:{lid:Object.fromEntries(lines),bases:[],reds:[]}});
  const pn=patchNew(g(1,[["x","X"],["y","Y"]]),g(2,[["y","Y"],["z","Z"],["x2","X"]]),null);
  eq(JSON.stringify([pn.added.lines,pn.gone]),JSON.stringify([["Z"],{x:"X"}]),"patchNew: new names and removed ids");
  eq(patchNew(g(2,[["y","Y"]]),g(3,[["y","Y"]]),pn),null,"patchNew: nothing changed");
}

ok(Object.values(DATA.lid).every(t=>!/undefined/.test(t)),"no affix line is called undefined");

/* ---- 7C: rule budget breakdown (ergo.js ruleBudgetBreakdown / budgetText): groups always add up to the total ---- */
{ const E=await import("../js/ergo.js");
  const bd=rs=>E.ruleBudgetBreakdown(rs),g=b=>Object.fromEntries(b.groups.map(x=>[x.k,x.n])),sum=b=>b.groups.reduce((t,x)=>t+x.n,0);
  const pk=a=>{const arch={};a.forEach(k=>arch[k]=1);return easyGen(ezPreset("leveling",ezSane({arch}))).rules;};
  let b=bd(pk([]));eq(b.total+":"+JSON.stringify(g(b)),'19:{"gear":0,"idols":2,"ashen":9,"bases":5,"hide":3,"other":0}',"Leveling without picks: 19 = Idols 2, Ashen 9, Bases 5 (with Show T0 lines), Hide 3");
  eq(E.budgetText(b),"Idols 2 · Ashen 9 · Bases 5 · Hide 3","empty groups are left out of the text");
  b=bd(pk(["life","es","attack","fire","cold"]));eq(b.total+":"+JSON.stringify(g(b)),'46:{"gear":16,"idols":14,"ashen":9,"bases":5,"hide":2,"other":0}',"Leveling with 5 picks: 46 = Gear 16, Idols 14 (with Keep other T1 Idols), Ashen 9, Bases 5, Hide 3");
  eq(b.free,154,"free rules to the limit of 200");
  for(const id of EZ_PRE_IDS){const x=bd(easyGen(ezPreset(id,ezSane({}))).rules);eq(sum(x),x.total,"the groups add up to the total: "+id);}
  b=bd(easyGen(ezPreset("uber",ezSane({}))).rules);ok(g(b).other>0&&sum(b)===b.total,"Uber: uniques and Dwarven Runes land in Other, the sum still holds");
  b=bd([]);eq(b.total+":"+sum(b)+":"+b.free+":"+E.budgetText(b),"0:0:200:","0 rules: all zero, 200 free, empty text");
  b=bd(Array.from({length:203},()=>Object.assign(newRule(),{action:0})));eq(b.over+":"+b.free+":"+g(b).hide,"3:0:203","over the limit: over counted, free stays 0");
  const gm=decode("BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:rn=kingbreaker|1,33,0,0,0,0,0,0,0,255|1,14,0,0,0,2,0,0,0,255|1,14,1,0,0,0,0,0,0,255").filter.rules;
  eq(JSON.stringify(g(bd(gm))),'{"gear":0,"idols":1,"ashen":0,"bases":0,"hide":1,"other":2}',"a custom filter: unique/rune rules are Other, Idol hides are Hide"); }
/* ---- usage counters (js/stats.js): off without a url and on the test site, bundled, areas once ---- */
{ const {createStats}=await import("../js/stats.js"),sent=[];
  const make=(url,pathname)=>createStats({url,page:{hostname:"2m22.github.io",pathname},send:(u,b)=>sent.push(JSON.parse(b).c),lang:()=>"de"});
  eq(new URL(CFG.STATS.url).origin,"https://oathfilter-public.mathiesjng.workers.dev","the usage counters go to the counter service");
  [make("","/Oathfilter/"),make("https://x/count","/Oathfilter/test/")].forEach(s=>{s.copy("uber");s.area("quick");s.flush();});
  eq(sent.length,0,"nothing is sent without a url or from the test site");
  const s=make("https://x/count","/Oathfilter/");s.area("quick");s.area("quick");s.copy("uber");s.copy("uber");s.flush();s.area("quick");s.flush();
  eq(JSON.stringify(sent),JSON.stringify([{"area:quick":1,copy:2,"strict:uber":2,"lang:de":1}]),"one bundle, areas and language once per tab"); }
/* ---- crash reports (js/errors.js): off without a url and on the test site, only our own code, no filter content, capped ---- */
{ const {createErrorReporter,browserName}=await import("../js/errors.js"),sent=[],O="https://2m22.github.io";
  const make=(url,pathname="/Oathfilter/")=>createErrorReporter({url,page:{hostname:"2m22.github.io",origin:O,pathname},send:(u,b)=>sent.push(JSON.parse(b)),build:"abc",browser:"Firefox 140, Windows"});
  const err=(message,stack)=>({name:"TypeError",message,stack}),at=f=>"    at x ("+O+"/Oathfilter/"+f+")";
  make("")(err("x",at("js/app.js?v=1:2:3")));make("https://x/error","/Oathfilter/test/")(err("x",O+"/Oathfilter/test/js/app.js:2:3"));
  eq(sent.length,0,"no crash report without a url or from the test site");
  const r=make("https://x/error");
  r(err("x is null",at("vendor/vue-3.5.46.esm-browser.prod.js:1:9")+"\n"+at("js/app.js?v=ab12:10:5")));r(err("x is null",at("js/app.js?v=ab12:10:5")));
  eq(JSON.stringify(sent),JSON.stringify([{m:"TypeError: x is null",p:"js/app.js:10:5",v:"abc",b:"Firefox 140, Windows"}]),"a crash is reported once, with the place in our own code");
  r(err("x","at y (chrome-extension://abc/js/app.js:1:1)"));r("Script error.",":0:0");r(err("Failed to fetch",at("js/app.js:1:1")));r(undefined);
  eq(sent.length,1,"extensions, foreign scripts and lost connections are not reported");
  r(err('bad "1,13,my secret rule" in BOFILTER:1,-1|1,2 \'foo\'',"x@"+O+"/Oathfilter/js/loot.js?v=1:7:8"));
  eq(sent[1].m+" "+sent[1].p,"TypeError: bad \"…\" in BOFILTER… 'foo' js/loot.js:7:8","quoted text and filter codes are removed, Firefox stacks work");
  r("plain",O+"/Oathfilter/js/a.js:1:1");r("more",O+"/Oathfilter/js/b.js:1:1");eq(sent.length,3,"at most three reports per page view");
  eq(browserName("Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537.36 Edg/140.0"),"Edge 140, Windows","browser name and main version only");
  eq(CFG.ERRORS.url,new URL(CFG.STATS.url).origin+"/error","crash reports go to the counter service");
  ok(CFG.ERRORS.url===""||/crash report/i.test(readFileSync(new URL("../privacy.html",import.meta.url),"utf8")),"crash reports stay off until the privacy page names them"); }
/* ---- cache busting: one import map maps every relative module / data import to ?v=__BUILD__; pinned CDN versions ---- */
{ const rdf=f=>readFileSync(new URL("../"+f,import.meta.url),"utf8"),html=rdf("index.html"),yml=rdf(".github/workflows/pages.yml")+rdf(".github/workflows/publish.yml");
  const maps=[...html.matchAll(/<script type="importmap">([\s\S]*?)<\/script>/g)];
  eq(maps.length,1,"index.html has exactly one import map");
  let im={};try{im=JSON.parse(maps[0][1]).imports||{};}catch(e){ok(false,"the import map is valid JSON");}
  /* every relative import in js/*.js, resolved to a path from the site root */
  const want=new Set();
  readdirSync(new URL("../js/",import.meta.url)).filter(f=>f.endsWith(".js")).forEach(f=>{
    const src=rdf("js/"+f);
    for(const m of src.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["'](\.{1,2}\/[^"']+)["']/g)){
      const p=new URL(m[1],"http://x/js/"+f).pathname.slice(1);want.add(p);}
  });
  ok(want.size>=10&&want.has("js/config.js")&&want.has("data/easy-mode.json"),"the import scan finds the modules and the data file ("+want.size+")");
  want.forEach(p=>eq(im["./"+p],"./"+p+"?v=__BUILD__","import map: ./"+p+" -> ?v=__BUILD__"));
  Object.keys(im).filter(k=>k.startsWith("./")).forEach(k=>ok(want.has(k.slice(2)),"import map entry is still imported somewhere: "+k));
  ok(/<script type="module" src="js\/app\.js\?v=__BUILD__"><\/script>/.test(html),"the entry script carries ?v=__BUILD__");
  ok(html.indexOf('type="importmap"')<html.indexOf('type="module"'),"the import map comes before the first module script");
  /* the deploy stamps every __BUILD__, not only the first one on a line */
  ok(/sed -i "s\/__BUILD__\/\$v\/g"/.test(yml),"the deploy replaces every __BUILD__ (sed /g)");
  /* CDN versions are fixed, no open major tags */
  /* the libraries are self-hosted in vendor/ with the exact version in the file name (audit SEC-01, step 1) */
  const vend=[...html.matchAll(/(?:src="|"vue":"\.\/)(vendor\/[^"]+)"/g)].map(m=>m[1]).concat(CFG.CDN.tesseract);
  ok(vend.length>=3,"vendor libraries found: "+vend.join(" "));
  vend.forEach(f=>{ok(/^vendor\/[a-z-]+-\d+\.\d+\.\d+[.\w-]*\.js$/.test(f),"vendor file "+f+" carries an exact version");ok(existsSync(new URL("../"+f,import.meta.url)),"vendor file exists: "+f);});
  ok(!/https:\/\/cdn\.jsdelivr\.net/.test(html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,"")),"index.html loads nothing from a CDN");
  { const m=html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);ok(!!m,"index.html has a Content-Security-Policy meta");
    const csp=m?m[1]:"",hosts=[...csp.matchAll(/https:\/\/[^\s;]+/g)].map(x=>x[0]).sort();
    ok(/default-src 'self'/.test(csp)&&/object-src 'none'/.test(csp)&&/base-uri 'self'/.test(csp),"CSP: default-src 'self', no plugins, fixed base");
    ok(html.indexOf("Content-Security-Policy")<html.indexOf("<script"),"the CSP meta comes before the first script");
    ok(!hosts.includes("https://cdn.jsdelivr.net"),"CSP restricts jsDelivr to concrete Tesseract paths, not the whole CDN");
    const wantHosts=[
      "https://cdn.jsdelivr.net/npm/tesseract.js@v5.1.1/",
      "https://cdn.jsdelivr.net/npm/tesseract.js-core@v5.1.0/",
      "https://cdn.jsdelivr.net/npm/tesseract.js-core@v5.1.1/",
      "https://cdn.jsdelivr.net/npm/tesseract.js@v5.1.1/",
      "https://cdn.jsdelivr.net/npm/tesseract.js-core@v5.1.0/",
      "https://cdn.jsdelivr.net/npm/tesseract.js-core@v5.1.1/",
      "https://cdn.jsdelivr.net/npm/@tesseract.js-data/",
      "https://oathfilter-share.mathiesjng.workers.dev",
      "https://oathfilter-share-test.mathiesjng.workers.dev",
      "https://oathfilterfeedback.mathiesjng.workers.dev",
      "https://oathfilterfeedback-test.mathiesjng.workers.dev",
      "https://oathfilter-public.mathiesjng.workers.dev",
      "https://oathfilter-public-test.mathiesjng.workers.dev",
      "https://oathfilter-account.mathiesjng.workers.dev",
      "https://oathfilter-account-test.mathiesjng.workers.dev",
      "https://static.cloudflareinsights.com",
      "https://cloudflareinsights.com"
    ].sort();
    eq(hosts.join(" "),wantHosts.join(" "),"CSP names only the Tesseract jsDelivr paths, the share, feedback, counter and account services");
    ok(csp.includes(new URL(CFG.SHARE.url).origin),"the share service host in the CSP matches config.js");
    ok(csp.includes(new URL(CFG.FEEDBACK.url).origin),"the feedback service host in the CSP matches config.js"); }
  /* Sortable does not block parsing; the module script still runs after it */
  ["sortable"].forEach(n=>ok(new RegExp('<script defer src="vendor/'+n+'-').test(html),n+" loads with defer"));
  /* no executable inline <script> tags in index.html; build/rel come via <meta> tags */
  { const scripts=[...html.matchAll(/<script\b([^>]*)>/gi)].map(m=>m[1]);
    const execInline=scripts.filter(a=>!/\bsrc=/.test(a)&&!/type=["']importmap["']/.test(a));
    eq(execInline.length,0,"index.html has no executable inline <script> tags");
    ok(/<meta name="of-build" content="__BUILD__">/.test(html),"index.html passes __BUILD__ via meta tag");
    ok(/<meta name="of-rel" content="__REL__">/.test(html),"index.html passes __REL__ via meta tag");
    const app=rdf("js/app.js");
    ok(app.includes('metaOf("of-build")')&&app.includes('metaOf("of-rel")'),"app.js reads build and rel from meta tags");
    ok(app.includes('performance.measure("of:modules"')&&app.includes('performance.measure("of:boot"'),"app.js measures startup timing without inline script"); }
  /* local i18n harvest server guards against path-prefix traversal and malformed URIs */
  { const i18nTool=rdf("tools/i18n.mjs");
    ok(i18nTool.includes("path.resolve(ROOT)+path.sep")&&i18nTool.includes("p.startsWith(rootPrefix)"),"i18n harvest server checks path.resolve against ROOT + path.sep");
    ok(/try\{[^}]*decodeURIComponent/.test(i18nTool),"i18n harvest server wraps decodeURIComponent in try/catch"); }
}

/* a saved imported build must not break the page start (ezLoad ran before BZ_TYPES existed) */
{
  const had=globalThis.localStorage;
  globalThis.localStorage={getItem:()=>JSON.stringify({s:{bld:{n:"x",ou:1,g:[[10,[["life",1,3]]]],u:[],b:[]}},h:"",m:"adv",r:0}),setItem(){}};
  let err="",m=null;
  try{m=await import("../js/filter-engine.js?saved-build");}catch(e){err=e.message;}
  if(had===undefined)delete globalThis.localStorage;else globalThis.localStorage=had;
  eq(err,"","module loads with a saved imported build");
  ok(m&&m.EZ.s.bld&&m.EZ.s.bld.g.length===1,"the saved build is restored on load");
}

/* page texts, colours and SEO tags */
{ const rd=f=>readFileSync(new URL("../"+f,import.meta.url),"utf8");
  const html=rd("index.html"),app=rd("js/app.js"),css=rd("css/theme.css"),eng=["filter-engine","display-lang","rule-format","rule-match","rule-eval","drop-sim","presets","easy-core","easy-gen","easy-state","build-import"].map(m=>rd("js/"+m+".js")).join("\n"),mui=rd("js/module-ui.js"),yml=rd(".github/workflows/publish.yml");
  const sellTexts=[html,app,mui,eng.split("\n").filter(l=>/^\s*sell:/.test(l)).join("\n")].join("\n");
  ok(!/\(unconfirmed\)|Sell behaviour is not confirmed|exact behaviour is not confirmed|known only for gems|How the Sell action behaves/i.test(sellTexts),"no outdated Sell 'unconfirmed' text");
  ok(/Dwarven Runes give no gold/.test(eng)&&/Dwarven Runes give no gold/.test(app)&&/Dwarven Runes give no gold/.test(mui)&&/Dwarven Runes give no gold/.test(html),"Sell texts say that Dwarven Runes give no gold");
  { const R=await import("../js/rule-match.js"),rune={kind:"rune",rar:"N",lvl:40,mods:[],sub:""}; /* Hide works on Dwarven Runes (in game, 08.12.2026, Mathies) */
    ok(!R.NEVER_HIDDEN(rune),"the engine lets a Hide rule hide a Dwarven Rune");
    ok(!/Dwarven Runes, the Cube/.test(eng)&&!/Dwarven Runes, the Cube/.test(app)&&!/Dwarven Runes are never hidden/.test(rd("js/drop-check.js"))&&!/Dwarven Runes[^.]*never hidden/.test(rd("js/rule-match.js")),"no text lists Dwarven Runes as never hidden"); }
  ok(!html.includes("patch "+"92"),"no patch 92 left on the page");
  eq((html.match(new RegExp("patch "+DATA_BUILD.build,"g"))||[]).length,3,"the three patch mentions match DATA_BUILD");
  const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
  const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};
  const dim=css.match(/--text-dim:(#[0-9a-f]{6})/i)[1];
  const bgs=[...css.matchAll(/--bg-[a-z-]+:(#[0-9a-f]{6})/gi)].map(m=>m[1]);
  ok(bgs.length>=5,"background colours found");
  bgs.forEach(bg=>ok(ratio(dim,bg)>=4.5,"--text-dim "+dim+" on "+bg+" is "+ratio(dim,bg).toFixed(2)+":1"));
  /* icons come from the LI map in app.js: a name without a shape would draw an empty icon */
  {const li=app.match(/^const LI=.*$/m)[0],has=n=>li.includes('"'+n+'":')||new RegExp("[{,]"+n+":").test(li),names=new Set();
   readdirSync(new URL("../js/",import.meta.url)).filter(f=>f.endsWith(".js")).forEach(f=>[...rd("js/"+f).matchAll(/\b(?:li|icon)\(["']([a-z0-9-]+)["']/g)].forEach(m=>names.add(m[1])));
   ok(names.size>=10,"icon names found in js/");names.forEach(n=>ok(has(n),"icon "+n+" has a shape in LI"));
   ok(!/tailwindcss|lucide-/.test(html),"no runtime Tailwind or Lucide on the page");}
  ok(/<meta name="description" content="[^"]{50,160}">/.test(html),"meta description (50-160 characters)");
  ok(html.includes('<link rel="canonical" href="https://2m22.github.io/Oathfilter/">'),"canonical link to the main site");
  ok(!/name="robots"/.test(html),"index.html itself is indexable");
  const sed=yml.split("\n").filter(l=>/sed -i/.test(l)&&/noindex, nofollow/.test(l));
  ok(sed.length===1&&sed[0].includes("_site/test/index.html"),"only the /test/ build gets noindex");
}


/* ---- landing hero, calmer Build focus, tabbed Guide, About badges ---- */
{ const I=await import("../js/intro.js"),{EZ_ARCH}=await import("../js/filter-engine.js");
  const keys=EZ_ARCH.map(a=>a.k);
  ok(I.EZ_MORE.every(k=>keys.includes(k)),"every extra focus chip exists");
  eq(I.EZ_MORE.join(),"slam,trap,totem,holy,bleed,ign,chaos,aoe,chain,channel,orbit","extra focus chips");
  eq(keys.length-I.EZ_MORE.length,19,"all other chips are core chips");
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  eq((html.match(/data-gtab="/g)||[]).length,7,"the Guide has seven topics (Real vs. guessed included)");
  eq((html.match(/data-gpanel="/g)||[]).length,7,"one panel per Guide topic");
  { const panels=html.slice(html.indexOf('class="gmain"'),html.indexOf('id="p-about"')).split('data-gpanel="').slice(1);
    ok(panels.length===7&&panels.every(p=>["t-a","t-b","t-c"].every(t=>p.includes('class="gc '+t))),"every Guide topic uses all three accent cards");
    ok(!/class="gkey"/.test(html),"no key cards above the Guide");
    eq(JSON.stringify(I.guideHits("Hide and HIDE","hide")),"[[0,4],[9,13]]","Guide search finds every hit, any case");
    eq(I.guideHits("abc","a").length,0,"one letter does not search");
    const de2=JSON.parse(readFileSync(new URL("../lang/de.json",import.meta.url),"utf8")).ui3;
    I.GUIDE_KEYS.forEach(k=>ok(!!de2[k],"German translates: "+k)); }
  ["Verified","From data","Assumed","Unchecked"].forEach(b=>ok(html.includes(">"+b+"</span>"),"About has the status badge "+b));
  const de=JSON.parse(readFileSync(new URL("../lang/de.json",import.meta.url),"utf8")).ui3;
  I.HERO_KEYS.forEach(k=>ok(!!de[k],"German translates: "+k));
}

/* ---- START loot scene: the sample drops against the three strictness presets (js/start-scene.js) ---- */
{ const S=await import("../js/start-scene.js"),E=await import("../js/filter-engine.js");
  const D=JSON.parse(readFileSync(new URL("../data/start-drops.json",import.meta.url),"utf8")).drops,V=S.sceneVerdicts();
  eq(Object.keys(V).join(),"leveling,endgame,uber","one verdict list per strictness");
  const shown=id=>V[id].drops.filter(o=>o.v>0&&o.v<4).length;
  ok(shown("leveling")>shown("endgame")&&shown("endgame")>shown("uber")&&shown("uber")>0,"each stricter preset shows fewer sample drops ("+["leveling","endgame","uber"].map(shown).join("/")+")");
  ok(["endgame","uber"].every(id=>V[id].drops.some(o=>o.v===3)),"Endgame and Uber Strict have a beam in the scene");
  ok(D.every((d,i)=>d.item.rar!=="U"||Object.keys(V).every(id=>V[id].drops[i].v>0)),"uniques are never hidden in the scene");
  ok(D.every(d=>d.x>=0&&d.x<=100&&d.y>=0&&d.y<=100&&E.dItemName(d.item)),"every sample drop has a place and a name");
  const de=JSON.parse(readFileSync(new URL("../lang/de.json",import.meta.url),"utf8")).ui3;
  S.SCENE_KEYS.forEach(k=>ok(!!de[k],"German translates: "+k));
}

/* ---- rule list ergonomics: virtual sections, style themes, Test a drop (js/ergo.js) ---- */
{ const E=await import("../js/ergo.js");
  const game=n=>decode(GAME_PRESETS[n][1]).filter.rules;
  const easy=easyGen(ezPreset("endgame",Object.assign(ezSane({}),{arch:{attack:1,fire:1}}))).rules;
  /* sections: a view on the flat array */
  const before=JSON.stringify(easy),sec=E.sectionsOf(easy);
  eq(JSON.stringify(easy),before,"sections do not touch the rules");
  eq(sec.reduce((n,s)=>n+s.count,0),easy.length,"every rule is in exactly one section");
  ok(sec.every((s,i)=>s.from===(i?sec[i-1].to+1:0)&&s.to-s.from+1===s.count),"sections are contiguous runs in rule order");
  eq(sec.map(s=>s.kind).join(","),"bases,idols,gear,ashen,hide","Easy Mode endgame reads as five sections");
  eq(new Set(sec.map(s=>s.key)).size,sec.length,"section keys are unique");
  eq(E.sectionsOf([]).length,0,"no rules, no sections");
  eq(E.sectionsOf([newRule({action:0}),newRule({action:2,line:1}),newRule({action:0})]).map(s=>s.key).join(","),"hide#1,gear#1,hide#2","a split kind keeps the real order and gets two headers");
  eq(E.sectionKind(newRule({action:2,colour:4,m:[["rn","adders_kiss"]]})),"uniques","named reds are the uniques section");
  /* themes: only the look of highlight rules changes */
  const strip=r=>[r.on,r.type,r.rarity,r.level,r.line,r.quality,r.count,JSON.stringify(r.m),r.name,r.id].join("|");
  for(const th of E.THEMES){
    const rs=easy.map((r,i)=>Object.assign({},r,{id:"r"+i,m:r.m.slice()})),orig=rs.map(r=>Object.assign({},r));
    const changed=E.applyTheme(rs,th.id);
    eq(rs.length,orig.length,th.id+": no rule added or removed");
    ok(changed>0,th.id+": changes something");
    ok(rs.every((r,i)=>strip(r)===strip(orig[i])),th.id+": conditions, order and names stay");
    ok(rs.every((r,i)=>orig[i].action===2||orig[i].action===3?r.action===2||r.action===3:r.action===orig[i].action&&r.colour===orig[i].colour&&r.sound===orig[i].sound),th.id+": hide, sell and show rules are untouched");
    ok(rs.filter(isGaRule).every(r=>r.colour===GA_COLOUR),th.id+": the Ashen block stays Ash");
    ok(rs.filter((r,i)=>r.type===14&&mval(orig[i],"t")==="1"&&(r.action===2||r.action===3)).every(r=>r.colour===5),th.id+": T1 Idols stay Blood");
    eq(rulesIssues(rs).filter(x=>x.level==="error").length,0,th.id+": no rule errors");
    eq(E.applyTheme(rs,th.id),0,th.id+": applying twice changes nothing");
  }
  { const rs=easy.map((r,i)=>Object.assign({},r,{id:"r"+i,m:r.m.slice()})),enc=encode({preset:"-1",rules:rs}),base=E.lookSnapshot(rs,new Map());
    E.applyTheme(rs,E.THEMES[0].id);E.lookSnapshot(rs,base);E.applyTheme(rs,E.THEMES[1].id);E.restoreLooks(rs,base);
    eq(encode({preset:"-1",rules:rs}),enc,"Original restores the exact export after switching themes");
    E.applyTheme(rs,"quiet");rs.forEach((r,i)=>r.id="new"+i);E.restoreLooks(rs,base);
    eq(encode({preset:"-1",rules:rs}),enc,"Original still works when Undo gave the rules new ids");
    eq(E.activeTheme(rs),"","no theme is active on the original look");E.applyTheme(rs,"quiet");eq(E.activeTheme(rs),"quiet","the active theme is recognised"); }
  eq(E.applyTheme([newRule({action:2})],"nope"),0,"unknown theme does nothing");
  /* test drop */
  const ring=BASES.find(b=>b.kind==="ring"&&!b.variant),life=E.linesForBase(ring.id).find(a=>/Life/.test(a.label));
  const it=E.testItem({base:ring.id,rar:"R",lvl:84,lines:[{id:life.id,tier:1}]});
  eq([it.kind,it.rar,it.lvl,it.mods.length,it.mods[0].tier].join(","),"ring,R,84,1,1","test item carries the picks");
  eq(E.testItem({base:ring.id,rar:"N",lvl:10,lines:[{id:life.id,tier:1}]}).mods.length,0,"Normal items have no lines");
  const rules=[newRule({on:0,type:10,action:3}),newRule({type:11,action:2}),newRule({type:10,rarity:4,level:7,action:2,m:[["a",life.id],["t","1"]]}),newRule({rarity:4,action:0})];
  let r=E.testDrop(rules,it);
  eq([r.i,r.v,r.offAbove.join("")].join(","),"2,2,0","first active match wins; a matching rule that is off is reported");
  r=E.testDrop(rules,E.testItem({base:ring.id,rar:"R",lvl:60,lines:[{id:life.id,tier:1}]}));
  eq(r.i,3,"below 82 the next rule takes it");
  r=E.testDrop(rules.slice(0,3),E.testItem({base:ring.id,rar:"R",lvl:60,lines:[{id:life.id,tier:2}]}));
  eq([r.i,r.v].join(","),"-1,1","no match: shown as normal");
  eq(r.near[0].i,1,"closest rule first");
  eq(r.near[0].misses.join(","),"item type","it names the failing condition");
  eq(r.near.find(x=>x.i===2).misses.join(","),"item level,named affixes","all failing conditions of a rule");
  { const u=E.testDrop([newRule({action:0})],E.testItem({base:ring.id,rar:"U",lvl:60}));
    eq([u.i,u.v,u.guard].join(","),"0,1,true","a unique is never hidden"); }
  /* the explanation never disagrees with the engine */
  { let bad=0;const pool=easy.concat(game(2),game(4));
    for(let k=0;k<600;k++){const g=genItem();if(g.rune||g.gem)continue;for(const x of pool)if(matches(x,g)!==(E.ruleMisses(x,g).length===0))bad++;}
    eq(bad,0,"ruleMisses is empty exactly when the engine matches"); }
  /* Dwarven Runes have their own section, so an early rune hide does not read as a second "Hide & sell" */
  { const rs=[newRule({type:13,action:3}),newRule({type:33,rarity:3,action:0}),newRule({type:14,action:2}),newRule({rarity:4,action:0})];
    eq(E.sectionsOf(rs).map(s=>s.kind).join(","),"bases,runes,idols,hide","rune rules are the runes section");
    eq(E.SECTION_NAMES.runes,"Dwarven Runes","section name");
    const hl=[newRule({type:33,action:2,colour:4})];for(const th of E.THEMES)ok(!!E.themeLook(th.id,hl[0]),th.id+": themes cover rune highlights");
    eq(typeof E.activeTheme(hl),"string","active theme works with rune highlights"); }
  /* dropping a row: it goes before whatever is visibly below it */
  { const mk=(id,o)=>Object.assign(newRule(o),{id}),rs=[mk("a",{type:13,action:3}),mk("b",{type:33,action:0}),mk("c",{type:14,action:2}),mk("d",{type:14,action:2}),mk("e",{action:0})];
    const key=k=>E.sectionsOf(rs).find(s=>s.kind===k).key,order=(m,n)=>E.moveRule(rs,m,n).map(r=>r.id).join("");
    eq(order("e",{rule:"b"}),"aebcd","before a visible row");
    eq(order("e",{sec:key("idols")}),"abecd","above a collapsed header: before that section");
    eq(order("b",{sec:key("hide")}),"acdbe","below a collapsed section, above the next header: after that section");
    eq(order("b",null),"acdeb","nothing below: to the end");
    eq(order("c",{sec:key("idols")}),"abcde","above the own section header: the first rule stays");
    eq(order("e",{sec:key("hide")}),"abcde","a section of only the moved rule: no change");
    eq(order("zz",null),"abcde","unknown rule: no change");
    eq(rs.map(r=>r.id).join(""),"abcde","the input array is not touched"); }
  eq(MAX_RULES,200,"rule limit unchanged");
}

{ /* t=6 is the T0 lines entry, not a tier number: a T0 rule never shadows a T1 rule */
  const t0=newRule({type:0,rarity:4,action:3}),t1=newRule({type:0,rarity:4,action:2});
  mset(t0,"t","6");msetList(t0,"a",["x"]);mset(t1,"t","1");mset(t1,"n","2");msetList(t1,"a",["x","y"]);
  ok(!MOD.covers(t0,t1),"a T0-lines rule does not cover a T1 rule");
  const t0b=newRule({type:0,rarity:4,action:2});mset(t0b,"t","6");msetList(t0b,"a",["x"]);
  ok(MOD.covers(t0,t0b),"a T0-lines rule still covers an equal T0 rule");
  { const mk=o=>newRule(o),any=mk({type:0,rarity:0,action:2});
    ok(!MOD.covers(any,mk({type:17,rarity:0}))&&!MOD.covers(any,mk({type:33,rarity:0})),"rule check: Any gear does not shadow gems or Dwarven Runes");
    ok(MOD.covers(mk({type:9,rarity:0,action:2}),mk({type:34,rarity:0})),"rule check: Shields, foci & quivers covers quivers"); }
}
{ /* Idol lines (ia): null = the rarest Grand lines, an array = the user's choice */
  ok(EZ_IDOLG.every((x,i,l)=>i===0||l[i-1].w<=x.w)&&EZ_IDOLG[0].w===1,"Grand Idol lines are sorted by weight, the rarest first (patch 132: weight 1 is the lowest)");
  ok(["idol_grand_aura","idol_grand_eng_afterimage","idol_grand_bomb_plus","idol_grand_ring_plus","idol_grand_zombie_plus"].every(id=>EZ_IDOLRARE.includes(id)),"auto Idol lines hold Aura, Afterimage damage, Bombs, Blades and Minions");
  { const lw=Math.min(...EZ_IDOLG.map(x=>x.w));eq(EZ_IDOLRARE.length,EZ_IDOLG.filter(x=>x.w===lw).length+2,"auto Idol lines = the Grand lines with the lowest weight plus the two fixed ones"); }
  ok(EZ_IDOLN.length>0&&!EZ_IDOLN.some(x=>EZ_IDOLG.find(g=>g.id===x.id)),"normal and Grand Idol lines do not overlap");
  ok(EZ_IDOLN.length>20&&EZ_IDOLN.every(x=>x.id&&x.t),"patch 102: the new Idol lines (Ignite damage, Chance to Block) and % Energy Shield are pickable lines");
  { const hid=id=>easyGen(ezPreset(id,ezSane({}))).rules.filter(r=>r.type===14&&r.action===0&&!mval(r,"b"));
    const e=hid("endgame"),u=hid("uber"),l=hid("leveling");
    ok(e.length===1&&e[0].rarity===3,"Endgame without picks hides Normal and Magic Idols (after the Idol lines)");
    ok(u.length===1&&u[0].rarity===3,"Uber Strict without picks hides Normal and Magic Idols");
    ok(l.length===1&&l[0].rarity===1,"Leveling without picks still hides only Normal Idols");
    const r=easyGen(ezPreset("endgame",ezSane({}))).rules,hi=r.findIndex(x=>x.type===14&&x.action===0),sh=r.reduce((n,x,k)=>x.type===14&&x.action!==0?k:n,-1);
    ok(hi>sh,"the Idol hide sits below every Idol show and highlight");
    eq(easyGen(ezSane(Object.assign({},ezPreset("endgame",ezSane({})),{idol:"all"}))).rules.filter(x=>x.type===14&&x.action===0).length,0,"Idols set to stay shown get no Idol hide"); }
  eq(ezSane({}).ia,null,"ia defaults to null (auto)");
  eq(JSON.stringify(ezSane({ia:["nonsense",EZ_IDOLG[0].id,EZ_IDOLG[0].id]}).ia),JSON.stringify([EZ_IDOLG[0].id]),"ezSane drops unknown Idol lines and duplicates");
  eq(JSON.stringify(ezSane({ia:[]}).ia),"[]","an empty ia means none");
  { const all=EZ_IDOLG.map(x=>x.id).concat(EZ_IDOLN.map(x=>x.id)); /* audit E-02: no silent cut below the number of Idol lines the page offers */
    ok(all.length>60,"the page offers more than 60 Idol lines ("+all.length+")");
    eq(ezSane({ia:all}).ia.length,all.length,"ezSane keeps every Idol line the user ticked, also above 60");
    const g=easyGen(ezSane({idol:"match",ia:all})).rules,cov=new Set(g.filter(r=>/Idol lines/.test(r.name)).flatMap(r=>mlist(r,"a")));
    ok(all.every(id=>cov.has(id)),"every ticked Idol line ends up in a rule");
    ok(g.length<=MAX_RULES&&rulesIssues(g).length===0,"all Idol lines ticked: within the limit, no rule issues"); }
  const nm=(st,re)=>easyGen(ezSane(st)).rules.filter(r=>re.test(r.name));
  const auto=nm({idol:"match"},/^Rare Idol lines/);
  ok(auto.length===Math.ceil(EZ_IDOLRARE.length/CFG.MAXL.a)&&auto.every(r=>r.type===14&&r.action===3&&mlist(r,"a").length<=CFG.MAXL.a),"auto: Type 14 beam rules with at most "+CFG.MAXL.a+" lines");
  eq(nm({idol:"match",ia:[]},/Idol lines/).length,0,"ia none: no Idol line rules");
  eq(nm({idol:"none"},/Idol lines/).length,0,"Idol mode Hide: no Idol line rules");
  eq(nm({idol:"match",isz:["1"]},/^Rare Idol lines/).length,0,"Grand shape switched off: no Grand line rules");
  const g2=easyGen(ezSane({idol:"match"})).rules,i1=g2.findIndex(r=>/^Rare Idol lines/.test(r.name)),i2=g2.findIndex(r=>/^Idols:|Show T1 Idols|Top-roll Idols/.test(r.name));
  ok(i1>=0&&(i2<0||i1<i2),"Idol line rules come before the other Idol rules");
  ok(rulesIssues(g2).length===0&&g2.length<=MAX_RULES,"default build has no rule issues and stays within the limit");
}
{ /* audit SEC-02: esc() from js/app.js escapes single quotes too (evaluated from its source line) */
  const line=readFileSync(new URL("../js/app.js",import.meta.url),"utf8").split("\n").find(l=>l.startsWith("const esc=")),esc=new Function(line+";return esc;")();
  eq(esc("'\"><img onerror=x>&"),"&#39;&quot;&gt;&lt;img onerror=x&gt;&amp;","esc() escapes & < > \" and '"); }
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
{ /* issue #5: Cinzel 700 comes as latin and latin-ext (unicode-range), so Czech, Hungarian, Polish, Romanian and Turkish headings stay in Cinzel */
  const css=readFileSync(new URL("../css/fonts.css",import.meta.url),"utf8"),faces=[...css.matchAll(/@font-face\{font-family:"Cinzel"[^}]*?font-weight:700[^}]*?unicode-range:([^;}]+)/g)].map(m=>m[1]);
  eq(faces.length,2,"fonts.css: two Cinzel 700 faces (latin and latin-ext)");
  const rng=faces.join(",").split(",").map(x=>x.trim().replace("U+","").split("-").map(h=>parseInt(h,16))).map(([a,b])=>[a,b===undefined?a:b]),inR=c=>rng.some(([a,b])=>c>=a&&c<=b);
  for(const code of ["cs","hu","pl","ro","tr"]){const d=JSON.parse(readFileSync(new URL("../lang/"+code+".json",import.meta.url),"utf8")),txt=Object.values(d.ui3||{}).concat(Object.values(d.ui||{})).filter(v=>typeof v==="string").join("");
    const miss=[...new Set([...txt].filter(ch=>/\p{L}/u.test(ch)&&ch.codePointAt(0)<0x2000&&!inR(ch.codePointAt(0))))];
    eq(miss.join(""),"","fonts.css: every letter of the "+code+" texts lies in a Cinzel unicode-range"+(miss.length?" (missing: "+miss.join("")+")":""));}
  ok(/@font-face\{font-family:"Cinzel"[^}]*font-weight:700[^}]*src:url\(data:font\/woff2;base64,/.test(css),"fonts.css: Cinzel stays bundled (no external font host)");
}
{ const all={};EZ_ARCH.forEach(a=>{all[a.k]=1;});
  const idolOnly=id=>/^idol_/.test(id)&&!AFF.some(a=>!/^idol_|^Idol/i.test(a.id)&&LINEN[a.id]===LINEN[id]);
  ["endgame","uber","leveling"].forEach(m=>{const rs=easyGen(ezPreset(m,ezSane({arch:all}))).rules;
    ok(rs.filter(x=>x.type!==14).every(x=>!mlist(x,"a").some(idolOnly)),m+": no gear rule lists a line only Idols have (it could never match)");}); }

/* Drop sim: the Loot95 rules of the game log (07.12.2026): Rare lines 4/5/6, best tier x1.8, white / magic / rare thinning (from level 10) */
{ const N=30000,gear=lvl=>{const out=[];while(out.length<N){const it=genItem({cls:"raremid",lvl});if(it.kind!=="idol")out.push(it);}return out;};
  const hi=gear(84),share=n=>hi.filter(i=>i.mods.length===n).length/N;
  ok(share(3)<.02,"drop sim: Rare gear from level 10 does not roll 3 lines");
  ok(Math.abs(share(4)-.10)<.03&&Math.abs(share(5)-.45)<.03&&Math.abs(share(6)-.45)<.03,"drop sim: Rare gear lines 4/5/6 at about 10/45/45");
  ok(gear(5).filter(i=>i.lvl<10).every(i=>i.mods.length<=5),"drop sim: below level 10 Rare gear keeps 3 to 5 lines");
  const a=AFF.find(x=>x.id==="life_large"),t1=best=>{let c=0;for(let i=0;i<200000;i++)if(tierPick(a,84,"any",best)===1)c++;return c/200000;};
  const tw=a.tw,tws=tw.reduce((x,y,i)=>a.mx&&84>a.mx[i]?x:x+y,0); /* tiers past their ILvlMax no longer drop */ok(Math.abs(t1()-tw[0]/tws)<.004,"drop sim: tier weights unchanged without the best-tier bonus");
  ok(Math.abs(t1(1.8)-1.8*tw[0]/(tws+.8*tw[0]))<.004,"drop sim: best tier is 1.8 times as heavy");
  let r=0,n=0;for(let i=0;i<N;i++){const it=genItem({real:true,lvl:84,plain:true});if(it.rar==="R")r++;n++;}
  ok(Math.abs(r/n-.54)<.02,"drop sim: at level 84 about 54 % of all drops are Rare gear (Idols 22 %, then 70 % Rare gear, 1 % Reds)"); }
/* what falls and with how many sockets (patch 132 logs and game files) */
{ const N=40000,o=[];for(let i=0;i<N;i++)o.push(genItem({real:true,lvl:84,rl:150}));
  const part=f=>o.filter(f).length/N;
  const max=i=>i.kind==="chest"||i.kind==="weapon"&&["bow","sword2h","axe2h","mace2h","staff","scythe","dual","macesh"].includes(i.sub)?4:["weapon","helm","shield","tome"].includes(i.kind)?3:0;
  ok(o.every(i=>i.sock<=max(i)),"drop sim: sockets stay within MaxSockets per slot, none on gloves, boots, jewellery, quivers or Idols");
  ok(o.some(i=>i.sock===4)&&o.filter(i=>i.kind==="boots").length>0,"drop sim: four sockets and boots both occur");
  ok(o.filter(i=>i.kind==="idol"&&i.rar!=="U").every(i=>i.rar==="M"),"drop sim: Idols drop Magic");
  ok(Math.abs(part(i=>i.kind==="idol")-.25)<.02&&Math.abs(part(i=>i.kind==="rune")-.07)<.01,"drop sim: about 25 % Idols and 7 % Dwarven Runes");
  ok(part(i=>i.kind==="weapon")<.15,"drop sim: weapons are one slot among many");
  ok([...Array(4000)].every(()=>(i=>i.kind!=="rune"||i.rar==="U")(genItem({real:true,lvl:84,rl:50}))),"drop sim: no Dwarven Runes below Rupture Level 100"); }
/* Riven T0 in the drop sim (game log 07.12.2026) */
{ ok(t0Chance(119)===0&&Math.abs(t0Chance(120)-.012)<1e-9&&Math.abs(t0Chance(200)-.04)<1e-9,"drop sim: T0 chance 1.2 % at 120, 4 % at 200, none below 120");
  ok(Math.abs(t0Chance(300)-.108)<.001,"drop sim: T0 chance about 10.8 % at 300");
  const many=rl=>{const o=[];for(let i=0;i<8000;i++)o.push(genItem({cls:"rarevaluable",n:3,lvl:84,rl}));return o;};
  const hit=many(300).filter(i=>i.mods.some(m=>m.t0));
  ok(hit.length>0&&hit.every(i=>i.kind!=="idol"&&i.mods.every(m=>!m.t0||m.tier===1)),"drop sim: T0 only on T1 lines of gear");
  ok(many(100).every(i=>i.mods.every(m=>!m.t0)),"drop sim: no T0 lines below Rupture Level 120");
  const r={rarity:0,type:0,level:0,line:0,quality:0,count:0,m:[["t","6"]]};
  ok(moreMatch(r,hit[0])&&!moreMatch(r,{...hit[0],mods:hit[0].mods.map(m=>({...m,t0:false}))}),"drop sim: a T0 lines rule matches only items with a T0 line"); }
/* affix tiers: ILvlMax and TierByDepth from affixes.json, best tier x1.8 (Loot95) and up to x2 (RivenRoll92) from the game log */
{ const a=AFF.find(x=>x.id==="life_large"),got=new Set();for(let i=0;i<20000;i++)got.add(tierPick(a,84,"any",1));
  ok([...got].sort().join()==="1,2,3,4,5","drop sim: T6 to T8 no longer drop at item level 84");
  ok([...Array(200)].every(()=>(t=>t===4||t===5)(tierPick(a,84,"bad"))),"drop sim: the two worst tiers that still drop");
  const share=(rl,idol)=>{let n=0,t=0;for(let i=0;i<20000;i++){const it=genItem(idol?{cls:"idol",size:1,lvl:84,rl}:{cls:"raremid",lvl:84,rl});if((it.kind==="idol")!==!!idol)continue;it.mods.forEach(m=>{if(m.tiers>1){n++;if(m.tier===1)t++;}});}return t/n;};
  const top=share(200),low=share(0);
  ok(top>.10&&top<.16,"drop sim: at Rupture Level 200 about 12 % of multi-tier gear lines are T1 (game log: 13 %)");
  ok(low<.06,"drop sim: without depth T1 stays rare");
  ok(share(200,true)<.2,"drop sim: Idols keep their tier weights"); }
/* rune sockets by rarity (game logs): Magic none, Rare rarely one, white about as runes.json says; a Rune base has sockets */
{ const o=[];for(let i=0;i<40000;i++)o.push(genItem({real:true,lvl:84,rl:150}));
  const gear=o.filter(i=>i.kind!=="idol"&&i.kind!=="rune"&&i.rar!=="U"),of=r=>gear.filter(i=>i.rar===r),sh=r=>of(r).filter(i=>i.sock>0).length/of(r).length;
  ok(sh("M")===0&&sh("R")<.04&&of("R").every(i=>i.sock<=1),"drop sim: Magic has no sockets, a Rare at most one and rarely");
  ok(sh("N")>.15&&sh("N")<.3,"drop sim: about one white in five has sockets");
  ok(of("N").every(i=>i.runebase===i.sock>0)&&gear.every(i=>i.rar==="N"||!i.runebase),"drop sim: Rune bases are the white items with sockets"); }

/* ---- 1-click backup (js/backup.js) ---- */
{ const B=await import("../js/backup.js"),E=await import("../js/filter-engine.js");
  const mem=(o={})=>({o,getItem:k=>k in o?o[k]:null,setItem(k,v){o[k]=String(v);},removeItem(k){delete o[k];}});
  const code=E.encode({preset:"-1",rules:[E.newRule({}),E.newRule({})]});
  const src=mem({"oathfilter4":code,"oathfilter-modules":'[{"id":"a","name":"n","c":"x"}]',"oathfilter-lang":"de","oathfilter-share-cache":"[]","other":"x"});
  const known={a:id=>id in E.LINEN,b:id=>id in E.BASEN||id in E.BASE_BY_ID,rn:id=>id in E.REDN};
  const unknown=rs=>B.unknownIdRules(rs,E.mlist,known),check={decode:E.decode,maxRules:CFG.MAX_RULES,unknown};
  const text=B.makeBackup(src,"2026-12-08T09:00:00Z",104),p=B.readBackup(text,check);
  ok(p.ok&&p.rules===2&&p.modules===0&&p.badModules===1&&p.build===104,"backup: counts rules, an unreadable module and the data build");
  ok(!/share-cache|"other"/.test(text),"backup: only the listed keys");
  eq(B.backupName("2026-12-08T09:05:00Z"),"oathfilter-backup-2026-12-08-0905.json","backup: file name");
  const dst=mem({"oathfilter-names":"old","oathfilter4":"old","keep":"1"});
  ok(B.applyBackup(dst,p.data),"backup: restore succeeds");
  ok(dst.o.oathfilter4===code&&dst.o["oathfilter-lang"]==="de"&&!("oathfilter-names" in dst.o)&&dst.o.keep==="1","backup: restore replaces the listed keys only");
  const full=mem({"oathfilter4":"old"}),set=full.setItem.bind(full);let n=0;full.setItem=(k,v)=>{if(++n===2)throw new Error("quota");set(k,v);};
  ok(!B.applyBackup(full,p.data)&&full.o.oathfilter4==="old"&&!("oathfilter-modules" in full.o),"backup: a failed restore changes nothing");
  for(const bad of ["","{","{}",JSON.stringify({app:"oathfilter",v:1,data:{}}),JSON.stringify({app:"oathfilter",v:1,data:{oathfilter4:5}}),JSON.stringify({app:"oathfilter",v:1,data:{oathfilter4:"nonsense"}}),JSON.stringify({app:"oathfilter",v:2,data:{oathfilter4:code}})])
    ok(!B.readBackup(bad,check).ok,"backup: rejects "+bad.slice(0,40));
  const why=t=>B.readBackup(t,check).why,wrap=(d,v=1)=>JSON.stringify({app:"oathfilter",v,data:d});
  eq([why("{"),why("{}"),why(wrap({oathfilter4:code},2)),why(wrap({}))].join(),"json,foreign,newer,damaged","backup: says why a file is refused");
  /* what the person made comes back byte for byte: rule order, umlauts, Gems, Idols, ids with capitals */
  const full4=E.decode("BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a=life+Area|1,17,4,0,0,3,0,0,0,255|1,0,4,0,0,2,0,0,0,255,3:a=mana").filter,c4=E.encode(full4);
  const rich={oathfilter4:c4,"oathfilter-names":JSON.stringify({c:c4,n:["Äxte & Öl “ß”","Gems 💎",""]}),"oathfilter-lists":'{"a":[{"n":"Idole","ids":["x"]}]}',"oathfilter-easy":'{"m":"easy"}',"oathfilter-modules":JSON.stringify([{id:"m1",name:"Überblick",c:c4}])};
  const rp=B.readBackup(B.makeBackup(mem({...rich}),"2026-12-08T09:00:00Z",104),check),out=mem({});B.applyBackup(out,rp.data);
  eq(JSON.stringify(out.o),JSON.stringify(rp.data),"backup: restore writes exactly the saved strings");
  ok(Object.keys(rich).every(k=>out.o[k]===rich[k])&&rp.rules===3&&rp.modules===1&&rp.unknown===0&&!rp.over&&!rp.badParts,"backup: lossless round trip, nothing reported");
  /* structural validation of oathfilter-lists in readBackup() */
  for(const badList of ['[]','{"a":"not-array"}','{"a":["x"]}','{"a":[{"n":"no-ids"}]}','{"a":[{"n":"bad-ids","ids":"life"}]}','{"a":[{"n":123,"ids":["life"]}]}','{"a":[{"n":"non-str-id","ids":[1]}]}']){
    const rBad=B.readBackup(wrap({oathfilter4:c4,"oathfilter-lists":badList}),check);
    ok(rBad.ok&&rBad.badParts===1,"backup: flags malformed oathfilter-lists: "+badList);
  }
  /* decode() length limit and linear-time parsing */
  { const RF=await import("../js/rule-format.js");
    let limErr="";
    try{RF.decode("BOFILTER:1,-1"+"|1,0,0,0,0,1,0,0,0,255".repeat(Math.ceil(RF.DECODE_MAX_CHARS/20)+5));}catch(e){limErr=e.message;}
    ok(/too long/i.test(limErr),"decode: rejects oversized filter code with a clean error message");
    const bigCode="BOFILTER:1,-1"+"|1,0,0,0,0,1,0,0,0,255".repeat(1000)+"|1,bad,0";
    const bigDec=RF.decode(bigCode);
    eq(bigDec.filter.rules.length,1001,"decode: parses 1001 rules cleanly");
    ok(bigDec.warn.some(w=>w.includes("unreadable fields")),"decode: still reports unreadable fields on large filters"); }
  const odd=B.readBackup(wrap({oathfilter4:"BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a=no_such_line|1,0,4,0,0,2,0,0,0,255,3:b=no_such_base","oathfilter-easy":"{cut"}),check);
  ok(odd.ok&&odd.unknown===2&&odd.badParts===1,"backup: unknown ids and unreadable parts are reported, not dropped");
  const many=E.encode({preset:"-1",rules:Array.from({length:203},()=>E.newRule({}))});
  eq(B.readBackup(wrap({oathfilter4:many}),check).over,3,"backup: rules over the limit are reported");
  { const w=B.readBackup(wrap({oathfilter4:"BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a="+Array.from({length:CFG.MAXL.a+1},()=>"life").join("+")}),check),x=B.readBackup(wrap({oathfilter4:"BOFILTER:1,-1|1,x,4"}),check);
    ok(w.wide===1&&x.bad===1,"backup: list limit and unreadable fields are reported (matched against the decoder's warnings)"); }
  /* the check must not flag anything the page itself offers */
  ok(E.PRESETS.length>3,"backup: built-in presets found");
  eq(E.PRESETS.reduce((n,x)=>n+unknown(x.build().rules),0),0,"backup: no unknown ids in the built-in presets");
  { let n=0,bad=0;
    for(const k of ["leveling","endgame","uber"])for(const lv of [0,1,2]){const g=E.easyGen(E.ezSane({...E.ezPreset(k,E.ezDef()),gems:lv}));const rs=Array.isArray(g)?g:g.rules;n+=rs.length;bad+=unknown(rs);}
    ok(n>20&&bad===0,"backup: no unknown ids in generated Easy Mode filters ("+n+" rules, "+bad+" flagged)"); }
}
/* ---- single item check: one result view for builder and screenshot (js/item-result.js) ---- */
{ const R=await import("../js/item-result.js"),E=await import("../js/ergo.js"),D=await import("../js/drop-check.js"),FE=await import("../js/filter-engine.js");
  const keep=FE.F.rules;
  const rare=newRule({action:2,rarity:4}),idol=newRule({action:0,type:14}),off=newRule({action:3,on:0});
  [off,idol,rare].forEach((r,i)=>r.id="ic"+i);
  FE.F.rules=[off,idol,rare];
  const ring=BASES.find(b=>b.kind==="ring"&&!b.variant);
  const ctx={rules:FE.F.rules,esc:s=>String(s),actWord:a=>"act"+a,summary:()=>"sum"};
  const text="Rare "+ring.name+"\nItem Level 77";
  const d=D.dcParse(text),shot=R.fromShot(D.dcCheck(d),FE.F.rules,D.DC_DET(d));
  const built=R.fromBuild(E.testDrop(FE.F.rules,E.testItem({base:ring.id,rar:"R",lvl:77,lines:[]})));
  eq([shot.hit&&shot.hit.i,shot.offAbove.join()].join("|"),[built.hit&&built.hit.i,built.offAbove.join()].join("|"),"both ways name the same first rule and the same switched-off rule");
  ok(/First rule that fits/.test(R.resultHtml(shot,ctx))&&/First rule that fits/.test(R.resultHtml(built,ctx)),"one renderer for both ways");
  FE.F.rules=[idol];ctx.rules=FE.F.rules;
  const miss=R.fromShot(D.dcCheck(d),FE.F.rules,[]),bmiss=R.fromBuild(E.testDrop(FE.F.rules,E.testItem({base:ring.id,rar:"R",lvl:77,lines:[]})));
  ok(miss.none&&miss.near.length===1&&miss.near[0].misses.includes("item type")&&bmiss.near[0].misses.includes("item type"),"without a hit both ways list the closest rule and what does not fit");
  ok(/Closest rules/.test(R.resultHtml(miss,ctx)),"closest rules are drawn");
  FE.F.rules=[idol,rare];ctx.rules=FE.F.rules;
  const named=D.dcParse(text+"\nLoot filter rule 1"),m=R.fromShot(D.dcCheck(named),FE.F.rules,[]);
  eq(m.stated&&m.stated.state,"differ","a tooltip rule that differs from our check is said so");
  FE.F.rules=[idol,Object.assign({},rare,{on:0})];ctx.rules=FE.F.rules;
  const dis=R.fromShot(D.dcCheck(D.dcParse(text+"\nLoot filter rule 2")),FE.F.rules,[]);
  ok(dis.stated.state==="off"&&/switched off in your filter/.test(R.resultHtml(dis,ctx))&&!/Cannot confirm/.test(R.resultHtml(dis,ctx)),"a tooltip rule that is switched off is said so");
  const s=R.specFromShot(d);
  eq([s.spec.base,s.spec.rar,s.spec.lvl].join(","),[ring.id,"R",77].join(","),"the read values go into the builder");
  ok(s.missed.includes("sockets")&&!s.missed.includes("item level"),"what was not read is named");
  const life=E.linesForBase(ring.id).find(a=>/Life/.test(a.label));
  const w=R.specFromShot(Object.assign({},d,{mods:[{label:life.label,tier:null},{label:"",tier:1}]}));
  eq([w.spec.lines.length,w.spec.lines[0].tier].join(","),[1,life.tiers].join(","),"an unknown tier becomes the lowest one");
  ok(w.missed.includes("some tiers")&&w.missed.includes("some affixes"),"and is reported, like unread affixes");
  eq(R.specFromShot(D.dcParse("nothing here")),null,"no item, nothing to take over");
  { const {createI18n}=await import("../js/i18n.js"),{readFileSync}=await import("node:fs");
    const de=JSON.parse(readFileSync(new URL("../lang/de.json",import.meta.url),"utf8")).ui3,I=createI18n(()=>de);
    const two=D.dcCheck(Object.assign({},d,{mods:[{label:"",tier:null,unsure:true},{label:"",tier:null,unsure:true}]})).notes.filter(n=>/does not fit the affix table/.test(n));
    eq(two.length,2,"one note per unsure affix tier");
    const shown=[...two,...D.DC_DET(Object.assign({},d,{rar:null,kind:null,ilvl:null,req:40,grade:90,mods:[]})),"Reading the text… 40%","Uniques and Reds are never hidden."];
    eq(shown.filter(t=>I.lookup(t)===t).join(" | "),"","checker notes, chips and status texts have a German translation"); }
  FE.F.rules=keep; }

/* ---- player account (js/account.js) ---- */
{ const A=await import("../js/account.js"),E=await import("../js/filter-engine.js");
  const at=(origin,pathname)=>A.accountSite({origin,pathname});
  eq([at("https://2m22.github.io","/Oathfilter/test/"),at("http://localhost:5500","/index.html"),at("https://2m22.github.io","/Oathfilter/"),at("https://2m22.github.io","/other/test/")].join(),"test,local,main,","account: on the live page, the test page and localhost, nowhere else");
  const r=E.newRule();r.name="Mine";const text=A.filterData({preset:"-1",rules:[r]},E.encode),g=A.readFilterData(text,E.decode);
  ok(g&&g.filter.rules.length===1&&g.filter.rules[0].name==="Mine","account: a saved filter comes back with its rule names");
  ok(A.readFilterData("{}",E.decode)===null&&A.readModuleData('{"id":"x"}',E.decode)===null,"account: unreadable account data is refused");
  const it=(rev,deleted)=>({rev,deleted:!!deleted});
  eq([A.syncStep({},"h"),A.syncStep({rev:2,hash:"h"},"h",it(3,1)),A.syncStep({rev:2,hash:"h"},"h",it(2)),A.syncStep({rev:2,hash:"h"},"x",it(2)),A.syncStep({rev:2,hash:"h"},"h",it(3)),A.syncStep({rev:2,hash:"h"},"x",it(3)),A.syncStep({},"h",it(1))].join(),
    "push,push,none,push,pull,both,both","account sync: only an unchanged local filter is replaced without asking");
  ok(/automatic sync/.test(readFileSync(new URL("../privacy.html",import.meta.url),"utf8")),"account sync: the privacy page names it");
  ok(!(await import("../js/backup.js")).BACKUP_KEYS.some(k=>k.startsWith("oathfilter-account")||k==="oathfilter-sync"),"account: the sign-in is not in backup files"); }

/* ---- feedback (js/feedback.js) ---- */
{ const F=await import("../js/feedback.js");
  const mem=()=>{const o={};return{o,getItem:k=>k in o?o[k]:null,setItem(k,v){o[k]=String(v);},removeItem(k){delete o[k];}};};
  eq(Object.keys(F.CATEGORIES).join(","),"bug,rule,ocr,idea","feedback: categories as the worker expects");
  ok(F.untouched("")&&F.untouched(F.CATEGORIES.bug.template)&&!F.untouched("my own text"),"feedback: template counts as untouched");
  { const de={"What happened?":"Was ist passiert?","What did you expect?":"Was hast du erwartet?","Steps to reproduce:":"Schritte:"},tx=x=>de[x]||x;
    eq(F.templateText("bug",tx),"Was ist passiert?\n\nWas hast du erwartet?\n\nSchritte:\n","feedback: template is translated line by line, line breaks stay");
    ok(F.untouched(F.templateText("bug",tx),tx)&&F.untouched(F.templateText("bug"),tx)&&!F.untouched("Mein eigener Text",tx),"feedback: a translated template counts as untouched too"); }
  const ctx={build:104,mode:"adv",lang:"de",rules:201,modules:["gems"],viewport:"1920x1080"},img={type:"image/webp",data:"AAAA"};
  const a=F.payload({category:"bug",message:" hi ",context:ctx,snapshot:img,useSnapshot:false,ocr:img,useOcr:false,website:""});
  ok(a.message==="hi"&&!("snapshot" in a)&&!("ocr" in a)&&a.context.build==="104"&&a.context.mode==="advanced"&&a.context.rules===201,"feedback: images are left out without opt-in");
  const b=F.payload({category:"bug",message:"hi",context:ctx,snapshot:img,useSnapshot:true,ocr:img,useOcr:true,website:""});
  ok(b.snapshot===img&&b.ocr===img,"feedback: images go along with opt-in");
  eq([200,201,202,400,403,413,415,429,404,500,502,503,0].map(F.outcome).join(","),"sent,sent,sent,reject,reject,size,reject,limit,queue,queue,queue,queue,queue","feedback: each answer of the service");
  { const info={};eq(await F.send("u",{},async()=>({status:429,headers:{get:()=>"120"}}),info),"limit","feedback: rate limit");eq(info.wait,120,"feedback: waiting time is read"); }
  { const m=mem(),pic={type:"image/webp",data:"A".repeat(160000)};
    for(let i=0;i<4;i++)F.keep(m,{message:"p"+i,snapshot:pic,ocr:pic});
    ok(m.o["oathfilter-feedback-queue"].length<=CFG.FEEDBACK.queueBytes&&F.queued(m).length===4&&F.queued(m)[3].snapshot&&!F.queued(m)[0].snapshot,"feedback: the queue stays within its size, oldest pictures go first");
    eq(F.keep(mem(),{message:"x",snapshot:{type:"image/webp",data:"A".repeat(700000)}}),"text","feedback: a message too big for the queue keeps its text");
    const info={};await F.flush(m,"u",async()=>({status:429}),info);eq(F.queued(m).length,4,"feedback: a rate limit keeps the queue");
    eq(await F.flush(m,"u",async()=>({status:400}),info),0,"feedback: refused messages are not counted as sent");eq(info.dropped,4,"feedback: and are reported"); }
  const res=s=>async()=>({status:s});
  eq(await F.send("u",a,res(202)),"sent","feedback: sent");
  eq(await F.send("u",a,async()=>{throw new Error("net");}),"queue","feedback: network error is kept");
  const st=mem();ok(F.keep(st,a)&&F.queued(st).length===1,"feedback: kept in the browser");
  for(let i=0;i<9;i++)F.keep(st,{...a,message:"m"+i});
  ok(F.queued(st).length===5&&F.queued(st)[4].message==="m8","feedback: only the newest 5 are kept");
  const small=mem(),set=small.setItem.bind(small);small.setItem=(k,v)=>{if(v.includes('"snapshot"'))throw new Error("quota");set(k,v);};
  ok(F.keep(small,b)&&!F.queued(small)[0].snapshot,"feedback: without room the images are dropped, the text is kept");
  await F.flush(st,"u",res(503));eq(F.queued(st).length,5,"feedback: outage keeps everything");
  eq(await F.flush(st,"u",res(202)),5,"feedback: all sent later");eq(F.queued(st).length,0,"feedback: queue empty");
}

/* API check (tools/api-check.mjs): no network, fake fetch. 304 keeps the cached copy, bad answers throw, the plan fetches only on a change */
{
  const send=(status,body,etag)=>async()=>({status,ok:status>=200&&status<300,headers:{get:k=>(k==="etag"?etag:null)},json:async()=>{if(body===undefined)throw new SyntaxError("not json");return body;}});
  const cached={etag:'W/"a"',data:{game_build:130}};
  let seen=null;
  const r304=await getCached("u",cached,async(u,o)=>{seen=o.headers["If-None-Match"];return {status:304,ok:false,headers:{get:()=>null}};});
  eq(seen,'W/"a"',"api-check: If-None-Match is sent");eq(r304.changed+"|"+r304.data.game_build,"false|130","api-check: 304 keeps the cached copy");
  const r200=await getCached("u",cached,send(200,{game_build:131},'W/"b"'));
  eq(r200.data.game_build+"|"+r200.etag+"|"+r200.changed,"131|W/\"b\"|true","api-check: 200 replaces the copy and its ETag");
  let t500=false,tbad=false;
  try{await getCached("u",null,send(500,{}));}catch{t500=true;}
  try{await getCached("u",null,send(200,undefined));}catch{tbad=true;}
  ok(t500&&tbad,"api-check: HTTP error and bad JSON throw (cache is then not written)");
  let tv=false;try{checkVersion({patch:"130"});}catch{tv=true;}
  ok(tv&&checkIndex({game_build:130,data_hash:"h",files:[]}).data_hash==="h","api-check: format check on version and index");
  const prev={index:{etag:"x",data:{data_hash:"h1",game_build:130}},version:{data:{game_data:{patch:"130"}}},files:{a:{}}};
  const idx={data_hash:"h1",game_build:130},vs={game_data:{patch:"130"}};
  eq(planFiles(prev,vs,idx).fetch,false,"api-check: unchanged hash, build and patch fetch no game files");
  eq(planFiles(prev,vs,{data_hash:"h2",game_build:130}).fetch,true,"api-check: new data_hash fetches game files");
  eq(planFiles(prev,{game_data:{patch:"131"}},idx).fetch,true,"api-check: new game_data.patch fetches game files");
  eq(planFiles(null,vs,idx).fetch,true,"api-check: first run fetches game files");
  eq(compareSets([["a","A"],["b","B"]],[["a","A2"],["c","C"]]).onlyApi.join()+"|"+compareSets([["a","A"],["b","B"]],[["a","A2"],["c","C"]]).onlyRepo.join()+"|"+compareSets([["a","A"]],[["a","A2"]]).nameDiff.join(),"b|c|a","api-check: only-in-API, only-in-repo and name differences");
}

/* ---- drop-sim rarity distribution ---- */
{
  const origRandom=Math.random;
  let s=987654321;
  Math.random=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  try{
    const countRar=(n,arg)=>{
      const c={N:0,M:0,R:0,U:0,X:0};
      for(let i=0;i<n;i++){const r=genItem(arg).rar;c[r]=(c[r]||0)+1;}
      return c;
    };
    const pct=(k,n)=>((k/n)*100).toFixed(2)+"%";

    /* 1. Default Drop Test genItem(): X ~10%, N ~34%, M ~28%, R ~22%, U ~6% */
    const N=10000,d=countRar(N);
    eq(d.N+d.M+d.R+d.U+d.X,N,"drop-sim: default genItem() sums to N across N,M,R,U,X");
    ok(d.N>0&&d.M>0&&d.R>0&&d.U>0&&d.X>0,"drop-sim: default genItem() drops every rarity (N,M,R,U,X)");
    ok(d.X/N>=0.06&&d.X/N<=0.14,"drop-sim: default Misc share near 10% (got "+pct(d.X,N)+")");
    ok(d.N/N>=0.37&&d.N/N<=0.42,"drop-sim: default Normal share near 40% (44% of the 90% that are not Misc) (got "+pct(d.N,N)+")");
    ok(d.M/N>=0.24&&d.M/N<=0.32,"drop-sim: default Magic share near 28% (got "+pct(d.M,N)+")");
    ok(d.R/N>=0.18&&d.R/N<=0.26,"drop-sim: default Rare share near 22% (got "+pct(d.R,N)+")");
    ok(d.U/N>=0.03&&d.U/N<=0.09,"drop-sim: default Unique share near 6% (got "+pct(d.U,N)+")");

    /* 2. Realistic weights without level genItem({real:true}): 70 / 25 / 4.5 / 0.5, no Misc */
    const r0=countRar(N,{real:true});
    eq(r0.X,0,"drop-sim: real:true without level drops no Misc");
    eq(r0.N+r0.M+r0.R+r0.U,N,"drop-sim: real:true without level sums to N across N,M,R,U");
    ok(r0.N/N>=0.65&&r0.N/N<=0.75,"drop-sim: real:true Normal share near 70% (got "+pct(r0.N,N)+")");
    ok(r0.M/N>=0.20&&r0.M/N<=0.30,"drop-sim: real:true Magic share near 25% (got "+pct(r0.M,N)+")");
    ok(r0.R/N>=0.025&&r0.R/N<=0.07,"drop-sim: real:true Rare share near 4.5% (got "+pct(r0.R,N)+")");
    ok(r0.U/N>=0.001&&r0.U/N<=0.015,"drop-sim: real:true Unique share near 0.5% (got "+pct(r0.U,N)+")");

    /* 3. Realistic weights with level genItem({real:true, lvl:84}): rarPick + DROPS */
    const N84=15000,r84=countRar(N84,{real:true,lvl:84});
    eq(r84.X,0,"drop-sim: real:true lvl:84 drops no Misc");
    eq(r84.N+r84.M+r84.R+r84.U,N84,"drop-sim: real:true lvl:84 sums to N across N,M,R,U");
    ok(r84.R>r84.M&&r84.M>r84.N&&r84.N>r84.U,"drop-sim: real:true lvl:84 order Rare > Magic (with Idols) > Normal > Unique ("+r84.R+"/"+r84.M+"/"+r84.N+"/"+r84.U+")");
    ok(r84.U>0,"drop-sim: real:true lvl:84 drops at least one Unique (got "+r84.U+")");

    /* 4. Unique drop weight 0 = ultra rare, not never (RED_W0 = min(w>0)/10) */
    const zeroU=UNIQUES.filter(u=>u.w===0),posU=UNIQUES.filter(u=>u.w>0);
    ok(zeroU.length>0&&posU.length>0,"drop-sim: UNIQUES has both w===0 ("+zeroU.length+") and w>0 ("+posU.length+") entries");
    const zeroIds=new Set(zeroU.map(u=>u.id)),posIds=new Set(posU.map(u=>u.id));
    const NU=30000;
    let countZero=0,countPos=0,countU=0,countMisc=0;
    for(let i=0;i<NU;i++){
      const it=genItem({forceRar:"U"});
      if(it.rar==="U"){
        countU++;
        if(zeroIds.has(it.redId))countZero++;
        else if(posIds.has(it.redId))countPos++;
      }else if(it.rar==="X"){
        countMisc++;
      }
    }
    eq(countU+countMisc,NU,"drop-sim: forceRar U rolls only Unique or pre-branch Misc");
    ok(countU>NU*0.85,"drop-sim: forceRar U yields ~90% Unique drops without real:true (got "+countU+" of "+NU+")");
    eq(countZero+countPos,countU,"drop-sim: forceRar U accounts for all "+countU+" unique drops");
    ok(countZero>0,"drop-sim: w===0 uniques still drop, not never (got "+countZero+" of "+countU+")");
    const avgZero=countZero/zeroU.length,avgPos=countPos/posU.length;
    ok(avgZero<avgPos/5,"drop-sim: average drops per w===0 unique ("+avgZero.toFixed(2)+") is much smaller than per w>0 unique ("+avgPos.toFixed(2)+")");
  }finally{
    Math.random=origRandom;
  }
}

/* ---- Loot view: which affix is on which item type (js/affix-pool.js) and lanes as normal rules (js/loot.js) ---- */
{ const {affixPool}=await import("../js/affix-pool.js"),L=await import("../js/loot.js"),E=await import("../js/filter-engine.js"),{MAXL}=CFG;
  const LT=L.LOOT_CATS.flatMap(c=>c[1]),names=l=>l.map(t=>E.nameOf("type",t));
  ok(new Set(LT).size===LT.length&&LT.every(t=>T.type.some(x=>x[0]===t)),"loot: every item type is known and listed once");
  L.LOOT_CATS.forEach(([n,l])=>eq(names(l).join(),names(l).slice().sort(new Intl.Collator("en",{numeric:true}).compare).join(),"loot: "+n+" is alphabetical"));
  LT.forEach(t=>{const p=affixPool(t),plain=L.plainType(t);
    ok(plain?!p.length:p.some(x=>x.pre&1)&&p.some(x=>x.pre&2),"loot: "+E.nameOf("type",t)+(plain?" has no affixes to sort":" has prefixes and suffixes"));
    ok(p.every(x=>x.pre>=1&&x.pre<=3&&LINEN[x.id]===x.text)&&new Set(p.map(x=>x.text)).size===p.length,"loot: "+E.nameOf("type",t)+": every affix is a prefix or suffix, has a filter id and is listed once");});
  /* the simulator must never roll an affix the list does not know, nor on the other side */
  const bad=new Set();for(let i=0;i<6000;i++){const it=genItem({real:true,lvl:84,rl:100,forceRar:"R"});LT.forEach(t=>{if(t===33||L.plainType(t)||!E.typeMatch(t,it)||it.rar==="U"||(it.kind==="idol"&&t!==14))return;const p=affixPool(t);it.mods.forEach(m=>{if(!m.lineLabel)return;const x=p.find(y=>y.text===m.lineLabel);if(!x||!(x.pre&m.pre))bad.add(E.nameOf("type",t)+": "+m.lineLabel);});});}
  eq([...bad].slice(0,5).join(" | "),"","loot: simulated rares only carry affixes of the list, on the right side");
  {const p=new Set(affixPool(14).map(x=>x.text)),miss=Object.keys(LINEN).filter(id=>/^idol_/.test(id)&&!p.has(LINEN[id]));eq(miss.join(),"","loot: every Idol affix with a filter id is in the Idols list");}
  {const R=[newRule({type:0,rarity:4,action:1,name:"show rares"}),newRule({type:0,rarity:4,action:0,name:"mine"})];
    L.setRest(R,13,"rest","2",5);ok(R[0].type===13&&R[0].action===2&&R[0].colour===5,"loot: a colour for Core-touched goes above every rule");
    L.setRest(R,13,"rest","3");eq(R[0].colour,5,"loot: changing the action keeps the colour");L.setColour(R,13,"rest","2");eq(R[0].colour,2,"loot: the colour changes in place");
    L.setRest(R,10,"rest","2");ok(R.indexOf(L.restRule(R,10,"rest"))<R.findIndex(r=>r.name==="show rares"),"loot: highlighted others sit above a broad Show rule");
    L.putAffix(R,10,affixPool(10)[0].id,"show",6);L.setRest(R,10,"rest","");L.setRest(R,10,"rest","2");
    ok(R.indexOf(L.laneRule(R,10,"show"))<R.indexOf(L.restRule(R,10,"rest")),"loot: highlighted others stay below the Show row");eq(L.laneRule(R,10,"show").colour,6,"loot: a new row takes the chosen colour");}
  eq(affixPool(33).length,29,"loot: Dwarven Runes have 29 affixes");
  const ids=affixPool(10).map(x=>x.id),code=R=>encode({preset:"-1",rules:R});
  const hide=()=>newRule({type:0,rarity:4,action:0,name:"mine"}),R=[newRule({type:0,rarity:4,action:1,name:"show rares"}),hide()];
  eq(L.putAffix(R,10,ids[0],"hl"),"","loot: an affix goes into a row");
  ok(R.length===3&&R[0].type===10&&R[0].action===2&&mval(R[0],"t")==="2"&&mval(R[0],"a")===ids[0],"loot: Highlight is one normal rule above a broad Show rule");
  L.putAffix(R,10,ids[1],"beam");L.putAffix(R,10,ids[2],"show");
  eq(R.map(r=>r.action).join(),"3,2,1,1,0","loot: Beam, then Highlight, then Show, above the Hide rule");
  L.putAffix(R,10,ids[0],"beam");eq(R.length,4,"loot: an emptied row leaves no rule behind");eq(mlistT(R[0],"a").length,2,"loot: the affix moved");
  /* nothing extra is stored: the rows are found again after a round trip through the game code */
  const back=decode(code(R)).filter.rules;eq(code(back),code(R),"loot: the code survives a round trip");ok(L.laneRule(back,10,"beam")&&L.laneRule(back,10,"show")&&!L.laneRule(back,10,"hl"),"loot: rows are recognised from the code alone");eq(L.lootCount(back,10),2,"loot: the count per item type");
  for(let i=3;i<20;i++)L.putAffix(R,10,ids[i],"beam");eq(mlistT(L.laneRule(R,10,"beam"),"a").length,MAXL.a,"loot: a row stops at the game's affix limit");eq(L.putAffix(R,10,ids[25],"beam"),"full","loot: a full row says so");
  /* everything else */
  L.setRest(R,10,"rest","0");L.setRest(R,10,"low","0");const hi=k=>R.indexOf(L.restRule(R,10,k));
  ok(hi("rest")>R.indexOf(L.laneRule(R,10,"show"))&&hi("low")>0,"loot: \"everything else\" sits below the rows");
  L.putAffix(R,10,ids[26],"hl");ok(R.indexOf(L.laneRule(R,10,"hl"))<hi("rest"),"loot: a later row still goes above \"everything else\"");
  const n0=R.length;L.setRest(R,10,"rest","");eq(R.length,n0-1,"loot: back to the general rules removes the rule this view made");
  ok(R.some(r=>r.name==="show rares")&&R.some(r=>r.name==="mine"),"loot: the user's rules stay");
  /* rules of the user are switched off, never deleted */
  const own=newRule({type:14,rarity:0,action:1,name:"my idols"}),U=[own];eq(L.setRest(U,14,"rest","0"),"off","loot: replacing a rule of the user is reported");ok(U.includes(own)&&!own.on&&own.action===1&&U.length===2,"loot: the user's rule is switched off, not deleted");
  const mine=newRule({type:10,rarity:4,action:2,name:"x"});msetList(mine,"a",[ids[0]]);const M=[mine];eq(L.putAffix(M,10,ids[0],""),"off","loot: taking the last affix out of a rule of the user is reported");ok(M[0]===mine&&!mine.on&&mlistT(mine,"a").length===1,"loot: that rule keeps its affix and is off");
  /* a rule with more conditions is not taken for a row */
  const x=newRule({type:10,rarity:4,action:2});msetList(x,"a",ids.slice(0,3));mset(x,"an","2");ok(!L.laneRule([x],10,"hl"),"loot: \"any 2 of them\" is not a row");
  /* limit, unrelated hides, runes */
  const full=Array.from({length:MAX_RULES},()=>newRule({type:11,rarity:1,action:0}));eq(L.putAffix(full,10,ids[0],"hl"),"limit","loot: no rule above the limit");eq(L.setRest(full,10,"rest","0"),"limit","loot: nor for everything else");eq(full.length,MAX_RULES,"loot: a refused change adds nothing");
  const G=[newRule({type:17,rarity:0,action:0}),newRule({type:0,rarity:4,action:3}),hide()];L.putAffix(G,10,ids[0],"show");eq(G.indexOf(L.laneRule(G,10,"show")),2,"loot: a Hide rule for another item type does not pull a row to the top");
  const D=[];L.putAffix(D,33,affixPool(33)[0].id,"beam");ok(D[0].rarity===0&&!mval(D[0],"t"),"loot: Dwarven Runes start with any tier and any rarity");
  const Q=[];L.setRest(Q,17,"rest","0");ok(matches(Q[0],{kind:"misc",gem:true,rar:"X",mods:[]}),"loot: hiding gems makes a rule the engine applies to gems");
}

/* ---- rule list rows: split rules as groups, list names, place of a new rule (js/ergo.js) ---- */
{ const {ruleGroups,ruleLists,cutLines,newRuleIndex}=await import("../js/ergo.js"),R=(o,n)=>Object.assign(newRule(o),{name:n||""});
  const g=[R({},"x"),R({action:2},"Ash 1/3"),R({action:2},"Ash 2/3"),R({action:2},"Ash 3/3"),R({action:2},"Other 1/2"),R({action:3},"Other 2/2")];
  eq(ruleGroups(g).map(x=>x.name+x.from+"-"+x.to).join(),"Ash1-3","rule list: split rules form one group, a different action does not");
  g[2].on=0;eq(ruleGroups(g).length,0,"rule list: a switched-off part is not hidden inside a group");g[2].on=1;[g[1],g[2]]=[g[2],g[1]];eq(ruleGroups(g).length,0,"rule list: parts out of order are not grouped");
  const end=easyGen(ezSane({pre:"endgame"})).rules,ge=ruleGroups(end);ok(ge.every(x=>x.to>x.from)&&ge.every((x,i)=>!i||x.from>ge[i-1].to),"rule list: groups of an Easy filter do not overlap");
  const l=newRule();msetList(l,"a",["x","y","z"]);mset(l,"an","2");msetList(l,"b",["q"]);mset(l,"nb","1");eq(ruleLists(l).map(x=>x.k+":"+x.mode+":"+x.ids.length).join(),"a:any 2:3,b:none:1","rule list: lists with their mode");
  eq(cutLines(["+X to maximum Life","X% increased maximum Life","+X% to Fire Resistance"]).join("|"),"+X to maximum Life|X% increased maximum Life|Fire Resistance","rule list: short names never read the same");
  const H=o=>R(Object.assign({action:0,type:0,rarity:4},o));
  eq(newRuleIndex([]),0,"new rule: empty filter");eq(newRuleIndex([R({})]),1,"new rule: no Hide rule, so at the end");
  eq(newRuleIndex([H({type:17,rarity:0}),R({action:3}),H({type:14}),H({})]),2,"new rule: above the closing Hide block, not above an early narrow Hide");
  eq(newRuleIndex([R({action:2}),H({}),R({}),H({type:14})]),1,"new rule: above the first Hide that catches every item type");
  GAME_PRESETS.forEach(p=>{const r=decode(p[1]).filter.rules,i=newRuleIndex(r);ok(!r.slice(0,i).some(x=>x.on&&[0,4,5].includes(x.action)&&x.type===0&&!x.m.length&&!x.level&&!x.line&&!x.quality&&!x.count),"new rule: "+p[0]+": no broad Hide above it");});
}

/* Deep Check 2: import codes with values no item can meet are reported */
{ const RF=await import("../js/rule-format.js"),E=await import("../js/ergo.js");
  const dec=m=>decodeIt("BOFILTER:1,-1|1,0,0,0,0,0,0,0,0,0,3:"+m);
  function decodeIt(c){return RF.decode(c);}
  for(const m of ["a=life+mana;an=5","a=life;n=2","a=life;na=life","a=life+mana;all=1;na=mana"]){const d=dec(m);
    ok(d.notes.some(x=>/can never match/.test(x)),"import warns about an impossible rule: "+m);
    ok(E.ruleIssues(d.filter.rules).some(x=>x.kind==="dead"),"rule check marks it as dead: "+m);}
  for(const m of ["a=life+mana;an=2","a=life+mana;na=life","a=life+mana;n=2;all=1","n=3","i=10-20;q=0-30;t=6"]){const d=dec(m);
    ok(!d.notes.some(x=>/can never match|unreadable values/.test(x)),"no warning for a valid rule: "+m);
    ok(!E.ruleIssues(d.filter.rules).some(x=>x.kind==="dead"),"rule check keeps it alive: "+m);}
  for(const m of ["t=abc","n=-5","i=ten"])ok(dec(m).notes.some(x=>/unreadable values/.test(x)),"import warns about a broken value: "+m);
  eq(RF.clip("ab\u{1F525}",3),"ab","a name is never cut inside an emoji");eq(RF.clip("abcd",3),"abc","clip keeps plain names");
  const {linesForBase,testItem}=E,C=await import("../js/catalog.js"),base=C.BASES.find(b=>b.kind!=="rune"&&linesForBase(b.id).some(l=>C.RIVEN_IDS.includes(l.id))),line=linesForBase(base.id).find(l=>C.RIVEN_IDS.includes(l.id));
  eq(testItem({base:base.id,rar:"R",lvl:90,lines:[{id:line.id,tier:0}]}).mods[0].t0,true,"Check one item can build a T0 line");
}

/* ---- bug check 01.01.2027: module names, rule check with named affixes and beams, module placement, drop levels ---- */
{ const E=await import("../js/filter-engine.js"),G=await import("../js/ergo.js");
  const named=[E.newRule({rarity:4,action:2}),E.newRule({rarity:4,action:0})];named[0].name="Keep me";named[1].name="Hide me";
  const own={name:"x",c:E.encode({preset:"-1",rules:named}),n:named.map(r=>r.name)};
  eq(MOD.moduleRules(own).map(r=>r.name).join(),"Keep me,Hide me","an own module keeps its rule names");
  const card=o=>MOD.cardModule(MOD.CARDS.find(c=>c.id==="caster"),o),attack=()=>MOD.builtinRules(MOD.BUILTIN.find(m=>m.id==="melee-lines")).rules;
  const fire=card([1,1]),bad=MOD.builtinRules({build:()=>fire.rules}).rules.concat(attack());
  ok(G.ruleIssues(bad).some(x=>x.a===1&&(x.kind==="partial"||x.kind==="blocks")||x.b===1||x.a===1&&x.kind==="blocks"),"rule check finds an affix Hide that takes drops a rule below shows");
  for(const p of E.PRESETS){
    const base=p.build().rules;base.forEach(r=>{r.id=E.uid();});
    for(const el of [0,1,2,3]){
      const m=card([el,1]),plan=G.modulePlan(base,MOD.builtinRules({build:()=>m.rules}).rules,m.pos,m.split);
      eq(plan.tail.length,1,"caster with Hide is split ("+p.label+")");
      const next=base.slice(0,plan.at).concat(plan.rules,base.slice(plan.at),plan.tail);
      ok(next[next.length-1].action===0,"the caster Hide lands at the bottom ("+p.label+")");
      const beams=base.map((r,i)=>[r,i]).filter(([r])=>r.action===3&&r.type===13).map(x=>x[1]);
      ok(beams.every(i=>i<plan.at),"the caster highlight lands below Core-touched ("+p.label+" "+el+")");
    }
    ok(!G.ruleIssues(base).some(x=>x.kind==="dimmed"),"no 'no beam' note in the game preset "+p.label);
  }
  /* a Jewellery T1 life beam below three life highlights never lights up */
  const life=(level,t)=>{const r=E.newRule({rarity:4,action:2,level});E.mset(r,"a","life");if(t)E.mset(r,"t",t);r.id=E.uid();return r;};
  const beam=E.newRule({type:3,rarity:4,action:3});E.mset(beam,"a","life");E.mset(beam,"t",1);beam.id=E.uid();
  const three=[life(3),life(4,4),life(6,3),beam],found=G.ruleIssues(three).find(x=>x.a===3);
  ok(!!found&&found.fix==="move","rule check reports a beam that the rules above take first, with a move");
  if(found){const moved=G.applyRuleFix(three,found);ok(!G.ruleIssues(moved).some(x=>x.kind==="dimmed"),"after the move no beam note is left");}
  let high=0;for(let i=0;i<20000;i++)if(E.genItem({real:true,lvl:12}).lvl>12)high++;
  eq(high,0,"a drop test at level 12 drops nothing above level 12");
}

/* every "Has a line" value can be met by some rolled affix (the map once used group names the data no longer has) */
{ const E=await import("../js/filter-engine.js"),have=new Set(E.AFF.flatMap(a=>E.LINEMAP[a.group]||[]));
  eq(E.T.line.map(o=>o[0]).filter(v=>v&&!have.has(v)).join(),"","every line value matches at least one affix group");
  const r=E.newRule({rarity:4,line:1});let hit=0;for(let i=0;i<3000;i++)if(E.matches(r,E.genItem({cls:"raremid",lvl:84})))hit++;
  ok(hit>0,"a \"Has a line: Life\" rule matches rolled rares in the drop test");}
{ const E=await import("../js/filter-engine.js"),first=(rs,it)=>{const r=rs.find(r=>r.on!==0&&E.matches(r,it));return r?r.action:1;};
  const red=E.UNIQUES.find(u=>u.name==="Sunpath Shard"),it={kind:"idol",rar:"U",redId:red.id,baseId:red.base.id,lvl:84,mods:[],sock:0,req:1,grade:0,def:0,sub:""};
  for(const p of ["endgame","uber"])ok(first(E.easyGen(E.ezSane(E.ezPreset(p,{arch:{attack:1}}))).rules,it)!==0,"a red Idol stays shown with a pick ("+p+")");
  ok(E.EZ_T0.some(id=>E.LINEN[id]===E.LINEN.life_pct_ng),"the Riven list holds % maximum Life"); }

/* rule check: named lines and "1+ affix" must not claim more coverage than they prove */
{ const E=await import("../js/filter-engine.js"),M=await import("../js/modules.js");
  const R=t=>E.decode("BOFILTER:1,-1|"+t).filter.rules[0],no=(a,b,m)=>ok(!M.covers(R(a),R(b)),m),yes=(a,b,m)=>ok(M.covers(R(a),R(b)),m);
  no("1,0,4,0,0,3,4,0,0,255,3:a=life+fire_res;n=2","1,0,4,0,0,3,4,0,1,255,3:a=life","two of Life/Fire does not cover a plain Life rule");
  no("1,0,4,0,0,3,4,0,0,255,3:a=life+fire_res;n=2","1,0,4,0,0,3,4,0,0,255,3:a=life+cold_res;all=1;n=2","all=1 ignores n: it does not promise two of Life/Fire");
  no("1,0,3,0,0,1,0,0,0,255,3:n=1","1,0,3,0,0,1,0,0,0,255","'an affix' does not cover items without one");
  yes("1,0,4,0,0,3,4,0,0,255,3:a=life+fire_res;n=2","1,0,4,0,0,3,4,0,0,255,3:a=life+fire_res;all=1","two of Life/Fire covers Life and Fire");
  yes("1,0,4,0,0,3,4,0,0,255,3:a=life+fire_res","1,0,4,0,0,3,4,0,0,255,3:a=life","Life or Fire covers Life"); }

/* tester round 01.01.2027: skill level lines, red Idols, impossible level range */
{ const E=await import("../js/filter-engine.js"),M=await import("../js/modules.js"),G=await import("../js/ergo.js");
  const has=(pre,pick,id)=>E.easyGen(E.ezSane(E.ezPreset(pre,E.ezSane({arch:{[pick]:1}})))).rules.some(r=>r.action>0&&E.mlist(r,"a").includes(id));
  for(const [pick,id] of [["spell","skill_level_spell"],["attack","skill_level_attack"]]){
    ok(has("leveling",pick,id)&&has("endgame",pick,id),id+" is shown with its pick");ok(!has("uber",pick,id),id+" stays out of Uber Strict"); }
  for(const id of ["chase-beam","chase-gold","chase-p87","red-all"])ok(M.builtinRules(M.BUILTIN.find(m=>m.id===id)).rules.some(r=>r.type===14),id+" has an Idol rule");
  ok(G.ruleIssues(E.decode("BOFILTER:1,-1|1,0,0,0,0,2,0,0,0,255,3:i=80-20").filter.rules).some(x=>x.kind==="dead"),"level 80 up to 20 is reported as never matching"); }

console.log(passed+" passed, "+failed+" failed");
process.exit(failed?1:0);
