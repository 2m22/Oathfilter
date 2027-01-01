/* Stand-ins for tests/logic-account.mjs: the account service, and a device (browser) with its own storage, clock and filter.
   service() follows account/src/index.js of the private repo oathfilter-admin; with OF_ADMIN_REPO=<its folder> the same tests run against the real code. */
import {createStore} from "../js/account-store.js";
import {createSync} from "../js/account-sync.js";
import {ACCOUNT} from "../js/config.js";
import {decode,encode} from "../js/filter-engine.js";

/* ---- wait until nothing is on its way any more (requests and hashes) ---- */
let open=0;
const counted=async f=>{open++;try{return await f();}finally{open--;}};
const digest=crypto.subtle.digest.bind(crypto.subtle);
crypto.subtle.digest=(...a)=>counted(()=>digest(...a));
const turn=()=>new Promise(setImmediate);
export async function settle(){for(let quiet=0;quiet<4;quiet=open?0:quiet+1)await turn();}

/* ---- the service: one account per token ---- */
export const LIMITS={filter:20,module:50}; /* as in the real service; checked against it when OF_ADMIN_REPO is set */
export function service(){
  const users=new Map(),LIMIT=LIMITS,GAP=30*60000;let now=0;
  const answer=(status,body)=>({status,ok:status<300,json:async()=>body});
  const handle=(token,path,method,body)=>{
    if(!users.has(token))return answer(401,{error:"unauthorized"});
    const u=users.get(token),[,kind,id]=/^\/items\/(\w+)\/([\w-]+)/.exec(path)||[],key=kind+"/"+id,it=u.items.get(key);
    const meta=({data,...x})=>x;
    if(path==="/items")return answer(200,{items:[...u.items.values()].map(meta)});
    if(/\/versions/.test(path)){const rev=+path.split("/versions/")[1],v=u.versions.filter(x=>x.id===id);
      if(!rev)return answer(200,{versions:v.map(meta).reverse()});const x=v.find(y=>y.rev===rev);return x?answer(200,x):answer(404,{error:"not found"});}
    if(method==="GET")return it&&!it.deleted?answer(200,it):answer(404,{error:"not found"});
    if(method==="DELETE"){const rev=+path.split("rev=")[1];if(!it||it.deleted||it.rev!==rev)return answer(409,{error:"conflict"});
      u.items.set(key,{...it,name:"",data:"",deleted:true,rev:rev+1,updated:now});u.versions=u.versions.filter(x=>x.id!==id);return answer(200,{rev:rev+1});}
    if((it?it.rev:0)!==body.rev)return answer(409,{error:"conflict"});
    if((!it||it.deleted)&&[...u.items.values()].filter(x=>x.kind===kind&&!x.deleted).length>=LIMIT[kind])return answer(409,{error:"limit"});
    if(it&&!it.deleted&&kind==="filter"&&it.data!==body.data&&!(body.auto&&u.versions.some(v=>v.id===id&&v.updated>it.updated-GAP)))u.versions.push({...it});
    u.items.set(key,{kind,id,name:body.name,data:body.data,rev:body.rev+1,updated:now,deleted:false});
    return answer(200,{rev:body.rev+1,updated:now});
  };
  const api={tick:ms=>{now+=ms;},login:t=>users.set(t,{items:new Map(),versions:[]}),
    request:async(token,path,method,body)=>handle(token,path,method,body),
    /* for the tests: what the account holds */
    filters:async token=>[...users.get(token).items.values()].filter(x=>x.kind==="filter"&&!x.deleted)};
  return api;
}

/* the real service, same shape */
export async function realService(repo){
  const at=f=>new URL(f,"file://"+repo.replace(/\/?$/,"/")).href;
  const {default:worker,sha}=await import(at("account/src/index.js")),{d1}=await import(at("test/d1.mjs"));
  let now=0;const D=Date.now,base=D();Date.now=()=>base+now;
  const env={DB:d1("../account/migrations/")}
  const raw=env.DB.raw;
  const api={tick:ms=>{now+=ms;},
    login:async t=>{raw.prepare("INSERT INTO users (id,name,created) VALUES (?,?,?)").run(t,t,Date.now());raw.prepare("INSERT INTO sessions (hash,user,exp) VALUES (?,?,?)").run(await sha(t.padEnd(43,"_")),t,Date.now()+1e13);},
    request:(token,path,method,body)=>{
      raw.prepare("UPDATE users SET wn = 0").run(); /* the daily limit is not what these tests are about */
      return worker.fetch(new Request("https://acc.test"+path,{method,headers:{Origin:"https://2m22.github.io",Authorization:"Bearer "+token.padEnd(43,"_")},body:body&&JSON.stringify(body)}),env);},
    filters:async token=>raw.prepare("SELECT * FROM items WHERE user = ? AND kind = 'filter' AND deleted = 0").all(token)};
  return api;
}

/* ---- a filter that is recognised by its name ---- */
const CODE="BOFILTER:1,-1|1,0,4,0,0,0,0,0,0,255,3";
export const filterOf=(...names)=>{const f=decode(CODE).filter,r=f.rules[0];f.rules=names.map(n=>({...r,id:n,name:n}));return f;};
const namesOf=f=>f.rules.map(r=>r.name).join("+");
export const namesIn=data=>{const o=JSON.parse(data);return o.names.join("+");};

/* ---- a device. tab: another device whose storage it shares (a second tab of the same browser) ---- */
export function device(srv,token,{names=[],tab=null,disposable=false,recipe=null}={}){
  const store=tab?tab.store:new Map(),timers=new Map();let now=0,nextTimer=1,F=filterOf(...names),uid=0;
  const d={store,asked:[],toasts:[],said:"",answer:null,online:true,hang:false,full:false,recipe,sane:x=>x,held:false,disposable,windowOpen:false,wait:null,loseAnswer:false,seen:new Set(),onApply:null,
    get names(){return namesOf(F);}};
  const env={
    storage:()=>({getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>{if(d.full)throw Error("QuotaExceededError");store.set(k,String(v));},removeItem:k=>store.delete(k)}),
    fetch:(url,o)=>d.hang?new Promise((_,no)=>o.signal?.addEventListener("abort",()=>no(Error("timeout")))):counted(async()=>{
      const path=url.slice(ACCOUNT.url.length),body=o.body&&JSON.parse(o.body);
      if(d.wait)await d.wait(path,o.method,body,"before");
      if(!d.online)throw TypeError("offline");
      const r=await srv.request(o.headers.Authorization.slice(7),path,o.method,body);
      if(d.wait)await d.wait(path,o.method,body,"after");
      if(d.loseAnswer&&o.method==="PUT"){d.loseAnswer=false;throw TypeError("connection lost");}
      return r;}),
    limit:()=>{const c=new AbortController();timers.set(nextTimer++,{at:now+20000,f:()=>c.abort()});return c.signal;},
    now:()=>now,setTimer:(f,ms)=>{timers.set(nextTimer,{at:now+ms,f});return nextTimer++;},clearTimer:t=>timers.delete(t)};
  const snapshot=()=>JSON.stringify({c:encode(F),names:F.rules.map(r=>r.name),e:d.recipe&&d.sane(d.recipe)});
  const ctx={filter:()=>F,snapshot,recipe:t=>t?JSON.stringify(d.sane(JSON.parse(t))):"",decode,encode,held:()=>d.held,disposable:()=>d.disposable,uid:()=>"u"+token+(uid++),
    apply:(g,data)=>{if(d.onApply)d.onApply(snapshot());F=g.filter;d.recipe=JSON.parse(data).e;d.seen.add(snapshot());sync.changed();},
    toast:(t,bad)=>d.toasts.push((bad?"! ":"")+t)};
  const view={ask:async text=>{d.asked.push(text);d.windowOpen=true;return typeof d.answer==="function"?d.answer():d.answer;},
    say:t=>{d.said=t;},draw(){},refresh(){},open(){d.windowOpen=true;},isOpen:()=>d.windowOpen};
  if(!tab)store.set(ACCOUNT.key,JSON.stringify({token,user:{id:token,name:"Player"}}));
  const acc=createStore(()=>{if(!acc.session)sync.stop();},env),sync=createSync(acc,ctx,view,env);
  d.seen.add(snapshot());
  return Object.assign(d,{acc,sync,snapshot,
    edit:(...n)=>{F=filterOf(...n);d.disposable=false;d.seen.add(snapshot());sync.changed();},
    /* time passes: due timers run one after the other */
    async pass(ms,quiet=true){const end=now+ms;
      for(;;){const due=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!due)break;now=Math.max(now,due[1].at);timers.delete(due[0]);due[1].f();if(quiet)await settle();}
      now=end;},
    async on(){sync.setSync(true);await settle();},
    async look(){sync.visible(false);await settle();}, /* the player comes back to the tab */
    async leave(){sync.visible(true);await settle();},
    state:()=>JSON.parse(store.get("oathfilter-sync")||"null")});
}
