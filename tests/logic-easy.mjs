/* Logic tests: Quick Filter (Easy Mode): groups, chips, gems, Idols, look, generated rules. */
import {linesForBase,testItem} from "../js/ergo.js";
import {matcher} from "../js/rule-match.js";
import {ezGearIds,BASES,EZ_IDOLG,EZ_IDOLN,EZ_IDOLRARE,EZ_T0,EZ_T0RES,bzPicks,idolLineId,EZ_EXCLUDED,EZ_ARCH,EZ_GRP,DATA,AFF,UNIQUES,LINEN as LINEN_,MAX_RULES,encode,matches,LINEN,mlist as mlistT,easyGen,ezSane,mval,isGaRule,rulesIssues,EZ_PRESETS,ezOwnedChanged,ezBadge,EZ_PRE_IDS,ezPreset,mlist} from "../js/filter-engine.js";
import * as CFG from "../js/config.js";
import {ok,eq,PAGE} from "./lib.mjs";

/* ---- one more pick never hides what a pick wants (Uber Strict needs two lines of one pick, also when another pick shares a line) ---- */
{ const keys=EZ_ARCH.map(a=>a.k),bases=[...new Map(BASES.filter(b=>!["idol","rune","misc","sigil"].includes(b.kind)&&!b.tags.includes("CoreTouched")).map(b=>[b.tags.join(),b])).values()];
  const byLines=new Map(),T=k=>EZ_ARCH.find(a=>a.k===k); /* one Rare per pair of texts is enough */
  bases.forEach(b=>{const ls=linesForBase(b.id);ls.forEach(x=>ls.forEach(y=>{if(x.id>=y.id||x.group===y.group||x.label===y.label)return;const k=[x.label,y.label].sort().join("|");if(!byLines.has(k))byLines.set(k,[b.id,x.id,y.id]);}));});
  const items=[...byLines].map(([k,[base,x,y]])=>({k:k.split("|"),it:testItem({base,rar:"R",lvl:84,lines:[{id:x,tier:1},{id:y,tier:1}]})})).filter(x=>x.it&&x.it.mods.length===2);
  let bad=[],n=0;
  const check=ks=>{const s=ezPreset("uber",ezSane({arch:Object.fromEntries(ks.map(k=>[k,1]))})),ms=easyGen(s).rules.filter(r=>r.on).map(r=>[matcher(r),r.action]);
    const want=ks.map(k=>new Set(ezGearIds(T(k),s).map(i=>LINEN[i]))).filter(w=>w.size>1);
    items.forEach(({k,it})=>{if(!want.some(w=>w.has(k[0])&&w.has(k[1])))return;n++;const m=ms.find(x=>x[0](it));if(!m||m[1]!==2&&m[1]!==3)bad.push(ks.length+" picks "+ks.slice(0,2).join("+")+": "+k.join(" + "));});};
  keys.forEach((a,i)=>keys.slice(i+1).forEach(b=>check([a,b])));check(keys);
  ok(n>1000,"enough wanted Rares were tried ("+n+")");eq(bad.slice(0,3).join("; "),"","Uber Strict: two picks that share a line keep every Rare either of them wants"); }

/* ---- Easy Mode gems setting ---- */
{
  /* Easy Mode colour per group: replaces the generator's colour on highlight rules only; Beam, Sound, rule count and order stay */
  {const base=easyGen(ezSane({st:2,arch:{fire:1}})),col=easyGen(ezSane({st:2,arch:{fire:1},sc:{idols:3,core:1}}));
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
    ok(ir.some(r=>r.name==="Other idols: Normal and magic"&&r.rarity===3&&r.action===0)&&ir.some(r=>r.name==="Other idols: Rare"&&r.rarity===4&&r.action===5)&&ir.some(r=>r.name==="Top-roll Idols")&&!ir.some(r=>r.name==="Show T1 Idols"),"Uber Strict with Idol picks: other Normal and Magic Idols hidden, Rare ones salvaged, Top-roll Idols kept, no Show T1 Idols");}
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
     ok(sh.filter(r=>r.action!==0&&r.action!==5).every(r=>mlistT(r,"b").sort().join()==="idol_pick,idol_seam"),"Idol shape 1x3 / 3x1: one base list with both turned shapes");
     const hs=sh.find(r=>r.name==="Hide other Idol shapes");ok(hs&&hs.action===0&&mlistT(hs,"b").length===6&&!mlistT(hs,"b").includes("idol_pick"),"the other Idol shapes are hidden");
     ok(!idl({isz:["1","2","3","4","g"]}).some(r=>r.name==="Hide other Idol shapes"),"all shapes chosen = no shape rule"); }
   ok(t0({st:0,arch:{fire:1}}).length===0,"no T0 Rares rule below Uber Strict");
   ok(!easyGen(ezSane({lv:1,tk:2,arch:{fire:1,cold:1,spell:1}})).rules.some(r=>+mval(r,"t")>=6&&r.name!=="Show Riven Lines"),"no generated rule uses t>=6 except the T0 rule (6 = T0 lines in game)");}
  {const nm=g=>easyGen(ezSane(g)).rules.map(r=>r.name),ub={st:2,arch:{fire:1}};
   ok(nm(ub).includes("Top-roll Idols")&&!nm(ub).includes("Show T1 Idols"),"Uber Strict: one Idol identity (Top-roll Idols), no second T1 Idol rule");
   ok(nm({arch:{fire:1}}).includes("Show T1 Idols")&&!nm({arch:{fire:1}}).includes("Top-roll Idols"),"other presets keep Show T1 Idols");
   const rr=easyGen(ezSane({st:2,hr:1,arch:{fire:1}})).rules.filter(r=>r.type===33);
   ok(rr.some(r=>r.rarity===3&&r.action===0)&&rr.some(r=>r.rarity===4&&r.action===5)&&!rr.some(r=>r.rarity===0),"Uber Strict hides Normal/Magic Dwarven Runes and salvages Rare ones (never rarity Any)");}
  const off=easyGen(ezSane({arch:{fire:1}})),hide=easyGen(ezSane({gems:1,arch:{fire:1}})),sell=easyGen(ezSane({gems:2,arch:{fire:1}}));
  eq(ezSane({}).gems,0,"Easy Mode: gems default is untouched");eq(ezSane({gems:9}).gems,2,"Easy Mode: gems value is clamped");
  ok(!off.rules.some(r=>r.type===17),"Easy Mode default writes no Gems rule (old saves and codes do not change)");
  ok(hide.rules.some(r=>r.type===17&&r.action===0),"Easy Mode: Hide gems writes a Gems Hide rule");
  ok(sell.rules.some(r=>r.type===17&&r.action===4),"Easy Mode: Sell gems writes a Gems Sell rule");
  eq(encode({preset:"-1",rules:off.rules}),encode({preset:"-1",rules:easyGen(ezSane({gems:0,arch:{fire:1}})).rules}),"Easy Mode output without gems is stable");
  ok(!/BOFILTER[^|]*\|[^|]*Sell gems/.test(encode({preset:"-1",rules:sell.rules})),"rule names never reach the code");
}
{const s=ezSane({arch:{fire:1,cold:1}});const txt=easyGen(s).rules.map(r=>mval(r,"a")).join("+");ok(txt.includes("attack_added_fire")&&txt.includes("attack_added_cold"),"Easy Mode Fire/Cold picks include the Build 87 attack_added lines");
  const a=ezSane({arch:{spell:1,fire:1}});ok(!easyGen(a).rules.map(r=>mval(r,"a")).join("+").includes("attack_added_fire"),"attack_added_fire is style-bound: not kept for a Spell-only pick");}

/* ---- game files build 87: pen95 affixes, Thunderwake Maul; Easy Mode merges no-limit lines into a rule whose limit covers all their tiers ---- */
{ const pen=AFF.filter(a=>/^(fire|cold|lightning)_pen95_(1h|2h)$|^elemental_pen95_amulet$/.test(a.id));
  eq(pen.length,6,"six pen95 affixes (affixes.json since patch 132)");ok(pen.every(a=>a.n===(/_2h$/.test(a.id)?8:6)),"pen95 affixes have 6 (one handed) or 8 (two handed) tiers");
  const tw=UNIQUES.find(u=>u.name==="Thunderwake Maul");ok(tw&&tw.base.id==="mace1h_2"&&tw.lvl===10,"Thunderwake Maul is mace1h_2, level 10 (game file and API build 86)");
  const g=easyGen(ezSane({rl:60,arch:{attack:1,cold:1}})).rules.filter(r=>r.type===0&&r.action>0&&r.action<4&&!isGaRule(r)&&!/^Max res|^Show Riven/.test(r.name));
  eq(g.length,2,"Easy Mode: attacks + cold at rl 60 is 2 rules, the penetration line joins the T4 rule");
  ok(g.some(r=>mval(r,"a").includes("cold_pen95_1h")&&mval(r,"t")==="4"),"the penetration line sits in the rule with limit T4");
  const h=easyGen(ezSane({rl:60,arch:{attack:1,cold:1}})).rules.filter(r=>r.type===0&&r.action>0&&r.action<4&&!mval(r,"t")&&!isGaRule(r)&&!/^Max res/.test(r.name));
  eq(h.length,0,"no rule is left without a limit when every line is covered by T4"); }

/* ---- Easy Mode Bow / Projectile also covers quivers (its lines are the ones bows and quivers roll) ---- */
{ const R=easyGen(ezSane({arch:{bow:1}})).rules,gear=R.filter(r=>r.type===0&&r.action>0),all=gear.flatMap(r=>mlistT(r,"a"));
  ok(["attack_added_phys","attack_added_fire","attack_added_cold","attack_added_lightning","attack_speed","skill_level"].every(x=>all.includes(x)),"Bow pick: quiver and bow lines are in the rules");
  const q=(id)=>({rar:"R",kind:"quiver",sub:"",lvl:80,mods:[{lineLabel:LINEN[id],tier:1,pre:id.startsWith("attack_added")?1:2,lines:[],group:id}],sock:0,req:0,grade:0,def:0,baseId:"hunters_quiver"});
  const act=it=>{const r=R.find(x=>x.on&&matches(x,it));return r?r.action:null;};
  eq(act(q("attack_added_cold")),2,"a Rare quiver with Adds Cold Attack Damage is highlighted by the Bow pick");
  eq(act({...q("life"),mods:[{lineLabel:LINEN.life,tier:1,pre:1,lines:[],group:"life"}]}),5,"a Rare quiver without a Bow line is salvaged"); }

{ const app=PAGE;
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
  const e=ezPreset("endgame",ezSane({})),ex=ezSane(Object.assign({},e,{ex:{uniques:1,runes:1,bases:1}}));
  ok(!easyGen(e).look.includes("uniques")&&!easyGen(e).look.includes("runes"),"Look: Endgame without picks has no Uniques or Dwarven Runes highlight rule, so the cards are not offered");
  ok(["uniques","runes","bases"].every(k=>easyGen(ex).look.includes(k)),"Look: a group added as a rule is offered and has a rule");
  eq(easyGen(ex).rules.length-easyGen(e).rules.length,2,"Look: each added group is one real rule (the Rune base highlight replaces the keep rule it covers)");
  eq(code(Object.assign({},e,{ex:{}})),code(e),"Look: no added group, same filter code as before");
  {const u=easyGen(ezSane(Object.assign({},e,{ex:{uniques:1}}))).rules.find(r=>r.name==="Uniques & reds");ok(u&&u.rarity===0&&u.type===0&&/:r=1/.test(encode({preset:"-1",rules:[u]})),"Look: the added Uniques rule uses the red list with Any rarity, not Rarity Rare and unique");}
  /* every group the Look step lists does something: its colour and its display both change the filter code */
  {const base=[{},...EZ_PRE_IDS.map(p=>ezPreset(p,ezSane({})))],dead=[];
    base.forEach((b,i)=>[{},{fire:1}].forEach(arch=>[{runes:0},{runes:1}].forEach(k=>[0,1].forEach(hl=>{
      const s=ezSane({...b,arch,hl,keep:{...(b.keep||{}),...k}}),was=code(s);
      easyGen(s).look.forEach(g=>["show","beam","hl"].some(m=>code({...s,sm:{[g]:m}})!==was)&&code({...s,sm:{[g]:"hl"},sc:{[g]:5}})!==code({...s,sm:{[g]:"hl"},sc:{[g]:6}})||dead.push([i,Object.keys(arch),k.runes,hl,g].join("/")));}))));
    eq(dead.join(" "),"","Look: no group is offered that changes nothing");}
  ok(easyGen(ezSane({arch:{fire:1}})).look.includes("gear")&&!easyGen(ezSane({})).look.includes("gear"),"Look: Gear highlights are offered only with a pick");
  {const t1=easyGen(ezSane({})).rules.find(r=>r.name==="Show T1 Idols"),enc=encode({preset:"-1",rules:[t1]});ok(/na=cold_res\+fire_res\+lightning_res\+poison_res\+life_regen\+minion_life/.test(enc)&&/;t=1/.test(enc),"T1 Idols: resistances, Life regeneration and Minion life lines are not highlighted");}
  ok(!easyGen(ezPreset("uber",ezSane({}))).rules.some(r=>r.name==="Show T1 Idols"),"T1 Idols: Uber Strict has no such rule");
  ok(easyGen(ezSane({arch:{fire:1}})).rules.some(r=>r.name==="Keep other T1 Idols"&&r.action===1)&&!easyGen(ezSane({})).rules.some(r=>r.name==="Keep other T1 Idols"),"T1 Idols: the left-out ones stay shown where other Idols get hidden");
  {const it=(b,af)=>({rarity:"Rare",base:b,affixes:af.map(([id,tier])=>({id,tier}))}),p=bzPicks({items:[it("iron_ring",[["fire_dmg_inc",1],["fire_res",1]]),it("agate_amulet",[["fire_dmg_inc",1],["fire_added_local",1],["str_flat",1]])]});ok(p.length>0&&p.every(x=>typeof x.rare==="boolean"),"build import (Easy): every pill says whether its affixes are rare (spawn weight under 50)");}
}
{ const all=Object.fromEntries(EZ_ARCH.map(a=>[a.k,1]));
  const ok_=[0,40,60,84].every(rl=>[1,2,3].every(tk=>{const idr=easyGen(ezSane({rl,tk,arch:all})).rules.filter(r=>r.type===14&&!/T1 Idols/.test(r.name));return idr.length>0&&idr.every(r=>!/(^|;)t=/.test(encode({preset:"-1",rules:[r]})));}));
  ok(ok_,"Easy Mode: Idol rules never carry a tier limit, at any Rupture Level or keep setting"); }

{ const app=PAGE;
  const fn=app.slice(app.indexOf("function ezMode("),app.indexOf("function ezMode(")+500);
  ok(/renderMD\(\)/.test(fn),"Mode switch refreshes the module list (Insert was stuck disabled after leaving Easy Mode)"); }

/* ---- state label: preset name, + builds chip, Custom ---- */
{ EZ_PRESETS.t_demo={name:"Demo"};
  const base=ezSane({pre:"t_demo",rl:60});
  let b=ezBadge(base,true,true);ok(b&&b.label==="Demo"&&!b.custom&&!b.chip,"badge: a linked preset shows its name");
  const withBuilds=ezSane({pre:"t_demo",rl:60,arch:{attack:1,cold:1}});
  b=ezBadge(withBuilds,true,true);ok(b.label==="Demo"&&b.chip==="+ builds"&&b.builds===2&&!b.custom,"badge: build buttons keep the name and add the + builds chip");
  ok(!ezOwnedChanged(base,withBuilds),"build buttons do not change what the preset owns");
  [["rl",{rl:70}],["tk",{tk:3}],["hl",{hl:0}],["hn",{hn:0}],["hm",{hm:0}],["hs",{hs:1}],["gems",{gems:1}],["ga",{ga:0}],["hr",{hr:1}],["keep",{keep:{core:0,runes:1}}]].forEach(([k,o])=>
    ok(ezOwnedChanged(base,ezSane({...base,...o})),"owned by the preset: "+k));
  ok(ezBadge(base,false,true).custom&&ezBadge(base,false,true).label==="Custom","badge: a filter edited outside Easy Mode is Custom");
  ok(ezBadge(ezSane({pre:"unknown_id"}),true,true).custom,"badge: an unknown preset id is Custom");
  eq(ezBadge(ezSane({}),true,true),null,"badge: no preset, no badge");
  delete EZ_PRESETS.t_demo;
  eq(ezSane({pre:"x".repeat(60)}).pre.length,24,"preset id is kept short");
  eq(ezSane({ga:undefined}).ga,1,"the Ashen block is on by default");eq(ezSane({hr:undefined}).hr,0,"Hide Dwarven Runes is off by default");
}
{ /* Idol lines (ia): null = the rarest Grand lines, an array = the user's choice */
  ok(EZ_IDOLG.every((x,i,l)=>i===0||l[i-1].w<=x.w)&&EZ_IDOLG[0].w===1,"Grand Idol lines are sorted by weight, the rarest first (patch 132: weight 1 is the lowest)");
  ok(["idol_grand_aura","idol_grand_eng_afterimage","idol_grand_bomb_plus","idol_grand_ring_plus","idol_grand_zombie_plus"].every(id=>EZ_IDOLRARE.includes(id)),"auto Idol lines hold Aura, Afterimage damage, Bombs, Blades and Minions");
  { const lw=Math.min(...EZ_IDOLG.map(x=>x.w));eq(EZ_IDOLRARE.length,EZ_IDOLG.filter(x=>x.w===lw).length+2,"auto Idol lines = the Grand lines with the lowest weight plus the two fixed ones"); }
  ok(EZ_IDOLN.length>0&&!EZ_IDOLN.some(x=>EZ_IDOLG.find(g=>g.id===x.id)),"normal and Grand Idol lines do not overlap");
  ok(EZ_IDOLN.length>20&&EZ_IDOLN.every(x=>x.id&&x.t),"patch 102: the new Idol lines (Ignite damage, Chance to Block) and % Energy Shield are pickable lines");
  { const hid=id=>easyGen(ezPreset(id,ezSane({}))).rules.filter(r=>r.type===14&&(r.action===0||r.action===4)&&!mval(r,"b"));
    const e=hid("endgame"),u=hid("uber"),l=hid("leveling");
    ok(e.length===1&&e[0].rarity===3&&e[0].action===4,"Endgame without picks sells Normal and Magic Idols (after the Idol lines)");
    ok(u.length===1&&u[0].rarity===3&&u[0].action===4,"Uber Strict without picks sells Normal and Magic Idols");
    ok(l.length===1&&l[0].rarity===1,"Leveling without picks still hides only Normal Idols");
    const r=easyGen(ezPreset("endgame",ezSane({}))).rules,hi=r.findIndex(x=>x.type===14&&x.action===4),sh=r.reduce((n,x,k)=>x.type===14&&x.action!==4?k:n,-1);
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
{ const all={};EZ_ARCH.forEach(a=>{all[a.k]=1;});
  const idolOnly=id=>/^idol_/.test(id)&&!AFF.some(a=>!/^idol_|^Idol/i.test(a.id)&&LINEN[a.id]===LINEN[id]);
  ["endgame","uber","leveling"].forEach(m=>{const rs=easyGen(ezPreset(m,ezSane({arch:all}))).rules;
    ok(rs.filter(x=>x.type!==14).every(x=>!mlist(x,"a").some(idolOnly)),m+": no gear rule lists a line only Idols have (it could never match)");}); }
