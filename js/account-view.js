/* Player account: the button in the page head and the account window. Only shows and asks; what a click does comes in through on. */
import {ACCOUNT} from "./config.js";
import {day} from "./account-data.js";
import {SYNC_ID} from "./account-sync.js";

const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(k=>k!==null&&k!==undefined&&k!==false));return e;};
const btn=(text,fn,cls="",id="")=>el("button",{type:"button",className:"btn"+(cls?" "+cls:""),textContent:text,id,onclick:fn});
const mine=text=>{const e=el("span",{className:"acc-name",textContent:text});e.setAttribute("data-noi18n","");return e;};

/* acc: account-store.js; on: {modules(), syncing(), setSync, signIn, signOut, signOutAll, deleteAccount, saveFilter, loadFilter,
   saveModules, loadModule, drop, showVersions, loadVersion} */
export function createView(acc,on){
  const opener=btn("Sign in",()=>open(),"","accOpen");
  function label(){opener.textContent=acc.session?"My account":"Sign in";opener.title=acc.session?"Signed in as "+acc.session.user.name:"Sign in with Discord";}

  let dlg=null;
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
  const run=fn=>async()=>{if(acc.busy)return;acc.busy=true;say("");try{await fn();}catch(e){say(e.message,true);if(!acc.session)draw();}finally{acc.busy=false;}};

  const versionsBtn=x=>acc.history&&btn("Older versions",run(()=>on.showVersions(x)));

  const row=(name,info,...buttons)=>el("li",{},el("span",{className:"acc-what"},mine(name),el("span",{className:"hint",textContent:info})),...buttons.filter(Boolean));
  const syncBox=()=>{
    const item=acc.live("filter").find(x=>x.id===SYNC_ID);
    const c=el("input",{type:"checkbox",id:"accSync",checked:on.syncing(),onchange:e=>on.setSync(e.target.checked)});
    return el("div",{className:"acc-sync"},el("label",{},c,el("span",{textContent:"Keep my current filter the same on every device"})),
      el("p",{className:"hint",textContent:"While this is on, your filter is saved to your account by itself shortly after you change it."}),
      on.syncing()&&item&&el("div",{className:"acc-row"},el("span",{className:"hint",textContent:"saved "+day(item.updated)}),versionsBtn(item)));
  };
  const list=(kind,take,empty)=>{const a=acc.live(kind).filter(x=>!(on.syncing()&&kind==="filter"&&x.id===SYNC_ID));return a.length
    ?el("ul",{className:"acc-list"},...a.map(x=>row(x.name,"saved "+day(x.updated),btn("Load",run(()=>take(x))),kind==="filter"&&versionsBtn(x),btn("Delete",run(()=>on.drop(x)),"danger"))))
    :el("p",{className:"hint",textContent:empty});};

  function draw(){
    if(!dlg)return;
    if(!acc.session){
      bodyEl.replaceChildren(
        el("p",{textContent:"Sign in to save filters and modules to your account and load them on another device. Signing in is optional. Nothing is uploaded unless you click Save or turn on syncing."}),
        el("div",{className:"acc-row"},btn("Sign in with Discord",run(on.signIn),"gold","accSignIn")));
      return;
    }
    const name=el("input",{className:"field",type:"text",maxLength:ACCOUNT.nameMax,value:acc.name,id:"accName",oninput:e=>{acc.name=e.target.value;}});name.setAttribute("aria-label","Filter name");
    const local=on.modules();
    bodyEl.replaceChildren(
      el("p",{className:"hint"},"Signed in as ",mine(acc.session.user.name)),
      syncBox(),
      el("h4",{textContent:"Filters"}),
      el("div",{className:"acc-row"},name,btn("Save current filter",run(()=>on.saveFilter(name.value)),"gold","accSave")),
      list("filter",on.loadFilter,"No saved filters yet."),
      el("h4",{textContent:"Modules in your account"}),
      list("module",on.loadModule,"No saved modules yet."),
      el("h4",{textContent:"Modules in this browser"}),
      local.length?el("ul",{className:"acc-list"},...local.map(m=>row(m.name,"",btn("Save to account",run(()=>on.saveModules([m])))))):el("p",{className:"hint",textContent:"No own modules yet."}),
      el("div",{className:"acc-row"},local.length>1&&btn("Save all to account",run(()=>on.saveModules(on.modules())),"","accAll")),
      el("div",{className:"acc-row acc-end"},btn("Sign out",run(on.signOut),"","accOut"),btn("Sign out everywhere",run(on.signOutAll),"","accOutAll"),btn("Delete account",run(on.deleteAccount),"danger","accDelete")));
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
    if(acc.session)run(async()=>{await acc.load();draw();})();
  }
  /* the older versions of one filter, in place of the normal content */
  function drawVersions(x,versions){
    bodyEl.replaceChildren(el("h4",{},"Older versions of ",mine(x.name)),
      versions.length?el("ul",{className:"acc-list"},...versions.map(v=>row(v.name,"saved "+day(v.updated),btn("Load",run(()=>on.loadVersion(x,v))))))
        :el("p",{className:"hint",textContent:"No older versions yet. They appear here once the filter was changed and saved again."}),
      el("div",{className:"acc-row"},btn("Back",()=>{say("");draw();},"","accBack")));
  }
  const isOpen=()=>!!dlg&&dlg.open;
  /* after a background change: show it, unless an action or the older versions are on screen */
  const refresh=()=>{if(isOpen()&&!acc.busy&&!bodyEl.querySelector("#accBack"))draw();};
  return{opener,label,open,close:()=>dlg.close(),isOpen,draw,drawVersions,refresh,say,ask};
}
