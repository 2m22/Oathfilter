/* Logic tests: build import: build links, Build focus pills, ids as the API writes them. */
import {readFileSync,readdirSync} from "node:fs";
import {coverSets,bzSane,bzParse,bzEzRules,bzPicks,bzRules,bzType,EZ_ARCH,AFF,UNIQUES,MAX_RULES,matches,genItem,LINEN,easyGen,ezSane,mval,rulesIssues,ezPreset,ezThr,mlist} from "../js/filter-engine.js";
import {testItem} from "../js/ergo.js";
import * as CFG from "../js/config.js";
import {ok,eq} from "./lib.mjs";

/* simulator build link (#buildz=): the build's gear lines per item type, written by the Easy Mode generator as a tier ladder */
{
  const bd={v:1,name:"T",level:100,items:[
    {slot:"MainHand",rarity:"Rare",base:"ct_proj_bow_9",item_level:84,affixes:[{id:"riven95_skill_level",tier:1},{id:"life",tier:2},{id:"fire_dmg_inc",tier:2},{id:"nope_x",tier:1}]},
    {slot:"Ring1",rarity:"Rare",base:"iron_ring",affixes:[{id:"life_large",tier:3},{id:"attack_added_phys",tier:4},{id:"fire_res",tier:1}]},
    {slot:"Ring2",rarity:"Rare",base:"iron_ring",affixes:[{id:"life_large",tier:1},{id:"es_global",tier:4}]},
    {slot:"Chest",rarity:"Unique",base:"plate_chest_1",unique:"adders_kiss",affixes:[{id:"life_large",tier:1}]}]};
  { const old=[[18,[["skill_level_bow",1,1],["attack_speed_local",1,1],["crit_local",1,1]]]],now=[[18,[["skill_level",1,1],["attack_speed",1,1],["crit_global",1,1]]]];
    eq(JSON.stringify(bzSane({g:old}).g),JSON.stringify(now),"a build saved before patch 132 keeps its renamed affixes");eq(bzSane({g:[[18,[["constructor",1,1]]]]}).g[0][1][0][0],"constructor","an odd id stays plain text");
    for(const md of ["leveling","endgame","uber"])eq(easyGen(ezPreset(md,{arch:{},bld:{g:old}})).notes.filter(x=>/does not know/.test(x)).length,0,md+": nothing of an older build is left out"); }
  /* every worn red beams in the finished filter, also Idols and Dwarven Runes ("Any gear" catches neither) */
  for(const md of ["leveling","endgame","uber"])for(const arch of [{},{life:1}])for(let i=0;i<UNIQUES.length;i+=24){const u=UNIQUES.slice(i,i+24),rs=easyGen(ezPreset(md,{arch,bld:{u:u.map(x=>x.id),g:[]}})).rules;
    const no=u.filter(x=>{const it=testItem({base:x.base.id,rar:"U",lvl:84,red:x.id}),r=it&&rs.find(r=>r.on&&matches(r,it));return !r||r.action!==3;});
    if(no.length||i===0)eq(no.map(x=>x.id).join(),"",md+(arch.life?" with a pick":"")+": the build's reds beam");}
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
    ok(h.some(x=>x.action===5)&&h.some(x=>/^Ashen bases/.test(x.name))&&rulesIssues(h).length===0,"build import with hide: the Easy Mode filter of that strictness");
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

/* penetration names a resistance, but it is a damage line: it stays in the build's rules and counts for the pills */
{
  const pen={items:[1,2].map(i=>({slot:"Ring"+i,rarity:"Rare",base:"iron_ring",affixes:[{id:"cold_pen95_1h",tier:1},{id:"cold_dmg_inc",tier:1},{id:"cold_res",tier:1}]}))};
  for(const md of ["leveling","endgame","uber"]){const a=bzRules(pen,{mode:md}).rules.flatMap(r=>mlist(r,"a"));
    ok(a.includes("cold_pen95_1h")&&!a.includes("cold_res"),md+": penetration is a build line, plain resistance is not");}
  ok(bzPicks(pen).some(x=>x.k==="cold"),"penetration counts for the Build focus pills");
}
/* a saved imported build must not break the page start; the page hands its storage to the engine (ezUseStorage) */
{
  const saved={getItem:()=>JSON.stringify({s:{bld:{n:"x",ou:1,g:[[10,[["life",1,3]]]],u:[],b:[]}},h:"",m:"adv",r:0}),setItem(){}};
  let err="",m=null;
  try{m=await import("../js/filter-engine.js?saved-build");m.ezUseStorage(saved);}catch(e){err=e.message;}
  eq(err,"","module loads with a saved imported build");
  ok(m&&m.EZ.s.bld&&m.EZ.s.bld.g.length===1,"the saved build is restored on load");
}
