/* Logic tests: which rule decides for an item: named lines, tiers, Any N / All, Top roll, Ashen, Gnome-made, Dwarven Runes. */
import * as MOD from "../js/modules.js";
import {EZ_ARCH,DATA,msetList,MAX_RULES,encode,decode,matches,newRule,LINEN,mlist as mlistT,setF,bumpRev,evaluate,easyGen,ezSane,mset,mval,ruleClash,anOnBasesOrReds,GA_COLOUR,GA_GM,GA_ASH,GA_IDS,gaRules,isGaRule,rulesIssues} from "../js/filter-engine.js";
import * as CFG from "../js/config.js";
import {ok,eq} from "./lib.mjs";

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
