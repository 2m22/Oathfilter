/* Player account (Discord sign-in): save filters and modules to an account and load them on another device.
   Only on the two published pages and localhost (ACCOUNT.on), and only while the service answers.
   Every write and every load is a click, and replacing anything asks first. The one exception is the opt-in
   "same filter on every device" switch (ACCOUNT.sync): it saves and loads the current filter by itself,
   and when both sides changed it asks and keeps the other version as a copy.
   The service refuses a write whose rev is not the current one, so a newer account copy is never overwritten unseen. */
import {ACCOUNT,MODULE_MAX,NAME_MAX,TEST_SERVICES} from "./config.js";

const KEY=TEST_SERVICES?"oathfilter-account-test":"oathfilter-account",PKCE="oathfilter-account-pkce"; /* not in BACKUP_KEYS: a backup file never holds the sign-in. Own key for the test services: both pages share one storage. */

/* "main" | "test" | "local" | "" (off): where the service may send the sign-in back to */
export function accountSite(loc){
  if(loc.origin==="http://localhost:5500"&&loc.pathname.replace(/index\.html$/,"")==="/")return "local";
  if(loc.origin==="https://2m22.github.io"){
    if(loc.pathname.indexOf("/Oathfilter/test/")===0)return "test";
    if(loc.pathname.replace(/index\.html$/,"")==="/Oathfilter/")return "main";
  }
  return "";
}
const b64=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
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

const SYNC="oathfilter-sync",SYNC_ID="sync",WAIT=20000,GAP=60000;
/* st: what this browser last synced {rev, hash}; hash: the local filter now; item: the synced filter in the account */
export function syncStep(st,hash,item){
  if(!item||item.deleted)return "push";
  if(st&&st.rev===item.rev)return st.hash===hash?"none":"push";
  return st&&st.hash===hash?"pull":"both";
}

const ERR={401:"You are signed out. Please sign in again.",409:"The account changed in the meantime, or it is full. Nothing was overwritten.",413:"This is too large for the account.",429:"Too many changes. Please try again later."};

/* ctx: {filter() -> the filter Copy and Share use, encode, decode, load(filter), modules:{all(),put(list)}, refreshModules(), uid(), toast} */
export function initAccount(ctx,host){
  const site=accountSite(location);if(!ACCOUNT.on||!site)return;
  const canSync=ACCOUNT.sync.includes(site);
  /* the one-time code leaves the address bar before anything else reads it */
  const back=location.hash.match(/^#(acct|acct_error)=([A-Za-z0-9_-]+)$/);
  if(back)history.replaceState(null,"",location.pathname+location.search);

  let session=null,items=[],busy=false,dlg=null,lastName="My filter";
  try{const s=JSON.parse(localStorage.getItem(KEY)||"null");if(s&&typeof s.token==="string"&&s.user)session=s;}catch(e){}
  /* {user, rev, hash} while syncing is on */
  let st=null,timer=0,pushed=0,chain=Promise.resolve(),failed=false,keepNext=false,history=false;
  /* read again before every round: another tab may have synced in the meantime */
  const readSync=()=>{try{const s=JSON.parse(localStorage.getItem(SYNC)||"null");st=s&&typeof s.user==="string"?s:null;}catch(e){}};
  readSync();
  const keepSync=s=>{st=s;try{if(s)localStorage.setItem(SYNC,JSON.stringify(s));else localStorage.removeItem(SYNC);}catch(e){}};
  const syncing=()=>canSync&&!!session&&!!st&&st.user===session.user.id;
  const keep=s=>{session=s;if(!s)clearTimeout(timer);try{if(s)localStorage.setItem(KEY,JSON.stringify(s));else localStorage.removeItem(KEY);}catch(e){}label();};

  async function call(path,method="GET",body){
    let r;
    try{r=await fetch(ACCOUNT.url+path,{method,cache:"no-store",body:body&&JSON.stringify(body),headers:{...(session&&{Authorization:"Bearer "+session.token}),...(body&&{"Content-Type":"application/json"})}});}
    catch(e){throw Error("The account service can't be reached. Your local filter and modules are unchanged.");}
    if(r.status===401)keep(null);
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw Object.assign(Error(ERR[r.status]||"That did not work ("+r.status+"). Nothing was changed."),{status:r.status,error:j.error});
    return j;
  }

  /* ---- view ---- */
  const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(k=>k!==null&&k!==undefined&&k!==false));return e;};
  const btn=(text,fn,cls="",id="")=>el("button",{type:"button",className:"btn"+(cls?" "+cls:""),textContent:text,id,onclick:fn});
  const mine=text=>{const e=el("span",{className:"acc-name",textContent:text});e.setAttribute("data-noi18n","");return e;};
  const day=t=>new Date(t).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"});
  const opener=btn("Sign in",()=>open(),"","accOpen");
  function label(){opener.textContent=session?"My account":"Sign in";opener.title=session?"Signed in as "+session.user.name:"Sign in with Discord";}

  let msgEl,askEl,bodyEl;
  function say(t,bad){if(!msgEl)return;msgEl.textContent=t;msgEl.className="hint acc-msg"+(bad?" bad":"");}
  /* -> the value of the clicked choice, or null (Cancel) */
  const ask=(text,choices)=>new Promise(res=>{
    const done=v=>{askEl.replaceChildren();askEl.hidden=true;bodyEl.inert=false;res(v);};
    bodyEl.inert=true;askEl.hidden=false;
    askEl.replaceChildren(el("p",{textContent:text}),el("div",{className:"acc-row"},...choices.map(([t,v,cls])=>btn(t,()=>done(v),cls)),btn("Cancel",()=>done(null))));
    askEl.querySelector("button").focus();
  });
  /* one action at a time; errors land in the message line */
  const run=fn=>async()=>{if(busy)return;busy=true;say("");try{await fn();}catch(e){say(e.message,true);if(!session)draw();}finally{busy=false;}};

  const load=async()=>{items=(await call("/items")).items;};
  const live=kind=>items.filter(x=>x.kind===kind&&!x.deleted);
  /* auto: a save nobody clicked; the service keeps fewer older versions of those */
  const put=(kind,id,name,data,rev,auto)=>{
    if(data.length>ACCOUNT.dataMax)throw Error("“"+name+"” is too large for the account.");
    return call("/items/"+kind+"/"+id,"PUT",{name:name.slice(0,ACCOUNT.nameMax),data,rev,...(auto&&{auto:true})});
  };

  async function saveFilter(name){
    name=name.trim().slice(0,ACCOUNT.nameMax);
    if(!name){say("Give the filter a name first.",true);return;}
    let f=ctx.filter();const p=ctx.preview();
    if(p){
      /* Quick Setup shows a preview: an own filter is only left out if the player says so */
      if(!ctx.own())f=p;
      else{const v=await ask("Quick Setup shows a preview. Which filter do you want to save?",[["My filter ("+f.rules.length+" rules)","own","gold"],["Quick Setup preview ("+p.rules.length+" rules)","prev"]]);
        if(!v)return;if(v==="prev")f=p;}
    }
    if(!f.rules.length){say("Add at least one rule first.",true);return;}
    await load();
    const old=live("filter").find(x=>x.name.toLowerCase()===name.toLowerCase());
    if(old&&!(await ask("“"+old.name+"” is already in your account, saved "+day(old.updated)+". Replace it?",[["Replace it",true,"danger"]])))return;
    lastName=name;
    await put("filter",old?old.id:"f"+Date.now().toString(36)+ctx.uid(),name,filterData(f,ctx.encode),old?old.rev:0);
    await load();draw();say("Saved “"+name+"” to your account ("+f.rules.length+" rules).");
  }
  async function loadFilter(x){
    const g=readFilterData((await call("/items/filter/"+x.id)).data,ctx.decode);
    if(!g){say("This filter could not be read.",true);return;}
    const n=ctx.filter().rules.length;
    if(n&&!(await ask("Replace your current filter ("+n+" rules) with “"+x.name+"”? Save it first if you want to keep it. Undo in the Rule Editor brings it back until you reload.",[["Replace filter",true,"danger"]])))return;
    lastName=x.name;dlg.close();ctx.load(g);ctx.toast("Loaded “"+x.name+"” from your account.");
  }
  async function saveModules(list){
    await load();
    const at=new Map(items.filter(x=>x.kind==="module").map(x=>[x.id,x]));
    const over=list.filter(m=>at.has(m.id)&&!at.get(m.id).deleted);
    const text=list.length===1?(over.length?"“"+list[0].name+"” is already in your account, saved "+day(at.get(list[0].id).updated)+". Replace it?":null)
      :"Save "+list.length+" modules to your account?"+(over.length?" "+over.length+" of them replace the copy there.":"");
    if(text&&!(await ask(text,[[over.length?"Replace and save":"Save",true,over.length?"danger":"gold"]])))return;
    let n=0;
    try{for(const m of list){await put("module",m.id,m.name,JSON.stringify(m),at.has(m.id)?at.get(m.id).rev:0);n++;}}
    catch(e){await load().catch(()=>{});draw();throw list.length>1?Error("Only "+n+" of "+list.length+" modules were saved. Please try again."):e;}
    await load();draw();say(n===1?"Saved “"+list[0].name+"” to your account.":"Saved "+n+" modules to your account.");
  }
  async function loadModule(x){
    const m=readModuleData((await call("/items/module/"+x.id)).data,ctx.decode);
    if(!m){say("This module could not be read.",true);return;}
    const list=ctx.modules.all(),i=list.findIndex(y=>y.id===m.id);
    let keepBoth=false;
    if(i>=0){
      const same=x=>JSON.stringify([x.c,x.n||[],x.name,x.desc||"",x.cat||"",x.tags||[]]);
      if(same(list[i])===same(m)){say("“"+m.name+"” is already in this browser.");return;}
      const v=await ask("“"+list[i].name+"” in this browser differs from the account copy.",[["Replace the local one","replace","danger"],["Keep both","both","gold"]]);
      if(!v)return;keepBoth=v==="both";
    }
    if((i<0||keepBoth)&&list.length>=MODULE_MAX){say("You can keep up to "+MODULE_MAX+" modules. Delete one first.",true);return;}
    const rec={...m};
    if(keepBoth)rec.id="m"+Date.now().toString(36)+ctx.uid().slice(0,3);
    if(i<0||keepBoth){let name=rec.name,k=2;while(list.some(y=>y.name.toLowerCase()===name.toLowerCase()))name=rec.name.slice(0,NAME_MAX-6)+" ("+k++ +")";rec.name=name;list.unshift(rec);}
    else list[i]=rec;
    if(!ctx.modules.put(list)){say("The browser storage is full. Nothing was changed.",true);return;}
    ctx.refreshModules();draw();say("“"+rec.name+"” is now in your modules.");
  }
  /* ---- same filter on every device ---- */
  const done=(rev,hash)=>keepSync({user:session.user.id,rev,hash});
  /* the version that loses a both-sides change stays in the account as its own filter */
  const copyOf=data=>put("filter","f"+Date.now().toString(36)+ctx.uid(),"Backup "+day(Date.now()),data,0);
  async function push(item,data,hash){
    const r=await put("filter",SYNC_ID,"Current filter",data,item?item.rev:0,!keepNext);
    pushed=Date.now();keepNext=false;done(r.rev,hash);
  }
  async function take(item,data,hash){
    /* changed while the account copy was on its way: look again instead of replacing it */
    if(await challengeOf(ctx.snapshot())!==hash){changed();return;}
    const g=readFilterData(data,ctx.decode);if(!g)throw Error("This filter could not be read.");
    ctx.apply(g,data);done(item.rev,await challengeOf(ctx.snapshot()));ctx.toast("Filter updated from your account.");
  }
  async function step(){
    readSync();if(!syncing()||ctx.held())return;
    if(busy){later(3000);return;}
    await load();
    const item=items.find(x=>x.kind==="filter"&&x.id===SYNC_ID),data=ctx.snapshot(),hash=await challengeOf(data);
    let what=syncStep(st,hash,item);
    if(what==="push"){if(ctx.filter().rules.length){await push(item,data,hash);if(dlg&&dlg.open)await load();}return;} /* an empty filter is never sent on */
    if(what==="none")return;
    const theirs=(await call("/items/filter/"+SYNC_ID)).data;
    if(await challengeOf(theirs)===hash){done(item.rev,hash);return;}
    /* first time on this device and nothing of its own here: nothing to ask */
    if(what==="both"&&(!ctx.filter().rules.length||st.rev===undefined&&ctx.disposable()))what="pull";
    if(what==="pull"){await take(item,theirs,hash);return;}
    if(busy){later(3000);return;}
    busy=true;
    try{
      if(!dlg||!dlg.open)open();
      const v=await ask("This browser and your account hold different filters. Which one do you want to use? The other one is kept in your account as a backup.",[["Use the account filter","account","gold"],["Use this browser's filter","local"]]);
      if(!v){keepSync(null);draw();say("Syncing is off. Nothing was changed.");return;}
      if(v==="account"){await copyOf(data);await take(item,theirs,hash);}
      else{await copyOf(theirs);await push(item,data,hash);}
      await load();draw();
    }finally{busy=false;}
  }
  const sync=()=>chain=chain.then(step).then(()=>{failed=false;if(dlg&&dlg.open&&!busy&&!bodyEl.querySelector("#accBack"))draw();}).catch(e=>{
    /* a second device wrote in between: the next round sorts it out */
    if(e.error==="conflict"){changed();return;}
    if(dlg&&dlg.open)say(e.message,true);else if(!failed)ctx.toast(e.message,true);
    failed=true; /* one notice, not one per edit, until it works again */
  });
  const later=ms=>{clearTimeout(timer);timer=setTimeout(()=>{timer=0;sync();},ms);};
  /* after an edit: wait until it is quiet, and send at most one write a minute */
  function changed(){
    if(!syncing())return;clearTimeout(timer);
    timer=setTimeout(async()=>{timer=0;if(syncing()&&await challengeOf(ctx.snapshot())!==st.hash)sync();},Math.max(WAIT,pushed+GAP-Date.now()));
  }
  function setSync(on){
    clearTimeout(timer);keepSync(on?{user:session.user.id}:null);draw();say(on?"":"Syncing is off. The filter stays in your account and in this browser.");
    if(on)sync();
  }

  async function drop(x){
    if(!(await ask("Delete “"+x.name+"” from your account? The copy in this browser stays.",[["Delete from account",true,"danger"]])))return;
    await call("/items/"+x.kind+"/"+x.id+"?rev="+x.rev,"DELETE");
    await load();draw();say("Deleted from your account.");
  }

  /* ---- older versions (kept by the service) ---- */
  async function showVersions(x){
    const {versions}=await call("/items/filter/"+x.id+"/versions");
    bodyEl.replaceChildren(el("h4",{},"Older versions of ",mine(x.name)),
      versions.length?el("ul",{className:"acc-list"},...versions.map(v=>row(v.name,"saved "+day(v.updated),btn("Load",run(()=>loadVersion(x,v))))))
        :el("p",{className:"hint",textContent:"No older versions yet. They appear here once the filter was changed and saved again."}),
      el("div",{className:"acc-row"},btn("Back",()=>{say("");draw();},"","accBack")));
  }
  async function loadVersion(x,v){
    const g=readFilterData((await call("/items/filter/"+x.id+"/versions/"+v.rev)).data,ctx.decode);
    if(!g){say("This filter could not be read.",true);return;}
    const n=ctx.filter().rules.length;
    if(n&&!(await ask("Replace your current filter ("+n+" rules) with the version saved "+day(v.updated)+"? Undo in the Rule Editor brings it back until you reload.",[["Replace filter",true,"danger"]])))return;
    /* the synced filter: send the present state first, so it is kept as an older version too */
    if(syncing()&&x.id===SYNC_ID&&n){
      await load();const item=items.find(y=>y.kind==="filter"&&y.id===SYNC_ID),data=ctx.snapshot(),hash=await challengeOf(data);
      if(syncStep(st,hash,item)==="push")await push(item,data,hash);
      keepNext=true;
    }
    dlg.close();ctx.load(g);ctx.toast("Loaded an older version of “"+x.name+"”.");
  }
  const versionsBtn=x=>history&&btn("Older versions",run(()=>showVersions(x)));

  const row=(name,info,...buttons)=>el("li",{},el("span",{className:"acc-what"},mine(name),el("span",{className:"hint",textContent:info})),...buttons.filter(Boolean));
  const syncBox=()=>{
    const item=live("filter").find(x=>x.id===SYNC_ID);
    const c=el("input",{type:"checkbox",id:"accSync",checked:syncing(),onchange:e=>setSync(e.target.checked)});
    return el("div",{className:"acc-sync"},el("label",{},c,el("span",{textContent:"Keep my current filter the same on every device"})),
      el("p",{className:"hint",textContent:"While this is on, your filter is saved to your account by itself shortly after you change it."}),
      syncing()&&item&&el("div",{className:"acc-row"},el("span",{className:"hint",textContent:"saved "+day(item.updated)}),versionsBtn(item)));
  };
  const list=(kind,take,empty)=>{const a=live(kind).filter(x=>!(syncing()&&kind==="filter"&&x.id===SYNC_ID));return a.length
    ?el("ul",{className:"acc-list"},...a.map(x=>row(x.name,"saved "+day(x.updated),btn("Load",run(()=>take(x))),kind==="filter"&&versionsBtn(x),btn("Delete",run(()=>drop(x)),"danger"))))
    :el("p",{className:"hint",textContent:empty});};

  function draw(){
    if(!dlg)return;
    if(!session){
      bodyEl.replaceChildren(
        el("p",{textContent:canSync?"Sign in to save filters and modules to your account and load them on another device. Signing in is optional. Nothing is uploaded unless you click Save or turn on syncing.":"Sign in to save filters and modules to your account and load them on another device. Signing in is optional. Nothing is uploaded unless you click Save."}),
        el("div",{className:"acc-row"},btn("Sign in with Discord",run(signIn),"gold","accSignIn")));
      return;
    }
    const name=el("input",{className:"field",type:"text",maxLength:ACCOUNT.nameMax,value:lastName,id:"accName",oninput:e=>{lastName=e.target.value;}});name.setAttribute("aria-label","Filter name");
    const local=ctx.modules.all();
    bodyEl.replaceChildren(
      el("p",{className:"hint"},"Signed in as ",mine(session.user.name)),
      ...(canSync?[syncBox()]:[]),
      el("h4",{textContent:"Filters"}),
      el("div",{className:"acc-row"},name,btn("Save current filter",run(()=>saveFilter(name.value)),"gold","accSave")),
      list("filter",loadFilter,"No saved filters yet."),
      el("h4",{textContent:"Modules in your account"}),
      list("module",loadModule,"No saved modules yet."),
      el("h4",{textContent:"Modules in this browser"}),
      local.length?el("ul",{className:"acc-list"},...local.map(m=>row(m.name,"",btn("Save to account",run(()=>saveModules([m])))))):el("p",{className:"hint",textContent:"No own modules yet."}),
      el("div",{className:"acc-row"},local.length>1&&btn("Save all to account",run(()=>saveModules(ctx.modules.all())),"","accAll")),
      el("div",{className:"acc-row acc-end"},btn("Sign out",run(signOut),"","accOut"),btn("Sign out everywhere",run(signOutAll),"","accOutAll"),btn("Delete account",run(deleteAccount),"danger","accDelete")));
  }

  function open(){
    if(!dlg){
      msgEl=el("p",{className:"hint acc-msg"});msgEl.setAttribute("role","status");
      askEl=el("div",{className:"acc-ask",hidden:true});bodyEl=el("div",{className:"acc-body"});
      dlg=el("dialog",{className:"acc",id:"accDlg"},el("div",{className:"acc-head"},el("h3",{textContent:"Account"}),btn("Close",()=>dlg.close())),msgEl,askEl,bodyEl);
      /* closing answers an open question with Cancel */
      dlg.addEventListener("close",()=>{const b=askEl.querySelector("button:last-child");if(b)b.click();});
      dlg.addEventListener("keydown",e=>e.stopPropagation()); /* editor shortcuts must not act behind the dialog */
      document.body.append(dlg);
    }
    say("");draw();dlg.showModal();
    if(session)run(async()=>{await load();draw();})();
  }

  async function signIn(){
    const v=b64(crypto.getRandomValues(new Uint8Array(32)));
    try{sessionStorage.setItem(PKCE,v);}catch(e){throw Error("This browser blocks storage, so signing in is not possible.");}
    location.href=ACCOUNT.url+"/auth/start?to="+site+"&c="+await challengeOf(v);
  }
  async function signOut(){
    await call("/logout","POST").catch(()=>{});keep(null);keepSync(null);items=[];draw();say("Signed out. Your local filter and modules are unchanged.");
  }
  async function signOutAll(){
    await call("/logout-all","POST");keep(null);keepSync(null);items=[];draw();say("Signed out. Your local filter and modules are unchanged.");
  }
  async function deleteAccount(){
    if(!(await ask("Delete your account and everything saved in it? Modules you published in the community are removed too. Filters and modules in this browser stay. This can't be undone.",[["Delete account",true,"danger"]])))return;
    await call("/me","DELETE");keep(null);keepSync(null);items=[];draw();say("Your account was deleted.");
  }

  async function returned(){
    let v="";try{v=sessionStorage.getItem(PKCE)||"";sessionStorage.removeItem(PKCE);}catch(e){}
    if(back[1]==="acct_error"||!v){ctx.toast("Sign-in did not finish. Please try again.",true);return;}
    try{keep(await call("/auth/token","POST",{code:back[2],verifier:v}));open();}catch(e){ctx.toast(e.message,true);}
  }

  /* no button while the service is not set up: nothing on the page may lead into an error */
  (async()=>{
    /* a service published before /status existed answers it with 401: it is there, so show the button */
    let community=false;
    try{const r=await fetch(ACCOUNT.url+"/status",{cache:"no-store"});if(r.status!==401){const j=await r.json();if(!j.ready)return;community=!!j.community;history=canSync&&!!j.history;}}catch(e){return;}
    if(community&&ctx.community)ctx.community({call,user:()=>session&&session.user,signIn});
    label();host.append(opener);
    if(back)await returned();
    if(canSync){
      sync();
      /* coming back to the tab: fetch what another device saved; leaving it: send a waiting change now */
      document.addEventListener("visibilitychange",()=>{if(!document.hidden||timer){clearTimeout(timer);timer=0;sync();}});
    }
  })();
  return{changed};
}
