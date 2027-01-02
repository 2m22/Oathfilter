/* Logic tests: drop simulator: affix lines, tiers and sockets of a generated item. */
import {AFF,BASE_BY_ID,tierPick,t0Chance,moreMatch,genItem,ilvlRL,dropBases,mapMean,mapSizes,redPerMap} from "../js/filter-engine.js";
import {ok} from "./lib.mjs";

/* Riven T0 in the drop sim (game log 07.12.2026) */
{ ok(t0Chance(119)===0&&Math.abs(t0Chance(120)-.012)<1e-9&&Math.abs(t0Chance(200)-.04)<1e-9,"drop sim: T0 chance 1.2 % at 120, 4 % at 200, none below 120");
  ok(Math.abs(t0Chance(300)-.108)<.001,"drop sim: T0 chance about 10.8 % at 300");
  const many=rl=>{const o=[];for(let i=0;i<8000;i++)o.push(genItem({cls:"rarevaluable",n:3,lvl:84,rl}));return o;};
  const hit=many(300).filter(i=>i.mods.some(m=>m.t0));
  ok(hit.length>0&&hit.every(i=>i.kind!=="idol"&&i.mods.every(m=>!m.t0||m.tier===1)),"drop sim: T0 only on T1 lines of gear");
  ok(many(100).every(i=>i.mods.every(m=>!m.t0)),"drop sim: no T0 lines below Rupture Level 120");
  const r={rarity:0,type:0,level:0,line:0,quality:0,count:0,m:[["t","6"]]};
  ok(moreMatch(r,hit[0])&&!moreMatch(r,{...hit[0],mods:hit[0].mods.map(m=>({...m,t0:false}))}),"drop sim: a T0 lines rule matches only items with a T0 line"); }
/* affix tiers: ILvlMax and TierByDepth from affixes.json, best tier up to x2 (RivenRoll92) from the game log */
{ const a=AFF.find(x=>x.id==="life_large"),got=new Set();for(let i=0;i<20000;i++)got.add(tierPick(a,84,"any",1));
  ok([...got].sort().join()==="1,2,3,4,5","drop sim: T6 to T8 no longer drop at item level 84");
  ok([...Array(200)].every(()=>(t=>t===4||t===5)(tierPick(a,84,"bad"))),"drop sim: the two worst tiers that still drop");
  const share=(rl,idol)=>{let n=0,t=0;for(let i=0;i<20000;i++){const it=genItem(idol?{cls:"idol",size:1,lvl:84,rl}:{cls:"raremid",lvl:84,rl});if((it.kind==="idol")!==!!idol)continue;it.mods.forEach(m=>{if(m.tiers>1){n++;if(m.tier===1)t++;}});}return t/n;};
  const top=share(200),low=share(0),riven=share(300);
  ok(top>.06&&top<.09,"drop sim: at Rupture Level 200 about 7 % of multi-tier gear lines are T1 (worked out, not measured)");
  ok(riven>.115&&riven<.155,"drop sim: at Riven Tier 100 about 13 % are T1 (game log: 13.3 % of 1,201 lines, range 11.5 to 15.4)");
  ok(low<.06,"drop sim: without depth T1 stays rare");
  const t=[0,0,0,0,0,0];let n=0;while(n<12000){const it=genItem({real:true,rl:300});if(it.kind==="idol")it.mods.forEach(m=>{if(m.tiers>1){t[m.tier]++;n++;}});}
  ok([.24,.44,.22,.10].every((x,i)=>Math.abs(t[i+1]/n-x)<.03),"drop sim: Idol tiers at Riven Tier 100 are about 24/44/22/10 (game log: 22/48/18/11), got "+t.slice(1).map(x=>(100*x/n).toFixed(0)).join("/")); }
/* rune sockets by rarity (game logs): Magic none, Rare rarely one, white about as runes.json says; a Rune base has sockets */
{ const o=[];for(let i=0;i<40000;i++)o.push(genItem({real:true,lvl:84,rl:150}));
  const gear=o.filter(i=>i.kind!=="idol"&&i.kind!=="rune"&&i.rar!=="U"),of=r=>gear.filter(i=>i.rar===r),sh=r=>of(r).filter(i=>i.sock>0).length/of(r).length;
  ok(sh("M")===0&&sh("R")<.04&&of("R").every(i=>i.sock<=1),"drop sim: Magic has no sockets, a Rare at most one and rarely");
  ok(sh("N")>.15&&sh("N")<.3,"drop sim: about one white in five has sockets");
  ok(of("N").every(i=>i.runebase===i.sock>0)&&gear.every(i=>i.rar==="N"||!i.runebase),"drop sim: Rune bases are the white items with sockets");
  const at=lvl=>{let n=0;for(let i=0;i<3000;i++)if(genItem({real:true,lvl,rl:lvl}).sock>0)n++;return n;};
  ok(at(36)===0&&at(44)>0,"drop sim: no sockets below item level 40 (runes.json SocketFromML since patch 135)");
  const idols=lvl=>Array.from({length:3000},()=>genItem({real:true,lvl,rl:lvl})).filter(i=>i.kind==="idol").length;
  ok(idols(50)===0&&idols(62)>0,"drop sim: no Idols below level 58 (patch notes 135)"); }
/* item level by depth (log line ILvlRL) */
{ const want={50:50,70:70,80:70,84:71,100:73,105:74,120:76,150:80,155:81,163:82,176:83,177:84,201:84,300:84};
  Object.entries(want).forEach(([rl,il])=>ok(ilvlRL(+rl)===il,"drop sim: Rupture Level "+rl+" drops item level "+il+" (got "+ilvlRL(+rl)+")"));
  const many=(rl,n=6000)=>{const o=[];for(let i=0;i<n;i++)o.push(genItem({real:true,rl}));return o;};
  const mid=many(120),gear=mid.filter(i=>i.rar!=="U"),odd=gear.filter(i=>i.lvl!==76);
  ok(odd.length>0&&odd.every(i=>i.lvl===84&&i.rar==="R"&&i.kind!=="idol")&&Math.abs(odd.length/mid.length-.06)<.02,"drop sim: at RL 120 about 6 % of the drops keep the monster level, only Rare gear");
  ok(many(120,40000).filter(i=>i.rar==="U").every(i=>i.lvl===84),"drop sim: Reds keep the monster level");
  const low=many(50).filter(i=>i.rar!=="U"),up=low.filter(i=>i.lvl===52).length/low.length*mapMean(50);
  ok(low.every(i=>i.lvl===50||i.lvl===52)&&up>.5&&up<1.2,"drop sim: below RL 70 about one item per map has item level +2");
  ok(genItem({real:true,rt:100,forceRar:"R"}).lvl===84,"drop sim: a Riven Tier on its own works too"); }
/* bases: never above the item level, best three rungs, no Ronin Blades or mace with shield */
{ let high=0,bad=0,low=0,gw=0;const old=new Set(["belt","ring","amulet"]),jew=[];
  for(const rl of [12,45,90,130,200])for(let i=0;i<4000;i++){const it=genItem({real:true,rl});if(it.kind==="rune")continue;const b=BASE_BY_ID[it.baseId];
    if(it.rar!=="U"&&b.lvl>it.lvl)high++;if(it.rar!=="U"&&(it.sub==="dual"||it.sub==="macesh"||it.baseId==="idol_great"))gw++;
    if(rl===200&&it.rar!=="U"&&!/^ash_/.test(it.baseId)){ /* an Ashen item takes an Ashen base, which can sit one rung lower (1 of 60,000) */if(it.kind==="weapon"&&b.lvl<63)low++;if(["chest","helm","gloves","boots"].includes(it.kind)&&b.lvl<54)bad++;if(old.has(it.kind))jew.push(b.lvl);}}
  ok(high===0,"drop sim: no base above its item level");ok(gw===0,"drop sim: bases with drop weight 0 do not drop");
  ok(low===0&&bad===0,"drop sim: at item level 84 only the best three rungs of weapons and armour");
  const share=jew.filter(l=>l<49).length/jew.length;ok(share>.5&&share<.8,"drop sim: belts, rings and amulets of every level drop (game log: 27 of 42 below base level 49)");
  ok([...new Set(dropBases("weapon:bow",84).map(b=>b.lvl))].join()==="63,76,82"&&dropBases("weapon:dual",84).length===0,"drop sim: the bow ladder at 84"); }
/* the Fit rule of the API: damage lines of one item share a way of attacking and a damage type */
{ const fit=Object.fromEntries(AFF.filter(a=>a.fit).map(a=>[a.id,a.fit]));let two=0,bad=0;
  ok(Object.keys(fit).length>=80,"drop sim: the damage lines carry their Fit data");
  for(let i=0;i<8000;i++){const l=genItem({cls:i%2?"raremid":"rarevaluable",n:3,lvl:84,rl:200}).mods.map(m=>fit[m.id]).filter(Boolean);if(l.length<2)continue;two++;
    if(![0,1].every(k=>l[0][k].some(x=>l.every(f=>f[k].includes(x)))))bad++;}
  ok(two>1000&&bad===0,"drop sim: no item breaks the Fit rule ("+bad+" of "+two+")"); }
/* special bases and Reds by kind of map */
{ const many=(f,n=30000)=>{const o=[];for(let i=0;i<n;i++)o.push(genItem({real:true,...f}));return o;},g=l=>l.filter(i=>i.kind!=="idol"&&i.kind!=="rune"&&i.rar!=="U");
  const norm=many({rl:300}),core=many({rl:300,map:"core"}),gn=many({rl:150,map:"gnome"},10000),is=p=>i=>String(i.baseId).startsWith(p);
  ok(!norm.some(i=>i.core||is("gm_")(i)),"drop sim: no Core-touched and no Gnome-made on a normal map");
  const c=g(core).filter(i=>i.core).length/g(core).length;ok(c>.016&&c<.028,"drop sim: about 2.2 % of the gear on a Core map is Core-touched (got "+(100*c).toFixed(1)+" %)");
  const q=gn.filter(is("gm_")).length/gn.length*mapMean(150);ok(q>.7&&q<1.2,"drop sim: about one Gnome-made per Gnome Realm (got "+q.toFixed(2)+")");
  ok(norm.concat(core).filter(i=>i.rar!=="U"&&is("ash_")(i)).every(i=>i.rar==="N"&&i.sock>0)&&!many({rl:55},8000).some(i=>i.rar!=="U"&&is("ash_")(i)),"drop sim: Ashen only on white items with sockets, from RL 60");
  ok(![...norm,...core,...gn].some(i=>i.truesworn),"drop sim: no Truesworn items, they do not exist in the game");
  [[15,.061],[120,.038],[300,.009]].forEach(([rl,p])=>{const l=many({rl}),x=l.filter(i=>i.rar==="U").length/l.length*mapMean(rl);ok(redPerMap(rl)===p&&Math.abs(x-p)<Math.max(.004,p*.2),"drop sim: Reds per map at depth "+rl+": "+p+" (got "+x.toFixed(3)+")");});
  ok(redPerMap(2)===0&&mapSizes(300,true).length===16&&Math.abs(mapMean(300,true)-28.8)<.1&&Math.abs(mapMean(300)-5.4)<.1,"drop sim: map sizes from the logs"); }
/* the hero's weapons: 75 % lean (log line DropShare83) */
{ const sh=hero=>{let n=0,h=0;for(let i=0;i<30000;i++){const it=genItem({real:true,rl:200,hero});if(it.kind!=="weapon"||it.rar==="U")continue;n++;if(it.sub==="staff"||it.sub==="wand")h++;}return h/n;};
  const m=sh("Mage"),a=sh("");ok(m>.75&&m<.86&&a<.25,"drop sim: a Mage finds mostly staffs and wands ("+(100*m).toFixed(0)+" %), without a hero every kind is equal"); }
