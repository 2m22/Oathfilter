/* Logic tests: export plan: 200 rule gate and safe merges. */
import * as MOD from "../js/modules.js";
import {matches,genItem,newRule,mlist as mlistT,gaRules,BASES} from "../js/filter-engine.js";
import * as CFG from "../js/config.js";
import {ok,eq} from "./lib.mjs";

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
