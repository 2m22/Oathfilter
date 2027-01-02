/* Quick Search: a centred palette (Ctrl+K, or the search bars on START and in the header) to jump to a page, an action, a Guide topic, a rule, a preset, an affix, a base or a red.
   No filter logic here: app.js passes the entries (items) and optional catalog data (catalog), and does the action (go). Entries are built lazily when the palette opens.
   Integration contract for Task C2 (without touching app.js / index.html / lang/*.json yet):
   - Existing exports (QS_KEYS, SEARCH_ICON, searchBar, mountQuickSearch) stay backwards-compatible.
   - QS_EXTRA_KEYS lists the new English ui3 keys to add to lang/*.json (all except th) before moving them into QS_KEYS.
   - catalog (optional): {data:{lines,bases,reds}, lineHay, redLab, presets} or () => same; builds k="affix:<id>", "base:<id>", "red:<id>", "preset:<index>".
   - Tab key is no longer prevented so keyboard navigation can leave/move through the dialog naturally. */
export const QS_KEYS=["Quick Search","Search pages, rules and Guide topics","No results.","Pages","Actions","Guide topics","Rules","Up and down to choose, Enter to open, Esc to close"];
export const QS_EXTRA_KEYS=["Presets","Affixes","Bases","Reds","Search pages, rules, Guide topics, affixes, bases, reds and presets"];
export const QS_CATEGORIES=["Pages","Actions","Guide topics","Rules","Presets","Affixes","Bases","Reds"];
export const SEARCH_ICON='<svg class="qs-ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>';
/* the search bar button used on START and in the header */
export const searchBar=cls=>`<button type="button" class="qsbar ${cls||""}" data-qs aria-haspopup="dialog" aria-keyshortcuts="Control+K">${SEARCH_ICON}<span class="qs-lab">Quick Search</span><kbd>Ctrl K</kbd></button>`;

const MAX=14;
const COLL=new Intl.Collator("en",{numeric:true,sensitivity:"base"});
const sortKey=t=>String(t||"").replace(/^(?:[^A-Za-z]|\b[XYZW]\b)+/,"").replace(/^The\s+/i,"");
const byTitle=(a,b)=>COLL.compare(sortKey(a.t),sortKey(b.t))||COLL.compare(String(a.t),String(b.t))||COLL.compare(String(a.k),String(b.k));

/**
 * Build Quick Search items for Presets, Affixes, Bases and Reds from catalog data.
 * Each category is sorted alphabetically by readable title.
 * @param {object} [src]
 * @param {{lines?:Array<[string,string]>,bases?:Array<[string,string]>,reds?:Array<[string,string]>}} [src.data]
 * @param {Record<string,string>} [src.lineHay]
 * @param {Record<string,string>} [src.redLab]
 * @param {Array<{label:string,desc?:string}>} [src.presets]
 * @param {{presets?:string,affixes?:string,bases?:string,reds?:string}} [src.labels]
 * @returns {Array<{g:string,t:string,k:string,x:string,s?:string}>}
 */
export function buildCatalogItems(src={}){
  const data=src.data||{},lineHay=src.lineHay||{},redLab=src.redLab||{},labels=src.labels||{};
  const gPresets=labels.presets||"Presets",gAff=labels.affixes||"Affixes",gBase=labels.bases||"Bases",gRed=labels.reds||"Reds";
  const presets=Array.isArray(src.presets)?src.presets.map((p,i)=>({
    g:gPresets,t:String(p&&p.label||""),k:"preset:"+i,x:String((p&&p.label||"")+" "+(p&&p.desc||"")),s:p&&p.desc?String(p.desc):""
  })).filter(x=>x.t).sort(byTitle):[];
  const affixes=Array.isArray(data.lines)?data.lines.map(([text,id])=>({
    g:gAff,t:String(text||""),k:"affix:"+id,x:String(lineHay[id]||((text||"")+" "+id)),s:String(id||"")
  })).filter(x=>x.t&&x.s).sort(byTitle):[];
  const bases=Array.isArray(data.bases)?data.bases.map(([id,name])=>({
    g:gBase,t:String(name||""),k:"base:"+id,x:String((name||"")+" "+id),s:String(id||"")
  })).filter(x=>x.t&&x.s).sort(byTitle):[];
  const reds=Array.isArray(data.reds)?data.reds.map(([id,name])=>{
    const t=String(redLab[id]||name||"");
    return{g:gRed,t,k:"red:"+id,x:String((name||"")+" "+t+" "+id),s:String(id||"")};
  }).filter(x=>x.t&&x.s).sort(byTitle):[];
  return [...presets,...affixes,...bases,...reds];
}

const scoreItem=(item,q,tokens)=>{
  const tl=String(item.t||"").toLowerCase(),hay=(tl+" "+String(item.x||"")+" "+String(item.s||"")).toLowerCase();
  if(!tokens.every(tok=>hay.includes(tok)))return -1;
  if(tl===q)return 0;
  if(tl.startsWith(q))return 1;
  if(tl.includes(q))return 2;
  if(tokens.every(tok=>tl.includes(tok)))return 3;
  return 4;
};

/**
 * Filter, rank and deduplicate Quick Search entries for a query.
 * Empty queries keep original order up to max. Non-empty queries match all whitespace-separated tokens,
 * rank exact/prefix/title hits before extra-text hits, keep groups ordered by QS_CATEGORIES (then first seen),
 * and sort items within a group by match rank and alphabetically.
 * @param {Array<{g:string,t:string,k:string,x?:string,s?:string}>} all
 * @param {string} query
 * @param {{max?:number,groups?:string[]}} [opts]
 * @returns {Array<{g:string,t:string,k:string,x?:string,s?:string}>}
 */
export function filterQuickSearch(all,query,opts={}){
  const max=Number.isFinite(opts.max)&&opts.max>0?Math.floor(opts.max):MAX;
  const allow=Array.isArray(opts.groups)&&opts.groups.length?new Set(opts.groups):null;
  const seen=new Set(),list=[];
  for(const item of (all||[])){
    if(!item||seen.has(item.k))continue;
    if(allow&&!allow.has(item.g))continue;
    seen.add(item.k);list.push(item);
  }
  const q=String(query||"").trim().toLowerCase();
  if(!q)return list.slice(0,max);
  const tokens=q.split(/\s+/).filter(Boolean);
  const groupRank=new Map(QS_CATEGORIES.map((g,i)=>[g,i]));
  const scored=[];
  list.forEach((item,idx)=>{
    const r=scoreItem(item,q,tokens);
    if(r>=0)scored.push({item,r,idx,gr:groupRank.has(item.g)?groupRank.get(item.g):QS_CATEGORIES.length});
  });
  scored.sort((a,b)=>a.r-b.r||a.gr-b.gr||byTitle(a.item,b.item)||a.idx-b.idx);
  const top=scored.slice(0,max);
  /* regroup the top matches so group headers never repeat */
  top.sort((a,b)=>a.gr-b.gr||(a.gr===QS_CATEGORIES.length?COLL.compare(String(a.item.g),String(b.item.g)):0)||a.r-b.r||byTitle(a.item,b.item)||a.idx-b.idx);
  return top.map(x=>x.item);
}

/**
 * Mount the Quick Search dialog on a host element.
 * @param {HTMLElement} host
 * @param {object} cfg
 * @param {()=>Array<{g:string,t:string,k:string,x?:string,s?:string}>} cfg.items
 * @param {(key:string)=>void} cfg.go
 * @param {(s:string)=>string} cfg.esc
 * @param {object|(()=>object)} [cfg.catalog] optional catalog source for buildCatalogItems()
 * @param {number} [cfg.max] optional maximum visible results (default 14)
 * @param {string} [cfg.placeholder] optional input placeholder
 * @returns {{open:()=>void,close:()=>void}}
 */
export function mountQuickSearch(host,{items,go,esc,catalog,max=MAX,placeholder="Search pages, rules and Guide topics"}){
  host.innerHTML=`<div class="qs-back" hidden><div class="qs-box" role="dialog" aria-modal="true" aria-label="Quick Search">
    <div class="qs-in">${SEARCH_ICON}<input type="search" class="qs-input" placeholder="${esc(placeholder)}" aria-label="Quick Search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="qsList"></div>
    <ul class="qs-list" id="qsList" role="listbox"></ul><p class="qs-foot">Up and down to choose, Enter to open, Esc to close</p></div></div>`;
  const back=host.firstElementChild,inp=back.querySelector("input"),list=back.querySelector("ul");
  let rows=[],sel=0,opener=null;
  const collect=()=>{
    const base=typeof items==="function"?items():[];
    if(!catalog)return base;
    const src=typeof catalog==="function"?catalog():catalog;
    return src?base.concat(buildCatalogItems(src)):base;
  };
  const draw=()=>{
    rows=filterQuickSearch(collect(),inp.value,{max});
    sel=Math.min(sel,Math.max(0,rows.length-1));
    let g="",h="";
    rows.forEach((x,i)=>{if(x.g!==g){g=x.g;h+=`<li class="qs-grp" role="presentation">${esc(g)}</li>`;}
      h+=`<li role="option" id="qso${i}" class="qs-item${i===sel?" on":""}" data-i="${i}" aria-selected="${i===sel}"><span class="qs-t">${esc(x.t)}</span>${x.s&&!/^(affix|base|red):/.test(x.k)?`<small>${esc(x.s)}</small>`:""}</li>`;});
    list.innerHTML=h||`<li class="qs-none" role="presentation">No results.</li>`;
    inp.setAttribute("aria-activedescendant",rows.length?"qso"+sel:"");
  };
  const mark=()=>{list.querySelectorAll(".qs-item").forEach((e,i)=>{e.classList.toggle("on",i===sel);e.setAttribute("aria-selected",String(i===sel));if(i===sel)e.scrollIntoView({block:"nearest"});});inp.setAttribute("aria-activedescendant","qso"+sel);};
  const close=()=>{if(back.hidden)return;back.hidden=true;document.body.classList.remove("qs-open");if(opener&&opener.isConnected)opener.focus({preventScroll:true});opener=null;};
  const open=()=>{opener=document.activeElement&&document.activeElement!==document.body?document.activeElement:null;inp.value="";sel=0;draw();back.hidden=false;document.body.classList.add("qs-open");inp.focus();};
  const pick=i=>{const x=rows[i];if(!x)return;close();go(x.k);};
  inp.addEventListener("input",()=>{sel=0;draw();});
  back.addEventListener("keydown",e=>{
    if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();close();}
    else if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(rows.length){sel=(sel+(e.key==="ArrowDown"?1:rows.length-1))%rows.length;mark();}}
    else if(e.key==="Enter"){e.preventDefault();pick(sel);}
    else if(e.key==="Tab")close(); /* focus goes back to the opener, then Tab moves on from there */
  });
  list.addEventListener("click",e=>{const li=e.target.closest(".qs-item");if(li)pick(+li.dataset.i);});
  list.addEventListener("mousemove",e=>{const li=e.target.closest(".qs-item");if(li&&+li.dataset.i!==sel){sel=+li.dataset.i;mark();}});
  back.addEventListener("mousedown",e=>{if(e.target===back)close();});
  document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-qs]"))open();});
  document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==="k"){e.preventDefault();if(!back.hidden)close();else if(!blocked())open();}},true);
  /* another window is open: the search would open behind it and swallow the typing */
  const blocked=()=>[...document.querySelectorAll('dialog[open],[aria-modal="true"],.mx-drawer,.mx-modal')].some(x=>!back.contains(x)&&x.getClientRects().length>0);
  return{open,close};
}
