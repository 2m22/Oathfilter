/* Broken Oath public API files -> the folder layout tools/import-gamefiles.mjs reads (NewMeta/Items/<file>.json.nm).
   Pure functions, no network. What the API keeps secret stays out: an entry named "hidden" or "a secret ..." keeps the name this page
   already has, and is left out when the page does not know it yet (API rule: never show what the API hides). */
import fs from "node:fs";
import path from "node:path";

export const API_ITEM_FILES=["item_bases","uniques","affixes","affixes_riven","stat_text"];
const SECRET=/^hidden$|^a secret\b/i;
const need=(ok,msg)=>{if(!ok)throw new Error("API format: "+msg);};

/* the kind of line, without its numbers */
const sig=l=>JSON.stringify([l.Stat||l.Rule||"",l.Types||[],l.Tags||[],l.When||[],l.Of||"",l.Read||"",l.Pool||"",Object.keys(l).filter(k=>k!=="V").sort()]);

/* api: {item_bases, uniques, affixes, affixes_riven, stat_text} as fetched; game: data/game.json.
   Returns {files: {name: content}, words, secret: [ids left out], unclear: [new affix ids without a known text], build} */
export function convert(api,game){
  API_ITEM_FILES.forEach(f=>need(api[f]&&typeof api[f]==="object",f+" missing"));
  const bases=api.item_bases.bases,reds=api.uniques.uniques,all=api.affixes.affixes,riven=api.affixes_riven.affixes,texts=api.stat_text.texts;
  need([bases,reds,all,riven,texts].every(a=>Array.isArray(a)&&a.length),"an item list is missing or empty");
  const secret=[],nb=new Map(game.data.bases),nr=new Map(game.data.reds);
  const open=(list,names)=>list.flatMap(x=>{need(x.Id&&x.Name,"entry without Id or Name");if(x.Id!=="hidden"&&!SECRET.test(x.Name))return[x];
    if(names.has(x.Id))return[{...x,Name:names.get(x.Id)}];secret.push(x.Id);return[];});
  const outBases=open(bases,nb),have=new Set(outBases.map(b=>b.Id));
  const outReds=open(reds,nr).filter(u=>{if(have.has(u.BaseId))return true;secret.push(u.Id);return false;}).map(u=>({...u,Mods:(u.Mods||[]).map(m=>{
    need(m.Line&&(m.Line.Stat||m.Line.Rule),u.Id+": a line without Stat or Rule");return{...m,Mod:{Stat:m.Line.Stat||m.Line.Rule,Mode:"New"}};})}));
  /* ids end up in js/drop-check.js and names on the page, and nobody reads them before they reach test */
  bases.concat(reds,all,riven).forEach(x=>need(/^\w+$/.test(x.Id),"odd id "+JSON.stringify(x.Id)));
  bases.concat(reds).forEach(x=>need(!/[<>`]/.test(x.Name),"odd name "+JSON.stringify(x.Name)));
  const gear=all.filter(a=>!/^riven95_/.test(a.Id));
  gear.concat(riven).forEach(a=>need(a.Id&&a.Line&&Array.isArray(a.Tiers)&&a.Tiers.length&&Array.isArray(a.BaseTags)&&Array.isArray(a.ExcludeTags),"affix "+(a.Id||"?")+" lacks Line, Tiers or tags"));
  /* a new affix takes the text of known affixes with the very same kind of line, if they all agree */
  const known=new Map();gear.forEach(a=>{const t=game.data.lid[a.Id];if(t){const k=sig(a.Line);(known.get(k)||known.set(k,new Set()).get(k)).add(t);}});
  const words={},unclear=[];
  gear.filter(a=>!(a.Id in game.data.lid)).forEach(a=>{const t=known.get(sig(a.Line));if(t&&t.size===1)words["affixes/"+a.Id]=[...t][0];else{words["affixes/"+a.Id]=a.Id;unclear.push(a.Id);}});
  return{secret,unclear,words,files:{
    "item_bases.json":{bases:outBases},"uniques.json":{uniques:outReds},"affixes.json":{Drop:api.affixes.Drop,affixes:gear},
    "affixes_riven95.json":{affixes:riven},"affixes_vowfx98.json":{affixes:[]},"stat_text.json":{texts}}};
}

export function writeGameFolder(dir,c){
  const items=path.join(dir,"NewMeta","Items"),tx=path.join(dir,"NewMeta","Texts");
  fs.mkdirSync(items,{recursive:true});fs.mkdirSync(tx,{recursive:true});
  Object.entries(c.files).forEach(([f,d])=>fs.writeFileSync(path.join(items,f+".nm"),JSON.stringify(d)));
  fs.writeFileSync(path.join(tx,"line_words.en.json.nm"),JSON.stringify({Words:c.words}));
  return items;
}
