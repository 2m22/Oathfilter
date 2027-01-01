/* Filters inside a link: packing, unpacking and checking. No page access. */
import {SHARE} from "./config.js";
import {bzRules,EZ,F,NAME_MAX,clip,DATA_BUILD,ezHash,decode,encode,ezHashF,ezLinked,ezSnap} from "./filter-engine.js";

/* ---- share links: short link through the Oathfilter share worker (POST /s, GET /s/<id>); offline fallback #s=... ---- */
/* share service URL and name lengths: SHARE in config.js */
const SH_ID=/^[A-Za-z0-9_-]{3,40}$/;
const shClean=(v,n)=>String(v==null?"":v).replace(/[\u0000-\u001f]/g," ").trim().slice(0,n);
function b64uEnc(u8){let s="";for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
function b64uDec(t){const b=atob(t.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((t.length+3)%4));const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
/* offline link: JSON, deflate-raw when the browser can, base64url; first character says which (z = packed, p = plain) */
async function shPack(pl){
  const j=JSON.stringify(Object.assign({v:1,c:pl.bofilter,n:pl.ruleNames,sv:DATA_BUILD.build,d:ezHash(pl.bofilter)},pl.pre?{pm:pl.pre}:{},pl.e?{e:pl.e}:{}));let u=new TextEncoder().encode(j),m="p";
  try{if(typeof CompressionStream==="function"){const z=new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());if(z.length<u.length){u=z;m="z";}}}catch(e){u=new TextEncoder().encode(j);m="p";}
  return m+b64uEnc(u);}
/* decompressed cap in bytes (SHARE.maxUnpacked in config.js) */
/* simulator build link: #buildz=<raw deflate of the build JSON, base64url> */
async function bzUnpack(str){
  if(str.length>200000||typeof DecompressionStream!=="function")throw new Error("format");
  const rd=new Blob([b64uDec(str)]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(),parts=[];let n=0;
  for(;;){const r=await rd.read();if(r.done)break;n+=r.value.length;if(n>SHARE.maxUnpacked){try{await rd.cancel();}catch(e){}throw new Error("size");}parts.push(r.value);}
  const all=new Uint8Array(n);let o=0;parts.forEach(x=>{all.set(x,o);o+=x.length;});
  const j=JSON.parse(new TextDecoder().decode(all));if(!j||typeof j!=="object"||!Array.isArray(j.items))throw new Error("format");return j;}
function bzBuild(j,mode,hide){
  mode=mode||"leveling";hide=hide!==false;const r=bzRules(j,{mode,hide}),nm=shClean(j.name,SHARE.nameMax),nt=r.notes.slice();
  if(r.items===0)nt.push("The build wears no gear.");
  return{f:{preset:"-1",rules:r.rules},notes:nt,filterName:nm,authorName:"",bz:true,items:r.items,j,mode,hide};}
async function shUnpack(str){
  if(str.length>400000)throw new Error("size");
  const m=str[0],u=b64uDec(str.slice(1));let t;
  if(m==="z"){
    const rd=new Blob([u]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(),parts=[];let n=0;
    for(;;){const r=await rd.read();if(r.done)break;n+=r.value.length;if(n>SHARE.maxUnpacked){try{await rd.cancel();}catch(e){}throw new Error("size");}parts.push(r.value);}
    const all=new Uint8Array(n);let o=0;parts.forEach(x=>{all.set(x,o);o+=x.length;});t=new TextDecoder().decode(all);}
  else if(m==="p"){if(u.length>SHARE.maxUnpacked)throw new Error("size");t=new TextDecoder().decode(u);}else throw new Error("format");
  const o=JSON.parse(t);return{bofilter:o.c,filterName:o.f,authorName:o.a,ruleNames:o.n,sv:o.sv,d:o.d,pm:o.pm};}
/* offline links also carry: the data build, a hash of the compiled code (a drift check only), and when rules were merged the code of your filter before the merge, plus the Easy Mode state (preset, build buttons, toggles). The share service stores only the code and the rule names. */
function shPayload(rules,f){f=f||F;rules=rules||f.rules;return{bofilter:encode({preset:f.preset,rules}),ruleNames:rules.map(r=>clip(r.name||"",NAME_MAX)),pre:rules!==f.rules?encode(f):"",e:f!==F?{s:EZ.s,h:ezHashF(f)}:EZ.m==="easy"&&ezLinked()?ezSnap():null};}
async function shKey(pl){const t=JSON.stringify([pl.bofilter,pl.ruleNames]);
  try{const h=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t)));return Array.from(h,b=>b.toString(16).padStart(2,"0")).join("");}catch(e){let x=5381;for(let i=0;i<t.length;i++)x=((x<<5)+x+t.charCodeAt(i))|0;return "d"+(x>>>0).toString(16)+"-"+t.length;}}
const shKeyOf=f=>encode(f)+JSON.stringify(f.rules.map(r=>r.name||""));
function shBuild(pl){
  const bad=()=>({kind:"bad"});
  if(!pl||typeof pl.bofilter!=="string"||pl.bofilter.length>60000)throw bad();
  let d;try{d=decode(pl.bofilter);}catch(e){throw bad();}
  const f=d.filter;if(!f||!Array.isArray(f.rules))throw bad();
  if(pl.ruleNames&&typeof pl.ruleNames==="object")f.rules.forEach((r,i)=>{r.name=shClean(pl.ruleNames[i],NAME_MAX);});
  const nt=(d.notes||[]).slice();
  if(typeof pl.d==="string"&&pl.d!==ezHash(pl.bofilter))nt.push("This link's code does not match the check hash it was shared with, so it may have been changed after it was shared.");
  if(Number.isFinite(+pl.sv)&&+pl.sv&&+pl.sv!==DATA_BUILD.build)nt.push("It was made with game data build "+(+pl.sv)+"; this page has build "+DATA_BUILD.build+". Affixes or bases may differ.");
  return{f,notes:nt,filterName:shClean(pl.filterName,SHARE.nameMax),authorName:shClean(pl.authorName,SHARE.byMax)};}

export {SH_ID,shClean,shPack,bzUnpack,bzBuild,shUnpack,shPayload,shKey,shKeyOf,shBuild};
