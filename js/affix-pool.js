/* Which affix can be on which item type, as prefix or suffix. Read from the game data: base tags against affix tags, Idols by their groups. No DOM. */
import {AFF,BASES,DATA,IDOL,LINEN,idolLineId} from "./catalog.js";
import {defOf,typeMatch} from "./rule-match.js";
const DEFN=["","Armour","Evasion","Energy Shield","Armour + Evasion","Armour + ES","Evasion + ES"];
/* the id the pickers use for a text (several game ids can share one text) */
const PICK=new Map(DATA.lines.map(x=>[x[0],x[1]]));
/* Dwarven Runes: the affixes with BaseTags DwarvenRune in the game files (patch 132). These are the prefixes, the others are suffixes. That the game filters runes by named affixes is not tested. */
const RUNE_PRE=new Set("phys elemental spell melee projectile minion life mana es armour evasion dot_multi totem added_fire".split(" ").map(x=>"drune_"+x));
const rolls=(a,b)=>a.tags.some(x=>b.tags.includes(x))&&!a.ex.some(x=>b.tags.includes(x));
/* the part of an item type an affix can be limited to */
const part=b=>b.tags.includes("RuneDagger")?"Rune daggers":b.tags.includes("HolyMace")?"Holy maces":b.kind==="shield"?"Shields":b.kind==="tome"?"Foci":b.kind==="quiver"?"Quivers":["chest","helm","gloves","boots"].includes(b.kind)?DEFN[defOf(b.tags)]:"";
const FLAGS=new Set([0,13,15,16]); /* any gear, Core-touched, 4+ sockets, Truesworn: every gear affix */
const memo=new Map();
/* [{id, text, pre: 1 prefix | 2 suffix | 3 both, grand, only: [parts], not: [parts], sizes: [1-4]}]; only / not / sizes are filled when just a part of the type can have the affix */
function affixPool(t){
  if(memo.has(t))return memo.get(t);
  const m=new Map(),all=new Set();
  const add=(text,id,pre,g)=>{const x=m.get(text)||{id:PICK.get(text)||id,text,pre:0,g:new Set()};x.pre|=pre;if(g)x.g.add(g);m.set(text,x);};
  if(t===33)Object.keys(LINEN).filter(id=>id.startsWith("drune_")).forEach(id=>add(LINEN[id],id,RUNE_PRE.has(id)?1:2));
  else if(t===14){
    /** @type {any[][]} */(IDOL.groups).forEach(([n,ps,sizes])=>[...sizes].forEach(s=>{const id=idolLineId(n+"_"+s);if(LINEN[id])add(LINEN[id],id,ps==="P"?1:2,"smlx".indexOf(s)+1);}));
    AFF.forEach(a=>{if(a.id.startsWith("idol_grand_")&&LINEN[a.id])add(LINEN[a.id],a.id,a.type==="P"?1:2,"Grand");});
    AFF.forEach(a=>{if(a.id.startsWith("idol_engine_")&&LINEN[a.id])add(LINEN[a.id],a.id,1,4);}); /* only on the X-Large Idol */
  }else if(t!==17&&t!==4){
    const sig=new Map(),flag=FLAGS.has(t);
    BASES.forEach(b=>{if(b.kind!=="idol"&&b.kind!=="rune"&&(flag||typeMatch(t,b)))sig.set(b.tags.join(),b);});
    sig.forEach(b=>{const g=flag?"":part(b);all.add(g);AFF.forEach(a=>{const l=LINEN[a.id];if(l&&!/^idol/i.test(a.id)&&rolls(a,b))add(l,a.id,a.type==="P"?1:2,g);});});
  }
  const out=[...m.values()].map(x=>{
    const o={id:x.id,text:x.text,pre:x.pre,grand:false,only:[],not:[],sizes:[]},g=[...x.g];
    if(t===14){const n=g.filter(Number).sort();o.grand=!n.length;if(n.length<4)o.sizes=n;}
    else if(all.size>1&&g.length<all.size){const miss=[...all].filter(y=>y&&!g.includes(y)),has=g.filter(Boolean);if(!has.length||miss.length<has.length)o.not=miss;else o.only=has;}
    return o;});
  memo.set(t,out);return out;
}
export {affixPool};
