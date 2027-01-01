/* Filter check on gear that players really wear: would the filter of this code hide items the filter on main still shows?
   Usage:  node tools/hero-test.mjs [--base <git ref>] [--list]
   --base   the code to compare with (default origin/main); both sides get the same gear
   --list   also print the worn Rares the Leveling filter of the hero's own build hides
   Source: Broken Oath public API, ladder and builds of the running softcore trade league. Run once a night by .github/workflows/hero-test.yml,
   the page itself never does this. Hero names are never printed and nothing is stored: heroes can leave the ladder at any time.
   Exit code 0 fine or too few heroes, 1 something got worse (or the API failed). Wanted changes stop showing up once they are on main. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {execFileSync} from "node:child_process";
import {fileURLToPath,pathToFileURL} from "node:url";
import {API_BASE,getCached} from "./api-check.mjs";

const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),"..");
const MODES=["leveling","endgame","uber"],MIN_HEROES=30;
/* share of the worn Rares that may move before it counts as worse; single items move with every small rule fix */
const MAX_HIDDEN=.02,MAX_UNMARKED=.05;
/* Endgame and Uber Strict are made for item level 75 and up and hide most older gear on purpose; fewer items than MIN_ITEMS say nothing */
const FROM={leveling:0,endgame:75,uber:75},MIN_ITEMS=50;

export function currentLeague(leagues,now=Date.now()){
  return leagues.find(l=>l.trade&&!l.hardcore&&Date.parse(l.starts_at)<=now&&now<Date.parse(l.ends_at))||null;
}

/* one code version: gives the verdict "hide", "show" or "mark" for every worn Rare of a build */
export async function engine(dir){
  const at=f=>import(pathToFileURL(path.join(dir,"js",f)).href);
  const E=await at("filter-engine.js"),{OLD_ID}=await at("patch-check.js"),low=v=>String(v||"").toLowerCase();
  const aff=new Map(E.AFF.map(a=>[a.id,a]));
  const toItem=x=>{
    const b=E.BASE_BY_ID[low(x.base)];if(!b)return null;
    const mods=(x.affixes||[]).filter(a=>!a.crafted&&!a.oath).map(a=>{
      const raw=low(a.id),short=raw.replace(/^riven95_/,""),id=OLD_ID[short]||short,f=aff.get(id);
      return{id,pre:f&&f.type==="P"?1:2,lineLabel:E.LINEN[id]||E.LINEN[E.idolLineId(id)]||"",group:f?f.group:"",tier:+a.tier||9,lines:f&&E.LINEMAP[f.group]||[],...(raw!==short?{t0:true}:{})};});
    return{kind:b.kind,sub:b.sub,def:E.defOf(b.tags),baseId:b.id,rar:"R",lvl:x.item_level,mods,crafted:(x.affixes||[]).some(a=>a.crafted),core:b.variant==="ct",
      sock:x.sockets||0,sockets4Plus:(x.sockets||0)>=4,truesworn:false,runebase:false,grade:x.quality||0,req:1,unsworn:false};};
  const verdict=(rules,i)=>{const r=rules.find(r=>r.on&&E.matches(r,i)),a=r?r.action:1;return[0,4,5].includes(a)?E.NEVER_HIDDEN(i)?"show":"hide":a>=2?"mark":"show";};
  return build=>{
    const p=E.bzParse(build),items=build.items.filter(x=>x.rarity==="Rare").map(x=>[x,toItem(x)]);
    const out={unknown:items.filter(([,i])=>!i||i.mods.some(m=>!m.lineLabel)).length,left:p.notes.filter(n=>/^Left out/.test(n)),items:items.filter(([,i])=>i).map(([,i])=>i),by:{}};
    for(const m of MODES)for(const own of [0,1]){
      const rules=E.easyGen(E.ezPreset(m,{arch:{},...(own&&p.bld?{bld:p.bld}:{})})).rules;
      out.by[m+(own?", own build":"")]=out.items.map(i=>verdict(rules,i));}
    return out;};
}

/* counts per filter and what got worse; a and b are lists of verdicts for the same items */
export function judge(rows){
  const bad=[];
  for(const r of rows){
    const n=r.a.length,hid=r.b.filter((v,i)=>v==="hide"&&r.a[i]!=="hide").length,un=r.b.filter((v,i)=>v!=="mark"&&r.a[i]==="mark").length;
    Object.assign(r,{n,hid,un});
    if(n<MIN_ITEMS)continue;
    if(hid/n>MAX_HIDDEN)bad.push(r.name+": "+hid+" of "+n+" worn Rares are hidden now and were not before");
    if(un/n>MAX_UNMARKED)bad.push(r.name+": "+un+" of "+n+" worn Rares lost their highlight");
  }
  return bad;
}

async function pool(list,n,fn){const out=[];let k=0;await Promise.all(Array.from({length:n},async()=>{while(k<list.length){const i=k++;out[i]=await fn(list[i]);}}));return out;}

export async function main(argv){
  const base=argv.includes("--base")?argv[argv.indexOf("--base")+1]:"origin/main";
  const get=async(p,again=2)=>{try{return(await getCached(API_BASE+p)).data;}catch(e){if(!again||/HTTP 4/.test(e.message))throw e;await new Promise(r=>setTimeout(r,3000));return get(p,again-1);}};
  const league=currentLeague((await get("leagues.json")).leagues);
  if(!league){console.log("no running league");return 0;}
  const ladder=await get("ladder/"+league.id+".json"),paths=ladder.heroes.map(h=>h.build).filter(b=>typeof b==="string"&&/^builds\/[\w/-]+\.json$/.test(b));
  if(paths.length<MIN_HEROES){console.log("only "+paths.length+" heroes with a build in "+league.id+", nothing to compare yet");return 0;}
  /* a hero may leave the ladder between the two requests, and single requests fail now and then: most of them are enough, both sides see the same ones */
  const errors=new Set(),builds=(await pool(paths,4,p=>get(p).catch(e=>{errors.add(e.message.replace(/ for .*/,""));return null;}))).map(d=>d&&d.build).filter(b=>b&&Array.isArray(b.items));
  if(builds.length<Math.max(MIN_HEROES,paths.length*.8))throw new Error("only "+builds.length+" of "+paths.length+" builds could be read"+(errors.size?" ("+[...errors].join(", ")+")":""));

  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"of-hero-"));
  try{
    execFileSync("tar",["-x","-C",tmp],{input:execFileSync("git",["archive",base,"js","data"],{cwd:ROOT,maxBuffer:1<<28})});
    const before=await engine(tmp),after=await engine(ROOT),rows=new Map();let unknown=0,left=new Set(),list=[];
    for(const b of builds){
      const x=before(b),y=after(b);unknown+=y.unknown;y.left.forEach(n=>left.add(n));
      y.items.forEach((i,k)=>{if(y.by["leveling, own build"][k]==="hide")list.push(i.kind+", item level "+i.lvl+": "+i.mods.map(m=>m.lineLabel+" T"+m.tier).join(", "));});
      /* an item only one side knows cannot be compared */
      if(x.items.length!==y.items.length)continue;
      for(const k of Object.keys(y.by)){const r=rows.get(k)||rows.set(k,{name:k,a:[],b:[]}).get(k);const on=(v,i)=>y.items[i].lvl>=FROM[k.split(",")[0]];r.a.push(...x.by[k].filter(on));r.b.push(...y.by[k].filter(on));}
    }
    const bad=judge([...rows.values()]),c=(l,v)=>l.filter(z=>z===v).length;
    console.log("patch "+ladder.game_build+", "+builds.length+" heroes, compared with "+base+"\n");
    console.log("| Filter | Worn Rares it is made for | Highlighted (before) | Hidden (before) | Newly hidden |\n|---|---|---|---|---|");
    for(const r of rows.values())console.log("| "+[r.name,r.n+(r.n<MIN_ITEMS?" (too few to judge)":""),c(r.b,"mark")+" ("+c(r.a,"mark")+")",c(r.b,"hide")+" ("+c(r.a,"hide")+")",r.hid].join(" | ")+" |");
    if(unknown)bad.push(unknown+" worn Rares have a base or affix this page does not know");
    if(left.size)bad.push("build import leaves something out, for example: "+[...left][0]);
    if(argv.includes("--list"))console.log("\nHidden by the Leveling filter of the own build:\n- "+list.join("\n- "));
    console.log("\n"+(bad.length?"WORSE\n- "+bad.join("\n- "):"fine: nothing got worse"));
    return bad.length?1:0;
  }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)
  main(process.argv.slice(2)).then(c=>{process.exitCode=c;},e=>{console.error("hero test failed: "+e.message);process.exitCode=1;});
