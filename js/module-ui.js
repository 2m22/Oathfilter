/* Modules (Vue 3): module cards on their own page (the Modules tab) and, with the same cards, as an overlay over the Rule Editor.
   One card per built-in module family with choices, one per own module; a drawer shows options, rules and actions.
   All logic lives in modules.js. This file holds the state, add and undo, opening, closing and the focus; what the cards show is in
   module-cards.js, own modules are in module-own.js, colours and icons in module-look.js, the Sell warning in caution-ui.js. Calls back into the page through ctx.
   ctx: {F(), curId(), easy(), describe(rule) -> text, toRules(), insert(rules,at,name), undo(), go(view), replace(rules,name), caution(kinds) -> Promise<boolean>, share(module),
         store:{all(),put(list),max}, storageMsg, copyBlocked, icon(name) -> html, opener() -> element to focus after closing}
   Look: .lc* (loot card: ground scene with item labels) is meant to be reused for other hover cards; .mx* is this view. Both in css/theme.css. */
import {MAX_RULES} from "./filter-engine.js";
import {CARDS} from "./module-card-list.js";
import {MAXL} from "./config.js";
import {moduleView} from "./templates.js";
import {focusables} from "./focus.js";
import {MINE,COMMUNITY} from "./module-look.js";
import {moduleCards} from "./module-cards.js";
import {ownModules} from "./module-own.js";

export function mountModuleUi(Vue,ctx,el){
  const {createApp,ref,reactive,computed,watch,nextTick,onUpdated}=Vue;
  let vmRef=null;
  const app=createApp({
    render:moduleView(Vue),
    setup(){
      const open=ref(false),page=ref(false),q=ref(""),aq=ref(""),group=ref("All"),msg=ref(""),bad=ref(false),sel=ref(""),mode=ref(""),shareUrl=ref(""),imp=ref(""),dlgKind=ref(""),tick=ref(0);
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
      const sig=()=>rulesNow().map(r=>r.id+" "+codeOf(r)+" "+(r.name||"")).join("|");
      const canUndo=computed(()=>{tick.value;return !!undoSig.value&&undoSig.value===sig();});

      const cards=moduleCards(Vue,ctx,{tick,q,aq,group,sel,picks,rulesNow}),{codeOf,picksOf,moduleOf,chips,sections,checkOf,D}=cards;

      /* ---- drawer ---- */
      const reset=()=>{mode.value="";shareUrl.value="";aq.value="";};
      const show=(key,e)=>{
        if(e&&e.target.closest&&e.target.closest("button"))return;
        cardOpener=document.activeElement;sel.value=key;reset();say("");
        nextTick(()=>{if(drawer.value)drawer.value.focus({preventScroll:true});});
      };
      const shut=()=>{sel.value="";reset();if(cardOpener&&cardOpener.focus&&document.contains(cardOpener))cardOpener.focus({preventScroll:true});};
      /* a multi choice toggles entries; 0 is All and clears them */
      const choose=(i,j)=>{const c=CARDS.find(x=>x.id===sel.value.slice(2)),o=picksOf(c).slice();
        if(c.opts[i][2]&&j){const l=[o[i]].flat().filter(Boolean),n=l.includes(j)?l.filter(x=>x!==j):[...l,j];o[i]=n.length?n.sort((a,b)=>a-b):0;}else o[i]=j;picks[c.id]=o;shareUrl.value="";say("");};

      const pickAffix=(i,text)=>{const c=CARDS.find(x=>x.id===sel.value.slice(2)),o=picksOf(c).slice(),got=[o[i]||[]].flat().filter(v=>typeof v==="string");
        if(!got.includes(text)&&got.length>=MAXL.a){say("A rule takes at most "+MAXL.a+" affixes.",true);return;}
        o[i]=got.includes(text)?got.filter(x=>x!==text):[...got,text];picks[c.id]=o;shareUrl.value="";say("");};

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
      const comHost=ref(null);
      watch([group,page,open],()=>{if(group.value===COMMUNITY&&(page.value||open.value))nextTick(()=>{const o=ctx.community&&ctx.community();if(o&&comHost.value)o(comHost.value);});});
      const hasDraft=computed(()=>{tick.value;return ctx.hasDraft();});

      const {askReplace,replace,openForm,picklist,save,del,dup,fileOf,copy,share,doImport}=ownModules(Vue,ctx,{tick,sel,mode,shareUrl,imp,dlgKind,dlg,n,form,rulesNow,say,reset},cards);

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
        show,shut,choose,add,undo,toEditor,toRules,askReplace,replace,openForm,save,workshop,hasDraft,community,comHost,comName:COMMUNITY,aq,pickAffix,picklist,del,dup,fileOf,copy,share,doImport,close,onKey};
    }
  });
  app.config.errorHandler=e=>reportError(e); /* Vue swallows errors otherwise: js/errors.js must see them */
  app.mount(el);
  return {open:()=>vmRef.open(),close:()=>vmRef.close(),setPage:on=>vmRef.setPage(on),refresh:()=>vmRef.refresh(),isOpen:()=>vmRef.isOpen()};
}
