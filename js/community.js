/* Community modules: browse, add a copy, report, submit an own module, see the state of submissions.
   Needs the account service (account.js passes call/user). Nothing is requested before the player opens it.
   Remote text only ever goes into textContent and is marked data-noi18n. */
import {cleanModule,cleanTags,moduleRules,sellCaution,uniqueName,CUSTOM_MAX} from "./modules.js";

/* what the service refuses (account/src/community.js there: LINK and visible), so the player hears it before sending */
const LINK=/https?:|:\/\/|www[.。]|\b[a-z0-9-]+[.。]([a-z]{2,24}\/|(com|net|org|gg|io|ly|me|de|ru|xyz|app|dev|info|biz|co|tv|cc|eu|uk|nl|pl|br|cn|jp|ai|gl|gd|pw|tk|ml|vip|site|shop|store|online|club)\b)/i;
export const findLink=(...texts)=>texts.find(t=>LINK.test(String(t||"").replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu," ").normalize("NFKC")));
const STATE={pending:"Waiting for review",live:"Published",rejected:"Rejected",offline:"Taken offline"};

/* api: {call(path,method,body), user() -> {name}|null, signIn()}
   ctx: {modules:{all(),put(list)}, refreshModules(), uid(), toast, caution(kinds) -> Promise<bool>} */
export function initCommunity(api,ctx){
  let dlg=null,msgEl,bodyEl,list=[],mine=[],busy=false;
  const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(Boolean));return e;};
  const btn=(text,fn,cls="")=>el("button",{type:"button",className:"btn"+(cls?" "+cls:""),textContent:text,onclick:fn});
  const theirs=(text,cls="acc-name")=>{const e=el("span",{className:cls,textContent:text});e.setAttribute("data-noi18n","");return e;};
  const say=(t,bad)=>{msgEl.textContent=t;msgEl.className="hint acc-msg"+(bad?" bad":"");};
  const run=fn=>async()=>{if(busy)return;busy=true;say("");try{await fn();}catch(e){say(e.message,true);}finally{busy=false;}};

  async function load(){
    list=(await api.call("/community")).modules||[];
    mine=api.user()?(await api.call("/community/mine")).items||[]:[];
    draw();
  }
  async function add(x){
    const local=ctx.modules.all();
    if(local.length>=CUSTOM_MAX){say("You can keep up to "+CUSTOM_MAX+" modules. Delete one first.",true);return;}
    const rec=cleanModule({id:"m"+Date.now().toString(36)+ctx.uid().slice(0,3),name:uniqueName(local,String(x.name)),c:x.c,n:x.n,desc:x.desc,cat:x.cat,tags:x.tags,t:Date.now()});
    let rules;try{rules=rec&&moduleRules(rec);}catch(e){}
    if(!rules||!rules.length){say("This module could not be read.",true);return;}
    const sell=sellCaution(rules);
    if(sell.length){
      dlg.close(); /* the Sell confirm would sit behind a modal dialog */
      const ok=await ctx.caution(sell.map(s=>s.kind));dlg.showModal();if(!ok)return;
    }
    if(!ctx.modules.put([rec,...ctx.modules.all()])){say("The browser storage is full. Nothing was changed.",true);return;}
    ctx.refreshModules();draw();say("“"+rec.name+"” is now in your modules.");
  }
  async function submit(m){
    const tags=cleanTags(m.tags);
    const link=findLink(m.name,m.desc,m.cat,...tags,...(m.n||[])); /* rule names too: say which text it is */
    if(link){say("Links are not allowed in names, descriptions or tags.",true);msgEl.append(" ",theirs("“"+link+"”"));return;}
    try{await api.call("/community/submit","POST",{local:m.id,module:{name:m.name,desc:m.desc||"",cat:m.cat||"",tags,c:m.c,n:m.n||[]}});}
    catch(e){
      if(e.status===403)throw Error("Submitting is not available for this account.");
      if(e.status===409)throw Error("You reached the limit: 3 modules waiting for review, 10 published.");
      throw e;
    }
    await load();say("Sent. It appears here after review.");
  }
  async function report(x,li){
    const why=el("input",{className:"field",type:"text",maxLength:200,placeholder:"What is wrong with it?"});why.setAttribute("aria-label","Reason");
    const row=el("div",{className:"acc-row"},why,btn("Send report",run(async()=>{
      await api.call("/community/"+encodeURIComponent(x.id)+"/report","POST",{reason:why.value.trim()});row.remove();say("Report sent. Thank you.");
    }),"danger"),btn("Cancel",()=>row.remove()));
    li.append(row);why.focus();
  }
  async function remove(x,b){
    if(!b.dataset.sure){b.dataset.sure="1";b.textContent="Really remove?";return;} /* a flag, not the text: the text gets translated */
    await api.call("/community/"+encodeURIComponent(x.id),"DELETE");await load();say("Removed from the community.");
  }

  function draw(){
    const user=api.user(),local=ctx.modules.all().map(cleanModule).filter(Boolean);
    const cards=list.map(x=>{
      const li=el("li",{},el("span",{className:"acc-what"},theirs(String(x.name)),el("span",{className:"hint"},el("span",{textContent:"by"})," ",theirs(String(x.author)+(x.desc?" · "+x.desc:""),""))),btn("+ Add",run(()=>add(x)),"gold"));
      if(user)li.append(btn("Report",()=>report(x,li)));
      return li;
    });
    const parts=[el("h4",{textContent:"Published modules"}),cards.length?el("ul",{className:"acc-list"},...cards):el("p",{className:"hint",textContent:"No community modules yet."}),el("h4",{textContent:"Submit your module"})];
    if(!user)parts.push(el("p",{className:"hint",textContent:"Sign in with Discord to submit or report modules."}),el("div",{className:"acc-row"},btn("Sign in with Discord",run(api.signIn),"gold")));
    else{
      /* the service takes the name from the account, so nobody can publish under an invented one */
      parts.push(el("p",{className:"hint",id:"comAuthor"},el("span",{textContent:"Your Discord name is shown publicly with the module:"})," ",theirs(String(user.name||""))),
        local.length?el("ul",{className:"acc-list"},...local.map(m=>el("li",{},el("span",{className:"acc-what"},theirs(m.name)),btn("Submit to Community",run(()=>submit(m))))))
          :el("p",{className:"hint",textContent:"No own modules yet."}));
      if(mine.length)parts.push(el("h4",{textContent:"My submissions"}),el("ul",{className:"acc-list"},...mine.map(x=>{
        const b=btn("Remove",null,"danger");b.onclick=run(()=>remove(x,b));
        return el("li",{},el("span",{className:"acc-what"},theirs(String(x.name)),el("span",{className:"hint"},el("span",{textContent:STATE[x.status]||String(x.status)}),x.status!=="live"&&x.live?" · ":null,x.status!=="live"&&x.live?el("span",{textContent:"the old version stays online"}):null),x.note?theirs(String(x.note),"hint"):null),b);
      })));
    }
    bodyEl.replaceChildren(...parts);
  }

  return function open(){
    if(!dlg){
      msgEl=el("p",{className:"hint acc-msg"});msgEl.setAttribute("role","status");bodyEl=el("div",{className:"acc-body"});
      dlg=el("dialog",{className:"acc",id:"comDlg"},el("div",{className:"acc-head"},el("h3",{textContent:"Community modules"}),btn("Close",()=>dlg.close())),msgEl,bodyEl);
      dlg.addEventListener("keydown",e=>e.stopPropagation());
      document.body.append(dlg);
    }
    say("");bodyEl.replaceChildren(el("p",{className:"hint",textContent:"Loading…"}));dlg.showModal();
    run(load)();
  };
}
