/* The module cards: the built-in modules (modules.js) grouped into a few cards with choices. No DOM.
   A card only picks which built-in rules to take; choices that have no built-in module are generated the same way. */
import {BUILTIN,R,SLOTS,FAMS,armIds,TIER_IDX,ashRules,fitRules} from "./modules.js";
import {BASE_BY_ID,BASES,AFF,LINE_IDS,RIVEN_IDS,GA_GM,LINEN,CLR,mlist,uid} from "./filter-engine.js";

export const CARD_GROUPS=["Bases","Rares & idols","Reds, runes & more"];
const [BASE_G,RARE_G,MORE_G]=CARD_GROUPS;
const bi=id=>BUILTIN.find(m=>m.id===id);
const pick=(id,o)=>({rules:bi(id).build(),pos:bi(id).pos,...o});
const L=(text,rule,kind)=>({text,colour:rule.colour,kind:kind||["hide","show","hl","beam","sell","hide"][rule.action]||"show"});
const cards=[];
/* an option is [label, choices, multi, visible(o)]. multi: false = one index; true = 0 for All or several positions; "affix" = a list of affix texts the player picked */
const card=c=>cards.push(Object.assign({opts:[]},c));
/* a multi choice: 0 = All, a number = one entry, an array = several (1-based positions in list) */
const chosen=(v,list)=>{const l=[v].flat().filter(Boolean).sort((a,b)=>a-b);return l.length?l.map(j=>list[j-1]):list;};
export const optShown=(c,i,o)=>!c.opts[i][3]||c.opts[i][3](o);
/* every choice of a card that gives its own rules (hidden options stay at 0, affix picks stay empty) */
export const cardChoices=c=>{const seen=new Map(),walk=(o,i)=>{
  if(i===c.opts.length){const n=o.map((v,k)=>optShown(c,k,o)?v:0);seen.set(n.join(),n);return;}
  (c.opts[i][2]==="affix"?[[]]:c.opts[i][1].map((x,j)=>j)).forEach(v=>walk([...o,v],i+1));};walk([],0);return [...seen.values()];};
const basePrev=(o,r)=>mlist(r[0],"b").slice(0,2).map(id=>L(BASE_BY_ID[id].name,r[0]));

/* ---- affix texts: one filter id per text (matching goes by the text, so one id stands for all) ---- */
const idFor=(text,idol)=>(LINE_IDS[text]||[]).find(id=>idol?id.startsWith("idol_"):!/^(idol_|riven|drune_)/.test(id));
const GEAR_TEXTS=[...new Set(AFF.filter(a=>!/^idol/i.test(a.id)).map(a=>LINEN[a.id]).filter(t=>t&&idFor(t)))].sort();
const RIVEN_TEXTS=[...new Set(RIVEN_IDS.map(id=>LINEN[id]).filter(t=>t&&idFor(t)))].sort();
const IDOL_TEXTS=[...new Set(Object.keys(LINEN).filter(id=>id.startsWith("idol_")).map(id=>LINEN[id]))].sort();
const gearIds=texts=>texts.map(t=>idFor(t)).filter(Boolean);
export const AFFIX_COMMON=["X% increased Movement Speed","+X to maximum Life","+X% to Fire Resistance","+X% to Cold Resistance","+X% to Lightning Resistance","Minions deal X% increased Damage","X% increased Damage with Spells","X% increased Attack Speed"].filter(t=>LINEN&&idFor(t));

/* ---- Bases ---- */
const TN=["T1","T2","T1 + T2"],AT=["t1","t2","t12"];
const baseRule=(ids,name)=>({rules:[R({action:2,colour:CLR.base},{b:ids},name)],pos:"top"});
const armPick=o=>{
  const tk=AT[o[0]],slots=chosen(o[1],SLOTS),fams=chosen(o[2],FAMS);
  const s=slots.length===1?slots[0]:null,f=fams.length===1?fams[0]:null;
  const id=slots===SLOTS&&fams===FAMS?"arm-"+tk+"-all":tk==="t1"&&s&&fams===FAMS?"arm-t1-"+s[0]:tk==="t1"&&f&&slots===SLOTS?"arm-t1-"+f[0]:"";
  if(id)return pick(id);
  const nm=[fams===FAMS?"":fams.map(x=>x[1]).join(", "),slots===SLOTS?"Armour":slots.map(x=>x[1]).join(", "),"bases",TN[o[0]]].filter(Boolean).join(" ");
  return baseRule(armIds(TIER_IDX[tk],slots,fams),nm);
};
const FAM_LABELS=["All",...FAMS.slice(0,3).map(x=>x[1]),"Armour/Evasion hybrid","Armour/Energy Shield hybrid","Evasion/Energy Shield hybrid"];
card({id:"arm",group:BASE_G,name:"Armour bases",desc:"Best armour bases by slot and defence type.",
  opts:[["Base tier",TN],["Slot",["All",...SLOTS.map(x=>x[1])],true],["Defence",FAM_LABELS,true]],build:armPick,prev:basePrev});
/* Other bases: T1 is the highest item level of a type, T2 the next one. Shields count per defence type, as armour does. */
const topIds=(keys,tiers)=>keys.flatMap(([k])=>{
  const groups={};BASES.filter(b=>(b.sub||b.kind)===k).forEach(b=>{const g=k==="shield"?b.tags[b.tags.length-1]:"";(groups[g]=groups[g]||[]).push(b);});
  return Object.values(groups).flatMap(l=>{const lv=[...new Set(l.map(b=>b.lvl))].sort((a,b)=>b-a);return l.filter(b=>tiers.some(t=>b.lvl===lv[t])).map(b=>b.id);});
});
const typeBases=(id,name,desc,label,types,rulesName)=>card({id,group:BASE_G,name,desc,opts:[["Base tier",TN],[label,["All",...types.map(x=>x[1])],true]],
  build:o=>{const t=chosen(o[1],types);return baseRule(topIds(t,[[0],[1],[0,1]][o[0]]),(t===types?rulesName:t.map(x=>x[1]).join(", ")+" bases")+" "+TN[o[0]]);},prev:basePrev});
typeBases("weapon","Weapon bases","Best weapon bases by weapon type.","Weapon type",
  [["bow","Bows"],["claw","Claws"],["dagger","Daggers"],["dual","Dual blades"],["fist","Fist weapons"],["axe2h","Great axes"],["mace2h","Great maces"],["sword2h","Greatswords & spears"],["macesh","Mace & shield"],["axe1h","One-hand axes"],["mace1h","One-hand maces"],["sword1h","One-hand swords"],["scythe","Scythes"],["staff","Staves"],["wand","Wands"]],"Weapon bases");
typeBases("offhand","Off-hand & jewellery","Best shields, tomes, quivers, rings, amulets and belts.","Item",
  [["amulet","Amulets"],["belt","Belts"],["quiver","Quivers"],["ring","Rings"],["shield","Shields"],["tome","Tomes"]],"Off-hand and jewellery bases");
const SPECIAL_ITEMS=[["ash","Ashen"],["core","Core-touched"],["gm","Gnome-made"],["sock","4+ sockets"]];
const specialRules=(k,action,sound)=>{
  const o=x=>Object.assign(x,{action},sound?{sound}:{});
  if(k==="ash")return ashRules(action,sound);
  if(k==="core")return [R(o({type:13,colour:CLR.core}),{},"Core-touched")];
  if(k==="sock")return [R(o({type:15,colour:CLR.pick}),{},"4+ sockets")];
  return [R(o({type:0,rarity:0,colour:CLR.base}),{b:GA_GM},"Gnome-made")];
};
card({id:"special",group:BASE_G,name:"Special items",desc:"Ashen, Core-touched, Gnome-made and 4+ sockets.",
  opts:[["Items",["All",...SPECIAL_ITEMS.map(x=>x[1])],true],["Look",["Highlight","Beam","Beam + sound"]]],
  build:o=>{const[a,snd]=[[2],[3],[3,2]][o[1]];const items=chosen(o[0],SPECIAL_ITEMS);return {rules:[...items].sort((x,y)=>(x[0]==="ash"?1:0)-(y[0]==="ash"?1:0)).flatMap(([k])=>specialRules(k,a,snd)),pos:"top"};},
  prev:(o,r)=>chosen(o[0],SPECIAL_ITEMS).slice(0,2).map(([,n],i)=>L(n,r[Math.min(i,r.length-1)]))});

/* ---- Rares and Idols ---- */
const FROM=["My picks","Caster","Attack","Minion","Jewellery","Defence type"];
const from=(...n)=>o=>n.includes(FROM[o[0]]);
const RARE_SLOTS=[[5,"Helms"],[6,"Body armour"],[7,"Gloves"],[8,"Boots"],[1,"Weapons"],[9,"Off-hand"],[34,"Quivers"],[10,"Rings"],[11,"Amulets"],[12,"Belts"]];
const MINION=GEAR_TEXTS.filter(t=>/Minion/.test(t)),JEWEL=GEAR_TEXTS.filter(t=>/maximum Life|to (Fire|Cold|Lightning|Poison) Resistance|to all Elemental|to (Strength|Dexterity|Intelligence|all Attributes)/.test(t));
const slotTypes=v=>{if(![v].flat().filter(Boolean).length)return [[0,"Gear"]];/** @type {any[][]} */let l=chosen(v,RARE_SLOTS);
  /** @type {[number,string,number[]][]} */([[2,"Armour",[5,6,7,8]],[3,"Jewellery",[10,11,12]]]).forEach(([t,n,k])=>{if(k.every(x=>l.some(y=>y[0]===x)))l=[[t,n],...l.filter(y=>!k.includes(y[0]))];});return l;};
const rareRules=(slots,texts,tier,atLeast,label)=>slots.map(([type,sn])=>{
  const more={},ids=gearIds(texts),n=ids.length?Math.min(atLeast,ids.length):atLeast;
  if(ids.length)more.a=ids;if(tier)more.t=tier;if(n>1)more.n=n;
  return R({type,rarity:4,action:2,colour:CLR.pick},more,"Rare "+sn.toLowerCase()+(label?": "+label:""));});
const affixNames=t=>t.map(x=>x.replace(/^\+?X%? (to |increased )?/,"")).join(", ");
const rarePick=o=>{
  const f=FROM[o[0]];
  if(f==="Caster"){const pair=bi("caster-hide-attack").build(),el=o[5]?pick(["caster-fire","caster-cold","caster-lightning"][o[5]-1]).rules:[pair[0]];return {rules:o[6]?[...el,pair[1]]:el,pos:"top",split:!!o[6]};}
  if(f==="Attack")return pick(["melee-lines","bow-lines"][o[7]]);
  if(f==="Defence type")return pick("def-"+FAMS[o[8]][0]);
  const tier=o[4];
  if(f==="Minion")return {rules:rareRules(slotTypes(o[1]),MINION,tier,1,"minion"),pos:"top"};
  if(f==="Jewellery")return {rules:rareRules([[3,"Jewellery"]],JEWEL,tier,o[3]+1,"life, resistances, attributes"),pos:"top"};
  const texts=[o[2]||[]].flat().filter(x=>typeof x==="string");
  return {rules:rareRules(slotTypes(o[1]),texts,tier,o[3]+1,affixNames(texts)),pos:"top"};
};
card({id:"rare",group:RARE_G,name:"Rares with your affixes",desc:"Pick slot, affixes and tier, or start from a template.",
  opts:[["Start from",FROM],["Slot",["All",...RARE_SLOTS.map(x=>x[1])],true,from("My picks","Minion")],["Affixes",[],"affix",from("My picks")],["At least",["1 affix","2 affixes","3 affixes"],false,from("My picks","Jewellery")],
    ["Lowest tier",["Any","T1","T1 - T2","T1 - T3"],false,from("My picks","Minion","Jewellery")],["Element",["All spells","Fire","Cold","Lightning"],false,from("Caster")],["Flat attack damage",["Keep","Hide"],false,from("Caster")],
    ["Weapon",["Melee","Bow & quiver"],false,from("Attack")],["Defence",FAMS.map(x=>x[1]),false,from("Defence type")]],
  pool:GEAR_TEXTS,build:rarePick,prev:(o,r)=>{const f=FROM[o[0]];
    const t=f==="Caster"?["Rare Ruby Ring","Rare Ember Wand","Rare Hoarfrost Staff","Rare Storm Amulet"][o[5]]:f==="Attack"?(o[7]?"Rare Gravewind Bow":"Rare Cinder Greatsword"):f==="Defence type"?"Rare piece: "+FAMS[o[8]][1]:f==="Minion"?"Rare Minion gear":f==="Jewellery"?"Rare Ruby Ring":"Rare gear";
    return [L(t,r[0]),...(r[1]?[L(f==="Caster"?"Rare attack ring":f==="Attack"?"Rare Quiver":"Rare gear",r[1])]:[])];}});
card({id:"tier",group:RARE_G,name:"Top tier rolls",desc:"Rare gear with several high affixes.",opts:[["Wanted",["Two T1 prefixes","Two T1 suffixes","Three T1-T2"]]],
  build:o=>pick(["focus-t1-prefix","focus-t1-suffix","focus-high-tier"][o[0]]),prev:(o,r)=>[L("Rare Ruby Ring",r[0])]});
card({id:"riven",group:RARE_G,name:"Riven Lines",desc:"All Riven Lines, or only the ones you pick.",opts:[["Affixes",[],"affix"],["Look",["Beam + sound","Highlight"]]],pool:RIVEN_TEXTS,
  build:o=>{const texts=[o[0]||[]].flat().filter(x=>typeof x==="string"),more={t:6};if(texts.length)more.a=gearIds(texts);
    return {rules:[R(Object.assign({type:0,rarity:0,colour:CLR.top},o[1]?{action:2}:{action:3,sound:1}),more,"Riven Lines"+(texts.length?": "+affixNames(texts):""))],pos:"top"};},
  prev:(o,r)=>[L("Riven Line",r[0])]});
const SHAPES=[["1x1",["idol_pebble"]],["1x2 / 2x1",["idol_chisel","idol_ingot"]],["1x3 / 3x1",["idol_pick","idol_seam"]],["1x4 / 4x1",["idol_pillar","idol_tunnel"]],["2x2 Grand",["idol_ancestor"]]];
const THEMES=[["Minion",/Minion/],["Fire",/Fire(?! Resistance)/],["Cold",/Cold(?! Resistance)/],["Lightning",/Lightning(?! Resistance)/],["Poison",/Poison(?! Resistance)/],["Life",/^(?!.*Minion).*Life/],["Resistances",/Resistance/]];
card({id:"idols",group:RARE_G,name:"Idols",desc:"By shape, theme and T1 lines.",
  opts:[["Shape",["All",...SHAPES.map(x=>x[0])],true],["Theme",["All",...THEMES.map(x=>x[0])],true],["Lines",["Any tier","T1 only"]],["Look",["Highlight","Beam + sound"]]],
  build:o=>{const shapes=chosen(o[0],SHAPES),themes=chosen(o[1],THEMES),more={};
    if(shapes!==SHAPES)more.b=shapes.flatMap(x=>x[1]);
    if(themes!==THEMES)more.a=[...new Set(IDOL_TEXTS.filter(t=>themes.some(x=>x[1].test(t))))].map(t=>idFor(t,true)).filter(Boolean);
    if(o[2])more.t=1;
    const nm=["Idols",shapes===SHAPES?"":shapes.map(x=>x[0]).join(", "),themes===THEMES?"":themes.map(x=>x[0]).join(", "),o[2]?"T1":""].filter(Boolean).join(" ");
    return {rules:[R(Object.assign({type:14,rarity:0,colour:CLR.top},o[3]?{action:3,sound:1}:{action:2}),more,nm)],pos:"top"};},
  prev:(o,r)=>[L("Great Idol",r[0]),L("Pebble Idol",r[0])]});

/* ---- Reds, runes and the rest ---- */
card({id:"reds",group:MORE_G,name:"Reds",desc:"Chase reds with a beam, all other reds highlighted.",
  opts:[["Show",["All reds","Only Chase reds","Only other reds"]],["Chase look",["Red beam","White beam + chime","Only Fourth Spark"],false,o=>o[0]!==2]],
  build:o=>{const chase=()=>pick(["chase-beam","chase-gold","chase-p87"][o[1]]).rules,other=()=>pick("red-all").rules;
    return o[0]===2?pick("red-all"):{rules:o[0]===1?chase():[...chase(),...other()],pos:"top"};},
  prev:(o,r)=>o[0]===2?[L("Named unique",r[0])]:[L("Chase unique",r[0]),...(o[0]?[]:[L("Named unique",r[r.length-1])])]});
const RUNE_R=[[1,"Normal"],[2,"Magic"],[4,"Rare"]];
card({id:"runes",group:MORE_G,name:"Dwarven Runes",desc:"By rarity: highlight, hide or salvage.",
  opts:[["Rarity",["All",...RUNE_R.map(x=>x[1])],true],["Do",["Highlight","Beam + sound","Hide","Salvage"]]],
  build:o=>{const sel=chosen(o[0],RUNE_R),all=sel===RUNE_R||sel.length===3,hide=o[1]>1;
    if(all&&!hide)return pick(["runes-dwarven-hl","runes-dwarven-beam"][o[1]]);
    /* Hide and Salvage get one rule per rarity group, never Any rarity (as in Quick Setup) */
    const v=sel.map(x=>Number(x[0])),rar=[...(v.includes(1)&&v.includes(2)?[3]:v.filter(x=>x<3)),...(v.includes(4)?[4]:[])];
    const look=[{action:2,colour:CLR.base},{action:3,colour:CLR.base,sound:2},{action:0},{action:5}][o[1]];
    return {rules:rar.map(x=>R(Object.assign({type:33,rarity:x},look),{},["Highlight","Beam","Hide","Salvage"][o[1]]+" "+({1:"Normal",2:"Magic",3:"Normal and Magic",4:"Rare"})[x]+" Dwarven Runes")),pos:hide?"end":"top"};},
  prev:(o,r)=>[L("Dwarven Rune",r[0])]});
card({id:"gems",group:MORE_G,name:"Gems",desc:"Hides or sells every gem.",opts:[["Gems",["Hide","Sell"]]],
  build:o=>pick(["gems-hide","gems-sell"][o[0]]),prev:(o,r)=>[L("Gem",r[0])]});
card({id:"cleanup",group:MORE_G,name:"Hide weak gear",desc:"One card for every strictness. Core-touched and Rune bases stay visible.",opts:[["How strict",["Normal","Normal + Magic","Leveling","Mapping","Endgame","Only weak quivers"]]],
  build:o=>pick(["trash-normal","trash-nm","trash-leveling","trash-mid","trash-endgame","quiver-hide-nm"][o[0]]),
  prev:(o,r)=>o[0]===5?[L("Magic Quiver",r[0])]:[L("Normal Ring",r[2]),...(o[0]?[L("Magic Bow",r[2])]:[]),...(o[0]>2?[L(o[0]>3?"Rare, level 74":"Rare, level 59",r[r.length-1])]:[])]});
export const CARDS=cards;
/* the rules of a card with the chosen options o (one index per option), split to the list limits; pos is where the module wants to sit */
export function cardModule(c,o){
  const b=c.build(o),f=fitRules(b.rules);f.rules.forEach(r=>{r.id=uid();});
  const label=c.opts.map(([,v,m],i)=>!optShown(c,i,o)||m==="affix"?"":[o[i]].flat().map(j=>v[j]).join(", ")).filter(Boolean).join(", ");
  return {name:c.name+(label?": "+label:""),rules:f.rules,notes:f.notes,pos:b.pos,split:b.split};
}
export const cardPreview=(c,o)=>c.prev(o,c.build(o).rules);
