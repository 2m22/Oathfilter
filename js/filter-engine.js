import EZ_JSON from "../data/easy-mode.json" with {type:"json"};
import {MAX_RULES,MAXL,DATA_BUILD,BUILD_RULES,LVSTEPS,EZ_TMAX,NAME_MAX} from "./config.js";
import {fill,LIMITS,LIMIT_TEXTS,LIST_LIMITS} from "./texts.js";
/* game data (bases, reds, affix lines, tiers, Idols): js/catalog.js, built from data/game.json */
import {DATA,RAW_LINE,COND_LINE,cleanLineText,COLL,sortKey,byText,LINE_IDS,LINE_HAY,BASEN,REDN,LINEN,RED_IDS,REDLAB,PRIMAL_IDS,PRIMAL,redIdOf,ARM,ARM_N,ARM_L,BASES,BASE_BY_ID,addBase,VARIANTS,VAR_IDS,SPECIAL,CATKEYS,CHASE,AFF,TIERW,IDOL_G,IDOL_LV,IDOL,idolLineId,UNIQUES,UNIQUE_BY_ID,GA_GM,GA_ASH,GA_IDS,GA,GAME_SOURCE} from "./catalog.js";
/* Oathfilter filter engine: BOFILTER encode/decode, rule matching, drop simulation, presets and Easy Mode generation.
   Moved unchanged from the former single index.html; only the module boundary (exports and setters) was added. */
/* Display language (game texts only). Logic, export and share data keep the English names; the maps below only change what is shown. Files: lang/<code>.json, loaded when picked. */
const LANGS=[["en","English"],["bg","Български"],["cs","Čeština"],["da","Dansk"],["de","Deutsch"],["el","Ελληνικά"],["es-ES","Español (España)"],["es-419","Español (Latinoamérica)"],["fi","Suomi"],["fr","Français"],["hu","Magyar"],["id","Indonesia"],["it","Italiano"],["ja","日本語"],["ko","한국어"],["ms","Melayu"],["nb","Norsk bokmål"],["nl","Nederlands"],["pl","Polski"],["pt-BR","Português (Brasil)"],["pt-PT","Português (Portugal)"],["ro","Română"],["ru","Русский"],["sv","Svenska"],["th","ไทย"],["tr","Türkçe"],["uk","Українська"],["vi","Tiếng Việt"],["zh-Hans","简体中文"],["zh-Hant","繁體中文"]];
const LX={ui:{},ui2:{},raw:{},lines:{},bases:{},reds:{}};let DC_REV=null;let LANG="en";
const dl=t=>LX.lines[t]||t;
const BASED=new Proxy(BASEN,{get:(o,k)=>typeof k==="string"?(LX.bases[k]||o[k]):o[k]});
const REDD=new Proxy(REDN,{get:(o,k)=>typeof k==="string"?(LX.reds[k]||REDLAB[k]||o[k]):o[k]});
const LINED=new Proxy(LINEN,{get:(o,k)=>typeof k==="string"&&o[k]!==undefined?dl(o[k]):o[k]});
/* item name on the ground: unique/base part in the chosen language, a rare's random prefix stays English */
function dItemName(it){
  if(LANG==="en"||!it)return it&&it.name;
  if(it.rar==="U"&&it.redId&&LX.reds[it.redId])return LX.reds[it.redId];
  const bn=it.baseId&&BASEN[it.baseId],lb=it.baseId&&LX.bases[it.baseId];
  if(bn&&lb&&it.name.endsWith(bn))return it.name.slice(0,it.name.length-bn.length)+lb;
  return it.name;
}
/* BOFILTER format: Broken Oath developer file loot_filter.md (build 73) and the community Broken Oath Builder. */
/* Easy Mode keeps one set of rules per pick. Only when that would pass this many rules do picks of the same colour share rules, and as a last step all picks share one list (see easyGen). Same as the game's limit of 200 rules since Patch 87. */
const EASY_PACK_LIMIT=MAX_RULES;
/* Shared copy: one wording for messages that appear in several places */
const COPY={
 salvage:"Salvage (action 5) comes from a game export. What exactly it salvages and which items it works on is not confirmed. The Drop Test treats Salvage like Sell: the item is not shown and counts as Sell.",
 sell:"Sell hides the item like Hide and turns gear into gold. Dwarven Runes give no gold. A gem under a Gems Sell rule is sold when it lands. The Drop Test counts it as Sell.",
 never:"Uniques, runes, Dwarven Runes, the Cube, currency, gold and flasks always stay visible, even when a Hide rule matches. Gems show unless a Gems rule hides or sells them.",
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
 line:[[0,"Any line"],[1,"Life"],[2,"Resistance"],[3,"Minion"],[4,"Move speed"],[5,"+Skill levels"],[6,"Spell"],[7,"Critical"],[8,"Attack speed"],[9,"Cast speed"],[10,"Mana"],[11,"Fire damage"],[12,"Cold damage"],[13,"Lightning damage"],[14,"Physical damage"],[15,"Poison and ignite"],[16,"Fire res"],[17,"Cold res"],[18,"Lightning res"],[19,"Poison res"],[20,"Attributes"],[21,"Defence"],[22,"Leech and recovery"],[23,"Area"],[24,"Bleed and DoT"],[25,"Curses"],[26,"Cooldown recovery"],[27,"Vow effect"]] /* 27 = Vow effect: confirmed in game (import of ...1,0,1,0,27,0,... shows "Vow effect" in HAS A LINE, 22.11.2026) */,
 quality:[[0,"Any roll"],[1,"Good roll"],[2,"Top roll"]],
 count:[[0,"1+ lines"],[1,"2+ lines"],[2,"3+ lines"]],
 action:[[0,"Hide"],[1,"Show"],[2,"Highlight"],[3,"Highlight + beam"],[4,"Sell"],[5,"Salvage"]],
 sound:[[255,"Auto (game default)"],[0,"Silent"],[1,"Chime"],[2,"Soft"],[3,"Jewel"],[4,"Wind"]]
};
const COLOURS=[[0,"Ember","#e8901c"],[1,"Jade","#4deb85"],[2,"Frost","#5cc7ff"],[3,"Bone","#fff2d6"],[4,"Gold","#ff990d"],[5,"Blood","#d4382f"],[6,"Ash","#9a9a9a"],[7,"White","#ffffff"]];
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

function encode(f){return "BOFILTER:1,"+f.preset+f.rules.map(r=>"|"+FIELDS.map(k=>r[k]).join(",")+moreStr(r)+(r.extra&&r.extra.length?","+r.extra.join(","):"")).join("");}
function decode(text){
  const s=String(text||"").trim().replace(/\s+/g,"");
  const m=s.match(/BOFILTER:(\d+),([^|]*)((?:\|[^|]*)*)$/i);
  if(!m)throw new Error("This is not a loot filter code. It should start with BOFILTER:1,");
  const notes=[];
  if(m[1]!=="1")notes.push("This code is format "+m[1]+"; Oathfilter knows format 1. Check the result in the game.");
  const f={preset:m[2]||"-1",rules:[]};
  m[3].split("|").slice(1).forEach(p=>{
    const v=p.split(","),r=newRule();
    FIELDS.forEach((k,i)=>{if(v[i]!==undefined&&v[i]!==""){const n=Number(v[i]);r[k]=Number.isFinite(n)?n:r[k];}});
    r.extra=v.slice(FIELDS.length);r.m=[];
    if(r.extra[0]&&/^3:/.test(r.extra[0])){r.m=parseMore(r.extra[0].slice(2));r.extra=r.extra.slice(1);}
    f.rules.push(r);
  });
  const known=(k,v)=>k==="colour"?COLOURS.some(c=>c[0]===v):T[k].some(o=>o[0]===v);
  const bad=f.rules.filter((_,i)=>{const v=m[3].split("|").slice(1)[i].split(",");return FIELDS.some((k,j)=>v[j]===undefined||v[j]===""||!Number.isFinite(Number(v[j])));}).length;
  if(bad)notes.push(bad+" rule"+(bad>1?"s have":" has")+" missing or unreadable fields. Default values were filled in, so the exported code can differ from the one you pasted.");
  const odd=f.rules.filter(r=>["type","rarity","level","line","action","colour","quality","count","sound"].some(k=>!known(k,r[k]))).length;
  if(odd)notes.push(odd+" rule"+(odd>1?"s use":" uses")+" values this page does not know. They are kept as they are, but the drop test may read them wrongly.");
  if(f.rules.length>MAX_RULES)notes.push("The code has "+f.rules.length+" rules. "+COPY.limit);
  const wide=[];f.rules.forEach((r,i)=>{const over=Object.keys(MAXL).map(k=>mlist(r,k).length-MAXL[k]).some(x=>x>0),n=mlist(r,"a").length;if(over)wide.push((i+1)+" ("+n+")");});
  const noAn=[];f.rules.forEach((r,i)=>{if(mval(r,"an")&&!mlist(r,"a").length)noAn.push(i+1);});
  const clash=[];f.rules.forEach((r,i)=>{if((mval(r,"nb")==="1"||mval(r,"nr")==="1")&&(mval(r,"all")==="1"||mval(r,"an")))clash.push(i+1);});
  if(wide.length)notes.push("Rule "+wide.slice(0,6).join(", ")+(wide.length>6?" …":"")+" goes over a list limit ("+fill(LIST_LIMITS,LIMITS)+"). The Editor keeps to these limits, so check how the game reads the extra entries.");
  if(noAn.length)notes.push("Rule "+noAn.slice(0,6).join(", ")+" has Any N but no named lines. Any N only works with named lines, so the game may ignore it.");
  if(clash.length)notes.push("Rule "+clash.slice(0,6).join(", ")+" combines a \"none of these\" bases or reds list with All or Any N of the lines. The game does not allow that.");
  if(f.rules.some(r=>r.extra.length||hasRaw(r)))notes.push("Some rules carry fields this page does not know. They are kept as they are.");
  const warn=[];if(f.rules.length>MAX_RULES)warn.push("Your saved filter has "+f.rules.length+" rules. "+COPY.limit);
  if(wide.length)warn.push("A saved rule goes over a list limit ("+fill(LIST_LIMITS,LIMITS)+").");if(bad)warn.push("A saved rule had unreadable fields and was filled with defaults.");
  return{filter:f,notes,warn};
}

/* how the page reads a rule: a best guess, not checked in the game */
const LINEMAP={Life:[1],FireRes:[2,16],ColdRes:[2,17],LightningRes:[2,18],PoisonRes:[2,19],AllRes:[2,16,17,18,19],MaxFireRes91:[2,16],MaxColdRes91:[2,17],MaxLightningRes91:[2,18],MaxPoisonRes91:[2,19],
 MinionDamage:[3],MinionLife:[3],MinionSpeed:[3],MinionCrit:[3,7],MinionCritMulti:[3,7],MoveSpeed:[4],SkillLevel:[5],SpellInc:[6],Crit:[7],CritMulti:[7],AttackSpeed:[8],CastSpeed:[9],Mana:[10],ManaRegen:[10],
 FireAdded:[11],FireSpellAdded:[11],FireInc:[11],ColdAdded:[12],ColdSpellAdded:[12],ColdInc:[12],LightningAdded:[13],LightningSpellAdded:[13],LightningInc:[13],AttackLightning:[13],
 PhysInc:[14],PhysAdded:[14],AttackAdded:[14],PhysAsElem:[14],PoisonSpellAdded:[15],PoisonInc:[15],PoisonDamage:[15],IgniteDamage:[15],IgniteChance:[15],
 Str:[20],Dex:[20],Int:[20],Attributes:[20],DefenceFlat:[21],DefenceFlatEvasion:[21],DefenceFlatEnergyShield:[21],DefenceInc:[21],EnergyShieldGlobal:[21],
 LifeLeech:[22],ManaLeech:[22],EnergyShieldLeech:[22],LifeRegen:[22],LifeOnKill:[22],ManaOnKill:[22],Area:[23],BleedChance:[24],BleedDamage:[24],DotMulti:[24],CurseEffect:[25],CurseLimit:[25],CooldownRecovery:[26],VowEffect98:[27],AttackSpeedRing:[8],CastSpeedRing:[9],CastSpeedGloves:[9],RingMove:[4]};
const LEVEL={0:[0,1e9],1:[0,19],2:[0,39],3:[0,59],4:[0,74],5:[60,1e9],6:[75,1e9],7:[82,1e9]};
const RAR={0:"NMRU",1:"N",2:"M",3:"NM",4:"R",5:"RU"};
function typeMatch(t,it){
  if(it.kind==="misc")return false;
  switch(t){
    case 0:return it.kind!=="idol"&&it.kind!=="rune"; /* Any gear catches quivers (Patch 87) but not Dwarven Runes: those only match an explicit rule */ /* "Any gear" does not catch idols (game: tooltip named the Idols rule, not an earlier Any-gear rule) */
    case 1:return it.kind==="weapon";
    case 2:return["helm","chest","gloves","boots"].includes(it.kind);
    case 3:return["ring","amulet","belt"].includes(it.kind);
    case 4:return it.runebase;case 13:return it.core;case 15:return it.sockets4Plus;case 16:return it.truesworn;
    case 5:return it.kind==="helm";case 6:return it.kind==="chest";case 7:return it.kind==="gloves";case 8:return it.kind==="boots";
    case 9:return it.kind==="shield"||it.kind==="tome"||it.kind==="quiver";case 33:return it.kind==="rune";case 34:return it.kind==="quiver";case 10:return it.kind==="ring";case 11:return it.kind==="amulet";case 12:return it.kind==="belt";case 14:return it.kind==="idol";
    case 17:return false;
    default:{const sub={18:"bow",19:"claw",20:"dagger",21:"dual",22:"fist",23:"sword2h",24:"axe2h",25:"mace2h",26:"macesh",27:"axe1h",28:"mace1h",29:"sword1h",30:"scythe",31:"staff",32:"wand"}[t];return it.sub===sub;}
  }
}

/* Advanced editor: which named lines can roll on the item type of a rule. A line is one text (grouped ids), so "only here" means no id of that line rolls on any other base. Read from the base tags and the affix tags (BaseTags any, ExcludeTags none), like the game data; not checked in the game. */
const LF_CACHE=new Map();
/* type 9 is one game type for shields, foci and quivers: sc ("shield" | "tome" | "quiver") narrows the mod check to one of them, judged by that base's own tags */
function lineFit(t,sc,d){
  d=+d||0;
  if((!t&&!d)||t===17)return null;
  if(t!==9)sc="";
  const ck=t+":"+(sc||"")+":"+d;
  if(LF_CACHE.has(ck))return LF_CACHE.get(ck);
  const bySig=new Map();
  BASES.forEach(b=>{const k=b.tags.join(",");if(!bySig.has(k))bySig.set(k,{tags:b.tags,hit:false,miss:false});const e=bySig.get(k);if(typeMatch(t,b)&&(!sc||b.kind===sc)&&(!d||defOf(b.tags)===d))e.hit=true;else e.miss=true;});
  const fits=new Set(),elsewhere=new Set();
  bySig.forEach(e=>AFF.forEach(a=>{if(!a.tags.some(x=>e.tags.includes(x))||a.ex.some(x=>e.tags.includes(x)))return;const l=LINEN[a.id];if(!l)return;if(e.hit)fits.add(l);if(e.miss)elsewhere.add(l);}));
  const only=new Set([...fits].filter(l=>!elsewhere.has(l)));
  const r=fits.size?{fits,only}:null;LF_CACHE.set(ck,r);return r;
}
/* the lines that can roll on a given set of base tags / on the picked bases of a rule (Advanced named-line list) */
/* a base can only match a rule when it belongs to the rule's item type (type 9: optionally one of shield / focus / quiver) */
function baseOk(b,t,sc,d){d=+d||0;if(d&&defOf(b.tags)!==d)return false;if(t===13)return b.tags.includes("CoreTouched");if(t===33)return b.kind==="rune";return !t||t===17||!lineFit(t)||(typeMatch(t,b)&&(t!==9||!sc||b.kind===sc));}
function baseInType(t,id,sc,d){const b=BASE_BY_ID[id];return !b||baseOk(b,t,sc,d);}
/* named reds (uniques) sit on one base: the red list follows the rule's item type, defence type and (optionally) the picked bases; reds without a known base always stay */
let RED_BASE=null;
function redInType(t,id,sc,d,picked){if(!RED_BASE){RED_BASE=new Map();UNIQUES.forEach(u=>RED_BASE.set(u.id,u.base));}
  const b=RED_BASE.get(id);if(!b)return true;if(picked&&picked.length&&!picked.includes(b.id))return false;return baseOk(b,t,sc,d);}
const TL_CACHE=new Map();
function tagLines(tags){const k=tags.join(",");let r=TL_CACHE.get(k);if(!r){r=new Set();AFF.forEach(a=>{if(a.tags.some(x=>tags.includes(x))&&!a.ex.some(x=>tags.includes(x))){const l=LINEN[a.id];if(l)r.add(l);}});TL_CACHE.set(k,r);}return r;}
function baseLines(ids){const bs=(ids||[]).map(i=>BASE_BY_ID[i]).filter(Boolean);if(!bs.length)return null;const out=new Set();bs.forEach(b=>tagLines(b.tags).forEach(l=>out.add(l)));return out;}
const defOf=tags=>{const a=tags.includes("Armour"),e=tags.includes("Evasion"),z=tags.includes("EnergyShield");return a&&e?4:a&&z?5:e&&z?6:a?1:e?2:z?3:0;};
function rollOk(q,m){if(!q)return true;return q===1?m.tier<=2:m.tier<=1;}
function moreMatch(r,it){
  const t=+mval(r,"t")||0,n=+mval(r,"n")||0,s=+mval(r,"s")||0,g=+mval(r,"g")||0,gx=+mval(r,"gx")||0,rd=+mval(r,"r")||0,u=+mval(r,"u")||0;
  const k=+mval(r,"k")||0,dd=+mval(r,"d")||0;
  if(dd&&it.def!==dd)return false;
  const as=mlist(r,"a");
  /* t and n belong to the named lines when the rule has some (in-game test, Blood Reaver, 25.11.2026): t is checked on the named lines only, and n / Any N count the named lines that reach t (all named lines present when there is no t). Without named lines they run over every line on the item. k=1 only prefix lines, k=2 only suffix lines (confirmed in game). Top roll (quality) stays global: it is checked in matches(). */
  if(!as.length&&(t||n)){const c=it.mods.filter(m=>(!t||m.tier<=t)&&(!k||m.pre===k)).length;if(c<Math.max(1,n))return false;}
  if(s&&it.sock<s)return false;
  const[il,ih]=mrng(r,"i");if((il&&it.lvl<il)||(ih&&it.lvl>ih))return false;
  const[ql,qh]=mrng(r,"q");if((ql&&it.req<ql)||(qh&&it.req>qh))return false;
  if(g&&it.grade<g)return false;if(gx&&it.grade>=gx)return false;
  if(rd===1&&it.rar!=="U")return false;if(rd===2&&!(it.rar==="U"&&it.chase))return false;
  if(u===1&&it.unsworn)return false;if(u===2&&!it.unsworn)return false;
  const bs=mlist(r,"b");if(bs.length&&(mval(r,"nb")==="1"?bs.includes(it.baseId):!bs.includes(it.baseId)))return false;
  const rs=mlist(r,"rn");if(rs.length&&(mval(r,"nr")==="1"?rs.includes(it.redId):!rs.includes(it.redId)))return false;
  const hasL=id=>it.mods.some(m=>m.lineLabel&&m.lineLabel===LINEN[id]);
  if(as.length){
    const an=+mval(r,"an")||0,lim=t||n; /* k only narrows the lines while t or n is set, as before */
    const hit=id=>it.mods.some(m=>m.lineLabel&&m.lineLabel===LINEN[id]&&(!t||m.tier<=t)&&(!lim||!k||m.pre===k));
    const c=as.filter(hit).length;
    const ok=mval(r,"all")==="1"?c===as.length:c>=Math.max(1,an,n); /* All: every named line must reach t. Any: at least max(1, n, Any N) named lines do. */
    if(!ok)return false;
  }
  const nas=mlist(r,"na");if(nas.length&&nas.some(hasL))return false; /* "Not these lines": none of them may be on the item */
   /* named lines: "any of them" by default, "all of them" with all=1 (shown in the game) */
  return true;
}
function matches(r,it){
  const rt=+mval(r,"rt")||0;
  if(it.rune)return !!rt&&it.rtier<=rt;
  if(rt)return false;
  if(it.gem)return r.type===17&&r.rarity===0&&r.level===0&&!r.line&&!r.quality&&!r.count&&!r.m.length; /* decided (Mathies, 22.11.2026): Gems are only handled with Rarity Any and no other condition; the game export is 1,17,0,0,0,<action>,... */
  if(!RAR[r.rarity]||!RAR[r.rarity].includes(it.rar))return false;
  if(!typeMatch(r.type,it))return false;
  const lv=LEVEL[r.level]||LEVEL[0];
  if(it.lvl<lv[0]||it.lvl>lv[1])return false;
  if(r.line||r.quality||r.count){
    const n=it.mods.filter(m=>(!r.line||m.lines.includes(r.line))&&rollOk(r.quality,m)).length;
    if(n<r.count+1)return false;
  }
  return moreMatch(r,it);
}
/* game texts (exe, Patch 87): "Gems show unless a Gems rule hides them", and a gem under a Sell rule is sold on landing (SellGems113). Uniques, runes, Dwarven Runes, currency, gold and flasks are never hidden or sold. */
const NEVER_HIDDEN=it=>it.rar==="U"||(it.kind==="misc"&&!it.gem);
/* Drop Test source: in Easy Mode the Easy preview rules (when they fit the rule limit), otherwise the active filter F. Cached per REV. */
const SIM={rev:-1,m:"",rules:null,easy:false,n:0};
function simRules(){
  const em=typeof EZ!=="undefined"&&!!EZ&&EZ.m==="easy",k=em?"e":"a";
  if(SIM.rules&&SIM.rev===REV&&SIM.m===k)return SIM;
  SIM.rev=REV;SIM.m=k;SIM.rules=F.rules;SIM.easy=false;SIM.n=0;
  if(em){try{const g=easyGen(EZ.s);SIM.n=g.rules.length;if(g.rules.length<=MAX_RULES){SIM.rules=g.rules;SIM.easy=true;}}catch(e){}}
  return SIM;
}
function evaluate(it){
  const RL=simRules().rules;
  for(let i=0;i<RL.length;i++){
    const r=RL[i];if(!r.on)continue;
    if(matches(r,it)){
      if((r.action===0||r.action===4||r.action===5)&&NEVER_HIDDEN(it))return{v:1,i,guard:true,col:r.colour};
      return{v:r.action,i,col:r.colour};
    }
  }
  return{v:1,i:-1,col:0};
}

/* evaluation cache: results are reused until a rule changes (REV goes up) */
let REV=0;
const evalC=it=>{if(it._rv!==REV){it._e=evaluate(it);it._rv=REV;}return it._e;};

/* sample drops: real names, levels, tags and affix groups come from the game catalog (js/catalog.js, data/game.json from the local game files).
   What is NOT in the game files: how often each base drops, how tiers are rolled, how many mods an item gets,
   which affix group belongs to which line group (LINEMAP) and whether unique mods count for line rules. */
const rnd=n=>Math.floor(Math.random()*n),pick=a=>a[rnd(a.length)];
function wpick(a,wf){let t=0;a.forEach(x=>t+=wf(x));let r=Math.random()*t;for(const x of a){r-=wf(x);if(r<=0)return x;}return a[a.length-1];}
const MISC=["Rune of Reid","Gold","Currency","Flask","Skill Gem","Support Gem"];
/* an affix tier needs an item level (the real levels per tier come from the game files) */
function tierLvl(a,k){if(a.lv&&a.lv[k-1]!==undefined)return a.lv[k-1];return a.n===1?a.hi:Math.round(a.hi+(a.lo-a.hi)*(k-1)/(a.n-1));} /* real item levels from the game files; the even spread is only a fallback */
const TIERW_DEF=[250,450,700,1000,1000,1000,1000,1000];
const tierW=(a,t)=>a.tw&&a.tw[t-1]!==undefined?a.tw[t-1]:TIERW_DEF[Math.min(t-1,7)]; /* game weight of tier t; an affix without a table uses the default scheme */
/* tier choice for one affix; mode: any (by the game tier weights, T1 is the rarest), t1, t2 (T1-T2), bad (the two lowest tiers) */
function tierPick(a,lvl,mode){
  const ok=[];for(let t=1;t<=a.n;t++)if(tierLvl(a,t)<=lvl)ok.push(t);
  if(!ok.length)ok.push(a.n);
  let c=ok;
  if(mode==="t1")c=ok.filter(t=>t===1);else if(mode==="t2")c=ok.filter(t=>t<=2);else if(mode==="bad")c=ok.filter(t=>t>=a.n-1);
  if(mode&&mode!=="any")return c.length?c[rnd(c.length)]:(mode==="bad"?a.n:ok[0]);
  return wpick(ok,t=>tierW(a,t));
}
/* tp: {top:n lines forced to tiers[T1 or T1-T2], rest:mode for every other line} */
function rollMods(tags,lvl,want,maxEach,tp){
  tp=tp||{};
  const pool=AFF.filter(a=>!/_pen95_/.test(a.id)&&a.tags.some(t=>tags.includes(t))&&!a.ex.some(t=>tags.includes(t))&&a.lo<=lvl); /* pen95 lines are loaded only while a game switch is on (bPen95): Easy Mode knows their tiers, but they do not drop in the test */
  const mods=[],used=new Set();let p=0,s=0;
  const add=(a,mode)=>{
    used.add(a.group);a.type==="P"?p++:s++;
    const tier=tierPick(a,lvl,mode);
    mods.push({id:a.id,pre:a.type==="P"?1:2,lineLabel:LINEN[a.id]||LINEN[idolLineId(a.id)]||"",group:a.group,tier,tiers:a.n,lines:LINEMAP[a.group]||[]});
  };
  const full=a=>used.has(a.group)||(a.type==="P"?p>=maxEach:s>=maxEach);
  if(tp.top){ /* forced good lines first, from affixes that can reach T1 at this item level */
    let fp=pool.filter(a=>tierLvl(a,1)<=lvl);const multi=fp.filter(a=>a.n>1);if(multi.length>=tp.top)fp=multi;
    for(let k=0;k<tp.top*8&&mods.length<tp.top&&fp.length;k++){const a=wpick(fp,x=>x.w);if(!full(a))add(a,tp.tiers===1?"t1":"t2");}
  }
  for(let k=0;k<want*6&&mods.length<want&&pool.length;k++){const a=wpick(pool,x=>x.w);if(!full(a))add(a,tp.rest||"any");}
  return mods;
}
/* quick-spawn classes: rarity, how the lines are rolled, how many lines are forced good */
const CLASSES={
  white:{label:"White",rar:"N"},
  magicgood:{label:"Magic good",rar:"M",rest:"t2",hi:1},
  magicbad:{label:"Magic bad",rar:"M",rest:"bad"},
  rarevaluable:{label:"Rare valuable",rar:"R",top:"n",tiers:1,hi:1},
  raredecent:{label:"Rare decent",rar:"R",top:2,tiers:2,hi:1},
  rarebad:{label:"Rare bad",rar:"R",rest:"bad"},
  raremid:{label:"Rare mid",rar:"R"},
  unique:{label:"Unique / Red",rar:"U"},
  idol:{label:"Idol",rar:"I"}
};
function genItem(f){
  f=f||{};const cl=f.cls?CLASSES[f.cls]:null;
  const x=Math.random()*100;
  if(!cl&&!f.real&&x<10){const mn=pick(MISC),rune=mn==="Rune of Reid",rt=1+rnd(6);return{id:uid(),name:rune?"Rune of Reid (tier "+rt+")":mn,gem:/ Gem$/.test(mn),rune,rtier:rt,kind:"misc",rar:"X",lvl:1,mods:[],sub:"",core:false,sockets4Plus:false,truesworn:false,runebase:false,sock:0,grade:0,req:1,label:rune?"rune · tier "+rt:"never hidden"};}
  const rar=f.forceRar?f.forceRar:cl?(cl.rar==="I"?(Math.random()<.5?"M":"R"):cl.rar):f.real?(x<70?"N":x<95?"M":x<99.5?"R":"U"):x<44?"N":x<72?"M":x<94?"R":"U"; /* f.real: the game drop weights 70 / 25 / 4.5 / 0.5 (scaling.json DropRarityWeights); without it the old guess 44 / 28 / 22 / 6 keeps the Drop Test busy */
  if(rar==="U"){
    const u=pick(UNIQUES),b=u.base; /* every red is equally likely, so every named red can be tested */
    const sk=Math.random()<.06?4+rnd(3):rnd(4);
    return{id:uid(),name:u.name,def:defOf(b.tags),baseId:b.id,redId:u.id,kind:b.kind,sub:b.sub,rar:"U",lvl:u.lvl,mods:[],core:false,sock:sk,sockets4Plus:sk>=4,truesworn:false,runebase:false,grade:0,req:Math.max(1,Math.round(u.lvl*.8)),unsworn:Math.random()<.12,chase:CHASE.has(u.name),label:b.name+" · "+u.stats+(u.flag==="P"?" · primal":u.flag==="S"?" · signature":u.flag==="C"?" · chase":"")};
  }
  const key=cl?(cl.rar==="I"?"idol:":pick(CATKEYS.filter(k=>k!=="idol:"))):pick(CATKEYS);
  let lvl=1+rnd(84);if(cl&&cl.hi)lvl=84;if(f.lvl&&(cl||f.real))lvl=f.lvl; /* T1 and T2 of most affixes only roll at the top item level */
  let cand=BASES.filter(b=>b.kind+":"+b.sub===key&&b.lvl<=lvl&&b.lvl>=lvl-35);
  if(!cand.length)cand=BASES.filter(b=>b.kind+":"+b.sub===key&&b.lvl<=lvl);
  if(!cand.length)cand=BASES.filter(b=>b.kind+":"+b.sub===key).slice(0,1);
  const idolPool=f.size?BASES.filter(q=>q.kind==="idol"&&q.tags.includes("Idol"+f.size)):null;
  let b=key.startsWith("idol:")?wpick(idolPool&&idolPool.length?idolPool:BASES.filter(q=>q.kind==="idol"),q=>({idol_pebble:26,idol_chisel:15,idol_ingot:15,idol_pick:10,idol_seam:10,idol_pillar:7,idol_tunnel:7,idol_ancestor:10})[q.id]||10):pick(cand);
  {const vs=VARIANTS[b.id];if(!f.plain){if(vs&&Math.random()<.08)b=pick(vs);else if(SPECIAL.length&&b.kind!=="idol"&&Math.random()<.02)b=pick(SPECIAL);}} /* f.plain: no Ashen / Gnome / Core variants, no Truesworn, no extra Core-touched. Their real share is not in the game files, the percentages here are guesses */
  let mods=[];
  const tp=cl?{top:cl.top==="n"?f.n:cl.top,tiers:cl.tiers,rest:cl.rest}:null;
  if(rar==="M")mods=rollMods(b.tags,Math.max(lvl,b.lvl),1+rnd(2),1,tp);
  if(rar==="R")mods=rollMods(b.tags,Math.max(lvl,b.lvl),Math.min(6,Math.max(3+rnd(3),tp&&tp.top||0)),3,tp);
  const nm={N:"Normal",M:"Magic",R:"Rare"}[rar];
  const sock=Math.random()<.06?4+rnd(3):rnd(4),tw=!f.plain&&Math.random()<.05,il=Math.max(lvl,b.lvl);
  return{id:uid(),name:nm+" "+b.name,def:defOf(b.tags),baseId:b.id,kind:b.kind,sub:b.sub,rar,lvl:il,mods,core:b.variant==="ct"||(!f.plain&&Math.random()<.04),cls:cl?(cl.rar==='I'?'Idol size '+f.size:cl.label+(cl.top==='n'?' '+mods.filter(m=>m.tier===1).length+'×T1'+(mods.filter(m=>m.tier===1).length<f.n?' (asked '+f.n+')':''):'')):'',sock,sockets4Plus:sock>=4,truesworn:tw,grade:tw?90+rnd(11):1+rnd(89),req:Math.max(1,Math.round(il*.8)),unsworn:rar==="R"&&Math.random()<.12,runebase:!f.plain&&rar==="N"&&Math.random()<.2,label:""}; /* 20 % of Normal items are Rune bases: a guess, the real share is not in the game files */
}


/* presets */
const USER_CODE="BOFILTER:1,4|1,13,0,0,0,3,0,0,0,255|1,4,1,0,0,1,0,0,0,255|1,16,3,6,0,2,0,0,0,255|1,0,4,7,0,3,0,2,1,255|1,0,4,0,5,3,0,0,0,255|1,0,4,6,0,2,1,1,2,255|1,0,4,4,0,0,0,0,0,255|1,0,3,0,0,0,0,0,0,255";
/* the game's five built-in presets (ids 0-4), as listed by the community Broken Oath Builder */
const GAME_PRESETS=[
 ["All loot","BOFILTER:1,0|1,13,0,0,0,3,0,0,0,255"],
 ["Tidy","BOFILTER:1,1|1,13,0,0,0,3,0,0,0,255|1,4,1,0,0,1,0,0,0,255|1,16,3,0,0,2,0,0,0,255|1,0,1,0,0,0,0,0,0,255"],
 ["Strict","BOFILTER:1,2|1,13,0,0,0,3,0,0,0,255|1,4,1,0,0,1,0,0,0,255|1,16,3,6,0,2,0,0,0,255|1,0,3,0,0,0,0,0,0,255|1,0,4,6,0,3,0,0,0,255"],
 ["Very strict","BOFILTER:1,3|1,13,0,0,0,3,0,0,0,255|1,4,1,0,0,1,0,0,0,255|1,16,3,6,0,2,0,0,0,255|1,0,3,0,0,0,0,0,0,255|1,0,4,3,0,0,0,0,0,255|1,3,4,6,0,3,2,0,0,255|1,0,4,0,5,3,0,0,0,255"],
 ["End Game",USER_CODE],
 ["Clear loot","BOFILTER:1,5|1,13,0,0,0,3,0,0,0,255|1,4,1,0,0,1,0,0,0,255|1,16,3,6,0,2,0,0,0,255|1,0,3,0,0,0,0,0,0,255|1,0,4,6,0,2,0,0,0,255"] /* game preset id 5, exported from the game 29.11.2026 (Patch 97 era); the name is taken from loot_tiers.json */
];
const PRESETS=GAME_PRESETS.map(p=>({label:p[0],build:()=>decode(p[1]).filter}));

/* state */
let F={preset:"-1",rules:[]};
const rngText=(lo,hi,w)=>lo&&hi?w+" "+lo+"–"+hi:lo?w+" "+lo+"+":hi?w+" up to "+hi:"";
/* ---- Easy Mode v1 ----
   Builds a whole filter from a few controls. Only uses things confirmed in the game data or the game's own exports:
   named lines with a= (max 6 per rule), i= item level steps, type 14 for Idols (type 0 does not cover Idols).
   Named lines match by their text, so a gear line such as spell_inc also catches the Idol line with the same text.
   Gems only through the optional Hide/Sell gems setting, no roll quality, no line 1..26 guesses. The state lives in its own storage key; the filter code carries nothing of it. */
/* ---- Rare Ashen (ash_*) and Gnome-made (gm_*) highlight block ----
   Both families drop as Normal, Magic and Rare and the filter sees them (Mathies, in game, 25.11.2026). Only Rare is protected: 9 Rare Highlight rules, 1 for the gm_ ids and 8 for the ash_ ids (12 bases per rule at most, 7x12 + 1x9).
   The lists come from the base ids of the local game data (Build 90: 646 bases, 93 ash_, 6 gm_), read case-insensitively. Order: below the tier and affix highlights (a Rare with T1 lines keeps its tier colour), above every Hide and Sell. */
const GA_COLOUR=6; /* Ash: a colour no tier layer uses */
function gaRules(){
  const out=[],mkr=(ids,name)=>{const r=newRule({type:0,rarity:4,action:2,colour:GA_COLOUR});r.name=name.slice(0,NAME_MAX);msetList(r,"b",ids);out.push(r);};
  for(let i=0;i<GA_GM.length;i+=MAXL.b)mkr(GA_GM.slice(i,i+MAXL.b),"Gnome-made Rares");
  const n=Math.ceil(GA_ASH.length/MAXL.b);
  for(let i=0;i<GA_ASH.length;i+=MAXL.b)mkr(GA_ASH.slice(i,i+MAXL.b),"Ashen Rares "+(i/MAXL.b+1)+"/"+n);
  return out;
}
const isGaRule=r=>r.type===0&&r.rarity===4&&r.action===2&&!r.line&&!r.quality&&!r.count&&!r.level&&r.m.length===1&&r.m[0][0]==="b"&&mlist(r,"b").length>0&&mlist(r,"b").every(i=>GA_IDS.has(i));
/* a Hide / Sell rule that could swallow a Rare Ashen or Gnome-made base: gear types only, no base list that leaves them out */
const hidesGaRares=r=>(r.action===0||r.action===4||r.action===5)&&r.on!==0&&!!RAR[r.rarity]&&RAR[r.rarity].includes("R")&&![14,17,33].includes(r.type)&&(()=>{const b=mlist(r,"b");return !b.length||mval(r,"nb")==="1"||b.some(i=>GA_IDS.has(i));})();
const affixHighlight=r=>r.on!==0&&(r.action===2||r.action===3)&&!!RAR[r.rarity]&&RAR[r.rarity].includes("R")&&!isGaRule(r)&&(!!mlist(r,"a").length||!!mval(r,"t")||!!r.line||!!r.quality||!!r.count);
/* what the compilers and the export check guarantee. level "error" = never export as it is; "warn" = tell the person. Nothing here deletes or edits a rule. */
/* per-rule list limits (MAXL, Patch 87); imported codes can go over them, the Editor never does */
const LIST_LIMIT_KEYS=["a","b","rn","na"]; /* texts: LIMIT_TEXTS.issue in texts.js */
function rulesIssues(rules){
  const out=[],ga=[];rules.forEach((r,i)=>{if(isGaRule(r))ga.push(i);});
  rules.forEach((r,i)=>{
    if(ruleClash(r))out.push({i,level:"error",code:"clash",text:"Rule "+(i+1)+": none of these (nb / nr) cannot be combined with All of them or Any N."});
    LIST_LIMIT_KEYS.forEach(k=>{const n=mlist(r,k).length;if(n>MAXL[k])out.push({i,level:"error",code:"limit-"+k,key:k,n,max:MAXL[k],text:fill(LIMIT_TEXTS.issue[k],{n:i+1,m:n,...LIMITS})});});
    if(anOnBasesOrReds(r))out.push({i,level:"error",code:"an-list",text:"Rule "+(i+1)+": Any N works on named lines only, not on bases or reds."});
    if(r.on!==0&&r.action===4&&r.type===33)out.push({i,level:"error",code:"sell-33",text:"Rule "+(i+1)+": Sell does not work on Normal or Magic Dwarven Runes (in game, 25.11.2026). Use Hide for them."});
    if(r.on!==0&&r.action===4&&r.type===17)out.push({i,level:"warn",code:"sell-17",text:"Rule "+(i+1)+": this Sell rule sells gems, also the ones you could still use."});
    if(r.on!==0&&(r.action===0||r.action===4||r.action===5)&&r.rarity===0&&![14,17,33].includes(r.type)&&!(r.m&&r.m.length))out.push({i,level:"warn",code:"rarity0",text:"Rule "+(i+1)+": "+(r.action===4?"Sell":"Hide")+" with Any rarity also catches Rare gear."});
  });
  if(ga.length){
    const first=ga[0],last=ga[ga.length-1];
    rules.forEach((r,i)=>{
      if(i<last&&hidesGaRares(r))out.push({i,level:"error",code:"ga-below-hide",text:"Rule "+(i+1)+" hides or sells Rare gear above the Rare Ashen / Gnome-made highlight (rule "+(first+1)+"), so those drops are lost."});
      if(i>first&&affixHighlight(r))out.push({i,level:"error",code:"ga-above-tier",text:"Rule "+(i+1)+" is a tier or affix highlight below the Rare Ashen / Gnome-made block (rule "+(first+1)+"): Rares with good rolls would only get the base colour."});
    });
  }
  return out;
}
const EZ_KEY="oathfilter-easy";
/* g: gear lines (type 0). Idol rules use the gear lines whose text also exists on Idols, plus the Idol-only lines in "idol". */
/* Groups, chip layout, More chips and presets live in data/easy-mode.json (editable on GitHub). Ids the game data does not know are dropped with a console warning, so a typo cannot break the page. */
const EZ_DATA=EZ_JSON;
const EZ_KNOWN=new Set(DATA.lines.map(x=>x[1]));
const EZ_EXCLUDED=EZ_DATA.excluded||[];
const EZ_EXCL=new Set(EZ_EXCLUDED);
const EZ_ARCH=EZ_DATA.groups.map(g=>{const ok=id=>(EZ_KNOWN.has(id)||/^idol_/.test(id))&&!EZ_EXCL.has(id);const bad=g.ids.concat(g.idol).filter(id=>!ok(id));if(bad.length&&typeof console!=="undefined")console.warn("easy-mode.json: unknown or excluded line id(s) in "+g.k+": "+bad.join(", "));return{...g,ids:g.ids.filter(ok),idol:g.idol.filter(ok)};});
/* Style-bound element lines. A line tagged "spell" or "attack" only stays when that style is picked (or no style is picked). Everything else of a picked element stays. */
const EZ_ST=EZ_DATA.st;
const EZ_ATK=["attack","melee","slam","bow"];
const EZ_GRP=EZ_DATA.layout.map(x=>[x.n,x.k,x.rows.map(r=>[r.n,r.chips])]); /* [section label, id, [[row label, chip ids]]], from layout in data/easy-mode.json */
const EZ_RL=[["0","Any"]].concat(LVSTEPS.filter(v=>v<=84).map(v=>[String(v),String(v)])); /* Rupture Level = monster level = drop (item) level; it decides which affix tiers can drop */
const EZ_KEEP=[["1","Best tier only"],["2","Best 2 tiers"],["3","Best 3 tiers"]]; /* how many of the tiers that can drop at that level a rule keeps */
const EZ_LINEIDS=new Set(DATA.lines.map(x=>x[1]));
const EZ_IDOLTXT=new Set(Object.keys(LINEN).filter(k=>k.indexOf("idol_")===0).map(k=>LINEN[k]));
const ezDef=()=>({lv:0,rl:0,tk:2,hl:1,idol:"match",hn:1,hm:1,hs:0,gems:0,ga:1,hr:0,st:0,pre:"",arch:{},keep:{core:1,runes:1,tsw:1},bld:null}); /* st: strictness extras for a filter without picks, 0 none, 1 hide Rare gear under item level 75, 2 keep only top-roll Rares from item level 82. gems: 0 no Gems rule (default, so old saves and codes do not change), 1 hide gems, 2 sell gems (game: a gem under a Gems Sell rule is sold on landing) */
function ezSane(o){
  o=o&&typeof o==="object"?o:{};const d=ezDef();
  const n=(v,lo,hi,df)=>{v=Math.round(+v);return Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):df;};
  const on=(v,df)=>v===undefined?df:(v?1:0);
  const s={lv:n(o.lv,0,1,d.lv),rl:+o.rl===90?84:LVSTEPS.includes(+o.rl)?+o.rl:d.rl,tk:n(o.tk,1,3,d.tk),hl:on(o.hl,d.hl),
    idol:["match","all","none"].includes(o.idol)?o.idol:d.idol,hn:on(o.hn,d.hn),hm:on(o.hm,d.hm),hs:on(o.hs,d.hs),gems:n(o.gems,0,2,d.gems),ga:on(o.ga,d.ga),hr:on(o.hr,d.hr),st:n(o.st,0,2,d.st),pre:typeof o.pre==="string"?o.pre.slice(0,24):d.pre,arch:{},keep:{}};
  EZ_ARCH.forEach(a=>{s.arch[a.k]=o.arch&&o.arch[a.k]?1:0;});
  if(o.arch&&o.arch.elem){s.arch.fire=s.arch.cold=s.arch.light=1;} /* older saves had one Elemental pick */
  if(o.arch&&o.arch.dot){s.arch.pois=s.arch.bleed=s.arch.ign=1;} /* ... and one Damage over time pick */
  if(o.arch&&o.arch.def){s.arch.armour=s.arch.evasion=s.arch.es=1;} /* ... and one Defences pick */
  if(o.idol==="orbit")s.arch.orbit=1; /* older saves had "only orbiting" as an Idol mode */
  ["core","runes","tsw"].forEach(k=>{s.keep[k]=on(o.keep&&o.keep[k],d.keep[k]);});
  s.bld=bzSane(o.bld); /* an imported build (see bzParse) */
  return s;
}
/* lines the game data knows, one per distinct text (same text = same line) */
function ezLines(ids,only){
  const seen=new Set(),out=[];
  ids.forEach(id=>{const t=LINEN[id];if(!t||!EZ_LINEIDS.has(id)||seen.has(t))return;if(only&&!only(id,t))return;seen.add(t);out.push(id);});
  return out;
}
/* the gear lines one pick really contributes, given all picks: an element pick drops its style-bound lines of a style that was not picked; Attacks / Spells bring their style-bound element lines only while no element is picked */
function ezEff(a,s){
  const S=[];if(s.arch.spell)S.push("spell");if(EZ_ATK.some(k=>s.arch[k]))S.push("attack");
  if(a.el)return a.ids.filter(id=>!EZ_ST[id]||!S.length||S.includes(EZ_ST[id]));
  if((a.k==="attack"||a.k==="spell")&&!EZ_ARCH.some(x=>x.el&&s.arch[x.k]))return a.ids.concat(EZ_ARCH.filter(x=>x.el).flatMap(x=>x.ids.filter(id=>EZ_ST[id]===a.k)));
  return a.ids;
}
const ezGearIds=(a,s)=>ezLines(ezEff(a,s));
const ezIdolIds=(a,s)=>ezLines(ezEff(a,s).concat(a.idol),(id,t)=>a.idol.includes(id)||(a.k!=="res"&&EZ_IDOLTXT.has(t))); /* Resists: an Idol with +2% Cold Resistance is not wanted, so the pick never matches Idols by text */
/* tier limit t for one gear line at Rupture Level rl: for each affix with this text, the best tier whose item level is <= rl, plus (keep-1) tiers; the loosest affix decides. 0 = no limit. */
function ezTP(ids){const parts=[];[ids.filter(x=>x.t!==99),ids.filter(x=>x.t===99)].forEach(g=>{for(let i=0;i<g.length;i+=MAXL.a){const c=g.slice(i,i+MAXL.a),m=Math.max(...c.map(x=>x.t));parts.push({p:c.map(x=>x.id),t:m===99?0:m});}});
  /* an unlimited line that has no more tiers than a limited rule's limit loses nothing there (a limit of T4 on a 4-tier line hides nothing), so it joins that rule instead of getting its own */
  const free=ids.filter(x=>x.t===99);
  free.forEach(x=>{if(!x.top)return;const host=parts.find(q=>q.t&&q.t>=x.top&&q.p.length<MAXL.a&&!q.own);if(!host)return;const own=parts.find(q=>!q.t&&q.p.includes(x.id));if(!own)return;own.p.splice(own.p.indexOf(x.id),1);host.p.push(x.id);});
  return parts.filter(q=>q.p.length);}
const ezTop=id=>{const t=LINEN[id];let top=0;AFF.forEach(a=>{if(!/^idol/i.test(a.id)&&LINEN[a.id]===t)top=Math.max(top,a.n);});return top;}; /* most tiers any gear affix of this line has (0 = unknown) */ /* lines without a known tier limit get their own rules, so they never lift the limit of the other lines */
function ezThr(id,rl,keep){
  if(!rl)return 0;const t=LINEN[id];let thr=0,top=0;
  AFF.forEach(a=>{if(/^idol/i.test(a.id)||LINEN[a.id]!==t)return; /* Idol affixes (also the idol_grand_* ones) never drop on gear, so they must not loosen a gear rule */
   top=Math.max(top,a.n);
    let kb=0;for(let k=1;k<=a.n;k++)if(tierLvl(a,k)<=rl){kb=k;break;}
    if(kb)thr=Math.max(thr,kb+keep-1);});
  if(thr&&top===1)return 1; /* a one-tier line is always T1, so it must not lift the limit of the rule it sits in */
  return thr&&thr<Math.min(top,EZ_TMAX)?thr:0;
}
/* pair cover (greedy): sets of up to MAXL.a lines so that every two of the items share a set. A set's tier is its highest cap; rules keep one tier each, so lines with a lower cap are only loosened by the set's tier. Deterministic. */
function coverSets(items){const n=items.length;if(!n)return[];if(n===1)return[{t:items[0].c,p:[items[0].id]}];
 let best=null;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const r=coverGreedy(items,i,j);if(!best||r.length<best.length)best=r;}
 return best;}
function coverGreedy(items,i0,j0){const n=items.length;
 const key=(i,j)=>i<j?i*n+j:j*n+i,unc=new Set();for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)unc.add(key(i,j));
 const out=[];let start=[i0,j0];
 for(;;){const S=start;start=null;
  for(;;){if(S.length>=MAXL.a)break;const mx=Math.max(...S.map(s=>items[s].c));let best=-1,bg=0,bd=0;
   for(let k=0;k<n;k++){if(S.includes(k))continue;let g=0;for(const s of S)if(unc.has(key(k,s)))g++;if(!g)continue;const d=Math.abs(items[k].c-mx);if(g>bg||(g===bg&&d<bd)){best=k;bg=g;bd=d;}}
   if(best<0)break;S.push(best);}
  for(const a of S)for(const b of S)if(a<b)unc.delete(key(a,b));
  out.push({t:Math.max(...S.map(s=>items[s].c)),p:S.map(s=>items[s].id)});
  let nx=null;for(let i=0;i<n&&!nx;i++)for(let j=i+1;j<n;j++)if(unc.has(key(i,j))){nx=[i,j];break;}
  if(!nx)break;start=nx;}
 return out;}
const ezChunks=ids=>{const p=[];for(let i=0;i<ids.length;i+=MAXL.a)p.push(ids.slice(i,i+MAXL.a));return p;};
/* Leveling tier steps. Item-level steps of the compiler (rule level 1..4 = <20, <40, <60, <75, 6 = 75+). Each step caps a line at the best tier that can drop at the step's LOWER item level plus keep-1 tiers, so the best droppable tier is never hidden. */
const LV_STEPS=[{lv:1,lo:1,n:"<20"},{lv:2,lo:20,n:"<40"},{lv:3,lo:40,n:"<60"},{lv:4,lo:60,n:"<75"},{lv:6,lo:75,n:"75+"}];
/* ids: [{id,t,top,c}] with c = cap per step (99 = no cap). Returns [{lv,n,parts}]. <20 .. <75 are nested, so a narrow step is only written where its cap is looser than the next wider one; when <75 and 75+ have the same cap one rule without a level covers both. */
function ezStages(ids,lvOn){
  const mkp=(list,ti)=>ezTP(list.map(x=>({id:x.id,top:x.top,t:ti(x)})).sort((a,b)=>a.t-b.t));
  if(!lvOn)return[{lv:0,n:"",parts:mkp(ids,x=>x.t)}];
  /* untiered lines (no tier limit at any step) would stay on for ever, so they run out with the Leveling range: the widest upper limit the compiler has is <75 (rule level 4), they join that step */
  const open=x=>x.c.every(v=>v===99),same=ids.filter(x=>x.c[3]===x.c[4]&&!open(x)),diff=ids.filter(x=>x.c[3]!==x.c[4]),un=ids.filter(open);
  const out=[];
  [0,1,2].forEach(k=>{const l=ids.filter(x=>x.c[k]>x.c[k+1]);if(l.length)out.push({lv:LV_STEPS[k].lv,n:LV_STEPS[k].n,parts:mkp(l,x=>x.c[k])});});
  const w=diff.concat(un);if(w.length)out.push({lv:4,n:"<75",parts:mkp(w,x=>x.c[3])});
  if(diff.length)out.push({lv:6,n:"75+",parts:mkp(diff,x=>x.c[4])});
  if(same.length)out.push({lv:0,n:"",parts:mkp(same,x=>x.c[4])});
  return out.filter(x=>x.parts.length);
}
function easyGen(s,pack,merge){
  s=ezSane(s);
  const notes=[],R=[],rl=s.rl;
  const mk=(o,name,fn)=>{const r=newRule(o);r.name=name.slice(0,NAME_MAX);if(fn)fn(r);R.push(r);return r;};
  const act=EZ_ARCH.filter(a=>s.arch[a.k]);
  const bz=bzEzRules(s.bld,s),hasB=bz.typed>0;bz.notes.forEach(x=>notes.push(x)); /* an imported build: its own rules per item type, they work like a gear pick */
  act.forEach(a=>{[a.ids,a.idol].forEach(l=>l.forEach(id=>{if(!EZ_LINEIDS.has(id)||!LINEN[id])notes.push("Line "+id+" is not in the game data of this page and was skipped.");}));});
  /* a line that two picks share (crit, for example) is listed once, under the first pick that has it, so it never wastes an a= slot or a rule */
  const own=()=>{const seen=new Set();return id=>{const t=LINEN[id];if(seen.has(t))return false;seen.add(t);return true;};};
  const og=own(),oi=own();
  const SKILL="skill_level"; /* one line text for skill_level, _bow and _2h; with the Leveling steps it is shown for every item, so it is taken out of the picks */
  const MAXRES=["max_fire_res91","max_cold_res91","max_lightning_res91","max_poison_res91"].filter(i=>LINEN[i]); /* maximum resistances: always shown (like skill levels), so they are taken out of the picks */
  if(s.lv&&LINEN[SKILL])og(SKILL);
  if(act.length||hasB)MAXRES.forEach(i=>og(i));
  /* Rupture Level -> tier: per line, the best tier that can drop at that level (tier item levels from the game data) plus how many tiers to keep. Lines are sorted by limit and grouped 6 per rule. */
  const gearA=act.map(a=>{const ids=ezGearIds(a,s).filter(og).map(id=>({id,t:ezThr(id,rl,s.tk)||99,top:ezTop(id),c:s.lv?LV_STEPS.map(z=>ezThr(id,z.lo,s.tk)||99):null})).sort((x,y)=>x.t-y.t);
    const parts=pack?[]:ezStages(ids,s.lv); /* sorted by limit, up to 6 per rule, the loosest line of a rule sets its limit */
    return{a,parts,ids};}).filter(x=>x.ids.length);
  let idolA=act.map(a=>({a,parts:ezChunks(ezIdolIds(a,s).filter(oi))})).filter(x=>x.parts.length);
  let gearP=gearA;
  /* too many rules: one shared list for all picks (up to 6 lines per rule across picks, one colour). The caller falls back to this only when the normal build is over the limit. */
  if(pack){
    const gi=gearA.flatMap(x=>x.ids),ii=idolA.flatMap(x=>x.parts.flat());
    const col=act[0]?act[0].col:6;
    gearP=gi.length?[{a:{n:"Gear picks",col},parts:ezStages(gi,s.lv)}]:[];
    idolA=ii.length?[{a:{n:"Idol picks",col},parts:ezChunks(ii)}]:[];
  }
  /* picks with the same colour share rules (any-of lines with the same action, colour and tier limit behave exactly like one rule), so 6 lines fill a rule even across picks */
  /* each pick keeps its own rules by default; picks of the same colour share rules only when the separate build would pass the rule limit (merge), and everything shares one list as the last step (pack) */
  if(!pack&&merge){
    const byCol=(list,get)=>{const m=new Map();list.forEach(x=>{const c=x.a.col;if(!m.has(c))m.set(c,{n:[],col:c,ids:[]});const g=m.get(c);g.n.push(x.a.n);g.ids.push(...get(x));});return[...m.values()];};
    gearP=byCol(gearA,x=>x.ids).map(g=>({a:{n:g.n.length>3?"Picks":g.n.join(" + "),col:g.col},parts:ezStages(g.ids,s.lv)}));
    idolA=byCol(idolA,x=>x.parts.flat()).map(g=>({a:{n:g.n.length>3?"Picks":g.n.join(" + "),col:g.col},parts:ezChunks(g.ids)}));
  }
  const rarHide=(s.hn||s.hm)?1:0;
  const white=gearA.length>0||hasB;
  const idolWhite=s.idol==="match"&&act.length>0; /* picks without Idol lines (Resists, for example) hide the Idols that do not match too */
  let why=white?(gearA.length?"Gear picks are on, so matching gear is kept and the rest of the gear is hidden.":"Your build is on, so gear with its lines is kept and the rest of the gear is hidden."):"Only a few things are hidden, so everything else stays shown.";
  const idolWhy=s.idol==="none"?" All Idols are hidden.":idolWhite?" Idols without your picked lines are hidden.":s.idol==="all"?" All Idols stay shown.":" Idols are not touched.";
  why+=idolWhy;
  if(act.length||hasB)why+=s.hm?" Match rules use Rarity Rare, because Magic is hidden.":" Match rules use any Rarity, because Magic is not hidden.";
  const anyHide=white||rarHide;
  /* 1 specials: the game's own End Game preset rules (kept above every hide so they are never caught) */
  if(s.keep.core)mk({type:13,action:3,colour:0},"Core-touched");
  if(s.keep.runes&&anyHide)mk({type:4,rarity:1,action:1},"Rune bases");
  if(s.keep.tsw&&anyHide){mk({type:16,rarity:3,level:6,action:2,colour:0},"Truesworn bases");mk({type:16,rarity:4,level:6,action:2,colour:0},"Truesworn bases Rare");} /* Rare Truesworn bases need their own rule: rarity 3 is Normal and Magic only */
  if(s.gems)mk({type:17,action:s.gems===2?4:0},s.gems===2?"Sell gems":"Hide gems"); /* a Gems rule only catches gems, so its place in the list does not matter */
  if(s.hr)mk({type:33,rarity:3,action:0},"Hide Normal and Magic Dwarven Runes"); /* Sell does not work on Dwarven Runes (in game, 25.11.2026), so Hide; it costs Dwarven Carving material. A rune rule only catches runes, so its place does not matter */
  /* 2 Idols: Type 0 does not cover Idols, so they get their own rules. Picks come first, the hide of the other Idols after them. */
  if(s.idol!=="none"&&(s.idol==="match"||s.hl))idolA.forEach(x=>x.parts.forEach((p,i)=>mk({type:14,rarity:0,action:s.hl?2:1,colour:x.a.col},"Idols: "+x.a.n+(x.parts.length>1?" "+(i+1)+"/"+x.parts.length:""),r=>msetList(r,"a",p))));
  mk({type:14,rarity:0,action:s.hl?3:2,colour:5},"Show T1 Idols",r=>mset(r,"t","1")); /* T1 Idols stay shown before any Idol hide. The tier limit on Idol rules works in game (confirmed 28.11.2026). */
  if(s.idol==="none"){mk({type:14,action:0},"Idols");if(act.some(a=>!a.ids.length))notes.push("Idol-only picks do nothing while all Idols are hidden.");}
  else if(idolWhite)mk({type:14,action:0},"Other idols");
  else if(s.idol==="all"&&!s.hl&&idolA.length)notes.push("Idols stay shown and Highlight is off, so Idol picks change nothing. Turn Highlight on or use Match my picks.");
  /* 3 hide normal / magic gear. With gear picks it comes after them (so shown Magic matches are never caught) and before the catch-all.
        Without picks it must come before the level-floor show rule, or Normal and Magic gear above the floor would be shown first. */
  const hideR=()=>{if(rarHide){const w=s.hn&&s.hm?"Normal and magic gear":s.hn?"Normal gear":"Magic gear";mk({type:0,rarity:s.hn&&s.hm?3:s.hn?1:2,action:s.hs?4:0},s.hs?"Sell "+w[0].toLowerCase()+w.slice(1):w);}};
  const ga=()=>{if(s.ga)gaRules().forEach(r=>R.push(r));};
  /* strictness extras (filters without gear picks; with picks the catch-all below already hides every other Rare). Always an explicit Rare rarity, never Any. */
  const stTop=()=>{if(s.st===2)mk({type:0,rarity:4,level:7,quality:2,action:s.hl?3:1,colour:4},"Keep top-roll Rares (item level 82+)");}; /* a tier highlight: it sits above the Ashen block */
  const stHide=()=>{
    if(s.st===1)mk({type:0,rarity:4,level:4,action:0},"Hide Rare gear under item level 75");
    if(s.st===2)mk({type:0,rarity:4,action:0},"Hide other Rare gear");
  };
  if(!white){bz.rules.forEach(r=>R.push(r));stTop();ga();stHide();hideR();} /* the Rare Ashen / Gnome-made block sits above every Hide and Sell */
  /* 4 gear picks and the level floor */
  if(white){
    bz.rules.forEach(r=>R.push(r)); /* the build first: its rules are per item type with their own tier limits */
    if(!gearA.length)stTop(); /* Spec 4.8: the strictness rules apply without Gear picks; with picks the catch-all hides the other Rares */
    gearP.forEach(x=>x.parts.forEach(st=>st.parts.forEach((q,i)=>mk({type:0,rarity:s.hm?4:0,action:s.hl?2:1,colour:x.a.col,level:st.lv},x.a.n+(st.n?" "+st.n:"")+(st.parts.length>1?" "+(i+1)+"/"+st.parts.length:""),r=>{if(q.t)mset(r,"t",String(q.t));msetList(r,"a",q.p);if(s.st===2&&q.t&&q.p.length>=2)mset(r,"n","2");}))));
    if(s.lv&&LINEN[SKILL])mk({type:0,rarity:s.hm?4:0,action:s.hl?2:1,colour:(act[0]||{col:4}).col},"Skill levels",r=>msetList(r,"a",[SKILL])); /* all skill levels (+1, +2, +3), whatever the tier or the item level */
    if(MAXRES.length)for(let i=0;i<MAXRES.length;i+=MAXL.a)mk({type:0,rarity:s.hm?4:0,action:s.hl?2:1,colour:(act[0]||{col:4}).col},"Max resistances"+(MAXRES.length>MAXL.a?" "+(i/MAXL.a+1):""),r=>msetList(r,"a",MAXRES.slice(i,i+MAXL.a)));
    ga();if(!gearA.length)stHide();hideR(); /* below the tier highlights of the picks, above the hides */
    /* the catch-all hide never uses Any rarity: it is written per rarity. Normal and Magic that the hide above did not take, then Rare. */
    /* Leveling: while you level, gear is an upgrade candidate, so the catch-all hide starts later (Normal and Magic from item level 20, Rare from 60) instead of hiding everything without a picked line from item level 1 */
    const fl=(r,lo)=>{if(s.lv)msetRng(r,"i",lo,0);};
    if(s.hn&&s.hm)mk({type:0,rarity:4,action:0},"Everything else",r=>fl(r,60)); /* Normal and Magic are already hidden above, so only Rares are left to hide */
    else{const rest=s.hn?2:s.hm?1:3;mk({type:0,rarity:rest,action:0},"Everything else: "+(rest===3?"Normal and magic":rest===1?"Normal":"Magic")+" gear",r=>fl(r,20));mk({type:0,rarity:4,action:0},"Everything else: Rare gear",r=>fl(r,60));}
  }
  if(act.length&&!gearA.length&&!white&&act.every(a=>!a.ids.length))notes.push("Your picks are Idol-only, so gear is not touched.");
  if(!pack&&R.length>EASY_PACK_LIMIT&&act.length){
    const g=merge?easyGen(s,true):easyGen(s,false,true);
    if(g.rules.length<R.length){g.notes.push(merge?"Too many rules for Easy Mode ("+EASY_PACK_LIMIT+"), so the picks share rules and one colour: "+R.length+" rules became "+g.rules.length+".":"Too many separate rules for Easy Mode ("+EASY_PACK_LIMIT+"), so picks of the same colour share rules: "+R.length+" rules became "+g.rules.length+".");return g;}
  }
  return{rules:R,mode:white?"white":"black",why,notes};
}
/* ---- state, hash and storage ---- */
function ezHash(str){let h=0x811c9dc5;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return h.toString(16);}
const ezHashF=f=>ezHash(encode(f).replace(/^BOFILTER:1,[^|]*/,""));
function ezLoad(){let o=null;try{o=JSON.parse(localStorage.getItem(EZ_KEY)||"null");}catch(e){}
  return{s:ezSane(o&&o.s),h:o&&typeof o.h==="string"?o.h:"",m:o&&o.m==="easy"?"easy":"adv",r:o&&o.r===1?1:0};}
function ezSave(){try{localStorage.setItem(EZ_KEY,JSON.stringify({s:EZ.s,h:EZ.h,m:EZ.m,r:EZ.r?1:0}));}catch(e){}}
const ezSnap=()=>EZ?{s:EZ.s,h:EZ.h}:null;
function ezRestore(f){if(f&&f.e&&f.e.s){EZ.s=ezSane(f.e.s);EZ.h=typeof f.e.h==="string"?f.e.h:"";ezSave();}if(f)delete f.e;}
const ezLinked=()=>!!EZ.h&&EZ.h===ezHashF(F);
/* ---- state label: preset name, "+ builds" chip, Custom ----
   A preset owns the hides, the tier limits, the level, the rule order and the Ashen block. The build buttons (arch) only add lines to keep, so they never change the label; they show as a "+ builds" chip.
   Changing anything the preset owns, or editing the filter outside Easy Mode, makes the state Custom. The presets are defined in EZ_PRESETS (id -> {name, short, vals}): Leveling, Endgame and Uber Strict. */
/* Strictness presets, from presets in data/easy-mode.json. A fresh copy, so the data file object stays untouched. */
const EZ_PRESETS=JSON.parse(JSON.stringify(EZ_DATA.presets));
const EZ_PRE_IDS=Object.keys(EZ_PRESETS);
const EZ_OWNED=["lv","rl","tk","hl","idol","hn","hm","hs","gems","ga","hr","st"];
/* the state after choosing a preset: everything the preset owns is reset, the build picks stay */
const ezPreset=(id,s)=>ezSane(Object.assign({},s,EZ_PRESETS[id].vals,{keep:{core:1,runes:1,tsw:1},pre:id,arch:s.arch}));
const ezOwnedChanged=(a,b)=>EZ_OWNED.some(k=>a[k]!==b[k])||["core","runes","tsw"].some(k=>a.keep[k]!==b.keep[k]);
function ezBadge(s,linked,hasHash){
  const builds=EZ_ARCH.filter(a=>s.arch[a.k]).length+(s.bld?1:0);
  if(hasHash&&!linked)return{label:"Custom",custom:true,builds:0,chip:""};
  if(!s.pre)return null;
  const p=EZ_PRESETS[s.pre];
  if(!p)return{label:"Custom",custom:true,builds:0,chip:""};
  return{label:p.name,custom:false,builds,chip:builds?"+ builds":""};
}

/* module boundary: imported bindings are read-only, so the shared mutable state is changed through these setters */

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
var EZ=ezLoad(); /* loads a saved imported build through bzSane, so it has to run after BZ_TYPES exists (before, a saved build broke the page start) */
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
export function setF(v){F=v;return v;}
export function bumpRev(){return ++REV;}
export function setLangId(v){LANG=v;return v;}
export function setDcRev(v){DC_REV=v;return v;}
export {coverSets,bzSane,bzPicks,bzRules,bzParse,bzEzRules,bzType,BZ_MODES,lineFit,baseLines,baseInType,redInType,idolLineId,EZ_EXCLUDED,REDLAB,DATA_BUILD,fixAn,defOf,MAXL,DATA,RAW_LINE,COND_LINE,cleanLineText,COLL,sortKey,byText,LINE_IDS,LINE_HAY,BASEN,REDN,LINEN,RED_IDS,LANGS,LX,DC_REV,LANG,dl,BASED,REDD,LINED,dItemName,PRIMAL_IDS,redIdOf,MAX_RULES,COPY,T,COLOURS,FIELDS,NEW_RULE,ALPHA,alphaKeep,nameOf,colOf,uid,newRule,MORE_ORDER,parseMore,moreStr,mval,mset,mrng,msetRng,mlist,msetList,hasRaw,ruleClash,anOnBasesOrReds,GA_COLOUR,GA_GM,GA_ASH,GA_IDS,gaRules,isGaRule,rulesIssues,encode,decode,LINEMAP,LEVEL,RAR,typeMatch,rollOk,moreMatch,matches,NEVER_HIDDEN,SIM,simRules,evaluate,REV,evalC,ARM,ARM_N,ARM_L,BASES,BASE_BY_ID,addBase,VARIANTS,VAR_IDS,SPECIAL,CHASE,AFF,TIERW,IDOL_G,IDOL_LV,IDOL,UNIQUES,UNIQUE_BY_ID,PRIMAL,GA,GAME_SOURCE,rnd,pick,wpick,CATKEYS,MISC,tierLvl,tierPick,rollMods,CLASSES,genItem,USER_CODE,GAME_PRESETS,PRESETS,F,LVSTEPS,rngText,EZ_KEY,EZ_ARCH,EZ_ST,EZ_ATK,EZ_GRP,EZ_RL,EZ_KEEP,EZ_TMAX,EZ_LINEIDS,EZ_IDOLTXT,ezDef,ezSane,ezLines,ezEff,ezGearIds,ezIdolIds,ezTP,ezThr,ezChunks,easyGen,ezHash,ezHashF,ezLoad,EZ,ezSave,ezSnap,ezRestore,ezLinked,EZ_PRESETS,EZ_PRE_IDS,ezPreset,EZ_OWNED,ezOwnedChanged,ezBadge,NAME_MAX};
