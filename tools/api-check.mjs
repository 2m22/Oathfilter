/* Broken Oath public API check. Manual start only: no worker, no schedule, no page code uses it.
   Usage:  node tools/api-check.mjs [--data "<Data folder>"]
   --data: the main game's Data folder; its Items/ files are compared too (optional).

   Fetches version.json and game-data/index.json (ETag: 304 keeps the cached copy). It fetches the game-data files
   (item_bases, uniques, affixes, stat_text) only when the index hash or the game build changed.
   Never fetches ladder, builds or meta files. Cache: tools/.api-cache/state.json (gitignored), written only after a
   complete run; a failed run leaves the cache as it was. Only the generic User-Agent is sent, no personal data. */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {DATA_BUILD} from "../js/config.js";

export const API_BASE="https://api.playbrokenoath.com/v1/";
export const USER_AGENT="generic-client/1.0";
export const GAME_FILES=["item_bases.json","uniques.json","affixes.json","stat_text.json"];
const HERE=path.dirname(fileURLToPath(import.meta.url));
export const CACHE_DIR=path.join(HERE,".api-cache");
export const CACHE_FILE=path.join(CACHE_DIR,"state.json");

const need=(ok,msg)=>{if(!ok)throw new Error("format: "+msg);};

/* GET with ETag. 304 returns the cached copy; other non-2xx, bad JSON throw. Nothing is written here. */
export async function getCached(url,entry,f=fetch){
  const headers={"User-Agent":USER_AGENT,"Accept":"application/json"};
  if(entry&&entry.etag)headers["If-None-Match"]=entry.etag;
  const res=await f(url,{headers,signal:AbortSignal.timeout(20000)});
  if(res.status===304){
    if(!entry||entry.data===undefined)throw new Error("304 without cached copy: "+url);
    return {data:entry.data,etag:entry.etag,changed:false};
  }
  if(!res.ok)throw new Error("HTTP "+res.status+" for "+url);
  let data;
  try{data=await res.json();}catch{throw new Error("not valid JSON: "+url);}
  return {data,etag:res.headers.get("etag"),changed:true};
}

export function checkVersion(v){
  need(v&&typeof v==="object"&&Number.isInteger(v.game_build)&&v.patch!=null,"version.json: game_build / patch missing");
  return v;
}
export function checkIndex(ix){
  need(ix&&typeof ix==="object"&&Number.isInteger(ix.game_build)&&typeof ix.data_hash==="string"&&Array.isArray(ix.files),"game-data/index.json: game_build / data_hash / files missing");
  return ix;
}
const LIST_KEY={"item_bases.json":"bases","uniques.json":"uniques","affixes.json":"affixes","stat_text.json":"texts"};
export function checkGameFile(name,d){
  need(d&&Array.isArray(d[LIST_KEY[name]]),name+": list \""+LIST_KEY[name]+"\" missing");
  return d;
}

/* Which parts must be fetched. The index is always read (it holds the hash); game files only on a change. */
export function planFiles(prev,version,index){
  if(!prev||!prev.index||!prev.files)return {fetch:true,reason:"no cached game data"};
  const pi=prev.index.data;
  if(pi.data_hash!==index.data_hash)return {fetch:true,reason:"data_hash changed"};
  if(pi.game_build!==index.game_build)return {fetch:true,reason:"game_build changed"};
  const pg=prev.version&&prev.version.data?prev.version.data.game_data:null;
  if(pg&&version.game_data&&pg.patch!==version.game_data.patch)return {fetch:true,reason:"game_data.patch changed"};
  return {fetch:false,reason:"hash, build and patch unchanged"};
}

/* ids (and names) of two lists: [[id,name|undefined],...]; counts and differences */
export function compareSets(api,repo){
  const a=new Map(api),r=new Map(repo);
  const onlyApi=[...a.keys()].filter(k=>!r.has(k)),onlyRepo=[...r.keys()].filter(k=>!a.has(k));
  const nameDiff=[...a.keys()].filter(k=>r.has(k)&&a.get(k)!==undefined&&r.get(k)!==undefined&&a.get(k)!==r.get(k));
  return {api:a.size,repo:r.size,onlyApi,onlyRepo,nameDiff};
}

/* Gear affixes only: Idol and Riven lines are not in data/game.json affixes[] and are left out here */
const gearAffix=id=>!/^(idol_|riven95_)/.test(id);

function readJsonIfExists(p){return fs.existsSync(p)?JSON.parse(fs.readFileSync(p,"utf8")):null;}
function findItems(dir){
  const c=[path.join(dir,"Items"),path.join(dir,"Data","Items"),path.join(dir,"BrokenOath","Data","Items"),dir];
  return c.find(x=>fs.existsSync(path.join(x,"item_bases.json")))||null;
}

function readCache(){
  try{return JSON.parse(fs.readFileSync(CACHE_FILE,"utf8"));}
  catch(e){
    if(e.code!=="ENOENT")console.warn("cache unreadable, starting fresh: "+e.message);
    return null;
  }
}
function writeCache(state){
  fs.mkdirSync(CACHE_DIR,{recursive:true});
  const tmp=CACHE_FILE+".tmp";
  fs.writeFileSync(tmp,JSON.stringify(state));
  fs.renameSync(tmp,CACHE_FILE);
}

const short=(list)=>list.length?list.slice(0,5).join(", ")+(list.length>5?" … (+"+(list.length-5)+")":""):"none";
const line=(label,c)=>console.log("  "+label.padEnd(10)+"API "+String(c.api).padStart(4)+" | other "+String(c.repo).padStart(4)+" | only API "+c.onlyApi.length+" ("+short(c.onlyApi)+") | only other "+c.onlyRepo.length+" ("+short(c.onlyRepo)+") | name diff "+c.nameDiff.length+(c.nameDiff.length?" ("+short(c.nameDiff)+")":""));

export async function main(argv){
  const di=argv.indexOf("--data");
  if(di>=0&&!argv[di+1]){console.error("usage: node tools/api-check.mjs [--data <Data folder>]");return 2;}
  const dataArg=di>=0?argv[di+1]:null;
  const prev=readCache();

  let version,index,files,plan,stateVersion,stateIndex;
  try{
    const rv=await getCached(API_BASE+"version.json",prev&&prev.version);
    version=checkVersion(rv.data);
    const ri=await getCached(API_BASE+"game-data/index.json",prev&&prev.index);
    index=checkIndex(ri.data);
    plan=planFiles(prev,version,index);
    files={};
    if(plan.fetch){
      for(const name of GAME_FILES){
        const old=prev&&prev.files&&prev.files[name];
        const same=old&&old.hash===index.data_hash;
        const r=await getCached(API_BASE+"game-data/"+name+"?v="+encodeURIComponent(index.data_hash),same?old:undefined);
        files[name]={hash:index.data_hash,etag:r.etag,data:checkGameFile(name,r.data)};
      }
    }else{
      for(const name of GAME_FILES)files[name]=prev.files[name];
    }
    stateVersion={etag:rv.etag,data:version};
    stateIndex={etag:ri.etag,data:index};
  }catch(e){
    console.error("API check failed, cache not changed: "+e.message);
    return 1;
  }

  const repo=JSON.parse(fs.readFileSync(path.join(HERE,"..","data","game.json"),"utf8"));
  const newReasons=[];
  if(index.game_build>DATA_BUILD.build)newReasons.push("API build "+index.game_build+" > repo build "+DATA_BUILD.build);
  if(prev&&prev.index&&prev.index.data.data_hash!==index.data_hash)newReasons.push("data_hash changed since last run");
  if(!prev)newReasons.push("first run, no cache");
  const vg=version.game_data||{};
  console.log("API stand");
  console.log("  version.json  game_build "+version.game_build+", patch "+version.patch+", generated_at "+version.generated_at+", game_data.patch "+vg.patch);
  console.log("  index.json    game_build "+index.game_build+", patch "+index.patch+", hotfix "+index.hotfix+", build_pending "+index.build_pending+", data_hash "+index.data_hash+", game_data_updated_at "+index.game_data_updated_at);
  if(String(vg.patch)!==String(index.patch))console.log("  note: version.json (patch "+vg.patch+") runs ahead of index.json (patch "+index.patch+")");
  if(index.build_pending)console.log("  note: build_pending is true, numbers may still change");
  console.log("Repo stand");
  console.log("  js/config.js  DATA_BUILD build "+DATA_BUILD.build+", read "+DATA_BUILD.read+", apiChecked "+DATA_BUILD.apiChecked);
  console.log("Result");
  console.log("  build: API "+index.game_build+" vs repo "+DATA_BUILD.build+(index.game_build>DATA_BUILD.build?" -> API newer":index.game_build===DATA_BUILD.build?" -> same":" -> repo newer"));
  console.log("  game files fetched: "+(plan.fetch?"yes":"no")+" ("+plan.reason+")");
  console.log("  new: "+(newReasons.length?"yes - "+newReasons.join("; "):"no"));

  console.log("Compare API vs data/game.json (gear affixes only, Idol/Riven left out)");
  const apiBases=files["item_bases.json"].data.bases.map(b=>[b.Id,b.Name]);
  const apiReds=files["uniques.json"].data.uniques.map(u=>[u.Id,u.Name]);
  const apiAff=files["affixes.json"].data.affixes.map(a=>[a.Id]).filter(x=>gearAffix(x[0]));
  line("bases",compareSets(apiBases,repo.data.bases));
  line("reds",compareSets(apiReds,repo.data.reds));
  line("affixes",compareSets(apiAff,repo.affixes.map(a=>[a.id])));
  console.log("  not comparable: stat_text (repo has no text table), lines/picker texts, idol groups, riven lines, drop weights, tiers");

  let localOut=null;
  if(dataArg){
    const items=findItems(path.resolve(dataArg));
    console.log("Compare API vs local game files"+(items?" ("+items+")":""));
    if(!items){console.log("  no Items/item_bases.json under "+dataArg+": not compared");}
    else{
      const lb=readJsonIfExists(path.join(items,"item_bases.json")),lu=readJsonIfExists(path.join(items,"uniques.json")),la=readJsonIfExists(path.join(items,"affixes.json"));
      if(lb)line("bases",compareSets(apiBases,lb.bases.map(b=>[b.Id,b.Name])));
      if(lu)line("reds",compareSets(apiReds,lu.uniques.map(u=>[u.Id,u.Name])));
      if(la)line("affixes",compareSets(apiAff,la.affixes.map(a=>[a.Id]).filter(x=>gearAffix(x[0]))));
      localOut={bases:lb?lb.bases.length:null,reds:lu?lu.uniques.length:null,affixes:la?la.affixes.length:null};
    }
  }

  writeCache({checked_at:new Date().toISOString(),version:stateVersion,index:stateIndex,files,
    last:{api_build:index.game_build,data_hash:index.data_hash,new:newReasons.length>0,local:localOut}});
  console.log("cache written: tools/.api-cache/state.json");
  return 0;
}

const isMain=process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href;
if(isMain)main(process.argv.slice(2)).then(c=>{process.exitCode=c;});
