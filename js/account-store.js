/* Player account: the session and the requests to the account service. Knows nothing about the page's look.
   The service refuses a write whose rev is not the current one, so a newer account copy is never overwritten unseen. */
import {ACCOUNT} from "./config.js";

const KEY=ACCOUNT.key; /* not in BACKUP_KEYS: a backup file never holds the sign-in. Own key for the test services: both pages share one storage. */
const ERR={401:"You are signed out. Please sign in again.",409:"The account changed in the meantime, or it is full. Nothing was overwritten.",413:"This is too large for the account.",429:"Too many changes. Please try again later."};

/* everything the account code takes from the browser; the tests pass their own. storage is a function: reading localStorage can throw.
   limit: a request without an answer ends after this time (the database is sometimes slow, so not shorter). */
export const BROWSER={storage:()=>localStorage,fetch:(...a)=>fetch(.../** @type {[any]} */(a)),limit:()=>AbortSignal.timeout?.(20000),now:()=>Date.now(),setTimer:(f,ms)=>setTimeout(f,ms),clearTimer:t=>clearTimeout(t)};

/* onSession() runs after every sign-in and sign-out.
   -> session {token,user} | null, items (the list without the saved texts), busy (one action at a time, the sync included) */
export function createStore(onSession,env=BROWSER){
  const acc={session:null,items:[],busy:false,keep,call,load,live,put,newId};
  try{const s=JSON.parse(env.storage().getItem(KEY)||"null");if(s&&typeof s.token==="string"&&s.user)acc.session=s;}catch(e){}

  function keep(s){acc.session=s;try{if(s)env.storage().setItem(KEY,JSON.stringify(s));else env.storage().removeItem(KEY);}catch(e){}onSession();}

  async function call(path,method="GET",body){
    const away=()=>Error("The account service can't be reached. Your local filter and modules are unchanged.");
    let r;
    /* no cache option: the answers are no-store anyway, and with it the browser asks for permission (OPTIONS) before every single request */
    try{r=await env.fetch(ACCOUNT.url+path,{method,signal:env.limit(),body:body&&JSON.stringify(body),headers:{...(acc.session&&{Authorization:"Bearer "+acc.session.token}),...(body&&{"Content-Type":"application/json"})}});}
    catch(e){throw away();}
    if(r.status===401)keep(null);
    const j=await r.json().catch(()=>{if(r.ok)throw away();return{};}); /* cut off, or not our service */
    if(!r.ok)throw Object.assign(Error(ERR[r.status]||"That did not work ("+r.status+"). Nothing was changed."),{status:r.status,error:j.error});
    return j;
  }

  async function load(){acc.items=(await call("/items")).items;}
  function live(kind){return acc.items.filter(x=>x.kind===kind&&!x.deleted);}
  /* auto: a save nobody clicked; the service keeps fewer older versions of those */
  function put(kind,id,name,data,rev,auto){
    if(data.length>ACCOUNT.dataMax)throw Error("“"+name+"” is too large for the account.");
    return call("/items/"+kind+"/"+encodeURIComponent(id),"PUT",{name:name.slice(0,ACCOUNT.nameMax),data,rev,...(auto&&{auto:true})});
  }
  function newId(uid){return "f"+env.now().toString(36)+uid;}
  return acc;
}
