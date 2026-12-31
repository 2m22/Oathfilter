/* C10 (Nr. 105): Verification of every built-in module in js/modules.js against realistic example items.
   Checks BOFILTER encode/decode round-trip, MAXL/MAX_RULES limits, ruleIssues(), and matching behavior. */
import {BUILTIN,builtinRules,moduleCode} from "../js/modules.js";
import {matches,LINEN,MAXL,MAX_RULES,GA_ASH,encode,decode,mlist,mval,rulesIssues} from "../js/filter-engine.js";

let pass=0,fail=0;
const errs=[];
const ok=(c,m)=>{if(c)pass++;else{fail++;errs.push("FAIL: "+m);}};
const eq=(a,b,m)=>ok(a===b,m+" (got "+JSON.stringify(a)+", expected "+JSON.stringify(b)+")");
const first=(rules,it)=>{for(const r of rules)if(r.on&&matches(r,it))return r.action;return null;};
const mod=(id,pre=1,tier=1)=>({lineLabel:LINEN[id],tier,pre,lines:[]});
const gear=(o)=>Object.assign({rar:"R",kind:"chest",sub:"",lvl:80,mods:[],sock:0,req:0,grade:0,def:1,baseId:"plate_chest_7",core:false,runebase:false,truesworn:false,chase:false,gem:false,rune:false},o);
const byId=id=>{const m=BUILTIN.find(x=>x.id===id);ok(!!m,"module exists: "+id);return builtinRules(m).rules;};

/* 1. General validity across ALL built-in modules */
for(const m of BUILTIN){
  const {rules}=builtinRules(m);
  ok(rules.length>0&&rules.length<=MAX_RULES,m.id+": rule count within MAX_RULES ("+rules.length+")");
  ok(rulesIssues(rules).filter(x=>x.level==="error").length===0,m.id+": no ruleIssues errors");
  for(const r of rules){
    for(const k of Object.keys(MAXL))ok(mlist(r,k).length<=MAXL[k],m.id+": "+k+" list within MAXL."+k);
    if(r.type===17)ok(r.rarity===0&&!r.level&&!r.line&&!r.quality&&!r.count&&!r.m.length,m.id+": gem rule has rarity Any and no conditions");
  }
  const code=moduleCode(rules);
  ok(/^BOFILTER:1,-1\|/.test(code),m.id+": valid BOFILTER code");
  ok(!code.includes(m.name)&&rules.every(x=>!x.name||!code.includes(x.name)),m.id+": no module/rule names in BOFILTER code");
  eq(encode(decode(code).filter),code,m.id+": BOFILTER encode/decode round-trip");
}

/* 2. Armour bases modules */
eq(first(byId("arm-t1-all"),gear({baseId:"plate_chest_7",kind:"chest"})),2,"arm-t1-all hits Titan Plate (ilvl 82)");
eq(first(byId("arm-t1-all"),gear({baseId:"silk_boots_7",kind:"boots"})),2,"arm-t1-all hits Astral Slippers (ilvl 82)");
eq(first(byId("arm-t1-all"),gear({baseId:"plate_chest_6",kind:"chest"})),null,"arm-t1-all skips T2 base");
eq(first(byId("arm-t2-all"),gear({baseId:"plate_chest_6",kind:"chest"})),2,"arm-t2-all hits T2 base (ilvl 68)");
eq(first(byId("arm-t2-all"),gear({baseId:"plate_chest_7",kind:"chest"})),null,"arm-t2-all skips T1 base");
eq(first(byId("arm-t12-all"),gear({baseId:"plate_chest_7",kind:"chest"})),2,"arm-t12-all hits T1 base");
eq(first(byId("arm-t12-all"),gear({baseId:"plate_chest_6",kind:"chest"})),2,"arm-t12-all hits T2 base");
eq(first(byId("arm-t12-all"),gear({baseId:"plate_chest_5",kind:"chest"})),null,"arm-t12-all skips T3 base");
for(const s of ["chest","helm","gloves","boots"]){
  const rs=byId("arm-t1-"+s);
  eq(first(rs,gear({baseId:"plate_"+s+"_7",kind:s})),2,"arm-t1-"+s+" hits plate "+s+" T1");
  eq(first(rs,gear({baseId:"silk_"+s+"_7",kind:s})),2,"arm-t1-"+s+" hits silk "+s+" T1");
  const other=s==="chest"?"helm":"chest";
  eq(first(rs,gear({baseId:"plate_"+other+"_7",kind:other})),null,"arm-t1-"+s+" skips "+other);
}
for(const [f,d] of [["plate",1],["leather",2],["silk",3],["brigandine",4],["chain",5],["ritual",6]]){
  const rs=byId("arm-t1-"+f);
  eq(first(rs,gear({baseId:f+"_chest_7",kind:"chest",def:d})),2,"arm-t1-"+f+" hits "+f+" chest T1");
  eq(first(rs,gear({baseId:f+"_boots_7",kind:"boots",def:d})),2,"arm-t1-"+f+" hits "+f+" boots T1");
  const otherF=f==="plate"?"leather":"plate";
  eq(first(rs,gear({baseId:otherF+"_chest_7",kind:"chest"})),null,"arm-t1-"+f+" skips "+otherF);
  /* 3. Defence type modules */
  const dr=byId("def-"+f);
  eq(first(dr,gear({rar:"R",kind:"chest",def:d})),2,"def-"+f+" hits Rare armour with def "+d);
  eq(first(dr,gear({rar:"M",kind:"chest",def:d})),null,"def-"+f+" skips Magic armour");
  eq(first(dr,gear({rar:"R",kind:"chest",def:d===1?2:1})),null,"def-"+f+" skips wrong def type");
}

/* 4. Chase & red modules (gear red item; Idol reds with type 0 are tracked as open issue) */
const redGear=(o)=>gear(Object.assign({rar:"U",kind:"amulet",chase:true,redId:"the_first_vow",baseId:"sunstone_amulet"},o));
eq(first(byId("chase-beam"),redGear({})),3,"chase-beam beams Chase gear red");
eq(first(byId("chase-beam"),redGear({chase:false})),null,"chase-beam skips non-Chase red");
eq(first(byId("chase-gold"),redGear({})),3,"chase-gold beams Chase gear red");
eq(byId("chase-gold")[0].colour,4,"chase-gold uses Gold colour (4)");
eq(byId("chase-gold")[0].sound,1,"chase-gold uses Chime sound (1)");
eq(first(byId("red-all"),redGear({chase:false})),2,"red-all highlights normal red");
const p87=byId("chase-p87");
ok(mlist(p87[0],"rn").includes("u200_shard_of_the_fourth_spark")&&mlist(p87[0],"rn").includes("u200_mardoths_last_pebble"),"chase-p87 names both new Chase reds");

/* 5. Caster & affixes modules */
const cha=byId("caster-hide-attack");
eq(first(cha,gear({mods:[mod("spell_inc")]})),2,"caster-hide-attack keeps spell_inc");
eq(first(cha,gear({mods:[mod("cold_spell_added"),mod("attack_added_lightning")]})),2,"caster-hide-attack keeps item with both spell and attack flat");
eq(first(cha,gear({mods:[mod("attack_added_lightning")]})),0,"caster-hide-attack hides attack_added_lightning");
eq(first(cha,gear({mods:[mod("fire_added_local")]})),0,"caster-hide-attack hides fire_added_local");
eq(first(cha,gear({mods:[mod("life")]})),null,"caster-hide-attack ignores unrelated Rare");

const cCold=byId("caster-cold");
ok(mlist(cCold[0],"a").includes("freeze_duration"),"caster-cold includes freeze_duration (x2)");
eq(first(cCold,gear({mods:[mod("freeze_duration",2)]})),2,"caster-cold highlights freeze_duration");
eq(first(cCold,gear({mods:[mod("cold_dmg_inc")]})),2,"caster-cold highlights cold_dmg_inc");
eq(first(cCold,gear({mods:[mod("fire_dmg_inc")]})),null,"caster-cold skips fire-only Rare");

const cFire=byId("caster-fire");
eq(first(cFire,gear({mods:[mod("fire_dmg_inc")]})),2,"caster-fire highlights fire_dmg_inc");
eq(first(cFire,gear({mods:[mod("fire_pen95_2h",2)]})),2,"caster-fire highlights fire_pen95_2h");
eq(first(cFire,gear({mods:[mod("cold_dmg_inc")]})),null,"caster-fire skips cold-only Rare");

const cLight=byId("caster-lightning");
ok(mlist(cLight[0],"a").includes("shock_effect"),"caster-lightning includes shock_effect (x2)");
eq(first(cLight,gear({mods:[mod("shock_effect",1)]})),2,"caster-lightning highlights shock_effect");
eq(first(cLight,gear({mods:[mod("lightning_dmg_inc")]})),2,"caster-lightning highlights lightning_dmg_inc");
eq(first(cLight,gear({mods:[mod("cold_dmg_inc")]})),null,"caster-lightning skips cold-only Rare");

eq(first(byId("focus-t1-prefix"),gear({mods:[mod("life",1,1),mod("mana",1,1)]})),2,"focus-t1-prefix hits 2x T1 prefix");
eq(first(byId("focus-t1-prefix"),gear({mods:[mod("life",1,1),mod("fire_res",2,1)]})),null,"focus-t1-prefix skips 1 prefix + 1 suffix");
eq(first(byId("focus-t1-suffix"),gear({mods:[mod("fire_res",2,1),mod("cold_res",2,1)]})),2,"focus-t1-suffix hits 2x T1 suffix");
eq(first(byId("focus-t1-suffix"),gear({mods:[mod("life",1,1),mod("fire_res",2,1)]})),null,"focus-t1-suffix skips 1 prefix + 1 suffix");
eq(first(byId("focus-high-tier"),gear({mods:[mod("life",1,1),mod("mana",1,2),mod("fire_res",2,2)]})),3,"focus-high-tier beams 3x T1-T2");
eq(first(byId("focus-high-tier"),gear({mods:[mod("life",1,1),mod("mana",1,2),mod("fire_res",2,3)]})),null,"focus-high-tier skips 2x T1-T2 + 1x T3");

const bow=byId("bow-lines");
eq(first(bow,gear({kind:"weapon",sub:"bow",mods:[mod("attack_speed_local",2)]})),2,"bow-lines highlights Rare bow with attack speed");
eq(first(bow,gear({kind:"quiver",sub:"",mods:[mod("attack_added_lightning")]})),2,"bow-lines highlights Rare quiver with attack_added_lightning");
eq(first(bow,gear({kind:"quiver",sub:"",mods:[mod("life")]})),null,"bow-lines skips Rare quiver with only life");
eq(first(byId("melee-lines"),gear({kind:"weapon",sub:"sword1h",mods:[mod("phys_inc_local")]})),2,"melee-lines highlights Rare weapon with phys_inc_local");
eq(first(byId("melee-lines"),gear({kind:"chest",mods:[mod("phys_inc_local")]})),null,"melee-lines skips non-weapon");

/* 6. Runes & quivers */
eq(byId("runes-dwarven-hl")[0].type,33,"runes-dwarven-hl uses type 33");
eq(byId("runes-dwarven-hl")[0].action,2,"runes-dwarven-hl highlights");
eq(byId("runes-dwarven-beam")[0].type,33,"runes-dwarven-beam uses type 33");
eq(byId("runes-dwarven-beam")[0].action,3,"runes-dwarven-beam beams");
eq(first(byId("quiver-rare"),gear({kind:"quiver",rar:"R"})),2,"quiver-rare highlights Rare quiver");
eq(first(byId("quiver-rare"),gear({kind:"quiver",rar:"M"})),null,"quiver-rare skips Magic quiver");
eq(first(byId("quiver-hide-nm"),gear({kind:"quiver",rar:"M"})),0,"quiver-hide-nm hides Magic quiver");
eq(first(byId("quiver-hide-nm"),gear({kind:"quiver",rar:"R"})),null,"quiver-hide-nm keeps Rare quiver");

/* 7. Gems */
const gem={gem:true,rar:"N",kind:"misc",mods:[],lvl:1};
eq(first(byId("gems-hide"),gem),0,"gems-hide hides gem");
eq(first(byId("gems-hide"),gear({})),null,"gems-hide skips gear");
eq(first(byId("gems-sell"),gem),4,"gems-sell sells gem");
eq(first(byId("gems-sell"),gear({})),null,"gems-sell skips gear");

/* 8. Ashen bases */
for(const [id,act] of [["ashen-hl",2],["ashen-beam",3]]){
  const rs=byId(id);
  const sample=GA_ASH[0];
  eq(first(rs,gear({rar:"N",baseId:sample})),act,id+" matches Normal Ashen base");
  eq(first(rs,gear({rar:"R",baseId:sample})),act,id+" matches Rare Ashen base");
  eq(first(rs,gear({rar:"R",baseId:"gm_ring"})),null,id+" does not match Gnome-made base");
}

/* 9. Cleanup modules */
eq(first(byId("trash-normal"),gear({rar:"N"})),0,"trash-normal hides Normal gear");
eq(first(byId("trash-normal"),gear({rar:"M"})),null,"trash-normal keeps Magic gear");
eq(first(byId("trash-normal"),gear({rar:"N",core:true})),3,"trash-normal keeps Core-touched");
eq(first(byId("trash-normal"),gear({rar:"N",runebase:true})),1,"trash-normal keeps Normal Rune base");
eq(first(byId("trash-normal"),gear({rar:"N",truesworn:true,lvl:75})),2,"trash-normal keeps Truesworn 75+");

eq(first(byId("trash-nm"),gear({rar:"M"})),0,"trash-nm hides Magic gear");
eq(first(byId("trash-nm"),gear({rar:"R"})),null,"trash-nm keeps Rare gear");

eq(first(byId("trash-leveling"),gear({rar:"M",lvl:39})),0,"trash-leveling hides Magic below 40");
eq(first(byId("trash-leveling"),gear({rar:"M",lvl:40})),null,"trash-leveling keeps Magic at 40");

eq(first(byId("trash-mid"),gear({rar:"R",lvl:59})),0,"trash-mid hides Rare below 60");
eq(first(byId("trash-mid"),gear({rar:"R",lvl:60})),null,"trash-mid keeps Rare at 60");

eq(first(byId("trash-endgame"),gear({rar:"R",lvl:74})),0,"trash-endgame hides Rare below 75");
eq(first(byId("trash-endgame"),gear({rar:"R",lvl:75})),null,"trash-endgame keeps Rare at 75");

console.log("C10 modules check: "+pass+" passed, "+fail+" failed");
if(errs.length){console.log(errs.join("\n"));process.exit(1);}
