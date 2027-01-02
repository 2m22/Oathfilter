/* Logic tests: the "same filter on every device" sync of the player account, several devices against one account.
   The rule behind all of it: no filter disappears without the player having chosen so. SEED= and N= for a longer random run. */
import {device,LIMITS,namesIn,realService,service,settle} from "./account-lib.mjs";
import {BROWSER,createStore} from "../js/account-store.js";
import {findLink} from "../js/community.js";
import {ok,eq} from "./lib.mjs";

const MIN=60000;
/* fixed dice: the same seed plays the same days */
const dice=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};

const LINKS=[["For build.me",true],["https:x",true],["a://b",true],["ｗｗｗ.x",true],["a b.com",true],["a\u200bb.gg",true],["evil.app",true],["evil.top/a",true],["evil\u3002com",true],["Str/Dex",false],["Keep it.In town",false],["Life 2.5",false],["T1.Gear",false],["+Level (Rare)",false],["",false]];
LINKS.forEach(([t,link])=>eq(!!findLink("ok",t),link,"community: looks like a link or not: "+JSON.stringify(t)));
/* odd characters in an id stay part of the id */
{ const urls=[],st=createStore(()=>{},{...BROWSER,storage:()=>({getItem:()=>null}),limit:()=>undefined,fetch:async u=>{urls.push(new URL(u).pathname);return new Response("{}");}});
  await st.put("module","../filter/x","A","{}",0);ok(urls.length===1&&urls[0].startsWith("/items/module/"),"account: a module is saved as a module ("+urls+")"); }
const seed=+process.env.SEED||1,runs=+process.env.N||60;
const make=process.env.OF_ADMIN_REPO?()=>realService(process.env.OF_ADMIN_REPO):async()=>service();
/* the stand-in allows what the real service allows, and the page refuses the same links as it */
if(process.env.OF_ADMIN_REPO){
  const at=f=>new URL(f,"file://"+process.env.OF_ADMIN_REPO.replace(/\/?$/,"/")).href,{LIMITS:real}=await import(at("account/src/index.js")),{clean}=await import(at("account/src/community.js"));
  eq(JSON.stringify(LIMITS),JSON.stringify({filter:real.filter,module:real.module}),"account: the stand-in has the limits of the real service");
  const refused=n=>{try{clean({name:"A",c:"BOFILTER:1,-1|1,0",n:[n]});return false;}catch(e){return e[1]==="no links";}};
  LINKS.forEach(([t,link])=>eq(refused(t),link,"community: the real service agrees about: "+JSON.stringify(t)));
}
const start=async()=>{const s=await make();await s.login("p");return s;};
const held=async s=>(await s.filters("p")).map(x=>(x.id==="sync"?"":"backup:")+namesIn(x.data)).sort().join(" ");
const pair=async()=>{const s=await start(),a=device(s,"p",{names:["A"]}),b=device(s,"p");await a.on();await b.on();return{s,a,b};};

/* ---- the normal day ---- */
{ const {s,a,b}=await pair();
  eq([a.names,b.names,await held(s),b.asked.length].join(),"A,A,A,0","sync: a new, empty device takes the account filter without asking");
  a.edit("A","A2");await a.pass(19000);eq(await held(s),"A","sync: nothing is sent while the player is still editing");
  await a.pass(MIN);await b.look();eq([b.names,b.asked.length].join(),"A+A2,0","sync: an edit arrives on the other device");
  b.edit("B");await b.leave();await a.look();eq([a.names,a.asked.length].join(),"B,0","sync: leaving the tab sends a waiting edit at once");
  const rev=(await s.filters("p"))[0].rev;for(let i=0;i<4;i++){await a.look();await b.look();}
  eq((await s.filters("p"))[0].rev,rev,"sync: two devices at rest do not write back and forth"); }
{ const s=await start(),a=device(s,"p",{names:["A"]});await a.on();
  for(let i=0;i<30;i++){a.edit("E"+i);await a.pass(21000);}
  ok((await s.filters("p"))[0].rev<=12,"sync: at most one write a minute while editing"); }

/* ---- first time, both sides have a filter ---- */
for(const [answer,mine,kept] of [["account","A","B"],["local","B","A"]]){
  const s=await start(),a=device(s,"p",{names:["A"]}),b=device(s,"p",{names:["B"]});await a.on();b.answer=answer;await b.on();
  eq([b.names,b.asked.length,await held(s)].join(),mine+",1,"+mine+" backup:"+kept,"sync: first time with two filters asks, '"+answer+"' keeps the other one as a backup"); }
{ const s=await start(),a=device(s,"p",{names:["A"]}),b=device(s,"p",{names:["B"]});await a.on();await b.on();
  eq([b.names,b.state(),await held(s)].join(),"B,,A","sync: Cancel changes nothing and turns syncing off");
  const c=device(s,"p",{names:["Preset"],disposable:true});await c.on();eq([c.names,c.asked.length].join(),"A,0","sync: an untouched preset is not worth a question"); }

/* ---- a page update that adds a Quick Setup setting is not an edit ---- */
const older=x=>x&&{a:x.a},newer=x=>x&&{a:x.a,added:x.added||0};
for(const legacy of [false,true]){
  const s=await start(),opt={recipe:{a:1}},a=device(s,"p",{names:["A"],...opt}),b=device(s,"p",opt);a.sane=b.sane=older;await a.on();await b.on();
  const how=legacy?" (synced before this check existed)":"";
  if(legacy){for(const d of [a,b]){const {createHash}=await import("node:crypto");d.store.set("oathfilter-sync",JSON.stringify({user:"p",rev:1,hash:createHash("sha256").update(d.snapshot()).digest("base64url")}));await d.look();}}
  a.sane=b.sane=newer;const rev=(await s.filters("p"))[0].rev;await a.look();await b.look();
  eq((await s.filters("p"))[0].rev,rev,"sync: the update alone writes nothing"+how);
  a.edit("A2");await a.pass(2*MIN);await b.look();
  eq([b.names,b.asked.length].join(),"A2,0","sync: after the update an untouched device takes the edit without asking"+how);
  b.recipe={a:2};b.sync.changed();await b.pass(2*MIN);await a.look();
  eq([a.recipe.a,a.asked.length].join(),"2,0","sync: changed Quick Setup settings still arrive"+how); }

/* ---- a service that never answers, a browser without room ---- */
{ const {a}=await pair();a.edit("A1");a.hang=true;await a.pass(2*MIN);
  ok(a.toasts.some(t=>/can't be reached/.test(t)),"account: a request without an answer ends with a message");
  a.hang=false;await a.pass(2*MIN);await a.look();eq(a.asked.length+"|"+(a.acc.busy),"0|false","account: and the next round works again"); }
{ const {s,a}=await pair();a.full=true;a.edit("A1");await a.pass(2*MIN);a.edit("A2");await a.pass(2*MIN);
  eq([await held(s),a.asked.length].join(),"A2,0","sync: a full browser storage raises no question, the account gets every edit"); }
{ const html=createStore(()=>{},{...BROWSER,storage:()=>({getItem:()=>null}),limit:()=>undefined,fetch:async()=>({ok:true,status:200,json:async()=>{throw SyntaxError("<");}})});
  eq(await html.load().catch(e=>/can't be reached/.test(e.message)),true,"account: an answer that is not ours is an outage, not a script error"); }

/* ---- changed on two devices ---- */
for(const answer of ["account","local"]){
  const {s,a,b}=await pair();a.edit("A1");b.edit("B1");b.answer=answer;await a.pass(2*MIN);await b.pass(2*MIN);
  eq([b.asked.length,await held(s)].join(),"1,"+(answer==="local"?"B1 backup:A1":"A1 backup:B1"),"sync: both devices changed it, '"+answer+"': asked once, both filters still exist");
  await a.look();eq([a.names,b.names,a.asked.length].join(),answer==="local"?"B1,B1,0":"A1,A1,0","sync: afterwards both devices hold the chosen filter"); }
{ const {s,a,b}=await pair();a.edit("A1");b.edit("B1");await a.pass(2*MIN);
  /* the question is open on b while a goes on working */
  let choose;b.answer=()=>new Promise(r=>{choose=r;});await b.pass(2*MIN);
  a.edit("A2");await a.pass(2*MIN);b.answer="local";choose("local");await settle();await b.pass(2*MIN);
  eq([b.asked.length,await held(s)].join(),"2,B1 backup:A1 backup:A2","sync: a change that arrives while the question is open is asked about again, nothing is lost"); }
{ const {s,a,b}=await pair();b.online=false;b.edit("B1");await b.pass(2*MIN);b.edit("B2");await b.pass(2*MIN);
  eq(b.toasts.filter(t=>t[0]==="!").length,1,"sync: offline gives one notice, not one per edit");
  a.edit("A1");await a.pass(2*MIN);b.online=true;b.answer="local";await b.look();
  eq([b.names,await held(s)].join(),"B2,B2 backup:A1","sync: back online after both changed: asked, both kept"); }
{ const {s,a,b}=await pair();a.edit("A1");b.edit("B1");a.answer=b.answer="local";
  a.sync.visible(true);b.sync.visible(true);await settle();await a.pass(2*MIN);await b.pass(2*MIN);
  ok(/A1/.test(await held(s))&&/B1/.test(await held(s)),"sync: both send in the same moment: one is refused, then asked, both kept"); }
{ const {s,a,b}=await pair();a.edit("A1");a.loseAnswer=true;await a.pass(2*MIN);await a.look();
  eq([a.names,a.asked.length,await held(s)].join(),"A1,0,A1","sync: the answer to a save got lost: recognised as the own filter, no question");
  await b.look();eq(b.names,"A1","sync: and the other device gets it"); }

/* ---- empty, deleted, full, unreadable ---- */
{ const {s,a,b}=await pair();a.edit();await a.pass(2*MIN);eq(await held(s),"A","sync: an emptied filter is never sent on");
  await b.look();eq(b.names,"A","sync: and never empties the other device"); }
{ const {s,a,b}=await pair();const it=(await s.filters("p"))[0];await s.request("p","/items/filter/sync?rev="+it.rev,"DELETE");
  await b.look();eq([b.names,await held(s)].join(),"A,A","sync: deleted in the account: the device keeps its filter and saves it again");await a.look();eq(a.names,"A","sync: also on the other device"); }
{ const {s,a,b}=await pair();for(let i=0;i<49;i++)await s.request("p","/items/filter/x"+i,"PUT",{name:"x",data:a.snapshot(),rev:0});
  a.edit("A1");b.edit("B1");b.answer="account";await a.pass(2*MIN);await b.pass(2*MIN);
  eq(b.names,"B1","sync: no room for the backup: the filter here is not replaced"); }
{ const {s,a,b}=await pair();await s.request("p","/items/filter/sync","PUT",{name:"x",data:"{broken",rev:(await s.filters("p"))[0].rev});
  await b.look();eq(b.names,"A","sync: unreadable account data replaces nothing");ok(a.names==="A"&&b.toasts.some(t=>t[0]==="!"),"sync: and says so"); }
{ const {a}=await pair();await a.acc.keep(null);a.edit("A1");await a.pass(2*MIN);eq(a.toasts.filter(t=>t[0]==="!").length,0,"sync: signed out: quiet, no errors"); }

/* ---- older versions ---- */
{ const {s,a}=await pair();a.edit("A1");await a.sync.keepPresent();a.edit("Old");await a.pass(2*MIN);
  const v=(await (await s.request("p","/items/filter/sync/versions","GET")).json()).versions;
  ok(v.length>=1&&(await held(s))==="Old","sync: loading an older version sends the present filter first");
  const all=await Promise.all(v.map(async x=>namesIn((await (await s.request("p","/items/filter/sync/versions/"+x.rev,"GET")).json()).data)));
  ok(all.includes("A1"),"sync: so the present filter is an older version afterwards"); }

/* ---- something happens while a request is on its way ---- */
const during=async(d,method,when,what)=>{d.wait=async(path,m,body,at)=>{if(m===method&&path!=="/items"&&at===when){d.wait=null;await what();}};};
{ const {a,b}=await pair();a.edit("A1");await a.pass(2*MIN);await during(b,"GET","after",()=>b.edit("B1"));b.answer="account";await b.look();
  eq(b.names,"B1","sync: an edit while the account filter is on its way is not replaced"); }
{ const {a,b}=await pair();a.edit("A1");await a.pass(2*MIN);
  /* the last moment: after the page was compared with the account, before the filter is put in */
  const digest=crypto.subtle.digest;let n=0;crypto.subtle.digest=async(...x)=>{const r=await digest(...x);if(++n===3)b.edit("B1");return r;};
  await b.look();crypto.subtle.digest=digest;await settle();ok(b.names==="B1"||n<3,"sync: an edit in the very last moment is not replaced either"); }
{ const {s,a}=await pair();a.edit("A1");await during(a,"PUT","after",()=>a.edit("A2"));await a.pass(2*MIN);await a.pass(2*MIN);
  eq(await held(s),"A2","sync: an edit during a save is sent afterwards"); }
{ const {a}=await pair();a.edit("A1");await during(a,"PUT","after",()=>a.sync.setSync(false));await a.pass(2*MIN);
  eq(a.state(),null,"sync: turned off during a save: it stays off"); }
{ const {a,b}=await pair();a.edit("A1");await a.pass(2*MIN);await during(b,"GET","after",()=>b.sync.setSync(false));await b.look();
  eq([b.names,b.state()].join(),"A,","sync: turned off while the account filter is on its way: nothing is replaced, it stays off"); }
{ const {a}=await pair();a.edit("A1");await during(a,"PUT","after",()=>{a.acc.keep(null);a.sync.forget();});await a.pass(2*MIN);
  eq([a.state(),a.toasts.join()].join(),",","sync: signed out during a save: no error, syncing stays off"); }

/* ---- two tabs of one browser ---- */
{ const {s,a,b}=await pair();const tab=device(s,"p",{names:["A"],tab:b});
  a.edit("A1");await a.pass(2*MIN);
  await during(b,"GET","after",()=>{tab.edit("T1");b.held=true;});await b.look();
  eq(b.names,"A","sync: another tab saved meanwhile: this tab takes nothing");
  tab.answer="local";await tab.pass(2*MIN);
  ok(/A1/.test(await held(s))&&/T1/.test(await held(s)),"sync: and the other tab does not silently replace the account filter it never saw"); }
{ const {s,b}=await pair();const tab=device(s,"p",{names:["A"],tab:b});b.sync.setSync(false);tab.edit("T1");await tab.pass(2*MIN);
  eq(await held(s),"A","sync: turned off in one tab is off in the other"); }

/* ---- random days: three devices, edits, lost connections, questions; checked after every single replacement ---- */
for(let run=0;run<runs;run++){
  const roll=dice(seed*1000+run),pick=n=>Math.floor(roll()*n),s=await start(),known=new Set(),bad=[];let n=0;
  const ds=[0,1,2].map(i=>device(s,"p",{names:i?[]:["start"]}));
  const request=s.request;
  for(const d of ds){
    d.wait=async()=>{for(let i=pick(4);i>0;i--)await new Promise(setImmediate);};
    /* a filter on a device may only give way if the account once had it */
    d.onApply=old=>{if(!known.has(old)&&JSON.parse(old).names.length)bad.push("device lost "+namesIn(old));};
    d.answer=()=>["account","local"][pick(2)];
  }
  s.request=async(t,path,method,body)=>{
    const before=method==="PUT"&&path==="/items/filter/sync"?(await s.filters("p")).find(x=>x.id==="sync"):null;
    const r=await request(t,path,method,body);
    if(method==="PUT"&&r.ok){known.add(body.data);
      /* a filter in the account may only give way to a device that had it, or if a backup of it exists */
      if(before&&before.data!==body.data&&!ds.find(d=>d.seen.has(body.data)).seen.has(before.data)&&!(await s.filters("p")).some(x=>x.data===before.data))bad.push("account lost "+namesIn(before.data));}
    return r;};
  for(const d of ds)d.sync.setSync(true);
  await settle();
  for(let i=0;i<25;i++){
    const d=ds[pick(3)],what=pick(8);
    if(what<3)d.edit("r"+run+"e"+n++);
    else if(what===3)d.sync.visible(false);
    else if(what===4)d.sync.visible(true);
    else if(what===5)d.online=!d.online;
    else if(what===6)d.loseAnswer=true;
    else{s.tick(MIN);for(const x of ds)await x.pass(MIN,false);}
    if(pick(2))await settle();
  }
  for(const d of ds){d.online=true;d.loseAnswer=false;}
  for(let i=0;i<6;i++){s.tick(2*MIN);for(const d of ds){await d.pass(2*MIN);await d.look();}}
  const end=(await s.filters("p")).find(x=>x.id==="sync");
  if(ds.some(d=>d.snapshot()!==end.data))bad.push("not the same in the end: "+ds.map(d=>d.names).join(" / ")+" / account "+namesIn(end.data));
  eq(bad.join("; "),"","sync: random day "+seed+"/"+run+" loses nothing and ends with the same filter everywhere");
}
