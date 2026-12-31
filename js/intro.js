/* Landing hero above the tabs, the calm defaults of "Build focus" and the topic tabs of the Guide. No filter logic here. */
export const HERO_KEY="oathfilter-hero";
/* flag: what the user chose ("min" / "open"); without a choice, a saved filter means a returning visitor */
export const heroState=(flag,hadFilter)=>flag==="min"||flag==="open"?flag:hadFilter?"min":"open";
/* Build focus chips that sit behind "More" (a picked one stays visible) */
export const EZ_MORE=EZ_DATA.more.slice(); /* from more in data/easy-mode.json */

/* START tab: three equal quick actions [key, icon, title, text, badge] */
const ENTRIES=[
  ["easy","sliders-horizontal","Quick Filter (Easy Mode)","Pick a strictness and a few highlights; the page writes the whole filter.","Recommended"],
  ["adv","layers","Advanced Rule Editor","Every rule by hand, in the game's order, with modules and the rule check.","{maxRules} Rules"],
  ["build","download","Import Build Link","Paste a build from the simulator; its gear becomes highlight rules.","Auto-Setup"]
];
import {fill,LIMITS,LIMIT_TEXTS} from "./texts.js";
import {QS_KEYS} from "./quick-search.js";
import EZ_DATA from "../data/easy-mode.json" with {type:"json"};
/* START tab texts: hero card, the 3-step workflow and the footer bar */
const KICKER="Broken Oath Loot Filter Suite",HEAD="Where do you want to jump in?";
const HOW=["How Oathfilter works","Simple 3-step workflow"];
const STEPS=[
  ["Pick Strictness & Highlights","Choose how strict the filter is and tick the affixes and gear you want to see."],
  ["Tune Economy & Advanced Rules","Decide what to sell or hide, keep what matters, then fine-tune single rules in the editor."],
  ["Copy & Paste In-Game","Copy the filter code and paste it into the game's loot filter window."]
];
const RESUME=["Pick up where you left off","Continue","rules"];
const FOOT=["Ready to build your filter? Jump straight into the editor or inspect the active rules.","Open Quick Filter","Advanced Editor"];
/* the value line, with the rule limit from config.js */
export const heroValue=()=>fill(LIMIT_TEXTS.hero,LIMITS);
export const HERO_KEYS=[KICKER,HEAD,LIMIT_TEXTS.hero,...ENTRIES.flatMap(e=>[e[2],e[3],e[4]]),...HOW,...STEPS.flat(),...FOOT,...RESUME,...QS_KEYS,"More ({n})","Less","Skill mechanics","Remove focus tag"];

/* START tab: hero card (badge, heading, value line, Quick Search, three quick actions), the 3-step workflow and the footer bar.
   go(key) does the action (easy / adv / build). */
export function mountStart(host,{li,go}){
  host.innerHTML=`<section class="start" aria-labelledby="h-start">
    <div class="start-hero"><span class="start-badge">${KICKER}</span><h2 id="h-start" class="start-title">${HEAD}</h2><p class="start-value">${heroValue()}</p>
      <div class="qgrid">${ENTRIES.map(([k,ic,t,d,b],i)=>`<button type="button" class="quick-card${i===0?" qmain":""}" data-start="${k}"><span class="icon-badge">${li(ic)}</span><span class="qtxt"><b>${t}</b><small>${d}</small></span>${i===0?`<span class="qcta">${FOOT[1]} →</span>`:""}<span class="qtag">${fill(b,LIMITS)}</span></button>`).join("")}</div></div>
    <div class="start-resume" hidden><span class="sr-ic" aria-hidden="true">${li("rotate-ccw")}</span><span class="sr-t">${RESUME[0]}</span><span class="sr-n"><b class="sr-c">0</b> ${RESUME[2]}</span><button type="button" class="btn" data-start="resume">${RESUME[1]}</button></div>
    <div class="how" aria-labelledby="h-how"><div class="how-head"><span class="how-kicker">${HOW[0]}</span><h3 id="h-how" class="how-title">${HOW[1]}</h3></div>
      <ol class="how-grid">${STEPS.map(([t,d],i)=>`<li class="how-card"><span class="how-n" aria-hidden="true">${i+1}</span><span class="qtxt"><b>${t}</b><small>${d}</small></span></li>`).join("")}</ol></div></section>`;
  host.addEventListener("click",e=>{const b=e.target.closest("button[data-start]");if(b)go(b.dataset.start);});
  const rs=host.querySelector(".start-resume"),rc=host.querySelector(".sr-c");
  return{collapse(){},resume(n){rs.hidden=!(n>0);rc.textContent=n;}};
}
/* kept for old imports: the landing hero is now the START tab */
export const mountHero=mountStart;

/* Guide: topic list on the left (arrow keys, Home / End), the quick start stepper and a search over all topics.
   go(key) opens a place in the app (easy / adv / drop / io). Search hits are painted with the CSS Highlight API, so the
   page text is not touched and the page translation keeps working. */
export const guideHits=(text,q)=>{const out=[],t=String(text).toLowerCase(),n=String(q).trim().toLowerCase();if(n.length<2)return out;
  for(let i=t.indexOf(n);i>=0;i=t.indexOf(n,i+n.length))out.push([i,i+n.length]);return out;};
export const GUIDE_KEYS=["Search the Guide (Ctrl+K)","Search the Guide","Matches: {n}","No matches."];
export function mountGuideTabs(root,{go}={}){
  const doc=root.ownerDocument,win=doc.defaultView;
  const tabs=[...root.querySelectorAll("[data-gtab]")],panels=[...root.querySelectorAll("[data-gpanel]")];
  const box=root.querySelector(".guide"),inp=root.querySelector("#gq"),count=root.querySelector("#gqCount");
  let cur=tabs[0].dataset.gtab,hits=[],at=-1,opened=[];
  const show=(k,focus)=>{cur=k;at=-1;tabs.forEach(t=>{const on=t.dataset.gtab===k;t.setAttribute("aria-selected",on?"true":"false");t.tabIndex=on?0:-1;if(on&&focus)t.focus();});
    panels.forEach(p=>{p.hidden=p.dataset.gpanel!==k;});};
  tabs.forEach((t,i)=>{t.addEventListener("click",()=>show(t.dataset.gtab));
    t.addEventListener("keydown",e=>{const n=e.key==="ArrowDown"||e.key==="ArrowRight"?i+1:e.key==="ArrowUp"||e.key==="ArrowLeft"?i-1:e.key==="Home"?0:e.key==="End"?tabs.length-1:null;if(n===null||e.altKey)return;e.preventDefault();show(tabs[(n+tabs.length)%tabs.length].dataset.gtab,true);});});
  /* quick start stepper */
  const steps=[...root.querySelectorAll("[data-gsp]")],dots=[...root.querySelectorAll("[data-gstep]")],prev=root.querySelector("[data-gprev]"),next=root.querySelector("[data-gnext]"),bar=root.querySelector(".gsprog i");
  let step=0;
  const toStep=n=>{step=Math.max(0,Math.min(steps.length-1,n));steps.forEach((s,i)=>{s.hidden=i!==step;});
    dots.forEach((d,i)=>{if(i===step)d.setAttribute("aria-current","step");else d.removeAttribute("aria-current");d.classList.toggle("done",i<step);});
    prev.disabled=step===0;next.disabled=step===steps.length-1;bar.style.width=(step+1)/steps.length*100+"%";};
  dots.forEach(d=>d.addEventListener("click",()=>toStep(+d.dataset.gstep)));
  prev.addEventListener("click",()=>toStep(step-1));next.addEventListener("click",()=>toStep(step+1));
  root.addEventListener("click",e=>{const b=e.target.closest("[data-ggo]");if(b&&go)go(b.dataset.ggo);});
  /* search */
  const paint=ranges=>{const H=win.Highlight,reg=win.CSS&&win.CSS.highlights;if(!H||!reg)return;if(ranges.length)reg.set("gsearch",new H(...ranges));else reg.delete("gsearch");};
  const rangesIn=(el,q)=>{const out=[],w=doc.createTreeWalker(el,4);
    for(let n=w.nextNode();n;n=w.nextNode())guideHits(n.nodeValue,q).forEach(([a,b])=>{const r=doc.createRange();r.setStart(n,a);r.setEnd(n,b);out.push(r);});return out;};
  const search=()=>{
    const q=inp.value.trim(),on=q.length>=2;
    opened.forEach(d=>{d.open=false;});opened=[];hits=[];at=-1;box.classList.toggle("searching",on);
    const per=panels.map(p=>on?rangesIn(p,q):[]);
    tabs.forEach((t,i)=>{const n=per[i].length;if(n)t.dataset.n=n;else delete t.dataset.n;t.classList.toggle("nohit",on&&!n);});
    hits=per.flat();paint(hits);
    hits.forEach(r=>{const d=r.startContainer.parentElement.closest("details");if(d&&!d.open){d.open=true;opened.push(d);}});
    count.hidden=!on;count.textContent=!on?"":hits.length?"Matches: "+hits.length:"No matches.";
    if(on&&hits.length){const i=panels.findIndex(p=>p.dataset.gpanel===cur);if(!per[i].length)show(panels[per.findIndex(x=>x.length)].dataset.gpanel);}
  };
  const jump=()=>{if(!hits.length)return;at=(at+1)%hits.length;const el=hits[at].startContainer.parentElement,p=el.closest("[data-gpanel]");
    if(p.dataset.gpanel!==cur){const i=at;show(p.dataset.gpanel);at=i;}el.scrollIntoView({block:"center"});};
  inp.addEventListener("input",search);
  inp.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();jump();}else if(e.key==="Escape"&&inp.value){e.preventDefault();e.stopPropagation();inp.value="";search();}});
  /* Ctrl+K inside the Guide goes to this field. Listening on window, so it runs before the Quick Search shortcut on document. */
  win.addEventListener("keydown",e=>{
    if(!(e.ctrlKey||e.metaKey)||e.shiftKey||e.altKey||e.key.toLowerCase()!=="k")return;
    if(!root.getClientRects().length||doc.body.classList.contains("qs-open")||[...doc.querySelectorAll('[aria-modal="true"]')].some(m=>m.getClientRects().length))return;
    e.preventDefault();e.stopImmediatePropagation();inp.focus();inp.select();
  },true);
  show(cur);toStep(0);
}
