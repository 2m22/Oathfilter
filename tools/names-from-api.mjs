/* Item names of the game in every page language: lang/<code>.json sections "bases" and "reds", taken from the public API's own lang/<code>.json.
     node tools/names-from-api.mjs            counts what is missing or outdated (exit 1 if anything is)
     node tools/names-from-api.mjs --write    brings the names up to date
   tools/patch-auto.mjs does the same with every patch. Nothing else in the language files is touched.
   A name the API keeps secret or does not have stays as it was; ids the page no longer has go; a name equal to the English one is left out (the page falls back to English). */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {API_BASE,getCached,checkIndex} from "./api-check.mjs";
import {SECRET} from "./api-to-gamefiles.mjs";
import {langCodes,langText,readLang} from "./i18n.mjs";

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const KEY={bases:id=>"bases."+id+".Name",reds:id=>"uniques."+id+".Name"},PART={bases:"item_bases",reds:"uniques"};
/* names end up in the page: plain text only */
const plain=v=>typeof v==="string"&&v.trim()===v&&v.length>0&&v.length<=100&&!/[<>`"{}\n]/.test(v);

/* lang: one language file of this repo; api, en: that language and English from the API; data: game.json "data". Returns {bases, reds, added, changed: [[id, old, new]], gone} */
export function mergeNames(lang,api,en,data){
  const out={added:0,changed:[],gone:0};
  for(const s of ["bases","reds"]){
    const old=lang[s]||{},now=out[s]={},a=api.text[PART[s]]||{},e=en.text[PART[s]]||{},ids=new Set(data[s].map(x=>x[0]));
    for(const [id,name] of data[s]){
      const v=a[KEY[s](id)],orig=e[KEY[s](id)];
      if(!plain(v)||!orig||SECRET.test(orig)||SECRET.test(v)){if(old[id])now[id]=old[id];continue;}
      if(v!==name)now[id]=v;
      if(!old[id]){if(v!==name)out.added++;}else if(old[id]!==v)out.changed.push([id,old[id],v]);
    }
    out.gone+=Object.keys(old).filter(id=>!ids.has(id)).length;
  }
  return out;
}

/* get: path below API_BASE -> JSON. Everything is loaded and checked before the first file is written. */
export async function updateNames(get,{build,hash,data,write=false}){
  const load=async c=>{const d=await get("game-data/lang/"+c+".json?v="+encodeURIComponent(hash));
    if(d.culture!==c||d.game_build!==build||!d.text||!d.text.item_bases||!d.text.uniques)throw new Error("API format: lang/"+c+".json");return d;};
  const en=await load("en"),sum={added:0,changed:0,gone:0,langs:{}},files=[];
  for(const c of langCodes()){
    const L=readLang(c),r=mergeNames(L,await load(c),en,data);
    sum.added+=r.added;sum.changed+=r.changed.length;sum.gone+=r.gone;sum.langs[c]=r;
    if(r.added||r.changed.length||r.gone)files.push([c,langText({...L,bases:r.bases,reds:r.reds})]);
  }
  if(write)files.forEach(([c,t])=>fs.writeFileSync(path.join(ROOT,"lang",c+".json"),t));
  return sum;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  const write=process.argv.includes("--write"),get=async p=>(await getCached(API_BASE+p)).data;
  const G=JSON.parse(fs.readFileSync(path.join(ROOT,"data/game.json"),"utf8")),index=checkIndex(await get("game-data/index.json"));
  if(index.game_build!==G.source.build)throw new Error("the API has patch "+index.game_build+", this repo "+G.source.build+": run tools/patch-auto.mjs, it takes the names along");
  const s=await updateNames(get,{build:index.game_build,hash:index.data_hash,data:G.data,write});
  for(const [c,r] of Object.entries(s.langs))if(r.added||r.changed.length||r.gone)console.log(c+": "+r.added+" missing, "+r.changed.length+" outdated, "+r.gone+" no longer in the game");
  console.log(s.added+" missing, "+s.changed+" outdated, "+s.gone+" old entries"+(write?": written":""));
  process.exitCode=write||!(s.added+s.changed+s.gone)?0:1;
}
