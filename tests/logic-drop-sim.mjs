/* Logic tests: drop simulator: affix lines, tiers and sockets of a generated item. */
import {AFF,tierPick,t0Chance,moreMatch,genItem} from "../js/filter-engine.js";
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
/* affix tiers: ILvlMax and TierByDepth from affixes.json, best tier x1.8 (Loot95) and up to x2 (RivenRoll92) from the game log */
{ const a=AFF.find(x=>x.id==="life_large"),got=new Set();for(let i=0;i<20000;i++)got.add(tierPick(a,84,"any",1));
  ok([...got].sort().join()==="1,2,3,4,5","drop sim: T6 to T8 no longer drop at item level 84");
  ok([...Array(200)].every(()=>(t=>t===4||t===5)(tierPick(a,84,"bad"))),"drop sim: the two worst tiers that still drop");
  const share=(rl,idol)=>{let n=0,t=0;for(let i=0;i<20000;i++){const it=genItem(idol?{cls:"idol",size:1,lvl:84,rl}:{cls:"raremid",lvl:84,rl});if((it.kind==="idol")!==!!idol)continue;it.mods.forEach(m=>{if(m.tiers>1){n++;if(m.tier===1)t++;}});}return t/n;};
  const top=share(200),low=share(0);
  ok(top>.10&&top<.16,"drop sim: at Rupture Level 200 about 12 % of multi-tier gear lines are T1 (game log: 13 %)");
  ok(low<.06,"drop sim: without depth T1 stays rare");
  ok(share(200,true)<.2,"drop sim: Idols keep their tier weights"); }
/* rune sockets by rarity (game logs): Magic none, Rare rarely one, white about as runes.json says; a Rune base has sockets */
{ const o=[];for(let i=0;i<40000;i++)o.push(genItem({real:true,lvl:84,rl:150}));
  const gear=o.filter(i=>i.kind!=="idol"&&i.kind!=="rune"&&i.rar!=="U"),of=r=>gear.filter(i=>i.rar===r),sh=r=>of(r).filter(i=>i.sock>0).length/of(r).length;
  ok(sh("M")===0&&sh("R")<.04&&of("R").every(i=>i.sock<=1),"drop sim: Magic has no sockets, a Rare at most one and rarely");
  ok(sh("N")>.15&&sh("N")<.3,"drop sim: about one white in five has sockets");
  ok(of("N").every(i=>i.runebase===i.sock>0)&&gear.every(i=>i.rar==="N"||!i.runebase),"drop sim: Rune bases are the white items with sockets"); }
