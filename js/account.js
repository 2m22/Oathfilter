/* Player account (Discord sign-in): save filters and modules to an account and load them on another device.
   Only on the two published pages and localhost (ACCOUNT.on), and only while the service answers.
   Every write and every load is a click, and replacing anything asks first. The one exception is the opt-in
   "same filter on every device" switch: it saves and loads the current filter by itself,
   and when both sides changed it asks and keeps the other version as a copy.
   The service refuses a write whose rev is not the current one, so a newer account copy is never overwritten unseen.
   This file is what the clicks do. account-store.js: session and requests. account-sync.js: the switch. account-view.js: the window.
   account-data.js: pure helpers. */
import {ACCOUNT,MODULE_MAX,NAME_MAX} from "./config.js";
import {accountSite,b64,challengeOf,day,filterData,readFilterData,readModuleData} from "./account-data.js";
import {BROWSER,createStore} from "./account-store.js";
import {createSync,SYNC_ID} from "./account-sync.js";
import {createView} from "./account-view.js";

const PKCE="oathfilter-account-pkce";

/* ctx: {filter() -> the filter Copy and Share use, encode, decode, load(filter), modules:{all(),put(list)}, refreshModules(), uid(), toast} */
export function initAccount(ctx,host){
  const site=accountSite(location);if(!ACCOUNT.on||!site)return;
  /* the one-time code leaves the address bar before anything else reads it */
  const back=location.hash.match(/^#(acct|acct_error)=([A-Za-z0-9_-]+)$/);
  if(back)history.replaceState(null,"",location.pathname+location.search);

  const acc=Object.assign(createStore(()=>{if(!acc.session)sync.stop();view.label();}),{name:"My filter",history:false});
  const view=createView(acc,{modules:()=>ctx.modules.all(),syncing:()=>sync.syncing(),setSync:v=>sync.setSync(v),signIn,signOut,signOutAll,deleteAccount,
    saveFilter,loadFilter,saveModules,loadModule,drop,showVersions,loadVersion});
  const sync=createSync(acc,ctx,view);

  async function saveFilter(name){
    name=name.trim().slice(0,ACCOUNT.nameMax);
    if(!name){view.say("Give the filter a name first.",true);return;}
    let f=ctx.filter();const p=ctx.preview();
    if(p){
      /* Quick Setup shows a preview: an own filter is only left out if the player says so */
      if(!ctx.own())f=p;
      else{const v=await view.ask("Quick Setup shows a preview. Which filter do you want to save?",[["My filter ("+f.rules.length+" rules)","own","gold"],["Quick Setup preview ("+p.rules.length+" rules)","prev"]]);
        if(!v)return;if(v==="prev")f=p;}
    }
    if(!f.rules.length){view.say("Add at least one rule first.",true);return;}
    await acc.load();
    const old=acc.live("filter").find(x=>x.name.toLowerCase()===name.toLowerCase());
    if(old&&!(await view.ask("“"+old.name+"” is already in your account, saved "+day(old.updated)+". Replace it?",[["Replace it",true,"danger"]])))return;
    acc.name=name;
    await acc.put("filter",old?old.id:acc.newId(ctx.uid()),name,filterData(f,ctx.encode),old?old.rev:0);
    await acc.load();view.draw();view.say("Saved “"+name+"” to your account ("+f.rules.length+" rules).");
  }
  async function loadFilter(x){
    const g=readFilterData((await acc.call("/items/filter/"+x.id)).data,ctx.decode);
    if(!g){view.say("This filter could not be read.",true);return;}
    const n=ctx.filter().rules.length;
    if(n&&!(await view.ask("Replace your current filter ("+n+" rules) with “"+x.name+"”? Save it first if you want to keep it. Undo in the Rule Editor brings it back until you reload.",[["Replace filter",true,"danger"]])))return;
    acc.name=x.name;view.close();ctx.load(g);ctx.toast("Loaded “"+x.name+"” from your account.");
  }
  async function saveModules(list){
    await acc.load();
    const at=new Map(acc.items.filter(x=>x.kind==="module").map(x=>[x.id,x]));
    const over=list.filter(m=>at.has(m.id)&&!at.get(m.id).deleted);
    const text=list.length===1?(over.length?"“"+list[0].name+"” is already in your account, saved "+day(at.get(list[0].id).updated)+". Replace it?":null)
      :"Save "+list.length+" modules to your account?"+(over.length?" "+over.length+" of them replace the copy there.":"");
    if(text&&!(await view.ask(text,[[over.length?"Replace and save":"Save",true,over.length?"danger":"gold"]])))return;
    let n=0;
    try{for(const m of list){await acc.put("module",m.id,m.name,JSON.stringify(m),at.has(m.id)?at.get(m.id).rev:0);n++;}}
    catch(e){await acc.load().catch(()=>{});view.draw();throw list.length>1?Error("Only "+n+" of "+list.length+" modules were saved. Please try again."):e;}
    await acc.load();view.draw();view.say(n===1?"Saved “"+list[0].name+"” to your account.":"Saved "+n+" modules to your account.");
  }
  async function loadModule(x){
    const m=readModuleData((await acc.call("/items/module/"+x.id)).data,ctx.decode);
    if(!m){view.say("This module could not be read.",true);return;}
    const list=ctx.modules.all(),i=list.findIndex(y=>y.id===m.id);
    let keepBoth=false;
    if(i>=0){
      const same=x=>JSON.stringify([x.c,x.n||[],x.name,x.desc||"",x.cat||"",x.tags||[]]);
      if(same(list[i])===same(m)){view.say("“"+m.name+"” is already in this browser.");return;}
      const v=await view.ask("“"+list[i].name+"” in this browser differs from the account copy.",[["Replace the local one","replace","danger"],["Keep both","both","gold"]]);
      if(!v)return;keepBoth=v==="both";
    }
    if((i<0||keepBoth)&&list.length>=MODULE_MAX){view.say("You can keep up to "+MODULE_MAX+" modules. Delete one first.",true);return;}
    const rec={...m};
    if(keepBoth)rec.id="m"+Date.now().toString(36)+ctx.uid().slice(0,3);
    if(i<0||keepBoth){let name=rec.name,k=2;while(list.some(y=>y.name.toLowerCase()===name.toLowerCase()))name=rec.name.slice(0,NAME_MAX-6)+" ("+k++ +")";rec.name=name;list.unshift(rec);}
    else list[i]=rec;
    if(!ctx.modules.put(list)){view.say("The browser storage is full. Nothing was changed.",true);return;}
    ctx.refreshModules();view.draw();view.say("“"+rec.name+"” is now in your modules.");
  }
  async function drop(x){
    if(!(await view.ask("Delete “"+x.name+"” from your account? The copy in this browser stays.",[["Delete from account",true,"danger"]])))return;
    await acc.call("/items/"+x.kind+"/"+x.id+"?rev="+x.rev,"DELETE");
    await acc.load();view.draw();view.say("Deleted from your account.");
  }

  async function showVersions(x){
    const {versions}=await acc.call("/items/filter/"+x.id+"/versions");
    view.drawVersions(x,versions);
  }
  async function loadVersion(x,v){
    const g=readFilterData((await acc.call("/items/filter/"+x.id+"/versions/"+v.rev)).data,ctx.decode);
    if(!g){view.say("This filter could not be read.",true);return;}
    const n=ctx.filter().rules.length;
    if(n&&!(await view.ask("Replace your current filter ("+n+" rules) with the version saved "+day(v.updated)+"? Undo in the Rule Editor brings it back until you reload.",[["Replace filter",true,"danger"]])))return;
    if(sync.syncing()&&x.id===SYNC_ID&&n)await sync.keepPresent();
    view.close();ctx.load(g);ctx.toast("Loaded an older version of “"+x.name+"”.");
  }
  async function signIn(){
    const v=b64(crypto.getRandomValues(new Uint8Array(32)));
    try{sessionStorage.setItem(PKCE,v);}catch(e){throw Error("This browser blocks storage, so signing in is not possible.");}
    location.href=ACCOUNT.url+"/auth/start?to="+site+"&c="+await challengeOf(v);
  }
  async function signOut(){
    await acc.call("/logout","POST").catch(()=>{});acc.keep(null);sync.forget();acc.items=[];view.draw();view.say("Signed out. Your local filter and modules are unchanged.");
  }
  async function signOutAll(){
    await acc.call("/logout-all","POST");acc.keep(null);sync.forget();acc.items=[];view.draw();view.say("Signed out. Your local filter and modules are unchanged.");
  }
  async function deleteAccount(){
    if(!(await view.ask("Delete your account and everything saved in it? Modules you published in the community are removed too. Filters and modules in this browser stay. This can't be undone.",[["Delete account",true,"danger"]])))return;
    await acc.call("/me","DELETE");acc.keep(null);sync.forget();acc.items=[];view.draw();view.say("Your account was deleted.");
  }

  async function returned(){
    let v="";try{v=sessionStorage.getItem(PKCE)||"";sessionStorage.removeItem(PKCE);}catch(e){}
    if(back[1]==="acct_error"||!v){ctx.toast("Sign-in did not finish. Please try again.",true);return;}
    try{acc.keep(await acc.call("/auth/token","POST",{code:back[2],verifier:v}));view.open();}catch(e){ctx.toast(e.message,true);}
  }

  /* no button while the service is not set up: nothing on the page may lead into an error */
  (async()=>{
    /* a service published before /status existed answers it with 401: it is there, so show the button */
    let community=false;
    try{const r=await fetch(ACCOUNT.url+"/status",{cache:"no-store",signal:BROWSER.limit()});if(r.status!==401){const j=await r.json();if(!j.ready)return;community=!!j.community;acc.history=!!j.history;}}catch(e){if(back)ctx.toast("Sign-in did not finish. Please try again.",true);return;}
    if(community&&ctx.community)ctx.community({call:acc.call,user:()=>acc.session&&acc.session.user,signIn});
    view.label();host.append(view.opener);
    if(back)await returned();
    sync.run();
    document.addEventListener("visibilitychange",()=>sync.visible(document.hidden));
  })();
  return{changed:sync.changed};
}
