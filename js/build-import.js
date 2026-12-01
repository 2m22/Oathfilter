/* Simulator build import (#buildz=): parse, sanitise and write a build's rules.
   Part of the filter engine (split from js/filter-engine.js, which re-exports everything as before). */
import {BUILD_RULES,MAXL,NAME_MAX} from "./config.js";
import {BASE_BY_ID,LINEN,LINE_IDS,REDN} from "./catalog.js";
import {EZ_ARCH,LV_STEPS,coverSets,easyGen,ezThr} from "./easy-gen.js";
import {EZ_PRESETS,ezPreset} from "./easy-state.js";
import {mset,msetList,newRule} from "./rule-format.js";
import {typeMatch} from "./rule-match.js";

/* Simulator build link (#buildz=): worn gear of a build -> highlight rules. Only lifts, never hides. The build is an example, not a spec:
   tiers are ignored, a rule needs several wanted lines on one item (n=2 / 3), and attributes, resistances and regeneration count as filler, everything else is core.
   Per item type: "core" rule (Beam, <= 6 core lines, n=2) and a weaker "good" rule below it (core first, then filler, n=3).
   Leveling (default): both are written per item-level step (<20, <40, <60, <75, 75+) with one tier cap per step (best droppable tier at the step's lower item level + 1: none / T7 / T6 / T4 / T3), so the tier opens up from T8 to T1 while you level. The build's rare bases are highlighted from item level 82 (one rule, <= 12 bases). Uniques: one rule with the unique's id.
   Idols and Dwarven Runes are not part of the export. Unknown ids are skipped and listed in notes. */
const BZ_ORDER=[10,11,12,5,6,7,8,34,9,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,1];
function bzType(id){const b=BASE_BY_ID[id];if(!b)return 0;const t=BZ_ORDER.find(x=>typeMatch(x,b));return t||0;}
const BZ_TN={0:"Any gear",1:"Weapons",5:"Helms",6:"Body armour",7:"Gloves",8:"Boots",9:"Shields/foci",10:"Rings",11:"Amulets",12:"Belts",34:"Quivers"};
const BZ_MODES=[["leveling","Leveling"],["endgame","Endgame"],["uber","Uber Strict"]];
/* tier cap (T{n} or better, 0 = none) of one line at item level lo: the line's own tier curve (best droppable tier + keep-1), and in the last step never looser than the tier the build has on it (+keep-1) */
/* ---- simulator build (#buildz=): the build's gear lines per item type, kept in the Easy Mode state (s.bld) and written by easyGen ----
   Stored: the source line id (riven95_ prefix removed), the best tier the build wears on that item type and how often it appears. Names are looked up when the rules are written, so after a game patch only the lines the data no longer knows drop out (with a note). */
const BZ_FILL=/\b(strength|dexterity|intelligence|attributes?|resistances?|regenerat)/i; /* filler: attributes, resistances, regeneration are on almost every Rare, so they never count as build lines (the max resistances have their own rule) */
const bzLab=raw=>LINEN[raw]||LINEN[String(raw).replace(/^riven95_/,"")];
const BZ_TYPES=new Set(BZ_ORDER.concat([0]));
function bzParse(bd){
  const notes=[],skip=new Set(),g=new Map(),u=new Set(),b=new Map();let items=0;
  const list=bd&&Array.isArray(bd.items)?bd.items:[];
  list.slice(0,40).forEach(it=>{
    if(!it||typeof it!=="object")return;items++;
    const un=typeof it.unique==="string"?it.unique:"";
    if(un){if(REDN[un])u.add(un);else skip.add(un);return;}
    const t=bzType(String(it.base||"")),af=Array.isArray(it.affixes)?it.affixes.slice(0,12):[];
    if(BASE_BY_ID[it.base]&&!/^(normal|magic)$/i.test(String(it.rarity))){if(!b.has(t))b.set(t,new Set());b.get(t).add(it.base);}
    af.forEach(a=>{const raw=a&&typeof a.id==="string"?a.id:"";if(!bzLab(raw)){if(raw)skip.add(raw);return;}
      const nr=raw.replace(/^riven95_/,""),id=LINEN[nr]?nr:raw,tr=Math.max(1,Math.min(8,Math.round(+a.tier)||1)),l=bzLab(id);
      if(!g.has(t))g.set(t,new Map());const m=g.get(t),o=m.get(l)||[id,9,0];o[1]=Math.min(o[1],tr);o[2]++;m.set(l,o);});});
  if(skip.size)notes.push("Left out, not known here ("+skip.size+"): "+[...skip].slice(0,6).join(", ")+(skip.size>6?", …":"")+".");
  const bld={n:String(bd&&typeof bd.name==="string"?bd.name:"").replace(/[\u0000-\u001f]/g,"").slice(0,40),ou:1,
    g:[...g.entries()].sort((x,y)=>x[0]-y[0]).map(([t,m])=>[t,[...m.values()].slice(0,24)]),u:[...u].slice(0,24),
    b:[...b.entries()].sort((x,y)=>x[0]-y[0]).map(([t,s])=>[t,[...s].slice(0,12)])};
  if(!bld.g.length&&bld.b.length)notes.push("The build has no rolled lines, so only its Rare bases are highlighted (item level 82+).");
  return{bld:bld.g.length||bld.u.length||bld.b.length?bld:null,notes,items};}
function bzSane(o){
  if(!o||typeof o!=="object"||!Array.isArray(o.g))return null;
  const str=v=>typeof v==="string"?v.slice(0,64):"",n=(v,lo,hi)=>Math.max(lo,Math.min(hi,Math.round(+v)||lo));
  const g=o.g.slice(0,16).filter(x=>Array.isArray(x)&&BZ_TYPES.has(+x[0])&&Array.isArray(x[1])).map(x=>[+x[0],x[1].slice(0,24).filter(l=>Array.isArray(l)&&typeof l[0]==="string"&&l[0]).map(l=>[str(l[0]),n(l[1],1,8),n(l[2],1,99)])]).filter(x=>x[1].length);
  const u=Array.isArray(o.u)?o.u.slice(0,24).filter(x=>typeof x==="string"&&x).map(str):[];
  const b=Array.isArray(o.b)?o.b.slice(0,16).filter(x=>Array.isArray(x)&&BZ_TYPES.has(+x[0])&&Array.isArray(x[1])).map(x=>[+x[0],x[1].slice(0,12).filter(i=>typeof i==="string"&&i).map(str)]):[];
  if(!g.length&&!u.length&&!b.length)return null;
  return{n:str(o.n).replace(/[\u0000-\u001f]/g,"").slice(0,40),ou:o.ou===0?0:1,g,u,b};}
/* The build's rules: per item type, and every line keeps its own tier limit. A rule has one tier limit and counts its lines (n) only inside itself, so per item type there is one rule for each tier limit the type's lines use, listing every line whose own limit is at least that loose (a tier ladder). That way a match never takes a line below its own limit. Two lines are needed (one when the type has a single build line).
   Limits: Leveling = the Easy Mode steps (best tier that drops at the step's lower item level + keep), the build's tier is not used. Endgame = the preset limit, loosened to the build's tier on that item type (+ keep) where the build wears a worse tier. Uber Strict (keep 1) = the preset limit only.
   Skill levels (with Leveling) and the max resistances are left out: they have rules of their own. */
/* the build's rules: pair cover where it stays within the budget (BUILD_RULES), otherwise chunking only */
function bzEzRules(bld,s){const a=bzEzRulesOnce(bld,s,true);return a.typed<=BUILD_RULES?a:bzEzRulesOnce(bld,s,false);}
function bzEzRulesOnce(bld,s,cover){
  const R=[],notes=[],gone=new Set();let typed=0;
  if(!bld)return{rules:R,notes,typed};
  const mk=(o,name,fn)=>{const r=newRule(o);r.name=name.slice(0,NAME_MAX);if(fn)fn(r);R.push(r);return r;};
  const tn=t=>BZ_TN[t]||"Weapons",act=s.hl?2:1,rar=s.hm?4:0;
  const own=new Set(["max_fire_res91","max_cold_res91","max_lightning_res91","max_poison_res91"].concat(s.lv?["skill_level"]:[]).map(i=>LINEN[i]).filter(Boolean));
  const us=bld.u.filter(i=>REDN[i]);bld.u.filter(i=>!REDN[i]).forEach(i=>gone.add(i));
  if(bld.ou!==0)for(let i=0;i<us.length;i+=MAXL.rn)mk({type:0,rarity:0,action:3,colour:4},"Build uniques",r=>msetList(r,"rn",us.slice(i,i+MAXL.rn)));
  const coreOf=new Map();
  bld.g.forEach(([t,ls])=>{
    const L=[],seen=new Set();
    ls.forEach(([sid,tier,c])=>{const l=bzLab(sid);if(!l){gone.add(sid);return;}if(seen.has(l)||own.has(l)||BZ_FILL.test(l))return;seen.add(l);L.push({id:(LINE_IDS[l]||[])[0]||sid,tier,c});});
    L.sort((a,b)=>b.c-a.c||a.tier-b.tier);coreOf.set(t,L.map(x=>x.id));
    if(!L.length)return;
    const cap=(x,lo)=>{let v=ezThr(x.id,lo,s.tk)||99;if(!s.lv){const tc=Math.min(8,x.tier+s.tk-1);if(v===99)v=tc;else if(s.tk>1)v=Math.max(v,tc);}return v;}; /* untiered lines (Skill levels, for example) take the build tier outside Leveling; Leveling keeps its own steps (spec 4.8) */
    const need=L.length>1?2:1;
    /* a rung holds the lines whose own cap is at most the rung's tier. Two ways to write a rung as rules of at most 6 lines:
       chunk (cut in order, as before) and cover (every two lines share a rule, see coverSets). Cover is taken for this item type only when it costs at most 2 rules more than chunk, so dense builds stay within the rule limit. */
    const ladderChunk=caps=>{const out=[];[...new Set(caps)].sort((a,b)=>a-b).forEach(c=>{const ids=L.filter((x,i)=>c===99?caps[i]===99:caps[i]<=c).map(x=>x.id);
      for(let i=0;i<ids.length;i+=MAXL.a){const p=ids.slice(i,i+MAXL.a);if(p.length>=need)out.push({t:c===99?0:c,p});}});return out;};
    const ladderCover=caps=>{const out=[],tg=[],un=[];L.forEach((x,i)=>(caps[i]===99?un:tg).push({id:x.id,c:caps[i]}));
      coverSets(tg).forEach(q=>{if(q.p.length>=need)out.push({t:q.t,p:q.p});});
      coverSets(un).forEach(q=>{if(q.p.length>=need)out.push({t:0,p:q.p});});return out;};
    const ladder=caps=>{if(!cover)return ladderChunk(caps);const c=ladderCover(caps),h=ladderChunk(caps);return c.length<=h.length*1.6+2?c:h;};
    const write=(sp,lv,sn)=>{sp.forEach((q,i)=>{const same=sp.filter(z=>z.t===q.t);
      mk({type:t,rarity:rar,action:act,colour:4,level:lv},"Build "+tn(t)+(q.t?" T"+q.t:"")+(sn?" "+sn:"")+(same.length>1?" "+(same.indexOf(q)+1):""),r=>{if(q.t)mset(r,"t",String(q.t));msetList(r,"a",q.p);mset(r,"n",String(need));});});typed+=sp.length;};
    if(!s.lv){write(ladder(L.map(x=>cap(x,s.rl))),0,"");return;}
    /* Leveling: the nested steps <20 ⊂ <40 ⊂ <60 ⊂ <75 are written only where their limits differ from the next wider step; when <75 and 75+ have the same limits, one rule set without a level covers both */
    const st=LV_STEPS.map(z=>ladder(L.map(x=>cap(x,z.lo)))),sg=st.map(x=>JSON.stringify(x));
    [0,1,2].forEach(k=>{if(sg[k]!==sg[k+1])write(st[k],LV_STEPS[k].lv,LV_STEPS[k].n);});
    if(sg[3]===sg[4])write(st[4],0,"");else{write(st[3],4,"<75");write(st[4],6,"75+");}
  });
  /* the build's Rare bases from item level 82 (Beam); Endgame and Uber Strict only with at least one build line of that item type.
     A build without any rolled lines (the simulator can export bases only) gets its bases without a line condition in every strictness. */
  const lines=[...coreOf.values()].some(x=>x.length);
  bld.b.forEach(([t,bl])=>{const ok=bl.filter(i=>BASE_BY_ID[i]),a=(coreOf.get(t)||[]).slice(0,MAXL.a);bl.filter(i=>!BASE_BY_ID[i]).forEach(i=>gone.add(i));
    if(!ok.length||lines&&!s.lv&&!a.length)return;
    for(let i=0;i<ok.length;i+=MAXL.b)mk({type:t,rarity:4,level:7,action:3,colour:4},"Build bases "+tn(t)+" 82+",r=>{msetList(r,"b",ok.slice(i,i+MAXL.b));if(lines&&!s.lv){msetList(r,"a",a);mset(r,"n","1");}});});
  if(gone.size)notes.push("Build lines or items this game data does not know were left out ("+gone.size+"): "+[...gone].slice(0,6).join(", ")+(gone.size>6?", …":"")+".");
  return{rules:R,notes,typed};}
/* Advanced import: the rules Easy Mode writes for this build and strictness. With hide: the whole Easy Mode filter of that strictness (keeps, Ashen block, hides); without: only the build's highlights. */
function bzRules(bd,o){
  const mode=o&&EZ_PRESETS[o.mode]?o.mode:"leveling",p=bzParse(bd),notes=p.notes.slice();
  if(!p.bld)return{rules:[],notes:notes.concat(p.items?["The build has no gear lines or uniques to highlight."]:[]),items:p.items};
  const s=ezPreset(mode,{arch:{},bld:p.bld});let rules;
  if(o&&o.hide){const g=easyGen(s);rules=g.rules;g.notes.forEach(x=>{if(!notes.includes(x))notes.push(x);});}
  else{const z=bzEzRules(s.bld,s);rules=z.rules;notes.push(...z.notes);}
  return{rules,notes,items:p.items};}
/* Easy Mode: which Build focus pills fit a simulator build (they are an optional extra; the build's own rules come from bzEzRules).
   A line counts only when at most 3 pills hold its text (generic lines such as added physical damage say little), weighted by its tier (T1 1, T2 0.8, T3 0.5, worse 0.25).
   A pill needs at least 2 such lines on at least 2 gear pieces and a score of at least half the best pill. Attributes, resistances and regeneration never count, Resists is never suggested. Best 4. */
function bzPicks(bd){
  const lines=new Map(),worn=new Set();
  (bd&&Array.isArray(bd.items)?bd.items:[]).slice(0,40).forEach(it=>{if(it&&typeof it==="object")worn.add(bzType(String(it.base||"")));});
  (bd&&Array.isArray(bd.items)?bd.items:[]).slice(0,40).forEach((it,ix)=>{if(!it||typeof it!=="object"||typeof it.unique==="string"&&it.unique)return;
    (Array.isArray(it.affixes)?it.affixes:[]).slice(0,12).forEach(a=>{const l=bzLab(a&&typeof a.id==="string"?a.id:"");if(!l||BZ_FILL.test(l))return;
      const tr=Math.max(1,Math.min(8,Math.round(+a.tier)||1)),w=tr===1?1:tr===2?.8:tr===3?.5:.25,o=lines.get(l)||{w:0,on:new Set()};o.w+=w;o.on.add(ix);lines.set(l,o);});});
  const holders=new Map();EZ_ARCH.forEach(a=>new Set(a.ids.map(i=>LINEN[i]).filter(Boolean)).forEach(l=>holders.set(l,(holders.get(l)||0)+1)));
  /* Bow / Projectile holds only lines other attack builds share too, so it is suggested only when the build wears a bow or a quiver */
  const sc=EZ_ARCH.filter(a=>a.k!=="res"&&(a.k!=="bow"||worn.has(18)||worn.has(34))).map(a=>{const ls=[...new Set(a.ids.map(i=>LINEN[i]).filter(l=>l&&lines.has(l)&&(holders.get(l)||1)<=3))],on=new Set();ls.forEach(l=>lines.get(l).on.forEach(x=>on.add(x)));
    return{k:a.k,n:a.n,lines:ls.length,on:on.size,score:Math.round(ls.reduce((t,l)=>t+lines.get(l).w,0)*10)/10};}).filter(x=>x.lines>=2&&x.on>=2&&x.score>0).sort((a,b)=>b.score-a.score);
  const top=sc.length?sc[0].score:0;
  return sc.filter(x=>x.score>=top/2).slice(0,4).map(({k,n,score})=>({k,n,score}));}

export {BZ_ORDER,bzType,BZ_TN,BZ_MODES,BZ_FILL,bzLab,BZ_TYPES,bzParse,bzSane,bzEzRules,bzEzRulesOnce,bzRules,bzPicks};
