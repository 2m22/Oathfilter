/* Quick Setup: colours and looks. */
import {ezDefLook,EZ_MODES,EZ_COLKEYS,EZ_EXKEYS,COLOURS,EZ,EZ_ARCH,colOf,easyGen,ezSane} from "./filter-engine.js";
import {li,$} from "./dom.js";
import {esc} from "./texts.js";
import {EZ_COLNAMES} from "./easy-build-ui.js";
import {ezTouched} from "./easy-ui.js";

/* Easy Mode step 5 "Look": colour and display per group and per picked affix group */
const EZ_LKMODES=[["show","Show"],["hl","Highlight"],["beam","Highlight + beam"]],EZ_LKSAMPLE={core:"Core-touched Relic",tsw:"Truesworn Visage",bases:"Iron Visage",gear:"Serpent Ring",uniques:"Oathbound Relic",idols:"Grand Idol",runes:"Dwarven Rune",ashen:"Ashen Dagger"};
let ezLkHtml="";
function ezLookRow(id,name,sub,sample,col,mode,sel,ex){
  const hex=colOf(col)[2],pv=`<span class="ezlkl${mode==="show"?" show":" hl"}" style="--hc:${hex}">${esc(sample)}</span><span class="ezlkbeam${mode==="beam"?"":" off"}" style="--hc:${hex}"></span>`;
  const sw=`<button type="button" class="swc def" data-lkc="${id},d" aria-pressed="${sel.c===undefined}" aria-label="${esc(name)}: default colour" title="Default">${li("rotate-ccw")}</button>`+COLOURS.map(c=>`<button type="button" class="swc" style="--c:${c[2]}" data-lkc="${id},${c[0]}" aria-pressed="${sel.c===c[0]}" aria-label="${esc(name)}: ${c[1]}" title="${c[1]}"></button>`).join("");
  const sg=EZ_LKMODES.map(m=>`<button type="button" data-lkm="${id},${m[0]}" aria-pressed="${mode===m[0]}" aria-label="${esc(name)}: ${m[1]}"><i class="lkmp lkmp-${m[0]}" aria-hidden="true"></i><span>${m[1]}</span></button>`).join("");
  const cn=sel.c===undefined?"Default":esc(colOf(sel.c)[1]);
  return `<div class="ezlkrow" style="--hc:${hex}"><div class="ezlkpv">${pv}</div><div class="ezlkc"><div class="ezlkn">${esc(name)}<small>${esc(sub)}</small>${ex?`<button type="button" class="linkbtn" data-lkex="${ex}">Remove rule</button>`:""}</div><div class="ezlksw" role="group" aria-label="${esc(name)}: colour">${sw}</div><div class="ezlkcn">${cn}</div><div class="seg ezlkseg" role="group" aria-label="${esc(name)}: display">${sg}</div></div></div>`;
}
/* why a group has no highlight rule in this filter */
const EZ_LKWHY={gear:"Pick a build focus in step 2 to get gear highlights.",uniques:"No highlight rule. The game shows Uniques anyway."}; /* every other group: the generic text below */
function ezLookSync(){
  const el=$("#ezLookBody");if(!el)return;
  const s=EZ.s,d=ezDefLook(s),picked=EZ_ARCH.filter(a=>s.arch[a.k]);
  let live;try{live=new Set(easyGen(s).look);}catch(e){live=new Set(EZ_COLKEYS);}
  const inK=EZ_COLKEYS.filter(k=>live.has(k)),outK=EZ_COLKEYS.filter(k=>!live.has(k));
  const grp=inK.map(k=>{const m=s.sm[k]||d[k].m,c=s.sc[k]!==undefined?s.sc[k]:d[k].c;return ezLookRow("g,"+k,EZ_COLNAMES[k],s.ex[k]?"added by you":"",EZ_LKSAMPLE[k],c,m,{c:s.sc[k]},s.ex[k]?k:"");});
  /* a pick follows the Gear highlights choice (or the generator's own colour) until it has a choice of its own */
  const pk=picked.map(a=>{const p=s.pk[a.k]||{},gc=s.sc.gear!==undefined?s.sc.gear:a.col,gm=s.sm.gear||(s.hl?"hl":"show"),c=p.c!==undefined?p.c:gc,m=p.m||gm;return ezLookRow("p,"+a.k,a.n,p.c===undefined&&!p.m?(s.sm.gear?"follows Gear highlights":"default look"):"own look",a.n,c,m,{c:p.c});});
  const outH=outK.length?`<div class="ezlkh">Not in this filter</div><ul class="ezlkout">${outK.map(k=>`<li><span><b>${esc(EZ_COLNAMES[k])}</b> <small>${esc(EZ_LKWHY[k]||"No highlight rule in this filter.")}</small></span>${EZ_EXKEYS.includes(k)?`<button type="button" class="btn" data-lkex="${k}">Add a highlight rule</button>`:""}</li>`).join("")}</ul>`:"";
  const html=`<p class="hint">Pick a colour and how each group is shown. The sample label shows the result.</p><p class="hint">Only groups that have a rule in this filter are listed.</p><div class="ezlkh">Groups</div><div class="ezlkgrid">${grp.join("")}</div>${picked.length?`<div class="ezlkh">Your picks</div><div class="ezlkgrid">${pk.join("")}</div>`:""}${outH}`;
  const fa=document.activeElement,fq=fa&&fa.closest&&fa.closest("#ezLook")?(fa.dataset.lkc!==undefined?`[data-lkc="${fa.dataset.lkc}"]`:fa.dataset.lkm!==undefined?`[data-lkm="${fa.dataset.lkm}"]`:fa.dataset.lkex!==undefined?`[data-lkex="${fa.dataset.lkex}"]`:""):"";
  if(html!==ezLkHtml){ezLkHtml=html;el.innerHTML=html;if(fq){const nb=el.querySelector(fq);if(nb)nb.focus();}}
  const rs=$("#ezLkReset");if(rs)rs.hidden=!(Object.keys(s.sc).length||Object.keys(s.sm).length||Object.keys(s.pk).length||Object.keys(s.ex).length);
}
function ezLookClick(b){
  const s=EZ.s;s.sc=Object.assign({},s.sc);s.sm=Object.assign({},s.sm);s.pk=Object.assign({},s.pk);
  if(b.dataset.lkex){const k=b.dataset.lkex;s.ex=Object.assign({},s.ex);if(s.ex[k])delete s.ex[k];else s.ex[k]=1;}
  else if(b.dataset.lkreset){s.sc={};s.sm={};s.pk={};s.ex={};}
  else{
    const isC=b.dataset.lkc!==undefined,[kind,key,val]=(isC?b.dataset.lkc:b.dataset.lkm).split(",");
    if(kind==="g"){
      if(isC){if(val==="d")delete s.sc[key];else s.sc[key]=+val;}
      else if(EZ_MODES.includes(val)){if(s.sm[key]===val)delete s.sm[key];else s.sm[key]=val;}
    }else{
      const p=Object.assign({},s.pk[key]);
      if(isC){if(val==="d")delete p.c;else p.c=+val;}
      else if(EZ_MODES.includes(val)){if(p.m===val)delete p.m;else p.m=val;}
      if(Object.keys(p).length)s.pk[key]=p;else delete s.pk[key];
    }
  }
  EZ.s=ezSane(s);ezTouched();
}

export {ezLookSync,ezLookClick};
