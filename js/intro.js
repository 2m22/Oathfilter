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
import EZ_DATA from "../data/easy-mode.json" with {type:"json"};
const TITLE="Broken Oath Loot Filter Builder";
/* the value line, with the rule limit from config.js */
export const heroValue=()=>fill(LIMIT_TEXTS.hero,LIMITS);
export const HERO_KEYS=[TITLE,LIMIT_TEXTS.hero,...ENTRIES.flatMap(e=>[e[2],e[3],e[4]]),"More ({n})","Less","Skill mechanics","Remove focus tag"];

/* START tab: title, the value line and the three quick-action tiles. go(key) does the action (easy / adv / build). */
export function mountStart(host,{li,go}){
  host.innerHTML=`<section class="start" aria-labelledby="h-start"><div class="start-head"><h2 id="h-start" class="start-title">${TITLE}</h2><p class="start-value">${heroValue()}</p></div>
    <div class="qgrid">${ENTRIES.map(([k,ic,t,d,b])=>`<button type="button" class="quick-card" data-start="${k}"><span class="icon-badge">${li(ic)}</span><span class="qtxt"><b>${t}</b><small>${d}</small></span><span class="qtag">${fill(b,LIMITS)}</span></button>`).join("")}</div></section>`;
  host.addEventListener("click",e=>{const b=e.target.closest("button[data-start]");if(b)go(b.dataset.start);});
  return{collapse(){}};
}
/* kept for old imports: the landing hero is now the START tab */
export const mountHero=mountStart;

/* Guide topics: a tab list; Left / Right (Home / End) move between the topics */
export function mountGuideTabs(root){
  const tabs=[...root.querySelectorAll("[data-gtab]")];
  const show=(k,focus)=>{tabs.forEach(t=>{const on=t.dataset.gtab===k;t.setAttribute("aria-selected",on?"true":"false");t.tabIndex=on?0:-1;if(on&&focus)t.focus();});
    root.querySelectorAll("[data-gpanel]").forEach(p=>{p.hidden=p.dataset.gpanel!==k;});};
  tabs.forEach((t,i)=>{t.addEventListener("click",()=>show(t.dataset.gtab));
    t.addEventListener("keydown",e=>{const n=e.key==="ArrowRight"?i+1:e.key==="ArrowLeft"?i-1:e.key==="Home"?0:e.key==="End"?tabs.length-1:null;if(n===null)return;e.preventDefault();show(tabs[(n+tabs.length)%tabs.length].dataset.gtab,true);});});
  show(tabs[0].dataset.gtab);
}
