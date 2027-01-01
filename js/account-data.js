/* Player account: pure helpers, no page and no network (also run in tests/logic-account.mjs).
   Where the account is offered, how a filter or module is written as text, and the one decision of the sync. */
import {NAME_MAX} from "./config.js";

/* "main" | "test" | "local" | "" (off): where the service may send the sign-in back to */
export function accountSite(loc){
  if(loc.origin==="http://localhost:5500"&&loc.pathname.replace(/index\.html$/,"")==="/")return "local";
  if(loc.origin==="https://2m22.github.io"){
    if(loc.pathname.indexOf("/Oathfilter/test/")===0)return "test";
    if(loc.pathname.replace(/index\.html$/,"")==="/Oathfilter/")return "main";
  }
  return "";
}
export const b64=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
export const challengeOf=async v=>b64(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v)));

/* saved filter <-> text in the account */
export const filterData=(f,encode)=>JSON.stringify({c:encode(f),names:f.rules.map(r=>r.name||"")});
export function readFilterData(data,decode){
  try{const o=JSON.parse(data),g=decode(o.c);if(!g.filter.rules.length)return null;
    g.filter.rules.forEach((r,i)=>{r.name=String((o.names||[])[i]||"").slice(0,NAME_MAX);});return g;}catch(e){return null;}
}
export function readModuleData(data,decode){
  try{const m=JSON.parse(data);if(!m||typeof m.id!=="string"||typeof m.name!=="string"||typeof m.c!=="string")return null;decode(m.c);return m;}catch(e){return null;}
}

/* What the sync compares: a hash of the rules, and the Quick Setup settings as text. The settings stay readable, because every version of
   the page may write them differently: recipe() brings both sides to the form of this version, so a page update is never taken for an edit. */
export async function markOf(data){const {e,...filter}=JSON.parse(data);return{hash:await challengeOf(JSON.stringify(filter)),e:e?JSON.stringify(e):""};}
/* st without e was written before 01.01.2027: its hash covers the whole text */
export async function sameAs(st,data,recipe){
  if(!st||!st.hash)return false;
  if(typeof st.e!=="string")return st.hash===await challengeOf(data);
  const m=await markOf(data);return st.hash===m.hash&&recipe(st.e)===recipe(m.e);
}
/* st: what this browser last synced {rev, hash, e}; same: the local filter is still that one; item: the synced filter in the account */
export function syncStep(st,same,item){
  if(!item||item.deleted)return "push";
  if(st&&st.rev===item.rev)return same?"none":"push";
  return same?"pull":"both";
}

/* a date as the account window shows it */
export const day=t=>new Date(t).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"});
