/* Module workshop: build or edit an own module on the Modules page. No server.
   The rule panel is the Rule Editor's own #editor element: it is moved under the open rule and app.js points it at the
   draft rule while active() is true. The draft is kept in localStorage until it is saved, so a reload loses nothing.
   ctx: {store:{all(),put(list)}, filter() -> rules of the user's filter, describe(rule) -> text, paintEditor(), share(module),
         editor: #editor, home: where it lives in the Rule Editor, changedList(), storageMsg, copyBlocked} */
import {encode,uid,newRule,MAX_RULES,NAME_MAX,clip} from "./filter-engine.js";
import {cleanModule,cleanTags,moduleRules,sellCaution,covers,CUSTOM_MAX} from "./modules.js";
import {COLOURS} from "./rule-format.js";

const KEY="oathfilter-workshop";
const CATS=["Armour","Affixes","Chase & reds","Runes, quivers, gems","Cleanup"];
const KIND=["hide","show","hl","beam","sell","hide"],ACT=["Hide","Show","Highlight","Beam","Sell","Salvage"];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const deep=o=>JSON.parse(JSON.stringify(o));
const fresh=()=>({id:"",name:"",desc:"",cat:"",tags:"",rules:[],dirty:false,base:""});
/* what the saved module held when the draft was taken from it */
const stamp=m=>JSON.stringify([m.c,m.n,m.name,m.desc||"",m.cat||"",m.tags||[]]);
const withIds=rs=>rs.map(r=>{r.id=uid();if(!r.extra)r.extra=[];if(!r.m)r.m=[];return r;});

export function mountWorkshop(ctx,el){
  let on=false,d=load(),open="",picking=false,ask=null,msg="",bad=false,url="";
  function load(){
    try{const o=JSON.parse(localStorage.getItem(KEY)||"null");
      if(o&&Array.isArray(o.rules)&&o.rules.every(r=>r&&typeof r.id==="string"&&Array.isArray(r.m)&&Array.isArray(r.extra)))return Object.assign(fresh(),o);
    }catch(e){}
    return fresh();
  }
  const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(d));}catch(e){msg=ctx.storageMsg;bad=true;}};
  const say=(m,b)=>{msg=m;bad=!!b;const s=el.querySelector("#wsMsg");if(s){s.textContent=m;s.classList.toggle("bad",bad);}};
  const rule=()=>on&&d.rules.find(r=>r.id===open)||null;
  const label=r=>(r.name||"").trim()||ctx.describe(r);
  const park=()=>{if(ctx.editor.parentNode!==ctx.home)ctx.home.appendChild(ctx.editor);};

  /* ---- card on the right: what others will see ---- */
  const cardHTML=()=>`<article class="lc" style="--k:167,139,250"><div class="lc-scene" aria-hidden="true">${d.rules.slice(0,4).map(r=>
      `<span class="lc-label lc-${r.on?KIND[r.action]||"show":"hide"}" style="--c:${(COLOURS[r.colour]||COLOURS[3])[2]}">${esc(label(r))}</span>`).join("")}</div>
    <div class="lc-body"><h4 class="lc-name">${esc(d.name.trim()||"Unnamed module")}</h4><p class="lc-desc">${esc(d.desc.trim()||(d.rules.length===1?"1 rule":d.rules.length+" rules"))}</p></div></article>`;
  function checks(){
    const out=[],rs=d.rules;
    if(!d.name.trim())out.push(["bad","Give the module a name."]);
    if(!rs.length)out.push(["bad","Add at least one rule."]);
    if(sellCaution(rs).length)out.push(["warn","Contains Sell rules. Players are asked to confirm before adding."]);
    rs.forEach((r,i)=>{if(!r.on)return;const k=rs.slice(0,i).findIndex(a=>covers(a,r));if(k>=0)out.push(["warn","Rule "+(i+1)+" is never reached: rule "+(k+1)+" already catches it."]);});
    return out;
  }
  const checksHTML=()=>{const c=checks();return c.length?c.map(x=>`<p class="hint ${x[0]}">${esc(x[1])}</p>`).join(""):`<p class="hint">✓ Looks good.</p>`;};

  const rowHTML=(r,i)=>`<div class="ws-rule${r.id===open?" open":""}${r.on?"":" off"}" style="--c:${(COLOURS[r.colour]||COLOURS[3])[2]}" data-rule="${r.id}">
    <div class="ws-h"><button type="button" class="ws-name" data-ws="open" aria-expanded="${r.id===open}"><span class="ws-n">${i+1}</span><span class="ws-t">${esc(label(r))}</span></button>
    <b class="mx-act lc-${KIND[r.action]||"show"}">${r.on?ACT[r.action]||"Show":"Off"}</b>
    <button type="button" class="btn ws-sm" data-ws="up" aria-label="Move up" ${i?"":"disabled"}>↑</button><button type="button" class="btn ws-sm" data-ws="down" aria-label="Move down" ${i<d.rules.length-1?"":"disabled"}>↓</button>
    <button type="button" class="btn ws-sm" data-ws="dup" aria-label="Duplicate" ${d.rules.length<MAX_RULES?"":"disabled"}>⧉</button><button type="button" class="btn ws-sm" data-ws="del" aria-label="Delete">✕</button></div>
    <div class="ws-body"></div></div>`;

  const pickHTML=()=>{const rs=ctx.filter();return `<div class="ws-box"><b>Copy rules from my filter</b>${rs.length?`<div class="ws-pick">${rs.map((r,i)=>
      `<label><input type="checkbox" value="${i}"> <span>${i+1}. ${esc(label(r))}</span></label>`).join("")}</div>`:`<p class="hint">Your filter has no rules.</p>`}
    <div class="ws-row"><button type="button" class="btn gold" data-ws="copyIn" ${rs.length?"":"disabled"}>Copy selected</button><button type="button" class="btn" data-ws="pick">Cancel</button></div></div>`;};

  function render(){
    if(!on)return;
    park();
    const cats=d.cat&&!CATS.includes(d.cat)?CATS.concat(d.cat):CATS;
    el.innerHTML=`<div class="ws">
     <div class="ws-top"><button type="button" class="btn" data-ws="back">← All modules</button><h2 class="mx-title">Module workshop</h2>
      <button type="button" class="btn" data-ws="new">New module</button></div>
     <p class="hint">${d.id?"You are editing a saved module.":"Build your rules on the left. The card on the right shows what others will see."}</p>
     ${ask?`<div class="ws-box" role="alert">${ask.id&&ask.id===d.id?`<b>This module was changed somewhere else.</b> <span class="hint">Loading the saved version throws your changes away.</span>`:`<b>You have unsaved changes.</b> <span class="hint">Opening another module throws them away.</span>`}<div class="ws-row"><button type="button" class="btn danger" data-ws="discard">${ask.id&&ask.id===d.id?"Load saved version":"Discard changes"}</button><button type="button" class="btn" data-ws="stay">Keep editing</button></div></div>`:""}
     <div class="ws-cols"><div>
      <div class="ws-box">
       <label class="lab" for="wsName">Name</label><input id="wsName" class="field" type="text" maxlength="40" value="${esc(d.name)}" data-f="name" autocomplete="off">
       <label class="lab" for="wsDesc">What is it for? (optional)</label><input id="wsDesc" class="field" type="text" maxlength="200" value="${esc(d.desc)}" data-f="desc" autocomplete="off">
       <span class="lab">Category (optional)</span><div class="ws-row" role="group" aria-label="Category">${cats.map(c=>`<button type="button" class="mx-cat" data-ws="cat" data-v="${esc(c)}" aria-pressed="${d.cat===c}">${esc(c)}</button>`).join("")}</div>
       <label class="lab" for="wsTags">Tags, separated by commas (optional)</label><input id="wsTags" class="field" type="text" value="${esc(d.tags)}" data-f="tags" autocomplete="off">
      </div>
      <div id="wsRules">${d.rules.map(rowHTML).join("")}</div>
      <div class="ws-row"><button type="button" class="btn gold" data-ws="add" ${d.rules.length<MAX_RULES?"":"disabled"}>+ Add rule</button><button type="button" class="btn" data-ws="pick">Copy rules from my filter</button></div>
      ${picking?pickHTML():""}
     </div>
     <aside class="ws-side"><div id="wsCard">${cardHTML()}</div>
      <div class="ws-box"><div id="wsChecks">${checksHTML()}</div>
       <div class="ws-row"><button type="button" class="btn gold" data-ws="save">Save module</button><button type="button" class="btn" data-ws="share">Share link</button></div>
       <p class="hint" id="wsMsg" role="status"></p>
       ${url?`<input class="field" type="text" readonly value="${esc(url)}" aria-label="Share link"><button type="button" class="btn" data-ws="copy">Copy link</button>`:""}
      </div></aside></div></div>`;
    say(msg,bad);
    const body=open&&el.querySelector('[data-rule="'+open+'"] .ws-body');
    if(body&&rule()){body.appendChild(ctx.editor);ctx.paintEditor();}
  }
  /* light refresh: the panel keeps focus and scroll, only what shows the draft is repainted */
  function paint(){
    if(!on)return;
    const r=rule();
    if(r){const row=el.querySelector('[data-rule="'+r.id+'"]');if(row){
      row.querySelector(".ws-t").textContent=label(r);row.style.setProperty("--c",(COLOURS[r.colour]||COLOURS[3])[2]);row.classList.toggle("off",!r.on);
      const a=row.querySelector(".mx-act");a.className="mx-act lc-"+(KIND[r.action]||"show");a.textContent=r.on?ACT[r.action]||"Show":"Off";}}
    const c=el.querySelector("#wsCard");if(c)c.innerHTML=cardHTML();
    const k=el.querySelector("#wsChecks");if(k)k.innerHTML=checksHTML();
  }
  function changed(){d.dirty=true;url="";keep();say("");paint();}
  const edited=()=>{d.dirty=true;url="";msg="";keep();render();};

  /* ---- load, save ---- */
  function fromStore(id){
    const m=ctx.store.all().map(cleanModule).filter(Boolean).find(x=>x.id===id);if(!m)return null;
    return {id:m.id,name:m.name,desc:m.desc||"",cat:m.cat||"",tags:(m.tags||[]).join(", "),rules:withIds(moduleRules(m).map(deep)),dirty:false,base:stamp(m)};
  }
  function replaceDraft(next){d=next;open=d.rules.length===1?d.rules[0].id:"";picking=false;ask=null;msg="";url="";keep();render();}
  /* id: "" = new module, a module id = edit it, null = go on with the draft */
  function show(id){
    on=true;el.hidden=false;msg="";url="";ask=null;
    const want=id===null||id===undefined?d.id:id;
    const next=want?fromStore(want):id===""?fresh():null;
    if(next){
      const same=!!want&&want===d.id;
      /* the same module: reload only when the saved copy is another one by now */
      if(!same||next.base!==d.base){if(d.dirty&&(d.rules.length||d.name))ask=next;else return replaceDraft(next);}
    }
    render();
  }
  function leave(){if(!on)return;park();on=false;el.hidden=true;el.innerHTML="";}
  const record=()=>cleanModule({id:d.id,name:clip(d.name.trim(),40),c:encode({preset:"-1",rules:d.rules}),n:d.rules.map(r=>clip(r.name||"",NAME_MAX)),t:Date.now(),desc:d.desc.trim(),cat:d.cat,tags:cleanTags(d.tags)});
  function save(){
    if(!d.name.trim())return say("Give the module a name first.",true);
    if(!d.rules.length)return say("Add at least one rule.",true);
    const cur=d.id&&fromStore(d.id);if(cur&&cur.base!==d.base){ask=cur;park();render();return;}
    const list=ctx.store.all(),i=list.findIndex(x=>x.id===d.id);
    if(list.some((x,j)=>j!==i&&x.name.toLowerCase()===d.name.trim().toLowerCase()))return say("Another module is already called “"+d.name.trim()+"”.",true);
    if(i<0&&list.length>=CUSTOM_MAX)return say("You can keep up to "+CUSTOM_MAX+" modules. Delete one first.",true);
    if(i<0)d.id="m"+Date.now().toString(36)+uid().slice(0,3);
    const rec=record();if(i<0)list.unshift(rec);else list[i]=rec;
    if(!ctx.store.put(list))return say(ctx.storageMsg,true);
    d.dirty=false;d.base=stamp(rec);keep();ctx.changedList();msg="Saved. You find it under “My modules”.";bad=false;render();
  }
  async function share(){
    if(!d.rules.length)return say("Add at least one rule.",true);
    say("Creating link…");const draft=d,r=await ctx.share(record()||{c:"",n:[]});
    if(!on||draft!==d)return;
    if(!r)return say("The link could not be created.",true);
    url=r.url;msg=r.offline?"Offline link created. It works without the service.":"Link created.";bad=false;render();
  }

  el.addEventListener("input",e=>{const k=e.target.dataset.f;if(!k||!el.querySelector(".ws"))return;if(e.target.closest("#editor"))return;d[k]=e.target.value;changed();});
  el.addEventListener("click",async e=>{
    const t=e.target.closest("[data-ws]");if(!t||t.disabled)return;
    const a=t.dataset.ws,row=t.closest("[data-rule]"),i=row?d.rules.findIndex(r=>r.id===row.dataset.rule):-1;
    if(a==="back"){leave();ctx.changedList();}
    else if(a==="new")show("");
    else if(a==="discard")replaceDraft(ask);
    else if(a==="stay"){if(ask&&ask.id&&ask.id===d.id){d.base=ask.base;keep();}ask=null;render();}
    else if(a==="open"){park();open=open===d.rules[i].id?"":d.rules[i].id;render();}
    else if(a==="up"||a==="down"){const j=i+(a==="up"?-1:1),rs=d.rules;if(rs[j]){park();[rs[i],rs[j]]=[rs[j],rs[i]];edited();}}
    else if(a==="dup"){park();d.rules.splice(i+1,0,Object.assign(deep(d.rules[i]),{id:uid()}));edited();}
    else if(a==="del"){park();d.rules.splice(i,1);edited();}
    else if(a==="add"){park();const r=withIds([newRule({rarity:4,action:2})])[0];r.on=1;d.rules.push(r);open=r.id;edited();}
    else if(a==="cat"){park();d.cat=d.cat===t.dataset.v?"":t.dataset.v;edited();}
    else if(a==="pick"){park();picking=!picking;render();}
    else if(a==="copyIn"){
      const src=ctx.filter(),chosen=[...el.querySelectorAll(".ws-pick input:checked")].map(c=>src[+c.value]).filter(Boolean);
      if(!chosen.length)return say("Tick at least one rule.",true);
      if(d.rules.length+chosen.length>MAX_RULES)return say("A module can hold up to "+MAX_RULES+" rules.",true);
      park();picking=false;d.rules.push(...withIds(chosen.map(deep)));edited();
    }
    else if(a==="save")save();
    else if(a==="share")share();
    else if(a==="copy"){try{await navigator.clipboard.writeText(url);say("Link copied.");}catch(x){say(ctx.copyBlocked,true);}}
  });
  return {show,leave,rule,changed,active:()=>on,hasDraft:()=>!!d.dirty&&!!(d.rules.length||d.name)};
}
