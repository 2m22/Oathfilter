/* Drop simulation: tier levels and weights, mod rolls, sample drops (genItem).
   Part of the filter engine (split from js/filter-engine.js, which re-exports everything as before). */
import {AFF,BASES,BASE_BY_ID,CATKEYS,CHASE,LINEN,SPECIAL,UNIQUES,VARIANTS,idolLineId,RIVEN_IDS} from "./catalog.js";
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
/* Loot95 rules, from the line the game writes into its log (07.12.2026): "from RL 10: keep white 0.50, magic 0.55, rare 0.95 -> 0.85 at RL 140, ...; best tier x1.80; rare lines 4/5/6 at 10/45/45%".
   Assumed, not confirmed: "level 10" is applied to the item level, "best tier x1.80" multiplies the weight of T1, Idols are left as before, and the Rare keep value falls evenly from 0.95 at Rupture Level 10 to 0.85 at 140. Without a Rupture Level the item level decides: 0.95 below 84, 0.85 at 84. */
const LOOT95={from:10,best:1.8,four:.10,five:.45,keepN:.50,keepM:.55,keepR:.95,keepRdeep:.85,deep:84,deepRL:140};
const rareLines=il=>{if(il<LOOT95.from)return 3+rnd(3);const x=Math.random();return x<LOOT95.four?4:x<LOOT95.four+LOOT95.five?5:6;};
/* Riven T0, from the game log (07.12.2026): a rolled T1 line is lifted to T0, 1.2 % at Rupture Level 120 up to 4.0 % at 200, past 200 1 % more (relative, compounding) per level. Only lines with a Riven row. The straight line between 120 and 200 and "T0 counts as T1" are assumed. Below 120 nothing is known, so nothing is lifted there. */
const RIVEN_SET=new Set(RIVEN_IDS);
const t0Chance=rl=>!rl||rl<120?0:rl<=200?.012+(rl-120)/80*.028:.04*Math.pow(1.01,rl-200);
/* Measured, not a known game rule: the log counters at Rupture Level 180-200 put roughly 27 to over 50 % of all drop lines on T1, far above what the tier weights give (about 7 %). The mechanic behind it is unknown. From item level 84 a gear line is T1 with this share (cautious end, decided 07.12.2026); the other tiers keep their weights among themselves. */
const T1_SHARE={from:84,share:.30};
/* tier choice for one affix; mode: any (by the game tier weights, T1 is the rarest), t1, t2 (T1-T2), bad (the two lowest tiers) */
function tierPick(a,lvl,mode,best,share){
  const ok=[];for(let t=1;t<=a.n;t++)if(tierLvl(a,t)<=lvl)ok.push(t);
  if(!ok.length)ok.push(a.n);
  let c=ok;
  if(mode==="t1")c=ok.filter(t=>t===1);else if(mode==="t2")c=ok.filter(t=>t<=2);else if(mode==="bad")c=ok.filter(t=>t>=a.n-1);
  if(mode&&mode!=="any")return c.length?c[rnd(c.length)]:(mode==="bad"?a.n:ok[0]);
  if(share&&ok.length>1&&ok[0]===1)return Math.random()<share?1:wpick(ok.slice(1),t=>tierW(a,t));
  return wpick(ok,t=>tierW(a,t)*(t===1&&best||1));
}
/* tp: {top:n lines forced to tiers[T1 or T1-T2], rest:mode for every other line} */
function rollMods(tags,lvl,want,maxEach,tp,best,share){
  tp=tp||{};
  const pool=AFF.filter(a=>!/_pen95_/.test(a.id)&&a.tags.some(t=>tags.includes(t))&&!a.ex.some(t=>tags.includes(t))&&a.lo<=lvl); /* pen95 lines are loaded only while a game switch is on (bPen95): Easy Mode knows their tiers, but they do not drop in the test */
  const mods=[],used=new Set();let p=0,s=0;
  const add=(a,mode)=>{
    used.add(a.group);a.type==="P"?p++:s++;
    const tier=tierPick(a,lvl,mode,best,share);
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
  idol:{label:"Idol",rar:"I"},
  gem:{label:"Gem",rar:"X"},
  drune:{label:"Dwarven Rune",rar:""}
};
/* Rarity by item level: scaling.json Loot.RarityWeights (read from the local game files, patch 108, 09.12.2026), linear between the Monster Level points and flat past the ends; they replace DropRarityWeights ("RarityWeights replace DropRarityWeights by item level", _doc of that block). Used by genItem({real:true,lvl}). */
const RARITY_ML=[[1,42.15,6.3,0.7,0],[4,40.75,7.245,1.1,0],[5,40.21375,7.728,1,0.000717],[7,39.46375,8.274,1.2,0.000717],[15,25.4485,9.996,3.22,0.002869],[25,15.03025,10.71,9.775,0.005],[35,11.6352,8.2687,13.5125,0.0065],[45,8.58465,8.4262,13.8,0.0075],[55,7.1635,8.505,13.8,0.0092],[65,3.873,8.505,10.7812,0.014344],[75,3.88125,8.505,10.7812,0.01793]];
function rarPick(ml,rl){let w;const R=RARITY_ML;if(ml<=R[0][0])w=R[0].slice(1);else if(ml>=R[R.length-1][0])w=R[R.length-1].slice(1);else for(let i=0;i<R.length-1;i++){const a=R[i],b=R[i+1];if(ml>=a[0]&&ml<=b[0]){const f=(ml-a[0])/(b[0]-a[0]);w=[1,2,3,4].map(k=>a[k]+(b[k]-a[k])*f);break;}}
  if(ml>=LOOT95.from)w=[w[0]*LOOT95.keepN,w[1]*LOOT95.keepM,w[2]*(rl?LOOT95.keepR+(LOOT95.keepRdeep-LOOT95.keepR)*Math.min(1,Math.max(0,(rl-LOOT95.from)/(LOOT95.deepRL-LOOT95.from))):ml>=LOOT95.deep?LOOT95.keepRdeep:LOOT95.keepR),w[3]];
  let x=Math.random()*(w[0]+w[1]+w[2]+w[3]);return x<w[0]?"N":(x-=w[0])<w[1]?"M":(x-=w[1])<w[2]?"R":"U";}
function genItem(f){
  f=f||{};const cl=f.cls?CLASSES[f.cls]:null;
  if(f.cls==="gem"||f.cls==="drune"){
    const gem=f.cls==="gem",rar=gem?"X":pick(["N","M","R"]),b=gem?null:BASE_BY_ID.dwarven_rune;
    return{id:uid(),name:gem?pick(["Skill Gem","Support Gem"]):{N:"Normal",M:"Magic",R:"Rare"}[rar]+" "+b.name,gem,rune:false,baseId:gem?undefined:b.id,kind:gem?"misc":"rune",sub:"",rar,lvl:gem?1:f.lvl||84,mods:[],core:false,sockets4Plus:false,truesworn:false,runebase:false,sock:0,grade:0,req:1,def:0,unsworn:false,cls:cl.label};
  }
  const x=Math.random()*100;
  if(!cl&&!f.real&&x<10){const mn=pick(MISC),rune=mn==="Rune of Reid",rt=1+rnd(6);return{id:uid(),name:rune?"Rune of Reid (tier "+rt+")":mn,gem:/ Gem$/.test(mn),rune,rtier:rt,kind:"misc",rar:"X",lvl:1,mods:[],sub:"",core:false,sockets4Plus:false,truesworn:false,runebase:false,sock:0,grade:0,req:1,label:rune?"rune · tier "+rt:/ Gem$/.test(mn)?"gem":"never hidden"};}
  const rar=f.forceRar?f.forceRar:cl?(cl.rar==="I"?(Math.random()<.5?"M":"R"):cl.rar):f.real?(f.lvl?rarPick(f.lvl,f.rl):(x<70?"N":x<95?"M":x<99.5?"R":"U")):(y=>y<44?"N":y<72?"M":y<94?"R":"U")(Math.random()*100); /* own roll: x already decided Misc above (x<10). f.real: the game drop weights 70 / 25 / 4.5 / 0.5 (scaling.json DropRarityWeights); without it the old guess 44 / 28 / 22 / 6 keeps the Drop Test busy */
  if(rar==="U"){
    const u=wpick(UNIQUES,redW),b=u.base; /* drop weight from the game files; weight 0 = very rare (estimate: a tenth of the smallest weight above 0, Mathies 24.12.2026) */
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
  const ml=Math.max(lvl,b.lvl),idol=b.kind==="idol",best=!idol&&ml>=LOOT95.from?LOOT95.best:1,share=!idol&&ml>=T1_SHARE.from?T1_SHARE.share:0;
  if(rar==="M")mods=rollMods(b.tags,ml,1+rnd(2),1,tp,best,share);
  if(rar==="R")mods=rollMods(b.tags,ml,Math.min(6,Math.max(idol?3+rnd(3):rareLines(ml),tp&&tp.top||0)),3,tp,best,share);
  const t0=idol?0:t0Chance(f.rl);if(t0)mods.forEach(m=>{if(m.tier===1&&RIVEN_SET.has(m.id)&&Math.random()<t0)m.t0=true;}); /* tier stays 1: a T0 line counts as T1 or better (assumed) */
  const nm={N:"Normal",M:"Magic",R:"Rare"}[rar];
  const sock=Math.random()<.06?4+rnd(3):rnd(4),tw=!f.plain&&Math.random()<.05,il=Math.max(lvl,b.lvl);
  return{id:uid(),name:nm+" "+b.name,def:defOf(b.tags),baseId:b.id,kind:b.kind,sub:b.sub,rar,lvl:il,mods,core:b.variant==="ct"||(!f.plain&&Math.random()<.04),cls:cl?(cl.rar==='I'?'Idol size '+f.size:cl.label+(cl.top==='n'?' '+mods.filter(m=>m.tier===1).length+'×T1'+(mods.filter(m=>m.tier===1).length<f.n?' (asked '+f.n+')':''):'')):'',sock,sockets4Plus:sock>=4,truesworn:tw,grade:tw?90+rnd(11):1+rnd(89),req:Math.max(1,Math.round(il*.8)),unsworn:rar==="R"&&Math.random()<.12,runebase:!f.plain&&rar==="N"&&Math.random()<.2,label:""}; /* 20 % of Normal items are Rune bases: a guess, the real share is not in the game files */
}

export {rnd,pick,wpick,MISC,tierLvl,TIERW_DEF,tierW,tierPick,rollMods,CLASSES,genItem,t0Chance};
