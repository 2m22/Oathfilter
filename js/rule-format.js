/* BOFILTER rule format: field values, MORE keys, rule helpers, encode and decode, shared copy texts.
   Part of the filter engine (split from js/filter-engine.js, which re-exports everything as before). */
import {LOAD_RULES,MAXL,MAX_RULES} from "./config.js";
import {LIMITS,LIST_LIMITS,fill} from "./texts.js";
import {COLL} from "./catalog.js";
/* BOFILTER format: Broken Oath developer file loot_filter.md (build 73) and the community Broken Oath Builder. */
/* Easy Mode keeps one set of rules per pick. Only when that would pass this many rules do picks of the same colour share rules, and as a last step all picks share one list (see easyGen). Same as the game's limit of 200 rules since Patch 87. */
const EASY_PACK_LIMIT=MAX_RULES;
/* Shared copy: one wording for messages that appear in several places */
const COPY={
 salvage:"Salvage (action 5) comes from a game export. What exactly it salvages and which items it works on is not confirmed. The Drop Tester treats Salvage like Sell: the item is not shown and counts as Sell.",
 sell:"Sell hides the item like Hide and turns gear into gold. Dwarven Runes give no gold. A gem under a Gems Sell rule is sold when it lands. The Drop Tester counts it as Sell.",
 never:"Uniques, runes, the Cube, currency, gold and flasks always stay visible, even when a Hide rule matches. Gems show unless a Gems rule hides or sells them.",
 undo:"Undo (Ctrl+Z) brings it back.",
 limit:"The game takes "+MAX_RULES+" rules.",
 blocked:"Copy is blocked here.",
 storage:"Could not save in this browser (private mode or storage full).",
 unknown:"Fields this page does not know are kept as they are.",
 over:n=>"Too many rules: "+n+" / "+MAX_RULES+". Uncheck some options."
};
/* Help popovers: every ? button carries data-help=<key>. Opens on hover, focus and click/tap (click keeps it open). */
const T={
 type:[[0,"Any gear"],[1,"Weapons"],[2,"Armour"],[3,"Jewellery"],[4,"Rune bases"],[5,"Helms"],[6,"Body armour"],[7,"Gloves"],[8,"Boots"],[9,"Shields, foci & quivers"],[10,"Rings"],[11,"Amulets"],[12,"Belts"],[13,"Core-touched"],[14,"Idols"],[15,"4+ sockets"],[16,"Truesworn"],[17,"Gems"],[18,"Bows"],[19,"Claws"],[20,"Daggers"],[21,"Dual blades"],[22,"Fist weapons"],[23,"2H swords"],[24,"2H axes"],[25,"2H maces"],[26,"Mace and shield"],[27,"1H axes"],[28,"1H maces"],[29,"1H swords"],[30,"Scythes"],[31,"Staves"],[32,"Wands"],[33,"Dwarven Runes"],[34,"Quivers"]],
 rarity:[[0,"Any rarity"],[1,"Normal"],[2,"Magic"],[3,"Normal and magic"],[4,"Rare"],[5,"Rare and unique"]],
 level:[[0,"Any level"],[1,"Below 20"],[2,"Below 40"],[3,"Below 60"],[4,"Below 75"],[5,"60 and up"],[6,"75 and up"],[7,"82 and up"]],
 line:[[0,"Any affix"],[1,"Life"],[2,"Resistance"],[3,"Minion"],[4,"Move speed"],[5,"+Skill levels"],[6,"Spell"],[7,"Critical"],[8,"Attack speed"],[9,"Cast speed"],[10,"Mana"],[11,"Fire damage"],[12,"Cold damage"],[13,"Lightning damage"],[14,"Physical damage"],[15,"Poison and ignite"],[16,"Fire res"],[17,"Cold res"],[18,"Lightning res"],[19,"Poison res"],[20,"Attributes"],[21,"Defence"],[22,"Leech and recovery"],[23,"Area"],[24,"Bleed and DoT"],[25,"Curses"],[26,"Cooldown recovery"],[27,"Vow effect"]] /* 27 = Vow effect: confirmed in game (import of ...1,0,1,0,27,0,... shows "Vow effect" in HAS A LINE, 22.11.2026) */,
 quality:[[0,"Any roll"],[1,"Good roll"],[2,"Top roll"]],
 count:[[0,"1+ affixes"],[1,"2+ affixes"],[2,"3+ affixes"]],
 action:[[0,"Hide"],[1,"Show"],[2,"Highlight"],[3,"Highlight + beam"],[4,"Sell"],[5,"Salvage"]],
 sound:[[255,"Auto (game default)"],[0,"Silent"],[1,"Chime"],[2,"Soft"],[3,"Jewel"],[4,"Wind"]]
};
const COLOURS=[[0,"Ember","#e8901c"],[1,"Jade","#4deb85"],[2,"Frost","#5cc7ff"],[3,"Bone","#fff2d6"],[4,"Gold","#ff990d"],[5,"Blood","#ea6258"],[6,"Ash","#9a9a9a"],[7,"White","#ffffff"]];
/* one colour per meaning in everything the page generates (Mathies, 01.01.2027: no highlighted item in yellow): top finds Jade, picks and build Frost, bases Bone, uniques and reds Blood, Ashen / Gnome-made Ash, Core-touched White */
const CLR={top:1,pick:2,base:3,unique:5,ashen:6,core:7};
const FIELDS=["on","type","rarity","level","line","action","colour","quality","count","sound"];
const NEW_RULE={name:"",on:1,type:0,rarity:0,level:0,line:0,action:1,colour:0,quality:0,count:0,sound:255};
/* name lists are alphabetical (numbers natural, a leading + ignored); "Any ..." stays first. Scales with a real order (rarity, levels, tiers, roll quality, lines, sockets, grades) keep it. */
const ALPHA=(a,b)=>COLL.compare(String(a[1]).replace(/^[+\s]+/,""),String(b[1]).replace(/^[+\s]+/,""))||COLL.compare(String(a[1]),String(b[1]));
const alphaKeep=a=>{const h=a.shift();a.sort(ALPHA);a.unshift(h);};
alphaKeep(T.type);alphaKeep(T.line);T.sound.sort(ALPHA);COLOURS.sort(ALPHA);
const nameOf=(k,v)=>{const x=T[k].find(o=>o[0]===v);return x?x[1]:"value "+v;};
const colOf=v=>(COLOURS.find(c=>c[0]===v)||COLOURS.find(c=>c[0]===0));
const uid=()=>Math.random().toString(36).slice(2,9);
const newRule=o=>Object.assign({extra:[],m:[]},NEW_RULE,o||{});
/* MORE options: the part after the ten fields, written as ,3:key=value;key=value (3 = filter version 3). Several entries in one field are joined with + */
/* key order as the game writes it. Seen in exports (22.11.2026): b a t k n s d i q g gx r rn u (one string with all of them), b s rt, a an na t k n d, b a na nb rn, a na rn, b a nb, nr rn, an rn, a all. Guessed: where all, an, na, nb and nr sit among each other, and rt after u. Readers use the key name. */
const MORE_ORDER=["b","a","all","an","na","nb","t","k","n","s","d","i","q","g","gx","r","nr","rn","u","rt"];
/* DATA_BUILD, MAXL (Patch 87 list limits) and BUILD_RULES come from config.js */
const parseMore=s=>s.split(";").filter(x=>x!=="").map(seg=>{const i=seg.indexOf("=");return i<0?[seg,null]:[seg.slice(0,i),seg.slice(i+1)];});
const moreStr=r=>r.m&&r.m.length?",3:"+r.m.map(p=>p[1]===null?p[0]:p[0]+"="+p[1]).join(";"):"";
const mval=(r,k)=>{const p=(r.m||[]).find(x=>x[0]===k);return p&&p[1]!==null?p[1]:"";};
function mset(r,k,v){
  const i=r.m.findIndex(x=>x[0]===k);
  if(v===""||v==null){if(i>=0)r.m.splice(i,1);return;}
  if(i>=0){r.m[i][1]=String(v);return;}
  const rank=x=>{const j=MORE_ORDER.indexOf(x);return j<0?99:j;};
  let at=r.m.findIndex(x=>rank(x[0])>rank(k));if(at<0)at=r.m.length;
  r.m.splice(at,0,[k,String(v)]);
}
const mrng=(r,k)=>{const m=mval(r,k).match(/^(\d+)-(\d+)$/);return m?[+m[1],+m[2]]:[0,0];};
const msetRng=(r,k,lo,hi)=>mset(r,k,lo||hi?lo+"-"+hi:"");
/* the game writes some ids with a capital (Life, Mana, Area, Bow_1) even when they were entered in lower case; all ids in the data are lower case, so lists are read lower-cased (the stored code text stays as it was) */
const mlist=(r,k)=>mval(r,k)?mval(r,k).split("+").filter(Boolean).map(x=>x.toLowerCase()):[];
const msetList=(r,k,a)=>mset(r,k,a.join("+"));
/* "Any N of them" belongs to named lines only (the game test and chip steps use lines: any -> any 2 -> ... -> all; an exported 6 lines gave an=2..5 and all=1, never an=6). Keep an between 2 and (lines - 1); with fewer than 3 lines there is no Any N. */
function fixAn(r){const n=mlist(r,"a").length,an=+mval(r,"an")||0;if(!an)return;if(n<3)mset(r,"an","");else if(an>=n)mset(r,"an",n-1);}
const hasRaw=r=>(r.m||[]).some(p=>p[1]===null||!MORE_ORDER.includes(p[0]));
/* the game does not allow "none of these" bases or reds together with All / Any N of the lines (decode already warns about it); Any N belongs to named lines only, never to bases or reds. Compilers must never produce such a rule. */
const ruleClash=r=>(mval(r,"nb")==="1"||mval(r,"nr")==="1")&&(mval(r,"all")==="1"||!!mval(r,"an"));
const anOnBasesOrReds=r=>!!mval(r,"an")&&!mlist(r,"a").length&&(mlist(r,"b").length>0||mlist(r,"rn").length>0);

/* cut a name without splitting an emoji (surrogate pair) in half */
const clip=(s,n)=>{s=String(s).slice(0,n);return /[\uD800-\uDBFF]$/.test(s)?s.slice(0,-1):s;};
/* a rule no item can meet: it asks for more named affixes than it names, or wants an affix it also excludes */
function impossible(r){
  const a=mlist(r,"a");if(!a.length)return false;
  const na=mlist(r,"na"),all=mval(r,"all")==="1";
  if(all?a.some(x=>na.includes(x)):a.every(x=>na.includes(x)))return true;
  return !all&&Math.max(+mval(r,"an")||0,+mval(r,"n")||0)>a.length;
}
/* known 3: fields carry whole numbers, ranges ("lo-hi") or lists; anything else was typed by hand or damaged */
const NUM_KEYS=["all","an","nb","t","k","n","s","d","g","gx","r","nr","u","rt"],RANGE_KEYS=["i","q"];
const badMore=r=>(r.m||[]).some(([k,v])=>v!==null&&v!==""&&(NUM_KEYS.includes(k)&&!/^\d+$/.test(v)||RANGE_KEYS.includes(k)&&!/^\d+-\d+$/.test(v)));

const DECODE_MAX_CHARS=524288;
function encode(f){return "BOFILTER:1,"+f.preset+f.rules.map(r=>"|"+FIELDS.map(k=>r[k]).join(",")+moreStr(r)+(r.extra&&r.extra.length?","+r.extra.join(","):"")).join("");}
/* most: LOAD_RULES for everything from outside; Infinity only for what this browser saved itself */
function decode(text,most=LOAD_RULES){
  const raw=String(text||"");
  if(raw.length>DECODE_MAX_CHARS)throw new Error("This filter code is too long to read (limit: 512 KB).");
  const s=raw.trim().replace(/\s+/g,"");
  const m=s.match(/BOFILTER:(\d+),([^|]*)((?:\|[^|]*)*)$/i);
  if(!m)throw new Error("This is not a loot filter code. It should start with BOFILTER:1,");
  const notes=[];
  if(m[1]!=="1")notes.push("This code is format "+m[1]+"; Oathfilter knows format 1. Check the result in the game.");
  const f={preset:m[2]||"-1",rules:[]};
  const parts=m[3]?m[3].split("|").slice(1):[];
  if(parts.length>most)throw new Error("This filter code has "+parts.length+" rules. Oathfilter reads up to "+most+", the game takes "+MAX_RULES+".");
  let bad=0;
  for(const p of parts){
    const v=p.split(","),r=newRule();
    if(FIELDS.some((k,j)=>v[j]===undefined||v[j]===""||!Number.isFinite(Number(v[j]))))bad++;
    FIELDS.forEach((k,i)=>{if(v[i]!==undefined&&v[i]!==""){const n=Number(v[i]);r[k]=Number.isFinite(n)?n:r[k];}});
    r.extra=v.slice(FIELDS.length);r.m=[];
    if(r.extra[0]&&/^3:/.test(r.extra[0])){r.m=parseMore(r.extra[0].slice(2));r.extra=r.extra.slice(1);}
    f.rules.push(r);
  }
  const known=(k,v)=>k==="colour"?COLOURS.some(c=>c[0]===v):T[k].some(o=>o[0]===v);
  if(bad)notes.push(bad+" rule"+(bad>1?"s have":" has")+" missing or unreadable fields. Default values were filled in, so the exported code can differ from the one you pasted.");
  const odd=f.rules.filter(r=>["type","rarity","level","line","action","colour","quality","count","sound"].some(k=>!known(k,r[k]))).length;
  if(odd)notes.push(odd+" rule"+(odd>1?"s use":" uses")+" values this page does not know. They are kept as they are, but the Drop Tester may read them wrongly.");
  if(f.rules.length>MAX_RULES)notes.push("The code has "+f.rules.length+" rules. "+COPY.limit);
  const wide=[];f.rules.forEach((r,i)=>{const over=Object.keys(MAXL).map(k=>mlist(r,k).length-MAXL[k]).some(x=>x>0);if(over)wide.push((i+1)+" ("+Math.max(...Object.keys(MAXL).filter(k=>mlist(r,k).length>MAXL[k]).map(k=>mlist(r,k).length))+")");});
  const noAn=[];f.rules.forEach((r,i)=>{if(mval(r,"an")&&!mlist(r,"a").length)noAn.push(i+1);});
  const clash=[];f.rules.forEach((r,i)=>{if((mval(r,"nb")==="1"||mval(r,"nr")==="1")&&(mval(r,"all")==="1"||mval(r,"an")))clash.push(i+1);});
  if(wide.length)notes.push("Rule "+wide.slice(0,6).join(", ")+(wide.length>6?" …":"")+" goes over a list limit ("+fill(LIST_LIMITS,LIMITS)+"). The Editor keeps to these limits, so check how the game reads the extra entries.");
  if(noAn.length)notes.push("Rule "+noAn.slice(0,6).join(", ")+" has Any N but no named affixes. Any N only works with named affixes, so the game may ignore it.");
  if(clash.length)notes.push("Rule "+clash.slice(0,6).join(", ")+" combines a \"none of these\" bases or reds list with All or Any N of the affixes. The game does not allow that.");
  const never=[],broken=[];f.rules.forEach((r,i)=>{if(impossible(r))never.push(i+1);if(badMore(r))broken.push(i+1);});
  if(never.length)notes.push("Rule "+never.slice(0,6).join(", ")+(never.length>6?" …":"")+" can never match: it asks for more affixes than it names, or wants an affix it also excludes.");
  if(broken.length)notes.push("Rule "+broken.slice(0,6).join(", ")+(broken.length>6?" …":"")+" has unreadable values. They are kept as they are, but the Drop Tester may read them wrongly.");
  if(f.rules.some(r=>r.extra.length||hasRaw(r)))notes.push("Some rules carry fields this page does not know. They are kept as they are.");
  const warn=[];if(f.rules.length>MAX_RULES)warn.push("Your saved filter has "+f.rules.length+" rules. "+COPY.limit);
  if(wide.length)warn.push("A saved rule goes over a list limit ("+fill(LIST_LIMITS,LIMITS)+").");if(bad)warn.push("A saved rule had unreadable fields and was filled with defaults.");
  return{filter:f,notes,warn};
}

export {EASY_PACK_LIMIT,DECODE_MAX_CHARS,COPY,T,COLOURS,CLR,FIELDS,NEW_RULE,ALPHA,alphaKeep,nameOf,colOf,uid,newRule,MORE_ORDER,parseMore,moreStr,mval,mset,mrng,msetRng,mlist,msetList,fixAn,hasRaw,ruleClash,anOnBasesOrReds,impossible,clip,encode,decode};
