/* Drop simulation: tier levels and weights, mod rolls, sample drops (genItem).
   Part of the filter engine (split from js/filter-engine.js, which re-exports everything as before). */
import {AFF,BASES,BASE_BY_ID,CATKEYS,CHASE,LINEN,SPECIAL,TIERDEPTH,UNIQUES,VARIANTS,idolLineId,RIVEN_IDS} from "./catalog.js";
import {affixPool} from "./affix-pool.js";
import {uid} from "./rule-format.js";
import {LINEMAP,defOf} from "./rule-match.js";
/* sample drops: real names, levels, tags and affix groups come from the game catalog (js/catalog.js, data/game.json from the local game files).
   What is NOT in the game files: how often each base drops, how tiers are rolled, how many mods an item gets,
   which affix group belongs to which line group (LINEMAP) and whether unique mods count for line rules. */
const rnd=n=>Math.floor(Math.random()*n),pick=a=>a[rnd(a.length)];
function wpick(a,wf){let t=0;a.forEach(x=>t+=wf(x));let r=Math.random()*t;for(const x of a){r-=wf(x);if(r<=0)return x;}return a[a.length-1];}
const RED_W0=Math.min(...UNIQUES.filter(u=>u.w>0).map(u=>u.w))/10,redW=u=>u.w>0?u.w:RED_W0;
const MISC=["Rune of Reid","Gold","Currency","Flask","Skill Gem","Support Gem"];
/* an affix tier needs an item level (the real levels per tier come from the game files) */
function tierLvl(a,k){if(a.lv&&a.lv[k-1]!==undefined)return a.lv[k-1];return a.n===1?a.hi:Math.round(a.hi+(a.lo-a.hi)*(k-1)/(a.n-1));} /* real item levels from the game files; the even spread is only a fallback */
const TIERW_DEF=[250,450,700,1000,1000,1000,1000,1000];
const tierW=(a,t)=>a.tw&&a.tw[t-1]!==undefined?a.tw[t-1]:TIERW_DEF[Math.min(t-1,7)]; /* game weight of tier t; an affix without a table uses the default scheme */
/* Every number below names its proof. RULE: the game files, the public API or the game log state it. MEASURED: counted in 1,053 logged drops (30.12.2026 to 01.01.2027, builds 131 to 134, mostly one Mage). ASSUMED: a start value, not proven.
   Depth is one scale: Rupture Level 1 to 200, then Riven Tier n as 200 + n (the game's reward_clock.json counts the same way). */
const clampRL=rl=>Math.min(84,rl);
/* item level of a drop (RULE, log line ILvlRL, fits the logged drops): the Rupture Level up to 70, then held back: 70 at RL 80 up to 84 from RL 177 on. The monster level is min(RL, 84). */
const ilvlRL=rl=>rl<=70?rl:rl<=80?70:Math.min(84,Math.round(70+(rl-80)*.14));
/* lines of a Rare. ASSUMED from indirect counts: 2 or 3 up to item level 24, then 4/5/6 at 50/35/15 % (API, RareLines); items of a Guardian reward at 10/45/45 % (game log, Loot95G). */
const rareLines=(il,guardian)=>il<=24?2+rnd(2):4+wpick([0,1,2],i=>(guardian?[10,45,45]:[50,35,15])[i]);
/* Riven T0, from the game log (07.12.2026): a rolled T1 line is lifted to T0, 1.2 % at Rupture Level 120 up to 4.0 % at 200, past 200 1 % more (relative, compounding) per level. Only lines with a Riven row. The straight line between 120 and 200 and "T0 counts as T1" are assumed. Below 120 nothing is known, so nothing is lifted there. */
const RIVEN_SET=new Set(RIVEN_IDS);
const t0Chance=rl=>!rl||rl<120?0:rl<=200?.012+(rl-120)/80*.028:.04*Math.pow(1.01,rl-200);
/* Good tiers at depth (RULE, affixes.json TierByDepth): a tier k steps above T5 weighs x mult^k, k at most 3; mult by depth, straight line in between, constant past Riven Tier 100. Idols follow it too (MEASURED). On gear the best tier is heavier still: x1 at RL 85 up to x2 at RL 200 (log line RivenRoll92; the straight line is ASSUMED). MEASURED at Riven Tier 100: 13.3 % best tier on 1,201 lines, this gives 13 %. For RL 177 to 200 nothing is measured. */
function depthMult(rl){const p=TIERDEPTH;if(!rl||!p.length||rl<=p[0][0])return 1;
  for(let i=1;i<p.length;i++)if(rl<=p[i][0])return p[i-1][1]+(p[i][1]-p[i-1][1])*(rl-p[i-1][0])/(p[i][0]-p[i-1][0]);
  return p[p.length-1][1];}
const rivenBest=rl=>!rl||rl<=85?1:1+Math.min(1,(rl-85)/115);
/* tier choice for one affix; mode: any (by the game tier weights, T1 is the rarest), t1, t2 (T1-T2), bad (the two lowest tiers) */
function tierPick(a,lvl,mode,best,depth){
  const ok=[];for(let t=1;t<=a.n;t++)if(tierLvl(a,t)<=lvl&&!(a.mx&&lvl>a.mx[t-1]))ok.push(t);
  if(!ok.length)ok.push(a.n);
  let c=ok;
  if(mode==="t1")c=ok.filter(t=>t===1);else if(mode==="t2")c=ok.filter(t=>t<=2);else if(mode==="bad")c=ok.slice(-2);
  if(mode&&mode!=="any")return c.length?c[rnd(c.length)]:(mode==="bad"?a.n:ok[0]);
  return wpick(ok,t=>tierW(a,t)*(t===1&&best||1)*(depth>1?Math.pow(depth,Math.max(0,Math.min(3,5-t))):1));
}
/* tp: {top:n lines forced to tiers[T1 or T1-T2], rest:mode for every other line} */
/* The Fit rule (RULE from the API, not checked on drops): all damage lines of a found item share at least one way of attacking and one damage type. */
const fitWith=(a,f)=>{if(!a.fit||!f)return a.fit||f;const u=f[0].filter(x=>a.fit[0].includes(x)),t=f[1].filter(x=>a.fit[1].includes(x));return u.length&&t.length?[u,t]:false;};
function rollMods(tags,lvl,want,maxEach,tp,best,depth){
  tp=tp||{};let fit=null;
  const pool=AFF.filter(a=>!/_pen95_/.test(a.id)&&a.tags.some(t=>tags.includes(t))&&!a.ex.some(t=>tags.includes(t))&&a.lo<=lvl); /* pen95 lines are loaded only while a game switch is on (bPen95): Easy Mode knows their tiers, but they do not drop in the test */
  const mods=[],used=new Set();let p=0,s=0;
  const add=(a,mode)=>{
    used.add(a.group);a.type==="P"?p++:s++;fit=fitWith(a,fit);
    const tier=tierPick(a,lvl,mode,best,depth);
    mods.push({id:a.id,pre:a.type==="P"?1:2,lineLabel:LINEN[a.id]||LINEN[idolLineId(a.id)]||"",group:a.group,tier,tiers:a.n,lines:LINEMAP[a.group]||[]});
  };
  const full=a=>used.has(a.group)||(a.type==="P"?p>=maxEach:s>=maxEach)||fitWith(a,fit)===false;
  if(tp.top){ /* forced good lines first, from affixes that can reach T1 at this item level */
    let fp=pool.filter(a=>tierLvl(a,1)<=lvl);const multi=fp.filter(a=>a.n>1);if(multi.length>=tp.top)fp=multi;
    while(mods.length<tp.top&&(fp=fp.filter(a=>!full(a))).length)add(wpick(fp,x=>x.w),tp.tiers===1?"t1":"t2");
  }
  for(let l=pool;mods.length<want&&(l=l.filter(a=>!full(a))).length;)add(wpick(l,x=>x.w),tp.rest||"any");
  return mods;
}
/* Dwarven Rune affixes (affix-pool.js, from the game files): none on Normal, one on Magic, a prefix and a suffix on Rare. Tier weights from the game files at item level 84: T3 120, T4 400, T5 1000. */
function runeMods(rar){const P=affixPool(33),out=[];
  for(let k=0;k<({M:1,R:2}[rar]||0);k++){const a=pick(P.filter(y=>!k||y.pre!==out[0].pre)),w=Math.random()*1520;
    out.push({id:a.id,pre:a.pre,lineLabel:a.text,group:"",tier:w<120?3:w<520?4:5,tiers:5,lines:[]});}
  return out;}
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
  idol:{label:"Idol",rar:"I"},
  gem:{label:"Gem",rar:"X"},
  drune:{label:"Dwarven Rune",rar:""}
};
/* What falls on one map (MEASURED). sizes: items per logged map; gear: Normal / Magic / Rare in %; idol: Magic Idols per map; rune: Dwarven Runes per map (RL 100 to 199 from reward_clock.json).
   The log shows Rare Idols under random names, so they hide in its Rare gear and are taken out there. core: 16 Core maps at pressure 25. */
const MAPS={
  low:{sizes:[2,3,3,4,4,5,5,5,5,5,6,6,6,7,7,7,7,8,9],gear:[15,7,78],idol:0,rune:0},
  mid:{sizes:[2,2,3,3,3,4,4,4,4,4,4,5,5,5,6,6,6,6,6,6,7,7,7,7,7,8,8,11,12,12,12],gear:[17,6,76],idol:1.4,rune:0},
  high:{sizes:[3,3,4,4,4,5,6,6,6,6,6,7,8,8,8,8,8],gear:[8,10,82],idol:.5,rune:.165},
  riven:{sizes:[2,2,2,3,3,3,3,3,4,4,4,4,4,5,5,5,6,6,6,7,8,8,9,9,10,10,11],gear:[6,8,86],idol:.6,rune:.2},
  core:{sizes:[17,20,20,22,22,25,26,28,29,29,31,34,37,37,40,43],gear:[20,9,69],idol:6.4,rune:2.4}};
/* Rare share of all Idols: 17 % from RL 200 (MEASURED, 24 of 145), 4 % below (ASSUMED, 2 of 54) */
const RARE_IDOL={low:.04,high:.17};
const mapOf=(rl,core)=>core?MAPS.core:rl<20?MAPS.low:rl<100?MAPS.mid:rl<=200?MAPS.high:MAPS.riven;
/** items on one map, and how many there are on average @param {number} rl @param {boolean} [core] */
const mapSizes=(rl,core)=>mapOf(rl,core).sizes,mapMean=(rl,core)=>{const s=mapSizes(rl,core);return s.reduce((a,b)=>a+b,0)/s.length;};
/* a Red: chance per map, not a share of the items (RULE, reward_clock.json: Guardian, monsters and world events, no Danger bonus; about 3 expected and 3 found on 115 logged maps). Spread over the items of a map. Core maps add about 1 % for the Core Guardian (the sum is ASSUMED). */
const REDS=[[3,.020],[15,.061],[30,.048],[50,.051],[70,.038],[100,.038],[150,.030],[170,.020],[201,.017],[250,.014],[300,.009]];
const redPerMap=(rl,core)=>{let c=0;REDS.forEach(x=>{if(rl>=x[0])c=x[1];});return c+(core?.01:0);};
const DROPS={druneRL:100,druneRare:.13,rareFrom:5},IDOL_FROM=20; /* no Dwarven Runes below RL 100 (reward_clock.json); their Rare share is from the logs; no Rares below item level 5 */
/* what one real drop is: {what: red, rune, idol or gear, rar} */
function kindPick(rl,core,lvl){const M=mapOf(rl,core),mean=mapMean(rl,core),ri=rl<200?RARE_IDOL.low:RARE_IDOL.high,rare=M.idol*ri/(1-ri),gear=mean-M.idol-M.rune,g=M.gear;
  const red=redPerMap(rl,core)/mean;if(Math.random()<red)return{what:"red",rar:"U"};
  const o=[["rune","",rl<DROPS.druneRL?0:M.rune],["idol","M",M.idol],["idol","R",rare],["gear","N",gear*g[0]/100],["gear","M",gear*g[1]/100],["gear","R",Math.max(0,gear*g[2]/100-rare)]];
  const x=wpick(o,y=>y[2]);if(x[0]==="idol"&&lvl<IDOL_FROM)return{what:"gear",rar:x[1]};return{what:x[0],rar:x[1]};}
/* Core-touched: only on Core maps, 2.2 % of their gear (MEASURED, 7 of 318; 0 of 463 elsewhere). Ashen: from RL 60, 5 % of the white items with sockets, 30 % in a Guardian reward (RULE, log). Gnome-made: only in the Gnome Realms (RULE, game text), about one per map (ASSUMED, a plain guess). Truesworn (base grade 90 or more): 11 % of the gear below RL 80, 15 % from there (ASSUMED).
   named: some Rares between RL 71 and 179 keep the full monster level, 8 % of them, which is 6 % of all drops there (10 of 168 logged; the rate is ASSUMED, what triggers it is unknown). reward: a map reward below RL 70 has item level +2 (MEASURED, 25 of 25); one such item per map is ASSUMED. coreGuardian: share of a Core map's items that roll like a Guardian reward (ASSUMED, gives the 5.1 lines per Rare seen there). */
const SPECIALS={core:.022,ashenRL:60,ashen:.05,ashenGuardian:.30,gnomePerMap:1,tsw:rl=>rl<80?.11:.15,named:.08,rewardTo:69,coreGuardian:.65};
/* which gear slot drops: scaling.json Loot.SlotWeights; it lists no off hand, its weight is from the logs (about 6 %) */
const SLOTW={weapon:12,helm:10,chest:10,gloves:10,boots:10,belt:7,amulet:6,ring:10,shield:2,tome:2,quiver:1};
/* kinds of weapon a drop can be: the game gives Ronin Blades and mace with shield drop weight 0 */
const baseW=b=>b.w===undefined?1:b.w; /* item_bases.json DropWeight (weapons and Idols carry one) */
const DROPKEYS=CATKEYS.filter(k=>BASES.some(b=>b.kind+":"+b.sub===k&&baseW(b)>0));
/* weapons each hero uses (classes.json WeaponClasses). 75 % of the weapons lean to the hero (log line DropShare83; 15 of 19 logged weapons fit); without a hero every kind is equally likely */
const HEROES={Warrior:["sword2h","axe2h","mace2h","sword1h","axe1h","mace1h"],Mage:["staff","wand"],Necromancer:["scythe","wand","dagger"],Paladin:["mace1h","sword1h"],Ranger:["bow","dagger","sword1h"],Samurai:["sword1h","dagger","claw","fist"]};
const slotKey=hero=>{const kind=wpick(Object.keys(SLOTW),k=>SLOTW[k]),w=kind==="weapon"&&HEROES[hero]&&Math.random()<.75?HEROES[hero]:null;return w?"weapon:"+pick(w):pick(DROPKEYS.filter(k=>k.startsWith(kind+":")));};
/* which bases can drop at an item level (RULE, log: "a find takes one of the best 3 rungs"): weapons, armour and off hands only the three highest levels of their ladder, jewellery and belts everything up to the item level. A ladder is a row of bases with one id name (bow_1, bow_2 ...); shields split by defence and quivers as one ladder are ASSUMED. */
const ladderOf=b=>b.kind==="quiver"?"quiver":b.id.replace(/_\d+$/,"")+(b.kind==="shield"?":"+b.tags[b.tags.length-1]:"");
const ONLY_BEST=new Set(["weapon","chest","helm","gloves","boots","shield","tome","quiver"]),_cand=new Map();
function dropBases(key,lvl){const c=key+"@"+lvl;if(_cand.has(c))return _cand.get(c);
  let l=BASES.filter(b=>b.kind+":"+b.sub===key&&b.lvl<=lvl&&baseW(b)>0);
  if(l.length&&ONLY_BEST.has(l[0].kind)){const top={};l.forEach(b=>{const k=ladderOf(b);(top[k]=top[k]||new Set()).add(b.lvl);});
    Object.keys(top).forEach(k=>{top[k]=new Set([...top[k]].sort((x,y)=>y-x).slice(0,3));});l=l.filter(b=>top[ladderOf(b)].has(b.lvl));}
  _cand.set(c,l);return l;}
/* rune sockets: Items/runes.json Rules (SocketFromML, SocketChance, SocketWeights, MaxSockets); kinds without a MaxSockets row get none. That chance holds for white items (log: 22 of 98). How many: 10/25/35/30 % for 1 to 4 (ASSUMED from the log line SocketBand93, which also caps it: 2 below item level 35, 3 below 60; the API still lists 20/34/34/12). Game logs (1,518 gear drops): Magic never has a socket, a Rare about 2 % of the time and then exactly one (about 5 % of the socketable ones). */
const SOCK={from:15,chance:.45,rare:.05,weights:[10,25,35,30],max:{chest:4,helm:3,shield:3,tome:3},twoHand:new Set(["bow","sword2h","axe2h","mace2h","staff","scythe","dual","macesh"])};
function rollSockets(b,il,rar){const max=Math.min(il<35?2:il<60?3:4,b.kind==="weapon"?(SOCK.twoHand.has(b.sub)?4:3):SOCK.max[b.kind]||0);
  if(!max||il<SOCK.from||rar==="M"||Math.random()>=(rar==="R"?SOCK.rare:SOCK.chance))return 0;
  return rar==="R"?1:1+wpick([...Array(max).keys()],i=>SOCK.weights[i]);}
/* One sample item. f.real: a drop as the game makes it. f.rl: depth (RL, or 200 + Riven Tier), f.rt: the Riven Tier on its own; f.lvl: a fixed item level (0 or missing with f.real: it follows the depth).
   f.map: "core" or "gnome" for the two special kinds of map; f.guardian: an item of a Guardian reward; f.hero: key of HEROES; f.plain: no special bases. f.cls: a quick spawn. Without any of them: a colourful mix for tests, not the game's odds. */
function genItem(f){
  f=f||{};let cl=f.cls?CLASSES[f.cls]:null;
  if(f.rt)f={...f,rl:200+f.rt,rt:0};
  const RL=f.rl||0,core=f.map==="core",drop=!!f.real&&!cl,auto=drop&&!f.lvl&&RL>0;
  if(auto)f={...f,lvl:ilvlRL(RL)};
  const depthRL=RL||f.lvl||0,guardian=!!f.guardian||drop&&core&&Math.random()<SPECIALS.coreGuardian;
  /* a real drop at a level first picks what kind of thing falls */
  const kind=drop&&f.lvl&&!f.forceRar?kindPick(depthRL,core,f.lvl):null,idolDrop=!!kind&&kind.what==="idol";
  if(kind&&kind.what==="rune"){const b=BASE_BY_ID.dwarven_rune,rar=Math.random()<DROPS.druneRare?"R":"M";return{id:uid(),name:{M:"Magic",R:"Rare"}[rar]+" "+b.name,gem:false,rune:false,baseId:b.id,kind:"rune",sub:"",rar,lvl:f.lvl,mods:runeMods(rar),core:false,sockets4Plus:false,truesworn:false,runebase:false,sock:0,grade:0,req:1,def:0,unsworn:false,label:""};}
  if(f.cls==="gem"||f.cls==="drune"){
    const gem=f.cls==="gem",rar=gem?"X":pick(["N","M","R"]),b=gem?null:BASE_BY_ID.dwarven_rune;
    return{id:uid(),name:gem?pick(["Skill Gem","Support Gem"]):{N:"Normal",M:"Magic",R:"Rare"}[rar]+" "+b.name,gem,rune:false,baseId:gem?undefined:b.id,kind:gem?"misc":"rune",sub:"",rar,lvl:gem?1:f.lvl||84,mods:gem?[]:runeMods(rar),core:false,sockets4Plus:false,truesworn:false,runebase:false,sock:0,grade:0,req:1,def:0,unsworn:false,cls:cl.label};
  }
  const x=Math.random()*100;
  if(!cl&&!f.real&&x<10){const mn=pick(MISC),rune=mn==="Rune of Reid",rt=1+rnd(6);return{id:uid(),name:rune?"Rune of Reid (tier "+rt+")":mn,gem:/ Gem$/.test(mn),rune,rtier:rt,kind:"misc",rar:"X",lvl:1,mods:[],sub:"",core:false,sockets4Plus:false,truesworn:false,runebase:false,sock:0,grade:0,req:1,label:rune?"rune · tier "+rt:/ Gem$/.test(mn)?"gem":"never hidden"};}
  const rar=f.forceRar?f.forceRar:cl?(cl.rar==="I"?"M":cl.rar):kind?(kind.rar==="R"&&f.lvl<DROPS.rareFrom?"N":kind.rar):f.real?((x<70?"N":x<95?"M":x<99.5?"R":"U")):(y=>y<44?"N":y<72?"M":y<94?"R":"U")(Math.random()*100); /* own roll: x already decided Misc above (x<10). f.real without a level: the game drop weights 70 / 25 / 4.5 / 0.5 (scaling.json DropRarityWeights); without it the old guess 44 / 28 / 22 / 6 keeps the Drop Test busy */
  const top=auto&&rar==="U"?clampRL(RL):f.lvl||0,fits=x=>!top||x.lvl<=top,reds=rar==="U"?UNIQUES.filter(fits):[]; /* a chosen level caps reds and special bases; Reds keep the monster level (RULE, log line ILvlRL) */
  if(rar==="U"&&!reds.length&&!cl&&!f.forceRar)return genItem({...f,forceRar:"R"});
  if(rar==="U"){
    const u=wpick(reds.length?reds:UNIQUES,redW),b=u.base; /* drop weight from the game files; weight 0 = very rare (estimate: a tenth of the smallest weight above 0, Mathies 24.12.2026) */
    const il=drop&&top?Math.max(top,u.lvl):u.lvl,sk=rollSockets(b,il);
    return{id:uid(),name:u.name,def:defOf(b.tags),baseId:b.id,redId:u.id,kind:b.kind,sub:b.sub,rar:"U",lvl:il,mods:[],core:false,sock:sk,sockets4Plus:sk>=4,truesworn:false,runebase:false,grade:0,req:Math.max(1,Math.round(u.lvl*.8)),unsworn:Math.random()<.12,chase:CHASE.has(u.name),label:b.name+" · "+u.stats+(u.flag==="P"?" · primal":u.flag==="S"?" · signature":u.flag==="C"?" · chase":"")};
  }
  const key=idolDrop||cl&&cl.rar==="I"?"idol:":cl||f.real?slotKey(f.hero):pick(DROPKEYS);
  let lvl=1+rnd(84);if(cl&&cl.hi)lvl=84;if(f.lvl&&(cl||f.real))lvl=f.lvl; /* T1 and T2 of most affixes only roll at the top item level */
  if(auto&&!idolDrop){if(RL>70&&RL<180&&rar==="R"&&Math.random()<SPECIALS.named)lvl=clampRL(RL);
    else if(RL<=SPECIALS.rewardTo&&Math.random()<1/mapMean(RL,core))lvl+=2;}
  const cand=dropBases(key,lvl),idolPool=f.size?BASES.filter(q=>q.kind==="idol"&&q.tags.includes("Idol"+f.size)):null;
  let b=key.startsWith("idol:")?wpick(idolPool&&idolPool.length?idolPool:BASES.filter(q=>q.kind==="idol"),baseW):wpick(cand,baseW);
  const wild=!cl&&!f.real,special=!f.plain&&b.kind!=="idol",idol=b.kind==="idol"; /* wild: the test mix keeps special bases common */
  const swap=v=>{const l=(VARIANTS[b.id]||[]).filter(y=>y.variant===v&&y.lvl<=lvl);if(l.length)b=pick(l);return l.length>0;};
  let coreHit=special&&Math.random()<(wild?.04:core?SPECIALS.core:0);
  if(coreHit)swap("ct");
  else if(special&&(wild?Math.random()<.02:f.map==="gnome"&&Math.random()<SPECIALS.gnomePerMap/mapMean(depthRL))){const v=SPECIAL.filter(fits);if(v.length)b=pick(v);}
  else if(special&&wild&&Math.random()<.08)swap(Math.random()<.5?"ct":"ash");
  const sock=rollSockets(b,Math.max(lvl,b.lvl),rar);
  if(special&&!wild&&!b.variant&&rar==="N"&&sock&&depthRL>=SPECIALS.ashenRL&&Math.random()<(guardian?SPECIALS.ashenGuardian:SPECIALS.ashen))swap("ash");
  let mods=[];
  const tp=cl?{top:cl.top==="n"?f.n:cl.top,tiers:cl.tiers,rest:cl.rest}:null;
  const ml=Math.max(lvl,b.lvl),best=idol?1:rivenBest(RL),depth=depthMult(RL);
  if(rar==="M")mods=rollMods(b.tags,ml,1+rnd(2),1,tp,best,depth);
  if(rar==="R")mods=rollMods(b.tags,ml,Math.min(6,Math.max(idol?3+rnd(3):rareLines(ml,guardian),tp&&tp.top||0)),3,tp,best,depth);
  const t0=idol?0:t0Chance(RL);if(t0)mods.forEach(m=>{if(m.tier===1&&RIVEN_SET.has(m.id)&&Math.random()<t0)m.t0=true;}); /* tier stays 1: a T0 line counts as T1 or better (assumed) */
  const nm={N:"Normal",M:"Magic",R:"Rare"}[rar];
  const tw=special&&Math.random()<SPECIALS.tsw(depthRL),il=Math.max(lvl,b.lvl);
  return{id:uid(),name:nm+" "+b.name,def:defOf(b.tags),baseId:b.id,kind:b.kind,sub:b.sub,rar,lvl:il,mods,core:b.variant==="ct"||coreHit,cls:cl?(cl.rar==='I'?'Idol size '+f.size:cl.label+(cl.top==='n'?' '+mods.filter(m=>m.tier===1).length+'×T1'+(mods.filter(m=>m.tier===1).length<f.n?' (asked '+f.n+')':''):'')):'',sock,sockets4Plus:sock>=4,truesworn:tw,grade:tw?90+rnd(11):1+rnd(89),req:Math.max(1,Math.round(il*.8)),unsworn:rar==="R"&&Math.random()<.12,runebase:rar==="N"&&sock>0,label:""}; /* Rune base = a white item with sockets (assumed: the game files do not define the filter type) */
}

export {rnd,pick,wpick,MISC,tierLvl,TIERW_DEF,tierW,tierPick,rollMods,runeMods,CLASSES,HEROES,genItem,t0Chance,ilvlRL,mapSizes,mapMean,redPerMap,dropBases};
