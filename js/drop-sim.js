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
/* Loot95 rules, from the line the game writes into its log (07.12.2026, still written by patch 132): "best tier x1.80; rare lines 4/5/6 at 10/45/45%". Assumed: "level 10" is applied to the item level, "best tier x1.80" multiplies the weight of T1, Idols are left as before. */
const LOOT95={from:10,best:1.8,four:.10,five:.45};
const rareLines=il=>{if(il<LOOT95.from)return 3+rnd(3);const x=Math.random();return x<LOOT95.four?4:x<LOOT95.four+LOOT95.five?5:6;};
/* Riven T0, from the game log (07.12.2026): a rolled T1 line is lifted to T0, 1.2 % at Rupture Level 120 up to 4.0 % at 200, past 200 1 % more (relative, compounding) per level. Only lines with a Riven row. The straight line between 120 and 200 and "T0 counts as T1" are assumed. Below 120 nothing is known, so nothing is lifted there. */
const RIVEN_SET=new Set(RIVEN_IDS);
const t0Chance=rl=>!rl||rl<120?0:rl<=200?.012+(rl-120)/80*.028:.04*Math.pow(1.01,rl-200);
/* Good tiers at depth. TierByDepth (affixes.json Drop): a tier k steps above T5 weighs x mult^k, k at most 3, mult by Rupture Level, straight line in between. The game log adds "best tier up to x2.00" from RL 85 to 200 (RivenRoll92, on top of Loot95's x1.8; straight line assumed). Together they give 12 % best tier at RL 200, the log measured 13 %. */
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
function rollMods(tags,lvl,want,maxEach,tp,best,depth){
  tp=tp||{};
  const pool=AFF.filter(a=>!/_pen95_/.test(a.id)&&a.tags.some(t=>tags.includes(t))&&!a.ex.some(t=>tags.includes(t))&&a.lo<=lvl); /* pen95 lines are loaded only while a game switch is on (bPen95): Easy Mode knows their tiers, but they do not drop in the test */
  const mods=[],used=new Set();let p=0,s=0;
  const add=(a,mode)=>{
    used.add(a.group);a.type==="P"?p++:s++;
    const tier=tierPick(a,lvl,mode,best,depth);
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
/* What falls, measured in the game logs of patches 131/132 (01.01.2027, 710 item lines at item level 84): Idols 25 % of all items and always Magic, Dwarven Runes 7 % (reward_clock.json pays them from Rupture Level 100), Reds about 1 %, gear Rare 74 / Normal 17 / Magic 9. Used by genItem({real:true,lvl}). Log shares, not a known game rule. */
const DROPS={idol:.25,idolFrom:20,drune:.07,druneRL:100,druneRare:.13,red:.01,normal:.17,magic:.09,rareFrom:5};
function rarPick(ml){const x=Math.random();return x<DROPS.normal||(ml<DROPS.rareFrom&&x>=DROPS.normal+DROPS.magic)?"N":x<DROPS.normal+DROPS.magic?"M":"R";}
/* which gear slot drops: scaling.json Loot.SlotWeights; it lists no off hand, its weight is from the logs (about 6 %) */
const SLOTW={weapon:12,helm:10,chest:10,gloves:10,boots:10,belt:7,amulet:6,ring:10,shield:2,tome:2,quiver:1};
const slotKey=()=>{const kind=wpick(Object.keys(SLOTW),k=>SLOTW[k]);return pick(CATKEYS.filter(k=>k.startsWith(kind+":")));};
const baseW=b=>b.w||1; /* item_bases.json DropWeight (weapons and Idols carry one) */
/* rune sockets: Items/runes.json Rules (SocketFromML, SocketChance, SocketWeights, MaxSockets); kinds without a MaxSockets row get none. That chance holds for white items. Game logs (1,518 gear drops): Magic never has a socket, a Rare about 2 % of the time and then exactly one (about 5 % of the socketable ones). */
const SOCK={from:15,chance:.45,rare:.05,weights:[20,34,34,12],max:{chest:4,helm:3,shield:3,tome:3},twoHand:new Set(["bow","sword2h","axe2h","mace2h","staff","scythe","dual","macesh"])};
function rollSockets(b,il,rar){const max=b.kind==="weapon"?(SOCK.twoHand.has(b.sub)?4:3):SOCK.max[b.kind]||0;
  if(!max||il<SOCK.from||rar==="M"||Math.random()>=(rar==="R"?SOCK.rare:SOCK.chance))return 0;
  return rar==="R"?1:1+wpick([...Array(max).keys()],i=>SOCK.weights[i]);}
function genItem(f){
  f=f||{};let cl=f.cls?CLASSES[f.cls]:null;
  /* a real drop at a level first picks what kind of thing falls */
  let idolDrop=false;
  if(f.real&&f.lvl&&!cl&&!f.forceRar){const x=Math.random(),drune=(f.rl||0)>=DROPS.druneRL?DROPS.drune:0;
    if(x<drune){const b=BASE_BY_ID.dwarven_rune,rar=Math.random()<DROPS.druneRare?"R":"M";return{id:uid(),name:{M:"Magic",R:"Rare"}[rar]+" "+b.name,gem:false,rune:false,baseId:b.id,kind:"rune",sub:"",rar,lvl:f.lvl,mods:runeMods(rar),core:false,sockets4Plus:false,truesworn:false,runebase:false,sock:0,grade:0,req:1,def:0,unsworn:false,label:""};}
    idolDrop=f.lvl>=DROPS.idolFrom&&x<drune+DROPS.idol;}
  if(f.cls==="gem"||f.cls==="drune"){
    const gem=f.cls==="gem",rar=gem?"X":pick(["N","M","R"]),b=gem?null:BASE_BY_ID.dwarven_rune;
    return{id:uid(),name:gem?pick(["Skill Gem","Support Gem"]):{N:"Normal",M:"Magic",R:"Rare"}[rar]+" "+b.name,gem,rune:false,baseId:gem?undefined:b.id,kind:gem?"misc":"rune",sub:"",rar,lvl:gem?1:f.lvl||84,mods:gem?[]:runeMods(rar),core:false,sockets4Plus:false,truesworn:false,runebase:false,sock:0,grade:0,req:1,def:0,unsworn:false,cls:cl.label};
  }
  const x=Math.random()*100;
  if(!cl&&!f.real&&x<10){const mn=pick(MISC),rune=mn==="Rune of Reid",rt=1+rnd(6);return{id:uid(),name:rune?"Rune of Reid (tier "+rt+")":mn,gem:/ Gem$/.test(mn),rune,rtier:rt,kind:"misc",rar:"X",lvl:1,mods:[],sub:"",core:false,sockets4Plus:false,truesworn:false,runebase:false,sock:0,grade:0,req:1,label:rune?"rune · tier "+rt:/ Gem$/.test(mn)?"gem":"never hidden"};}
  const rar=f.forceRar?f.forceRar:cl?(cl.rar==="I"?"M":cl.rar):idolDrop?"M":f.real?(f.lvl?(Math.random()<DROPS.red?"U":rarPick(f.lvl)):(x<70?"N":x<95?"M":x<99.5?"R":"U")):(y=>y<44?"N":y<72?"M":y<94?"R":"U")(Math.random()*100); /* own roll: x already decided Misc above (x<10). f.real: the game drop weights 70 / 25 / 4.5 / 0.5 (scaling.json DropRarityWeights); without it the old guess 44 / 28 / 22 / 6 keeps the Drop Test busy */
  const top=f.lvl||0,fits=x=>!top||x.lvl<=top,reds=rar==="U"?UNIQUES.filter(fits):[]; /* a chosen level caps reds and special bases */
  if(rar==="U"&&!reds.length&&!cl&&!f.forceRar)return genItem({...f,forceRar:"R"});
  if(rar==="U"){
    const u=wpick(reds.length?reds:UNIQUES,redW),b=u.base; /* drop weight from the game files; weight 0 = very rare (estimate: a tenth of the smallest weight above 0, Mathies 24.12.2026) */
    const sk=rollSockets(b,u.lvl);
    return{id:uid(),name:u.name,def:defOf(b.tags),baseId:b.id,redId:u.id,kind:b.kind,sub:b.sub,rar:"U",lvl:u.lvl,mods:[],core:false,sock:sk,sockets4Plus:sk>=4,truesworn:false,runebase:false,grade:0,req:Math.max(1,Math.round(u.lvl*.8)),unsworn:Math.random()<.12,chase:CHASE.has(u.name),label:b.name+" · "+u.stats+(u.flag==="P"?" · primal":u.flag==="S"?" · signature":u.flag==="C"?" · chase":"")};
  }
  const key=idolDrop||cl&&cl.rar==="I"?"idol:":cl||f.real?slotKey():pick(CATKEYS);
  let lvl=1+rnd(84);if(cl&&cl.hi)lvl=84;if(f.lvl&&(cl||f.real))lvl=f.lvl; /* T1 and T2 of most affixes only roll at the top item level */
  let cand=BASES.filter(b=>b.kind+":"+b.sub===key&&b.lvl<=lvl&&b.lvl>=lvl-35);
  if(!cand.length)cand=BASES.filter(b=>b.kind+":"+b.sub===key&&b.lvl<=lvl);
  if(!cand.length)cand=BASES.filter(b=>b.kind+":"+b.sub===key).slice(0,1);
  const idolPool=f.size?BASES.filter(q=>q.kind==="idol"&&q.tags.includes("Idol"+f.size)):null;
  let b=key.startsWith("idol:")?wpick(idolPool&&idolPool.length?idolPool:BASES.filter(q=>q.kind==="idol"),baseW):wpick(cand,baseW);
  {const vs=VARIANTS[b.id];if(!f.plain){if(vs&&Math.random()<.08){const v=vs.filter(fits);if(v.length)b=pick(v);}else if(SPECIAL.length&&b.kind!=="idol"&&Math.random()<.02){const v=SPECIAL.filter(fits);if(v.length)b=pick(v);}}} /* f.plain: no Ashen / Gnome / Core variants, no Truesworn, no extra Core-touched. Their real share is not in the game files, the percentages here are guesses */
  let mods=[];
  const tp=cl?{top:cl.top==="n"?f.n:cl.top,tiers:cl.tiers,rest:cl.rest}:null;
  const ml=Math.max(lvl,b.lvl),idol=b.kind==="idol",best=!idol&&ml>=LOOT95.from?LOOT95.best*rivenBest(f.rl):1,depth=idol?1:depthMult(f.rl);
  if(rar==="M")mods=rollMods(b.tags,ml,1+rnd(2),1,tp,best,depth);
  if(rar==="R")mods=rollMods(b.tags,ml,Math.min(6,Math.max(idol?3+rnd(3):rareLines(ml),tp&&tp.top||0)),3,tp,best,depth);
  const t0=idol?0:t0Chance(f.rl);if(t0)mods.forEach(m=>{if(m.tier===1&&RIVEN_SET.has(m.id)&&Math.random()<t0)m.t0=true;}); /* tier stays 1: a T0 line counts as T1 or better (assumed) */
  const nm={N:"Normal",M:"Magic",R:"Rare"}[rar];
  const tw=!f.plain&&!idol&&Math.random()<.05,il=Math.max(lvl,b.lvl),sock=rollSockets(b,il,rar);
  return{id:uid(),name:nm+" "+b.name,def:defOf(b.tags),baseId:b.id,kind:b.kind,sub:b.sub,rar,lvl:il,mods,core:b.variant==="ct"||(!f.plain&&Math.random()<.04),cls:cl?(cl.rar==='I'?'Idol size '+f.size:cl.label+(cl.top==='n'?' '+mods.filter(m=>m.tier===1).length+'×T1'+(mods.filter(m=>m.tier===1).length<f.n?' (asked '+f.n+')':''):'')):'',sock,sockets4Plus:sock>=4,truesworn:tw,grade:tw?90+rnd(11):1+rnd(89),req:Math.max(1,Math.round(il*.8)),unsworn:rar==="R"&&Math.random()<.12,runebase:rar==="N"&&sock>0,label:""}; /* Rune base = a white item with sockets (assumed: the game files do not define the filter type) */
}

export {rnd,pick,wpick,MISC,tierLvl,TIERW_DEF,tierW,tierPick,rollMods,runeMods,CLASSES,genItem,t0Chance};
