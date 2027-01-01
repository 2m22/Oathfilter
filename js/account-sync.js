/* Player account: "same filter on every device" (opt-in). Saves and loads the current filter by itself.
   When both sides changed it asks, and the other version stays in the account as a copy.
   No page access here: the questions go through view, so tests/logic-account.mjs runs several devices against one account. */
import {day,markOf,readFilterData,sameAs,syncStep} from "./account-data.js";
import {BROWSER} from "./account-store.js";

const SYNC="oathfilter-sync",WAIT=20000,GAP=60000;
export const SYNC_ID="sync";

/* acc: account-store.js; ctx: see account.js; view: {ask, say, draw, refresh, open, isOpen} */
export function createSync(acc,ctx,view,env=BROWSER){
  /* st: {user, rev, hash, e} (account-data.js markOf) while syncing is on */
  let st=null,timer=0,pushed=0,chain=Promise.resolve(),unkept=false,failed=false,keepNext=false;
  /* read again before every round: another tab may have synced in the meantime */
  const readSync=()=>{try{const s=JSON.parse(env.storage().getItem(SYNC)||"null");if(s&&unkept)return;st=s&&typeof s.user==="string"?s:null;}catch(e){}};
  readSync();
  const keepSync=s=>{st=s;unkept=false;try{if(s)env.storage().setItem(SYNC,JSON.stringify(s));else env.storage().removeItem(SYNC);}catch(e){unkept=true;}}; /* storage full: what is stored is older than what this tab knows */
  const syncing=()=>!!acc.session&&!!st&&st.user===acc.session.user.id;
  const stop=()=>env.clearTimer(timer);
  /* turned off or signed out while a request was on its way (also in another tab): it stays off */
  const stillOn=()=>{readSync();return syncing();};
  const done=(rev,mark)=>{if(stillOn())keepSync({user:acc.session.user.id,rev,...mark});};
  const same=(s,data)=>sameAs(s,data,ctx.recipe);
  /* the version that loses a both-sides change stays in the account as its own filter */
  const copyOf=data=>acc.put("filter",acc.newId(ctx.uid()),"Backup "+day(env.now()),data,0);
  async function push(item,data){
    const mark=await markOf(data);
    const r=await acc.put("filter",SYNC_ID,"Current filter",data,item?item.rev:0,!keepNext);
    pushed=env.now();keepNext=false;done(r.rev,mark);
  }
  /* mine: the local filter this decision was made for */
  async function take(item,data,mine){
    const g=readFilterData(data,ctx.decode);if(!g)throw Error("This filter could not be read.");
    /* changed while the account copy was on its way: look again instead of replacing it. No await between this check and apply. */
    if(!stillOn()||ctx.held())return;
    if(ctx.snapshot()!==mine){changed();return;}
    ctx.apply(g,data);done(item.rev,await markOf(ctx.snapshot()));ctx.toast("Filter updated from your account.");
  }
  async function step(){
    readSync();if(!syncing()||ctx.held())return;
    if(acc.busy){later(3000);return;}
    await acc.load();
    const item=acc.items.find(x=>x.kind==="filter"&&x.id===SYNC_ID),data=ctx.snapshot();
    let what=syncStep(st,await same(st,data),item);
    if(what==="push"){if(ctx.filter().rules.length){await push(item,data);if(view.isOpen())await acc.load();}return;} /* an empty filter is never sent on */
    if(what==="none"){if(typeof st.e!=="string")done(item.rev,await markOf(data));return;} /* an entry of an older page version: bring it to the new form while it still matches */
    const theirs=(await acc.call("/items/filter/"+SYNC_ID)).data;
    const mark=await markOf(data);
    if(readFilterData(theirs,ctx.decode)&&await same(mark,theirs)){done(item.rev,mark);return;}
    /* first time on this device and nothing of its own here: nothing to ask */
    if(what==="both"&&(!ctx.filter().rules.length||st.rev===undefined&&ctx.disposable()))what="pull";
    if(what==="pull"){await take(item,theirs,data);return;}
    if(acc.busy){later(3000);return;}
    acc.busy=true;
    try{
      if(!view.isOpen())view.open();
      const v=await view.ask("This browser and your account hold different filters. Which one do you want to use? The other one is kept in your account as a backup.",[["Use the account filter","account","gold"],["Use this browser's filter","local"]]);
      if(!v){keepSync(null);view.draw();view.say("Syncing is off. Nothing was changed.");return;}
      if(v==="account"){await copyOf(data);await take(item,theirs,data);}
      else{await copyOf(theirs);await push(item,data);}
      await acc.load();view.draw();
    }finally{acc.busy=false;}
  }
  const run=()=>chain=chain.then(step).then(()=>{failed=false;view.refresh();}).catch(e=>{
    /* a second device wrote in between: the next round sorts it out */
    if(e.error==="conflict"){changed();return;}
    if(view.isOpen())view.say(e.message,true);else if(!failed)ctx.toast(e.message,true);
    failed=true; /* one notice, not one per edit, until it works again */
  });
  const later=ms=>{env.clearTimer(timer);timer=env.setTimer(()=>{timer=0;run();},ms);};
  /* after an edit: wait until it is quiet, and send at most one write a minute */
  function changed(){
    if(!syncing())return;env.clearTimer(timer);
    timer=env.setTimer(async()=>{timer=0;if(syncing()&&!(await same(st,ctx.snapshot())))run();},Math.max(WAIT,pushed+GAP-env.now()));
  }
  function setSync(on){
    env.clearTimer(timer);keepSync(on?{user:acc.session.user.id}:null);view.draw();view.say(on?"":"Syncing is off. The filter stays in your account and in this browser.");
    if(on)run();
  }
  /* before an older version replaces the synced filter: send the present state first, so it is kept as an older version too */
  async function keepPresent(){
    await acc.load();const item=acc.items.find(y=>y.kind==="filter"&&y.id===SYNC_ID),data=ctx.snapshot();
    if(syncStep(st,await same(st,data),item)==="push")await push(item,data);
    keepNext=true;
  }
  /* coming back to the tab: fetch what another device saved; leaving it: send a waiting change now */
  const visible=hidden=>{if(!hidden||timer){env.clearTimer(timer);timer=0;run();}};
  return{run,changed,setSync,syncing,stop,forget:()=>keepSync(null),keepPresent,visible};
}
