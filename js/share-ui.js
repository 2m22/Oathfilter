/* Share: make, update and copy links. */
import {SHARE} from "./config.js";
import {stats} from "./stats.js";
import {COPY,EZ,F,NAME_MAX,clip,easyGen,ezLinked} from "./filter-engine.js";
import {$,isPhone,toast} from "./dom.js";
import {esc} from "./texts.js";
import {V} from "./page-state.js";
import {SH_ID,shClean,shPack,shPayload,shKey,shKeyOf} from "./share-code.js";
import {exportGate,askWhich} from "./export-ui.js";
import {ezOutdated,ownFilter} from "./easy-ui.js";

/* share a module: same link service and offline fallback as the filter share. Returns {url,offline} or null. */
async function mdShare(x){
  const pl={bofilter:x.c,ruleNames:(x.n||[]).map(v=>clip(v||"",NAME_MAX))};
  try{const key=await shKey(pl),old=shCache.get(key,shBase());
    if(old)return {url:old+"&m",offline:old.indexOf("#s=")>0};
    try{const url=shBase()+"#f="+(await shPost(pl)).id;shCache.put(key,url);return {url:url+"&m",offline:false};}catch(e){const url=shBase()+"#s="+await shPack(pl)+"&m";return {url,offline:true};}}
  catch(e){return null;}
}
const shBase=()=>location.origin+location.pathname; /* the plain address of the page, without "?…" */
/* 20 s: the database behind the links answers in 1 s, but about one request in a hundred takes 5 to 12 s (measured 2027-01-01) */
async function shFetch(url,opt){const ac=new AbortController(),t=setTimeout(()=>ac.abort(),20000);try{return await fetch(url,Object.assign({signal:ac.signal},opt||{}));}finally{clearTimeout(t);}}
/* own: {} = a new link this browser can update later, {id,key} = a new version behind that link, nothing = a fixed copy (modules). Returns {id,key}. */
async function shPost(pl,own){
  const nm={};(pl.ruleNames||[]).forEach((x,i)=>{if(x)nm[i]=x;}); /* the service stores rule names as an object keyed by rule position */
  const body=JSON.stringify(Object.assign({bofilter:pl.bofilter,ruleNames:nm},own?{filterName:pl.filterName||""}:{},own?(own.id?{key:own.key}:{live:true}):{}));let r;
  if(own&&own.id){
    r=await shFetch(SHARE.url+"/s/"+own.id,{method:"PUT",headers:{"Content-Type":"application/json"},body});
    if(!r.ok)throw Object.assign(new Error("HTTP "+r.status),{status:r.status});
    return own;}
  try{r=await shFetch(SHARE.url+"/s",{method:"POST",headers:{"Content-Type":"application/json"},body});}
  catch(e){if(e&&e.name==="AbortError")throw e;r=await shFetch(SHARE.url+"/s",{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body});} /* second try without a preflight */
  if(!r.ok)throw new Error("HTTP "+r.status);
  const j=await r.json(),id=j&&(j.id||(j.data&&j.data.id));
  if(typeof id!=="string"||!SH_ID.test(id))throw new Error("no id");
  return {id,key:typeof j.key==="string"?j.key:""};}
let shLast={src:"",busy:false};
/* links made in this browser with their edit key: only this list can change them. Not part of a backup, because backups get passed on. */
const shLive={key:"oathfilter-share-live"+SHARE.keyEnd,
  all(){try{const o=JSON.parse(localStorage.getItem(this.key)||"[]");return Array.isArray(o)?o.filter(x=>x&&/^[a-z0-9]{4,12}$/.test(x.id)&&typeof x.key==="string"&&typeof x.name==="string"):[];}catch(e){return [];}},
  put(x){try{localStorage.setItem(this.key,JSON.stringify([x].concat(this.all().filter(y=>y.id!==x.id)).slice(0,50)));return true;}catch(e){return false;}}};
/* the preview page of the service: chats read the name there, people are sent on to #f=<id> */
const shUrl=id=>SHARE.url+"/v/"+id+(location.pathname.indexOf("/Oathfilter/test/")===0?"?test":"");
/* same filter + same rule names = same link: remembered in this browser (newest 30), so repeated clicks do not create new entries on the service */
const shCache={key:"oathfilter-share-cache"+SHARE.keyEnd,
  all(){try{const o=JSON.parse(localStorage.getItem(this.key)||"[]");return Array.isArray(o)?o.filter(x=>x&&typeof x.k==="string"&&typeof x.u==="string"):[];}catch(e){return [];}},
  get(k,base){const x=this.all().find(y=>y.k===k&&y.u.indexOf(base+"#f=")===0);return x?x.u:"";},
  put(k,u){try{localStorage.setItem(this.key,JSON.stringify([{k,u}].concat(this.all().filter(y=>y.k!==k)).slice(0,30)));}catch(e){}}};
const shMsg=(m,bad)=>{const e=$("#shMsg");e.textContent=m;e.style.color=bad?"var(--hide-fg)":"";};
async function shCopyText(txt,ok){
  try{await navigator.clipboard.writeText(txt);shMsg(ok);return;}catch(e){}
  try{const ta=document.createElement("textarea");ta.value=txt;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();const done=document.execCommand("copy");ta.remove();if(done){shMsg(ok);return;}}catch(e){}
  const u=$("#shUrl");u.focus();u.select();shMsg(COPY.blocked+" The link is selected: press Ctrl+C.",true);}
/* what Share sends: in Easy Mode the Easy preview (like Copy filter code), otherwise the active filter. Neither is changed. */
let shOwn=false; /* Quick Setup: the own filter was picked for sharing instead of the preview */
const shSrc=()=>EZ.m==="easy"&&V.view==="edit"&&!shOwn?{preset:"-1",rules:easyGen(EZ.s).rules}:F;
/* the small "Name or update" part: this link first, then older links of this browser */
function shPick(id){
  const own=shLive.all(),x=own.find(y=>y.id===id);
  $("#shMore").hidden=!x;if(!x)return;
  $("#shPick").innerHTML=own.map(y=>`<option value="${y.id}" data-noi18n>${esc((y.name?y.name+" · ":"")+y.id)}</option>`).join("");
  $("#shPick").value=id;$("#shPickF").hidden=own.length<2;$("#shName").value=x.name;}
/* own: put the filter behind this link of yours; without it a new link is made (or the one this exact filter already has) */
const shRun=async own=>{
  if(shLast.busy)return;
  const f=shSrc();
  if(!f.rules.length){shMsg("Add at least one rule first.",true);return;}
  const btns=[$("#shMake"),$("#shGo")],end=(m,bad)=>{shLast.busy=false;btns.forEach(b=>{b.disabled=false;});shMsg(m,bad);};
  shLast.busy=true;btns.forEach(b=>{b.disabled=true;});
  const src=shKeyOf(f),rules=await exportGate(f.rules,"share");
  if(!rules)return end("Not shared. Nothing was changed.");
  const name=own?shClean($("#shName").value,SHARE.nameMax):"",pl=Object.assign(shPayload(rules,f),{filterName:name}),k=await shKey(pl),long=pl.bofilter.length>SHARE.codeMax;
  const show=(url,id)=>{shLast.src=src;$("#shUrl").value=url;$("#shRes").hidden=false;shPick(id);
    setTimeout(()=>{if(window.shSync)window.shSync();},0);}; /* the filter may have changed while the link was created */
  if(own){
    if(long)return end("This filter is too long for a short link, so the link still shows the older version.",true);
    shMsg("Updating link…");
    try{await shPost(pl,own);}
    catch(e){return end(e.status===403?"This link can no longer be updated. Press Share to create a new one.":e.status===429?"Too many changes in a short time. Try again in 10 minutes.":"The link could not be updated. It still shows the older version. Try again later.",true);}
    shLive.put({id:own.id,key:own.key,name,k});show(shUrl(own.id),own.id);
    return end("Link updated. Everyone who opens it now sees this version.");}
  const old=shLive.all().find(y=>y.k===k);
  $("#shRes").hidden=true;shMsg("Creating link…");stats.area("share");
  let msg="Link created.",bad=false;
  if(old){show(shUrl(old.id),old.id);msg="This exact filter was shared before. Here is the same link, nothing new was stored.";}
  else try{
    if(long)throw new Error("too long");
    const r=await shPost(pl,{});
    if(r.key)shLive.put({id:r.id,key:r.key,name,k});
    show(r.key?shUrl(r.id):shBase()+"#f="+r.id,r.id);
  }catch(e){
    let url;try{url=shBase()+"#s="+await shPack(pl);}catch(e2){return end("The link could not be created. Copy the game code instead.",true);}
    bad=long||url.length>1800;msg=long?"This filter is too long for a short link, so this is an offline link. It works the same, but Discord may cut it.":"The share service could not be reached, so this is an offline link. It works without the service"+(bad?", but it is long and Discord may cut it.":".");show(url,"");}
  end(msg,bad);
  if(EZ.m==="easy"&&V.view==="edit")toast("The link holds "+(shOwn||ezLinked()?"your filter":"the Quick Setup preview")+" ("+rules.length+" rules).");};

/* page parts of this file: called once by app.js, in the order set there */
export function initShare(){
window.shSync=()=>{const r=$("#shRes");if(r&&!r.hidden&&shLast.src!==shKeyOf(shSrc())){r.hidden=true;shMsg("The filter changed. Create a new link to share the latest version.");}};
$("#shClose").onclick=()=>{$("#shPanel").hidden=true;};
$("#shMake").onclick=()=>{
  const go=mine=>{shOwn=mine;$("#shPanel").hidden=false;shRun();};
  if(EZ.m==="easy"&&V.view==="edit"&&(ownFilter()||ezOutdated()))askWhich("share",easyGen(EZ.s).rules,go);else go(false);};
$("#shPick").onchange=e=>shPick(e.target.value);
$("#shName").onkeydown=e=>{if(e.key==="Enter")$("#shGo").click();};
$("#shGo").onclick=()=>{const x=shLive.all().find(y=>y.id===$("#shPick").value);if(x)shRun(x);};
/* phone: the share window of the system (chats, Discord); closing it is no error */
$("#shNat").hidden=!(isPhone()&&navigator.share);
$("#shNat").onclick=()=>{navigator.share({title:"Oathfilter",url:$("#shUrl").value}).catch(()=>{});};
$("#shCopy").onclick=()=>shCopyText($("#shUrl").value,"Link copied.");
$("#shDisc").onclick=()=>shCopyText("[Oathfilter filter]("+$("#shUrl").value+")","Discord link copied.");
$("#shUrl").addEventListener("focus",e=>e.target.select());
}

export {mdShare,shBase,shFetch};
