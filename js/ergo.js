/* Rule list ergonomics. Pure logic on top of the engine, no DOM:
   virtual sections (a view on the flat rule array, no extra rules), style themes (look of existing highlight rules)
   and "Test a drop" (which rule catches a hand-picked item, and why the others do not). */
import {AFF,BASE_BY_ID,LINEN,LINEMAP,NEVER_HIDDEN,UNIQUES,CHASE,defOf,idolLineId,isGaRule,matches,mlist,mval,redIdOf,tierLvl} from "./filter-engine.js";

/* ---- sections ---- */
export const SECTION_NAMES={bases:"Bases & keeps",idols:"Idols",uniques:"Uniques & reds",gear:"Gear highlights",runes:"Dwarven Runes",ashen:"Rare Ashen & Gnome-made",hide:"Hide & sell"};
const isHlAct=a=>a===2||a===3;
export function sectionKind(r){
  if(isGaRule(r))return "ashen";
  if(r.type===14)return "idols";
  if(r.type===33)return "runes";
  if(r.action===0||r.action===4||r.action===5)return "hide";
  if(mlist(r,"rn").length||mval(r,"r"))return "uniques";
  if(isHlAct(r.action)&&(r.line||r.quality||r.count||mlist(r,"a").length||mval(r,"t")||mval(r,"n")))return "gear";
  return "bases";
}
/* consecutive rules of one kind form a section, so the headers never change the top-down order */
export function sectionsOf(rules){
  const out=[],seen={};
  rules.forEach((r,i)=>{
    const kind=sectionKind(r),on=r.on?1:0,last=out[out.length-1];
    if(last&&last.kind===kind){last.to=i;last.count++;last.active+=on;return;}
    seen[kind]=(seen[kind]||0)+1;
    out.push({kind,key:kind+"#"+seen[kind],from:i,to:i,count:1,active:on});
  });
  return out;
}

/* A dropped row goes before whatever is visibly below it: a rule ({rule:id}), a section header ({sec:key}, collapsed or not) or nothing (end).
   Returns a new array. */
export function moveRule(rules,movedId,next){
  const out=rules.slice(),from=out.findIndex(r=>r.id===movedId);if(from<0)return out;
  let target=null;
  if(next&&next.rule)target=out.find(r=>r.id===next.rule);
  else if(next&&next.sec){
    const s=sectionsOf(rules).find(x=>x.key===next.sec);if(!s)return out;
    target=rules.slice(s.from,s.to+1).find(r=>r.id!==movedId);
    if(!target)return out; /* the section holds only the moved rule: it stays */
  }
  const[m]=out.splice(from,1),at=target?out.indexOf(target):out.length;
  out.splice(at<0?from:at,0,m);
  return out;
}

/* ---- style themes ---- */
/* per section: [action (2 highlight, 3 beam), colour, sound (0 silent, 255 auto, 1-4)] */
export const THEMES=[
  {id:"beacon",name:"Beacon (beams and sounds)",look:{uniques:[3,5,1],idols:[3,7,3],gear:[3,4,1],bases:[2,1,255],runes:[2,1,255],ashen:[2,6,255]}},
  {id:"quiet",name:"Quiet (no beams, silent)",look:{uniques:[2,5,255],idols:[2,7,0],gear:[2,4,0],bases:[2,3,0],runes:[2,3,0],ashen:[2,6,0]}},
  {id:"sections",name:"Colour per section",look:{uniques:[3,5,3],idols:[2,2,2],gear:[3,0,1],bases:[2,1,0],runes:[2,7,0],ashen:[2,6,0]}}
];
export function themeLook(id,r){
  const th=THEMES.find(t=>t.id===id);
  if(!th||!isHlAct(r.action))return null;
  const l=th.look[sectionKind(r)];if(!l)return null;
  /* decided 29.11.2026: T1 Idols are always Blood */
  const t1Idol=r.type===14&&mval(r,"t")==="1";
  return{action:t1Idol?3:l[0],colour:t1Idol?5:l[1],sound:l[2]};
}
const differs=(r,l)=>r.action!==l.action||r.colour!==l.colour||r.sound!==l.sound;
/* the theme every highlight rule already follows, or "" */
export const activeTheme=rules=>{const hl=rules.filter(r=>isHlAct(r.action));const t=hl.length&&THEMES.find(x=>hl.every(r=>!differs(r,themeLook(x.id,r))));return t?t.id:"";};
/* changes the rules in place and returns how many changed */
export function applyTheme(rules,id){
  let n=0;
  rules.forEach(r=>{const l=themeLook(id,r);if(l&&differs(r,l)){Object.assign(r,l);n++;}});
  return n;
}
/* remembers the look of highlight rules the first time they are seen, so "Original" can bring it back. Keyed by the conditions, because rule ids change on Undo. */
const lookKey=r=>JSON.stringify([r.type,r.rarity,r.level,r.line,r.quality,r.count,r.m||[]]);
export function lookSnapshot(rules,map){
  rules.forEach(r=>{if(isHlAct(r.action)&&!map.has(lookKey(r)))map.set(lookKey(r),{action:r.action,colour:r.colour,sound:r.sound});});
  return map;
}
export function restoreLooks(rules,map){
  let n=0;
  rules.forEach(r=>{const l=map.get(lookKey(r));if(l&&isHlAct(r.action)&&differs(r,l)){Object.assign(r,l);n++;}});
  return n;
}

/* ---- test a drop ---- */
/* the affixes that can roll on a base, same tag rule as the random drops */
export function linesForBase(baseId){
  const b=BASE_BY_ID[baseId];if(!b)return[];
  return AFF.filter(a=>!/_pen95_/.test(a.id)&&a.tags.some(t=>b.tags.includes(t))&&!a.ex.some(t=>b.tags.includes(t)))
    .map(a=>({id:a.id,label:LINEN[a.id]||LINEN[idolLineId(a.id)]||a.id,pre:a.type==="P"?1:2,tiers:a.n,group:a.group,minLevel:k=>tierLvl(a,k)}));
}
export const redsForBase=baseId=>UNIQUES.filter(u=>u.base&&u.base.id===baseId).map(u=>({id:u.id||redIdOf(u.name),name:u.name}));
/* spec: {base, rar:"N"|"M"|"R"|"U", lvl, lines:[{id,tier}], sockets, truesworn, core, runebase, red} */
export function testItem(s){
  const b=BASE_BY_ID[s.base];if(!b)return null;
  const rar=s.rar||"R",lvl=Math.max(1,Math.min(100,Math.round(+s.lvl)||1)),avail=linesForBase(b.id),mods=[];
  if(rar==="M"||rar==="R")(s.lines||[]).forEach(p=>{
    const a=avail.find(x=>x.id===p.id);if(!a)return;
    mods.push({id:a.id,pre:a.pre,lineLabel:a.label,group:a.group,tier:Math.max(1,Math.min(a.tiers,+p.tier||1)),tiers:a.tiers,lines:LINEMAP[a.group]||[]});
  });
  const red=rar==="U"?(redsForBase(b.id).find(u=>u.id===s.red)||redsForBase(b.id)[0]):null;
  const sock=Math.max(0,Math.min(6,+s.sockets||0)),tw=!!s.truesworn&&rar!=="U";
  return{id:"testdrop",name:red?red.name:({N:"Normal",M:"Magic",R:"Rare",U:"Unique"})[rar]+" "+b.name,def:defOf(b.tags),baseId:b.id,redId:red?red.id:undefined,chase:!!red&&CHASE.has(red.name),
    kind:b.kind,sub:b.sub,rar,lvl,mods,core:b.variant==="ct"||!!s.core,sock,sockets4Plus:sock>=4,truesworn:tw,grade:tw?90:1,req:Math.max(1,Math.round(lvl*.8)),unsworn:false,runebase:rar==="N"&&!!s.runebase,label:""};
}
/* Why a rule does not catch an item. Each condition is checked alone through the engine's own matches(), so the two cannot drift apart. */
const MORE_GROUPS=[["named lines",["a","all","an","t","n","k"]],["bases",["b","nb"]],["named reds",["rn","nr"]],["excluded lines",["na"]],["sockets",["s"]],["item level",["i"]],
  ["required level",["q"]],["grade",["g","gx"]],["reds",["r"]],["unsworn",["u"]],["defence type",["d"]],["rune tier",["rt"]]];
export function ruleMisses(r,it){
  if(matches(r,it))return[];
  const neutral={on:1,type:it.kind==="idol"?14:it.kind==="rune"?33:0,rarity:0,level:0,line:0,action:1,colour:0,quality:0,count:0,sound:255,m:[],extra:[]};
  const alone=o=>matches(Object.assign({},neutral,o),it),out=[];
  const add=x=>{if(!out.includes(x))out.push(x);};
  if(!it.gem&&!it.rune){
    if(!alone({rarity:r.rarity}))add("rarity");
    if(!alone({type:r.type}))add("item type");
    if(!alone({level:r.level}))add("item level");
    if((r.line||r.quality||r.count)&&!alone({line:r.line,quality:r.quality,count:r.count}))add("affix lines");
    MORE_GROUPS.forEach(([name,keys])=>{const m=(r.m||[]).filter(p=>keys.includes(p[0]));if(m.length&&!alone({m}))add(name);});
  }
  if(!out.length)add("other conditions");
  return out;
}
export function testDrop(rules,it){
  let hit=-1;const offAbove=[],near=[];
  for(let i=0;i<rules.length;i++){
    const r=rules[i];
    if(matches(r,it)){if(!r.on){offAbove.push(i);continue;}hit=i;break;}
    if(r.on)near.push({i,misses:ruleMisses(r,it)});
  }
  if(hit<0){near.sort((a,b)=>a.misses.length-b.misses.length||a.i-b.i);}
  const r=rules[hit],guard=!!r&&(r.action===0||r.action===4||r.action===5)&&NEVER_HIDDEN(it);
  return{i:hit,v:r?(guard?1:r.action):1,guard,offAbove,near:hit<0?near.slice(0,5):[]};
}
