/* The Vue templates of the page. The browser never compiles them (that would need 'unsafe-eval' in the CSP):
   after a change here run  node tools/compile-templates.mjs  and commit js/templates.js with it.
   moduleView: js/module-ui.js. cautionView: js/caution-ui.js. checkView: js/check-ui.js. */

/* the ground scene: item labels as they would lie there */
const SCENE=`<div class="lc-scene" aria-hidden="true"><span v-for="(l,i) in X.labels" :key="X.sig+i" class="lc-label" :class="'lc-'+l.kind" :style="{'--c':l.c,animationDelay:i*90+'ms'}">{{ l.text }}</span></div>`;

const moduleView=`
<teleport to="#mdPage" :disabled="!page">
<div v-if="page||open" :class="page?'mx-inline':'mx-back'" data-mdui @mousedown.self="close">
 <div class="mx" :role="page?null:'dialog'" :aria-modal="page?null:'true'" aria-labelledby="mxT" tabindex="-1" ref="dlg" @keydown="onKey">
  <div class="mx-scroll">
   <header class="mx-hero">
    <div class="mx-intro"><h2 id="mxT" class="mx-title">Modules</h2><p>Ready-made rule packs. Pick one, adjust it, drop it into your filter.</p></div>
    <input class="field mx-q" type="search" ref="search" v-model="q" placeholder="Search: ring, gems, caster..." aria-label="Search">
    <button type="button" class="btn gold" id="mxBuild" @click="workshop('')">Build a module</button>
    <button type="button" class="btn" v-if="hasDraft" @click="workshop(null)">Continue draft</button>
    <button type="button" class="btn" id="mxSaveOpen" @click="openForm('save')">Save rules as module</button>
    <button type="button" class="btn" id="mxPasteOpen" @click="openForm('paste')">Paste a module</button>
    <button type="button" class="btn mx-x" v-if="!page" @click="close" aria-label="Close organizer (Escape)"><span v-html="icon('x')"></span><span>Close</span></button>
   </header>
   
   <div class="mx-cats" role="group" aria-label="Category">
    <button v-for="c in chips" :key="c.name" type="button" class="mx-cat" :style="{'--k':c.rgb}" :aria-pressed="group===c.name" @click="group=c.name"><span v-html="c.svg"></span><span>{{ c.name }}</span><b>{{ c.n }}</b></button>
   </div>
   <div v-show="group===comName" ref="comHost" class="mx-com"></div>
    <p v-if="!sections.length&&group!==comName" class="hint">No module matches your search or filters.</p>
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
        <button v-else type="button" class="btn gold lc-add" @click.stop="show(X.key)">Customize</button>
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
      <template v-for="(o,i) in D.opts" :key="o[0]"><div v-if="D.shown[i]" class="mx-opt"><span class="lab">{{ o[0] }} <small v-if="o[2]" class="hint">pick one or more</small></span>
       <template v-if="o[2]==='affix'"><input class="field mx-aq" type="search" v-model="aq" placeholder="Search all affixes..." aria-label="Search all affixes...">
        <div class="seg" role="group" :aria-label="o[0]"><button v-for="t in D.affix[i].list" :key="t" type="button" :aria-pressed="D.affix[i].got.includes(t)" @click="pickAffix(i,t)">{{ t }}</button></div></template>
       <div v-else class="seg" role="group" :aria-label="o[0]"><button v-for="(v,j) in o[1]" :key="v" type="button" :aria-pressed="[D.o[i]].flat().includes(j)" @click="choose(i,j)">{{ v }}</button></div></div></template>
      <div class="mx-opt"><span class="lab">What it does</span>
       <ul class="mx-rules"><li v-for="(r,i) in D.rules" :key="i"><span>{{ r.name }}<small v-if="r.aff" class="hint"> · {{ r.aff }}</small></span><b class="mx-act" :class="'lc-'+r.kind">{{ r.act }}</b></li></ul></div>
      <ul class="mx-checks">
       <template v-if="!D.added">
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
       <button v-else type="button" class="btn gold mx-add" :disabled="D.ck.over||!!D.ck.issues.length||!D.rules.length" @click="add(D.key)">+ Add to filter</button>
       <button type="button" class="btn" @click="share">Share</button>
      </div>
      <div v-if="shareUrl" class="mx-edit">
       <input class="field" type="text" readonly :value="shareUrl" aria-label="Share link" data-mdurl="1">
       <div class="mx-row"><button type="button" class="btn" @click="copy(shareUrl,'Link copied.')">Copy link</button><button type="button" class="btn" @click="copy('[Oathfilter module]('+shareUrl+')','Discord link copied.')">Copy for Discord</button></div>
      </div>
      <template v-if="D.own">
       <div v-if="mode==='del'" class="mx-row"><span class="hint">Delete this module?</span><button type="button" class="btn danger" @click="del">Delete</button><button type="button" class="btn" @click="mode=''">Cancel</button></div>
       <div v-else-if="mode==='rep'" class="mx-row"><span class="hint">Replace all {{ n }} rules of your filter?</span><button type="button" class="btn danger" @click="replace">Replace filter</button><button type="button" class="btn" @click="mode=''">Cancel</button></div>
       <div v-else class="mx-row mx-own">
        <button type="button" class="btn" @click="workshop(D.own.id)">Edit</button>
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
     <span class="lab">Rules in this module</span>
     <div class="ws-pick" id="mdPick"><label v-for="x in picklist" :key="x.id"><input type="checkbox" :value="x.id" v-model="form.sel"> <span>{{ x.text }}</span></label></div>
     <label class="lab" for="mdDesc">Description (optional)</label><input id="mdDesc" class="field" type="text" maxlength="200" v-model="form.desc" autocomplete="off">
     <label class="lab" for="mdCatIn">Category (optional)</label><input id="mdCatIn" class="field" type="text" maxlength="30" v-model="form.cat" autocomplete="off">
     <label class="lab" for="mdTagIn">Tags (optional)</label><input id="mdTagIn" class="field" type="text" v-model="form.tags" placeholder="a, b, c" autocomplete="off">
     <div class="mx-row"><button type="button" class="btn gold" id="mdSave" @click="save(false)">Save selected</button><button type="button" class="btn" id="mdAll" @click="save(true)">Save all rules</button><button type="button" class="btn" @click="dlgKind=''">Cancel</button></div>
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

/* confirm dialog for Sell rules */
const cautionView=`<div v-if="s" class="mdm-caut" @keydown.stop="key" role="presentation">
      <div class="sub grid gap-3 max-w-md w-full" role="alertdialog" aria-modal="true" aria-labelledby="cautT" aria-describedby="cautD" ref="box" tabindex="-1" style="background:var(--bg-panel,#161b22);display:grid;gap:12px;max-width:28rem;width:100%">
        <h3 id="cautT" class="subtitle m-0">Caution: Sell</h3>
        <div id="cautD" style="display:grid;gap:8px"><p class="u-margin-0">{{ base }}</p><p v-for="t in s.texts" :key="t" class="hint u-margin-0">{{ t }}</p><p class="hint u-margin-0"><b>In the game:</b> Sell hides the item like Hide and turns gear into gold. Dwarven Runes give no gold.</p></div>
        <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" v-model="ok" ref="chk"> <span>I understand that matching items are sold.</span></label>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end"><button type="button" class="btn" @click="no">Cancel</button><button type="button" class="btn danger" :disabled="!ok" @click="yes">Use Sell</button></div>
      </div></div>`;

const checkView=`
<div v-if="open" class="mdm-back" data-chkui @mousedown.self="close">
 <div class="mdm chk-dlg" role="dialog" aria-modal="true" aria-labelledby="chkT" aria-describedby="chkS" tabindex="-1" ref="dlg" @keydown="onKey">
  <header class="mdm-head">
   <h2 id="chkT" class="mdm-title">Rule check</h2>
   <span id="chkS" class="chk-status" :class="errors?'bad':warns?'warn':'ok'" role="status" aria-live="polite">{{ status }}</span>
   <button type="button" class="btn mdm-x" @click="close" aria-label="Close rule check (Escape)"><span v-html="icon('x')"></span><span>Close</span></button>
  </header>
  <p v-if="easy" class="callout mdm-note">Quick Setup builds its own rules. The check looks at your Rule Editor rules ({{ count }}).</p>
  <p class="hint chk-intro">{{ intro }}</p>
  <p v-if="gone" class="callout mdm-note">{{ "Rules that use affixes, bases or uniques the game no longer has: "+gone }}</p>
  <ol class="chk-list" v-if="issues.length">
   <li v-for="(x,k) in issues" :key="k" class="chk-card" :class="x.sev">
    <div class="chk-top"><span class="chk-kind">{{ kindOf(x) }}</span>
     <span v-if="x.a>=0" class="chk-rule">Rule #{{ x.a+1 }} <span class="chk-name">{{ desc(x.a) }}</span></span>
     <span v-if="x.b>=0" class="chk-rule chk-rb">Rule #{{ x.b+1 }} <span class="chk-name">{{ desc(x.b) }}</span></span></div>
    <p class="chk-why">{{ x.why }}</p>
    <div class="chk-acts">
     <button v-if="x.a>=0" type="button" class="btn" @click="jump(x.a)">Jump to rule #{{ x.a+1 }}</button>
     <button v-if="x.b>=0" type="button" class="btn" @click="jump(x.b)">Jump to rule #{{ x.b+1 }}</button>
     <button v-if="x.fix&&!easy" type="button" class="btn gold" @click="fix(x)">{{ fixLabel(x) }}</button>
    </div>
   </li>
  </ol>
  <p v-else class="chk-none">No conflicts found. The filter is valid.</p>
  <details class="chk-new" v-if="news.groups.length">
   <summary>{{ "New in patch "+news.patch }}</summary>
   <div v-for="g in news.groups" :key="g[0]"><h3><span>{{ g[0] }}</span> <span data-noi18n>({{ g[1].length }})</span></h3><p class="hint" data-noi18n>{{ g[1].join(" · ") }}</p></div>
  </details>
 </div>
</div>`;

export const TEMPLATES={moduleView,cautionView,checkView};
