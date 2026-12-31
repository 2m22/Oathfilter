/* Rule matching: item types, line groups, which lines and bases fit a type, matches().
   Part of the filter engine (split from js/filter-engine.js, which re-exports everything as before). */
import {AFF,BASES,BASE_BY_ID,LINEN,UNIQUES,idolLineId} from "./catalog.js";
import {mlist,mrng,mval} from "./rule-format.js";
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
    case 0:return it.kind!=="idol"&&it.kind!=="rune"&&it.kind!=="sigil"; /* Any gear catches quivers (Patch 87) but not Dwarven Runes: those only match an explicit rule */ /* "Any gear" does not catch idols (game: tooltip named the Idols rule, not an earlier Any-gear rule) */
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
/* the text of an affix: Idol affixes carry other ids in the game files than in the filter (IdolLife_s / idol_life_s) */
const affText=a=>LINEN[a.id]||LINEN[idolLineId(a.id)];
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
  bySig.forEach(e=>AFF.forEach(a=>{if(!a.tags.some(x=>e.tags.includes(x))||a.ex.some(x=>e.tags.includes(x)))return;const l=affText(a);if(!l)return;if(e.hit)fits.add(l);if(e.miss)elsewhere.add(l);}));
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
function tagLines(tags){const k=tags.join(",");let r=TL_CACHE.get(k);if(!r){r=new Set();AFF.forEach(a=>{if(a.tags.some(x=>tags.includes(x))&&!a.ex.some(x=>tags.includes(x))){const l=affText(a);if(l)r.add(l);}});TL_CACHE.set(k,r);}return r;}
function baseLines(ids){const bs=(ids||[]).map(i=>BASE_BY_ID[i]).filter(Boolean);if(!bs.length)return null;const out=new Set();bs.forEach(b=>tagLines(b.tags).forEach(l=>out.add(l)));return out;}
const defOf=tags=>{const a=tags.includes("Armour"),e=tags.includes("Evasion"),z=tags.includes("EnergyShield");return a&&e?4:a&&z?5:e&&z?6:a?1:e?2:z?3:0;};
function rollOk(q,m){if(!q)return true;return q===1?m.tier<=2:m.tier<=1;}
function moreMatch(r,it){
  const t=+mval(r,"t")||0,n=+mval(r,"n")||0,s=+mval(r,"s")||0,g=+mval(r,"g")||0,gx=+mval(r,"gx")||0,rd=+mval(r,"r")||0,u=+mval(r,"u")||0;
  const tierOk=m=>!t||(t===6?!!m.t0:m.tier<=t); /* t=6 is "T0 lines" (Riven T0) */
  const k=+mval(r,"k")||0,dd=+mval(r,"d")||0;
  if(dd&&it.def!==dd)return false;
  const as=mlist(r,"a");
  /* t and n belong to the named lines when the rule has some (in-game test, Blood Reaver, 25.11.2026): t is checked on the named lines only, and n / Any N count the named lines that reach t (all named lines present when there is no t). Without named lines they run over every line on the item. k=1 only prefix lines, k=2 only suffix lines (confirmed in game). Top roll (quality) stays global: it is checked in matches(). */
  if(!as.length&&(t||n)){const c=it.mods.filter(m=>tierOk(m)&&(!k||m.pre===k)).length;if(c<Math.max(1,n))return false;}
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
    const hit=id=>it.mods.some(m=>m.lineLabel&&m.lineLabel===LINEN[id]&&tierOk(m)&&(!lim||!k||m.pre===k));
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
/* game texts (exe, Patch 87): "Gems show unless a Gems rule hides them", and a gem under a Sell rule is sold on landing (SellGems113). Uniques, runes, currency, gold and flasks are never hidden or sold. Dwarven Runes are not in that list: Hide works on them (in game, 08.12.2026), Sell does not (in game, 25.11.2026). */
const NEVER_HIDDEN=it=>it.rar==="U"||(it.kind==="misc"&&!it.gem);

export {LINEMAP,LEVEL,RAR,typeMatch,LF_CACHE,lineFit,baseOk,baseInType,RED_BASE,redInType,TL_CACHE,tagLines,baseLines,defOf,rollOk,moreMatch,matches,NEVER_HIDDEN};
