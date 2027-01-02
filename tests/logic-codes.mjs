/* Logic tests: filter codes: encode / decode round trips, the 200 rule limit, game exports, key order, import notes. */
import {MAX_RULES,encode,decode,matches,genItem,newRule,GAME_PRESETS,COPY,defOf,T,LINEN,mlist as mlistT,mset,fixAn,LINEMAP,mval,rulesIssues} from "../js/filter-engine.js";
import * as CFG from "../js/config.js";
import {ok,eq} from "./lib.mjs";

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
{ /* codes from outside have a limit far above the game's; what this browser saved itself is always read */
  const n=CFG.LOAD_RULES;
  eq(decode(codeOf(n)).filter.rules.length,n,n+" rules from outside are still read");
  let err="";try{decode(codeOf(n+1));}catch(e){err=e.message;}
  ok(err.includes(String(n+1)),"more rules from outside are refused with their number");
  const own=decode(codeOf(n+1),Infinity).filter;
  eq(encode(own),codeOf(n+1),"the own saved filter is read in full, whatever its size");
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
