/* Modules (Vue 3): module cards on their own page (the Modules tab) and, with the same cards, as an overlay over the Rule Editor.
   One card per built-in module family with choices, one per own module; a drawer shows options, rules and actions.
   All logic lives in modules.js; this file only shows it and calls back into app.js through ctx.
   ctx: {F(), curId(), easy(), describe(rule) -> text, toRules(), insert(rules,at,name), undo(), go(view), replace(rules,name), caution(kinds) -> Promise<boolean>, share(module),
         store:{all(),put(list),max}, storageMsg, copyBlocked, icon(name) -> html, opener() -> element to focus after closing}
   Look: .lc* (loot card: ground scene with item labels) is meant to be reused for other hover cards; .mx* is this view. Both in css/theme.css. */
import {encode,uid,MAX_RULES,clip,mlist,LINEN} from "./filter-engine.js";
import {CARDS,CARD_GROUPS,cardModule,cardPreview,fitRules,moduleRules,filterModules,insertCheck,sellCaution,sellKind,rulesText,cleanModule,cleanTags,uniqueName,duplicateModule,moduleCode,moduleToShare,moduleFromShare,CUSTOM_MAX,CAUTION} from "./modules.js";
import {colOf} from "./rule-format.js";
import {modulePlan} from "./ergo.js";
import {moduleView,cautionView} from "./templates.js";

const FOCUSABLE='a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
const focusables=root=>[...root.querySelectorAll(FOCUSABLE)].filter(e=>e.offsetParent!==null||e===document.activeElement);
const deep=o=>JSON.parse(JSON.stringify(o));
const MINE="My modules";
/* group -> [rgb, icon path] */
const LOOK={
  "All":["var(--acc-rgb)",'<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>'],
  "Chase & reds":["248,113,113",'<path d="M6 3h12l4 6-10 12L2 9zM2 9h20"/>'],
  "Armour":["251,191,36",'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>'],
  "Affixes":["167,139,250",'<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>'],
  "Runes, quivers, gems":["74,222,128",'<path d="M7 3h10l4 7-9 11-9-11zM9 10h6"/>'],
  "Cleanup":["148,163,184",'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'],
  [MINE]:["56,189,248",'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>']};
const svg=g=>'<svg class="li" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+LOOK[g][1]+'</svg>';
const hex=i=>colOf(i)[2];
const KIND=["hide","show","hl","beam","sell","hide"],ACT=["Hide","Show","Highlight","Beam","Sell","Salvage"];

export function mountModuleUi(Vue,ctx,el){
  const {createApp,ref,reactive,computed,watch,nextTick,onUpdated}=Vue;
  let vmRef=null;
  const app=createApp({
    render:moduleView(Vue),
    setup(){
      const open=ref(false),page=ref(false),q=ref(""),group=ref("All"),msg=ref(""),bad=ref(false),sel=ref(""),mode=ref(""),shareUrl=ref(""),imp=ref(""),dlgKind=ref(""),tick=ref(0);
      const dlg=ref(null),drawer=ref(null),search=ref(null);
      const picks=reactive({}),undoSig=ref("");
      const form=reactive({name:"",sel:[],desc:"",cat:"",tags:"",over:""});
      let opener=null,cardOpener=null;
      /* a button that is replaced while it has the focus would leave the overlay without keyboard control: give the focus back */
      onUpdated(()=>{if((open.value||sel.value)&&!dlgKind.value&&document.activeElement===document.body){const t=sel.value?drawer.value:dlg.value;if(t)t.focus({preventScroll:true});}});
      const say=(m,b)=>{msg.value=m;bad.value=!!b;};
      const icon=name=>ctx.icon?ctx.icon(name):"";
      const rulesNow=()=>ctx.F().rules;
      const n=computed(()=>{tick.value;return rulesNow().length;});
      const easy=computed(()=>{tick.value;return ctx.easy();});
      /* "in your filter" is read from the rules themselves (game code of each rule), so it stays right after undo, edits and a reload */
      const codeOf=r=>moduleCode([r]);
      const have=computed(()=>{tick.value;return new Set(rulesNow().filter(r=>r.on!==0).map(codeOf));});
      const sig=()=>rulesNow().map(r=>r.id+" "+codeOf(r)+" "+(r.name||"")).join("|");
      const canUndo=computed(()=>{tick.value;return !!undoSig.value&&undoSig.value===sig();});
      const mine=computed(()=>{tick.value;return ctx.store.all().map(cleanModule).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name));});

      /* ---- what a key stands for: "c:<card id>" or "m:<own module id>" ---- */
      const picksOf=c=>picks[c.id]||c.opts.map(()=>0);
      const moduleOf=key=>{
        if(key[0]==="c"){const c=CARDS.find(x=>x.id===key.slice(2));return c&&cardModule(c,picksOf(c));}
        const m=mine.value.find(x=>x.id===key.slice(2));if(!m)return null;
        const f=fitRules(moduleRules(m).map(deep));f.rules.forEach(r=>{r.id=uid();});
        return {name:m.name,rules:f.rules,notes:f.notes,own:m};
      };
      const variant=key=>key+"|"+(key[0]==="c"?picksOf(CARDS.find(x=>x.id===key.slice(2))).join():"");
      const isAdded=rs=>rs.length>0&&rs.every(r=>have.value.has(codeOf(r)));
      const lab=(labels,key)=>({labels:labels.map(l=>({text:l.text,kind:l.kind,c:hex(l.colour)})),sig:variant(key)});
      const cardItem=c=>{const key="c:"+c.id,o=picksOf(c);return {key,name:c.name,desc:c.desc,note:c.opts.length?"Built-in · adjustable":"Built-in",added:isAdded(cardModule(c,o).rules),...lab(cardPreview(c,o),key)};};
      const ownItem=m=>{
        const key="m:"+m.id,rs=moduleRules(m);
        return {key,name:m.name,desc:m.desc||(rs.length===1?"1 rule":rs.length+" rules"),note:(m.cat||"Yours")+(sellCaution(rs).length?" · Contains Sell rules":""),added:isAdded(fitRules(rs.map(deep)).rules),
          ...lab(rs.slice(0,3).map(r=>({text:r.name||ctx.describe(r),colour:r.colour,kind:KIND[r.action]||"show"})),key)};
      };
      /* search words may hit a card's name, text, choices or anything in its rules (bases, reds, affixes), in any choice */
      const hay=new Map();let hayLang="";
      const cardHay=c=>{
        const lang=ctx.tx?ctx.tx("Armour"):"";if(lang!==hayLang){hay.clear();hayLang=lang;}
        if(!hay.has(c.id)){
          const out=[c.name,c.desc,c.group];
          c.opts.forEach(([l,v],i)=>{out.push(l,...v);v.forEach((x,j)=>{out.push(rulesText(c.build(c.opts.map((y,k)=>k===i?j:0)).rules));});});
          if(!c.opts.length)out.push(rulesText(c.build([]).rules));
          /* words a player would type: what the card's items are called, and the card's texts in the page language */
          const all=c.opts.length?c.opts.flatMap(([,v],i)=>v.map((x,j)=>c.opts.map((y,k)=>k===i?j:0))):[[]];
          all.forEach(o=>cardPreview(c,o).forEach(l=>out.push(l.text)));
          [c.name,c.desc,c.group,...c.opts.flatMap(([l,v])=>[l,...v])].forEach(t=>out.push(ctx.tx?ctx.tx(t):t));
          hay.set(c.id,out.join(" ").toLowerCase());
        }
        return hay.get(c.id);
      };
      const found=computed(()=>{const w=q.value.toLowerCase().split(/\s+/).filter(Boolean);return w.length?CARDS.filter(c=>w.every(x=>cardHay(c).includes(x))):CARDS;});
      const ownFound=computed(()=>filterModules(mine.value,q.value));
      const chips=computed(()=>["All",...CARD_GROUPS,MINE].map(name=>({name,rgb:LOOK[name][0],svg:svg(name),
        n:name==="All"?CARDS.length+mine.value.length:name===MINE?mine.value.length:CARDS.filter(c=>c.group===name).length})));
      const sections=computed(()=>[...CARD_GROUPS,MINE].filter(g=>group.value==="All"||group.value===g).map(name=>({name,rgb:LOOK[name][0],svg:svg(name),
        items:name===MINE?ownFound.value.map(ownItem):found.value.filter(c=>c.group===name).map(cardItem)}))
        .filter(s=>s.items.length||(s.name===MINE&&!q.value)));

      /* the place and the pre-insert check; a split module is checked as it will stand: highlights first, its Hide at the bottom */
      const checkOf=m=>{
        const now=rulesNow(),plan=modulePlan(now,m.rules,m.pos,m.split),ck=insertCheck(now,plan.rules,plan.at,ctx.curId());
        if(plan.tail.length){
          const t=insertCheck(now.slice(0,plan.at).concat(plan.rules,now.slice(plan.at)),plan.tail,"end",ctx.curId());
          ck.total=t.total;ck.over=t.over;ck.issues=ck.issues.concat(t.issues);ck.sell=sellCaution(m.rules);
        }
        return {...ck,plan};
      };

      /* ---- drawer ---- */
      const D=computed(()=>{
        tick.value;const key=sel.value;if(!key)return null;const m=moduleOf(key);if(!m)return null;
        const c=key[0]==="c"?CARDS.find(x=>x.id===key.slice(2)):null,item=c?cardItem(c):ownItem(m.own);
                return {...item,key,own:m.own,rgb:LOOK[c?c.group:MINE][0],opts:c?c.opts:[],o:c?picksOf(c):[],notes:m.notes,
          rules:m.rules.map(r=>({name:r.name||ctx.describe(r),aff:mlist(r,"a").map(id=>LINEN[id]||id).join(", "),kind:KIND[r.action]||"show",act:sellKind(r)?"Sell":ACT[r.action]||"Show"})),
          ck:checkOf(m)};
      });
      const reset=()=>{mode.value="";shareUrl.value="";};
      const show=(key,e)=>{
        if(e&&e.target.closest&&e.target.closest("button"))return;
        cardOpener=document.activeElement;sel.value=key;reset();say("");
        nextTick(()=>{if(drawer.value)drawer.value.focus({preventScroll:true});});
      };
      const shut=()=>{sel.value="";reset();if(cardOpener&&cardOpener.focus&&document.contains(cardOpener))cardOpener.focus({preventScroll:true});};
      const choose=(i,j)=>{const c=CARDS.find(x=>x.id===sel.value.slice(2)),o=picksOf(c).slice();o[i]=j;picks[c.id]=o;shareUrl.value="";say("");};

      /* ---- add, undo ---- */
      const add=async key=>{
        if(easy.value){ctx.toRules();tick.value++;} /* Add switches to the Rule Editor by itself */
        const m=moduleOf(key);if(!m||!m.rules.length){say("This module could not be read.",true);return;}
        const ck=checkOf(m),{rules:part,at,tail}=ck.plan;
        if(ck.over){say("The filter would have "+ck.total+" rules. The limit is "+MAX_RULES+". Delete "+(ck.total-MAX_RULES)+" rules first.",true);return;}
        if(ck.issues.length){say(ck.issues[0].text,true);return;}
        if(ck.sell.length&&!(await ctx.caution(ck.sell.map(s=>s.kind))))return;
        if(!ctx.insert(part,at,m.name,tail))return;
        undoSig.value=sig();tick.value++;
        say(ck.shadowed.length||ck.shadows.length?"Added. Some rules are never reached: check the order in the Rule Editor.":"Added to your filter.",ck.shadowed.length||ck.shadows.length);
      };
      const undo=()=>{if(!canUndo.value)return;ctx.undo();undoSig.value="";tick.value++;say("Removed again.");};
      const toRules=()=>{ctx.toRules();tick.value++;say("");};
      const toEditor=()=>{sel.value="";reset();close();ctx.go("edit");};
      const workshop=id=>{sel.value="";reset();close();ctx.workshop(id);};
      const community=computed(()=>{tick.value;return !!(ctx.community&&ctx.community());});
      const openCommunity=()=>{const o=ctx.community();close();o();};
      const hasDraft=computed(()=>{tick.value;return ctx.hasDraft();});

      /* ---- own module management ---- */
      const own=()=>mine.value.find(x=>"m:"+x.id===sel.value);
      const askReplace=()=>{if(!n.value){replace();return;}mode.value="rep";};
      const replace=async()=>{
        const m=own(),r=m&&moduleOf(sel.value);if(!r||!r.rules.length){say("This module could not be read.",true);return;}
        const k=sellCaution(r.rules);if(k.length&&!(await ctx.caution(k.map(s=>s.kind))))return;
        ctx.replace(r.rules,m.name);mode.value="";tick.value++;say("Replaced your filter with “"+m.name+"”.");
      };
      const picklist=computed(()=>{tick.value;return dlgKind.value==="save"?rulesNow().map((r,i)=>({id:r.id,text:(i+1)+". "+((r.name||"").trim()||ctx.describe(r))})):[];});
      const openForm=kind=>{dlgKind.value=kind;say("");form.over="";form.sel=rulesNow().some(r=>r.id===ctx.curId())?[ctx.curId()]:[];nextTick(()=>{const t=dlg.value&&dlg.value.querySelector(kind==="save"?"#mdName":"#mdImp");if(t)t.focus({preventScroll:true});});};
      const stored=()=>ctx.store.all().map(cleanModule).filter(Boolean);
      const save=all=>{
        const rs=rulesNow(),len=rs.length,name=clip(form.name.trim(),40);
        if(!name){say("Give the module a name first.",true);return;}
        if(!len){say("There are no rules to save.",true);return;}
        const part=all?rs.slice():rs.filter(r=>form.sel.includes(r.id));
        if(!part.length){say("Tick at least one rule.",true);return;}
        const list=stored(),i=list.findIndex(x=>x.name.toLowerCase()===name.toLowerCase());
        if(i>=0&&form.over!==name.toLowerCase()){form.over=name.toLowerCase();say("“"+list[i].name+"” already exists. Save again to overwrite it.");return;}
        if(i<0&&list.length>=CUSTOM_MAX){say("You can keep up to "+CUSTOM_MAX+" modules. Delete one first.",true);return;}
        const old=i>=0?list[i]:null;
        const rec=cleanModule({id:old?old.id:"m"+Date.now().toString(36)+uid().slice(0,3),name:old?old.name:name,c:encode({preset:"-1",rules:part}),n:part.map(r=>r.name||""),t:Date.now(),desc:form.desc.trim()||(old&&old.desc)||"",cat:form.cat.trim()||(old&&old.cat)||"",tags:form.tags.trim()?cleanTags(form.tags):(old&&old.tags)||[]});
        if(old)list[i]=rec;else list.unshift(rec);
        if(!ctx.store.put(list)){say(ctx.storageMsg,true);return;}
        form.name=form.desc=form.cat=form.tags=form.over="";form.sel=[];dlgKind.value="";tick.value++;
        say((old?"Updated “":"Saved “")+rec.name+"” ("+part.length+(part.length===1?" rule).":" rules)."));
      };
      const del=()=>{const m=own();if(!m)return;if(ctx.store.put(ctx.store.all().filter(y=>y.id!==m.id))){sel.value="";reset();tick.value++;say("Deleted “"+m.name+"”.");}else say("Could not delete (browser storage error).",true);};
      const dup=()=>{const m=own();if(!m)return;const r=duplicateModule(stored(),m.id);if(r.err){say(r.err,true);return;}if(!ctx.store.put(r.list)){say(ctx.storageMsg,true);return;}tick.value++;say("Duplicated as “"+r.module.name+"”.");};
      const fileOf=()=>moduleToShare(own());
      const copy=async(txt,ok)=>{try{await navigator.clipboard.writeText(txt);say(ok);}catch(e){say(ctx.copyBlocked,true);}};
      const share=async()=>{
        const key=sel.value,m=moduleOf(key);if(!m)return;
        say("Creating link…");const r=await ctx.share(m.own||{c:moduleCode(m.rules),n:m.rules.map(x=>x.name||"")});
        if(sel.value!==key)return;
        if(!r){say("The link could not be created.",true);return;}shareUrl.value=r.url;say(r.offline?"Offline link created. It works without the service"+(r.url.length>1800?", but it is long and Discord may cut it.":"."):"Link created.");
      };
      const doImport=()=>{
        const r=moduleFromShare(imp.value);if(r.err){say(r.err,true);return;}
        const list=stored();if(list.length>=CUSTOM_MAX){say("You can keep up to "+CUSTOM_MAX+" modules. Delete one first.",true);return;}
        r.module.name=uniqueName(list,r.module.name);list.unshift(r.module);
        if(!ctx.store.put(list)){say(ctx.storageMsg,true);return;}imp.value="";dlgKind.value="";tick.value++;say("Added “"+r.module.name+"” ("+r.rules+(r.rules===1?" rule).":" rules)."));
      };

      /* ---- open / close, focus ---- */
      const lock=on=>document.body.classList.toggle("mdm-lock",on);
      watch([open,sel],()=>lock(open.value||!!sel.value));
      const doOpen=()=>{
        if(open.value||page.value)return;
        opener=document.activeElement&&document.activeElement!==document.body?document.activeElement:null;
        tick.value++;reset();say("");open.value=true;
        nextTick(()=>{const t=search.value||dlg.value;if(t)t.focus({preventScroll:true});});
      };
      const close=()=>{
        if(!open.value)return;
        open.value=false;sel.value="";dlgKind.value="";reset();
        const back=(ctx.opener&&ctx.opener())||opener;
        nextTick(()=>{if(back&&back.focus)back.focus({preventScroll:true});});
      };
      const setPage=on=>{if(page.value===on)return;open.value=false;sel.value="";dlgKind.value="";reset();say("");page.value=on;tick.value++;};
      const onKey=e=>{
        if(!page.value||sel.value||dlgKind.value)e.stopPropagation(); /* the page's own shortcuts must not act behind the overlay or drawer */
        if(e.key==="Escape"){
          if(dlgKind.value){dlgKind.value="";}else if(mode.value){mode.value="";}else if(sel.value){shut();}else if(!page.value){close();}else return;
          e.preventDefault();e.stopPropagation();return;
        }
        const box=dlgKind.value?dlg.value.querySelector(".mx-box"):sel.value?drawer.value:page.value?null:dlg.value;
        if(e.key==="Tab"&&box){
          const f=focusables(box);if(!f.length){e.preventDefault();box.focus();return;}
          const first=f[0],last=f[f.length-1],a=document.activeElement;
          if(e.shiftKey&&(a===first||a===box)){e.preventDefault();last.focus();}
          else if(!e.shiftKey&&a===last){e.preventDefault();first.focus();}
          else if(!box.contains(a)){e.preventDefault();first.focus();}
        }
      };
      vmRef={open:doOpen,close,setPage,refresh:()=>{tick.value++;},isOpen:()=>open.value};
      return {open,page,q,group,msg,bad,sel,mode,shareUrl,imp,dlgKind,form,dlg,drawer,search,mineName:MINE,max:MAX_RULES,n,easy,canUndo,chips,sections,D,icon,
        show,shut,choose,add,undo,toEditor,toRules,askReplace,replace,openForm,save,workshop,hasDraft,community,openCommunity,picklist,del,dup,fileOf,copy,share,doImport,close,onKey};
    }
  });
  app.config.errorHandler=e=>reportError(e); /* Vue swallows errors otherwise: js/errors.js must see them */
  app.mount(el);
  return {open:()=>vmRef.open(),close:()=>vmRef.close(),setPage:on=>vmRef.setPage(on),refresh:()=>vmRef.refresh(),isOpen:()=>vmRef.isOpen()};
}
/* confirm dialog for Sell rules: returns a promise that resolves true only when the user confirms. It layers above the organizer (z-index 120). */
export function mountCaution(Vue,el){
  const {createApp,ref,nextTick}=Vue;
  const state=ref(null),ok=ref(false);
  const app=createApp({
    render:cautionView(Vue),
    setup(){
      const box=ref(null),chk=ref(null);
      const done=v=>{const r=state.value&&state.value.res,back=state.value&&state.value.back;state.value=null;if(back&&back.focus&&document.contains(back))back.focus({preventScroll:true});if(r)r(v);};
      const key=e=>{
        if(e.key==="Escape"){e.preventDefault();done(false);return;}
        if(e.key==="Tab"&&box.value){const f=focusables(box.value);if(!f.length)return;const a=document.activeElement,first=f[0],last=f[f.length-1];
          if(e.shiftKey&&(a===first||a===box.value)){e.preventDefault();last.focus();}else if(!e.shiftKey&&a===last){e.preventDefault();first.focus();}else if(!box.value.contains(a)){e.preventDefault();first.focus();}}
      };
      return {s:state,ok,box,chk,base:CAUTION.base,key,yes(){done(true);},no(){done(false);}};
    }
  });
  app.config.errorHandler=e=>reportError(e); /* Vue swallows errors otherwise: js/errors.js must see them */
  app.mount(el);
  return kinds=>new Promise(res=>{ok.value=false;state.value={texts:kinds.map(k=>CAUTION[k]).filter(Boolean),res,back:document.activeElement};nextTick(()=>{const t=el.querySelector("[role=alertdialog]");if(t)t.focus({preventScroll:true});});});
}
