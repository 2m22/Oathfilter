/* Broken Oath public API files -> the folder layout tools/import-gamefiles.mjs reads (NewMeta/Items/<file>.json.nm).
   Pure functions, no network. What the API keeps secret stays out: an entry named "hidden" or "a secret ..." keeps the name this page
   already has, and is left out when the page does not know it yet (API rule: never show what the API hides). */
import fs from "node:fs";
import path from "node:path";

export const API_ITEM_FILES=["item_bases","uniques","affixes","affixes_riven","stat_text"];
export const SECRET=/^hidden$|^a secret\b/i;
const need=(ok,msg)=>{if(!ok)throw new Error("API format: "+msg);};

/* the kind of line: everything in it but the rolled value. Two lines with the same kind say the same, so a known id whose kind changed needs a new text */
export const sig=l=>JSON.stringify(l,(k,v)=>k==="V"||k==="V2"||k==="v"?undefined:v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v);
/* what the texts on the page were checked against (the files in tools/api-raw/): the API format and the kind of every affix */
export const lineKinds=(index,api)=>({schema:index.schema??null,rules_version:index.rules_version??null,lines:Object.fromEntries(api.affixes.affixes.concat(api.affixes_riven.affixes).map(a=>[a.Id,sig(a.Line)]))});
/* reasons for a person to look: a known id that now says something else, or a new API format */
export function kindChanges(was,now,lid={}){
  const r=["schema","rules_version"].filter(k=>was[k]!==now[k]).map(k=>"API "+k+" "+was[k]+" -> "+now[k]+": read the notes in game-data/index.json, values or lines can mean something else");
  for(const [id,k] of Object.entries(now.lines))if(id in was.lines&&was.lines[id]!==k)r.push("affix "+id+" means something else now: "+was.lines[id]+" -> "+k+"; text on the page: \""+(lid[id.replace(/^riven95_/,"")]||"none")+"\" (data/game.json lid and lines, then the Quick Setup picks)");
  return r;
}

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
  /* ids and names end up on the page, and nobody reads them before they reach test */
  bases.concat(reds,all,riven).forEach(x=>need(/^\w+$/.test(x.Id),"odd id "+JSON.stringify(x.Id)));
  bases.concat(reds).forEach(x=>need(!/[<>`]/.test(x.Name),"odd name "+JSON.stringify(x.Name)));
  bases.concat(reds).forEach(x=>["Level","DropWeight"].forEach(k=>need(x[k]===undefined||x[k]===null||Number.isFinite(x[k])&&x[k]>=0,x.Id+": "+k+" is not a number: "+JSON.stringify(x[k]))));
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

/* values no real patch has: a file the API wrote only in part, or with a new meaning, must not reach the page unread */
export function oddValues(api){
  const r=[],num=Number.isFinite,add=(id,t)=>r.push("odd value: "+id+" "+t);
  api.affixes.affixes.concat(api.affixes_riven.affixes).forEach(a=>{
    if(a.Weight!==undefined&&!(num(a.Weight)&&a.Weight>=0))add(a.Id,"weight "+a.Weight);
    a.Tiers.forEach((t,i)=>{const n=a.Id+" tier "+(i+1);
      if(!num(t.Min)||!num(t.Max))add(n,"has no numbers");else if(t.Min>t.Max)add(n,"goes from "+t.Min+" to "+t.Max);
      if(t.ILvl!==undefined&&!(num(t.ILvl)&&t.ILvl>=0&&t.ILvl<=200))add(n,"item level "+t.ILvl);
      if(t.Weight!==undefined&&!(num(t.Weight)&&t.Weight>=0))add(n,"weight "+t.Weight);});});
  api.item_bases.bases.concat(api.uniques.uniques).forEach(x=>{if(num(x.Level)&&x.Level>120)add(x.Id,"level "+x.Level);});
  for(const l of [api.item_bases.bases,api.uniques.uniques,api.affixes.affixes,api.affixes_riven.affixes]){const seen=new Set();l.forEach(x=>{if(x.Id!=="hidden"&&seen.has(x.Id))add(x.Id,"is listed twice");seen.add(x.Id);});}
  return r;
}
/* affix ids that are gone -> the new id with the very same kind of line and kind of item, when there is exactly one; only a hint for OLD_ID in js/patch-check.js */
export function renamedAffixes(was,now){
  const idol=a=>/^idol/.test(a.Id),have=new Set(now.map(a=>a.Id)),had=new Set(was.map(a=>a.Id)),fresh=now.filter(a=>!had.has(a.Id));
  return was.filter(a=>!have.has(a.Id)&&a.Line).flatMap(a=>{const c=fresh.filter(b=>sig(b.Line)===sig(a.Line)&&idol(a)===idol(b));return c.length===1?[[a.Id,c[0].Id]]:[];});
}
