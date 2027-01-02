/* Hover card of a rule in the list. */
import {BASED,F,LINED,REDD,colOf,hasRaw,mval} from "./filter-engine.js";
import {esc} from "./texts.js";
import {actWord,isHl,tipList,condParts} from "./rule-text.js";
import {lootHTML} from "./rule-look.js";

/* ---- rule hover preview: which named lines / mods / conditions one rule covers (fixed box, ignores the pointer, never moves the page) ---- */
const TIPMAX=8;
function ruleTipHTML(r,i){
  const nm=(r.name||"").trim(),all=mval(r,"all")==="1";
  const lst=(title,items,note)=>{const shown=items.slice(0,TIPMAX),more=items.length-shown.length;
    return `<div class="tg"><div class="th">${title}${note?`<span class="tn">${note}</span>`:""}</div><ul>${shown.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>${more>0?`<div class="tm">+ ${more} more. Open the rule to see all.</div>`:""}</div>`;};
  const na=tipList(r,"a",LINED),nb=tipList(r,"b",BASED),nr=tipList(r,"rn",REDD),sec=[];
  if(na.length)sec.push(lst(na.length>1?"Named affixes":"Named affix",na,na.length>1?(all?"All of them":"Any of them"):""));
  if(nb.length)sec.push(lst(nb.length>1?"Bases":"Base",nb));
  if(nr.length)sec.push(lst(nr.length>1?"Named reds":"Named red",nr));
  if(!na.length&&!nb.length&&!nr.length)sec.push(`<div class="tg"><div class="th">Specific mods</div><div class="tm">None picked. No named affix, base or red is required.</div></div>`);
  const c=condParts(r);
  sec.push(`<div class="tg"><div class="th">Conditions</div>${c.length?`<div class="tc">${c.map(x=>`<span>${esc(x)}</span>`).join("")}</div>`:`<div class="tm">None. The rule applies to all items.</div>`}</div>`);
  if((r.extra&&r.extra.length)||hasRaw(r))sec.push(`<div class="tm">This rule also has fields this page does not know. They stay in the export; the Drop Tester ignores them.</div>`);
  return tipScene(r)+`<div class="tbody"><div class="tt"><b>Rule ${i+1}</b>${nm?`<span>${esc(nm)}</span>`:""}<span class="tact">${r.on?actWord(r.action):"Off"}</span></div>`+sec.join("")+`</div>`;
}
/* head of the preview: the rule's label on the ground, like the module cards (.lc-scene) */
function tipScene(r){
  const gone=!r.on||r.action===0||r.action>3;
  return `<div class="lc-scene" aria-hidden="true"><span class="rg big${gone?" gone":""}">${lootHTML(r)}</span></div>`;
}
/* card accent "r,g,b": the highlight colour, grey for anything else */
const tipRgb=r=>r.on&&isHl(r.action)?String(colOf(r.colour)[2]).slice(1).match(/../g).map(x=>parseInt(x,16)).join():"148,163,184";

/* page parts of this file: called once by app.js, in the order set there */
export function initRuleTip(){
(function(){
  let tip=null,card=null,timer=0,quiet=false,kb=null,hx=0,hy=0,desc=null;
  const el=()=>tip||(tip=Object.assign(document.createElement("div"),{id:"rtip"}),tip.setAttribute("role","tooltip"),document.body.appendChild(tip),tip);
  function place(c){
    const t=el(),R=c.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=window.innerHeight,w=t.offsetWidth,h=t.offsetHeight,cl=(v,a,b)=>Math.max(a,Math.min(v,b));
    let x,y;
    if(R.right+10+w<=vw-8){x=R.right+10;y=cl(R.top,8,vh-h-8);}
    else{x=cl(R.left,8,vw-w-8);y=R.bottom+6+h<=vh-8?R.bottom+6:Math.max(8,R.top-h-6);}
    t.style.transform="translate("+Math.round(x)+"px,"+Math.round(y)+"px)";
  }
  function show(c){
    if(!c.isConnected)return;const i=F.rules.findIndex(r=>r.id===c.dataset.rid);if(i<0)return;
    const t=el();t.innerHTML=ruleTipHTML(F.rules[i],i);t.style.setProperty("--k",tipRgb(F.rules[i]));t.classList.add("on");place(c);
    const b=c.querySelector(".pickb");if(b){b.setAttribute("aria-describedby","rtip");desc=b;}
  }
  function hide(){clearTimeout(timer);timer=0;card=null;if(tip)tip.classList.remove("on");if(desc){desc.removeAttribute("aria-describedby");desc=null;}}
  window.hideRuleTip=hide;
  const cardOf=e=>e.target&&e.target.closest?e.target.closest("#rows .rc"):null;
  function over(e){
    if(e.pointerType==="touch"||quiet||document.querySelector("#rows .rc.drag"))return;
    const c=cardOf(e);if(!c||c===card||c.classList.contains("open"))return;
    hide();card=c;timer=setTimeout(()=>show(c),350);
  }
  document.addEventListener("pointerover",over);
  document.addEventListener("pointermove",e=>{
    if(!quiet||e.buttons||Math.abs(e.clientX-hx)+Math.abs(e.clientY-hy)<4)return;
    quiet=false;over(e);
  });
  document.addEventListener("pointerout",e=>{const c=cardOf(e);if(c&&!c.contains(e.relatedTarget))hide();});
  const calm=e=>{if(e&&e.clientX!==undefined){hx=e.clientX;hy=e.clientY;}hide();quiet=true;};
  document.addEventListener("pointerdown",calm,true);
  document.addEventListener("wheel",()=>{if(card||(tip&&tip.classList.contains("on")))calm();},{passive:true,capture:true});
  document.addEventListener("scroll",()=>{if(kb&&tip&&tip.classList.contains("on"))place(kb);else if(card||(tip&&tip.classList.contains("on")))calm();},true);
  document.addEventListener("keydown",e=>{if(!kb&&(card||(tip&&tip.classList.contains("on"))))calm();});
  document.addEventListener("focusin",e=>{
    const c=e.target.closest?e.target.closest("#rows .rc"):null;
    let fv=true;try{fv=e.target.matches(":focus-visible");}catch(_){}
    if(!c||!fv||c.classList.contains("open"))return;
    hide();kb=c;timer=setTimeout(()=>show(c),120);
  });
  document.addEventListener("focusout",e=>{if(kb){kb=null;hide();}});
  window.addEventListener("blur",hide);window.addEventListener("resize",hide);
})();
}
