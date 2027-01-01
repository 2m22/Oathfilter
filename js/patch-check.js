/* Patch check: which ids in a rule's lists the game data no longer has, and what the last data update added.
   data/patch-new.json (tools/patch-new.mjs) keeps the names of removed ids and the new names. Nothing here changes a rule. */
import P from "../data/patch-new.json" with {type:"json"};
import {LINEN,BASE_BY_ID,REDN,cleanLineText} from "./catalog.js";
import {mlist,mval} from "./rule-format.js";

/* line ids of the game files before patch 132 -> the id the game uses now (the build import maps them on its own) */
export const OLD_ID={armour_local:"flat_armour",armour_local_small:"flat_armour",evasion_local:"flat_evasion",evasion_local_small:"flat_evasion",attack_speed_local:"attack_speed",crit_local:"crit_global",riven95_crit_local:"riven95_crit_global",ring_attack_speed:"attack_speed",ring_cast_speed:"cast_speed",gloves_cast_speed:"cast_speed",ring_mana_leech:"mana_leech",riven95_skill_level_bow:"riven95_skill_level"};
const KNOWN={a:id=>id in LINEN,na:id=>id in LINEN,b:id=>!!BASE_BY_ID[id],rn:id=>!!REDN[id]};
/* new lines can carry {n} for a number */
const text=t=>cleanLineText(t).replace(/\{n\}/g,"N");
const label=id=>{const n=P.gone[id]||P.gone[id.replace(/^riven95_/,"")],now=LINEN[OLD_ID[id]];
  if(!n&&!now)return id;
  const old=text(n||id);
  /* a renamed id often keeps its text: show both ids then, or the entry looks as if it was still there */
  return !now?old:old===now?old+" ("+id+" → "+OLD_ID[id]+")":old+" → "+now;};

/* null, or {names, dead}: the removed entries a rule still lists, and whether the rule can no longer match because of them */
export function goneIn(r){
  const names=[];let dead=false;
  for(const k of ["a","na","b","rn"]){
    const ids=mlist(r,k),gone=ids.filter(id=>!KNOWN[k](id));if(!gone.length)continue;
    gone.forEach(id=>{const l=label(id);if(!names.includes(l))names.push(l);});
    const left=ids.length-gone.length;
    if(k==="a"&&left<(mval(r,"all")==="1"?ids.length:Math.max(1,+mval(r,"an")||0,+mval(r,"n")||0)))dead=true;
    if((k==="b"&&mval(r,"nb")!=="1"||k==="rn"&&mval(r,"nr")!=="1")&&!left)dead=true;
  }
  return names.length?{names,dead}:null;
}
export const PATCH_NEW={patch:P.to,groups:[["Affixes",P.added.lines.map(text)],["Bases",P.added.bases],["Uniques",P.added.reds]].filter(g=>g[1].length)};
