/* Rule matching: item types, line groups, which lines and bases fit a type, matches().
   Part of the filter engine (split from js/filter-engine.js, which re-exports everything as before). */
import {AFF,BASES,BASE_BY_ID,LINEN,UNIQUES,idolLineId} from "./catalog.js";
import {mlist,mrng,mval} from "./rule-format.js";
/* how the page reads a rule: a best guess, not checked in the game */
/* affix group (data/game.json) -> the "Has a line" values it counts for */
const LINEMAP={life_large:[1],life:[1],life_pct_ng:[1],IdolLife:[1],minion_dmg:[3],minion_life:[3],minion_speed:[3],minion_pen:[3],minion_added_phys:[3],minion_added_fire:[3],minion_added_cold:[3],minion_added_lightning:[3],IdolMinion:[3],IdolMinionLife:[3],IdolMinionSpeed:[3],IdolMinionPen:[3],IdolMinionAdded:[3],move_speed:[4],ring_move_speed:[4],IdolMove:[4],skill_level:[5],skill_level_attack:[5],skill_level_spell:[5],spell_inc:[6],IdolSpell:[6],crit_global:[7],crit_multi:[7],IdolCrit:[7],IdolCritMulti:[7],attack_speed:[8],IdolAttackSpeed:[8],cast_speed:[9],IdolCastSpeed:[9],mana:[10],mana_regen:[10],IdolMana:[10],IdolManaRegen:[10],fire_added_local:[11],attack_added_fire:[11],fire_dmg_inc:[11],IdolFireDamage:[11],cold_added_local:[12],attack_added_cold:[12],cold_dmg_inc:[12],IdolColdDamage:[12],lightning_added_local:[13],attack_added_lightning:[13],lightning_dmg_inc:[13],IdolLightningDamage:[13],phys_inc_local:[14],phys_added_local:[14],attack_added_phys:[14],phys_dmg_inc:[14],phys_as_elem:[14],IdolPhys:[14],poison_dmg_inc:[15],attack_added_poison:[15],poison_added_local:[15],poison_chance:[15],ignite_chance:[15],IdolPoisonDamage:[15],IdolIgniteDamage:[15],str_flat:[20],dex_flat:[20],int_flat:[20],all_attr:[20],IdolStr:[20],IdolDex:[20],IdolInt:[20],es_global:[21],es_local:[21],defence_inc:[21],defence_inc_armour:[21],defence_inc_mixed:[21],flat_armour:[21],flat_evasion:[21],IdolEs:[21],IdolArmour:[21],IdolEvasion:[21],life_leech:[22],mana_leech:[22],es_leech:[22],life_regen:[22],life_on_kill132:[22],mana_on_kill132:[22],IdolRegen:[22],IdolManaLeech:[22],IdolLifeKill132:[22],area:[23],IdolArea:[23],bleed_chance:[24],dot_multi:[24],IdolBleedDamage:[24],IdolDotMulti:[24],curse_effect:[25],cooldown_recovery:[26],vow_effect98:[27],fire_res:[2,16],max_fire_res91:[2,16],IdolFireRes:[2,16],cold_res:[2,17],max_cold_res91:[2,17],IdolColdRes:[2,17],lightning_res:[2,18],max_lightning_res91:[2,18],IdolLightningRes:[2,18],poison_res:[2,19],max_poison_res91:[2,19],IdolPoisonRes:[2,19],all_res:[2,16,17,18,19],minion_crit:[3,7],minion_crit_multi:[3,7],IdolMinionCrit:[3,7],IdolMinionCritChance:[3,7]};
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
/* Both tests below read the rule once and return the test for an item: the rule check holds one rule against thousands of items, and reading the options anew each time froze the page. */
function moreMatcher(r){
  const num=k=>+mval(r,k)||0,t=num("t"),n=num("n"),s=num("s"),g=num("g"),gx=num("gx"),rd=num("r"),u=num("u"),k=num("k"),dd=num("d"),an=num("an");
  const tierOk=m=>!t||(t===6?!!m.t0:m.tier<=t); /* t=6 is "T0 lines" (Riven T0) */
  const[il,ih]=mrng(r,"i"),[ql,qh]=mrng(r,"q"),bs=mlist(r,"b"),notB=mval(r,"nb")==="1",rs=mlist(r,"rn"),notR=mval(r,"nr")==="1";
  const as=mlist(r,"a").map(id=>LINEN[id]),nas=mlist(r,"na").map(id=>LINEN[id]),all=mval(r,"all")==="1";
  const lim=t||n; /* k only narrows the lines while t or n is set, as before */
  const hasL=(it,l)=>it.mods.some(m=>m.lineLabel&&m.lineLabel===l);
  const hit=(it,l)=>it.mods.some(m=>m.lineLabel&&m.lineLabel===l&&tierOk(m)&&(!lim||!k||m.pre===k));
  return it=>{
    if(dd&&it.def!==dd)return false;
    /* t and n belong to the named lines when the rule has some (in-game test, Blood Reaver, 25.11.2026): t is checked on the named lines only, and n / Any N count the named lines that reach t (all named lines present when there is no t). Without named lines they run over every line on the item. k=1 only prefix lines, k=2 only suffix lines (confirmed in game). Top roll (quality) stays global: it is checked in matches(). */
    if(!as.length&&(t||n)){const c=it.mods.filter(m=>tierOk(m)&&(!k||m.pre===k)).length;if(c<Math.max(1,n))return false;}
    if(s&&it.sock<s)return false;
    if((il&&it.lvl<il)||(ih&&it.lvl>ih))return false;
    if((ql&&it.req<ql)||(qh&&it.req>qh))return false;
    if(g&&it.grade<g)return false;if(gx&&it.grade>=gx)return false;
    if(rd===1&&it.rar!=="U")return false;if(rd===2&&!(it.rar==="U"&&it.chase))return false;
    if(u===1&&it.unsworn)return false;if(u===2&&!it.unsworn)return false;
    if(bs.length&&bs.includes(it.baseId)===notB)return false;
    if(rs.length&&rs.includes(it.redId)===notR)return false;
    /* named lines: "any of them" by default, "all of them" with all=1 (shown in the game) */
    if(as.length){
      const c=as.filter(l=>hit(it,l)).length;
      if(!(all?c===as.length:c>=Math.max(1,an,n)))return false; /* All: every named line must reach t. Any: at least max(1, n, Any N) named lines do. */
    }
    return !nas.some(l=>hasL(it,l)); /* "Not these lines": none of them may be on the item */
  };
}
const moreMatch=(r,it)=>moreMatcher(r)(it);
function matcher(r){
  const rt=+mval(r,"rt")||0,rar=RAR[r.rarity]||"",lv=LEVEL[r.level]||LEVEL[0];
  let more=null; /* read only when an item gets that far */
  return it=>{
    if(it.rune)return !!rt&&it.rtier<=rt;
    if(rt)return false;
    if(it.gem)return r.type===17&&r.rarity===0&&r.level===0&&!r.line&&!r.quality&&!r.count&&!r.m.length; /* decided (Mathies, 22.11.2026): Gems are only handled with Rarity Any and no other condition; the game export is 1,17,0,0,0,<action>,... */
    if(!rar.includes(it.rar))return false;
    if(!typeMatch(r.type,it))return false;
    if(it.lvl<lv[0]||it.lvl>lv[1])return false;
    if(r.line||r.quality||r.count){
      const n=it.mods.filter(m=>(!r.line||m.lines.includes(r.line))&&rollOk(r.quality,m)).length;
      if(n<r.count+1)return false;
    }
    return (more||(more=moreMatcher(r)))(it);
  };
}
const matches=(r,it)=>matcher(r)(it);
/* game texts (exe, Patch 87): "Gems show unless a Gems rule hides them", and a gem under a Sell rule is sold on landing (SellGems113). Uniques, runes, currency, gold and flasks are never hidden or sold. Dwarven Runes are not in that list: Hide works on them (in game, 08.12.2026), Sell does not (in game, 25.11.2026). */
const NEVER_HIDDEN=it=>it.rar==="U"||(it.kind==="misc"&&!it.gem);

export {LINEMAP,LEVEL,RAR,typeMatch,LF_CACHE,lineFit,baseOk,baseInType,RED_BASE,redInType,TL_CACHE,tagLines,baseLines,defOf,rollOk,moreMatch,matcher,matches,NEVER_HIDDEN};
