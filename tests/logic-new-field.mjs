/* Logic tests: a filter field has to be known everywhere. Every MORE key (MORE_ORDER) and every item type (T.type) is walked through
   matching, words, rule check, filter code, rule editor, screenshot check and item builder. When the game adds a field:
   put it into MORE_ORDER or T.type, add an example below, and this file names each place that does not know it yet.
   Also fixed here: what Riven Lines and Rune bases mean in the game (Mathies, 02.01.2027). */
import {readFileSync} from "node:fs";
import {BASES,BASE_BY_ID,LINEN,T,MORE_ORDER,encode,decode,matches,newRule,typeMatch,UNIQUES} from "../js/filter-engine.js";
import {covers,TYPE_KIDS} from "../js/modules.js";
import {summary,condParts} from "../js/rule-text.js";
import {ruleMisses,testItem} from "../js/ergo.js";
import {dcParse,dcRule} from "../js/drop-check.js";
import {ok,eq} from "./lib.mjs";

const src=f=>readFileSync(new URL("../js/"+f,import.meta.url),"utf8");
const rule=(m,f)=>{const r=newRule({type:0,rarity:0,action:1,...f});r.m=m.map(p=>[...p]);return r;};
const mod=(id,tier,pre,o)=>({id,pre,lineLabel:LINEN[id],tier,tiers:8,lines:[],...o});
const gear=o=>({id:"x",name:"Item",def:1,baseId:"plate_chest_7",kind:"chest",sub:"",rar:"R",lvl:80,req:60,mods:[mod("life",1,1),mod("fire_res",2,2)],sock:0,sockets4Plus:false,grade:50,core:false,truesworn:false,runebase:false,unsworn:false,chase:false,gem:false,rune:false,...o});
const rune=t=>({id:"x",name:"Rune",rune:true,rtier:t,kind:"misc",rar:"X",lvl:1,mods:[],sub:""});
const two=[mod("life",1,1),mod("fire_res",1,2)],U=o=>gear({rar:"U",mods:[],...o});

/* ---- every MORE key: with = the keys it needs around it, yes / no = an item that passes and one that only this key keeps out ---- */
const RED=UNIQUES.find(u=>u.id&&u.base);
const KEYS={
  b:{v:"plate_chest_7",yes:gear(),no:gear({baseId:"plate_chest_2"})},
  a:{v:"life",yes:gear(),no:gear({mods:[mod("fire_res",1,2)]})},
  all:{v:"1",with:[["a","life+fire_res"]],yes:gear(),no:gear({mods:[mod("life",1,1)]})},
  an:{v:"2",with:[["a","life+fire_res+cold_res"]],yes:gear(),no:gear({mods:[mod("life",1,1)]})},
  na:{v:"life",yes:gear({mods:[mod("fire_res",1,2)]}),no:gear()},
  nb:{v:"1",with:[["b","plate_chest_7"]],yes:gear({baseId:"plate_chest_2"}),no:gear()},
  t:{v:"1",yes:gear(),no:gear({mods:[mod("life",2,1)]})},
  k:{v:"1",with:[["t","1"]],yes:gear(),no:gear({mods:[mod("fire_res",1,2)]})},
  n:{v:"2",yes:gear({mods:two}),no:gear({mods:two.slice(1)})},
  s:{v:"2",yes:gear({sock:2}),no:gear({sock:1})},
  d:{v:"1",yes:gear(),no:gear({def:2})},
  i:{v:"70-0",yes:gear(),no:gear({lvl:60})},
  q:{v:"50-0",yes:gear(),no:gear({req:40})},
  g:{v:"50",yes:gear(),no:gear({grade:49})},
  gx:{v:"50",yes:gear({grade:49}),no:gear()},
  r:{v:"1",yes:U({redId:RED.id}),no:gear()},
  nr:{v:"1",with:[["rn",RED.id]],yes:U({redId:"other"}),no:U({redId:RED.id})},
  rn:{v:RED.id,yes:U({redId:RED.id}),no:U({redId:"other"})},
  u:{v:"2",yes:gear({unsworn:true}),no:gear()},
  rt:{v:"3",yes:rune(3),no:rune(4),gear:gear()}
};
const editor=src("rule-edit-ui.js"),shot=src("drop-check.js"),WHERE=" (new field? see the top of tests/logic-new-field.mjs)";
/* keys with a name of their own in the code: has(r,"g","gx"), mval(r,"t"), mrng(r,"i"), {k:"a",…} */
const names=(text,k)=>new RegExp(`(?:\\br|\\bk|\\[|,)\\s*[:,]?\\s*"${k}"`).test(text);
MORE_ORDER.forEach(k=>{
  const c=KEYS[k];
  ok(c,`field "${k}" has an example in this file${WHERE}`);if(!c)return;
  const r=rule([...(c.with||[]),[k,c.v]]),bare=rule(c.with||[]);
  ok(matches(r,c.yes),`field "${k}": matching (js/rule-match.js) takes the item that fits`);
  ok(!matches(r,c.no),`field "${k}": matching (js/rule-match.js) leaves out the item that does not fit${WHERE}`);
  ok(summary(r)!==summary(bare),`field "${k}": the rule summary (js/rule-text.js) says it${WHERE}`);
  ok(condParts(rule([[k,c.v]])).length||["a","b","na","rn"].includes(k)||c.with,`field "${k}": the rule row (js/rule-text.js) says it${WHERE}`);
  ok(!covers(r,bare),`field "${k}": the rule check (covers, js/modules.js) does not take the stricter rule for a cover${WHERE}`);
  const miss=ruleMisses(r,c.gear||c.no);
  ok(miss.length&&!miss.includes("other conditions"),`field "${k}": "why not" (MORE_GROUPS, js/ergo.js) names it${WHERE}`);
  const code=encode({preset:-1,rules:[r]}),back=decode(code);
  eq(encode(back.filter),code,`field "${k}": the filter code comes back unchanged`);
  const bad=decode(code.replace(k+"="+c.v,k+"=%"));
  ok(bad.notes.length||["a","b","na","rn"].includes(k),`field "${k}": junk in a pasted code is reported (js/rule-format.js)${WHERE}`);
  ok(names(editor,k),`field "${k}": the rule editor (js/rule-edit-ui.js) has a control for it${WHERE}`);
  ok(names(shot,k),`field "${k}": the screenshot check (js/drop-check.js) reads it${WHERE}`);
});
Object.keys(KEYS).forEach(k=>ok(MORE_ORDER.includes(k),`example "${k}" belongs to a field that exists`));

/* ---- every item type ---- */
const FLAG={4:{rar:"N",runebase:true},13:{core:true},15:{sock:4,sockets4Plus:true},16:{truesworn:true}}; /* types that are a property, not a kind */
const samples=[...BASES,BASE_BY_ID.dwarven_rune].map(b=>({kind:b.kind,sub:b.sub||""})).filter((b,i,l)=>l.findIndex(x=>x.kind===b.kind&&x.sub===b.sub)===i);
const types=T.type.map(x=>x[0]),hits=t=>samples.map((s,i)=>typeMatch(t,{...s,...FLAG[t]})?i:-1).filter(i=>i>=0);
types.forEach(t=>{
  const n=T.type.find(x=>x[0]===t)[1];
  if(t!==17)ok(hits(t).length,`type ${t} (${n}): some base matches it (typeMatch, js/rule-match.js)${WHERE}`); /* gems have no base, logic-matching.mjs tests them */
  if(t)ok(summary(newRule({type:t})).includes(n),`type ${t} (${n}): the rule summary says it`);
});
/* covers() and typeMatch() must agree on which type holds which */
const kinds=types.filter(t=>t!==17&&!FLAG[t]);
kinds.forEach(a=>kinds.forEach(b=>{
  const A=hits(a),B=hits(b),inside=B.every(i=>A.includes(i)),says=covers(newRule({type:a}),newRule({type:b}));
  eq(says,inside,`type ${b} inside type ${a}: TYPE_KIDS (js/modules.js) and typeMatch (js/rule-match.js) agree${WHERE}`);
}));
Object.entries(TYPE_KIDS).forEach(([a,l])=>[+a,...l].forEach(t=>ok(types.includes(t),`TYPE_KIDS: type ${t} exists`)));

/* ---- Riven Lines (t=6): every item with a Riven line, whatever else is on it (Mathies, 02.01.2027: his statement about the game) ---- */
{
  const r=rule([["t","6"]]),riven=mod("life",1,1,{t0:true});
  [["R",[riven]],["R",[mod("fire_res",8,2),riven,mod("cold_res",5,2)]],["M",[riven]],["U",[riven]]].forEach(([rar,mods])=>ok(matches(r,gear({rar,mods})),`Riven Lines: ${rar} item with a Riven line among ${mods.length} matches`));
  ok(!matches(r,gear({mods:two})),"Riven Lines: T1 lines alone are no Riven line");
  ok(!matches(r,gear({rar:"N",mods:[]})),"Riven Lines: an item without affixes does not match");
  const built=testItem({base:"plate_chest_7",rar:"R",lvl:84,lines:[{id:"life",tier:1}]});
  ok(!matches(r,built),"Riven Lines: item builder, a T1 line is not Riven");
}
/* ---- Rune bases (type 4): white items with at least 1 socket (Mathies, 02.01.2027: his statement about the game) ---- */
{
  const r=newRule({type:4}),built=(rar,sockets)=>testItem({base:"plate_chest_7",rar,lvl:84,lines:[],sockets});
  [1,2,4,6].forEach(s=>ok(matches(r,built("N",s)),`Rune bases: item builder, a white item with ${s} socket(s) is one`));
  ok(!matches(r,built("N",0)),"Rune bases: item builder, a white item without sockets is none");
  ["M","R"].forEach(x=>ok(!matches(r,built(x,3)),`Rune bases: item builder, ${x} with sockets is none`));
  const tip=(rar,sock)=>dcParse(`${BASE_BY_ID.plate_chest_7.name}\n${rar} Body Armour\nItem Level: 84\n${sock}`);
  eq(dcRule(r,tip("Normal","Sockets: Empty - Empty")).s,"yes","Rune bases: screenshot, a white item with sockets is one");
  eq(dcRule(r,tip("Normal","")).s,"no","Rune bases: screenshot, a white item without sockets is none");
  eq(dcRule(r,tip("Magic","Sockets: Empty - Empty")).s,"no","Rune bases: screenshot, Magic with sockets is none");
}
