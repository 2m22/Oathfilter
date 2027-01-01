/* Logic tests: drop simulator: what falls, how often, with which rarity. */
import {AFF,UNIQUES,tierPick,genItem} from "../js/filter-engine.js";
import {ok,eq} from "./lib.mjs";

/* Drop sim: the Loot95 rules of the game log (07.12.2026): Rare lines 4/5/6, best tier x1.8, white / magic / rare thinning (from level 10) */
{ const N=30000,gear=lvl=>{const out=[];while(out.length<N){const it=genItem({cls:"raremid",lvl});if(it.kind!=="idol")out.push(it);}return out;};
  const hi=gear(84),share=n=>hi.filter(i=>i.mods.length===n).length/N;
  ok(share(3)<.02,"drop sim: Rare gear from level 10 does not roll 3 lines");
  ok(Math.abs(share(4)-.10)<.03&&Math.abs(share(5)-.45)<.03&&Math.abs(share(6)-.45)<.03,"drop sim: Rare gear lines 4/5/6 at about 10/45/45");
  ok(gear(5).filter(i=>i.lvl<10).every(i=>i.mods.length<=5),"drop sim: below level 10 Rare gear keeps 3 to 5 lines");
  const a=AFF.find(x=>x.id==="life_large"),t1=best=>{let c=0;for(let i=0;i<200000;i++)if(tierPick(a,84,"any",best)===1)c++;return c/200000;};
  const tw=a.tw,tws=tw.reduce((x,y,i)=>a.mx&&84>a.mx[i]?x:x+y,0); /* tiers past their ILvlMax no longer drop */ok(Math.abs(t1()-tw[0]/tws)<.004,"drop sim: tier weights unchanged without the best-tier bonus");
  ok(Math.abs(t1(1.8)-1.8*tw[0]/(tws+.8*tw[0]))<.004,"drop sim: best tier is 1.8 times as heavy");
  let r=0,n=0;for(let i=0;i<N;i++){const it=genItem({real:true,lvl:84,plain:true});if(it.rar==="R")r++;n++;}
  ok(Math.abs(r/n-.54)<.02,"drop sim: at level 84 about 54 % of all drops are Rare gear (Idols 22 %, then 70 % Rare gear, 1 % Reds)"); }
/* what falls and with how many sockets (patch 132 logs and game files) */
{ const N=40000,o=[];for(let i=0;i<N;i++)o.push(genItem({real:true,lvl:84,rl:150}));
  const part=f=>o.filter(f).length/N;
  const max=i=>i.kind==="chest"||i.kind==="weapon"&&["bow","sword2h","axe2h","mace2h","staff","scythe","dual","macesh"].includes(i.sub)?4:["weapon","helm","shield","tome"].includes(i.kind)?3:0;
  ok(o.every(i=>i.sock<=max(i)),"drop sim: sockets stay within MaxSockets per slot, none on gloves, boots, jewellery, quivers or Idols");
  ok(o.some(i=>i.sock===4)&&o.filter(i=>i.kind==="boots").length>0,"drop sim: four sockets and boots both occur");
  ok(o.filter(i=>i.kind==="idol"&&i.rar!=="U").every(i=>i.rar==="M"),"drop sim: Idols drop Magic");
  ok(Math.abs(part(i=>i.kind==="idol")-.25)<.02&&Math.abs(part(i=>i.kind==="rune")-.07)<.01,"drop sim: about 25 % Idols and 7 % Dwarven Runes");
  ok(part(i=>i.kind==="weapon")<.15,"drop sim: weapons are one slot among many");
  ok([...Array(4000)].every(()=>(i=>i.kind!=="rune"||i.rar==="U")(genItem({real:true,lvl:84,rl:50}))),"drop sim: no Dwarven Runes below Rupture Level 100"); }

/* ---- drop-sim rarity distribution ---- */
{
  const origRandom=Math.random;
  let s=987654321;
  Math.random=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  try{
    const countRar=(n,arg)=>{
      const c={N:0,M:0,R:0,U:0,X:0};
      for(let i=0;i<n;i++){const r=genItem(arg).rar;c[r]=(c[r]||0)+1;}
      return c;
    };
    const pct=(k,n)=>((k/n)*100).toFixed(2)+"%";

    /* 1. Default Drop Test genItem(): X ~10%, N ~34%, M ~28%, R ~22%, U ~6% */
    const N=10000,d=countRar(N);
    eq(d.N+d.M+d.R+d.U+d.X,N,"drop-sim: default genItem() sums to N across N,M,R,U,X");
    ok(d.N>0&&d.M>0&&d.R>0&&d.U>0&&d.X>0,"drop-sim: default genItem() drops every rarity (N,M,R,U,X)");
    ok(d.X/N>=0.06&&d.X/N<=0.14,"drop-sim: default Misc share near 10% (got "+pct(d.X,N)+")");
    ok(d.N/N>=0.37&&d.N/N<=0.42,"drop-sim: default Normal share near 40% (44% of the 90% that are not Misc) (got "+pct(d.N,N)+")");
    ok(d.M/N>=0.24&&d.M/N<=0.32,"drop-sim: default Magic share near 28% (got "+pct(d.M,N)+")");
    ok(d.R/N>=0.18&&d.R/N<=0.26,"drop-sim: default Rare share near 22% (got "+pct(d.R,N)+")");
    ok(d.U/N>=0.03&&d.U/N<=0.09,"drop-sim: default Unique share near 6% (got "+pct(d.U,N)+")");

    /* 2. Realistic weights without level genItem({real:true}): 70 / 25 / 4.5 / 0.5, no Misc */
    const r0=countRar(N,{real:true});
    eq(r0.X,0,"drop-sim: real:true without level drops no Misc");
    eq(r0.N+r0.M+r0.R+r0.U,N,"drop-sim: real:true without level sums to N across N,M,R,U");
    ok(r0.N/N>=0.65&&r0.N/N<=0.75,"drop-sim: real:true Normal share near 70% (got "+pct(r0.N,N)+")");
    ok(r0.M/N>=0.20&&r0.M/N<=0.30,"drop-sim: real:true Magic share near 25% (got "+pct(r0.M,N)+")");
    ok(r0.R/N>=0.025&&r0.R/N<=0.07,"drop-sim: real:true Rare share near 4.5% (got "+pct(r0.R,N)+")");
    ok(r0.U/N>=0.001&&r0.U/N<=0.015,"drop-sim: real:true Unique share near 0.5% (got "+pct(r0.U,N)+")");

    /* 3. Realistic weights with level genItem({real:true, lvl:84}): rarPick + DROPS */
    const N84=15000,r84=countRar(N84,{real:true,lvl:84});
    eq(r84.X,0,"drop-sim: real:true lvl:84 drops no Misc");
    eq(r84.N+r84.M+r84.R+r84.U,N84,"drop-sim: real:true lvl:84 sums to N across N,M,R,U");
    ok(r84.R>r84.M&&r84.M>r84.N&&r84.N>r84.U,"drop-sim: real:true lvl:84 order Rare > Magic (with Idols) > Normal > Unique ("+r84.R+"/"+r84.M+"/"+r84.N+"/"+r84.U+")");
    ok(r84.U>0,"drop-sim: real:true lvl:84 drops at least one Unique (got "+r84.U+")");

    /* 4. Unique drop weight 0 = ultra rare, not never (RED_W0 = min(w>0)/10) */
    const zeroU=UNIQUES.filter(u=>u.w===0),posU=UNIQUES.filter(u=>u.w>0);
    ok(zeroU.length>0&&posU.length>0,"drop-sim: UNIQUES has both w===0 ("+zeroU.length+") and w>0 ("+posU.length+") entries");
    const zeroIds=new Set(zeroU.map(u=>u.id)),posIds=new Set(posU.map(u=>u.id));
    const NU=30000;
    let countZero=0,countPos=0,countU=0,countMisc=0;
    for(let i=0;i<NU;i++){
      const it=genItem({forceRar:"U"});
      if(it.rar==="U"){
        countU++;
        if(zeroIds.has(it.redId))countZero++;
        else if(posIds.has(it.redId))countPos++;
      }else if(it.rar==="X"){
        countMisc++;
      }
    }
    eq(countU+countMisc,NU,"drop-sim: forceRar U rolls only Unique or pre-branch Misc");
    ok(countU>NU*0.85,"drop-sim: forceRar U yields ~90% Unique drops without real:true (got "+countU+" of "+NU+")");
    eq(countZero+countPos,countU,"drop-sim: forceRar U accounts for all "+countU+" unique drops");
    ok(countZero>0,"drop-sim: w===0 uniques still drop, not never (got "+countZero+" of "+countU+")");
    const avgZero=countZero/zeroU.length,avgPos=countPos/posU.length;
    ok(avgZero<avgPos/5,"drop-sim: average drops per w===0 unique ("+avgZero.toFixed(2)+") is much smaller than per w>0 unique ("+avgPos.toFixed(2)+")");
  }finally{
    Math.random=origRandom;
  }
}
