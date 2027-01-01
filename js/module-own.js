/* The player's own modules: save rules as a module, paste, duplicate, delete, share, and replace the filter with one. Used by module-ui.js only.
   S: the state shared with module-ui.js (refs tick, sel, mode, shareUrl, imp, dlgKind, dlg, n; reactive form), rulesNow(), say(text,bad), reset()
   cards: what moduleCards() returns */
import {encode,uid,clip} from "./filter-engine.js";
import {sellCaution,cleanModule,cleanTags,uniqueName,duplicateModule,moduleCode,moduleToShare,moduleFromShare,CUSTOM_MAX} from "./modules.js";

export function ownModules(Vue,ctx,S,{mine,moduleOf}){
  const {computed,nextTick}=Vue,{tick,sel,mode,shareUrl,imp,dlgKind,dlg,n,form,rulesNow,say,reset}=S;
  /* ---- own module management ---- */
  const own=()=>mine.value.find(x=>"m:"+x.id===sel.value);
  const askReplace=()=>{if(!n.value){replace();return;}mode.value="rep";};
  const replace=async()=>{
    const m=own(),r=m&&moduleOf(sel.value);if(!r||!r.rules.length){say("This module could not be read.",true);return;}
    const k=sellCaution(r.rules);if(k.length&&!(await ctx.caution(k.map(s=>s.kind))))return;
    ctx.replace(r.rules,m.name);mode.value="";tick.value++;say("Replaced your filter with “"+m.name+"”.");
  };
  const picklist=computed(()=>{tick.value;return dlgKind.value==="save"?rulesNow().map((r,i)=>({id:r.id,text:(i+1)+". "+((r.name||"").trim()||ctx.describe(r))})):[];});
  const openForm=kind=>{dlgKind.value=kind;say("");form.over="";form.sel=rulesNow().some(r=>r.id===ctx.curId())?[ctx.curId()]:[];nextTick(()=>{const t=dlg.value&&dlg.value.querySelector(kind==="save"?"#mdName":"#mdImp");if(t)t.focus({preventScroll:true});});};
  const stored=()=>ctx.store.all().map(cleanModule).filter(Boolean);
  const save=all=>{
    const rs=rulesNow(),len=rs.length,name=clip(form.name.trim(),40);
    if(!name){say("Give the module a name first.",true);return;}
    if(!len){say("There are no rules to save.",true);return;}
    const part=all?rs.slice():rs.filter(r=>form.sel.includes(r.id));
    if(!part.length){say("Tick at least one rule.",true);return;}
    const list=stored(),i=list.findIndex(x=>x.name.toLowerCase()===name.toLowerCase());
    if(i>=0&&form.over!==name.toLowerCase()){form.over=name.toLowerCase();say("“"+list[i].name+"” already exists. Save again to overwrite it.");return;}
    if(i<0&&list.length>=CUSTOM_MAX){say("You can keep up to "+CUSTOM_MAX+" modules. Delete one first.",true);return;}
    const old=i>=0?list[i]:null;
    const rec=cleanModule({id:old?old.id:"m"+Date.now().toString(36)+uid().slice(0,3),name:old?old.name:name,c:encode({preset:"-1",rules:part}),n:part.map(r=>r.name||""),t:Date.now(),desc:form.desc.trim()||(old&&old.desc)||"",cat:form.cat.trim()||(old&&old.cat)||"",tags:form.tags.trim()?cleanTags(form.tags):(old&&old.tags)||[]});
    if(old)list[i]=rec;else list.unshift(rec);
    if(!ctx.store.put(list)){say(ctx.storageMsg,true);return;}
    form.name=form.desc=form.cat=form.tags=form.over="";form.sel=[];dlgKind.value="";tick.value++;
    say((old?"Updated “":"Saved “")+rec.name+"” ("+part.length+(part.length===1?" rule).":" rules)."));
  };
  const del=()=>{const m=own();if(!m)return;if(ctx.store.put(ctx.store.all().filter(y=>y.id!==m.id))){sel.value="";reset();tick.value++;say("Deleted “"+m.name+"”.");}else say("Could not delete (browser storage error).",true);};
  const dup=()=>{const m=own();if(!m)return;const r=duplicateModule(stored(),m.id);if(r.err){say(r.err,true);return;}if(!ctx.store.put(r.list)){say(ctx.storageMsg,true);return;}tick.value++;say("Duplicated as “"+r.module.name+"”.");};
  const fileOf=()=>moduleToShare(own());
  const copy=async(txt,ok)=>{try{await navigator.clipboard.writeText(txt);say(ok);}catch(e){say(ctx.copyBlocked,true);}};
  const share=async()=>{
    const key=sel.value,m=moduleOf(key);if(!m)return;
    say("Creating link…");const r=await ctx.share(m.own||{c:moduleCode(m.rules),n:m.rules.map(x=>x.name||"")});
    if(sel.value!==key)return;
    if(!r){say("The link could not be created.",true);return;}shareUrl.value=r.url;say(r.offline?"Offline link created. It works without the service"+(r.url.length>1800?", but it is long and Discord may cut it.":"."):"Link created.");
  };
  const doImport=()=>{
    const r=moduleFromShare(imp.value);if(r.err){say(r.err,true);return;}
    const list=stored();if(list.length>=CUSTOM_MAX){say("You can keep up to "+CUSTOM_MAX+" modules. Delete one first.",true);return;}
    r.module.name=uniqueName(list,r.module.name);list.unshift(r.module);
    if(!ctx.store.put(list)){say(ctx.storageMsg,true);return;}imp.value="";dlgKind.value="";tick.value++;say("Added “"+r.module.name+"” ("+r.rules+(r.rules===1?" rule).":" rules)."));
  };
  return {askReplace,replace,openForm,picklist,save,del,dup,fileOf,copy,share,doImport};
}
