/* Backup and restore (Import tab). */
import {makeBackup,readBackup,applyBackup,backupName,unknownIdRules,BACKUP_MAX_BYTES} from "./backup.js";
import {BASE_BY_ID,BASEN,LINEN,MAX_RULES,DATA_BUILD,REDN,decode,mlist} from "./filter-engine.js";
import {$,toast} from "./dom.js";
import {esc} from "./texts.js";
import {save} from "./history.js";
import {shrShow,shrClose} from "./dialog-ui.js";

/* ---- 1-click backup and restore (Import tab) ---- */
function bkDownload(){
  try{
    save();const now=new Date().toISOString(),a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([makeBackup(localStorage,now,DATA_BUILD.build)],{type:"application/json"}));a.download=backupName(now);
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast("Backup downloaded.");
  }catch(e){toast("The backup could not be created. Copy the filter code to keep it.",true);}
}
const BK_WHY={size:"This file is too large to be a backup.",json:"This file could not be read. It may be cut off or damaged.",
  foreign:"This file is not an Oathfilter backup.",newer:"This backup was made by a newer version of Oathfilter. Reload the page and try again.",
  damaged:"This backup is damaged and cannot be restored."};
const bkCheck=()=>({decode,maxRules:MAX_RULES,unknown:rs=>unknownIdRules(rs,mlist,
  {a:id=>id in LINEN,b:id=>id in BASEN||id in BASE_BY_ID,rn:id=>id in REDN})});
/* what the person should know before the restore; nothing in the file is changed */
function bkNotes(b){
  return[b.build!==null&&b.build!==DATA_BUILD.build?"Saved with game data build "+b.build+", this page has build "+DATA_BUILD.build+".":"",
    b.over?"Rules over the limit of "+MAX_RULES+": "+b.over+". They are kept, but the game will not take them all.":"",
    b.unknown?"Rules with bases or affixes this page does not know: "+b.unknown+". They are kept as they are.":"",
    b.wide?"A rule goes over a list limit.":"",b.bad?"A rule has unreadable fields. Default values will be used for them.":"",
    b.badModules?"Unreadable modules that will not show up: "+b.badModules:"",
    b.badParts?"Parts of the backup are unreadable and will start empty: "+b.badParts:""].filter(Boolean);
}
async function bkRestore(file){
  if(!file)return;
  /** @type {any} */let b={ok:false,why:"size"};
  if(file.size<=BACKUP_MAX_BYTES){try{b=readBackup(await file.text(),bkCheck());}catch(e){b={ok:false,why:"damaged"};}}
  if(!b.ok){toast(BK_WHY[b.why],true);return;}
  shrShow({title:"Restore this backup?",desc:"It replaces the filter, modules and lists in this browser.",
    body:`<p class="shw">Rules: ${b.rules} · Modules: ${b.modules}${b.saved?" · "+esc(b.saved.slice(0,10)):""}</p>`+bkNotes(b).map(n=>`<p class="shw bk-note">${esc(n)}</p>`).join(""),focus:"bkNo",
    buttons:[{id:"bkYes",text:"Restore Backup",cls:"gold",fn:()=>{let done=false;try{done=applyBackup(localStorage,b.data);}catch(e){} /* blocked site data */if(done)location.reload();else{shrClose();toast("The backup could not be restored. Nothing was changed.",true);}}},
      {id:"bkNow",text:"Download current state first",fn:bkDownload},{id:"bkNo",text:"Cancel",fn:shrClose}]});
}

/* page parts of this file: called once by app.js, in the order set there */
export function initBackup(){
$("#bkSave").onclick=bkDownload;
$("#bkLoad").onclick=()=>$("#bkFile").click();
$("#bkFile").onchange=e=>{const f=e.target.files[0];e.target.value="";bkRestore(f);};
}
