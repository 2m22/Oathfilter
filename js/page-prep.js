/* First steps on the page, done while this file loads and before Vue is fetched: limit numbers in the texts, theme, folds, the ? help. */
import {fillPage} from "./texts.js";
import {COPY} from "./filter-engine.js";
import {isPhone,li} from "./dom.js";

/* limit numbers in the static page come from config.js: {maxRules} etc. are filled in before anything else reads or translates the page */
fillPage(document.body);
/* collapsible areas of the Advanced Mode (<details class="fold" data-fold="key">): the state is remembered in this browser, also across editor redraws */
const FOLD=(()=>{try{const o=JSON.parse(localStorage.getItem("oathfilter-fold")||"{}");return o&&typeof o==="object"?o:{};}catch(e){return {};}})();
/* optional Neon Accent theme (Classic Gold is default; stored in localStorage under "oathfilter-theme") */
(function(){
  const btn=document.getElementById("themeToggle");
  const apply=on=>{
    document.body.classList.toggle("theme-neon",on);
    if(btn)btn.setAttribute("aria-pressed",on?"true":"false");
  };
  let saved="classic";
  try{saved=localStorage.getItem("oathfilter-theme")||"classic";}catch(e){}
  apply(saved==="neon");
  if(btn)btn.addEventListener("click",()=>{
    const on=!document.body.classList.contains("theme-neon");
    apply(on);
    try{localStorage.setItem("oathfilter-theme",on?"neon":"classic");}catch(e){}
  });
})();
/* folds start open; one marked data-fold-shut (the Drop Test) starts closed and remembers "open" instead */
document.addEventListener("toggle",e=>{const d=e.target,k=d&&d.dataset&&d.dataset.fold;if(!k)return;const shut=d.hasAttribute("data-fold-shut");
  if(d.open){if(shut)FOLD[k]="open";else delete FOLD[k];}else{if(shut)delete FOLD[k];else FOLD[k]=1;}try{localStorage.setItem("oathfilter-fold",JSON.stringify(FOLD));}catch(x){}},true);
/* on a phone the tools above the rule list start closed, so the rules come first */
if(isPhone()&&matchMedia("(pointer:coarse)").matches)document.querySelectorAll('.edside>details.fold').forEach(d=>d.setAttribute("data-fold-shut",""));
document.querySelectorAll("details.fold[data-fold]").forEach(d=>{const k=d.dataset.fold;d.open=d.hasAttribute("data-fold-shut")?FOLD[k]==="open":!FOLD[k];});
document.querySelectorAll("details.fold[data-fold]>summary,details.ezdet>summary").forEach(sm=>{if(!sm.querySelector(".fold-chev"))sm.insertAdjacentHTML("beforeend",li("chevron-right","fold-chev"));});
const HELP={roll:["Roll quality","Good roll: the affix rolled in one of its two best tiers (T1 or T2), for solid upgrades. Top roll: only its best tier (T1), for Uber Strict farming. Any roll: every tier. This reading comes from the game's own texts and is not measured in the game. More in the Guide, topic Real vs. guessed."],seccol:["Colour by section","Picks one highlight colour for all rules of a section, for example all Idols. Beam and sound stay as they are, and the choice also recolours T1 Idols. Original look brings the old colours back (until the page is reloaded or another filter is loaded). Ctrl+Z takes it back."],"modules": ["Modules", "A module is a group of rules. Ready-made ones sit on cards: pick one, choose its options and press Add. It lands in the right place by itself (highlights on top, hiding rules at the bottom), and Undo takes it back. You can also save one rule, several rules or your whole filter as your own module, kept in this browser. Replace filter starts a new filter from one of your modules. Share makes a link, and whoever opens it can use the rules in their own filter. If adding would go over 200 rules, it is blocked. Clearing the site data deletes your own modules. For another device, save it to your account (Sign in with Discord) or use Backup on the Import filter tab."], "ezMode": ["Quick Setup", "Builds the whole filter from a few choices. The result is a normal game filter code. Your choices stay in this browser. Use Rule Editor to edit single rules."], "ezPre": ["Filter strictness", "Leveling: hides Normal and Magic gear from item level 20 (with no picks and no build: Normal gear from item level 10, plus Normal Idols); Rares are not hidden by rarity. Endgame: hides Normal and Magic gear and Rares under item level 70, and keeps Rares with 2 or more top-roll lines, and limits your picks to the tiers that drop at Rupture Level 75 (best 2). Uber Strict: hides every Rare except those with a Riven Line, hides Truesworn bases, and limits picks to the best tier at Rupture Level 84. Change any switch below and the label turns to Custom."], "ezLook": ["Look", "Last step: the colour and the display of each group. Show keeps the item plain, Highlight colours its label, Highlight + beam adds the light beam. The sample label shows the result. Under Your picks, each build pick (for example Minions) can get its own colour and display, and a pick beats its group. The round arrow brings back what the generator does. Only highlight rules change, Hide and Sell stay as they are. Your choices stay in this browser."], "ezWant": ["Build focus", "Each pick keeps gear with its affixes and the matching Idols. A damage type or ailment narrows Attacks and Spells: with Spells + Cold, only Cold spell affixes stay. With picks, gear without a picked affix is hidden. Idols without a picked affix are hidden too, except in Leveling."], "copyAdv": ["Copy filter code", "Copies the code for the game's loot filter window. In Quick Setup it copies the Quick Setup preview, otherwise your active filter. Nothing changes until you paste it in the game."], "share": ["Share", "Makes a link to your active filter with its rule names. Under “Name or update this link” you can name it for the Discord preview, or put a newer version behind the same link. In Quick Setup it shares the Quick Setup preview; your active filter stays unchanged. The game code never contains names."], "order": ["Rule order", "The game checks rules from top to bottom and the first match decides. Drag rules, or use Alt+Shift+Up/Down, to reorder. Check rules runs sample items through your filter."], "hide": ["Hide", "Hide never works on uniques, runes, the Cube, gems, currency, gold and flasks. The Drop Tester marks them SHOW*."], "sell": ["Sell", "Sell hides the item like Hide and turns gear into gold. Dwarven Runes give no gold. The Drop Tester counts it as Sell."], "more": ["More conditions", "Extra conditions from the game's MORE window. All of them must fit together with the options above. Up to 12 named affixes, 12 bases and 12 reds per rule (plus 6 not-these affixes)."], "dcOcr": ["Screenshot reader", "Drop screenshots are processed locally in your browser and are only sent if you choose to attach one to the feedback form. The first scan downloads the text reader (tesseract.js, about 10 MB) from a public CDN."], "dcTier": ["Tier marker", "The bar “│” separates the item text from its tier marker, for example “… Life │ T2 [21-28]”."], "dcSell": ["Sold samples", "Samples caught by a Sell rule. In the game they are hidden like with Hide, and gear is turned into gold. Dwarven Runes give no gold."]};
const hb=k=>`<button type="button" class="hlp" data-help="${k}" aria-label="Help: ${HELP[k][0]}" aria-expanded="false">?</button>`;
(function(){
  const pop=document.createElement("div");pop.id="hlpPop";pop.setAttribute("role","tooltip");pop.hidden=true;document.body.appendChild(pop);
  let cur=null,sticky=false;
  function place(){if(!cur)return;if(!cur.isConnected){hide();return;}
    const r=cur.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight,vw=document.documentElement.clientWidth,vh=window.innerHeight;
    const x=Math.min(Math.max(8,r.left+r.width/2-w/2),Math.max(8,vw-w-8));
    let y=r.bottom+8;if(y+h>vh-8&&r.top-h-8>=8)y=r.top-h-8;y=Math.max(8,Math.min(y,vh-h-8));
    pop.style.left=x+"px";pop.style.top=y+"px";}
  function hide(){if(cur){cur.setAttribute("aria-expanded","false");cur.removeAttribute("aria-describedby");}cur=null;sticky=false;pop.hidden=true;}
  function show(b,st){const d=HELP[b.dataset.help];if(!d)return;if(cur&&cur!==b)hide();cur=b;sticky=!!st;
    pop.textContent="";const t=document.createElement("b");t.textContent=d[0];const p=document.createElement("span");p.textContent=d[1];pop.append(t,p);
    pop.hidden=false;b.setAttribute("aria-expanded","true");b.setAttribute("aria-describedby","hlpPop");place();}
  const hlp=t=>t&&t.closest?t.closest(".hlp"):null;
  document.addEventListener("click",e=>{const b=hlp(e.target);if(!b)return;e.preventDefault();e.stopPropagation();if(cur===b&&sticky)hide();else show(b,true);},true);
  document.addEventListener("mouseover",e=>{const b=hlp(e.target);if(b&&!sticky)show(b,false);});
  document.addEventListener("mouseout",e=>{const b=hlp(e.target);if(b&&cur===b&&!sticky&&!b.contains(e.relatedTarget))hide();});
  document.addEventListener("focusin",e=>{const b=hlp(e.target);if(b&&!sticky)show(b,false);});
  document.addEventListener("focusout",e=>{const b=hlp(e.target);if(b&&cur===b&&!sticky)hide();});
  document.addEventListener("pointerdown",e=>{if(cur&&sticky&&!hlp(e.target)&&!pop.contains(/** @type {any} */(e.target)))hide();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&cur){const b=cur;hide();b.focus({preventScroll:true});e.stopImmediatePropagation();}},true);
  window.addEventListener("resize",place);window.addEventListener("scroll",place,true);
  new MutationObserver(()=>{if(cur&&!cur.isConnected)hide();}).observe(document.body,{childList:true,subtree:true});
})();
document.querySelectorAll("[data-copy]").forEach(e=>{e.textContent=COPY[e.dataset.copy]||"";});

export {hb};
