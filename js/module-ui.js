/* Modules (Vue 3): module cards on their own page (the Modules tab) and, with the same cards, as an overlay over the Rule Editor.
   One card per built-in module family with choices, one per own module; a drawer shows options, rules and actions.
   All logic lives in modules.js; this file only shows it and calls back into app.js through ctx.
   ctx: {F(), curId(), easy(), describe(rule) -> text, toRules(), insert(rules,at,name), undo(), go(view), replace(rules,name), caution(kinds) -> Promise<boolean>, share(module),
         store:{all(),put(list),max}, storageMsg, copyBlocked, icon(name) -> html, opener() -> element to focus after closing}
   Look: .lc* (loot card: ground scene with item labels) is meant to be reused for other hover cards; .mx* is this view. Both in css/theme.css. */
import {encode,uid,MAX_RULES,clip} from "./filter-engine.js";
import {CARDS,CARD_GROUPS,cardModule,cardPreview,autoAt,fitRules,moduleRules,filterModules,insertCheck,sellCaution,sellKind,rulesText,cleanModule,cleanTags,uniqueName,duplicateModule,moduleCode,moduleToShare,moduleFromShare,CUSTOM_MAX,CAUTION} from "./modules.js";
import {COLOURS} from "./rule-format.js";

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
const hex=i=>(COLOURS[i]||COLOURS[3])[2];
const KIND=["hide","show","hl","beam","sell","hide"],ACT=["Hide","Show","Highlight","Beam","Sell","Salvage"];

/* the ground scene: item labels as they would lie there */
const SCENE=`<div class="lc-scene" aria-hidden="true"><span v-for="(l,i) in X.labels" :key="X.sig+i" class="lc-label" :class="'lc-'+l.kind" :style="{'--c':l.c,animationDelay:i*90+'ms'}">{{ l.text }}</span></div>`;

const TPL=`
<teleport to="#mdPage" :disabled="!page">
<div v-if="page||open" :class="page?'mx-inline':'mx-back'" data-mdui @mousedown.self="close">
 <div class="mx" :role="page?null:'dialog'" :aria-modal="page?null:'true'" aria-labelledby="mxT" tabindex="-1" ref="dlg" @keydown="onKey">
  <div class="mx-scroll">
   <header class="mx-hero">
    <div class="mx-intro"><h2 id="mxT" class="mx-title">Modules</h2><p>Ready-made rule packs. Pick one, adjust it, drop it into your filter.</p></div>
    <input class="field mx-q" type="search" ref="search" v-model="q" placeholder="Search: ring, gems, caster..." aria-label="Search">
    <button type="button" class="btn" id="mxSaveOpen" @click="openForm('save')">Save rules as module</button>
    <button type="button" class="btn" id="mxPasteOpen" @click="openForm('paste')">Paste a module</button>
    <button type="button" class="btn mx-x" v-if="!page" @click="close" aria-label="Close organizer (Escape)"><span v-html="icon('x')"></span><span>Close</span></button>
   </header>
   <p v-if="easy" class="callout mx-note">Quick Setup builds its own rules. Switch to Rule Editor to add modules. You can still browse, save and share modules. <button type="button" class="btn mx-torules" @click="toRules">Switch to Rule Editor</button></p>
   <div class="mx-cats" role="group" aria-label="Category">
    <button v-for="c in chips" :key="c.name" type="button" class="mx-cat" :style="{'--k':c.rgb}" :aria-pressed="group===c.name" @click="group=c.name"><span v-html="c.svg"></span><span>{{ c.name }}</span><b>{{ c.n }}</b></button>
   </div>
   <p v-if="!sections.length" class="hint">No module matches your search or filters.</p>
   <section v-for="s in sections" :key="s.name" class="mx-sec" :style="{'--k':s.rgb}">
    <h3 class="mx-h"><span v-html="s.svg"></span><span>{{ s.name }}</span></h3>
    <p v-if="s.name===mineName&&!s.items.length" class="hint">No own modules yet. Save rules of your filter or paste one.</p>
    <div class="mx-grid">
     <article v-for="X in s.items" :key="X.key" class="lc" :class="{in:X.added}" :data-md="X.key" @click="show(X.key,$event)">
      ${SCENE}
      <div class="lc-body">
       <h4 class="lc-name"><button type="button" class="lc-open" @click="show(X.key)">{{ X.name }}</button></h4>
       <p class="lc-desc">{{ X.desc }}</p>
       <div class="lc-foot"><span class="hint">{{ X.note }}</span>
        <button v-if="X.added" type="button" class="btn lc-done" @click.stop="toEditor">✓ In your filter</button>
        <button v-else type="button" class="btn gold lc-add" :disabled="easy" @click.stop="add(X.key)">+ Add</button>
       </div>
      </div>
     </article>
    </div>
   </section>
  </div>

  <footer class="mx-bar">
   <b>Your filter</b><span class="mx-meter" aria-hidden="true"><i :style="{width:Math.min(100,n/max*100)+'%'}"></i></span>
   <span class="mx-count" :class="{bad:n>max}">{{ n }} / {{ max }} rules</span>
   <span class="mx-msg" role="status" aria-live="polite" :class="{bad:bad}">{{ msg }}</span>
   <button type="button" class="btn mx-undo" v-if="canUndo" @click="undo">Undo</button>
   <button type="button" class="btn gold" @click="toEditor">{{ page ? 'Open Rule Editor' : 'Show my rules' }}</button>
  </footer>

  <template v-if="D">
   <div class="mx-shade" @click="shut"></div>
   <aside class="mx-drawer" ref="drawer" tabindex="-1" :style="{'--k':D.rgb}" :aria-label="D.name">
    <div v-for="X in [D]" :key="X.key">
     ${SCENE}
     <div class="mx-in">
      <div class="mx-line"><h3 class="lc-name">{{ D.name }}</h3><button type="button" class="btn mx-shut" @click="shut">Close</button></div>
      <p class="lc-desc">{{ D.desc }}</p>
      <div v-for="(o,i) in D.opts" :key="o[0]" class="mx-opt"><span class="lab">{{ o[0] }}</span>
       <div class="seg" role="group" :aria-label="o[0]"><button v-for="(v,j) in o[1]" :key="v" type="button" :aria-pressed="D.o[i]===j" @click="choose(i,j)">{{ v }}</button></div></div>
      <div class="mx-opt"><span class="lab">What it does</span>
       <ul class="mx-rules"><li v-for="(r,i) in D.rules" :key="i"><span>{{ r.name }}</span><b class="mx-act" :class="'lc-'+r.kind">{{ r.act }}</b></li></ul></div>
      <ul class="mx-checks">
       <li v-if="easy" class="hint warn">Rule Editor only.</li>
       <template v-else-if="!D.added">
        <li class="hint" v-if="D.ck.over" :class="'bad'">The filter would have {{ D.ck.total }} rules. The limit is {{ max }}. Delete {{ D.ck.total-max }} rules first.</li>
        <li v-for="t in D.notes" :key="t" class="hint">{{ t }}</li>
        <li v-for="s in D.ck.issues" :key="s.rule+s.code" class="hint bad">{{ s.text }}</li>
        <li v-if="D.ck.shadowed.length" class="hint warn">Part of this module would never be reached: rules above already catch it.</li>
        <li v-if="D.ck.shadows.length" class="hint warn">Some of your rules would never be reached after adding this.</li>
        <li v-if="D.ck.sell.length" class="hint warn">Contains Sell rules. You will be asked to confirm.</li>
       </template>
      </ul>
      <div class="mx-row">
       <button v-if="D.added" type="button" class="btn lc-done" @click="toEditor">✓ In your filter</button>
       <button v-else type="button" class="btn gold mx-add" :disabled="easy||D.ck.over||!!D.ck.issues.length||!D.rules.length" @click="add(D.key)">+ Add to filter</button>
       <button type="button" class="btn" @click="share">Share</button>
      </div>
      <div v-if="shareUrl" class="mx-edit">
       <input class="field" type="text" readonly :value="shareUrl" aria-label="Share link" data-mdurl="1">
       <div class="mx-row"><button type="button" class="btn" @click="copy(shareUrl,'Link copied.')">Copy link</button><button type="button" class="btn" @click="copy('[Oathfilter module]('+shareUrl+')','Discord link copied.')">Copy for Discord</button></div>
      </div>
      <template v-if="D.own">
       <div v-if="mode==='ren'" class="mx-edit">
        <input class="field" type="text" maxlength="40" v-model="edit.name" aria-label="Module name" @keydown.enter.prevent="saveEdit">
        <input class="field" type="text" maxlength="200" v-model="edit.desc" aria-label="Description" placeholder="Description (optional)">
        <input class="field" type="text" maxlength="30" v-model="edit.cat" aria-label="Category" placeholder="Category (optional)">
        <input class="field" type="text" v-model="edit.tags" aria-label="Tags, separated by commas" placeholder="Tags, separated by commas (optional)">
        <div class="mx-row"><button type="button" class="btn gold" @click="saveEdit">Save</button><button type="button" class="btn" @click="mode=''">Cancel</button></div>
       </div>
       <div v-else-if="mode==='del'" class="mx-row"><span class="hint">Delete this module?</span><button type="button" class="btn danger" @click="del">Delete</button><button type="button" class="btn" @click="mode=''">Cancel</button></div>
       <div v-else-if="mode==='rep'" class="mx-row"><span class="hint">Replace all {{ n }} rules of your filter?</span><button type="button" class="btn danger" @click="replace">Replace filter</button><button type="button" class="btn" @click="mode=''">Cancel</button></div>
       <div v-else class="mx-row mx-own">
        <button type="button" class="btn" @click="startEdit">Edit</button>
        <button type="button" class="btn" @click="askReplace">Replace filter</button>
        <button type="button" class="btn" @click="dup">Duplicate</button>
        <button type="button" class="btn" @click="copy(fileOf(),'Module copied. Paste it with Paste a module.')">Copy</button>
        <button type="button" class="btn danger" @click="mode='del'">Delete</button>
       </div>
      </template>
      <p class="hint" role="status" :class="{bad:bad}">{{ msg }}</p>
     </div>
    </div>
   </aside>
  </template>

  <div v-if="dlgKind" class="mx-modal" @mousedown.self="dlgKind=''">
   <div class="mx-box" role="dialog" :aria-label="dlgKind==='save'?'Save rules as module':'Paste a module'">
    <template v-if="dlgKind==='save'">
     <h3 class="lc-name">Save rules as module</h3>
     <p class="hint">Save rules of your filter ({{ n }} now) as a module.</p>
     <label class="lab" for="mdName">Name</label><input id="mdName" class="field" type="text" maxlength="40" v-model="form.name" placeholder="e.g. Hide junk" autocomplete="off" @keydown.enter.prevent="save(false)">
     <div class="mx-row">
      <label class="mx-f"><span class="lab">From rule</span><input id="mdFrom" class="field" type="number" min="1" inputmode="numeric" v-model="form.from"></label>
      <label class="mx-f"><span class="lab">To rule</span><input id="mdTo" class="field" type="number" min="1" inputmode="numeric" v-model="form.to"></label>
     </div>
     <label class="lab" for="mdDesc">Description (optional)</label><input id="mdDesc" class="field" type="text" maxlength="200" v-model="form.desc" autocomplete="off">
     <label class="lab" for="mdCatIn">Category (optional)</label><input id="mdCatIn" class="field" type="text" maxlength="30" v-model="form.cat" autocomplete="off">
     <label class="lab" for="mdTagIn">Tags (optional)</label><input id="mdTagIn" class="field" type="text" v-model="form.tags" placeholder="a, b, c" autocomplete="off">
     <div class="mx-row"><button type="button" class="btn gold" id="mdSave" @click="save(false)">Save module</button><button type="button" class="btn" id="mdAll" @click="save(true)">Save all rules</button><button type="button" class="btn" @click="dlgKind=''">Cancel</button></div>
    </template>
    <template v-else>
     <h3 class="lc-name">Paste a module</h3>
     <textarea id="mdImp" class="field" rows="4" v-model="imp" placeholder="Paste a copied module here" aria-label="Paste a copied module here"></textarea>
     <div class="mx-row"><button type="button" class="btn gold" id="mdImpGo" @click="doImport">Add Module</button><button type="button" class="btn" @click="dlgKind=''">Cancel</button></div>
    </template>
    <p class="hint" role="status" :class="{bad:bad}">{{ msg }}</p>
   </div>
  </div>
 </div>
</div>
</teleport>`;

export function mountModuleUi(Vue,ctx,el){
  const {createApp,ref,reactive,computed,watch,nextTick,onMounted,onUpdated}=Vue;
  let vmRef=null;
  const swapIcons=()=>{try{if(window.lucide&&document.querySelector("[data-mdui] i[data-lucide]"))window.lucide.createIcons();}catch(e){}};
  const app=createApp({
    template:TPL,
    setup(){
      const open=ref(false),page=ref(false),q=ref(""),group=ref("All"),msg=ref(""),bad=ref(false),sel=ref(""),mode=ref(""),shareUrl=ref(""),imp=ref(""),dlgKind=ref(""),tick=ref(0);
      const dlg=ref(null),drawer=ref(null),search=ref(null);
      const picks=reactive({}),undoSig=ref("");
      const form=reactive({name:"",from:"",to:"",desc:"",cat:"",tags:"",over:""}),edit=reactive({name:"",desc:"",cat:"",tags:""});
      let opener=null,cardOpener=null;
      onMounted(swapIcons);
      /* a button that is replaced while it has the focus would leave the overlay without keyboard control: give the focus back */
      onUpdated(()=>{swapIcons();if((open.value||sel.value)&&!dlgKind.value&&document.activeElement===document.body){const t=sel.value?drawer.value:dlg.value;if(t)t.focus({preventScroll:true});}});
      const say=(m,b)=>{msg.value=m;bad.value=!!b;};
      const icon=name=>ctx.icon?ctx.icon(name):"";
      const rulesNow=()=>ctx.F().rules;
      const n=computed(()=>{tick.value;return rulesNow().length;});
      const easy=computed(()=>{tick.value;return ctx.easy();});
      /* "in your filter" is read from the rules themselves (game code of each rule), so it stays right after undo, edits and a reload */
      const codeOf=r=>moduleCode([r]);
      const have=computed(()=>{tick.value;return new Set(rulesNow().filter(r=>r.on!==0).map(codeOf));});
      const sig=()=>rulesNow().map(r=>r.id).join();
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
      const hay=new Map();
      const cardHay=c=>{
        if(!hay.has(c.id)){
          const out=[c.name,c.desc,c.group];
          c.opts.forEach(([l,v],i)=>{out.push(l,...v);v.forEach((x,j)=>{out.push(rulesText(c.build(c.opts.map((y,k)=>k===i?j:0)).rules));});});
          if(!c.opts.length)out.push(rulesText(c.build([]).rules));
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

      /* ---- drawer ---- */
      const D=computed(()=>{
        tick.value;const key=sel.value;if(!key)return null;const m=moduleOf(key);if(!m)return null;
        const c=key[0]==="c"?CARDS.find(x=>x.id===key.slice(2)):null,item=c?cardItem(c):ownItem(m.own);
        const at=autoAt(rulesNow(),m.rules,m.pos);
        return {...item,key,own:m.own,rgb:LOOK[c?c.group:MINE][0],opts:c?c.opts:[],o:c?picksOf(c):[],notes:m.notes,
          rules:m.rules.map(r=>({name:r.name||ctx.describe(r),kind:KIND[r.action]||"show",act:sellKind(r)?"Sell":ACT[r.action]||"Show"})),
          ck:insertCheck(rulesNow(),m.rules,at,ctx.curId())};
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
        if(easy.value){say("Quick Setup builds its own rules. Switch to Rule Editor to add modules.",true);return;}
        const m=moduleOf(key);if(!m||!m.rules.length){say("This module could not be read.",true);return;}
        const at=autoAt(rulesNow(),m.rules,m.pos),ck=insertCheck(rulesNow(),m.rules,at,ctx.curId());
        if(ck.over){say("The filter would have "+ck.total+" rules. The limit is "+MAX_RULES+". Delete "+(ck.total-MAX_RULES)+" rules first.",true);return;}
        if(ck.issues.length){say(ck.issues[0].text,true);return;}
        if(ck.sell.length&&!(await ctx.caution(ck.sell.map(s=>s.kind))))return;
        if(!ctx.insert(m.rules,at,m.name))return;
        undoSig.value=sig();tick.value++;
        say(ck.shadowed.length||ck.shadows.length?"Added. Some rules are never reached: check the order in the Rule Editor.":"Added to your filter.",ck.shadowed.length||ck.shadows.length);
      };
      const undo=()=>{if(!canUndo.value)return;ctx.undo();undoSig.value="";tick.value++;say("Removed again.");};
      const toRules=()=>{ctx.toRules();tick.value++;say("");};
      const toEditor=()=>{sel.value="";reset();close();ctx.go("edit");};

      /* ---- own module management ---- */
      const own=()=>mine.value.find(x=>"m:"+x.id===sel.value);
      const askReplace=()=>{if(!n.value){replace();return;}mode.value="rep";};
      const replace=async()=>{
        const m=own(),r=m&&moduleOf(sel.value);if(!r||!r.rules.length){say("This module could not be read.",true);return;}
        const k=sellCaution(r.rules);if(k.length&&!(await ctx.caution(k.map(s=>s.kind))))return;
        ctx.replace(r.rules,m.name);mode.value="";tick.value++;say("Replaced your filter with “"+m.name+"”.");
      };
      const openForm=kind=>{dlgKind.value=kind;say("");form.over="";nextTick(()=>{const t=dlg.value&&dlg.value.querySelector(kind==="save"?"#mdName":"#mdImp");if(t)t.focus({preventScroll:true});});};
      const stored=()=>ctx.store.all().map(cleanModule).filter(Boolean);
      const save=all=>{
        const rs=rulesNow(),len=rs.length,name=clip(form.name.trim(),40);
        if(!name){say("Give the module a name first.",true);return;}
        if(!len){say("There are no rules to save.",true);return;}
        let a=parseInt(form.from,10),b=parseInt(form.to,10);
        if(all){a=1;b=len;}else{const cur=rs.findIndex(r=>r.id===ctx.curId())+1;if(!a)a=cur;if(!b)b=a;}
        if(!(a>=1)||b<a||b>len){say("Choose rule numbers from 1 to "+len+", with “From” not above “To”.",true);return;}
        const list=stored(),i=list.findIndex(x=>x.name.toLowerCase()===name.toLowerCase());
        if(i>=0&&form.over!==name.toLowerCase()){form.over=name.toLowerCase();say("“"+list[i].name+"” already exists. Save again to overwrite it.");return;}
        if(i<0&&list.length>=CUSTOM_MAX){say("You can keep up to "+CUSTOM_MAX+" modules. Delete one first.",true);return;}
        const part=rs.slice(a-1,b),old=i>=0?list[i]:null;
        const rec=cleanModule({id:old?old.id:"m"+Date.now().toString(36)+uid().slice(0,3),name:old?old.name:name,c:encode({preset:"-1",rules:part}),n:part.map(r=>r.name||""),t:Date.now(),desc:form.desc.trim()||(old&&old.desc)||"",cat:form.cat.trim()||(old&&old.cat)||"",tags:form.tags.trim()?cleanTags(form.tags):(old&&old.tags)||[]});
        if(old)list[i]=rec;else list.unshift(rec);
        if(!ctx.store.put(list)){say(ctx.storageMsg,true);return;}
        form.name=form.from=form.to=form.desc=form.cat=form.tags=form.over="";dlgKind.value="";tick.value++;
        say((old?"Updated “":"Saved “")+rec.name+"” ("+part.length+(part.length===1?" rule).":" rules)."));
      };
      const startEdit=()=>{const m=own();if(!m)return;edit.name=m.name;edit.desc=m.desc||"";edit.cat=m.cat||"";edit.tags=(m.tags||[]).join(", ");mode.value="ren";};
      const saveEdit=()=>{
        const m=own(),nn=clip(edit.name.trim(),40);if(!m)return;if(!nn){say("Give the module a name.",true);return;}
        const list=stored();
        if(list.some(y=>y.id!==m.id&&y.name.toLowerCase()===nn.toLowerCase())){say("Another module is already called “"+nn+"”.",true);return;}
        const x=list.find(y=>y.id===m.id);if(!x)return;x.name=nn;x.desc=edit.desc.trim().slice(0,200);x.cat=edit.cat.trim().slice(0,30);
        const tg=cleanTags(edit.tags);if(tg.length)x.tags=tg;else delete x.tags;
        if(!x.desc)delete x.desc;if(!x.cat)delete x.cat;
        if(!ctx.store.put(list)){say(ctx.storageMsg,true);return;}mode.value="";tick.value++;say("Saved.");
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
      return {open,page,q,group,msg,bad,sel,mode,shareUrl,imp,dlgKind,form,edit,dlg,drawer,search,mineName:MINE,max:MAX_RULES,n,easy,canUndo,chips,sections,D,icon,
        show,shut,choose,add,undo,toEditor,toRules,askReplace,replace,openForm,save,startEdit,saveEdit,del,dup,fileOf,copy,share,doImport,close,onKey};
    }
  });
  app.mount(el);
  return {open:()=>vmRef.open(),close:()=>vmRef.close(),setPage:on=>vmRef.setPage(on),refresh:()=>vmRef.refresh(),isOpen:()=>vmRef.isOpen()};
}
/* confirm dialog for Sell rules: returns a promise that resolves true only when the user confirms. It layers above the organizer (z-index 120). */
export function mountCaution(Vue,el){
  const {createApp,ref,nextTick}=Vue;
  const state=ref(null),ok=ref(false);
  const app=createApp({
    template:`<div v-if="s" class="mdm-caut" @keydown.stop="key" role="presentation">
      <div class="sub grid gap-3 max-w-md w-full" role="alertdialog" aria-modal="true" aria-labelledby="cautT" aria-describedby="cautD" ref="box" tabindex="-1" style="background:var(--bg-panel,#161b22);display:grid;gap:12px;max-width:28rem;width:100%">
        <h3 id="cautT" class="subtitle m-0">Caution: Sell</h3>
        <div id="cautD" style="display:grid;gap:8px"><p class="u-margin-0">{{ base }}</p><p v-for="t in s.texts" :key="t" class="hint u-margin-0">{{ t }}</p><p class="hint u-margin-0"><b>In the game:</b> Sell hides the item like Hide and turns gear into gold. Dwarven Runes give no gold.</p></div>
        <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" v-model="ok" ref="chk"> <span>I understand that matching items are sold.</span></label>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end"><button type="button" class="btn" @click="no">Cancel</button><button type="button" class="btn danger" :disabled="!ok" @click="yes">Use Sell</button></div>
      </div></div>`,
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
  app.mount(el);
  return kinds=>new Promise(res=>{ok.value=false;state.value={texts:kinds.map(k=>CAUTION[k]).filter(Boolean),res,back:document.activeElement};nextTick(()=>{const t=el.querySelector("[role=alertdialog]");if(t)t.focus({preventScroll:true});});});
}
