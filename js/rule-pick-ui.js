/* Pick lists of the rule editor: bases, affixes, reds, saved lists. */
import {redInType,baseInType,baseLines,lineFit,MAXL,AFF,ALPHA,BASED,BASEN,BASES,COND_LINE,DATA,LANG,LINED,LINEN,LINE_HAY,LINE_IDS,LX,REDD,REDN,SPECIAL,UNIQUES,VAR_IDS,dl,mlist,mval} from "./filter-engine.js";
import {validLists} from "./backup.js";
import {li,$} from "./dom.js";
import {esc} from "./texts.js";
import {S,curRule} from "./page-state.js";

const msel=(id,key,val,opts)=>{const has=opts.some(o=>String(o[0])===String(val));return `<div class="selwrap${val===""||String(val)==="0"?"":" chg"}"><select id="${id}" ${key}>${opts.map(o=>`<option value="${o[0]}" ${String(o[0])===String(val)?"selected":""}>${esc(o[1])}</option>`).join("")}${has?"":`<option value="${esc(val)}" selected>value ${esc(val)}</option>`}</select></div>`;};
/* "local" lines roll on the weapon itself; the Attack-Damage variants roll on gloves, quivers, rings, amulets and boots. The picker says so (label suffix and a "?"), the code and the names in rules do not change. */
const LOCAL_LINE=id=>/(_added_local|^phys_inc_local)$/.test(id);
const ATTACK_LINE=id=>/^attack_added_(phys|fire|cold|lightning)$/.test(id);
const lineExtra=id=>LOCAL_LINE(id)?" (local)":"";
const lineWhere=id=>{if(LOCAL_LINE(id))return "Local: rolls on the weapon itself, e.g. on a bow (not on quivers).";if(ATTACK_LINE(id)){const a=AFF.find(x=>x.id===id);const w=a?a.tags.filter(t=>/^(Gloves|Quiver|Ring|Amulet|Boots)$/.test(t)).map(t=>t.toLowerCase()+(t==="Boots"?"":"s")).join(", "):"gloves, quivers, rings, amulets";return "Applies to "+w+" (e.g. quivers for bows), not to the weapon itself.";}return "";};
const PK={b:{title:"Base",list:()=>DATA.bases,name:BASEN,disp:BASED,ph:"Type a base name"},a:{title:"Named affix",list:()=>DATA.lines.map(x=>[x[1],x[0]]),name:LINEN,disp:LINED,ph:"Type an affix, like life or fire"},na:{title:"Not these affixes",list:()=>DATA.lines.map(x=>[x[1],x[0]]),name:LINEN,disp:LINED,ph:"Type an affix that must NOT be on the item"},rn:{title:"Named red",list:()=>DATA.reds,name:REDN,disp:REDD,ph:"Type a red name"}};
/* what the sample drops can produce: other bases and reds still go into the code, but the drop test never shows them */
const SAMPLE={b:new Set(BASES.map(b=>b.id).concat(VAR_IDS,SPECIAL.map(b=>b.id),["dwarven_rune"])),rn:new Set(UNIQUES.map(u=>u.id))};
/* saved pick lists: only in this browser, not part of the filter code; applying one copies its ids into the rule (max 12 lines, 12 bases, 12 reds) */
const PL={load(){try{const raw=JSON.parse(localStorage.getItem("oathfilter-lists")||"{}");if(!raw||typeof raw!=="object"||Array.isArray(raw))return {};const out={};for(const [k,v] of Object.entries(raw)){if(!Array.isArray(v))continue;out[k]=v.filter(x=>x&&typeof x==="object"&&typeof x.n==="string"&&Array.isArray(x.ids)&&x.ids.every(id=>typeof id==="string"));}return out;}catch(e){return {};}},save(o){try{localStorage.setItem("oathfilter-lists",JSON.stringify(o));}catch(e){}},
  /* once at the start: lists that cannot be read are left out by load() and would be gone with the next save, so their text is kept first. true: something was unreadable */
  salvage(){let raw=null,v;try{raw=localStorage.getItem("oathfilter-lists");}catch(e){}if(!raw)return false;try{v=JSON.parse(raw);}catch(e){}
    if(validLists(v))return false;try{localStorage.setItem("oathfilter-lists-unreadable",raw);this.save(this.load());}catch(e){} /* no room for the copy: nothing is changed */return true;}};
/* Patch 87: "Any of them / All of them / Any N of them" for named lines; "In this list / None of these" for bases and reds (nb, nr). nb/nr cannot be combined with All or Any N (game rule). */
function anyAllHTML(r){
  const all=mval(r,"all")==="1",an=+mval(r,"an")||0,n=mlist(r,"a").length,mode=all?"all":an?"an":"any";
  return `<div class="seg sm" role="group" aria-label="Named affixes: any, all or any N"><button type="button" data-allm="" aria-pressed="${mode==="any"}">Any of them</button><button type="button" data-allm="1" aria-pressed="${mode==="all"}">All of them</button><button type="button" data-allm="n" aria-pressed="${mode==="an"}" ${n<3&&mode!=="an"?'disabled title="Needs at least 3 named affixes"':'title="Any N of the named affixes, for example any 2 of 5"'}>Any N</button></div>${mode==="an"?msel("m-an","data-m=\"an\" aria-label=\"How many of the named affixes\"",String(an),[2,3,4,5].filter(x=>x<Math.max(n,an+1)).map(x=>[x,"Any "+x+" of them"])):""}${mval(r,"nb")==="1"||mval(r,"nr")==="1"?'<small class="hint">Not available together with “None of these” bases or reds.</small>':""}`;
}
function invHTML(r,k){
  const key=k==="b"?"nb":"nr",on=mval(r,key)==="1",blocked=!!(mval(r,"all")==="1"||mval(r,"an"));
  return `<div class="seg sm" role="group" aria-label="${k==="b"?"Bases":"Reds"}: in this list or none of these"><button type="button" data-invm="${key},0" aria-pressed="${!on}">One of these</button><button type="button" data-invm="${key},1" aria-pressed="${on}" ${blocked?'disabled title="Not available together with All of them or Any N"':""}>None of these</button></div>`;
}
function pickHTML(r,k){
  const P=PK[k],ids=mlist(r,k),lists=(PL.load()[k]||[]);
  return `<div class="pk" data-pkbox="${k}"><div class="pkhead"><label class="lab" for="pk-${k}">${P.title} · ${ids.length} of ${MAXL[k]} picked</label>${k==="a"?anyAllHTML(r):k==="b"||k==="rn"?invHTML(r,k):""}${ids.length?`<button type="button" class="lnk" data-pclr="${k}">Clear</button>`:""}${k==="a"||k==="na"||k==="rn"?`<div class="pkfitrow" id="pkfit-${k}">${fitHTML(r,k)}</div>`:""}</div>
   <div class="chosen">${ids.slice().sort((x,y)=>ALPHA([0,P.disp[x]||x],[0,P.disp[y]||y])).map(id=>`<span class="b more" title="${esc(P.disp[id]||id)}"><span class="bt">${esc((P.disp[id]||id)+((k==="a"||k==="na")?lineExtra(id):""))}${(k==="a"||k==="na")&&ATTACK_LINE(id)?`<span class="qm" title="${esc(lineWhere(id))}" aria-label="${esc(lineWhere(id))}">?</span>`:""}</span><button type="button" data-prm="${k},${esc(id)}" aria-label="Remove ${esc(P.name[id]||id)}">${li("x")}</button></span>`).join("")}</div>
   <div class="plrow"><select id="pls-${k}" data-pls="${k}" aria-label="Saved ${P.title.toLowerCase()} lists"><option value="">Saved lists${lists.length?"":" (none yet)"}</option>${lists.map((l,i)=>[i,l.n,l]).sort(ALPHA).map(([i,n,l])=>`<option value="${i}">${esc(n)} · ${l.ids.length}</option>`).join("")}</select><button type="button" class="btn" data-plsave="${k}" ${ids.length?"":"disabled"}>${li("save")}Save as list</button><button type="button" class="btn" data-pldel="${k}" ${lists.length?"":"disabled"}>${li("trash")}Delete list</button></div>
   <input class="field" id="pk-${k}" data-pk="${k}" type="search" placeholder="${P.ph}" value="${esc(S.pk[k])}" autocomplete="off">
   <div class="pklist" id="pl-${k}"></div></div>`;
}
/* named lines: show all mods, or only those that can roll on the rule's item type, or only those found nowhere else (needs a specific item type) */
function fitHTML(r,k){
  if(k==="rn")return mlist(r,"b").length?`<label class="pkchk"><input class="sw sm" type="checkbox" data-pkbase="rn" ${S.redBase?"checked":""}><span>Only reds on the picked bases</span></label>`:"";
  const lf=lineFit(r.type,S.sc,mval(r,"d")),bl=baseLines(mlist(r,"b"));let h="";
  if(r.type===9)h+=`<label class="lab" for="pkscope-${k}">Item kind</label><div class="selwrap"><select id="pkscope-${k}" data-pkscope="${k}">${[["","Shields, foci & quivers"],["shield","Shields only"],["tome","Foci only"],["quiver","Quivers only"]].map(([v,n])=>`<option value="${v}" ${S.sc===v?"selected":""}>${n}</option>`).join("")}</select></div>`;
  if(lf)h+=`<label class="lab" for="pkfitsel-${k}">Show mods</label><div class="selwrap"><select id="pkfitsel-${k}" data-pkfit="${k}"><option value="0" ${S.fit===0?"selected":""}>All mods</option><option value="1" ${S.fit===1?"selected":""}>Can roll on this item type</option><option value="2" ${S.fit===2?"selected":""} ${lf.only.size?"":"disabled"}>Only on this item type</option></select></div>`;
  if(bl)h+=`<label class="pkchk"><input class="sw sm" type="checkbox" data-pkbase="${k}" ${S.baseFit?"checked":""}><span>Only mods that can roll on the picked bases</span></label>`;
  return h;
}
function refreshFit(){const r=curRule();if(!r)return;["a","na","rn"].forEach(k=>{const b=$("#pkfit-"+k);if(b)b.innerHTML=fitHTML(r,k);renderPickList(k);});renderPickList("b");}
function renderPickList(k){
  const r=curRule(),box=$("#pl-"+k);if(!r||!box)return;
  const P=PK[k],ids=mlist(r,k),q=S.pk[k].trim().toLowerCase(),full=ids.length>=MAXL[k];
  const lineSel=new Set(ids.map(i=>P.name[i]));
  const words=q.split(/\s+/).filter(Boolean);
  const shw=x=>(k==="a"||k==="na")?dl(x[1])+lineExtra(x[0]):k==="b"?(LX.bases[x[0]]||x[1]):REDD[x[0]];
  const hayOf=x=>((k==="a"||k==="na")?LINE_HAY[x[0]]:(String(x[1])+" "+String(x[0])).toLowerCase())+(LANG==="en"?"":" "+shw(x).toLowerCase());
  const lf=(k==="a"||k==="na")&&(S.fit||(r.type===9&&S.sc))?lineFit(r.type,S.sc,mval(r,"d")):null,bl=(k==="a"||k==="na")&&S.baseFit?baseLines(mlist(r,"b")):null; /* picked bases hide the mods that cannot roll on them */
  const res=P.list().filter(x=>{if(k==="b"&&!baseInType(r.type,x[0],S.sc,mval(r,"d")))return false;if(k==="rn"&&!redInType(r.type,x[0],S.sc,mval(r,"d"),S.redBase?mlist(r,"b"):null))return false;if(lf&&!(S.fit===2?lf.only:lf.fits).has(x[1]))return false;if(bl&&!bl.has(x[1]))return false;if(!words.length)return true;const h=hayOf(x);return words.every(w=>h.includes(w));});
  const tag=x=>{const on=(k==="a"||k==="na")?lineSel.has(x[1]):ids.includes(x[0]);
    if(on)return "<small>picked</small>";
    if((k==="a"||k==="na")&&ATTACK_LINE(x[0]))return `<small class="qm" title="${esc(lineWhere(x[0]))}" aria-label="${esc(lineWhere(x[0]))}">?</small>`;
    if(k==="a"||k==="na"){const li=LINE_IDS[x[1]]||[];if(li.length&&li.every(i=>COND_LINE.has(i)))return '<small title="This affix comes from game data that loads only while a game switch is on. It may not be live yet.">switch-dependent</small>';return "";}
    return SAMPLE[k]&&!SAMPLE[k].has(x[0])?"<small>no test drop</small>":"";};
  const tip=x=>{if(k!=="a"&&k!=="na")return shw(x)+(shw(x)!==String(x[1])?"\n"+x[1]:"");const li=LINE_IDS[x[1]]||[x[0]];const wh=lineWhere(x[0]);return (wh?wh+"\n":"")+(shw(x)!==x[1]?shw(x)+"\n":"")+x[1]+"\nGame ids ("+li.length+"): "+li.slice(0,10).join(", ")+(li.length>10?", …":"");};
  box.innerHTML=res.length?res.map(x=>{const on=(k==="a"||k==="na")?lineSel.has(x[1]):ids.includes(x[0]);return `<button type="button" data-padd="${k},${esc(x[0])}" title="${esc(tip(x))}" ${on||full?"disabled":""}><span>${esc(shw(x))}</span>${tag(x)}</button>`;}).join(""):`<div class="hint u-padding-12px">Nothing reads like that</div>`;
}
const pickFocus=k=>{const i=$("#pk-"+k);if(i)i.focus({preventScroll:true});};

export {msel,PK,PL,pickHTML,refreshFit,renderPickList,pickFocus};
