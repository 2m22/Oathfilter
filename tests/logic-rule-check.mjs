/* Logic tests: Rule Check: shadowed, contradicting, dead and duplicate rules, rule budget. */
import * as MOD from "../js/modules.js";
import {msetList,decode,matches,genItem,newRule,GAME_PRESETS,easyGen,ezSane,mset,EZ_PRE_IDS,ezPreset} from "../js/filter-engine.js";
import {ok,eq} from "./lib.mjs";

/* ---- 7B: rule check (ergo.js ruleIssues / applyRuleFix): shadowed, contradiction, dead, duplicate, budget ---- */
{ const G=await import("../js/ergo.js"),{BUILTIN,builtinRules}=await import("../js/modules.js");
  const R=c=>decode("BOFILTER:1,-1"+c).filter.rules;
  /* a Rune of Reid (rt) is caught only by a rule with a rune tier: a plain rule above does not make that rule useless */
  for(const c of ["|1,0,0,0,0,3,5,0,0,1|1,0,0,0,0,3,5,0,0,1,3:rt=2","|1,0,3,0,0,1,0,0,0,255|1,0,0,0,0,1,0,0,0,255|1,0,0,0,0,3,5,0,0,1,3:rt=2","|1,33,3,0,0,0,0,0,0,255|1,33,4,0,0,0,0,0,0,255|1,33,0,0,0,2,0,0,0,255,3:rt=2"])
    eq(G.ruleIssues(R(c)).map(i=>i.kind+":"+i.fix).join(),"","a Rune of Reid rule below "+(c.split("|").length-2)+" plain rule(s) is not reported");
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
    const hides=base.filter(r=>r.type===0&&r.action===5),last=hides[hides.length-1],top=[last,...base.filter(r=>r!==last)];
    x=G.ruleIssues(top);eq(x[0].kind+":"+x[0].a+":"+x[0].fix,"blocks:0:down","a catch-all Salvage dragged to the top: one card that moves it down");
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

/* ---- 7C: rule budget breakdown (ergo.js ruleBudgetBreakdown / budgetText): groups always add up to the total ---- */
{ const E=await import("../js/ergo.js");
  const bd=rs=>E.ruleBudgetBreakdown(rs),g=b=>Object.fromEntries(b.groups.map(x=>[x.k,x.n])),sum=b=>b.groups.reduce((t,x)=>t+x.n,0);
  const pk=a=>{const arch={};a.forEach(k=>arch[k]=1);return easyGen(ezPreset("leveling",ezSane({arch}))).rules;};
  let b=bd(pk([]));eq(b.total+":"+JSON.stringify(g(b)),'17:{"gear":0,"idols":2,"ashen":9,"bases":3,"hide":3,"other":0}',"Leveling without picks: 17 = Idols 2, Ashen 9, Bases 3 (with Show T0 lines), Hide 3");
  eq(E.budgetText(b),"Idols 2 · Ashen 9 · Bases 3 · Hide 3","empty groups are left out of the text");
  b=bd(pk(["life","es","attack","fire","cold"]));eq(b.total+":"+JSON.stringify(g(b)),'44:{"gear":16,"idols":14,"ashen":9,"bases":3,"hide":2,"other":0}',"Leveling with 5 picks: 44 = Gear 16, Idols 14 (with Keep other T1 Idols), Ashen 9, Bases 3, Hide 3");
  eq(b.free,156,"free rules to the limit of 200");
  for(const id of EZ_PRE_IDS){const x=bd(easyGen(ezPreset(id,ezSane({}))).rules);eq(sum(x),x.total,"the groups add up to the total: "+id);}
  b=bd(easyGen(ezPreset("uber",ezSane({}))).rules);ok(g(b).other>0&&sum(b)===b.total,"Uber: uniques and Dwarven Runes land in Other, the sum still holds");
  b=bd([]);eq(b.total+":"+sum(b)+":"+b.free+":"+E.budgetText(b),"0:0:200:","0 rules: all zero, 200 free, empty text");
  b=bd(Array.from({length:203},()=>Object.assign(newRule(),{action:0})));eq(b.over+":"+b.free+":"+g(b).hide,"3:0:203","over the limit: over counted, free stays 0");
  const gm=decode("BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:rn=kingbreaker|1,33,0,0,0,0,0,0,0,255|1,14,0,0,0,2,0,0,0,255|1,14,1,0,0,0,0,0,0,255").filter.rules;
  eq(JSON.stringify(g(bd(gm))),'{"gear":0,"idols":1,"ashen":0,"bases":0,"hide":1,"other":2}',"a custom filter: unique/rune rules are Other, Idol hides are Hide"); }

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

/* ---- bug check 01.01.2027: module names, rule check with named affixes and beams, module placement, drop levels ---- */
{ const E=await import("../js/filter-engine.js"),G=await import("../js/ergo.js");
  const named=[E.newRule({rarity:4,action:2}),E.newRule({rarity:4,action:0})];named[0].name="Keep me";named[1].name="Hide me";
  const own={name:"x",c:E.encode({preset:"-1",rules:named}),n:named.map(r=>r.name)};
  eq(MOD.moduleRules(own).map(r=>r.name).join(),"Keep me,Hide me","an own module keeps its rule names");
  const CL=await import("../js/module-card-list.js"),card=([el,flat])=>CL.cardModule(CL.CARDS.find(c=>c.id==="rare"),[1,0,0,0,0,el,flat,0,0]),attack=()=>MOD.builtinRules(MOD.BUILTIN.find(m=>m.id==="melee-lines")).rules;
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
  for(const [pick,id] of [["spell","skill_level_spell"],["attack","skill_level"]]){
    ok(has("leveling",pick,id)&&has("endgame",pick,id),id+" is shown with its pick");ok(!has("uber",pick,id),id+" stays out of Uber Strict"); }
  { const D=await import("../js/drop-check.js"),C=await import("../js/catalog.js"),hit=(t,id)=>D.dcRule(E.decode("BOFILTER:1,-1|1,0,0,0,0,2,0,0,0,255,3:a="+id).filter.rules[0],D.dcParse("Rare\nIron Ring\nItem Level 82\n"+t+"\nRequires Level 60")).s;
    for(const [t,id] of [["31% increased Damage with Spells","spell_inc"],["31% increased Spell Damage","spell_inc"],["30% chance to Ignite on Hit","ignite_chance"],["+30% chance to Ignite with Fire hits","ignite_chance"],["31% incresed Spell Damoge","spell_inc"]])eq(hit(t,id),"yes","the screenshot check reads the wording of today and of older patches: "+t);
    ok(C.LINE_HAY.spell_inc.includes("increased spell damage")&&C.LINE_HAY.spell_inc.includes("damage with spells"),"the line search finds both wordings"); }
  /* saved choices outlive a text change: an id that now shares its text with another line is read as that line */
  ok(E.LINEN.idol_grand_mana===E.LINEN.mana&&E.ezSane({ia:["idol_grand_mana"]}).ia.join()==="mana","a saved Idol line stays picked when its text joins another line");
  for(const id of ["chase-beam","chase-gold","chase-p87","red-all"])ok(M.builtinRules(M.BUILTIN.find(m=>m.id===id)).rules.some(r=>r.type===14),id+" has an Idol rule");
  ok(G.ruleIssues(E.decode("BOFILTER:1,-1|1,0,0,0,0,2,0,0,0,255,3:i=80-20").filter.rules).some(x=>x.kind==="dead"),"level 80 up to 20 is reported as never matching"); }

/* a rune rule ("Runes up to") matches by its tier alone, so no other condition makes it dead: turning it off would hide the rune */
{ const G=await import("../js/ergo.js"),M=await import("../js/modules.js"),E=await import("../js/filter-engine.js"),rune={kind:"misc",gem:false,rune:true,rtier:3,rar:"X",lvl:1,mods:[],sub:""};
  for(const c of ["1,0,1,0,0,2,3,1,0,255,3:rt=4","1,17,4,0,0,2,3,0,0,255,3:rt=4","1,0,4,0,0,2,3,0,0,255,3:a=life;n=2;rt=4","1,0,0,0,0,2,3,0,0,255,3:i=80-20;rt=4","1,10,0,0,0,2,3,0,0,255,3:b=chain_helm_6;rt=4","1,0,4,0,0,2,3,0,0,255,3:a=no_such_line;rt=4","1,0,4,0,0,2,3,0,0,255,3:b=iron_ring;nb=1;all=1;rt=4"]){
    const rs=E.decode("BOFILTER:1,-1|"+c+"|1,0,0,0,0,0,0,0,0,255,3:rt=6").filter.rules;
    ok(E.matches(rs[0],rune)&&!G.ruleIssues(rs).some(x=>x.a===0&&(x.kind==="dead"||x.sev==="error"))&&!M.deadRules(rs).some(x=>x.i===0),"a working rune rule is not called dead: "+c); }
  ok(G.ruleIssues(E.decode("BOFILTER:1,-1|1,0,1,0,0,2,3,1,0,255").filter.rules).some(x=>x.kind==="dead"),"without a rune tier the same rule is still reported"); }
