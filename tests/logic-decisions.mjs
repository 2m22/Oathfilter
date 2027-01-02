/* Logic test: does any filter decide something else than the approved version? It says "changed", not "wrong".
   The answer of the filter logic to a fixed set of questions is written down in tests/fixtures/decisions/approved.txt, one readable line each:
   Quick Setup (every pick, every pair of picks, every option), builds, modules, rule matching, the rule check, example drops.
     node tests/logic-decisions.mjs            compare; a difference is a failure and prints the old and the new lines
     node tests/logic-decisions.mjs --accept   the change is wanted: write it down, look at the git diff, commit it together with the code
     node tests/logic-decisions.mjs --pin      also take today's game data (only when data/easy-mode.json uses lines the pinned data does not have, or the data layout changed)
     node tests/logic-decisions.mjs --on <folder>   the answers on the game.json and patch-new.json in that folder, printed and not compared, without the Drop Tester (tools/patch-auto.mjs)
   It runs on pinned game data (game.json, patch-new.json in the same folder) and pinned example drops, so a game patch alone never changes a line. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {createHash} from "node:crypto";
import {fileURLToPath,pathToFileURL} from "node:url";
import {ok} from "./lib.mjs";

const ROOT=fileURLToPath(new URL("../",import.meta.url)),DIR=path.join(ROOT,"tests/fixtures/decisions"),PINNED=["game.json","patch-new.json"];
const ON=process.argv.includes("--on")?path.resolve(process.argv[process.argv.indexOf("--on")+1]):"",FROM=ON||DIR;
const PIN=process.argv.includes("--pin"),ACCEPT=PIN||process.argv.includes("--accept"),OUT=path.join(DIR,"approved.txt"),DROPS=path.join(DIR,"drops.json");
if(PIN)for(const f of PINNED)fs.copyFileSync(path.join(ROOT,"data",f),path.join(DIR,f));

/* the page's own code next to the pinned data */
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"of-decisions-"));process.on("exit",()=>fs.rmSync(tmp,{recursive:true,force:true}));
fs.cpSync(path.join(ROOT,"js"),path.join(tmp,"js"),{recursive:true});fs.cpSync(path.join(ROOT,"data"),path.join(tmp,"data"),{recursive:true});
for(const f of PINNED)fs.copyFileSync(path.join(FROM,f),path.join(tmp,"data",f));
fs.writeFileSync(path.join(tmp,"package.json"),'{"type":"module"}');
const warned=[],warn=console.warn;console.warn=m=>warned.push(m);
const load=f=>import(pathToFileURL(path.join(tmp,"js",f)).href);
const E=await load("filter-engine.js"),M=await load("modules.js"),G=await load("ergo.js");
console.warn=warn;
if(!ON)ok(!warned.length,"data/easy-mode.json fits the pinned game data (else: node tests/logic-decisions.mjs --pin): "+warned.join("; "));

const lines=[],say=(...x)=>lines.push(x.join(" | ")),hash=x=>createHash("md5").update(x).digest("hex").slice(0,8);
const head=t=>lines.push("","## "+t);

/* ---- what is asked about: pinned drops, and made-up Rares and Idols with the lines of the picks ---- */
/* new example drops only when none are pinned, so a change of the drop simulation does not touch the other sections */
if(!fs.existsSync(DROPS)){
  const l=[];for(let i=0;i<160;i++)l.push(E.genItem({}));for(const rl of [10,60,120,300])for(let i=0;i<20;i++)l.push(E.genItem({real:true,rl}));
  for(const cls of ["rarevaluable","magicgood","unique","idol","gem","drune"])for(let i=0;i<10;i++)l.push(E.genItem({cls,n:3,lvl:84,size:1+i%4}));
  /* seldom among random drops: top finds (T0), Runes of Reid of every tier, special bases */
  const R=l.filter(x=>x.rar==="R"&&x.mods.length>1&&x.kind!=="idol"&&x.kind!=="rune");
  R.slice(0,6).forEach(x=>l.push({...x,name:x.name+" (T0)",mods:x.mods.map((m,i)=>i?m:{...m,tier:1,t0:true})}));
  for(let t=1;t<=6;t++)l.push({kind:"misc",gem:false,rune:true,rtier:t,rar:"X",lvl:1,mods:[],sub:"",name:"Rune of Reid (tier "+t+")"});
  ["core","truesworn","sockets4Plus","runebase"].forEach((k,i)=>l.push({...R[6+i],name:R[6+i].name+" ("+k+")",[k]:true,...(k==="sockets4Plus"?{sock:4}:k==="runebase"?{rar:"N",mods:[]}:{})}));
  fs.writeFileSync(DROPS,"[\n"+l.map(({id,label,cls,...x})=>JSON.stringify(x)).join(",\n")+"\n]\n");
}
const drops=JSON.parse(fs.readFileSync(DROPS,"utf8"));
const texts=ids=>[...new Set(ids.map(i=>E.LINEN[i]).filter(Boolean))].sort();
const gearT=texts(E.EZ_ARCH.flatMap(a=>a.ids).concat(Object.keys(E.EZ_ST))),idolT=texts(E.EZ_ARCH.flatMap(a=>a.idol.concat(a.ids)).concat([...E.EZ_IDOLG,...E.EZ_IDOLN].map(x=>x.id)));
const mod=(t,tier,pre)=>({id:"",pre,lineLabel:t,group:"",tier,tiers:8,lines:[]}),thing=(kind,baseId,lvl,mods)=>({kind,baseId,sub:"",rar:"R",lvl,req:60,def:0,sock:0,grade:1,core:false,sockets4Plus:false,truesworn:false,runebase:false,unsworn:false,mods});
const rares=[],idols=[];
for(const tier of [1,2])gearT.forEach((a,i)=>{rares.push(thing("ring","iron_ring",84,[mod(a,tier,1)]));gearT.slice(i+1).forEach(b=>rares.push(thing("ring","iron_ring",84,[mod(a,tier,1),mod(b,tier,2)])));});
for(const lvl of [15,50,70])for(const tier of [3,5,7])gearT.forEach(a=>rares.push(thing("ring","iron_ring",lvl,[mod(a,tier,1)])));
for(const tier of [1,3])idolT.forEach(t=>{idols.push(thing("idol","idol_pebble",84,[mod(t,tier,1)]));idols.push(thing("idol","idol_ancestor",84,[mod(t,tier,1)]));});
const ALL=drops.concat(rares,idols),N=ALL.length,PARTS=[["drops",0,drops.length],["Rares",drops.length,drops.length+rares.length],["Idols",drops.length+rares.length,N]];

/* ---- first matching rule for every item; the same rule is only tried once ---- */
const code=rs=>E.encode({preset:"-1",rules:rs}),seen=new Map();
const hits=r=>{const k=code([r]);let h=seen.get(k);if(!h){const m=E.matcher(r);h=new Uint8Array(N);for(let i=0;i<N;i++)h[i]=m(ALL[i])?1:0;seen.set(k,h);}return h;};
const ACT="HSLB$V"; /* Hide, Show, Light up, Beam, sell, salVage; "." = no rule, the game shows it */
function decide(rs){const v=new Int16Array(N).fill(-1);let left=Int32Array.from({length:N},(_,i)=>i);
  for(const r of rs){if(!r.on)continue;const h=hits(r),c=r.action*10+r.colour;let n=0;for(let j=0;j<left.length;j++){const i=left[j];if(h[i])v[i]=c;else left[n++]=i;}left=left.subarray(0,n);}
  return v;}
const letter=c=>c<0?".":ACT[Math.floor(c/10)];
/* only for --on: which of the items are hidden, sold or salvaged, one bit each */
const goneBits=v=>{const b=Buffer.alloc((N>>3)+1);v.forEach((c,i)=>{if("H$V".includes(letter(c)))b[i>>3]|=1<<(i&7);});return b.toString("base64");};
/* "Rares L211 H3014 #1a2b3c4d": how many are highlighted, hidden ...; the last part changes when other items are, or the colour */
const sum=rs=>{const v=decide(rs);return PARTS.map(([n,a,b])=>{const c={},p=v.subarray(a,b);p.forEach(x=>{const k=letter(x);c[k]=(c[k]||0)+1;});return n+" "+[...ACT+"."].filter(k=>c[k]).map(k=>k+c[k]).join(" ")+" #"+hash(p.join());}).join(" | ")+(ON?" | gone:"+goneBits(v):"");};

const word=(k,v)=>{const x=E.T[k].find(o=>o[0]===v);return x?x[1]:k+" "+v;};
const rule=r=>[r.name||"-",(r.on?"":"OFF ")+word("action",r.action)+(r.action===2||r.action===3?" "+E.colOf(r.colour)[1]:"")+(r.sound===255?"":", sound "+word("sound",r.sound)),word("type",r.type),word("rarity",r.rarity)]
  .concat(r.level?word("level",r.level):[],r.line?word("line",r.line):[],r.quality?word("quality",r.quality):[],r.count?word("count",r.count):[],(r.m||[]).map(p=>p[0]+"="+p[1]).join("; ")||[],(r.extra||[]).join()||[]).join(" | ");
/* only what differs from another filter */
const minus=(a,b)=>{const left=new Map();b.forEach(x=>left.set(x,(left.get(x)||0)+1));return a.filter(x=>{const n=left.get(x)||0;if(n)left.set(x,n-1);return !n;});};
const versus=(name,rs,base)=>{const a=base.map(rule),b=rs.map(rule);say(name,rs.length+" rules",sum(rs));minus(a,b).forEach(x=>lines.push("  - "+x));minus(b,a).forEach(x=>lines.push("  + "+x));};
const whole=(name,rs)=>{say(name,rs.length+" rules",sum(rs));rs.forEach(r=>lines.push("  "+rule(r)));};

/* ---- the questions ---- */
const picks=E.EZ_ARCH.map(a=>a.k),state=(p,ks,o)=>({...E.ezPreset(p,{...E.ezDef(),arch:Object.fromEntries(ks.map(k=>[k,1]))}),...o}),gen=(p,ks,o)=>E.easyGen(state(p,ks,o)).rules;
const bare=Object.fromEntries(E.EZ_PRE_IDS.map(p=>[p,gen(p,[])]));
head("Quick Setup without picks");for(const p of E.EZ_PRE_IDS)whole(p,bare[p]);
head("Quick Setup, one pick: what it changes");for(const p of E.EZ_PRE_IDS)for(const k of picks)versus(p+" + "+k,gen(p,[k]),bare[p]);
head("Quick Setup, every pair of picks");for(const p of E.EZ_PRE_IDS)picks.forEach((a,i)=>picks.slice(i+1).forEach(b=>{const rs=gen(p,[a,b]);say(p+" + "+a+" + "+b,rs.length+" rules",sum(rs));}));
head("Quick Setup, every pick at once (separate, shared by colour, one list)");for(const p of E.EZ_PRE_IDS)[[],[false,true],[true]].forEach(a=>whole(p+" "+(a[0]?"one list":a[1]?"by colour":"separate"),E.easyGen(state(p,picks),...a).rules));
head("Quick Setup, every option: what it changes");
{ const O={lv:[0,1],rl:[0,50,75,84],tk:[1,2,3],hl:[0,1],idol:["match","all","none"],hn:[0,1],hm:[0,1],hs:[0,1],gems:[0,1,2],ga:[0,1],hr:[0,1],st:[0,1,2],isz:[["1"],["g","2"]],ia:[[],["mana"],[E.EZ_IDOLG[0].id]],t0:[E.EZ_T0.slice(0,2)],
    keep:[{core:0,runes:0},{core:1,runes:1}],ex:E.EZ_EXKEYS.map(k=>({[k]:1})),sc:E.EZ_COLKEYS.map(k=>({[k]:4})),sm:E.EZ_COLKEYS.map(k=>({[k]:"show"})),pk:[{fire:{c:4,m:"beam"}}]};
  for(const p of E.EZ_PRE_IDS)for(const ks of [[],["fire","life"]]){const base=gen(p,ks);for(const [k,vs] of Object.entries(O))for(const v of vs){const rs=gen(p,ks,{[k]:v});if(ON||code(rs)!==code(base))versus([p,...ks].join(" + ")+", "+k+"="+JSON.stringify(v),rs,base);}} }
head("Imported builds");
{ const B=path.join(ROOT,"tests/fixtures/builds");for(const f of fs.readdirSync(B).filter(x=>x.endsWith(".json")).sort()){const b=JSON.parse(fs.readFileSync(path.join(B,f),"utf8"));
    say(f,"suggested picks: "+(E.bzPicks(b).map(x=>x.k+" "+x.score+(x.rare?" rare":"")).join(", ")||"none"));
    for(const [mode] of E.BZ_MODES){versus(f+" "+mode,E.bzRules(b,{mode,hide:1}).rules,bare[mode]);say(f+" "+mode+", highlights only",sum(E.bzRules(b,{mode}).rules));}}
  /* worn red Idols and runes, and a build saved with line ids of before patch 132 */
  const red=kind=>E.UNIQUES.find(u=>u.base&&u.base.kind===kind).id,bld={n:"",ou:1,u:[red("idol"),red("rune"),red("ring")],g:[[18,[["attack_speed_local",1,1],["crit_local",2,1],["phys_inc_local",1,1]]]],b:[]};
  for(const p of E.EZ_PRE_IDS)versus("red Idol, red rune, old line ids "+p,gen(p,[],{bld}),bare[p]); }
head("Modules and cards");
for(const m of M.BUILTIN)whole(m.id+" ("+m.pos+")",M.builtinRules(m).rules);
M.CARDS.forEach(c=>c.opts.reduce((l,[,v])=>l.flatMap(x=>v.map((_,i)=>[...x,i])),[[]]).forEach(o=>{const k=M.cardModule(c,o);whole("card "+(c.id||c.name)+" "+o.join()+" ("+k.pos+")",k.rules);}));
head("One rule alone: how many drops it matches");
{ const one=(n,o,m)=>{const r=E.newRule(o);Object.entries(m||{}).forEach(([k,v])=>E.mset(r,k,v));const h=hits(r);let c=0;h.forEach(x=>{c+=x;});say(n,c+" #"+hash(h.join("")));};
  for(const k of ["type","rarity","level","line","quality","count"])E.T[k].map(x=>x[0]).sort((a,b)=>a-b).forEach(v=>one(k+" "+word(k,v),{[k]:v}));
  one("Gems, Rare",{type:17,rarity:4});for(let t=0;t<=34;t++)for(const q of [1,2])one("type "+t+", quality "+q+", count "+q+", level "+t%8,{type:t,quality:q,count:q,level:t%8});
  const a=gearT.slice(0,6).map(t=>E.LINE_IDS[t][0]).join("+"),b=[...new Set(drops.map(x=>x.baseId).filter(Boolean))].slice(0,6).join("+"),rn=[...new Set(drops.map(x=>x.redId).filter(Boolean))].slice(0,6).join("+");
  for(const m of [...[1,2,3,4,5,6].flatMap(v=>[{t:v},{rt:v},{s:v},{d:v},{n:v}]),{t:2,n:2},{t:2,k:1},{t:2,k:2},{t:2,n:2,k:2},{i:"50-70"},{i:"80-0"},{q:"30-60"},{g:50},{gx:50},{r:1},{r:2},{u:1},{u:2},{a},{a,n:2},{a,an:2},{a,all:1},{a,t:1},{a,t:1,n:2},{a,t:6},{a,na:a.split("+")[0]},{na:a},{b},{b,nb:1},{rn},{rn,nr:1},{rt:4,t:1}])one(Object.entries(m).map(x=>x.join("=")).join("; "),{},m); }
head("Rule check");
{ const issues=(n,rs)=>say(n,G.ruleIssues(rs).map(x=>x.kind+" "+x.sev+" #"+(x.a+1)+(x.b>=0?" by #"+(x.b+1):"")+(x.fix?" fix "+x.fix:"")).join("; ")||"nothing to report");
  E.GAME_PRESETS.forEach(p=>issues("game preset "+p[0],E.decode(p[1]).filter.rules));for(const p of E.EZ_PRE_IDS)for(const ks of [[],["fire"],["attack","life"],["minion","es"]])issues([p,...ks].join(" + "),gen(p,ks));
  for(const c of ["1,0,0,0,0,1,0,0,0,255|1,10,4,0,0,2,1,0,0,255","1,0,3,0,0,0,0,0,0,255|1,10,1,0,0,2,1,0,0,255","1,0,1,0,0,0,0,0,0,255|1,0,2,0,0,0,0,0,0,255|1,10,3,0,0,1,0,0,0,255","1,10,4,0,0,2,1,0,0,255|1,10,4,0,0,2,1,0,0,255","1,10,4,0,0,2,1,0,0,255|1,10,4,0,0,0,0,0,0,255",
    "1,17,4,0,0,0,0,0,0,255","1,0,1,0,0,2,3,1,0,255","1,0,1,0,0,2,3,1,0,255,3:rt=4|1,0,0,0,0,0,0,0,0,255,3:rt=6","1,0,0,0,0,2,0,0,0,255,3:i=80-20","1,0,4,0,0,2,0,0,0,255,3:a=life;n=2","1,0,4,0,0,2,0,0,0,255,3:a=life;na=life","1,10,0,0,0,2,0,0,0,255,3:b=chain_helm_6","1,0,4,0,0,0,0,0,0,255,3:na=life|1,0,4,0,0,2,0,0,0,255","1,10,4,0,0,0,0,0,0,255|1,0,4,0,0,2,0,0,0,255","1,0,4,0,0,2,0,0,0,255,3:a=no_such_line"])issues(c,E.decode("BOFILTER:1,-1|"+c).filter.rules); }
head("The pinned drops, one by one ("+[...E.EZ_PRE_IDS,"the same with fire + life",...E.GAME_PRESETS.map(p=>p[0])].join(", ")+")");
{ const f=[...E.EZ_PRE_IDS.map(p=>bare[p]),...E.EZ_PRE_IDS.map(p=>gen(p,["fire","life"])),...E.GAME_PRESETS.map(p=>E.decode(p[1]).filter.rules)].map(decide);
  drops.forEach((it,i)=>say(f.map(v=>letter(v[i])).join("").replace(/^(.{3})(.{3})/,"$1 $2 "),it.name+", level "+it.lvl,(it.mods||[]).map(m=>m.id+" T"+(m.t0?0:m.tier)).join(", "))); }
if(!ON)head("Drop Tester: 200 drops per setting");
for(const f of ON?[]:[{},{real:true,rl:10},{real:true,rl:60},{real:true,rl:150},{real:true,rl:300},{real:true,rl:200,map:"core"},{real:true,rl:150,map:"gnome"},{real:true,rl:150,guardian:1,hero:"Mage"},{cls:"rarevaluable",n:3,lvl:84},{cls:"raredecent",n:3,lvl:84},{cls:"unique",n:3,lvl:84},{cls:"idol",n:3,lvl:84,size:4}]){
  /* each setting starts at the same random number, so a change shows only where it acts */
  let seed=4;Math.random=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const l=Array.from({length:200},()=>{const {id,...x}=E.genItem(f);return x;}),c={};l.forEach(x=>{const k=x.rar+" "+x.kind;c[k]=(c[k]||0)+1;});
  say(JSON.stringify(f),Object.keys(c).sort().map(k=>k+" "+c[k]).join(", "),"#"+hash(JSON.stringify(l))); }

/* ---- compare ---- */
if(ON){process.stdout.write(lines.slice(1).join("\n")+"\n",()=>process.exit(0));await new Promise(()=>{});}
const now=lines.slice(1),before=fs.existsSync(OUT)?fs.readFileSync(OUT,"utf8").split("\n").slice(0,-1):[];
if(ACCEPT){fs.writeFileSync(OUT,now.join("\n")+"\n");console.log("written: tests/fixtures/decisions/approved.txt ("+now.length+" lines). Look at its git diff before you commit it.");}
/* by section and entry, so an inserted line does not shift the rest */
const index=l=>{const m=new Map();let sec="",top="";l.forEach(x=>{if(x.startsWith("## ")){sec=x.slice(3);return;}if(!x)return;if(!x.startsWith(" "))top=x.split(" | ")[0];const k=sec+"\n"+(x.startsWith(" ")?top+": ":"")+x.trim(),n=m.get(k)||{n:0,sec};n.n++;m.set(k,n);});return m;};
const A=index(before),B=index(now),gone=[...A].filter(([k,x])=>(B.get(k)||{n:0}).n<x.n),come=[...B].filter(([k,x])=>(A.get(k)||{n:0}).n<x.n),same=now.join("\n")===before.join("\n");
if(!ACCEPT&&!same){
  const secs=[...new Set(gone.concat(come).map(x=>x[1].sec))];
  for(const s of secs){const g=gone.filter(x=>x[1].sec===s),c=come.filter(x=>x[1].sec===s),cut=x=>x[0].slice(s.length+1).slice(0,260);console.error(`\n${s}: ${g.length} lines gone, ${c.length} new`);
    g.slice(0,6).forEach(x=>console.error("  before: "+cut(x)));c.slice(0,6).forEach(x=>console.error("  now:    "+cut(x)));if(g.length>6||c.length>6)console.error("  ...");}
  console.error("\nWanted? node tests/logic-decisions.mjs --accept, and commit tests/fixtures/decisions/approved.txt with the change. Not wanted? Fix the code.");
}
ok(ACCEPT||same,"the filters decide differently from the approved version ("+gone.length+" lines gone, "+come.length+" new"+(gone.length+come.length?"":", only their order changed")+")");
