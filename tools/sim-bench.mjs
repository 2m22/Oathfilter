/* Drop benchmark: how many drops does a filter show or highlight? Headless, seedable, parallel (worker_threads).
   node tools/sim-bench.mjs [--n 1000000] [--seed 7] [--ilvl 70-84] [--rl 200] [--workers 8]
        [--modes endgame,uber] [--picks "none;fire;fire+life"] [--code "BOFILTER:..."] [--vals tk=1,rl=84] [--legacy] [--specials] [--names]
   Items come from genItem({real:true}): what falls and how rare from the game logs of patch 132 (js/drop-sim.js, DROPS: Idols, Dwarven Runes, Reds, gear 70 / 20 / 10), slots by scaling.json SlotWeights, rune sockets from runes.json, affix tiers by the
   game tier weights (T1 250, T2 450, T3 700, the rest 1000, only tiers that fit the item level (and not past their highest item level); from level 10 T1 is 1.8 times as heavy and Rare gear has 4 / 5 / 6 lines). NOT from the game files, so only guesses:
   the item level spread (--ilvl, uniform). --rl sets the Rupture Level of the drops (tier odds, Riven Lines, Dwarven Runes); rl in --vals is only the preset's item level gate.
   Also guessed: The share of Ashen, Gnome-made,
   Core-touched and Truesworn bases is not in the files either (Ashen, Core and Gnome bases have drop weight 0): without --specials the items are plain bases, so the
   table shows what the filter does with ordinary Rares. With --specials the old guesses (8 % variants, 2 % special, 4 % Core, 5 % Truesworn) are added.
   Output: per scenario the share of Rares (and of all gear) that stay visible and that are highlighted, plus the rules that highlight most. */
import {Worker,isMainThread,parentPort,workerData} from "node:worker_threads";
import os from "node:os";
import * as E from "../js/filter-engine.js";

const arg=(k,d)=>{const i=process.argv.indexOf("--"+k);return i<0?d:process.argv[i+1]===undefined||process.argv[i+1].startsWith("--")?true:process.argv[i+1];};
const norm=n=>n.replace(/ \d+\/\d+$/,"").replace(/ \d+$/,"");

function scenarios(o){
  const list=[];
  if(o.code)String(o.code).split(";").forEach((c,i)=>list.push({name:"code "+(i+1),rules:E.decode(c.trim()).filter.rules}));
  else{
    const picks=String(o.picks).split(";").map(x=>x.trim());
    for(const m of String(o.modes).split(","))for(const p of picks){
      const arch={};if(p&&p!=="none")p.split("+").forEach(k=>{arch[k]=1;});
      const v={};String(o.vals||"").split(",").filter(Boolean).forEach(kv=>{const[k,x]=kv.split("=");v[k]=+x;});
      list.push({name:m+(o.vals?" ["+o.vals+"]":"")+" / "+(p||"none"),rules:E.easyGen(E.ezSane(Object.assign(E.ezPreset(m,{arch}),v))).rules});
    }
  }
  return list;
}

function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t=(t+Math.imul(t^t>>>7,61|t))^t;return((t^t>>>14)>>>0)/4294967296;};}

function runChunk(o,n,seed){
  Math.random=rng(seed);
  const sc=scenarios(o),[lo,hi=lo]=String(o.ilvl).split("-").map(Number); /* a single level ("84") works too */
  const stat=sc.map(()=>({N:{n:0,v:0,h:0},M:{n:0,v:0,h:0},R:{n:0,v:0,h:0},U:{n:0,v:0,h:0},names:{}}));
  const G=o.guardian?(+o.sure+ +o.extra):1; /* --guardian: n counts Guardian kills; a kill drops --sure sure Rares plus --extra ordinary drops (counts from the game log, 29.11.2026: "+6 Guardian drops", "+1 sure rare (now +4 items)"; the real numbers per kill are not confirmed) */
  for(let i=0;i<n*G;i++){
    const sureHit=o.guardian&&(i%G)<+o.sure;
    const it=E.genItem(o.legacy?{}:{real:true,plain:!o.specials,rl:+o.rl,forceRar:sureHit?"R":undefined,lvl:lo+Math.floor(Math.random()*(hi-lo+1))});
    if(it.kind==="misc"||it.kind==="idol")continue; /* gear only: Idols have their own rules */
    for(let s=0;s<sc.length;s++){
      const rules=sc[s].rules;let a=1,nm="(no rule)";
      for(let k=0;k<rules.length;k++){const r=rules[k];if(r.on!==0&&E.matches(r,it)){a=r.action;nm=r.name||"rule "+(k+1);break;}}
      const g=stat[s][it.rar];if(!g)continue;
      g.n++;if(a!==0&&a!==4&&a!==5)g.v++;
      if(a===2||a===3){g.h++;if(it.rar==="R"){const k=norm(nm);stat[s].names[k]=(stat[s].names[k]||0)+1;}}
    }
  }
  return{names:sc.map(x=>x.name),stat};
}

function merge(parts){
  const out=parts[0];
  for(let p=1;p<parts.length;p++)parts[p].stat.forEach((st,s)=>{
    for(const r of ["N","M","R","U"])for(const f of ["n","v","h"])out.stat[s][r][f]+=st[r][f];
    for(const [k,v] of Object.entries(st.names))out.stat[s].names[k]=(out.stat[s].names[k]||0)+v;
  });
  return out;
}

const pc=(a,b)=>b?(100*a/b).toFixed(2).padStart(6)+"%":"   n/a ";
function report(res,o,secs){
  if(o.guardian)console.log("GUARDIAN mode: "+Number(o.n).toLocaleString("en")+" kills, each "+o.sure+" sure Rares + "+o.extra+" ordinary drops (guess, see header)");
  console.log("items generated: "+Number(o.n).toLocaleString("en")+(o.guardian?" kills":"")+" | model "+(o.legacy?"legacy (old guess)":"real drop weights")+" | "+(o.specials?"with special bases (guess)":"plain bases only")+" | item level "+o.ilvl+" | Rupture Level "+(o.rl||"none")+" | seed "+o.seed+" | "+secs.toFixed(1)+" s");
  const gear=res.stat[0];const rn=gear.R.n;
  console.log("gear in sample: Normal "+gear.N.n+", Magic "+gear.M.n+", Rare "+gear.R.n+", Unique "+gear.U.n+"\n");
  console.log("scenario".padEnd(34)+"rules | Rare visible  Rare highlight | all gear: visible  highlight | highlights per 1000 gear drops");
  res.stat.forEach((st,i)=>{
    const tot=st.N.n+st.M.n+st.R.n+st.U.n,vis=st.N.v+st.M.v+st.R.v+st.U.v,hl=st.N.h+st.M.h+st.R.h+st.U.h;
    console.log(res.names[i].padEnd(34)+String(res.rules[i]).padStart(5)+" | "+pc(st.R.v,st.R.n)+"      "+pc(st.R.h,st.R.n)+"      | "+pc(vis,tot)+"   "+pc(hl,tot)+"   | "+(1000*hl/Math.max(1,tot)).toFixed(1).padStart(6)+(o.guardian?"  |  "+(vis/o.n).toFixed(2).padStart(6)+" "+(hl/o.n).toFixed(2).padStart(6):""));
  });
  if(o.names){console.log("\nwhich rules highlight the Rares (share of all Rares):");
    res.stat.forEach((st,i)=>{const top=Object.entries(st.names).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,v])=>k+" "+pc(v,st.R.n).trim()).join(", ");console.log("  "+res.names[i]+": "+top);});}
}

if(isMainThread){
  const o={guardian:!!arg("guardian",false),sure:arg("sure",2),extra:arg("extra",6),n:+arg("n",1000000),seed:+arg("seed",7),ilvl:arg("ilvl","70-84"),rl:+arg("rl",0),modes:arg("modes","endgame,uber"),picks:arg("picks","none;fire;fire+life;spell+es+cold+life"),code:arg("code",""),vals:arg("vals",""),legacy:arg("legacy",false)===true,specials:arg("specials",false)===true,names:arg("names",false)===true};
  const W=Math.max(1,Math.min(+arg("workers",os.cpus().length),32,Math.ceil(o.n/20000)));
  const t0=Date.now();
  const per=Math.ceil(o.n/W);
  const jobs=[...Array(W)].map((_,w)=>new Promise((res,rej)=>{
    const n=Math.min(per,o.n-w*per);if(n<=0)return res(null);
    const wk=new Worker(new URL(import.meta.url),{workerData:{o,n,seed:o.seed*1000003+w*7919}});
    wk.on("message",res);wk.on("error",rej);}));
  const parts=(await Promise.all(jobs)).filter(Boolean);
  const res=merge(parts);res.rules=scenarios(o).map(s=>s.rules.length);
  report(res,o,(Date.now()-t0)/1000);
}else{
  parentPort.postMessage(runChunk(workerData.o,workerData.n,workerData.seed));
}
