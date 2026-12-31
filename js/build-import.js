/* Simulator build import (#buildz=): parse, sanitise and write a build's rules.
   Part of the filter engine (split from js/filter-engine.js, which re-exports everything as before). */
import {AFF,BASE_BY_ID,LINEN,REDN} from "./catalog.js";
import {BZ_FILL,BZ_ORDER,EZ_ARCH,bzEzRules,bzLab} from "./easy-core.js";
import {easyGen} from "./easy-gen.js";
import {EZ_PRESETS,ezPreset} from "./easy-state.js";
import {clip} from "./rule-format.js";
import {typeMatch} from "./rule-match.js";
function bzType(id){const b=BASE_BY_ID[id];if(!b)return 0;const t=BZ_ORDER.find(x=>typeMatch(x,b));return t||0;}
const BZ_MODES=[["leveling","Leveling"],["endgame","Endgame"],["uber","Uber Strict"]];
/* line ids of the game files before patch 132 (older builder exports) -> the id the game uses now */
const OLD_ID={armour_local:"flat_armour",armour_local_small:"flat_armour",evasion_local:"flat_evasion",evasion_local_small:"flat_evasion",attack_speed_local:"attack_speed",crit_local:"crit_global",riven95_crit_local:"riven95_crit_global",ring_attack_speed:"attack_speed",ring_cast_speed:"cast_speed",gloves_cast_speed:"cast_speed",ring_mana_leech:"mana_leech",riven95_skill_level_bow:"riven95_skill_level"};
function bzParse(bd){
  const notes=[],skip=new Set(),g=new Map(),u=new Set(),b=new Map();let items=0;
  const list=bd&&Array.isArray(bd.items)?bd.items:[];
  list.slice(0,40).forEach(it=>{
    if(!it||typeof it!=="object")return;items++;
    const un=typeof it.unique==="string"?it.unique:"";
    if(un){if(REDN[un])u.add(un);else skip.add(un);return;}
    const t=bzType(String(it.base||"")),af=Array.isArray(it.affixes)?it.affixes.slice(0,12):[];
    if(BASE_BY_ID[it.base]&&!/^(normal|magic)$/i.test(String(it.rarity))){if(!b.has(t))b.set(t,new Set());b.get(t).add(it.base);}
    af.forEach(a=>{const raw0=a&&typeof a.id==="string"?a.id:"",raw=OLD_ID[raw0]||raw0;if(!bzLab(raw)){if(raw)skip.add(raw);return;}
      const nr=raw.replace(/^riven95_/,""),id=LINEN[nr]?nr:raw,tr=Math.max(1,Math.min(8,Math.round(+a.tier)||1)),l=bzLab(id);
      if(!g.has(t))g.set(t,new Map());const m=g.get(t),o=m.get(l)||[id,9,0];o[1]=Math.min(o[1],tr);o[2]++;m.set(l,o);});});
  if(skip.size)notes.push("Left out, not known here ("+skip.size+"): "+[...skip].slice(0,6).join(", ")+(skip.size>6?", …":"")+".");
  const bld={n:clip(String(bd&&typeof bd.name==="string"?bd.name:"").replace(/[\u0000-\u001f]/g,""),40),ou:1,
    g:[...g.entries()].sort((x,y)=>x[0]-y[0]).map(([t,m])=>[t,[...m.values()].slice(0,24)]),u:[...u].slice(0,24),
    b:[...b.entries()].sort((x,y)=>x[0]-y[0]).map(([t,s])=>[t,[...s].slice(0,12)])};
  if(!bld.g.length&&bld.b.length)notes.push("The build has no rolled affixes, so only its Rare bases are highlighted (item level 82+).");
  return{bld:bld.g.length||bld.u.length||bld.b.length?bld:null,notes,items};}
/* Advanced import: the rules Easy Mode writes for this build and strictness. With hide: the whole Easy Mode filter of that strictness (keeps, Ashen block, hides); without: only the build's highlights. */
function bzRules(bd,o){
  const mode=o&&EZ_PRESETS[o.mode]?o.mode:"leveling",p=bzParse(bd),notes=p.notes.slice();
  if(!p.bld)return{rules:[],notes:notes.concat(p.items?["The build has no gear affixes or uniques to highlight."]:[]),items:p.items};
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
  /* spawn weight per line (the lowest of its affixes, Idol lines left out): a pill counts as rare when the average weight of its matched lines is under 50 (Mathies, 31.12.2026, #33) */
  const lw=new Map();AFF.forEach(x=>{const t=LINEN[x.id];if(!t||/^idol/i.test(x.id)||typeof x.w!=="number")return;lw.set(t,Math.min(lw.has(t)?lw.get(t):Infinity,x.w));});
  const holders=new Map();EZ_ARCH.forEach(a=>new Set(a.ids.map(i=>LINEN[i]).filter(Boolean)).forEach(l=>holders.set(l,(holders.get(l)||0)+1)));
  /* Bow / Projectile holds only lines other attack builds share too, so it is suggested only when the build wears a bow or a quiver */
  const sc=EZ_ARCH.filter(a=>a.k!=="res"&&(a.k!=="bow"||worn.has(18)||worn.has(34))).map(a=>{const ls=[...new Set(a.ids.map(i=>LINEN[i]).filter(l=>l&&lines.has(l)&&(holders.get(l)||1)<=3))],on=new Set();ls.forEach(l=>lines.get(l).on.forEach(x=>on.add(x)));
    const ws=ls.filter(l=>lw.has(l)).map(l=>lw.get(l)),avg=ws.length?ws.reduce((t,v)=>t+v,0)/ws.length:Infinity;
    return{k:a.k,n:a.n,lines:ls.length,on:on.size,score:Math.round(ls.reduce((t,l)=>t+lines.get(l).w,0)*10)/10,rare:avg<50,w:Math.round(avg)};}).filter(x=>x.lines>=2&&x.on>=2&&x.score>0).sort((a,b)=>b.score-a.score);
  const top=sc.length?sc[0].score:0;
  return sc.filter(x=>x.score>=top/2).slice(0,4).map(({k,n,score,rare,w})=>({k,n,score,rare,w}));}

export {bzType,BZ_MODES,bzParse,bzRules,bzPicks};
