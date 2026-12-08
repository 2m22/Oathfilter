/* 1-click backup: everything the person made in this browser, as one JSON file, and back again. No server involved.
   Pure functions: the storage and the code decoder are passed in. */

/* caches and view state (share link cache, open folds, "seen" release) are left out on purpose */
export const BACKUP_KEYS=Object.freeze(["oathfilter4","oathfilter-names","oathfilter-easy","oathfilter-modules","oathfilter-lf-moved","oathfilter-lists","oathfilter-lang"]);
export const BACKUP_MAX_BYTES=5*1048576;

export function makeBackup(storage,now){
  const data={};
  for(const k of BACKUP_KEYS){const v=storage.getItem(k);if(v!==null&&v!==undefined)data[k]=v;}
  return JSON.stringify({app:"oathfilter",v:1,saved:now,data});
}

export const backupName=iso=>"oathfilter-backup-"+iso.slice(0,10)+"-"+iso.slice(11,16).replace(":","")+".json";

/* -> {ok:true,data,rules,modules,saved} or {ok:false} */
export function readBackup(text,decode){
  try{
    const o=JSON.parse(text);
    if(!o||o.app!=="oathfilter"||o.v!==1||!o.data||typeof o.data!=="object")return{ok:false};
    const data={};
    for(const k of BACKUP_KEYS)if(Object.prototype.hasOwnProperty.call(o.data,k)){if(typeof o.data[k]!=="string")return{ok:false};data[k]=o.data[k];}
    if(typeof data.oathfilter4!=="string"||!data.oathfilter4.startsWith("BOFILTER"))return{ok:false};
    const rules=decode(data.oathfilter4).filter.rules.length;
    let modules=0;
    if(data["oathfilter-modules"]){const m=JSON.parse(data["oathfilter-modules"]);if(!Array.isArray(m))return{ok:false};modules=m.length;}
    return{ok:true,data,rules,modules,saved:typeof o.saved==="string"?o.saved:""};
  }catch(e){return{ok:false};}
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
