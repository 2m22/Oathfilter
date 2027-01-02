/* Rule list ergonomics. Pure logic on top of the engine, no DOM:
   virtual sections (a view on the flat rule array, no extra rules), style themes (look of existing highlight rules)
   and "Test a drop" (which rule catches a hand-picked item, and why the others do not). */
import {goneIn} from "./patch-check.js";
import {AFF,BASE_BY_ID,LINEN,LINEMAP,NEVER_HIDDEN,RAR,UNIQUES,CHASE,defOf,idolLineId,matches,mlist,mrng,mval,LEVEL,tierLvl,baseInType,redInType,impossible,RIVEN_IDS} from "./filter-engine.js";
import {sectionKind} from "./section-kind.js";
import {autoAt,covers,partialOverlap,hidesTogether,newkeysAbove} from "./modules.js";
import {probeDrops,takenDrops,dropLabel} from "./rule-probe.js";

/* ---- sections ---- */
export const SECTION_NAMES={bases:"Bases & keeps",idols:"Idols",uniques:"Uniques & reds",gear:"Gear highlights",runes:"Dwarven Runes",ashen:"Ashen & Gnome-made",hide:"Hide & sell"};
const isHlAct=a=>a===2||a===3;
export {sectionKind};
/* Rule budget by kind (for the wizard and the build import): every rule counts once, so the groups always add up to the total.
   Gear = affix highlights, Idols = Idol rules without hides, Ashen = Ashen & Gnome-made block, Bases = keeps and base rules, Hide = every Hide / Sell / Salvage rule (Idol hides too),
   Other = uniques, reds and Dwarven Runes (only what falls outside the five main groups). Same reading as sectionKind, so the editor sections and this count never disagree. */
export const BUDGET_GROUPS=[["gear","Gear"],["idols","Idols"],["ashen","Ashen"],["bases","Bases"],["hide","Hide"],["other","Other"]];
export function ruleBudgetBreakdown(rules,max=200){
  const n={gear:0,idols:0,ashen:0,bases:0,hide:0,other:0};
  for(const r of rules){const k=sectionKind(r);n[k==="uniques"||k==="runes"?"other":k]++;}
  const total=rules.length;
  return{total,max,free:Math.max(0,max-total),over:Math.max(0,total-max),groups:BUDGET_GROUPS.map(([k,label])=>({k,label,n:n[k]}))};
}
/* one line for the UI: "Gear 18 · Idols 15 · ..." (groups with 0 are left out) */
export const budgetText=b=>b.groups.filter(g=>g.n).map(g=>g.label+" "+g.n).join(" · ");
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

/* ---- rows of the rule list ---- */
/* "Ashen bases 1/8" ... "8/8": rules that are split only because of the list limits. Neighbours with the same name before the n/m, the same action and state are shown as one group; the rules stay separate.
   Returns [{from,to,key,name}] for every group of two or more. */
const splitName=r=>{const m=/^(.*\S) (\d+)\/(\d+)$/.exec((r.name||"").trim());return m?{name:m[1],n:+m[2],of:+m[3]}:null;};
export function ruleGroups(rules){
  const out=[];
  for(let i=0;i<rules.length;){
    const a=splitName(rules[i]);let e=i;
    if(a)for(let p=a;e+1<rules.length;e++){const b=splitName(rules[e+1]),x=rules[i],y=rules[e+1];if(!b||b.name!==a.name||b.of!==a.of||b.n!==p.n+1||x.action!==y.action||!!x.on!==!!y.on||sectionKind(x)!==sectionKind(y))break;p=b;}
    if(e>i)out.push({from:i,to:e,key:a.name+"|"+a.of,name:a.name});
    i=e+1;
  }
  return out;
}
/* the lists of a rule: [{k, mode, ids}], mode "any" | "all" | "none" | "any N" */
export const ruleLists=r=>["a","b","rn","na"].map(k=>({k,ids:mlist(r,k),mode:k==="na"||(k==="b"&&mval(r,"nb")==="1")||(k==="rn"&&mval(r,"nr")==="1")?"none":k==="a"&&mval(r,"all")==="1"?"all":k==="a"&&mval(r,"an")?"any "+mval(r,"an"):"any"})).filter(x=>x.ids.length);
/* "maximum Life" for "+X to maximum Life"; texts that would read the same keep their full form */
export const cutLine=t=>t.replace(/^(\+X to|X% increased|\+?X% to)\s+/i,"").replace(/ \([^()]{30,}\)/g,"");
export function cutLines(l){const c=l.map(cutLine);return l.map((t,i)=>c.indexOf(c[i])===c.lastIndexOf(c[i])?c[i]:t);}
/* where a new rule goes: above the block of Hide / Sell rules that ends the filter, so it is not swallowed by them. A Hide for every item type counts first; without any Hide rule the new one goes to the end. */
export function newRuleIndex(rules){
  const hide=r=>!!r.on&&(r.action===0||r.action===4||r.action===5);
  let i=rules.findIndex(r=>hide(r)&&r.type===0&&!r.level&&!r.line&&!r.quality&&!r.count&&!(r.m||[]).length);
  if(i<0)for(i=rules.length-1;i>=0&&!hide(rules[i]);i--);
  if(i<0)return rules.length;
  while(i>0&&hide(rules[i-1]))i--;
  return i;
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
/* colour per section: one colour for every highlight rule of a section (Beam and sound stay as they are). The T1 Idol exception of the themes does not apply here: a chosen colour wins. */
export const SECTION_COLOUR_KINDS=["uniques","idols","gear","bases","runes","ashen"];
/* the colour every highlight rule of a section has: a colour id, -1 when they differ, null when the section has none */
export function sectionColour(rules,kind){
  const c=new Set(rules.filter(r=>isHlAct(r.action)&&sectionKind(r)===kind).map(r=>r.colour));
  return c.size===0?null:c.size===1?[...c][0]:-1;
}
export function applySectionColour(rules,kind,colour){
  let n=0;
  rules.forEach(r=>{if(isHlAct(r.action)&&sectionKind(r)===kind&&r.colour!==colour){r.colour=colour;n++;}});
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
const LB_CACHE=new Map();
/* the catalog never changes while the page is open, so this is built once per base; callers get their own array (the item builder sorts it) */
function baseAffixes(baseId){
  let r=LB_CACHE.get(baseId);if(r)return r;
  const b=BASE_BY_ID[baseId],list=!b?[]:AFF.filter(a=>!/_pen95_/.test(a.id)&&a.tags.some(t=>b.tags.includes(t))&&!a.ex.some(t=>b.tags.includes(t)))
    .map(a=>({id:a.id,label:LINEN[a.id]||LINEN[idolLineId(a.id)]||a.id,pre:a.type==="P"?1:2,tiers:a.n,group:a.group,minLevel:k=>tierLvl(a,k)}));
  r={list,byId:new Map(list.map(a=>[a.id,a]))};LB_CACHE.set(baseId,r);return r;
}
export const linesForBase=baseId=>baseAffixes(baseId).list.slice();
export const redsForBase=baseId=>UNIQUES.filter(u=>u.base&&u.base.id===baseId).map(u=>({id:u.id,name:u.name}));
/* spec: {base, rar:"N"|"M"|"R"|"U", lvl, lines:[{id,tier}], sockets, truesworn, core, runebase, red} */
export function testItem(s){
  const b=BASE_BY_ID[s.base];if(!b)return null;
  const rar=s.rar||"R",lvl=Math.max(1,Math.min(100,Math.round(+s.lvl)||1)),avail=baseAffixes(b.id).byId,mods=[];
  if(rar==="M"||rar==="R")(s.lines||[]).forEach(p=>{
    const a=avail.get(p.id);if(!a)return;
    /* tier 0 = a Riven T0 line: rare gear only; it counts as T1 as well */
    const t0=p.tier!==undefined&&+p.tier===0&&rar==="R"&&b.kind!=="idol"&&RIVEN_IDS.includes(a.id);
    mods.push({id:a.id,pre:a.pre,lineLabel:a.label,group:a.group,tier:Math.max(1,Math.min(a.tiers,+p.tier||1)),tiers:a.tiers,lines:LINEMAP[a.group]||[],...(t0?{t0:true}:{})});
  });
  const red=rar==="U"?(redsForBase(b.id).find(u=>u.id===s.red)||redsForBase(b.id)[0]):null;
  const sock=Math.max(0,Math.min(6,+s.sockets||0)),tw=!!s.truesworn&&rar!=="U";
  return{id:"testdrop",name:red?red.name:({N:"Normal",M:"Magic",R:"Rare",U:"Unique"})[rar]+" "+b.name,def:defOf(b.tags),baseId:b.id,redId:red?red.id:undefined,chase:!!red&&CHASE.has(red.name),
    kind:b.kind,sub:b.sub,rar,lvl,mods,core:b.variant==="ct"||!!s.core,sock,sockets4Plus:sock>=4,truesworn:tw,grade:tw?90:1,req:Math.max(1,Math.round(lvl*.8)),unsworn:false,runebase:rar==="N"&&(sock>0||!!s.runebase),label:""};
}
/* Why a rule does not catch an item. Each condition is checked alone through the engine's own matches(), so the two cannot drift apart. */
const MORE_GROUPS=[["named affixes",["a","all","an","t","n","k"]],["bases",["b","nb"]],["named reds",["rn","nr"]],["excluded affixes",["na"]],["sockets",["s"]],["item level",["i"]],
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
    if((r.line||r.quality||r.count)&&!alone({line:r.line,quality:r.quality,count:r.count}))add("affixes");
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

/* ---- rule check: four stages provable from the rules alone, then example drops (rule-probe.js) for what cannot be proven ----
   1 shadowed: a rule higher up catches every item a lower rule would (covers() from modules.js, conservative: when it cannot prove it, it says nothing)
   2 contradiction: two rules with the same conditions and opposite results (show vs. hide / sell)
   3 dead: a rule whose own conditions cannot be met (under the page's model; marked where the game was not checked)
   4 duplicates and the rule budget (MAX_RULES; a warning from 90 %)
   5 example drops: a Hide / Sell rule that takes drops a Show rule below would show; a Hide that does so to several rules gets one card ("blocks")
   Each issue: {kind, sev ("error" | "warn"), a (index of the rule it is about), b (other rule or -1), why, fix ("move" | "down" | "remove" | "off" | "")}.
   "move" puts rule a above rule b, "down" puts rule a below rule b. */
const HIDE_ACT=new Set([0,4,5]);
const actClass=a=>HIDE_ACT.has(a)?"hide":"show";
/* what a rule above that covers a lower one means for it; the row note in the editor and the rule check below use the same split:
   "same" (redundant), "opposite" (show against hide or sell) or "similar" (same kind of result, only the look or hide / sell differs) */
export const coverKind=(above,r)=>actClass(above.action)!==actClass(r.action)?"opposite":above.action===r.action&&(!(r.action===2||r.action===3)||above.colour===r.colour)?"same":"similar";
const sameRule=(x,y)=>x.type===y.type&&x.rarity===y.rarity&&x.level===y.level&&x.line===y.line&&x.quality===y.quality&&x.count===y.count&&JSON.stringify(x.m||[])===JSON.stringify(y.m||[]);
export function ruleIssues(rules,{maxRules=200}={}){
  const out=[],on=rules.map(r=>!!r.on);
  rules.forEach((r,i)=>{
    if(!on[i])return;
    /* 0: lists that name affixes, bases or reds the game data no longer has (patch-check.js). No fix button: the player decides. */
    const gone=goneIn(r);
    if(gone){const list=gone.names.slice(0,4).join(", ")+(gone.names.length>4?", …":"");
      out.push({kind:"gone",sev:gone.dead?"error":"warn",a:i,b:-1,why:gone.dead?"It never matches, because the game no longer has: "+list:"It still lists entries the game no longer has: "+list,fix:""});
      if(gone.dead)return;}
    /* 3: conditions that cannot be met inside one rule */
    if(!(+mval(r,"rt")>0)){ /* a rule with a rune tier matches runes by that tier alone, whatever else it asks for */
    const reds=mlist(r,"rn"),bases=mlist(r,"b");
    if(r.type===17&&r.rarity!==0){out.push({kind:"dead",sev:"error",a:i,b:-1,why:"Gems are only handled with Any rarity, so this rule never matches.",fix:"off"});return;}
    if(reds.length&&mval(r,"nr")!=="1"&&[1,2,3,4].includes(r.rarity)){out.push({kind:"dead",sev:"error",a:i,b:-1,why:"It names reds, but its rarity leaves out uniques, so it never matches.",fix:"off"});return;}
    if((mval(r,"nb")==="1"||mval(r,"nr")==="1")&&mval(r,"all")==="1"){out.push({kind:"dead",sev:"error",a:i,b:-1,why:"\"None of these\" cannot be combined with \"All of them\" (game rule).",fix:"off"});return;}
    if(impossible(r)){out.push({kind:"dead",sev:"error",a:i,b:-1,why:"It asks for more affixes than it names, or wants an affix it also excludes, so it never matches.",fix:"off"});return;}
    {const[il,ih]=mrng(r,"i"),[ql,qh]=mrng(r,"q"),L=LEVEL[r.level]||LEVEL[0];
      if(Math.max(il,L[0])>Math.min(ih||1e9,L[1])||(qh&&ql>qh)){out.push({kind:"dead",sev:"error",a:i,b:-1,why:"Its lowest level is above its highest level, so it never matches.",fix:"off"});return;}}
    if(bases.length&&mval(r,"nb")!=="1"&&r.type!==0&&bases.every(id=>BASE_BY_ID[id]&&!baseInType(r.type,id,0,0))){out.push({kind:"dead",sev:"error",a:i,b:-1,why:"None of its bases belongs to its item type, so it never matches.",fix:"off"});return;}
    if(reds.length&&mval(r,"nr")!=="1"&&r.type!==0&&reds.every(id=>UNIQUES.some(u=>u.id===id)&&!redInType(r.type,id,0,0))){out.push({kind:"dead",sev:"error",a:i,b:-1,why:"None of its reds is of its item type, so it never matches.",fix:"off"});return;}
    if(r.rarity===1&&(r.line||r.quality||r.count||mlist(r,"a").length||mval(r,"t")||mval(r,"n"))){out.push({kind:"dead",sev:"warn",a:i,b:-1,why:"Normal items have no affixes, so its affix conditions can never be met. (How the page reads it; not checked in the game.)",fix:"off"});return;}
    }
    /* 1, 2, 4: the first rule above that catches everything this one would */
    for(let j=0;j<i;j++){
      if(!on[j]||!covers(rules[j],r))continue;
      const A=rules[j],same=sameRule(A,r),opp=coverKind(A,r)==="opposite";
      if(same&&A.action===r.action&&A.colour===r.colour&&A.sound===r.sound)out.push({kind:"duplicate",sev:"warn",a:i,b:j,why:"Same conditions and the same result as rule #"+(j+1)+": it adds nothing.",fix:"remove"});
      else if(same&&opp)out.push({kind:"contradiction",sev:"error",a:i,b:j,why:"Same conditions as rule #"+(j+1)+", but the opposite result (show against hide or sell). The higher rule wins.",fix:"move"});
      else if(opp)out.push({kind:"shadow",sev:"error",a:i,b:j,why:"Rule #"+(j+1)+" above catches every item this rule would and decides it first with the opposite result, so this rule never decides. Move it above rule #"+(j+1)+" if it should win.",fix:"move"});
      /* removing is only offered when nothing would be lost: same result, same look, same sound. Otherwise the narrower rule is the one worth keeping. */
      else if(coverKind(A,r)==="same"&&A.sound===r.sound)out.push({kind:"shadow",sev:"warn",a:i,b:j,why:"Rule #"+(j+1)+" above already catches every item this rule would, with the same result. This rule never decides.",fix:"remove"});
      else out.push({kind:"shadow",sev:"warn",a:i,b:j,why:"Rule #"+(j+1)+" above catches every item this rule would, so its own look or action never applies. Move it above rule #"+(j+1)+" if it should win.",fix:"move"});
      return;
    }
    /* 1b: notes where the page cannot prove a shadow: a Show rule that a Hide above catches only in part, that several Hides above catch together, or that Hide rules with Patch 87 keys may catch (warn only; no one-click fix) */
    if(actClass(r.action)==="show"){
      const hides=[];for(let j=0;j<i;j++)if(on[j]&&actClass(rules[j].action)==="hide")hides.push(j);
      const tog=hidesTogether(hides.map(j=>rules[j]),r);
      if(tog.length>1){const ids=tog.map(h=>rules.indexOf(h)),nm=ids.map(j=>"#"+(j+1));out.push({kind:"combined",sev:"warn",a:i,b:ids[0],why:"Rules "+nm.slice(0,-1).join(", ")+" and "+nm[nm.length-1]+" above hide this rule's items between them (each only a part), so this rule never shows anything. Check that you want that.",fix:""});return;}
      const part=hides.find(j=>partialOverlap(rules[j],r));
      if(part!==undefined){out.push({kind:"partial",sev:"warn",a:i,b:part,why:"Rule #"+(part+1)+" above hides part of what this rule shows, so this rule only shows the rest. Move it above rule #"+(part+1)+" if the whole range should show.",fix:""});return;}
      const nk=hides.find(j=>newkeysAbove(rules[j],r));
      if(nk!==undefined)out.push({kind:"newkeys",sev:"warn",a:i,b:nk,why:"Rule #"+(nk+1)+" above uses none-of lists, Any N or All of them, so it may hide items this rule would show. Not checked in the game; test with the Drop Tester and move this rule above #"+(nk+1)+" if it should win.",fix:""});
    }
  });
  /* 5: example drops, and no button that makes loot less visible */
  const drops=dropCheck(rules,out);
  vetFixes(rules,out,drops);
  /* 4: budget */
  const n=rules.length;
  if(n>maxRules)out.push({kind:"budget",sev:"error",a:-1,b:-1,why:"The filter has "+n+" rules; the game takes "+maxRules+" and drops the rest.",fix:""});
  else if(n>=Math.ceil(maxRules*0.9))out.push({kind:"budget",sev:"warn",a:-1,b:-1,why:"The filter has "+n+" of "+maxRules+" rules. The game drops everything after rule "+maxRules+".",fix:""});
  return out;
}
/* Show / Highlight rules: they keep an item visible but give it less than a beam */
const WEAK=r=>r.action===1||r.action===2;
/* a beam rule whose drops a Show / Highlight rule above takes first: the beam never lights up for them */
function beamCheck(rules,out,drops){
  rules.forEach((r,i)=>{
    if(!r.on||r.action!==3||out.some(x=>x.a===i))return;
    let at=-1,eg=null;
    for(const d of drops){
      if(!d.m.includes(r))continue;
      const f=d.m.reduce((p,x)=>rules.indexOf(x)<rules.indexOf(p)?x:p),k=rules.indexOf(f);
      if(k<i&&WEAK(f)&&(at<0||k<at)){at=k;eg=d.it;}
    }
    if(at>=0)out.push({kind:"dimmed",sev:"warn",a:i,b:at,why:"Rule #"+(at+1)+" catches some of these items first, so they get no beam, for example "+dropLabel(eg)+". Move this rule above rule #"+(at+1)+".",fix:"move"});
  });
}
/* Where a module's rules go. autoAt() decides; where that would be the very top, the example drops pick the place that shows the most:
   below beam rules it would take drops from, above Hide and Sell rules. A tie goes to the higher place.
   split (Caster gear with "Hide"): the highlights are placed that way, the Hide rule goes to the bottom, so it cannot cover anything that is shown.
   Returns {rules, at, tail}. */
export function modulePlan(existing,incoming,pos,split){
  const tail=split?incoming.filter(r=>HIDE_ACT.has(r.action)):[],rules=split?incoming.filter(r=>!HIDE_ACT.has(r.action)):incoming;
  let at=autoAt(existing,rules,pos);
  if(at===0&&existing.length&&rules.some(r=>!HIDE_ACT.has(r.action))){
    const pos0=new Map(existing.map((r,i)=>[r,i])),gain=new Array(existing.length+1).fill(0);
    for(const d of probeDrops(existing.concat(rules),testItem,linesForBase)){
      const mine=rules.find(r=>d.m.includes(r));if(!mine)continue;
      let e=existing.length,was=null;
      for(const r of d.m){const i=pos0.get(r);if(i!==undefined&&i<e){e=i;was=r;}}
      if(!was)continue;
      for(let p=0;p<=existing.length;p++)gain[p]+=SEEN(p<=e?mine.action:was.action);
    }
    at=gain.indexOf(Math.max(...gain));
  }
  return {rules,at,tail};
}
/* hiding the low end of an item level range first and then showing the good rolls is the normal way to build a filter (the game's Very strict preset does it), so that is no finding */
const lowEndFirst=(h,s)=>!!h.level&&!(h.m||[]).length&&!h.line&&!h.quality&&!h.count&&!!(s.line||s.quality||s.count);
function dropCheck(rules,out){
  let drops=null;
  const first=rules.findIndex(r=>r.on&&HIDE_ACT.has(r.action));
  const taking=first>=0&&rules.slice(first).some(r=>r.on&&!HIDE_ACT.has(r.action));
  const weaker=rules.findIndex(r=>r.on&&WEAK(r));
  const beams=weaker>=0&&rules.slice(weaker).some(r=>r.on&&r.action===3);
  if(!taking&&!beams)return drops; /* nothing can be taken */
  drops=probeDrops(rules,testItem,linesForBase);const taken=takenDrops(rules,drops);
  /* per Hide rule: the Show rules it takes drops from, proven by the stages above or by an example */
  const by=new Map(),victims=h=>by.get(h)||by.set(h,new Map()).get(h);
  taken.forEach(t=>victims(rules.indexOf(t.h)).set(rules.indexOf(t.s),t.it));
  out.forEach(x=>{if(x.kind==="shadow"&&x.sev==="error"&&HIDE_ACT.has(rules[x.b].action)){const v=victims(x.b);if(!v.has(x.a))v.set(x.a,null);}});
  const pairs=new Set(taken.map(t=>rules.indexOf(t.h)+">"+rules.indexOf(t.s)));
  [...by.keys()].sort((a,b)=>a-b).forEach(h=>{
    const v=by.get(h),ids=[...v.keys()].sort((a,b)=>a-b),ex=[...v.values()].find(Boolean),eg=ex?", for example "+dropLabel(ex):"";
    if(ids.length>1){
      /* the other cards about this rule are only symptoms of where it stands (a Hide it covers would be offered for removal) */
      let proven=false;
      for(let k=out.length-1;k>=0;k--){const x=out[k];if(x.b===h&&["shadow","partial","newkeys"].includes(x.kind)){proven=proven||x.sev==="error";out.splice(k,1);}}
      /* down past the last rule it robs, and past the Hide rules it would otherwise leave with nothing to do */
      let to=ids[ids.length-1];
      for(let k=to+1;k<rules.length;k++)if(rules[k].on&&HIDE_ACT.has(rules[k].action)&&covers(rules[h],rules[k]))to=k;
      out.unshift({kind:"blocks",sev:proven?"error":"warn",a:h,b:to,why:"Rule #"+(h+1)+" takes drops that "+ids.length+" rules below would show"+eg+". Move it down, below rule #"+(to+1)+".",fix:"down"});
    }else if(pairs.has(h+">"+ids[0])&&!out.some(x=>x.a===ids[0])&&!lowEndFirst(rules[h],rules[ids[0]]))out.push({kind:"partial",sev:"warn",a:ids[0],b:h,why:"Rule #"+(h+1)+" above takes drops this rule would show"+eg+". Move this rule above rule #"+(h+1)+" if they should show.",fix:"move"});
  });
  beamCheck(rules,out,drops);
  /* try the moves that come from the example drops or from a guess before offering them: they have to free drops. A proven shadow or contradiction may move a Hide up on purpose. */
  const before=takenDrops(rules,drops).length;
  out.forEach(x=>{
    if(x.b<0||!(x.fix==="down"||x.kind==="partial"||x.kind==="newkeys"))return;
    const fix=x.fix||"move";
    x.fix=takenDrops(applyRuleFix(rules,{fix,a:x.a,b:x.b}),drops).length<before&&!(fix==="down"&&sinks(rules,x.a,x.b))?fix:"";
  });
  return drops;
}

/* how much of a drop the player gets to see under a rule: hidden < sold or salvaged < shown < highlighted < beam */
const SEEN=a=>a===3?4:a===2?3:a===1?2:a===4||a===5?1:0;
/* a Sell / Salvage rule that goes down past a Hide for the same rarity and item type would hand drops to that Hide: such a button is not offered */
const sinks=(rules,a,b)=>{const m=rules[a];return rules.slice(a+1,b+1).some(r=>r.on&&SEEN(r.action)<SEEN(m.action)&&(!r.type||!m.type||r.type===m.type)&&[...(RAR[r.rarity]||"")].some(c=>(RAR[m.rarity]||"").includes(c)));};
/* would putting rule a above rule b make some drop less visible than it is now? Tried on the example drops; uniques (not among them) are judged by the rules jumped over. */
function dims(rules,a,b,drops){
  const m=rules[a],over=rules.slice(b,a).filter(r=>r.on);
  if(over.some(r=>SEEN(r.action)>SEEN(m.action)&&/U/.test(RAR[r.rarity]||"")&&/U/.test(RAR[m.rarity]||"")&&(!r.type||!m.type||r.type===m.type)&&(mlist(r,"rn").length||r.rarity===5||mval(r,"r"))))return true;
  const next=applyRuleFix(rules,{fix:"move",a,b});
  const pos=new Map(next.map((r,i)=>[r,i])),was=new Map(rules.map((r,i)=>[r,i]));
  const first=(d,p)=>d.m.reduce((f,r)=>p.has(r)&&(!f||p.get(r)<p.get(f))?r:f,null);
  return drops.some(d=>d.m.includes(m)&&first(d,pos)===m&&first(d,was)!==m&&SEEN(m.action)<SEEN(first(d,was)?first(d,was).action:1));
}
/* A "move up" is only offered when it hides or dims nothing and leaves rule b something to do. Otherwise, for a rule that never decides anyway, switching it off is the safe fix: it changes no drop. */
function vetFixes(rules,out,drops){
  out.forEach(x=>{
    if(x.fix!=="move"||x.b<0)return;
    const A=rules[x.b],r=rules[x.a],dead=x.kind==="shadow"||x.kind==="contradiction";
    const lower=SEEN(r.action)<SEEN(A.action);
    /* the same items and no gain: moving would only swap which rule is useless, and the check would ask to swap them back */
    const swap=dead&&SEEN(r.action)===SEEN(A.action)&&covers(r,A);
    if(!lower&&!swap&&!dims(rules,x.a,x.b,drops||probeDrops(rules,testItem,linesForBase)))return;
    if(!dead){x.fix="";return;}
    x.fix="off";
    const n=x.b+1;
    x.why=HIDE_ACT.has(r.action)&&!HIDE_ACT.has(A.action)
      ?"Rule #"+n+" above catches every item this rule would and shows it, the opposite result, so this rule never decides. Switch it off, or give rule #"+n+" narrower conditions if some of these items should go."
      :"Rule #"+n+" above catches every item this rule would, so its own look or action never applies. Switch off whichever of the two you do not want.";
  });
}

/* the rule list after one fix; returns a new array (rules keep their objects) */
export function applyRuleFix(rules,issue){
  const out=rules.slice();
  if(issue.fix==="remove"&&issue.a>=0)out.splice(issue.a,1);
  else if(issue.fix==="off"&&issue.a>=0)out[issue.a]=Object.assign({},out[issue.a],{on:0});
  else if(issue.fix==="move"&&issue.a>issue.b&&issue.b>=0){const [r]=out.splice(issue.a,1);out.splice(issue.b,0,r);}
  else if(issue.fix==="down"&&issue.b>issue.a&&issue.a>=0){const [r]=out.splice(issue.a,1);out.splice(issue.b,0,r);}
  return out;
}
