/* Landing hero above the tabs, the calm defaults of "Build focus" and the topic tabs of the Guide. No filter logic here. */
export const HERO_KEY="oathfilter-hero";
/* flag: what the user chose ("min" / "open"); without a choice, a saved filter means a returning visitor */
export const heroState=(flag,hadFilter)=>flag==="min"||flag==="open"?flag:hadFilter?"min":"open";
/* Build focus chips that sit behind "More" (a picked one stays visible) */
export const EZ_MORE=EZ_DATA.more.slice(); /* from more in data/easy-mode.json */

const ENTRIES=[
  ["easy","sliders-horizontal","Quick Filter (Easy Mode)","A few clicks build a whole filter."],
  ["build","download","Import Build Link","Rules for the gear of your build."],
  ["drop","image","Drop Test / Screenshot Check","See which rule catches an item."]
];
import {fill,LIMITS,LIMIT_TEXTS} from "./texts.js";
import EZ_DATA from "../data/easy-mode.json" with {type:"json"};
const TITLE="Broken Oath Loot Filter Builder";
/* the value line, with the rule limit from config.js */
export const heroValue=()=>fill(LIMIT_TEXTS.hero,LIMITS);
export const HERO_KEYS=[TITLE,LIMIT_TEXTS.hero,...ENTRIES.flatMap(e=>[e[2],e[3]]),"Hide intro","Show intro","More ({n})","Less","Skill mechanics","Remove focus tag"];

export function mountHero(host,{li,hadFilter,go}){
  let flag=null;try{flag=localStorage.getItem(HERO_KEY);}catch(e){}
  host.innerHTML=`<div class="hfull"><div class="htext"><h2>${TITLE}</h2><p>${heroValue()}</p></div>
    <button type="button" class="linkbtn hx" id="heroHide">Hide intro</button>
    <div class="hcards">${ENTRIES.map(([k,ic,t,d])=>`<button type="button" class="hcard" data-hero="${k}">${li(ic)}<span><b>${t}</b><small>${d}</small></span></button>`).join("")}</div></div>
    <div class="hmini"><b>${TITLE}</b>${ENTRIES.map(([k,ic,t])=>`<button type="button" class="hlink" data-hero="${k}">${li(ic)}<span>${t}</span></button>`).join("")}<button type="button" class="linkbtn hx" id="heroShow">Show intro</button></div>`;
  const set=(state,keep)=>{host.dataset.state=state;if(keep){try{localStorage.setItem(HERO_KEY,state);}catch(e){}}};
  set(heroState(flag,hadFilter),false);
  host.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.id==="heroHide"){set("min",true);host.querySelector("#heroShow").focus();}
    else if(b.id==="heroShow"){set("open",true);host.querySelector("#heroHide").focus();}
    else if(b.dataset.hero){set("min",true);go(b.dataset.hero);}
  });
  return{collapse(){if(host.dataset.state==="open")set("min",true);}};
}

/* Guide topics: a tab list; Left / Right (Home / End) move between the topics */
export function mountGuideTabs(root){
  const tabs=[...root.querySelectorAll("[data-gtab]")];
  const show=(k,focus)=>{tabs.forEach(t=>{const on=t.dataset.gtab===k;t.setAttribute("aria-selected",on?"true":"false");t.tabIndex=on?0:-1;if(on&&focus)t.focus();});
    root.querySelectorAll("[data-gpanel]").forEach(p=>{p.hidden=p.dataset.gpanel!==k;});};
  tabs.forEach((t,i)=>{t.addEventListener("click",()=>show(t.dataset.gtab));
    t.addEventListener("keydown",e=>{const n=e.key==="ArrowRight"?i+1:e.key==="ArrowLeft"?i-1:e.key==="Home"?0:e.key==="End"?tabs.length-1:null;if(n===null)return;e.preventDefault();show(tabs[(n+tabs.length)%tabs.length].dataset.gtab,true);});});
  show(tabs[0].dataset.gtab);
}
