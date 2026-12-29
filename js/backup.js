/* 1-click backup: everything the person made in this browser, as one JSON file, and back again. No server involved.
   Pure functions: the storage and the code decoder are passed in. */

/* caches and view state (share link cache, open folds, "seen" release) are left out on purpose */
export const BACKUP_KEYS=Object.freeze(["oathfilter4","oathfilter-names","oathfilter-easy","oathfilter-modules","oathfilter-lf-moved","oathfilter-lists","oathfilter-lang","oathfilter-theme"]);
export const BACKUP_MAX_BYTES=5*1048576;

/* build: the game data build the page had when the file was written */
export function makeBackup(storage,now,build){
  const data={};
  for(const k of BACKUP_KEYS){const v=storage.getItem(k);if(v!==null&&v!==undefined)data[k]=v;}
  return JSON.stringify({app:"oathfilter",v:1,saved:now,build,data});
}

export const backupName=iso=>"oathfilter-backup-"+iso.slice(0,10)+"-"+iso.slice(11,16).replace(":","")+".json";

/* rules that name a base, affix or red this page does not know (older or newer game data). known: {a,b,rn} -> id => boolean */
export const unknownIdRules=(rules,list,known)=>rules.filter(r=>
  [["a",known.a],["na",known.a],["b",known.b],["rn",known.rn]].some(([k,has])=>list(r,k).some(id=>!has(id)))).length;

const parsed=text=>{try{return{v:JSON.parse(text)};}catch(e){return null;}};
export const validLists=v=>!!v&&typeof v==="object"&&!Array.isArray(v)&&Object.values(v).every(a=>Array.isArray(a)&&a.every(x=>!!x&&typeof x==="object"&&typeof x.n==="string"&&Array.isArray(x.ids)&&x.ids.every(id=>typeof id==="string")));

/* -> {ok:false,why:"json"|"foreign"|"newer"|"damaged"}
   or {ok:true,data,rules,modules,saved,build,over,wide,bad,unknown,badModules,badParts}: the numbers are only reported, nothing in the data is changed.
   check: {decode, unknown(rules) -> number of rules, maxRules} */
export function readBackup(text,check){
  const top=parsed(text);
  if(!top)return{ok:false,why:"json"};
  const o=top.v;
  if(!o||o.app!=="oathfilter"||!o.data||typeof o.data!=="object")return{ok:false,why:"foreign"};
  if(o.v!==1)return{ok:false,why:o.v>1?"newer":"damaged"};
  const damaged={ok:false,why:"damaged"},data={};
  for(const k of BACKUP_KEYS)if(Object.prototype.hasOwnProperty.call(o.data,k)){if(typeof o.data[k]!=="string")return damaged;data[k]=o.data[k];}
  if(typeof data.oathfilter4!=="string"||!data.oathfilter4.startsWith("BOFILTER"))return damaged;
  let main;try{main=check.decode(data.oathfilter4);}catch(e){return damaged;}
  const rules=main.filter.rules;
  let modules=0,badModules=0,unknown=check.unknown(rules);
  if(data["oathfilter-modules"]!==undefined){
    const m=parsed(data["oathfilter-modules"]);if(!m||!Array.isArray(m.v))return damaged;
    for(const x of m.v){
      if(!x||typeof x.id!=="string"||typeof x.name!=="string"||typeof x.c!=="string"){badModules++;continue;}
      try{unknown+=check.unknown(check.decode(x.c).filter.rules);modules++;}catch(e){badModules++;}
    }
  }
  const badParts=["oathfilter-names","oathfilter-easy"].filter(k=>data[k]!==undefined&&!parsed(data[k])).length
    +(data["oathfilter-lists"]!==undefined&&(()=>{const lp=parsed(data["oathfilter-lists"]);return !lp||!validLists(lp.v);})()?1:0);
  return{ok:true,data,rules:rules.length,modules,saved:typeof o.saved==="string"?o.saved:"",build:Number.isInteger(o.build)?o.build:null,
    over:Math.max(0,rules.length-check.maxRules),wide:(main.warn||[]).some(w=>w.includes("list limit"))?1:0,
    bad:(main.warn||[]).some(w=>w.includes("unreadable fields"))?1:0,unknown,badModules,badParts};
}

/* replaces the listed keys with the backup; if one write fails, the old values are put back */
export function applyBackup(storage,data){
  const old=BACKUP_KEYS.map(k=>[k,storage.getItem(k)]);
  try{
    for(const k of BACKUP_KEYS)storage.removeItem(k);
    for(const k of BACKUP_KEYS)if(typeof data[k]==="string")storage.setItem(k,data[k]);
    return true;
  }catch(e){
    for(const [k] of old)storage.removeItem(k);
    for(const [k,v] of old)if(v!==null&&v!==undefined)try{storage.setItem(k,v);}catch(x){}
    return false;
  }
}
