/* Logic tests: rule list and Loot view: sections, groups, names, where a new rule goes. */
import {msetList,MAX_RULES,encode,decode,matches,genItem,newRule,GAME_PRESETS,T,LINEN,mlist as mlistT,easyGen,ezSane,mset,mval,GA_COLOUR,isGaRule,rulesIssues,BASES,ezPreset} from "../js/filter-engine.js";
import * as CFG from "../js/config.js";
import {ok,eq} from "./lib.mjs";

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
