import {mountDropEdit} from "./drop-edit.js";
import {sellCaution,covers,fitRules,placeAt,sellKind,exportPlan,deadRules,moduleSaveError,importLimitNote,sharedModuleEntry} from "./modules.js";
import {createI18n} from "./i18n.js";
import {makeBackup,readBackup,applyBackup,backupName,unknownIdRules,BACKUP_MAX_BYTES} from "./backup.js";
import {mountFeedback} from "./feedback.js";
import {pageSnapshot} from "./snapshot.js";
import {MODULE_MAX,LEGACY_SAVED_MAX,TAG_SHOW_MAX,SHARE,FEEDBACK} from "./config.js";
import {fillPage} from "./texts.js";
import {EZ_MORE,mountStart,mountGuideTabs} from "./intro.js";
import {stats} from "./stats.js";
import {SECTION_NAMES,ruleBudgetBreakdown,budgetText,modulePlan,ruleIssues,coverKind,moveRule,sectionsOf,SECTION_COLOUR_KINDS,sectionColour,applySectionColour,ruleGroups,ruleLists,cutLines,newRuleIndex,lookSnapshot,testItem,testDrop,linesForBase} from "./ergo.js";
import {mountTestDrop} from "./testdrop-ui.js";
import {fromBuild,fromShot,resultHtml,specFromShot} from "./item-result.js";
import {wizMount} from "./wizard.js";
import {mountModuleUi,mountCaution} from "./module-ui.js";
import {mountWorkshop} from "./workshop.js";
import {initAccount} from "./account.js";
import {ezFreeze} from "./easy-state.js";
import {initCommunity} from "./community.js";
import {mountCheckUi} from "./check-ui.js";
import {mountLoot} from "./loot-ui.js";
import {mountQuickSearch,searchBar} from "./quick-search.js";
import {ezDefLook,EZ_MODES,EZ_COLKEYS,EZ_EXKEYS,EZ_KEY,ezIdolIds,EZ_T0,EZ_IDOLSZ,EZ_IDOLG,EZ_IDOLN,EZ_IDOLRARE,BASE_BY_ID,bzParse,bzPicks,bzRules,BZ_MODES,redInType,baseInType,baseLines,lineFit,fixAn,MAXL,AFF,ALPHA,BASED,BASEN,BASES,COLOURS,COND_LINE,COPY,DATA,EZ,EZ_ARCH,EZ_GRP,F,LANG,LANGS,LINED,LINEN,LINE_HAY,LINE_IDS,LVSTEPS,LX,MAX_RULES,NAME_MAX,clip,DATA_BUILD,REDLAB,ezHash,ezBadge,ezOwnedChanged,EZ_PRESETS,EZ_PRE_IDS,ezPreset,PRESETS,REDD,REDN,REV,SPECIAL,T,UNIQUES,VAR_IDS,cleanLineText,colOf,dItemName,decode,dl,easyGen,encode,evalC,ezHashF,ezLinked,ezRestore,ezSane,ezSave,ezSnap,genItem,hasRaw,mlist,mrng,mset,msetList,msetRng,mval,nameOf,newRule,rngText,simRules,uid,setF,bumpRev,setLangId,setDcRev} from "./filter-engine.js";
import {artOf,beamOf,glyphOf,lookOf,lookVars} from "./item-art.js";
import {DC,dcTextOf,dcOcrLang,dcParse,dcCheck,DC_DET,dcLoad,dcPrep} from "./drop-check.js";
const I18N=createI18n(()=>LX.ui3);
const tx=(s,v)=>I18N.tx(s,v);
/* timing: of:modules = page start to here (all modules loaded and run), of:init / of:boot are measured when the editor is ready */
try{performance.mark("of:app");performance.measure("of:modules",{start:0,end:"of:app"});}catch(e){}
/* limit numbers in the static page come from config.js: {maxRules} etc. are filled in before anything else reads or translates the page */
fillPage(document.body);
/* SortableJS instance for the rule list (null while the library is not loaded: the built-in pointer drag below then stays active) */
let rowSortable=null;
/* icons: the shapes of Lucide (lucide.dev, ISC licence), only the ones this page uses. A new icon needs an entry here. */
const LI={"rotate-ccw":'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',"triangle-alert":'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',"shield":'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',"download":'<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',"image":'<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',"grip-vertical":'<circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/>',sparkles:'<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',x:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',save:'<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',trash:'<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',"chevron-right":'<path d="m9 18 6-6-6-6"/>',"volume":'<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/>',"volume-1":'<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/>',"play":'<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',"arrow-up":'<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',"arrow-down":'<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',check:'<path d="M20 6 9 17l-5-5"/>',info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',"layers":'<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',"package":'<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',"flag":'<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>',"sliders-horizontal":'<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>',"zap":'<path d="M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z"/>',"gem":'<path d="M10.5 3 8 9l4 13 4-13-2.5-6"/><path d="M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z"/><path d="M2 9h20"/>',"palette":'<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>',"copy":'<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',"plus":'<path d="M5 12h14"/><path d="M12 5v14"/>'};
const li=(n,c="")=>`<svg class="li ${c}" viewBox="0 0 24 24" aria-hidden="true">${LI[n]}</svg>`;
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
document.querySelectorAll("details.fold[data-fold]").forEach(d=>{const k=d.dataset.fold;d.open=d.hasAttribute("data-fold-shut")?FOLD[k]==="open":!FOLD[k];});
document.querySelectorAll("details.fold[data-fold]>summary,details.ezdet>summary").forEach(sm=>{if(!sm.querySelector(".fold-chev"))sm.insertAdjacentHTML("beforeend",li("chevron-right","fold-chev"));});
/* mechanics the page writes but nobody has tested in the game yet (audit D-02); also listed in the Guide under Real vs. guessed */
const EZ_UNTESTED={endgame:"The Rare rule that needs 2 or more top-roll lines is not tested in the game yet.",uber:"Tier 6 together with named lines is not tested in the game yet."};
const HELP={roll:["Roll quality","Good roll: the affix rolled in one of its two best tiers (T1 or T2), for solid upgrades. Top roll: only its best tier (T1), for Uber Strict farming. Any roll: every tier. This reading comes from the game's own texts and is not measured in the game. More in the Guide, topic Real vs. guessed."],seccol:["Colour by section","Picks one highlight colour for all rules of a section, for example all Idols. Beam and sound stay as they are, and the choice also recolours T1 Idols. Original look brings the old colours back (until the page is reloaded or another filter is loaded). Ctrl+Z takes it back."],"modules": ["Modules", "A module is a group of rules. Ready-made ones sit on cards: pick one, choose its options and press Add. It lands in the right place by itself (highlights on top, hiding rules at the bottom), and Undo takes it back. You can also save one rule, several rules or your whole filter as your own module, kept in this browser. Replace filter starts a new filter from one of your modules. Share makes a link, and whoever opens it can use the rules in their own filter. If adding would go over 200 rules, it is blocked. Clearing the site data deletes your own modules. For another device, save it to your account (Sign in with Discord) or use Backup on the Import filter tab."], "ezMode": ["Quick Setup", "Builds the whole filter from a few choices. The result is a normal game filter code. Your choices stay in this browser. Use Rule Editor to edit single rules."], "ezPre": ["Filter strictness", "Leveling: hides Normal and Magic gear from item level 20 (with no picks and no build: Normal gear from item level 10, plus Normal Idols); Rares are not hidden by rarity. Endgame: hides Normal and Magic gear and Rares under item level 75, and keeps Rares with 2 or more top-roll lines, and limits your picks to the tiers that drop at Rupture Level 75 (best 2). Uber Strict: hides every Rare except those with a Riven Line, hides Truesworn bases, and limits picks to the best tier at Rupture Level 84. Change any switch below and the label turns to Custom."], "ezLook": ["Look", "Last step: the colour and the display of each group. Show keeps the item plain, Highlight colours its label, Highlight + beam adds the light beam. The sample label shows the result. Under Your picks, each build pick (for example Minions) can get its own colour and display, and a pick beats its group. The round arrow brings back what the generator does. Only highlight rules change, Hide and Sell stay as they are. Your choices stay in this browser."], "ezWant": ["Build focus", "Each pick keeps gear with its affixes and the matching Idols. A damage type or ailment narrows Attacks and Spells: with Spells + Cold, only Cold spell affixes stay. With picks, gear without a picked affix is hidden. Idols without a picked affix are hidden too, except in Leveling."], "copyAdv": ["Copy filter code", "Copies the code for the game's loot filter window. In Quick Setup it copies the Quick Setup preview, otherwise your active filter. Nothing changes until you paste it in the game."], "share": ["Share", "Makes a link to your active filter with its rule names. Under “Name or update this link” you can name it for the Discord preview, or put a newer version behind the same link. In Quick Setup it shares the Quick Setup preview; your active filter stays unchanged. The game code never contains names."], "order": ["Rule order", "The game checks rules from top to bottom and the first match decides. Drag rules, or use Alt+Shift+Up/Down, to reorder. Check rules runs sample items through your filter."], "hide": ["Hide", "Hide never works on uniques, runes, the Cube, gems, currency, gold and flasks. The Drop Tester marks them SHOW*."], "sell": ["Sell", "Sell hides the item like Hide and turns gear into gold. Dwarven Runes give no gold. The Drop Tester counts it as Sell."], "more": ["More conditions", "Extra conditions from the game's MORE window. All of them must fit together with the options above. Up to 12 named affixes, 12 bases and 12 reds per rule (plus 6 not-these affixes)."], "dcOcr": ["Screenshot reader", "Drop screenshots are processed locally in your browser and are only sent if you choose to attach one to the feedback form. The first scan downloads the text reader (tesseract.js, about 10 MB) from a public CDN."], "dcTier": ["Tier marker", "The bar “│” separates the item text from its tier marker, for example “… Life │ T2 [21-28]”."], "dcSell": ["Sold samples", "Samples caught by a Sell rule. In the game they are hidden like with Hide, and gear is turned into gold. Dwarven Runes give no gold."]};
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
  document.addEventListener("pointerdown",e=>{if(cur&&sticky&&!hlp(e.target)&&!pop.contains(e.target))hide();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&cur){const b=cur;hide();b.focus({preventScroll:true});e.stopImmediatePropagation();}},true);
  window.addEventListener("resize",place);window.addEventListener("scroll",place,true);
  new MutationObserver(()=>{if(cur&&!cur.isConnected)hide();}).observe(document.body,{childList:true,subtree:true});
})();
document.querySelectorAll("[data-copy]").forEach(e=>{e.textContent=COPY[e.dataset.copy]||"";});
const S={hlOnly:false,open:false,pal:null,shut:new Set(),looks:new Map(),grp:new Map(),fresh:null,cur:null,items:[],tab:"code"};
let timer=null;
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* the module workshop borrows the rule panel: while it is open the panel works on its draft rule, never on the filter */
let wsUi=null;
const inWs=()=>!!wsUi&&wsUi.active();
const curRule=()=>inWs()?wsUi.rule():F.rules.find(r=>r.id===S.cur)||null;

function moreParts(r,noLists){
  const o=[],t=+mval(r,"t")||0,n=+mval(r,"n")||0,s=+mval(r,"s")||0,g=+mval(r,"g")||0,gx=+mval(r,"gx")||0,rd=+mval(r,"r")||0,u=+mval(r,"u")||0,rt=+mval(r,"rt")||0;
  if(rt)o.push("Runes up to T"+rt);
  {const kk=+mval(r,"k")||0,dd=+mval(r,"d")||0;
  if(t||n)o.push((n?n+"+ ":kk?"A ":"An ")+(kk===1?"prefix ":kk===2?"suffix ":"")+(n?"affixes":"affix")+(t?" "+(t===1?"at T1":t===6?"from the Riven Lines":"at T"+t+" or better"):""));
  else if(kk)o.push(kk===1?"Prefix affixes only":"Suffix affixes only");
  if(dd)o.push(["","Armour","Evasion","Energy shield","Armour + Evasion","Armour + Energy shield","Evasion + Energy shield"][dd]||"defence "+dd);}
  if(s)o.push(s+"+ sockets");
  const i=rngText(...mrng(r,"i"),"item level"),q=rngText(...mrng(r,"q"),"needs level");
  if(i)o.push(i);if(q)o.push(q);
  if(g)o.push(g>=90?"Truesworn":"grade "+g+"+");if(gx)o.push("grade under "+gx);
  if(rd)o.push(["","Reds only","Chase reds"][rd]||"red "+rd);
  if(u)o.push(["","Not unsworn","Unsworn only"][u]||"unsworn "+u);
  const nm=(k,N,w)=>{const l=mlist(r,k);if(l.length&&(!noLists||(noLists==="many"&&l.length===1)))o.push(l.length===1?(k==="na"||(k==="b"&&mval(r,"nb")==="1")||(k==="rn"&&mval(r,"nr")==="1")?"not ":"")+(N[l[0]]||l[0]):(k==="a"?(mval(r,"all")==="1"?"all of ":mval(r,"an")?"any "+mval(r,"an")+" of ":"any of "):k==="na"?"none of ":(k==="b"&&mval(r,"nb")==="1")||(k==="rn"&&mval(r,"nr")==="1")?"none of ":"")+l.length+" "+w);};
  nm("b",BASED,"bases");nm("a",LINED,"named affixes");nm("na",LINED,"excluded affixes");nm("rn",REDD,"named reds");
  return o;
}
const ALL_GEAR="All gear (not Idols or Runes)"; /* a rule without any condition: "Any gear" in the game leaves Idols and runes out */
function summary(r){
  const p=[];
  if(r.type)p.push(nameOf("type",r.type));
  if(r.rarity)p.push(nameOf("rarity",r.rarity));
  if(r.level)p.push("level "+nameOf("level",r.level).toLowerCase());
  if(r.line||r.quality||r.count){const n=r.count+1;p.push(n+"+ "+(r.line?nameOf("line",r.line)+" ":"")+(n>1?"affixes":"affix")+(r.quality?", "+nameOf("quality",r.quality).toLowerCase():""));}
  moreParts(r).forEach(x=>p.push(x));
  return p.length?p.join(" · "):ALL_GEAR;
}
const actWord=a=>["Hide","Show","Highlight","Highlight + beam","Sell","Salvage"][a]||"Action "+a;
const isHl=a=>a===2||a===3;

/* ---- view ---- */
/* ---- reactive UI state (Vue 3). The DOM that only mirrors this state (tabs, panels, rule filter, Active only, mode switch, rule counter) is driven by synchronous effects below, so it always follows the state and no render function has to remember to update it. If the Vue module cannot be loaded, a tiny stand-in with the same two functions keeps the page working. ---- */
let Vue=null;try{Vue=await import("vue");}catch(e){console.warn("Vue could not be loaded, using the built-in fallback.");}
/* Sell confirmation: a Vue dialog; without Vue the browser confirm is used. Resolves true only when the user confirms. */
let showCaution=kinds=>Promise.resolve(window.confirm("Caution: Sell sells matching items automatically when they land. A broad or misordered rule can sell items you wanted. Use Sell?"));
/* asked once per browser session: after the first "yes" the answer is remembered; Cancel is not remembered */
const SELL_OK="oathfilter-sell-ok";let sellOk=false;
async function askCaution(kinds){
  if(sellOk)return true;
  try{if(sessionStorage.getItem(SELL_OK))return true;}catch(e){}
  const ok=await showCaution(kinds);
  if(ok){sellOk=true;try{sessionStorage.setItem(SELL_OK,"1");}catch(e){}}
  return ok;
}
/* turn a rule on or off; switching a Sell rule on asks for the Caution confirmation first. Resolves true when the state changed. */
async function setRuleOn(r,want){
  if(!r||(!!r.on)===!!want)return false;
  if(want){const k=sellKind(Object.assign({},r,{on:1}));if(k&&!(await askCaution([k]))){renderRows();return false;}}
  r.on=want?1:0;if(r===curRule()&&$("#f-on"))$("#f-on").checked=!!r.on;touch();return true;
}
const _fx=new Set();
const {reactive,watchEffect}=Vue?{reactive:Vue.reactive,watchEffect:f=>Vue.watchEffect(f,{flush:"sync"})}
  :{reactive:o=>new Proxy(o,{set(t,k,v){const ch=t[k]!==v;t[k]=v;if(ch)_fx.forEach(f=>f());return true;}}),watchEffect:f=>{_fx.add(f);f();}};
const V=reactive({filter:"all",q:"",view:"edit",act:false});
const ui=reactive({mode:"adv",count:0,max:MAX_RULES});
watchEffect(()=>{const v=V.view;$$(".panel").forEach(p=>p.hidden=p.id!=="p-"+v);queueMicrotask(()=>document.dispatchEvent(new Event("scroll")));$$("#nav button").forEach(b=>{const on=b.dataset.view===v;b.setAttribute("aria-selected",on);b.tabIndex=on?0:-1;});});
watchEffect(()=>{const f=V.filter;$$("#rfilter button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.rf===f));});
watchEffect(()=>{const a=$("#rfAct");if(a)a.setAttribute("aria-pressed",V.act);});
watchEffect(()=>{const m=ui.mode;$$("#ezMode button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.ezm===m?"true":"false"));});
watchEffect(()=>{const n=ui.count,mx=ui.max,cap=$("#cap"),pct=mx>0?Math.min(100,Math.round(n/mx*100)):0;cap.classList.toggle("warn",n>=170&&n<=mx);cap.classList.toggle("over",n>mx);cap.innerHTML=`<span class="hint">Rules</span><span class="cap-bar" aria-hidden="true"><i style="width:${pct}%"></i></span><b class="gold-t" style="font-size:17px">${n} / ${mx}</b>`;});
/* Drop Test: a fold in the Editor (no tab of its own). Drops render while it is open. */
const dtOpen=()=>V.view==="edit"&&!!$("#dtFold")&&$("#dtFold").open;
function openDropTest(target){stats.area("droptest");if(V.view!=="edit")setView("edit");const f=$("#dtFold");if(f&&!f.open)f.open=true;renderDrops();icOpen();const t=$(target||"#dtFold");if(t)t.scrollIntoView({block:"start",behavior:"smooth"});}
/* #4: the Drop Test & screenshot check as a dialog over the Setup Wizard. It is the same fold (same controls, same state), only shown as an overlay; closing restores the fold and the wizard step. */
{let opener=null,was=false;
  const FOC="button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex='-1'])";
  const onKey=e=>{const f=$("#dtFold");if(!f||!f.classList.contains("dtmodal")||$("#dropDlg").open)return;
    if(e.key==="Escape"){e.preventDefault();e.stopPropagation();dtModal(false);return;}
    if(e.key==="Tab"){const l=[...f.querySelectorAll(FOC)].filter(x=>x.offsetParent!==null);if(!l.length)return;const a=document.activeElement;
      if(e.shiftKey&&(a===l[0]||!f.contains(a))){e.preventDefault();l[l.length-1].focus();}else if(!e.shiftKey&&(a===l[l.length-1]||!f.contains(a))){e.preventDefault();l[0].focus();}}};
  window.dtModal=function dtModal(on){const f=$("#dtFold");if(!f)return;let bk=$("#dtBack");
    if(on){stats.area("droptest");if(f.classList.contains("dtmodal"))return;opener=document.activeElement;was=f.open;
      if(!bk){bk=document.createElement("div");bk.id="dtBack";bk.addEventListener("mousedown",()=>dtModal(false));f.before(bk);}
      f.open=true;f.classList.add("dtmodal");f.setAttribute("role","dialog");f.setAttribute("aria-modal","true");f.setAttribute("aria-label","Drop Tester & screenshot check");bk.hidden=false;document.body.classList.add("dtlock");
      document.addEventListener("keydown",onKey,true);renderDrops();const c=$("#dtClose");if(c)c.focus();}
    else{if(!f.classList.contains("dtmodal"))return;f.classList.remove("dtmodal");f.removeAttribute("role");f.removeAttribute("aria-modal");f.removeAttribute("aria-label");f.open=was;if(bk)bk.hidden=true;document.body.classList.remove("dtlock");
      document.removeEventListener("keydown",onKey,true);const b=opener;if(b&&b.focus&&document.contains(b))b.focus({preventScroll:true});}};}
const dtModal=on=>window.dtModal(on);
{const c=$("#dtClose");if(c)c.onclick=()=>dtModal(false);}
function setView(v){if(v==="test"){openDropTest();return;}if(v!=="modules"&&inWs()){wsUi.leave();$("#mdPage").hidden=false;renderEditor();}V.view=v;
  if(v==="edit"&&dtOpen()){renderDrops();}if(v==="io"){renderOut();}if(v==="edit"&&EZ.m==="easy"){ezRefresh();}}
function shadowOf(i){for(let k=0;k<i;k++)if(covers(F.rules[k],F.rules[i]))return k;return -1;}
function badges(r){
  const b=[];if(r.type)b.push(["cls",nameOf("type",r.type)]);if(r.rarity)b.push(["rar",nameOf("rarity",r.rarity)]);if(r.level)b.push(["lvl","Level "+nameOf("level",r.level).toLowerCase()]);
  if(r.line||r.quality||r.count){const n=r.count+1;b.push(["afx",n+"+ "+(r.line?nameOf("line",r.line)+" ":"")+(n>1?"affixes":"affix")+(r.quality?" · "+nameOf("quality",r.quality).toLowerCase():"")]);}
  moreParts(r,"many").forEach(x=>b.push(["more",x])); /* longer lists are named in their own line, see rowLists */
  if(!b.length&&!ruleLists(r).length)b.push(["any",ALL_GEAR]);
  if((r.extra&&r.extra.length)||hasRaw(r))b.push(["more","Unknown fields (ignored in Drop Tester)"]);
  return b.map(x=>`<span class="b ${x[0]}">${esc(x[1])}</span>`).join("");
}
/* the example item a rule is drawn with (rows, ground preview, hover card): taken from the rule's reds, bases or item type, and steady for the same conditions */
const SAMPLES=new Map();
function sampleItem(r){
  const rn=mlist(r,"rn"),bs=mlist(r,"b"),red=mval(r,"r")==="1"||r.rarity===5;
  const key=[r.type,r.rarity,r.colour,r.action,r.level,rn[0],bs[0],red].join();
  let it=SAMPLES.get(key);
  if(!it){
    let h=0;for(const ch of key)h=(h*31+ch.charCodeAt(0))>>>0;
    const pick=l=>l.length?l[h%l.length]:null,has=i=>artOf({baseId:i});
    const u=rn.length?UNIQUES.find(x=>x.id===rn[0]):red?pick(UNIQUES.filter(x=>artOf({redId:x.id,baseId:x.base})&&baseInType(r.type,x.base))):null;
    let b=u?BASE_BY_ID[u.base]:BASE_BY_ID[bs.find(has)||bs[0]];
    if(!b){
      const t=r.type,good=f=>pick(BASES.filter(x=>!x.variant&&has(x.id)&&f(x)));
      if(t===33)b=BASE_BY_ID.dwarven_rune;
      else if(t===13)b=pick(BASES.filter(x=>x.variant==="ct"&&has(x.id)))||good(x=>x.kind==="ring");
      else if(t===17)b=null;
      else if(t===4||t===16)b=good(x=>x.kind==="chest"||x.kind==="helm");
      else if(!lineFit(t)){const k=["helm","ring","boots","chest","gloves","weapon","amulet","belt"][h%8];b=good(x=>x.kind===k);}
      else b=good(x=>baseInType(t,x.id));
    }
    it={redId:u?u.id:undefined,baseId:b?b.id:undefined,kind:b?b.kind:"",rar:u?"U":[null,"N","M","M","R","R"][r.rarity]||"R",gem:r.type===17};
    SAMPLES.set(key,it);
  }
  return it;
}
function sampleName(r){const it=sampleItem(r);if(it.redId)return REDD[it.redId]||it.redId;if(it.baseId)return BASED[it.baseId]||it.baseId;return it.gem?"Skill Gem":"Iron Visage";}
const isGone=r=>r.action===0||r.action===4||r.action===5;
/* the label as the game draws it: filter colour for a highlight, else the rarity look (js/item-art.js) */
const lootLabel=r=>`<span class="rgl glbl g-${glyphOf(sampleItem(r))}" style="${lookVars(sampleItem(r).rar,isHl(r.action)?r.colour:null)}" data-noi18n>${esc(sampleName(r))}</span>`;
/* beam and label on the ground (no item picture in the Rule Editor, Mathies 01.01.2027) */
const lootHTML=r=>`${r.action===3?`<i class="rgbeam" style="--c:${colOf(r.colour)[2]}"></i>`:""}${lootLabel(r)}`;
function labelHTML(r){
  if(r.action===0)return`<span class="hint"><i>Hidden: no label on the ground</i></span>`;
  if(r.action===4)return`<span class="hint"><i>Sold: no label on the ground</i></span>`;
  if(r.action===5)return`<span class="hint"><i>Salvage: no label on the ground (not confirmed)</i></span>`;
  return `<span class="rg big">${lootHTML(r)}</span>`;
}
/* the rule's drop as it looks on the ground, for its row */
function groundHTML(r){return `<span class="rg${isGone(r)?" gone":""}" aria-hidden="true">${lootHTML(r)}</span>`;}
function visibleRules(){const q=V.q.trim().toLowerCase();return F.rules.map((r,i)=>[r,i]).filter(([r])=>{
  if(V.act&&!r.on)return false;
  if(V.filter==="hide"&&r.action!==0)return false;if(V.filter==="show"&&r.action!==1)return false;if(V.filter==="mark"&&!isHl(r.action))return false;if(V.filter==="sell"&&r.action!==4)return false;
  if(q){const h=(summary(r)+" "+actWord(r.action)+" "+(r.name||"")+" "+ruleLists(r).map(l=>listNames(l).concat(l.ids.map(id=>LIST_EN[l.k][id]||id)).join(" ")).join(" ")).toLowerCase();if(!q.split(/\s+/).every(w=>h.includes(w)))return false;}return true;});}
/* the names in a rule's lists: search text and the line under the rule name */
const LIST_EN={a:LINEN,na:LINEN,b:BASEN,rn:REDN};
const listNames=l=>{const N=l.k==="b"?BASED:l.k==="rn"?REDD:LINED;return l.ids.map(id=>String(N[id]||id));};
const markHit=(t,w)=>{const i=w.length?t.toLowerCase().indexOf(w[0]):-1;return i<0?esc(t):esc(t.slice(0,i))+"<mark>"+esc(t.slice(i,i+w[0].length))+"</mark>"+esc(t.slice(i+w[0].length));};
/* "any of Life, Fire Resistance, Cold Resistance +9 more": the first names of every longer list, search hits first */
function rowLists(r){
  const w=V.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return ruleLists(r).filter(l=>l.ids.length>1).map(l=>{
    const full=[...new Set(listNames(l))].sort((x,y)=>ALPHA([0,x],[0,y])),short=l.k==="a"||l.k==="na"?cutLines(full):full,hits=t=>w.filter(x=>t.toLowerCase().includes(x));
    const all=full.map((t,i)=>({t:short[i],h:hits(t)})).sort((x,y)=>y.h.length-x.h.length),n=Math.max(3,Math.min(6,all.filter(x=>x.h.length).length)),more=all.length-n,top=all[0].h.length;
    return `<span class="rlist"><i>${esc(l.mode)} of</i> <span class="rln" data-noi18n title="${esc(full.join("\n"))}">${all.slice(0,n).map(x=>markHit(x.t,x.h.length===top?x.h:[])).join(", ")}</span>${more>0?` <i>+${more} more</i>`:""}</span>`;}).join("");
}
let hero=null,resumable=false; /* a filter was saved in this browser before this visit */ /* landing header, mounted in init */
let tdUi=null;
function renderRows(){renderRowsRaw();}
function rowBadges(r){const t=document.createElement("template");t.innerHTML=badges(r);const all=[...t.content.children];
  return all.slice(0,TAG_SHOW_MAX).map(x=>x.outerHTML).join("")+(all.length>TAG_SHOW_MAX?`<span class="b any">+${all.length-TAG_SHOW_MAX} more</span>`:"");}
/* beam rules that a weaker rule above takes drops from: rule id -> the id of that rule (filled by chkBadge, shown in the row) */
let DIM=new Map();
function dimHTML(r,i){const k=DIM.has(r.id)?F.rules.findIndex(x=>x.id===DIM.get(r.id)):-1;
  return k>=0&&k<i?`<div class="rhint"><span>Rule ${k+1} catches these first</span><button type="button" class="btn" data-rup="${r.id}">Move above rule ${k+1}</button></div>`:"";}
function rowHTML(r,i,free,hidden){
  const sh=shadowOf(i),AC=["hide","show","highlight","beam","sell","salvage"][r.action]||"show",hex=colOf(r.colour)[2],hl=isHl(r.action),open=S.open&&r.id===S.cur,nm=(r.name||"").trim(),n=i+1;
  const warn=sh>=0?(()=>{const k=coverKind(F.rules[sh],r),N=sh+1;return `<span class="shadow ${k==="opposite"?"conf":""}" title="Rule ${N} is active, comes first and matches at least these items, so this rule may never apply. ${k==="same"?"Both do the same, so this rule is redundant.":k==="similar"?"Both have a similar result, only the look or the kind of hiding differs.":"The two rules do different things, so this one is probably not working as you intend."} Check the order.">${k==="same"?"Redundant: rule "+N+" does the same":k==="similar"?"Covered by rule "+N+" (similar result)":"Overridden by rule "+N+" (different action)"}</span>`;})():"";
  return `<div class="rc ${r.id===S.cur?"sel":""} ${open?"open":""} ${r.on?"":"off"}" data-rid="${r.id}" ${hidden?"hidden":""}>
   <span class="grip" ${free?`title="Drag to reorder (Alt+Shift+Up or Down)"`:`title="Reordering is off in this view"`} aria-hidden="true">${li("grip-vertical")}</span>
   <span class="nb">#${n}</span>
   <button type="button" class="pickb" data-pick="${r.id}" aria-expanded="${open}" aria-label="Edit rule ${n}${nm?" ("+esc(nm)+")":""}: ${esc(summary(r))}">${groundHTML(r)}<span class="conds">${nm?`<span class="rname">${esc(nm)}</span>`:""}<span class="bd">${rowBadges(r)}</span>${rowLists(r)}${warn}</span></button>
   <span class="qa"><span class="action-badge action-badge--${r.on?AC:"off"}">${r.on?actWord(r.action):"Off"}</span>${hl?`<button type="button" class="qb qcol" data-qcol="${r.id}" aria-expanded="${S.pal===r.id}" aria-label="Rule ${n}: highlight colour ${colOf(r.colour)[1]}" title="Highlight colour: ${colOf(r.colour)[1]}"><span class="color-dot" style="background:${hex}"></span></button><button type="button" class="qb qbeam" data-qbeam="${r.id}" aria-pressed="${r.action===3}" aria-label="Rule ${n}: light beam" title="Light beam">${li("sparkles")}</button>`:`<span class="qb gap"></span><span class="qb gap"></span>`}<input class="sw sm" type="checkbox" data-on="${r.id}" ${r.on?"checked":""} aria-label="Rule ${n} active"><span class="rchev" aria-hidden="true">${li("chevron-right")}</span></span>
   ${hl&&S.pal===r.id?`<div class="qpal" role="group" aria-label="Highlight colour">${COLOURS.map(c=>`<button type="button" class="swc" style="--c:${c[2]}" data-qset="${r.id},${c[0]}" aria-pressed="${r.colour===c[0]}" aria-label="${c[1]}" title="${c[1]}"></button>`).join("")}<span class="qpn">${colOf(r.colour)[1]}</span></div>`:""}${dimHTML(r,i)}</div>`;
}
const secIds=s=>F.rules.slice(s.from,s.to+1).map(r=>r.id),isShut=s=>secIds(s).every(id=>S.shut.has(id));
const secHTML=(s,shut,free,shown)=>`<button type="button" class="sech" data-sec="${s.key}" aria-expanded="${!shut}" ${free?"":"disabled"}>${li("chevron-right")}<b>${SECTION_NAMES[s.kind]}</b><span class="secn">${free?s.count+(s.count===1?" rule":" rules"):shown+" of "+s.count+" shown"} · ${s.active} active · #${s.from+1}${s.to>s.from?"–#"+(s.to+1):""}</span></button>`;
/* split rules (n/m) as one row that opens; a group with a warning starts open */
const grpOpen=g=>{const v=S.grp.get(g.key);return v!==undefined?v:F.rules.slice(g.from,g.to+1).some((r,i)=>shadowOf(g.from+i)>=0);};
const grpHTML=(g,open,hidden)=>{const l=F.rules.slice(g.from,g.to+1),r=l[0],ks=ruleLists(r),k=ks.length===1?ks[0].k:"",n=k?new Set(l.flatMap(x=>mlist(x,k))).size:0,AC=["hide","show","highlight","beam","sell","salvage"][r.action]||"show";
  return `<button type="button" class="sech grph" data-grp="${esc(g.key)}" data-first="${r.id}" aria-expanded="${open}" ${hidden?"hidden":""}>${li("chevron-right")}<span class="nb">#${g.from+1}–#${g.to+1}</span>${groundHTML(r)}<b>${esc(g.name)}</b><span class="secn">${n?n+" "+({b:"bases",rn:"reds"}[k]||"affixes")+" in "+l.length+" rules":l.length+" rules"}</span><span class="action-badge action-badge--${r.on?AC:"off"}">${r.on?actWord(r.action):"Off"}</span>${isHl(r.action)?`<span class="color-dot" style="background:${colOf(r.colour)[2]}"></span>`:""}</button>`;};
let SECS=[];
function renderRowsRaw(){
  if(window.hideRuleTip)window.hideRuleTip();
  {const o=$("#chkOut");if(o)o.innerHTML="";}
  const list=visibleRules(),free=V.filter==="all"&&!V.q.trim()&&!V.act,box=$("#rows"),wrap=$("#edWrap");
  SECS=sectionsOf(F.rules);
  const anyShut=free&&SECS.some(isShut),canMove=free&&F.rules.length>1;
  box.classList.toggle("canmove",canMove);if(rowSortable)rowSortable.option("disabled",!canMove);
  const shownSet=new Set(list.map(x=>x[1]));
  const parts=[];let edVisible=false;
  const GRP=free?ruleGroups(F.rules):[];
  SECS.forEach(s=>{
    const inSec=list.filter(([,i])=>i>=s.from&&i<=s.to);if(!inSec.length)return;
    const shut=free&&isShut(s);
    parts.push(secHTML(s,shut,free,inSec.length));
    for(let i=s.from;i<=s.to;i++)if(shownSet.has(i)){const r=F.rules[i],g=GRP.find(x=>i>=x.from&&i<=x.to),gOpen=!g||grpOpen(g);if(g&&i===g.from)parts.push(grpHTML(g,gOpen,shut));if(!shut&&gOpen&&S.open&&r.id===S.cur)edVisible=true;parts.push(rowHTML(r,i,canMove,shut||!gOpen));}
  });
  if(!list.length)parts.push(`<div class="hint norules u-padding-18px-text-align-center">${F.rules.length?'No rules match. <div class="u-margin-top-12px"><button type="button" class="btn" data-clearf="1">Clear search and filters</button></div>':"No rules. The game shows everything."}</div>`);
  /* the editor node never leaves the list: rows are rebuilt around it, so a field in it keeps its focus */
  /* a row whose HTML did not change keeps its node (no new icons, translation or layout for it); a node that something else has styled since is drawn again */
  const old=new Map();[...box.children].forEach(c=>{if(c!==wrap&&c.__h&&c.className===c.__c&&!c.getAttribute("style"))old.set(c.__h,c);});
  const tpl=document.createElement("template"),mk=h=>{const o=old.get(h);if(o){old.delete(h);return o;}tpl.innerHTML=h;const n=tpl.content.firstElementChild;n.__h=h;n.__c=n.className;return n;};
  const nodes=parts.map(mk),at=edVisible?nodes.findIndex(c=>c.dataset.rid===S.cur):nodes.length-1,keep=new Set(nodes);
  [...box.children].forEach(c=>{if(c!==wrap&&!keep.has(c))c.remove();});
  let p=box.firstChild;const put=n=>{if(n===p)p=p.nextSibling;else box.insertBefore(n,p);};
  nodes.slice(0,at+1).forEach(put);p=wrap.nextSibling;nodes.slice(at+1).forEach(put);
  wrap.hidden=!(edVisible||!F.rules.length);
  {const nav=$("#secNav");if(nav)nav.innerHTML=SECS.map(s=>`<button type="button" data-go="${s.key}"><span>${SECTION_NAMES[s.kind]}</span><span class="secc">${s.count}</span></button>`).join("");}
  $("#actCount").textContent=F.rules.filter(r=>r.on).length+" of "+F.rules.length+" rules active";
  $("#rhint").textContent=free?"The numbers show the order the game checks the rules. The top matching rule decides.":"Filtered view. Clear the search and choose All to reorder rules.";
  {const b=$("#secAll");b.textContent=anyShut?"Open all sections":"Collapse all sections";b.disabled=!free||!F.rules.length;}
  {const box=$("#secCols");if(box&&!box.contains(document.activeElement)){box.innerHTML=`<span class="lab">Colour by section</span>`+SECTION_COLOUR_KINDS.map(k=>{const c=sectionColour(F.rules,k);return `<label class="seccol"><span>${esc(SECTION_NAMES[k])}</span><span class="selwrap"><select data-seccol="${k}" ${c===null?"disabled":""}><option value="">${c===-1?"Mixed":"Choose…"}</option>${COLOURS.map(x=>`<option value="${x[0]}" ${x[0]===c?"selected":""}>${esc(x[1])}</option>`).join("")}</select></span></label>`;}).join("")+`<button type="button" class="hlp" data-help="seccol" aria-label="Help: Colour by section" aria-expanded="false">?</button>`;}}
  icRefresh();
}
/* open the section a rule sits in */
function revealRule(id){const i=F.rules.findIndex(r=>r.id===id);if(i<0)return;const s=sectionsOf(F.rules).find(x=>i>=x.from&&i<=x.to);if(s)secIds(s).forEach(x=>S.shut.delete(x));const g=ruleGroups(F.rules).find(x=>i>=x.from&&i<=x.to);if(g)S.grp.set(g.key,true);}
/* open or close the editor under a row; the clicked row keeps its place on screen */
function openRule(id,open){
  const row=()=>document.querySelector('#rows .rc[data-rid="'+id+'"]'),before=row(),top=before?before.getBoundingClientRect().top:null;
  const had=document.activeElement&&before&&before.contains(document.activeElement);
  S.cur=id;S.open=open;S.pal=null;renderRows();renderEditor();
  const after=row();if(after&&top!==null){window.scrollBy(0,after.getBoundingClientRect().top-top);if(had)after.querySelector(".pickb").focus({preventScroll:true});}
}
/* ---- rule hover preview: which named lines / mods / conditions one rule covers (fixed box, ignores the pointer, never moves the page) ---- */
const TIPMAX=8;
function tipList(r,k,N){const seen=new Set(),out=[];mlist(r,k).forEach(id=>{const t=String(N[id]||id);if(!seen.has(t)){seen.add(t);out.push(t);}});return out.sort((x,y)=>ALPHA([0,x],[0,y]));}
function condParts(r){
  const p=[];
  if(r.type)p.push(nameOf("type",r.type));
  if(r.rarity)p.push(nameOf("rarity",r.rarity));
  if(r.level)p.push("Level "+nameOf("level",r.level).toLowerCase());
  if(r.line||r.quality||r.count){const n=r.count+1;p.push(n+"+ "+(r.line?nameOf("line",r.line)+" ":"")+(n>1?"affixes":"affix")+(r.quality?" · "+nameOf("quality",r.quality).toLowerCase():""));}
  return p.concat(moreParts(r,true));
}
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
const tipRgb=r=>r.on&&isHl(r.action)?colOf(r.colour)[2].slice(1).match(/../g).map(x=>parseInt(x,16)).join():"148,163,184";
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
/* order check: runs sample drops (random ones plus every quick-spawn class) through the rules and reports rules that never decide anything */
function renderAdvExport(){
  const b=$("#copyAdv");if(!b)return;
  const em=typeof EZ!=="undefined"&&!!EZ&&EZ.m==="easy",n=em?(simRules().n||F.rules.length):F.rules.length,over=n>MAX_RULES;
  b.textContent=over?"Copy filter code ("+n+" / "+MAX_RULES+")":"Copy filter code";b.classList.toggle("over",over);
  const t=$("#copyTop");if(t){t.textContent=b.textContent;t.classList.toggle("over",over);}
  b.title=over?(em?"The Quick Setup preview has ":"Your active filter has ")+n+" rules, but the game takes "+MAX_RULES+". It will not be copied from Quick Setup.":"Copies your active filter ("+n+" rule"+(n===1?"":"s")+"). In Quick Setup it copies the Quick Setup preview.";
}
function renderHead(){presetShow();if(typeof hero!=="undefined"&&hero&&hero.resume)hero.resume(resumable?F.rules.length:0);chkBadge();renderAdvExport();if(typeof renderMD==="function")renderMD();ui.count=F.rules.length;}

/* ---- editor ---- */
const chipRow=(k,r)=>`<div class="chips">${T[k].map(o=>`<button type="button" class="cb2" data-set="${k},${o[0]}" aria-pressed="${r[k]===o[0]}">${esc(o[1])}</button>`).join("")}</div>`;
const segRow=(k,r,lab,help)=>`<div><div class="labrow"><span class="lab">${lab}</span>${help?hb(help):""}</div><div class="seg" role="group" aria-label="${lab}">${T[k].map(o=>`<button type="button" data-set="${k},${o[0]}" aria-pressed="${r[k]===o[0]}">${esc(o[1])}</button>`).join("")}</div></div>`;
function sel(k,r){return `<div class="selwrap"><select id="f-${k}" data-f="${k}">${T[k].map(o=>`<option value="${o[0]}" ${r[k]===o[0]?"selected":""}>${esc(o[1])}</option>`).join("")}${T[k].some(o=>o[0]===r[k])?"":`<option value="${r[k]}" selected>value ${r[k]}</option>`}</select></div>`;}
const msel=(id,key,val,opts)=>{const has=opts.some(o=>String(o[0])===String(val));return `<div class="selwrap${val===""||String(val)==="0"?"":" chg"}"><select id="${id}" ${key}>${opts.map(o=>`<option value="${o[0]}" ${String(o[0])===String(val)?"selected":""}>${esc(o[1])}</option>`).join("")}${has?"":`<option value="${esc(val)}" selected>value ${esc(val)}</option>`}</select></div>`;};
const chgMark=t=>{const w=t.closest(".selwrap");if(w)w.classList.toggle("chg",!(t.value===""||t.value==="0"));};
const nOpts=(any,f)=>[["",any]].concat([1,2,3,4,5,6].map(n=>[n,f(n)]));
const lvOpts=(any,f)=>[["0",any]].concat(LVSTEPS.map(v=>[v,f(v)]));
/* "local" lines roll on the weapon itself; the Attack-Damage variants roll on gloves, quivers, rings, amulets and boots. The picker says so (label suffix and a "?"), the code and the names in rules do not change. */
const LOCAL_LINE=id=>/(_added_local|^phys_inc_local)$/.test(id);
const ATTACK_LINE=id=>/^attack_added_(phys|fire|cold|lightning)$/.test(id);
const lineExtra=id=>LOCAL_LINE(id)?" (local)":"";
const lineWhere=id=>{if(LOCAL_LINE(id))return "Local: rolls on the weapon itself, e.g. on a bow (not on quivers).";if(ATTACK_LINE(id)){const a=AFF.find(x=>x.id===id);const w=a?a.tags.filter(t=>/^(Gloves|Quiver|Ring|Amulet|Boots)$/.test(t)).map(t=>t.toLowerCase()+(t==="Boots"?"":"s")).join(", "):"gloves, quivers, rings, amulets";return "Applies to "+w+" (e.g. quivers for bows), not to the weapon itself.";}return "";};
const PK={b:{title:"Base",list:()=>DATA.bases,name:BASEN,disp:BASED,ph:"Type a base name"},a:{title:"Named affix",list:()=>DATA.lines.map(x=>[x[1],x[0]]),name:LINEN,disp:LINED,ph:"Type an affix, like life or fire"},na:{title:"Not these affixes",list:()=>DATA.lines.map(x=>[x[1],x[0]]),name:LINEN,disp:LINED,ph:"Type an affix that must NOT be on the item"},rn:{title:"Named red",list:()=>DATA.reds,name:REDN,disp:REDD,ph:"Type a red name"}};
S.pk={b:"",a:"",na:"",rn:""};S.fit=1;S.baseFit=true;S.redBase=true;S.sc=""; /* named-line list (default 1, so choosing an item type filters at once): 0 all mods, 1 can roll on the rule's item type, 2 only on it */
S.added=new Set(); /* conditions opened by hand, "ruleId:key" */
/* what the sample drops can produce: other bases and reds still go into the code, but the drop test never shows them */
const SAMPLE={b:new Set(BASES.map(b=>b.id).concat(VAR_IDS,SPECIAL.map(b=>b.id),["dwarven_rune"])),rn:new Set(UNIQUES.map(u=>u.id))};
/* saved pick lists: only in this browser, not part of the filter code; applying one copies its ids into the rule (max 12 lines, 12 bases, 12 reds) */
const PL={load(){try{const raw=JSON.parse(localStorage.getItem("oathfilter-lists")||"{}");if(!raw||typeof raw!=="object"||Array.isArray(raw))return {};const out={};for(const [k,v] of Object.entries(raw)){if(!Array.isArray(v))continue;out[k]=v.filter(x=>x&&typeof x==="object"&&typeof x.n==="string"&&Array.isArray(x.ids)&&x.ids.every(id=>typeof id==="string"));}return out;}catch(e){return {};}},save(o){try{localStorage.setItem("oathfilter-lists",JSON.stringify(o));}catch(e){}}};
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
/* conditions of the rule editor: only used (or just added) ones are shown, the rest is offered as "+ condition". Nothing is offered that cannot work (idol: no item level, sockets, defence, grade; no reds on Normal/Magic/Rare, Core-touched, Riven Lines), but a set value always stays visible. */
const unset=v=>v===""||String(v)==="0";
const noRedFor=r=>r.type===13||(r.rarity>=1&&r.rarity<=4)||mval(r,"t")==="6";
const isIdol=r=>r.type===14,normalOnly=r=>r.rarity===1;
const rng=(r,k)=>!unset(mrng(r,k)[0])||!unset(mrng(r,k)[1]);
const has=(r,...ks)=>ks.some(k=>!unset(mval(r,k)));
const fieldM=(r,k,label,opts)=>{const v=mval(r,k);return `<div><label class="lab" for="m-${k}">${label}</label>${msel("m-"+k,`data-m="${k}"`,v==="0"?"":v,opts)}</div>`;};
const rangeF=(r,k,a,b,from,to)=>{const[lo,hi]=mrng(r,k);return `<div><label class="lab" for="m-${k}0">${a}</label>${msel("m-"+k+"0",`data-mr="${k},0"`,lo,lvOpts(from[0],from[1]))}</div><div><label class="lab" for="m-${k}1">${b}</label>${msel("m-"+k+"1",`data-mr="${k},1"`,hi,lvOpts(to[0],to[1]))}</div>`;};
const CONDS=[
  {k:"line",n:"Affix group",used:r=>!!r.line,clr:r=>r.line=0,html:r=>`<div><label class="lab" for="f-line">Affix group</label>${sel("line",r)}</div>`},
  {k:"count",n:"Affixes needed",used:r=>!!r.count,ok:r=>!normalOnly(r),clr:r=>r.count=0,html:r=>segRow("count",r,"Affixes needed")},
  {k:"quality",n:"Roll quality",used:r=>!!r.quality,ok:r=>!normalOnly(r),clr:r=>r.quality=0,html:r=>segRow("quality",r,"Roll quality","roll")},
  {k:"a",n:"Named affixes",used:r=>!!mlist(r,"a").length,clr:r=>{msetList(r,"a",[]);mset(r,"all","");mset(r,"an","");},html:r=>pickHTML(r,"a")},
  {k:"na",n:"Not these affixes",used:r=>!!mlist(r,"na").length,clr:r=>msetList(r,"na",[]),html:r=>pickHTML(r,"na")},
  {k:"tier",n:"Affix tier",used:r=>has(r,"t","n","k"),clr:r=>["t","n","k"].forEach(k=>mset(r,k,"")),html:r=>`<div class="mgrid mg3">${fieldM(r,"t","Tier",[["","Any tier"],[1,"T1 lines"]].concat([2,3,4,5].map(n=>[n,"T"+n+" or better"]),[[6,"Riven Lines"]]))}${fieldM(r,"n","Affixes of that tier",nOpts("Any affixes",n=>n+"+ affixes"))}${fieldM(r,"k","Count affixes of type",[["","Prefixes and suffixes"],[1,"Prefix affixes only"],[2,"Suffix affixes only"]])}</div>`},
  {k:"level",n:"Item level",used:r=>!!r.level||rng(r,"i"),clr:r=>{r.level=0;msetRng(r,"i",0,0);},html:r=>`<div class="mgrid mg3"><div><label class="lab" for="f-level">Item level</label>${sel("level",r)}</div>${isIdol(r)&&!rng(r,"i")?"":rangeF(r,"i","Item level from","Item level to",["Any item level",v=>"Item level "+v+"+"],["No max item level",v=>"Item level "+v+" or lower"])}</div>`},
  {k:"q",n:"Required level",used:r=>rng(r,"q"),ok:r=>!isIdol(r),clr:r=>msetRng(r,"q",0,0),html:r=>`<div class="mgrid">${rangeF(r,"q","Required level from","Required level to",["Any required level",v=>"Requires level "+v+"+"],["No max required level",v=>"Requires level "+v+" or lower"])}</div>`},
  {k:"b",n:"Bases",used:r=>!!mlist(r,"b").length,clr:r=>{msetList(r,"b",[]);mset(r,"nb","");},html:r=>pickHTML(r,"b")},
  {k:"r",n:"Red",used:r=>has(r,"r"),ok:r=>!noRedFor(r),clr:r=>mset(r,"r",""),html:r=>`<div class="mgrid">${fieldM(r,"r","Red",[["","Red or not"],[1,"Reds only"],[2,"Chase reds"]])}</div>`},
  {k:"rn",n:"Named reds",used:r=>!!mlist(r,"rn").length,ok:r=>!noRedFor(r),clr:r=>{msetList(r,"rn",[]);mset(r,"nr","");},html:r=>pickHTML(r,"rn")},
  {k:"d",n:"Defence type",used:r=>has(r,"d"),ok:r=>!isIdol(r),clr:r=>mset(r,"d",""),html:r=>`<div class="mgrid">${fieldM(r,"d","Defence type",[["","Any defence type"],[1,"Armour"],[2,"Evasion"],[3,"Energy shield"],[4,"Armour + Evasion"],[5,"Armour + Energy shield"],[6,"Evasion + Energy shield"]])}</div>`},
  {k:"s",n:"Sockets",used:r=>has(r,"s"),ok:r=>!isIdol(r),clr:r=>mset(r,"s",""),html:r=>`<div class="mgrid">${fieldM(r,"s","Sockets",nOpts("Any sockets",n=>n+"+ sockets"))}</div>`},
  {k:"g",n:"Grade",used:r=>has(r,"g","gx"),ok:r=>!isIdol(r),clr:r=>{mset(r,"g","");mset(r,"gx","");},html:r=>`<div class="mgrid">${fieldM(r,"g","Grade",[["","Any grade"],[50,"Grade 50+"],[70,"Grade 70+"],[90,"Truesworn"]])}${fieldM(r,"gx","Top grade",[["","Any top grade"],[50,"Under grade 50"],[70,"Under grade 70"],[90,"Under grade 90"]])}</div>`},
  {k:"u",n:"Unsworn",used:r=>has(r,"u"),clr:r=>mset(r,"u",""),html:r=>`<div class="mgrid">${fieldM(r,"u","Unsworn",[["","Unsworn or not"],[1,"Not unsworn"],[2,"Unsworn only"]])}</div>`},
  {k:"rt",n:"Gear or runes",used:r=>has(r,"rt"),clr:r=>mset(r,"rt",""),html:r=>`<div class="mgrid">${fieldM(r,"rt","Gear or runes",[["","Gear row"]].concat([1,2,3,4,5,6].map(n=>[n,"Runes up to T"+n])))}</div><p class="hint u-margin-4px-0-0">Runes up to a tier turns this rule into a rune rule.</p>`}
];
/* shown = set in the rule, or opened by hand while this rule is open */
const condShown=(c,r)=>c.used(r)||(S.added.has(r.id+":"+c.k)&&(!c.ok||c.ok(r)));
const condSig=r=>CONDS.map(c=>condShown(c,r)?"2":!c.ok||c.ok(r)?"1":"0").join("")+(isIdol(r)?"i":"");
/* keep every list, and the page, exactly where the user is across a re-render; anchor = a list whose on-screen position must not move */
function keepScroll(fn,anchor){
  const wx=window.scrollX,wy=window.scrollY,ae=document.activeElement,fid=ae&&ae.id&&ae.closest&&ae.closest("#editor")?ae.id:"",fset=ae&&ae.dataset&&ae.closest&&ae.closest("#editor")?ae.dataset.set:"",
    ss=fid&&ae.selectionStart!=null?[ae.selectionStart,ae.selectionEnd]:null,
    lists=$$(".pklist,#rows,#drops").map(l=>[l.id,l.scrollTop]),a=anchor?$(anchor):null,top=a?a.getBoundingClientRect().top:0;
  fn();
  lists.forEach(([id,st])=>{const l=id&&document.getElementById(id);if(l)l.scrollTop=st;});
  if(window.scrollX!==wx||window.scrollY!==wy)window.scrollTo({left:wx,top:wy,behavior:"instant"});
  if(a){const b=$(anchor);if(b){const dy=b.getBoundingClientRect().top-top;if(dy)window.scrollBy({left:0,top:dy,behavior:"instant"});}}
  if(fset){const f=$('#editor [data-set="'+fset+'"]');if(f)f.focus({preventScroll:true});}
  if(fid){const f=document.getElementById(fid);if(f&&f!==document.activeElement){f.focus({preventScroll:true});if(ss&&f.setSelectionRange)try{f.setSelectionRange(ss[0],ss[1]);}catch(e){}}}
}
function renderEditor(anchor){keepScroll(renderEditorRaw,typeof anchor==="string"?anchor:null);}
function renderEditorRaw(){
  const r=curRule(),ed=$("#editor"),i=F.rules.indexOf(r);
  $("#edTitle").textContent=r?"Rule Editor · rule "+(i+1):"Rule Editor";
  if(!r){ed.innerHTML=`<p class="hint">No rule selected. The game shows everything while there are no rules.</p><div class="u-margin-top-16px"><button type="button" class="btn gold" id="addRule">Add new rule</button></div>`;return;}
  CONDS.forEach(c=>{if(c.used(r))S.added.add(r.id+":"+c.k);}); /* a condition set to "Any" stays in place until it is removed */
  ed.dataset.sig=condSig(r);
  const shown=CONDS.filter(c=>condShown(c,r)),free=CONDS.filter(c=>!condShown(c,r)&&(!c.ok||c.ok(r)));
  ed.innerHTML=`
   <div class="edtop"><div class="edname"><label class="lab" for="f-name">Rule name (optional)</label><input id="f-name" class="field" type="text" maxlength="${NAME_MAX}" placeholder="e.g. Good rares" value="${esc(r.name||"")}" autocomplete="off" title="Only for you. Names stay in this browser and in saved local filters. They are never part of the game code."></div><label class="edon"><input id="f-on" class="sw" type="checkbox" ${r.on?"checked":""}> Rule is active</label><span class="hint" id="posInfo"></span></div>
   <div class="edgrid">
   <section class="edbox" aria-labelledby="h-which"><h4 id="h-which" class="edh">Which items?</h4>
    <span class="lab">Rarity</span>${chipRow("rarity",r)}
    <div class="u-margin-top-12px"><label class="lab" for="f-type">Item type</label>${sel("type",r)}</div>
    ${shown.map(c=>`<div class="cond" data-cond="${c.k}">${c.k==="count"||c.k==="quality"?`<div class="${normalOnly(r)?"dim":""}">${c.html(r)}</div>`:c.html(r)}<button type="button" class="cx" data-cdel="${c.k}" aria-label="Remove condition" title="Remove condition">${li("x")}</button></div>`).join("")}
    <p class="hint lknote" id="qcNote" ${normalOnly(r)&&(r.quality||r.count)?"":"hidden"}>${li("info")}Normal items have no affixes, so Roll quality and Affixes needed do not apply to them. Your settings stay saved.</p>
    ${free.length?`<div class="addc"><div class="hrow"><span class="lab">Add a condition</span>${hb("more")}</div><div class="chips">${free.map(c=>`<button type="button" class="cb2 addb" data-cadd="${c.k}">${c.n}</button>`).join("")}</div></div>`:""}
   </section>
   <section class="edbox" aria-labelledby="h-what"><h4 id="h-what" class="edh">What happens?</h4>
    <div class="hrow u-margin-bottom-6px-justif-641f8f">${hb("hide")}${hb("sell")}</div><div class="seg actseg" role="group" aria-label="Action">${T.action.map(o=>`<button type="button" data-set="action,${o[0]}" aria-pressed="${r.action===o[0]}">${o[1]}</button>`).join("")}</div>
    <div class="hint u-margin-top-6px" id="actHint"></div>
    <p class="hint lknote" id="lkNote" hidden>Not used: hidden and sold items show no label and play no sound.</p>
    <div id="lookWrap"><div id="lookBox" class="u-margin-top-10px"><span class="lab">Highlight colour</span><div class="swatches">${COLOURS.map(c=>`<button type="button" class="swc" style="--c:${c[2]}" data-col="${c[0]}" aria-pressed="${r.colour===c[0]}" aria-label="${c[1]}" title="${c[1]}"></button>`).join("")}</div></div>
    <div class="u-margin-top-10px"><label class="lab" for="f-sound">Sound</label><div style="display:flex;gap:8px;align-items:center"><div class="u-flex-1-1-auto">${sel("sound",r)}</div><button type="button" class="btn" id="sndPlay" title="Play this sound">${li("play")}Play</button></div><p class="hint u-margin-4px-0-0" id="sndMsg" role="status" aria-live="polite"></p></div>
    <div class="u-margin-top-10px"><span class="lab">Ground preview</span><div class="ground" id="ground"></div></div></div>
    <p class="rsum" id="rsum" aria-live="polite"></p>
   </section></div>
   ${(r.extra&&r.extra.length)||hasRaw(r)?`<div class="flag">This rule has fields this page does not know. They stay in the export as they are.</div>`:""}
   ${inWs()?"":`<div class="edfoot"><button type="button" class="btn" data-mv="-1" ${i>0?"":"disabled"}>${li("arrow-up")}Move up</button><button type="button" class="btn" data-mv="1" ${i<F.rules.length-1?"":"disabled"}>${li("arrow-down")}Move down</button><button type="button" class="btn" id="dupRule">${li("copy")}Duplicate</button><span></span><button type="button" class="btn" id="addRule">${li("plus")}Add new rule</button><button type="button" class="btn danger" id="delRule">${li("trash")}Remove rule</button></div>`}`;
  syncEditor();
  ["b","a","na","rn"].forEach(renderPickList);
}
function syncEditor(){
  const r=curRule();if(!r||!$("#f-on"))return;
  if($("#editor").dataset.sig!==condSig(r)){renderEditor();return;}
  $("#posInfo").textContent="Rule "+(F.rules.indexOf(r)+1)+" of "+F.rules.length;
  $$("#editor [data-set]").forEach(b=>{const[k,v]=b.dataset.set.split(",");b.setAttribute("aria-pressed",r[k]===+v);});
  $$("#editor [data-col]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.col===r.colour));
  $("#qcNote").hidden=!(normalOnly(r)&&(r.quality||r.count));
  $("#lookBox").hidden=r.action===1;const dim=r.action===0||r.action===4||r.action===5;$("#lookWrap").classList.toggle("dim",dim);$("#lkNote").hidden=!dim;
  {const c=condParts(r),sm=$("#rsum");if(sm)sm.textContent=actWord(r.action)+": "+(c.length?c.join(" · "):"all gear (not Idols or Runes)")+(r.on?"":" (rule is off)");}
  $("#actHint").textContent=["Matching items are hidden, except the always-visible items (see ?).","Matching items are shown as normal.","The item name is drawn in the chosen colour.","Colour plus a light beam on the ground.",COPY.sell,COPY.salvage][r.action]||"";
  for(const b of [$("#addRule"),$("#dupRule")].filter(Boolean)){b.disabled=F.rules.length>=MAX_RULES;b.title=b.disabled?COPY.limit:"";}
  $("#ground").innerHTML=labelHTML(r);
}

/* ---- test ---- */
/* random test flags are shown only when an active rule looks at them, and are marked as test flags */
let _uf=null,_ufr=-1;
function usedFlags(){
  if(_ufr===REV&&_uf)return _uf;const u=new Set();
  F.rules.forEach(r=>{if(!r.on)return;const m=k=>+mval(r,k)||0;
    if(r.type===13)u.add("core");if(r.type===15||m("s"))u.add("sock");if(r.type===16||m("g")||m("gx"))u.add("grade"),r.type===16&&u.add("truesworn");
    if(m("u"))u.add("unsworn");if(m("r"))u.add("chase");if(r.type===4)u.add("runebase");});
  _uf=u;_ufr=REV;return u;
}
let DROPR=[];
function dropHTML(it,e,anim){
  const hc=colOf(e.col)[2];
  const mods=it.label?it.label:it.mods.length?it.mods.map(m=>`${m.lineLabel||m.group} ${m.t0?"Riven":"T"+m.tier}`).join(" · "):it.rar==="U"?"fixed mods":"no mods";
  const uf=usedFlags(),fa=[];
  if(it.core&&uf.has("core"))fa.push("core-touched");if(it.sock&&uf.has("sock"))fa.push(it.sock+" sockets");if(it.kind!=="misc"&&it.grade&&uf.has("grade"))fa.push("base grade "+it.grade);
  if(it.unsworn&&uf.has("unsworn"))fa.push("unsworn");if(it.chase&&uf.has("chase"))fa.push("chase red");if(it.truesworn&&uf.has("truesworn"))fa.push("truesworn");if(it.runebase&&uf.has("runebase"))fa.push("rune base");
  const fl=fa.length?` · <span class="tf" title="Random test flags. Real drops may differ."><span>test flags:</span> ${fa.map(x=>`<span>${x}</span>`).join(", ")}</span>`:"";
  const WD=["hid it","showed it","highlighted it","highlighted it with a beam","sold it","salvaged it"];
  const rule=e.i>=0?`<span class="rn"><b>Rule #${e.i+1}</b>${(DROPR[e.i].name||"").trim()?` “${esc(DROPR[e.i].name.trim())}”`:""} <span>${e.guard?"matched, but the game never hides this item, so it is shown":WD[DROPR[e.i].action]}</span> · ${summary(DROPR[e.i]).split(" · ").map(x=>`<span>${esc(x)}</span>`).join(" · ")}</span>`:`<span class="rn">No matching rule, so it is shown normally</span>`;
  return `<li class="drop ${anim?"in":""}" data-r="${it.rar}" data-v="${e.v}" style="--hc:${hc};${lookVars(it.rar,isHl(e.v)?e.col:null)}"><span class="rar"></span><span class="art" aria-hidden="true">${artOf(it)?`<img src="${artOf(it)}" alt="" width="44" height="44" loading="lazy">`:""}</span>
   <div style="min-width:0"><button type="button" class="nm glbl g-${glyphOf(it)}" data-drop="${it.id}">${esc(dItemName(it))}</button><div class="meta">${it.cls?`<b class="gold-t">${esc(it.cls)}</b> · `:""}${it.kind==="misc"?"":`<span>item level ${it.lvl}</span> · `}<span>${esc(mods)}</span>${fl}</div>${rule}</div>
   <span class="vd" title="${e.guard?"never hidden":e.v===4?COPY.sell:e.v===5?COPY.salvage:""}">${e.guard?"SHOW*":["HIDE","SHOW","HIGHLIGHT","HIGHLIGHT + BEAM","SELL","SALVAGE"][e.v]}</span></li>`;
}
const sellRel=n=>n>0||DROPR.some(r=>r.on&&(r.action===4||r.action===5));
function renderSimNote(sr){
  const el=$("#simNote");if(!el)return;
  let m;
  if(sr.easy)m=ezLinked()?"Simulating: your active filter, which Quick Setup controls ("+sr.rules.length+" rules).":"Simulating: the Quick Setup preview ("+sr.rules.length+" rules), not applied to your active filter yet.";
  else if(sr.n>MAX_RULES)m="Simulating: your active filter ("+F.rules.length+" rules). The Quick Setup preview has "+sr.n+" rules, over the limit of "+MAX_RULES+", so it cannot be simulated.";
  else m="Simulating: your active filter ("+F.rules.length+" rule"+(F.rules.length===1?"":"s")+").";
  el.textContent=m;el.classList.toggle("easysim",!!sr.easy&&!ezLinked());
}
function renderDrops(animId){
  if(!sp.own)setStage(EZ.s.pre||"uber");
  const sr=simRules();DROPR=sr.rules;renderSimNote(sr);
  const t={all:S.items.length,hl:0,show:0,hide:0,sell:0},ev=S.items.map(it=>evalC(it));
  ev.forEach(e=>{if(e.v===0)t.hide++;else if(e.v===4||e.v===5)t.sell++;else if(isHl(e.v))t.hl++;else t.show++;});
  $("#drops").innerHTML=S.items.slice(0,LOG_SHOWN).map((it,k)=>dropHTML(it,ev[k],it.id===animId)).join("");
  /* hidden, sold and salvaged drops stay on the ground, faded and struck through, so they can be clicked and changed */
  const dps=S.items.slice(0,15).map((it,k)=>({it,e:ev[k]})).filter(o=>!S.hlOnly||isHl(o.e.v)).reverse().map(({it,e})=>{const col=isHl(e.v)?e.col:null,off=e.v===0||e.v>3,beam=e.v===3?lookOf(it.rar,col)[0]:off?"":beamOf(it.rar),art=artOf(it);
    return `<div class="dp${off?" off":""}" style="${lookVars(it.rar,col)}">${beam?`<span class="beam${e.v===3?"":" own"}" style="--c:${beam}"></span>`:""}${art?`<img class="dp-art" src="${art}" alt="" width="48" height="48">`:""}<button type="button" class="lbl glbl g-${glyphOf(it)}${off?" off":""}" data-drop="${it.id}">${esc(dItemName(it))}</button></div>`;}).join("");
  $("#scene").innerHTML=dps||`<p class="empty">${S.items.length?"No highlights or beams in the latest drops.":"Press “Drop 1”, “Drop 25” or a Quick spawn button."}</p>`;
  $("#sceneNote").hidden=S.items.length<=15;
  $$("#sceneMode button").forEach(b=>b.setAttribute("aria-pressed",(b.dataset.sm==="hl")===S.hlOnly));
  const n=t.all||1;
  $("#nAll").textContent=t.all;$("#nHl").textContent=t.hl;$("#nShow").textContent=t.show;$("#nHide").textContent=t.hide;$("#nSell").textContent=t.sell;$("#stSell").classList.toggle("zero",!t.sell);{const g=$("#guardNote");if(g)g.hidden=!ev.some(e=>e.guard);}{const sr=sellRel(t.sell);$("#stSell").hidden=!sr;$("#stats").classList.toggle("has-sell",sr);}
  renderHits(ev);
  $("#bHl").style.width=t.hl/n*100+"%";$("#bShow").style.width=t.show/n*100+"%";$("#bHide").style.width=t.hide/n*100+"%";$("#bSell").style.width=t.sell/n*100+"%";
}
/* how often each rule decided, over all samples in the log, and which rules never did */
function renderHits(ev){
  const box=$("#ruleHits");box.hidden=!ev.length;if(!ev.length)return;
  const hits=DROPR.map(()=>0);let none=0,beams=0;
  ev.forEach(e=>{if(e.v===3)beams++;if(e.i>=0)hits[e.i]++;else none++;});
  const label=r=>(r.name||"").trim()?`<span translate="no">${esc(r.name.trim())}</span>`:`<span>${summary(r)}</span>`;
  const rows=hits.map((n,i)=>({n,i})).filter(x=>x.n).sort((a,b)=>b.n-a.n||a.i-b.i);
  const idle=DROPR.map((r,i)=>({r,i})).filter(x=>x.r.on&&!hits[x.i]);
  $("#hitList").innerHTML=(none?`<li><span>No rule matched</span><b>${none}</b></li>`:"")+rows.map(({n,i})=>`<li><button type="button" class="linkbtn" data-hit="${i}">#${i+1}</button> ${label(DROPR[i])}<b>${n}</b></li>`).join("");
  $("#hitBeams").textContent=beams;
  $("#idleBox").hidden=!idle.length;$("#idleCount").textContent=idle.length;
  $("#idleList").innerHTML=idle.map(({i})=>`<button type="button" class="linkbtn" data-hit="${i}" title="${esc((DROPR[i].name||"").trim())}">#${i+1}</button>`).join(" ");
}
$("#ruleHits").addEventListener("click",e=>{const b=e.target.closest("[data-hit]");if(!b)return;const sr=simRules(),r=sr.rules[+b.dataset.hit];if(!r)return;
  if(sr.easy)toast("These rules come from Quick Setup. Change them there.");else dcShowRule(r.id);});
const dropEdit=mountDropEdit($("#dropDlg"),{
  item:id=>S.items.find(x=>String(x.id)===id),
  /* the rule that decided, as it is now; null rules = the Quick Setup preview, which cannot be edited here */
  result:it=>{const sr=simRules(),e=evalC(it);return{e,rule:e.i>=0?sr.rules[e.i]:null,preview:sr.easy};},
  changed:()=>{F.preset="-1";fullRender();},openRule:id=>dcShowRule(id),esc,li,summary,name:dItemName});
/* Drop settings of the sliders. Drop 1 / 25 / Auto-drop roll with the real weights; item level "auto" follows the Rupture Level up to 84 */
const sp={n:3,sz:1,c:1,lv:0,rl:200,own:false};
const LOG_SHOWN=60,LOG_KEPT=1000;
/* item level (0 = follows the Rupture Level) and Rupture Level per stage of the game; the numbers are our choice, not a game rule. Until the person picks one, the stage follows the Quick Setup strictness. */
const STAGES={leveling:{lv:40,rl:1},endgame:{lv:0,rl:120},uber:{lv:0,rl:200}};
function sliderText(){$("#oN").textContent=sp.n;$("#oI").textContent=sp.sz;$("#oC").textContent=sp.c;$("#oL").textContent=sp.lv||"auto";$("#oR").textContent=sp.rl;$("#qVal").textContent="Rare valuable "+sp.n+"×T1";$("#qIdol").textContent="Idol size "+sp.sz;
  $$("#stageSeg button").forEach(b=>{const s=STAGES[b.dataset.stage];b.setAttribute("aria-pressed",s.lv===sp.lv&&s.rl===sp.rl);});}
function setStage(id){const s=STAGES[id];if(!s)return;sp.lv=s.lv;sp.rl=s.rl;$("#sL").value=s.lv;$("#sR").value=s.rl;sliderText();}
const realDrop=()=>({real:true,lvl:sp.lv||Math.min(84,sp.rl),rl:sp.rl});
function addDrops(n,f){let last=null;for(let k=0;k<n;k++){last=genItem(f||realDrop());const sl=(S.slot=(S.slot||0)+1)*7%15;last.x=10+(sl%5)*20+(Math.random()*6-3);last.y=6+Math.floor(sl/5)*30+(Math.random()*6-3);S.items.unshift(last);}S.items=S.items.slice(0,LOG_KEPT);renderDrops(n===1?last.id:null);}

/* Items on one map: gear, Idols and runes per map_clear in the game logs (LootLedger, patches 131/132), without gems, sigils and gold. Endgame: 30 clears at Rupture Level 200; leveling: 9 clears at Rupture Level 1 to 12. One map is drawn from these; between the two the border at 100 is our choice. */
const MAPS={endgame:[1,2,2,3,3,3,3,4,5,5,5,5,9,10,11,12,13,13,14,15,17,18,19,19,21,23,24,24,24,28],leveling:[1,1,3,3,3,4,4,5,6]};
function openMap(){
  const sizes=sp.rl>=100?MAPS.endgame:MAPS.leveling,n=sizes[Math.floor(Math.random()*sizes.length)];
  addDrops(n);
  const ev=S.items.slice(0,n).map(it=>evalC(it)),beams=ev.filter(e=>e.v===3).length,hidden=ev.filter(e=>e.v===0).length;
  /* the average comes from 100 maps' worth of extra samples that do not enter the log */
  const avg=sizes.reduce((a,b)=>a+b,0)/sizes.length;let b=0;const N=Math.round(avg*100);for(let k=0;k<N;k++)if(evalC(genItem(realDrop())).v===3)b++;
  const el=$("#mapNote");el.hidden=false;
  el.innerHTML=`<span>Drops on this map</span>: <b>${n}</b> · <span>Beams</span>: <b>${beams}</b> · <span>Hidden</span>: <b>${hidden}</b> · <span>Beams per map on average</span>: <b>${(b/100).toFixed(1)}</b>`;
}

/* ---- export ---- */
function renderOut(){$("#out").textContent=encode(F);if(window.shSync)window.shSync();}
function toast(m,bad){const e=$("#gt");e.hidden=false;e.textContent=m;e.className="gt"+(bad?" bad":"");clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,3600);}
async function copyCode(arg,adv,said){
  const own=typeof arg==="string",txt=own?arg:encode(F);
  const done=()=>toast(said||"Copied."); /* the 200-rule gate (exportGate) runs before every copy, so no over-limit toast is needed here */
  try{await navigator.clipboard.writeText(txt);done();return;}catch(e){}
  try{const ta=document.createElement("textarea");ta.value=txt;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();const ok=document.execCommand("copy");ta.remove();if(ok){done();return;}}catch(e){}
  if(own&&!adv){ezShowCode(txt);toast(COPY.blocked+" The code is selected below: press Ctrl+C.",true);return;}
  if(V.view!=="edit")setView("edit");$("#shPanel").hidden=false;const o=$("#out");o.hidden=false;o.textContent=txt;const rg=document.createRange();rg.selectNodeContents($("#out"));const s=getSelection();s.removeAllRanges();s.addRange(rg);toast(COPY.blocked+" The code is selected below: press Ctrl+C.",true);
}
const H=[];
let account; /* set by initAccount below; save() tells it about edits (opt-in sync) */

const packState=f=>JSON.stringify({c:encode(f),n:f.rules.map(r=>r.name||""),e:ezSnap()});
function unpackState(str){let o=null;try{o=JSON.parse(str);}catch(e){}
  const f=decode(o&&typeof o.c==="string"?o.c:str).filter;
  if(o&&Array.isArray(o.n))f.rules.forEach((r,i)=>{r.name=clip(o.n[i]||"",NAME_MAX);});
  if(o&&o.e&&typeof o.e==="object")f.e=o.e;
  return f;}
function snap(){const c=packState(F);if(H[H.length-1]!==c){H.push(c);if(H.length>60)H.shift();}$("#undo").disabled=H.length<2;}
function undo(){
  if(nameT){clearTimeout(nameT);nameT=null;save();} /* a name still being typed is its own step, not part of the one before */
  if(H.length<2)return;clearTimeout(ezT);H.pop();const at=Math.max(0,F.rules.findIndex(r=>r.id===S.cur));
  setF(unpackState(H[H.length-1]));ezRestore(F);F.rules.forEach(r=>{r.id=uid();if(!r.extra)r.extra=[];if(!r.m)r.m=[];});
  S.cur=F.rules.length?F.rules[Math.min(at,F.rules.length-1)].id:null;fullRender();toast("Undone.");
}
function save(){snap();if(stale)return;try{const c=encode(F);localStorage.setItem("oathfilter4",c);
    if(F.rules.some(r=>r.name))localStorage.setItem("oathfilter-names",JSON.stringify({c,n:F.rules.map(r=>r.name||"")}));else localStorage.removeItem("oathfilter-names");if(account)account.changed();}catch(e){if(!save.warned){save.warned=1;toast(COPY.storage+" Copy the filter code to keep it.",true);}}}

/* Another tab saved the filter: this tab stops writing until the person decides, so one click here cannot throw that work away */
let stale=false;
const namesNow=()=>F.rules.some(r=>r.name)?JSON.stringify({c:encode(F),n:F.rules.map(r=>r.name||"")}):null;
function goStale(){
  stale=true;ezFreeze(true);
  const d=document.createElement("div");d.className="stalebar";d.setAttribute("role","alert");
  d.innerHTML='<span>This filter was changed in another tab. Nothing is saved here until you choose.</span><button type="button" class="btn gold">Reload</button><button type="button" class="btn">Keep this version</button>';
  const[re,keep]=d.querySelectorAll("button");
  re.onclick=()=>location.reload();
  keep.onclick=()=>{d.remove();stale=false;ezFreeze(false);ezSave();save();};
  document.body.append(d);
}
addEventListener("storage",e=>{if(stale)return;if((e.key==="oathfilter4"&&e.newValue!==encode(F))||(e.key==="oathfilter-names"&&e.newValue!==namesNow()))goStale();});

/* ---- orchestration ---- */
function setFilter(f){if(hero)hero.collapse();setF(f);S.open=false;S.pal=null;S.shut.clear();S.looks.clear();F.rules.forEach(r=>{r.id=uid();if(!r.extra)r.extra=[];if(!r.m)r.m=[];});S.cur=F.rules[0]?F.rules[0].id:null;fullRender();}
/* Loot view: a third way to edit the same rules (js/loot-ui.js). Drawn after save(), so its Undo button knows the history. */
let lootUi=null;
function lootDraw(){if(EZ.m!=="loot")return;
  if(!lootUi)lootUi=mountLoot($("#lootBox"),{rules:()=>F.rules,canUndo:()=>H.length>1,undo:()=>undo(),openRule:id=>dcShowRule(id),tx:(a,b)=>tx(a,b),esc,li,toast,summary,
    changed:()=>{F.preset="-1";if(!F.rules.some(r=>r.id===S.cur))S.cur=F.rules[0]?F.rules[0].id:null;fullRender();}});
  lootUi.draw();}
function fullRender(){wakeFresh();bumpRev();renderHead();renderRows();renderEditor();if(dtOpen())renderDrops();if(V.view==="io")renderOut();if(V.view==="edit"&&EZ.m==="easy")ezRefresh();save();lootDraw();if(window.shSync)window.shSync();}
/* a new rule has no condition yet and would catch every item, so it starts switched off and goes on with its first condition. Sell rules wait for the user's own switch, which asks first. */
function wakeFresh(){if(!S.fresh)return;const r=F.rules.find(x=>x.id===S.fresh);if(!r||r.on){S.fresh=null;return;}if(summary(r)===ALL_GEAR||S.freshOff)return;S.fresh=null;if(r.action===4||r.action===5)return;r.on=1;const c=$("#f-on");if(c&&S.cur===r.id)c.checked=true;}
function touch(){if(inWs()){wsUi.changed();syncEditor();return;}wakeFresh();bumpRev();F.preset="-1";renderHead();renderRows();syncEditor();if(dtOpen())renderDrops();if(V.view==="io")renderOut();if(V.view==="edit"&&EZ.m==="easy")ezRefresh();save();lootDraw();if(window.shSync)window.shSync();}

/* "+ New rule": start choices. A blank or base rule stays off until its first condition, a hide rule stays off until the person switches it on. */
const TILES={gear:{rarity:4,action:2},jewellery:{type:3,rarity:4,action:2},uniques:{rarity:5,action:2,m:{r:1}},idols:{type:14,action:2},bases:{action:1,add:"b"},hide:{rarity:3,action:0},blank:{}};
function addRuleFrom(key){
  const t=TILES[key];if(!t||F.rules.length>=MAX_RULES){toast(COPY.limit,true);return;}
  F.preset="-1";const r=newRule({on:0});r.id=uid();["type","rarity","action"].forEach(k=>{if(t[k]!==undefined)r[k]=t[k];});Object.entries(t.m||{}).forEach(([k,v])=>mset(r,k,v));
  F.rules.splice(newRuleIndex(F.rules),0,r);
  const hide=key==="hide",now=summary(r)!==ALL_GEAR&&!hide;r.on=now?1:0;
  S.fresh=now?null:r.id;S.freshOff=hide;S.cur=r.id;S.open=true;if(t.add)S.added.add(r.id+":"+t.add);revealRule(r.id);V.filter="all";V.q="";$("#rq").value="";V.act=false;V.view==="edit"||setView("edit");fullRender();
  const row=document.querySelector('#rows .rc[data-rid="'+r.id+'"]'),f=$("#editor select[data-f]");if(row)row.scrollIntoView({block:"start"});if(f)f.focus({preventScroll:true});
  toast(now?"New rule added.":hide?"New hide rule. It is off until you switch it on.":"New rule. It switches on as soon as you set a condition.");
}

/* ---- events ---- */
/* Game preset dropdown: loading replaces the whole filter, so with rules in the editor it asks first (Ctrl+Z still undoes it). An untouched game preset is replaced without asking: nothing is lost. */
const ruleBody=f=>encode(f).split("|").slice(1).join("|");
let presetDone=null;
function presetClose(){const a=$("#presetAsk");if(a){a.hidden=true;a.innerHTML="";}}
function presetShow(){const b=$("#presetLoaded");if(!b)return;const on=presetDone&&presetDone.sig===ruleBody(F);b.hidden=!on;b.textContent=on?"Loaded: "+presetDone.label:"";}
function presetLoad(i){const p=PRESETS[i];presetClose();if(p){setFilter(p.build());presetDone={label:p.label,sig:ruleBody(F)};presetShow();toast("Loaded preset: "+p.label+". "+COPY.undo);}}
function presetPick(i){
  const p=PRESETS[i],a=$("#presetAsk");if(!p){presetClose();return;}
  if(!F.rules.length||PRESETS.some(q=>ruleBody(q.build())===ruleBody(F))||!a){presetLoad(i);return;}
  const n=F.rules.length;a.hidden=false;a.dataset.pick=String(i);
  a.innerHTML=`<div class="ezbanner" role="alert"><b>Replace your current ${n} rule${n===1?"":"s"} with “${esc(p.label)}”?</b><p class="hint u-margin-6px-0-8px">The preset loads instead of your rules. Ctrl+Z brings them back.</p><div class="ezrow"><button type="button" class="btn gold" id="presetYes">Replace my filter</button><button type="button" class="btn" id="presetNo">Cancel</button></div></div>`;
  const y=$("#presetYes");if(y)y.focus();
}
const pickFocus=k=>{const i=$("#pk-"+k);if(i)i.focus({preventScroll:true});};
document.addEventListener("click",e=>{
  if(e.target.id==="presetYes"){presetLoad(+$("#presetAsk").dataset.pick);return;}
  if(e.target.id==="presetNo"){presetClose();const b=$("#presetLoad");if(b)b.focus();return;}
  {const lb=e.target.closest("#ezLook [data-lkc],#ezLook [data-lkm],#ezLook [data-lkreset],#ezLook [data-lkex]");if(lb){ezLookClick(lb);return;}}
  if(e.target.id==="presetLoad"){presetPick(+$("#preset").value);return;}
  if(S.pal&&!e.target.closest(".qpal,[data-qcol]")){S.pal=null;renderRows();if(!e.target.isConnected)return;}
  const rc=e.target.closest(".rc");if(rc&&!e.target.closest("button,input,label,.grip,.qpal")){openRule(rc.dataset.rid,!(S.open&&S.cur===rc.dataset.rid));return;}
  const t=e.target.closest("button");if(!t)return;const d=t.dataset;
  if(d.view){setView(d.view);return;}
  if(t.id==="undo"){undo();return;}
  if(d.rfact){V.act=!V.act;renderRows();return;}
  if(d.clearf){V.q="";V.filter="all";V.act=false;$("#rq").value="";renderRows();return;}
  if(d.sm){S.hlOnly=d.sm==="hl";renderDrops();return;}
  if(d.drop){dropEdit.open(d.drop);return;}
  if(d.rf){V.filter=d.rf;renderRows();return;}
  if(d.go){const s=SECS.find(x=>x.key===d.go);if(!s)return;if(isShut(s)){secIds(s).forEach(x=>S.shut.delete(x));renderRows();}const h=document.querySelector('#rows [data-sec="'+d.go+'"]');if(h)h.scrollIntoView({block:"start",behavior:"smooth"});return;}
  if(d.tile!==undefined){$("#newDlg").close();if(d.tile)addRuleFrom(d.tile);return;}
  if(d.pick){if(t.classList.contains("chkb"))dcShowRule(d.pick);else openRule(d.pick,!(S.open&&S.cur===d.pick));return;}
  if(d.grp){const g=ruleGroups(F.rules).find(x=>F.rules[x.from].id===d.first);if(g)S.grp.set(g.key,!grpOpen(g));renderRows();const h=document.querySelector('#rows [data-first="'+d.first+'"]');if(h)h.focus({preventScroll:true});return;}
  if(d.sec){const s=sectionsOf(F.rules).find(x=>x.key===d.sec);if(s){const was=isShut(s);secIds(s).forEach(x=>was?S.shut.delete(x):S.shut.add(x));}renderRows();const h=document.querySelector('#rows [data-sec="'+d.sec+'"]');if(h)h.focus({preventScroll:true});return;}
  if(t.id==="secAll"){if(sectionsOf(F.rules).some(isShut))S.shut.clear();else F.rules.forEach(x=>S.shut.add(x.id));renderRows();return;}
  if(d.qcol){S.pal=S.pal===d.qcol?null:d.qcol;renderRows();const b=document.querySelector(S.pal?'#rows .qpal [aria-pressed="true"],#rows .qpal button':'#rows [data-qcol="'+d.qcol+'"]');if(b)b.focus({preventScroll:true});return;}
  if(d.qset){const[id,v]=d.qset.split(","),x=F.rules.find(y=>y.id===id);S.pal=null;if(x){x.colour=+v;touch();const b=document.querySelector('#rows [data-qcol="'+id+'"]');if(b)b.focus({preventScroll:true});}return;}
  if(d.rup){const a=F.rules.findIndex(x=>x.id===d.rup),b=F.rules.findIndex(x=>x.id===DIM.get(d.rup));if(b>=0&&a>b){F.preset="-1";const[x]=F.rules.splice(a,1);F.rules.splice(b,0,x);S.cur=x.id;fullRender();toast("Rule moved. "+COPY.undo);}return;}
  if(d.qbeam){const x=F.rules.find(y=>y.id===d.qbeam);if(x&&isHl(x.action)){x.action=x.action===3?2:3;touch();const b=document.querySelector('#rows [data-qbeam="'+d.qbeam+'"]');if(b)b.focus({preventScroll:true});}return;}
  if(t.id==="newRule"||t.id==="addRule"){if(F.rules.length<MAX_RULES)$("#newDlg").showModal();else toast(COPY.limit,true);return;}
  const r=curRule();
  if(t.id==="sndPlay"&&r){playRuleSound(r.sound);return;}
  if(t.id==="dupRule"&&r){if(F.rules.length<MAX_RULES){F.preset="-1";const c=JSON.parse(JSON.stringify(r));c.id=uid();F.rules.splice(F.rules.indexOf(r)+1,0,c);S.cur=c.id;S.open=true;revealRule(c.id);fullRender();toast("Rule duplicated.");}return;}
  if(t.id==="delRule"&&r){F.preset="-1";const i=F.rules.indexOf(r);F.rules.splice(i,1);const n=F.rules[Math.min(i,F.rules.length-1)];S.cur=n?n.id:null;S.open=false;fullRender();toast("Rule removed. "+COPY.undo);return;}
  if(!r)return;
  if(d.cadd){S.added.add(r.id+":"+d.cadd);renderEditor();const f=$('#editor [data-cond="'+d.cadd+'"]')?.querySelector("select,input,button");if(f)f.focus({preventScroll:true});return;}
  if(d.cdel){const c=CONDS.find(x=>x.k===d.cdel),used=c.used(r);S.added.delete(r.id+":"+c.k);if(used){c.clr(r);fixAn(r);touch();}renderEditor();return;}
  if(d.mv){const i=F.rules.indexOf(r),j=i+ +d.mv;if(j>=0&&j<F.rules.length){F.preset="-1";F.rules.splice(i,1);F.rules.splice(j,0,r);revealRule(r.id);touch();renderEditor();const b=$('#editor [data-mv="'+d.mv+'"]');if(b&&!b.disabled)b.focus({preventScroll:true});}return;}
  if(d.plsave){const k=d.plsave,ids=mlist(r,k);if(!ids.length)return;const n=(prompt("Name for this list",PK[k].title+" list")||"").trim();if(!n)return;const o=PL.load();(o[k]=o[k]||[]).push({n:clip(n,40),ids:ids.slice()});PL.save(o);renderEditor();toast("List saved in this browser.");return;}
  if(d.pldel){const k=d.pldel,sel=$("#pls-"+k),o=PL.load();if(!sel||sel.value===""||!(o[k]||[])[+sel.value]){toast("Pick a saved list first.",true);return;}const n=o[k][+sel.value].n;o[k].splice(+sel.value,1);PL.save(o);renderEditor();toast("List \""+n+"\" deleted.");return;}
  if(d.allm!==undefined){
    if(d.allm==="n"){mset(r,"all","");if(!mval(r,"an"))mset(r,"an",2);}
    else{mset(r,"all",d.allm);mset(r,"an","");}
    if(d.allm!==""){mset(r,"nb","");mset(r,"nr","");}
    touch();renderEditor();return;}
  if(d.invm){const[key,v]=d.invm.split(",");if(v==="1"){mset(r,"all","");mset(r,"an","");}mset(r,key,v==="1"?"1":"");touch();renderEditor();return;}
  if(d.padd){const[k,id]=d.padd.split(/,(.+)/);const l=mlist(r,k);if(l.length<MAXL[k]&&!l.includes(id)){l.push(id);msetList(r,k,l);fixAn(r);touch();renderEditor("#pl-"+k);if(!e.detail||window.matchMedia&&matchMedia("(pointer:fine)").matches)pickFocus(k);}return;} /* e.detail 0 = keyboard: the chosen button is redrawn, so focus goes back to the search field */
  if(d.pclr){const k=d.pclr;msetList(r,k,[]);fixAn(r);touch();renderEditor("#pl-"+k);if(!e.detail)pickFocus(k);return;}
  if(d.prm){const[k,id]=d.prm.split(/,(.+)/);msetList(r,k,mlist(r,k).filter(x=>x!==id));fixAn(r);touch();renderEditor("#pl-"+k);if(!e.detail)pickFocus(k);return;}
  if(d.set){const[k,v]=d.set.split(",");
    if(k==="action"&&+v===4&&r.action!==4){askCaution([sellKind(Object.assign({},r,{action:4,on:1}))]).then(ok=>{if(ok){r.action=4;touch();}});return;}
    r[k]=+v;touch();return;}
  if(d.col){r.colour=+d.col;touch();return;}
});
document.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==="d"&&V.view==="edit"&&EZ.m==="adv"){e.preventDefault();const b=$("#dupRule");if(b&&!b.disabled)b.click();return;}
  if(e.altKey&&!e.shiftKey&&/^Arrow(Up|Down)$/.test(e.key)&&V.view==="edit"&&EZ.m==="adv"&&F.rules.length){e.preventDefault();const i=Math.max(0,F.rules.findIndex(r=>r.id===S.cur)),j=Math.min(F.rules.length-1,Math.max(0,i+(e.key==="ArrowDown"?1:-1)));S.cur=F.rules[j].id;revealRule(S.cur);renderRows();renderEditor();{const el=document.querySelector('#rows .rc[data-rid="'+S.cur+'"]');if(el)el.scrollIntoView({block:"nearest"});}return;}
  if(e.key==="Escape"&&e.target.matches&&e.target.matches("input[data-pk]")&&e.target.value){const k=e.target.dataset.pk;S.pk[k]="";e.target.value="";renderPickList(k);e.preventDefault();return;}
  if(e.key==="Escape"&&S.pal){const id=S.pal;S.pal=null;renderRows();const b=document.querySelector('#rows [data-qcol="'+id+'"]');if(b)b.focus();return;}
  if(e.key==="Escape"&&V.q){V.q="";$("#rq").value="";renderRows();return;}
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==="z"&&V.view==="edit"&&!e.target.matches("textarea,[contenteditable],input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button])")){e.preventDefault();undo();return;}
  if(!e.target.matches("#nav button")||!/^Arrow(Left|Right)$/.test(e.key))return;
  const bs=$$("#nav button"),i=bs.indexOf(e.target),n=bs[(i+(e.key==="ArrowRight"?1:bs.length-1))%bs.length];setView(n.dataset.view);n.focus();e.preventDefault();
});
document.addEventListener("change",e=>{
  const t=e.target;
  if(t.dataset.on){const r=F.rules.find(x=>x.id===t.dataset.on);if(r){const want=t.checked;t.checked=!!r.on;setRuleOn(r,want);}return;}
  if(t.id==="f-on"){const r=curRule();if(r){const want=t.checked;t.checked=!!r.on;setRuleOn(r,want);}return;}
  if(t.dataset.seccol){const v=t.value;if(v==="")return;lookSnapshot(F.rules,S.looks);const n=applySectionColour(F.rules,t.dataset.seccol,+v);if(n){touch();renderEditor();toast("Changed the colour of "+n+" rule"+(n===1?"":"s")+". "+COPY.undo);}else renderEditor();return;}
  if(t.id==="preset"){presetClose();$("#presetLoad").disabled=t.value==="";return;}
  if(t.dataset.m&&t.tagName==="SELECT"){const r=curRule();if(r){mset(r,t.dataset.m,t.value);chgMark(t);touch();if(t.dataset.m==="rt")renderEditor();if(t.dataset.m==="d")refreshFit();}return;}
  if(t.dataset.mr&&t.tagName==="SELECT"){const r=curRule(),k=t.dataset.mr.split(",")[0];if(r){msetRng(r,k,+$("#m-"+k+"0").value||0,+$("#m-"+k+"1").value||0);chgMark(t);touch();}return;}
  if(t.dataset.pkscope){S.sc=t.value;refreshFit();return;}
  if(t.dataset.pkfit){S.fit=+t.value;refreshFit();return;}
  if(t.dataset.pkbase){if(t.dataset.pkbase==="rn"){S.redBase=t.checked;renderPickList("rn");}else{S.baseFit=t.checked;["a","na"].forEach(renderPickList);}return;}
  if(t.dataset.f&&t.tagName==="SELECT"){const r=curRule();if(r){r[t.dataset.f]=+t.value;touch();if(t.dataset.f==="type"){const lf=lineFit(r.type);if(S.fit===2&&!(lf&&lf.only.size))S.fit=1;if(r.type!==9)S.sc="";refreshFit();}}return;}
});
document.addEventListener("change",e=>{
  const t=e.target,k=t.dataset&&t.dataset.pls;if(!k||t.value==="")return;
  const r=curRule(),l=(PL.load()[k]||[])[+t.value];if(!r||!l)return;
  msetList(r,k,l.ids.slice(0,MAXL[k]));fixAn(r);touch();renderEditor();toast("List applied: "+l.n);
});
let nameT=null,rowT=null,rqT=null;
document.addEventListener("input",e=>{
  const t=e.target;
  if(t.id==="f-name"){const r=curRule();if(r){const linked=!inWs()&&ezLinked();r.name=clip(t.value,NAME_MAX);if(inWs()){wsUi.changed();return;}if(linked){EZ.h+="*";ezSave();} /* own names: Quick Setup asks before it writes over them */clearTimeout(rowT);rowT=setTimeout(renderRows,150);clearTimeout(nameT);nameT=setTimeout(()=>{nameT=null;save();window.shSync();},500);}return;}
  if(t.id==="rq"){V.q=t.value;clearTimeout(rqT);rqT=setTimeout(renderRows,100);return;}
  if(t.dataset.pk){S.pk[t.dataset.pk]=t.value;renderPickList(t.dataset.pk);}
});
$("#clearF").onclick=()=>{if(!F.rules.length){toast("The filter is already empty.");return;}F.preset="-1";F.rules=[];S.cur=null;S.open=false;fullRender();toast("Filter cleared. "+COPY.undo);};
/* the 200 rule limit is checked only when the filter leaves the page (Copy / Share), never while editing. The game cuts a pasted filter silently at rule 200. */
async function copyFilter(rules,preset,adv,said){const out=await exportGate(rules,"copy");if(!out)return;stats.copy(EZ.s.pre&&(EZ.m==="easy"||ezLinked())?EZ.s.pre:"custom");copyCode(encode({preset,rules:out}),adv,said||"Copied your filter ("+out.length+" rules).");}
$("#copyAdv").onclick=()=>{if(EZ.m==="easy"&&V.view==="edit")ezCopy();else copyFilter(F.rules,F.preset,true);};
/* header that stays: --hdr is its height (0 while it scrolls away on narrow screens), and once the Copy button of the editor bar is out of sight the header shows its own */
const hdrH=()=>{const h=$(".site-header");return h&&getComputedStyle(h).position==="sticky"?h.offsetHeight:0;};
const hdrSync=()=>{const h=hdrH(),c=$("#copyAdv"),on=!!h&&window.scrollY>0&&(c&&c.offsetParent?c.getBoundingClientRect().bottom<h:window.scrollY>120);document.body.classList.toggle("scrolled",on);};
$("#copyTop").onclick=()=>$("#copyAdv").click();
new ResizeObserver(()=>{document.documentElement.style.setProperty("--hdr",hdrH()+"px");hdrSync();}).observe($(".site-header"));
window.addEventListener("scroll",hdrSync,{passive:true});
document.addEventListener("scroll",hdrSync); /* also sent after a view change */
/* Sound preview: plays assets/sounds/<name>.ogg (or .mp3 / .wav) for the chosen sound. The game's own audio is not part of this repository; copy the files there to hear them.
   Paths resolve against the page (document.baseURI), so they work on GitHub Pages under /Oathfilter/ and /Oathfilter/test/. A found file is remembered per sound. */
const SND_FILE={1:"chime",2:"soft",3:"jewel",4:"wind"},SND_EXT=["ogg","mp3","wav"],SND_URL={};
const sndUrl=(n,ext)=>new URL("assets/sounds/"+n+"."+ext,document.baseURI).href;
/* finds the first file that loads; resolves to an Audio element or null */
function sndFind(n){
  if(SND_URL[n]!==undefined)return Promise.resolve(SND_URL[n]?new Audio(SND_URL[n]):null);
  return new Promise(done=>{let i=0;const next=()=>{if(i>=SND_EXT.length){SND_URL[n]=null;done(null);return;}
    const u=sndUrl(n,SND_EXT[i++]),a=new Audio();let settled=false;
    a.addEventListener("canplaythrough",()=>{if(settled)return;settled=true;SND_URL[n]=u;done(a);},{once:true});
    a.addEventListener("error",()=>{if(settled)return;settled=true;next();},{once:true});
    a.preload="auto";a.src=u;a.load();};next();});
}
async function playRuleSound(v){
  const msg=$("#sndMsg"),say=t=>{if(msg)msg.textContent=t;};
  if(v===255){say("Auto uses the game's default sound for the action. Pick a named sound to hear it here.");return;}
  if(v===0){say("Silent plays nothing.");return;}
  const n=SND_FILE[v];if(!n){say("No preview for this sound.");return;}
  let a=null;try{a=await sndFind(n);}catch(e){a=null;}
  if(!a){say("No sound file found. Put the game's “"+n+"” sound at assets/sounds/"+n+".ogg to hear it here.");return;}
  say("");
  try{a.currentTime=0;await a.play();}
  catch(e){say(e&&e.name==="NotAllowedError"?"The browser blocked playback. Click Play again.":"The sound could not be played in this browser.");}
}
/* ---- modules: reusable groups of rules (localStorage only, same code format as local filters) ---- */
const MD={key:"oathfilter-modules",max:MODULE_MAX,
  all(){try{const a=JSON.parse(localStorage.getItem(this.key)||"[]");return Array.isArray(a)?a.filter(x=>x&&typeof x.id==="string"&&typeof x.name==="string"&&typeof x.c==="string"):[];}catch(e){return [];}},
  put(a){try{localStorage.setItem(this.key,JSON.stringify(a));return true;}catch(e){return false;}}};
let mdUi=null;
function renderMD(){if(mdUi)mdUi.refresh();}
/* the workshop replaces the card page while it is open */
function wsShow(id){$("#mdPage").hidden=true;wsUi.show(id);}
/* insert rules into the filter (the module cards and the pre-insert check are in module-ui.js; shared links use this too) */
function mdPlace(rs,name,pos="after",tail=[]){ /* pos: "top" | "after" | "end" | a rule index (0 = before the first rule) */
  if(typeof EZ!=="undefined"&&EZ.m==="easy")return false;
  const n=rs.length+tail.length,tot=F.rules.length+n;
  if(tot>MAX_RULES){toast(F.rules.length+" + "+n+" = "+tot+" / "+MAX_RULES+". Delete "+(tot-MAX_RULES)+" rule"+(tot-MAX_RULES===1?"":"s")+" first.",true);return false;}
  const fit=fitRules(rs),end=fitRules(tail);rs=fit.rules;fit.notes.push(...end.notes);
  const at=placeAt(F.rules,pos,S.cur);
  rs.concat(end.rules).forEach(r=>{r.id=uid();if(!r.extra)r.extra=[];if(!r.m)r.m=[];});
  F.preset="-1";F.rules.splice(at,0,...rs);F.rules.push(...end.rules);rs=rs.concat(end.rules);S.cur=rs[0].id;S.open=true;S.shut.clear();V.filter="all";V.q="";$("#rq").value="";
  fullRender();toast("Inserted "+rs.length+" rule"+(rs.length===1?"":"s")+(name?" from “"+name+"”":"")+". "+COPY.undo);
  if(fit.notes.length)toast(fit.notes[0],true);
  return true;
}
/* one line per rule for the rule check: name or summary, plus the action word */
function mdDescribe(r){
  const nm=(r.name||"").trim(),sm=summary(r),AC=["hide","show","highlight","beam","sell","salvage"][r.action]||"show";
  return {title:nm||sm,sub:nm?sm:"",act:r.on?actWord(r.action):"Off",cls:"action-badge action-badge--"+(r.on?AC:"off")};
}
/* share a module: same link service and offline fallback as the filter share. Returns {url,offline} or null. */
async function mdShare(x){
  const pl={bofilter:x.c,ruleNames:(x.n||[]).map(v=>clip(v||"",NAME_MAX))};
  try{const key=await shKey(pl),old=shCache.get(key,shBase());
    if(old)return {url:old+"&m",offline:old.indexOf("#s=")>0};
    try{const url=shBase()+"#f="+(await shPost(pl)).id;shCache.put(key,url);return {url:url+"&m",offline:false};}catch(e){const url=shBase()+"#s="+await shPack(pl)+"&m";return {url,offline:true};}}
  catch(e){return null;}
}
let openCommunity=null;
if(Vue){
  mdUi=mountModuleUi(Vue,{F:()=>F,curId:()=>S.cur,easy:()=>typeof EZ!=="undefined"&&EZ.m==="easy",insert:(rs,pos,name,tail)=>mdPlace(rs,name,pos,tail),tx:s=>tx(s),
    undo,go:v=>setView(v),toRules:()=>ezMode("adv"),describe:r=>mdDescribe(r).title,caution:kinds=>askCaution(kinds),icon:n=>li(n),opener:()=>$("#mdOpen"),
    replace:(rs,name)=>{setFilter({preset:"-1",rules:fitRules(rs).rules});toast("Started from “"+name+"” ("+rs.length+" rule"+(rs.length===1?"":"s")+"). "+COPY.undo);},
    toast,share:mdShare,community:()=>openCommunity,workshop:id=>{setView("modules");wsShow(id);},hasDraft:()=>!!wsUi&&wsUi.hasDraft(),store:MD,storageMsg:COPY.storage,copyBlocked:COPY.blocked+" Select the text and press Ctrl+C."},$("#mdHost"));
  wsUi=mountWorkshop({store:MD,filter:()=>F.rules,describe:r=>mdDescribe(r).title,paintEditor:()=>renderEditor(),share:mdShare,editor:$("#editor"),home:$("#edWrap"),
    changedList:()=>{if(!wsUi.active()){$("#mdPage").hidden=false;renderEditor();}renderMD();},storageMsg:COPY.storage,copyBlocked:COPY.blocked+" Select the text and press Ctrl+C."},$("#wsPage"));
  showCaution=mountCaution(Vue,$("#cautionHost"));
  $("#mdOpen").onclick=()=>mdUi.open();
  watchEffect(()=>mdUi.setPage(V.view==="modules"));
}else{
  $("#t-modules").hidden=true;
  $("#mdOpen").onclick=()=>toast("The module organizer needs the Vue library, which could not be loaded. Check your connection and reload the page.",true);
}
$("#mdOpen .mdm-ei").innerHTML=li("layers");
account=initAccount({snapshot:()=>JSON.stringify({c:encode(F),names:F.rules.map(r=>r.name||""),e:ezSnap()}),
  apply:(g,data)=>{g.filter.e=JSON.parse(data).e;ezRestore(g.filter);setFilter(g.filter);},
  disposable:()=>!ownFilter()&&!F.rules.some(r=>r.name),held:()=>stale||inWs(),filter:()=>F,own:()=>ownFilter(),preview:()=>EZ.m==="easy"&&V.view==="edit"?{preset:"-1",rules:easyGen(EZ.s).rules}:null,encode,decode,uid,toast,modules:MD,refreshModules:renderMD,
  load:g=>{setFilter(g.filter);ezMode("adv");setView("edit");},
  community:api=>{openCommunity=initCommunity(api,{modules:MD,refreshModules:renderMD,uid,toast,caution:kinds=>askCaution(kinds)});if(mdUi)mdUi.refresh();}},$("#accHead"));
/* ---- old local filters: read-only, copied into modules once ---- */
const LF={key:"oathfilter-saved",max:LEGACY_SAVED_MAX,
  all(){try{const a=JSON.parse(localStorage.getItem(this.key)||"[]");return Array.isArray(a)?a.filter(x=>x&&typeof x.id==="string"&&typeof x.name==="string"&&typeof x.c==="string"):[];}catch(e){return [];}},
  put(a){try{localStorage.setItem(this.key,JSON.stringify(a));return true;}catch(e){return false;}}};
(function(){try{if(localStorage.getItem("oathfilter-lf-moved"))return;const old=LF.all();if(old.length){const a=MD.all();old.slice().reverse().forEach(x=>{if(a.length>=MD.max)return;let n=x.name,k=2;while(a.some(y=>y.name.toLowerCase()===n.toLowerCase()))n=x.name.slice(0,34)+" ("+k++ +")";a.unshift({id:"m"+x.id,name:n,c:x.c,n:x.n,t:x.t||Date.now()});});if(!MD.put(a))return;}localStorage.setItem("oathfilter-lf-moved","1");renderMD();}catch(e){}})();
let pendingImport=null;
const doLoad=g=>{const m=$("#loadMsg");setFilter(g.filter);ezMode("adv");/* an imported code is an Advanced filter: Copy and Share must use it, not the Easy preview (Easy choices stay saved) */m.className="toast";m.textContent="Loaded "+g.filter.rules.length+" rules. "+g.notes.join(" ")+" Undo is in the Editor.";$("#loadConf").hidden=true;pendingImport=null;setView("edit");toast("Loaded "+g.filter.rules.length+" rules.");$("#edCols").scrollIntoView({block:"start"});};
$("#load").onclick=()=>{const m=$("#loadMsg");try{const g=decode($("#codeIn").value);
  if(!g.filter.rules.length){$("#loadConf").hidden=true;pendingImport=null;m.className="toast bad";m.textContent="This code holds no rules, so nothing was loaded.";return;}
  if(F.rules.length){pendingImport=g;$("#loadConfT").textContent="This replaces your current filter ("+F.rules.length+" rule"+(F.rules.length>1?"s":"")+") with "+g.filter.rules.length+" imported rule"+(g.filter.rules.length===1?"":"s")+". Copy its filter code first if you want to keep it.";$("#loadConf").hidden=false;m.textContent="";m.className="toast";}
  else doLoad(g);}catch(err){$("#loadConf").hidden=true;m.className="toast bad";m.textContent=err.message;}};
$("#loadYes").onclick=()=>{if(pendingImport)doLoad(pendingImport);};
$("#loadNo").onclick=()=>{$("#loadConf").hidden=true;pendingImport=null;};
$("#codeIn").addEventListener("input",()=>{$("#loadConf").hidden=true;pendingImport=null;clearTimeout(impLimT);impLimT=setTimeout(impLimit,250);});
/* Import tab: name a code over the rule limit right away (Copy and Share still run the full check) */
let impLimT=null;function impLimit(){const w=$("#impLim"),t=importLimitNote($("#codeIn").value);w.textContent=t;w.hidden=!t;}
(function(){
  const upd=sliderText;
  $("#sN").oninput=e=>{sp.n=+e.target.value;upd();};$("#sI").oninput=e=>{sp.sz=+e.target.value;upd();};$("#sC").oninput=e=>{sp.c=+e.target.value;upd();};$("#sL").oninput=e=>{sp.own=true;sp.lv=+e.target.value;upd();};$("#sR").oninput=e=>{sp.own=true;sp.rl=+e.target.value;upd();};
  $("#stageSeg").addEventListener("click",e=>{const b=e.target.closest("[data-stage]");if(b){sp.own=true;setStage(b.dataset.stage);}});
  $("#qs").addEventListener("click",e=>{const b=e.target.closest("[data-q]");if(b)addDrops(sp.c,{cls:b.dataset.q,n:sp.n,size:sp.sz,lvl:sp.lv,rl:sp.rl});});
})();
/* Rule check dialog (js/check-ui.js): conflicts found from the rules alone, Jump to rule, one-click fixes */
let chkUi=null;
if(Vue){chkUi=mountCheckUi(Vue,{rules:()=>F.rules,easy:()=>typeof EZ!=="undefined"&&EZ.m==="easy",describe:r=>mdDescribe(r).title,icon:n=>li(n),jump:id=>dcShowRule(id,"highlight-flash"),
  apply:(rs,what)=>{F.rules.splice(0,F.rules.length,...rs);touch();renderEditor();toast(what+". "+COPY.undo);}},$("#chkHost"));}
$("#chkOrder").onclick=()=>{if(chkUi)chkUi.open();else toast("The rule check needs the Vue library, which could not be loaded. Check your connection and reload the page.",true);};

/* #3: findings badge on the Check rules button. Conflicts (sev "error") turn it orange with a warning icon, notes only keep it neutral with an info icon; no findings, no badge. renderHead() asks for an update after every change of the rules; one pass per tick. */
var chkTm=0;
function chkBadge(){if(chkTm)return;chkTm=setTimeout(()=>{chkTm=0;const b=$("#chkBadge");if(!b)return;
  let is=[];try{is=ruleIssues(F.rules,{maxRules:MAX_RULES});}catch(e){console.warn("Rule check badge failed",e);}
  const dim=new Map(is.filter(x=>x.fix==="move"&&x.a>x.b&&x.b>=0&&F.rules[x.a].action===3).map(x=>[F.rules[x.a].id,F.rules[x.b].id]));
  if(JSON.stringify([...dim])!==JSON.stringify([...DIM])){DIM=dim;renderRows();}
  const bad=is.some(x=>x.sev==="error");b.hidden=!is.length;if(!is.length){b.textContent="";return;}
  b.className="chkbadge "+(bad?"warn":"info");b.title=bad?"Conflicts found. Open the rule check.":"Notes only, no conflicts. Open the rule check.";
  b.innerHTML=li(bad?"triangle-alert":"info")+"<b>"+is.length+"</b>";},60);}
/* Quick Search (Ctrl+K): pages, actions, Guide topics and the rules of the active filter */
{
  $("#qsHead").outerHTML=searchBar("qsbar-head");
  const startGo=k=>{
    if(k==="easy"){setView("edit");if(!(window.wizStart&&window.wizStart()))ezMode("easy");$("#ezBox").scrollIntoView({block:"start",behavior:"smooth"});}
    else if(k==="adv"){setView("edit");ezMode("adv");$("#edCols").scrollIntoView({block:"start",behavior:"smooth"});}
    else{setView("edit");bzAsk();}};
  const PAGES=[["start","Start"],["edit","Editor"],["io","Import filter"],["modules","Modules"],["info","Guide"]];
  const qsItems=()=>[
    ...PAGES.map(([v,t])=>({g:"Pages",t,k:"view:"+v,x:{io:"import code share",modules:"module"}[v]||""})),
    {g:"Actions",t:"Quick Setup",k:"easy",x:"preset strictness leveling endgame uber strict"},{g:"Actions",t:"Rule Editor",k:"adv"},{g:"Actions",t:"Import Build",k:"build"},
    {g:"Actions",t:"Check rules",k:"check"},{g:"Actions",t:"Drop Tester & screenshot check",k:"drop"},
    {g:"Actions",t:"Copy filter code",k:"click:copyAdv",x:"export code"},{g:"Actions",t:"Share",k:"click:shMake",x:"share link"},{g:"Actions",t:"Download backup",k:"click:bkSave"},{g:"Actions",t:"Restore Backup",k:"click:bkLoad"},
    ...$$("#p-info [data-gtab]").map(b=>({g:"Guide topics",t:b.textContent.trim(),k:"guide:"+b.dataset.gtab})),
    ...F.rules.map((r,i)=>({g:"Rules",t:"#"+(i+1)+" "+((r.name||"").trim()||summary(r).replace(/<[^>]+>/g,"")),k:"rule:"+r.id,x:summary(r).replace(/<[^>]+>/g,"")+" "+actWord(r.action)}))];
  const qsGo=k=>{
    if(k.startsWith("view:"))setView(k.slice(5));
    else if(k.startsWith("guide:")){setView("info");const b=$('#p-info [data-gtab="'+k.slice(6)+'"]');if(b)b.click();}
    else if(k.startsWith("rule:"))dcShowRule(F.rules.find(r=>String(r.id)===k.slice(5))?.id);
    else if(k==="check"){setView("edit");ezMode("adv");$("#chkOrder").click();}
    else if(k==="drop")openDropTest();
    else if(k.startsWith("click:")){const id=k.slice(6);if(id.startsWith("bk"))setView("io");else{setView("edit");if(id==="shMake")ezMode("adv");}$("#"+id).click();}
    else if(k.startsWith("preset:")){setView("edit");ezMode("adv");presetLoad(+k.slice(7));}
    else if(k.startsWith("affix:")){setView("edit");ezMode("adv");const n=LINEN[k.slice(6)]||"";V.filter="all";V.act=false;V.q=n;$("#rq").value=n;renderRows();$("#edCols").scrollIntoView({block:"start",behavior:"smooth"});}
    else if(k.startsWith("base:"))qsItem({base:k.slice(5),rar:"R"});
    else if(k.startsWith("red:")){const u=UNIQUES.find(x=>x.id===k.slice(4));if(u)qsItem({base:u.base.id,rar:"U",red:u.id,lvl:u.lvl});}
    else startGo(k);};
  /* a base or red opens in the single item check: it answers what the filter does with that item */
  const qsItem=s=>{openDropTest("#itemCheck");icShowWay("build");if(!tdUi.load(Object.assign({lvl:84,lines:[],red:"",sockets:0,truesworn:false,core:false,runebase:false},s)))toast("The item builder cannot show this item.",true);else icRender();};
  mountQuickSearch($("#qsHost"),{items:qsItems,go:qsGo,esc,catalog:()=>({data:{lines:DATA.lines,bases:DATA.bases,reds:DATA.reds.filter(r=>UNIQUES.some(u=>u.id===r[0]))},lineHay:LINE_HAY,redLab:REDLAB,presets:PRESETS}),placeholder:"Search pages, rules, Guide topics, affixes, bases, reds and presets"});
}
$("#roll1").onclick=()=>addDrops(1);$("#roll25").onclick=()=>addDrops(25);$("#roll1000").onclick=()=>{addDrops(1000);$("#ruleHits").open=true;};$("#rollMap").onclick=openMap;$("#clear").onclick=()=>{S.items=[];$("#mapNote").hidden=true;renderDrops();};
$("#auto").onclick=()=>{const b=$("#auto");if(timer){clearInterval(timer);timer=null;b.textContent="Auto-drop: off";b.setAttribute("aria-pressed","false");}else{timer=setInterval(()=>{if(!document.hidden&&dtOpen())addDrops(1);},1100);b.textContent="Auto-drop: on";b.setAttribute("aria-pressed","true");}};
$("#preset").innerHTML=`<option value="" disabled selected>Game presets…</option>`+PRESETS.map((p,i)=>[i,p.label]).sort(ALPHA).map(o=>`<option value="${o[0]}">${o[1]}</option>`).join("");
/* update check: the build step writes the commit id into <meta name="of-build"> and into version.json next to this page */
const metaOf=n=>(document.querySelector('meta[name="'+n+'"]')||{}).content||"";
const BUILD=metaOf("of-build");
/* what is new: the build step writes the newest CHANGELOG.md heading into <meta name="of-rel">. Each merge adds a new heading on top, so everything above REL is new to this page. */
const REL=metaOf("of-rel");
const relOk=/^\d{4}-\d{2}-\d{2}/.test(REL);
const topRelOf=md=>((md.match(/^## (.+)$/m)||[])[1]||"").trim();
function newSince(md,rel){
  const secs=md.split(/^## /m).slice(1);let n=secs.findIndex(x=>x.split("\n")[0].trim()===rel);
  if(n<0)n=1; /* release not found: show the newest section only */
  const out=[];
  secs.slice(0,n).forEach(sec=>{let tag="";sec.split("\n").slice(1).forEach(l=>{
    const h=l.match(/^### (.+)/);if(h){tag=h[1].trim();return;}
    const m=l.match(/^- (.+)/);if(!m)return;
    let t=m[1].replace(/\[([^\]]+)\]\([^)]*\)/g,"$1").replace(/[*`_]/g,"").trim(),r="";
    (t.match(/[^.!?]+[.!?]?(\s|$)/g)||[t]).some(x=>{r+=x;return r.length>=40;});
    r=r.trim();if(r.length>130)r=r.slice(0,127).trim()+"…";
    out.push([tag,r]);});});
  return out;
}
function fillLog(ul,all){
  if(!all.length)return false;const MAXN=8;
  ul.innerHTML=all.slice(0,MAXN).map(([t,x])=>`<li><i>${esc(t)}</i>${esc(x)}</li>`).join("")+(all.length>MAXN?`<li class="hint">…and ${all.length-MAXN} more.</li>`:"");
  return true;
}
(function(){
  if(!/^[0-9a-f]{7,40}$/.test(BUILD))return; /* local copy, no build id */
  const MIN=5*60*1000;let outdated=false,until=0,tm=null;
  const box=$("#upd");
  let prevFocus=null;
  const show=()=>{if(outdated&&Date.now()>=until&&box.hidden){prevFocus=document.activeElement;box.hidden=false;$("#updNow").focus();}};
  const later=()=>{box.hidden=true;until=Date.now()+MIN;clearTimeout(tm);tm=setTimeout(show,MIN);if(prevFocus&&prevFocus.focus&&document.contains(prevFocus))prevFocus.focus();};
  box.addEventListener("keydown",e=>{
    if(e.key==="Escape"){e.preventDefault();later();return;}
    if(e.key==="Tab"){const b=[$("#updNow"),$("#updLater")];if(!$("#updLog").hidden)b.push($("#updAll"));const i=b.indexOf(document.activeElement);e.preventDefault();b[(i+(e.shiftKey?-1:1)+b.length)%b.length].focus();}
  });
  /* compact "what is new" in the update prompt: only what is newer than the release this page runs (REL) */
  let logDone=false,topRel="";
  async function loadLog(){
    if(logDone)return;logDone=true;
    try{
      const r=await fetch("CHANGELOG.md?t="+Date.now(),{cache:"no-store"});if(!r.ok)return;
      const md=await r.text();topRel=topRelOf(md);
      if(fillLog($("#updList"),newSince(md,REL)))$("#updLog").hidden=false;
    }catch(e){}
  }
  async function check(){
    try{const r=await fetch("version.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)return;
      const v=(await r.json()).version;if(v&&v!==BUILD){outdated=true;await loadLog();show();}}catch(e){}
  }
  setInterval(check,MIN);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)check();});
  $("#updNow").onclick=()=>{try{save();}catch(e){}try{if(topRel)localStorage.setItem("oathfilter-seen",topRel);}catch(e){}fetch(location.href,{cache:"reload"}).catch(()=>{}).then(()=>location.reload());}; /* refresh the cached page first, or the host cache may serve the old one again */
  $("#updLater").onclick=later;
  window.__updCheck=check;
})();
/* after a reload: if the changes were never shown (the prompt was dismissed), show them once, only what is newer than the last release this browser has seen */
(function(){
  if(!relOk)return;
  const K="oathfilter-seen";let seen=null;
  try{seen=localStorage.getItem(K);}catch(e){}
  const mark=()=>{try{localStorage.setItem(K,REL);}catch(e){}};
  if(!seen||seen===REL){mark();return;}
  const box=$("#upd");let prev=null;const T0=$("#updT").textContent,D0=$("#updD").textContent;
  const done=()=>{$("#updT").textContent=T0;$("#updD").textContent=D0;$("#updLog").hidden=true;box.hidden=true;box.classList.remove("done");["#updNow","#updLater"].forEach(q=>$(q).hidden=false);$("#updOk").hidden=true;mark();if(prev&&prev.focus&&document.contains(prev))prev.focus();};
  box.addEventListener("keydown",e=>{if(!box.classList.contains("done"))return;e.stopImmediatePropagation();if(e.key==="Escape"){e.preventDefault();done();}else if(e.key==="Tab"){const b=[$("#updOk"),$("#updAll")],i=b.indexOf(document.activeElement);e.preventDefault();b[(i+(e.shiftKey?-1:1)+b.length)%b.length].focus();}},true);
  $("#updOk").onclick=done;
  fetch("CHANGELOG.md?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.text():"").then(md=>{
    if(!md)return;
    if(!box.hidden||!fillLog($("#updList"),newSince(md,seen))){mark();return;}
    $("#updLog").hidden=false;box.classList.add("done");
    $("#updT").textContent="Oathfilter was updated";$("#updD").textContent="This is what changed since you were last here.";
    $("#updNow").hidden=true;$("#updLater").hidden=true;$("#updOk").hidden=false;
    prev=document.activeElement;box.hidden=false;$("#updOk").focus();
  }).catch(()=>{});
})();
/* ---- share links: short link through the Oathfilter share worker (POST /s, GET /s/<id>); offline fallback #s=... ---- */
/* share service URL and name lengths: SHARE in config.js */
const SH_ID=/^[A-Za-z0-9_-]{3,40}$/;
const shBase=()=>location.href.split("#")[0];
const shClean=(v,n)=>String(v==null?"":v).replace(/[\u0000-\u001f]/g," ").trim().slice(0,n);
async function shFetch(url,opt){const ac=new AbortController(),t=setTimeout(()=>ac.abort(),8000);try{return await fetch(url,Object.assign({signal:ac.signal},opt||{}));}finally{clearTimeout(t);}}
function b64uEnc(u8){let s="";for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
function b64uDec(t){const b=atob(t.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((t.length+3)%4));const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
/* offline link: JSON, deflate-raw when the browser can, base64url; first character says which (z = packed, p = plain) */
async function shPack(pl){
  const j=JSON.stringify(Object.assign({v:1,c:pl.bofilter,n:pl.ruleNames,sv:DATA_BUILD.build,d:ezHash(pl.bofilter)},pl.pre?{pm:pl.pre}:{},pl.e?{e:pl.e}:{}));let u=new TextEncoder().encode(j),m="p";
  try{if(typeof CompressionStream==="function"){const z=new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());if(z.length<u.length){u=z;m="z";}}}catch(e){u=new TextEncoder().encode(j);m="p";}
  return m+b64uEnc(u);}
/* decompressed cap in bytes (SHARE.maxUnpacked in config.js) */
/* simulator build link: #buildz=<raw deflate of the build JSON, base64url> */
async function bzUnpack(str){
  if(str.length>200000||typeof DecompressionStream!=="function")throw new Error("format");
  const rd=new Blob([b64uDec(str)]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(),parts=[];let n=0;
  for(;;){const r=await rd.read();if(r.done)break;n+=r.value.length;if(n>SHARE.maxUnpacked){try{await rd.cancel();}catch(e){}throw new Error("size");}parts.push(r.value);}
  const all=new Uint8Array(n);let o=0;parts.forEach(x=>{all.set(x,o);o+=x.length;});
  const j=JSON.parse(new TextDecoder().decode(all));if(!j||typeof j!=="object"||!Array.isArray(j.items))throw new Error("format");return j;}
function bzBuild(j,mode,hide){
  mode=mode||"leveling";hide=hide!==false;const r=bzRules(j,{mode,hide}),nm=shClean(j.name,SHARE.nameMax),nt=r.notes.slice();
  if(r.items===0)nt.push("The build wears no gear.");
  return{f:{preset:"-1",rules:r.rules},notes:nt,filterName:nm,authorName:"",bz:true,items:r.items,j,mode,hide};}
async function shUnpack(str){
  if(str.length>400000)throw new Error("size");
  const m=str[0],u=b64uDec(str.slice(1));let t;
  if(m==="z"){
    const rd=new Blob([u]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(),parts=[];let n=0;
    for(;;){const r=await rd.read();if(r.done)break;n+=r.value.length;if(n>SHARE.maxUnpacked){try{await rd.cancel();}catch(e){}throw new Error("size");}parts.push(r.value);}
    const all=new Uint8Array(n);let o=0;parts.forEach(x=>{all.set(x,o);o+=x.length;});t=new TextDecoder().decode(all);}
  else if(m==="p"){if(u.length>SHARE.maxUnpacked)throw new Error("size");t=new TextDecoder().decode(u);}else throw new Error("format");
  const o=JSON.parse(t);return{bofilter:o.c,filterName:o.f,authorName:o.a,ruleNames:o.n,sv:o.sv,d:o.d,pm:o.pm};}
/* offline links also carry: the data build, a hash of the compiled code (a drift check only), and when rules were merged the code of your filter before the merge, plus the Easy Mode state (preset, build buttons, toggles). The share service stores only the code and the rule names. */
function shPayload(rules,f){f=f||F;rules=rules||f.rules;return{bofilter:encode({preset:f.preset,rules}),ruleNames:rules.map(r=>clip(r.name||"",NAME_MAX)),pre:rules!==f.rules?encode(f):"",e:f!==F?{s:EZ.s,h:ezHashF(f)}:EZ.m==="easy"&&ezLinked()?ezSnap():null};}
/* own: {} = a new link this browser can update later, {id,key} = a new version behind that link, nothing = a fixed copy (modules). Returns {id,key}. */
async function shPost(pl,own){
  const nm={};(pl.ruleNames||[]).forEach((x,i)=>{if(x)nm[i]=x;}); /* the service stores rule names as an object keyed by rule position */
  const body=JSON.stringify(Object.assign({bofilter:pl.bofilter,ruleNames:nm},own?{filterName:pl.filterName||""}:{},own?(own.id?{key:own.key}:{live:true}):{}));let r;
  if(own&&own.id){
    r=await shFetch(SHARE.url+"/s/"+own.id,{method:"PUT",headers:{"Content-Type":"application/json"},body});
    if(!r.ok)throw Object.assign(new Error("HTTP "+r.status),{status:r.status});
    return own;}
  try{r=await shFetch(SHARE.url+"/s",{method:"POST",headers:{"Content-Type":"application/json"},body});}
  catch(e){if(e&&e.name==="AbortError")throw e;r=await shFetch(SHARE.url+"/s",{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body});} /* second try without a preflight */
  if(!r.ok)throw new Error("HTTP "+r.status);
  const j=await r.json(),id=j&&(j.id||(j.data&&j.data.id));
  if(typeof id!=="string"||!SH_ID.test(id))throw new Error("no id");
  return {id,key:typeof j.key==="string"?j.key:""};}
let shLast={src:"",busy:false};
/* links made in this browser with their edit key: only this list can change them. Not part of a backup, because backups get passed on. */
const shLive={key:"oathfilter-share-live"+SHARE.keyEnd,
  all(){try{const o=JSON.parse(localStorage.getItem(this.key)||"[]");return Array.isArray(o)?o.filter(x=>x&&/^[a-z0-9]{4,12}$/.test(x.id)&&typeof x.key==="string"&&typeof x.name==="string"):[];}catch(e){return [];}},
  put(x){try{localStorage.setItem(this.key,JSON.stringify([x].concat(this.all().filter(y=>y.id!==x.id)).slice(0,50)));return true;}catch(e){return false;}}};
/* the preview page of the service: chats read the name there, people are sent on to #f=<id> */
const shUrl=id=>SHARE.url+"/v/"+id+(location.pathname.indexOf("/Oathfilter/test/")===0?"?test":"");
/* same filter + same rule names = same link: remembered in this browser (newest 30), so repeated clicks do not create new entries on the service */
const shCache={key:"oathfilter-share-cache"+SHARE.keyEnd,
  all(){try{const o=JSON.parse(localStorage.getItem(this.key)||"[]");return Array.isArray(o)?o.filter(x=>x&&typeof x.k==="string"&&typeof x.u==="string"):[];}catch(e){return [];}},
  get(k,base){const x=this.all().find(y=>y.k===k&&y.u.indexOf(base+"#f=")===0);return x?x.u:"";},
  put(k,u){try{localStorage.setItem(this.key,JSON.stringify([{k,u}].concat(this.all().filter(y=>y.k!==k)).slice(0,30)));}catch(e){}}};
async function shKey(pl){const t=JSON.stringify([pl.bofilter,pl.ruleNames]);
  try{const h=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t)));return Array.from(h,b=>b.toString(16).padStart(2,"0")).join("");}catch(e){let x=5381;for(let i=0;i<t.length;i++)x=((x<<5)+x+t.charCodeAt(i))|0;return "d"+(x>>>0).toString(16)+"-"+t.length;}}
const shMsg=(m,bad)=>{const e=$("#shMsg");e.textContent=m;e.style.color=bad?"var(--hide-fg)":"";};
async function shCopyText(txt,ok){
  try{await navigator.clipboard.writeText(txt);shMsg(ok);return;}catch(e){}
  try{const ta=document.createElement("textarea");ta.value=txt;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();const done=document.execCommand("copy");ta.remove();if(done){shMsg(ok);return;}}catch(e){}
  const u=$("#shUrl");u.focus();u.select();shMsg(COPY.blocked+" The link is selected: press Ctrl+C.",true);}
/* what Share sends: in Easy Mode the Easy preview (like Copy filter code), otherwise the active filter. Neither is changed. */
let shOwn=false; /* Quick Setup: the own filter was picked for sharing instead of the preview */
const shSrc=()=>EZ.m==="easy"&&V.view==="edit"&&!shOwn?{preset:"-1",rules:easyGen(EZ.s).rules}:F;
const shKeyOf=f=>encode(f)+JSON.stringify(f.rules.map(r=>r.name||""));
window.shSync=()=>{const r=$("#shRes");if(r&&!r.hidden&&shLast.src!==shKeyOf(shSrc())){r.hidden=true;shMsg("The filter changed. Create a new link to share the latest version.");}};
$("#shClose").onclick=()=>{$("#shPanel").hidden=true;};
$("#shMake").onclick=()=>{
  const go=mine=>{shOwn=mine;$("#shPanel").hidden=false;shRun();};
  if(EZ.m==="easy"&&V.view==="edit"&&(ownFilter()||ezOutdated()))askWhich("share",easyGen(EZ.s).rules,go);else go(false);};
/* the small "Name or update" part: this link first, then older links of this browser */
function shPick(id){
  const own=shLive.all(),x=own.find(y=>y.id===id);
  $("#shMore").hidden=!x;if(!x)return;
  $("#shPick").innerHTML=own.map(y=>`<option value="${y.id}" data-noi18n>${esc((y.name?y.name+" · ":"")+y.id)}</option>`).join("");
  $("#shPick").value=id;$("#shPickF").hidden=own.length<2;$("#shName").value=x.name;}
$("#shPick").onchange=e=>shPick(e.target.value);
$("#shName").onkeydown=e=>{if(e.key==="Enter")$("#shGo").click();};
$("#shGo").onclick=()=>{const x=shLive.all().find(y=>y.id===$("#shPick").value);if(x)shRun(x);};
/* own: put the filter behind this link of yours; without it a new link is made (or the one this exact filter already has) */
const shRun=async own=>{
  if(shLast.busy)return;
  const f=shSrc();
  if(!f.rules.length){shMsg("Add at least one rule first.",true);return;}
  const btns=[$("#shMake"),$("#shGo")],end=(m,bad)=>{shLast.busy=false;btns.forEach(b=>{b.disabled=false;});shMsg(m,bad);};
  shLast.busy=true;btns.forEach(b=>{b.disabled=true;});
  const src=shKeyOf(f),rules=await exportGate(f.rules,"share");
  if(!rules)return end("Not shared. Nothing was changed.");
  const name=own?shClean($("#shName").value,SHARE.nameMax):"",pl=Object.assign(shPayload(rules,f),{filterName:name}),k=await shKey(pl);
  const show=(url,id)=>{shLast.src=src;$("#shUrl").value=url;$("#shRes").hidden=false;shPick(id);
    setTimeout(()=>{if(window.shSync)window.shSync();},0);}; /* the filter may have changed while the link was created */
  if(own){
    shMsg("Updating link…");
    try{await shPost(pl,own);}
    catch(e){return end(e.status===403?"This link can no longer be updated. Press Share to create a new one.":e.status===429?"Too many changes in a short time. Try again in 10 minutes.":"The link could not be updated. It still shows the older version. Try again later.",true);}
    shLive.put({id:own.id,key:own.key,name,k});show(shUrl(own.id),own.id);
    return end("Link updated. Everyone who opens it now sees this version.");}
  const old=shLive.all().find(y=>y.k===k);
  $("#shRes").hidden=true;shMsg("Creating link…");stats.area("share");
  let msg="Link created.",bad=false;
  if(old){show(shUrl(old.id),old.id);msg="This exact filter was shared before. Here is the same link, nothing new was stored.";}
  else try{
    const r=await shPost(pl,{});
    if(r.key)shLive.put({id:r.id,key:r.key,name,k});
    show(r.key?shUrl(r.id):shBase()+"#f="+r.id,r.id);
  }catch(e){
    let url;try{url=shBase()+"#s="+await shPack(pl);}catch(e2){return end("The link could not be created. Copy the game code instead.",true);}
    bad=url.length>1800;msg="The share service could not be reached, so this is an offline link. It works without the service"+(bad?", but it is long and Discord may cut it.":".");show(url,"");}
  end(msg,bad);
  if(EZ.m==="easy"&&V.view==="edit")toast("The link holds "+(shOwn||ezLinked()?"your filter":"the Quick Setup preview")+" ("+rules.length+" rules).");};
$("#shCopy").onclick=()=>shCopyText($("#shUrl").value,"Link copied.");
$("#shDisc").onclick=()=>shCopyText("[Oathfilter filter]("+$("#shUrl").value+")","Discord link copied.");
$("#shUrl").addEventListener("focus",e=>e.target.select());

/* ---- 1-click backup and restore (Import tab) ---- */
function bkDownload(){
  try{
    save();const now=new Date().toISOString(),a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([makeBackup(localStorage,now,DATA_BUILD.build)],{type:"application/json"}));a.download=backupName(now);
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast("Backup downloaded.");
  }catch(e){toast("The backup could not be created. Copy the filter code to keep it.",true);}
}
const BK_WHY={size:"This file is too large to be a backup.",json:"This file could not be read. It may be cut off or damaged.",
  foreign:"This file is not an Oathfilter backup.",newer:"This backup was made by a newer version of Oathfilter. Reload the page and try again.",
  damaged:"This backup is damaged and cannot be restored."};
const bkCheck=()=>({decode,maxRules:MAX_RULES,unknown:rs=>unknownIdRules(rs,mlist,
  {a:id=>id in LINEN,b:id=>id in BASEN||id in BASE_BY_ID,rn:id=>id in REDN})});
/* what the person should know before the restore; nothing in the file is changed */
function bkNotes(b){
  return[b.build!==null&&b.build!==DATA_BUILD.build?"Saved with game data build "+b.build+", this page has build "+DATA_BUILD.build+".":"",
    b.over?"Rules over the limit of "+MAX_RULES+": "+b.over+". They are kept, but the game will not take them all.":"",
    b.unknown?"Rules with bases or affixes this page does not know: "+b.unknown+". They are kept as they are.":"",
    b.wide?"A rule goes over a list limit.":"",b.bad?"A rule has unreadable fields. Default values will be used for them.":"",
    b.badModules?"Unreadable modules that will not show up: "+b.badModules:"",
    b.badParts?"Parts of the backup are unreadable and will start empty: "+b.badParts:""].filter(Boolean);
}
async function bkRestore(file){
  if(!file)return;
  let b={ok:false,why:"size"};
  if(file.size<=BACKUP_MAX_BYTES){try{b=readBackup(await file.text(),bkCheck());}catch(e){b={ok:false,why:"damaged"};}}
  if(!b.ok){toast(BK_WHY[b.why],true);return;}
  shrShow({title:"Restore this backup?",desc:"It replaces the filter, modules and lists in this browser.",
    body:`<p class="shw">Rules: ${b.rules} · Modules: ${b.modules}${b.saved?" · "+esc(b.saved.slice(0,10)):""}</p>`+bkNotes(b).map(n=>`<p class="shw bk-note">${esc(n)}</p>`).join(""),focus:"bkNo",
    buttons:[{id:"bkYes",text:"Restore Backup",cls:"gold",fn:()=>{if(applyBackup(localStorage,b.data))location.reload();else{shrClose();toast("The backup could not be restored. Nothing was changed.",true);}}},
      {id:"bkNow",text:"Download current state first",fn:bkDownload},{id:"bkNo",text:"Cancel",fn:shrClose}]});
}
$("#bkSave").onclick=bkDownload;
$("#bkLoad").onclick=()=>$("#bkFile").click();
$("#bkFile").onchange=e=>{const f=e.target.files[0];e.target.value="";bkRestore(f);};

/* ---- feedback form (footer): only the context named in the form goes along ---- */
if(FEEDBACK.on){$("#fbWrap").hidden=false;mountFeedback({tx:s=>tx(s),snapshot:()=>pageSnapshot("#fbHost,#gt"),readerImage:()=>DC.file||null,context:()=>{
  const em=!!EZ&&EZ.m==="easy",sr=em?simRules():null,rules=sr&&sr.easy?sr.rules:F.rules;
  return{build:DATA_BUILD.build,mode:em?"easy":"adv",lang:LANG,rules:sr&&sr.n?sr.n:F.rules.length,max:MAX_RULES,modules:rules.some(r=>r.type===17)?["gems"]:[],viewport:innerWidth+"x"+innerHeight};
}},$("#fbHost"),$("#fbOpen"));}

/* opening a share link: preview first, nothing changes until the person says so */
let shTok=0,shPrev=null;
const shr=$("#shr");
/* the rules past the limit, shown so the person knows where to start. Display only. */
function cutList(rules){
  const li=rules.slice(MAX_RULES).map(r=>`<li><strong>${esc(actWord(r.action))}</strong> · <span>${esc(summary(r))}</span>${r.name?` · <span data-noi18n>${esc(r.name)}</span>`:""}${r.on?"":` <span class="hint">(switched off)</span>`}</li>`).join("");
  return `<p class="shw u-margin-top-8px">Pasted as it is, the game would cut these rules:</p><ol class="shn shcut" start="${MAX_RULES+1}" tabindex="0" aria-label="Rules the game would cut">${li}</ol>`;
}
/* Copy / Share gate: nothing leaves the page with more than 200 rules or a broken order without a clear yes. Resolves to the rules to export, or null. The filter on the page is never changed. */
function exportGate(rules,what){
  const plan=exportPlan(rules);
  if(plan.ok&&!plan.errors.length)return Promise.resolve(rules);
  return new Promise(res=>{
    let done=false;const fin=v=>{if(done)return;done=true;res(v);};
    const list=plan.dropOff?plan.dropOff.errors:plan.errors; /* problems of what a button here would export */
    const errs=list.slice(0,6).map(e=>"<li>"+esc(e.text)+"</li>").join("")+(list.length>6?"<li>+ "+(list.length-6)+" more</li>":"");
    const buttons=[];let body="",title="";
    if(!plan.ok){
      title="Too many rules to "+what;
      body=`<p class="shw">Your filter has ${plan.n} rules. The game takes ${MAX_RULES} and silently cuts everything after rule ${MAX_RULES}, so the Hide and Sell rules at the end would be lost.</p>`;
      if(plan.canMerge){
        body+=`<p class="shw u-margin-top-8px">Safe merge: neighbouring rules that differ only in one any-of list (named affixes, bases or reds) become one rule. ${plan.n} rules become ${plan.after}, and every item is decided the same way. Your filter on this page is not changed; only the ${what==="share"?"shared":"copied"} filter is merged.</p>`;
        buttons.push({id:"gateGo",text:"Merge and "+what,cls:"gold",fn:()=>{fin(plan.rules);shrClose();}});
      }else{
        const d=plan.dropOff,done=what==="share"?"shared":"copied";
        body+=`<p class="shw u-margin-top-8px">Merging neighbouring rules only gets it to ${plan.after} rules, still ${plan.after-MAX_RULES} too many.</p>`;
        if(d){
          body+=`<p class="shw u-margin-top-8px">It fits without the switched-off rules. Left out: ${d.off}. Remaining: ${d.rules.length}. They are not in the ${done} filter, so they cannot be switched on there. Your filter on this page is not changed.</p>`;
          if(d.merged)body+=`<p class="shw u-margin-top-8px">Neighbouring rules that differ only in one any-of list are merged as well. Every item is decided the same way.</p>`;
          buttons.push({id:"gateOff",text:"Leave out switched-off rules and "+what,cls:"gold",fn:()=>{fin(d.rules);shrClose();}});
        }else body+=`<p class="shw u-margin-top-8px">Remove or combine rules, then try again. Nothing was ${done}.</p>`;
        body+=cutList(rules);
      }
    }else{
      title="Check before you "+what;
      body=`<p class="shw">These problems are in the filter you are about to ${what}.</p>`;
      buttons.push({id:"gateGo",text:(what==="share"?"Share":"Copy")+" anyway",cls:"gold",fn:()=>{fin(rules);shrClose();}});
    }
    if(errs)body+=`<p class="shw u-margin-top-8px">Problems in the ${what==="share"?"shared":"copied"} filter:</p><ul class="shn">${errs}</ul>`;
    buttons.push({id:"gateNo",text:"Cancel",fn:()=>shrClose()});
    shrShow({title,desc:"Nothing is "+(what==="share"?"shared":"copied")+" until you choose.",body,focus:buttons[0].id,buttons});
    shrCb=()=>fin(null);
  });
}
let shrCb=null; /* called once when the dialog closes or another dialog replaces it (the export gate waits on it) */
function shrShow(o){
  if(shrCb){const f=shrCb;shrCb=null;f();}
  if(shr.hidden)shPrev=document.activeElement;
  $("#shrT").textContent=o.title||"";$("#shrD").textContent=o.desc||"";$("#shrBody").innerHTML=o.body||"";
  const bt=$("#shrBt");bt.innerHTML="";
  (o.buttons||[]).forEach(b=>{const e=document.createElement("button");e.type="button";e.className="btn"+(b.cls?" "+b.cls:"");e.textContent=b.text;e.id=b.id||"";e.onclick=b.fn;bt.appendChild(e);});
  shr.hidden=false;const f=(o.focus&&bt.querySelector("#"+o.focus))||bt.querySelector("button");if(f)f.focus();}
function shrClose(){
  shTok++;shr.hidden=true;
  if(/^#(f|s|buildz)=/.test(location.hash)){try{history.replaceState(null,"",shBase());}catch(e){}}
  if(shPrev&&shPrev.focus&&shPrev.isConnected){try{shPrev.focus({preventScroll:true});}catch(e){}}shPrev=null;
  if(shrCb){const f=shrCb;shrCb=null;f();}}
shr.addEventListener("keydown",e=>{
  if(e.key==="Escape"){e.preventDefault();e.stopPropagation();shrClose();return;}
  if(e.key==="Tab"){const b=[...shr.querySelectorAll(".shcut,a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])")];if(!b.length)return;const i=b.indexOf(document.activeElement);e.preventDefault();b[(i+(e.shiftKey?-1:1)+b.length)%b.length].focus();}});
shr.addEventListener("pointerdown",e=>{if(e.target===shr)shrClose();});
function shBuild(pl){
  const bad=()=>({kind:"bad"});
  if(!pl||typeof pl.bofilter!=="string"||pl.bofilter.length>60000)throw bad();
  let d;try{d=decode(pl.bofilter);}catch(e){throw bad();}
  const f=d.filter;if(!f||!Array.isArray(f.rules))throw bad();
  if(pl.ruleNames&&typeof pl.ruleNames==="object")f.rules.forEach((r,i)=>{r.name=shClean(pl.ruleNames[i],NAME_MAX);});
  const nt=(d.notes||[]).slice();
  if(typeof pl.d==="string"&&pl.d!==ezHash(pl.bofilter))nt.push("This link's code does not match the check hash it was shared with, so it may have been changed after it was shared.");
  if(Number.isFinite(+pl.sv)&&+pl.sv&&+pl.sv!==DATA_BUILD.build)nt.push("It was made with game data build "+(+pl.sv)+"; this page has build "+DATA_BUILD.build+". Affixes or bases may differ.");
  return{f,notes:nt,filterName:shClean(pl.filterName,SHARE.nameMax),authorName:shClean(pl.authorName,SHARE.byMax)};}
const shErr={
  nf:["Share link not found","This link does not exist (any more). Check that it was copied completely."],
  net:["Share service not reachable","The filter could not be loaded. Check your connection and try again."],
  srv:["Share service problem","The share service answered with an error. Try again later."],
  bad:["Share link cannot be opened","This link does not contain a valid filter."]};
function shLfSave(b){
  /* the rule count is checked before anything is written to the module list */
  const s=sharedModuleEntry(MD.all(),b,{max:MD.max,id:"m"+Date.now().toString(36)+uid().slice(0,3),t:Date.now()});
  if(s.err)return {err:s.err};
  if(!MD.put(s.list))return {err:COPY.storage};
  renderMD();return {name:s.name};}
/* rule budget line for the wizard and the build import: "Gear 18 · Idols 15 · ... · 150 free" (read-only count of rules that already exist) */
function budgetLine(rules){const b=ruleBudgetBreakdown(rules,MAX_RULES),t=budgetText({groups:b.groups.map(g=>({...g,label:tx(g.label)}))});return (t||tx("No rules"))+" · "+(b.over?tx("{over} over the limit of {max}",{over:b.over,max:b.max}):tx("{free} of {max} free",{free:b.free,max:b.max}));}
/* rules from a link can sell items: ask first, like the Modules page does */
const sharedSellOk=async rules=>{const k=sellCaution(rules);return !k.length||askCaution(k.map(s=>s.kind));};
function shPreview(b,views){
  const named=b.f.rules.map(r=>r.name).filter(Boolean),cur=F.rules.length;
  const rows=[];if(b.filterName)rows.push(["Filter",b.filterName]);if(b.authorName)rows.push(["Created by",b.authorName]);if(b.bz)rows.push(["Gear pieces",String(b.items)]);rows.push(["Rules",String(b.f.rules.length)]);if(b.f.rules.length)rows.push(["Rule budget",budgetLine(b.f.rules)]);
  if(views!=null)rows.push(["Opened",views+(views===1?" time":" times")]);
  const lst=named.slice(0,8).map(n=>"<li>"+esc(n)+"</li>").join("")+(named.length>8?"<li>+ "+(named.length-8)+" more</li>":"");
  const body=`<dl class="shl">${rows.map(r=>`<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join("")}${b.bz?"":`<dt>Rule names</dt><dd>${named.length?named.length+" included":"none"}</dd>`}</dl>${named.length?`<ul class="shn">${lst}</ul>`:""}`
    +(b.bz?`<p class="u-margin-top-8px"><label for="bzMode">Strictness </label><select id="bzMode">${BZ_MODES.map(([k,n])=>`<option value="${k}"${k===b.mode?" selected":""}>${n}</option>`).join("")}</select></p><p class="u-margin-top-6px"><label class="pkchk"><input type="checkbox" id="bzHide"${b.hide?" checked":""}> Hide everything else (like the Quick Setup preset)</label></p><p class="shw">${b.mode==="endgame"?"Endgame: per gear piece the tier limits of Rupture Level 75; where the build wears a worse tier, that tier counts.":b.mode==="uber"?"Uber Strict: per gear piece the best tier only (Rupture Level 84).":"Leveling: per gear piece, the tier limit opens up step by step with the item level."}</p>`:"")
    +(b.notes.length?`<p class="shw u-margin-top-8px">${b.notes.map(esc).join(" ")}</p>`:"")
    +`<p class="shw u-margin-top-8px" id="shrNote" role="status">${cur?"Loading it replaces your current filter ("+cur+" rule"+(cur===1?"":"s")+"). "+COPY.undo+" (Editor)":"Your current filter is empty."}</p>`
    +(moduleSaveError(b.f.rules)?`<p class="shw" id="shrLim" style="margin-top:6px;color:var(--hide-fg)" role="status">${esc(moduleSaveError(b.f.rules))}</p>`:"");
  shrShow({title:b.bz?"Import this build?":b.isModule?"Open this shared module?":"Open this shared filter?",desc:b.bz?"The rules highlight the affixes on the gear of this build. With the hide switch on, other Normal, Magic and Rare gear is hidden too. Nothing changes until you choose.":"Nothing changes until you choose.",body,focus:"shrNo",buttons:[
    {id:"shrLoad",text:"Replace my filter",cls:b.isModule?"":"gold",fn:async()=>{if(!(await sharedSellOk(b.f.rules)))return;setFilter(b.f);ezMode("adv");setView("edit");shrClose();toast((b.bz?"Imported build":"Loaded shared filter")+(b.filterName?" “"+b.filterName+"”":"")+" ("+b.f.rules.length+" rules).");}},
    {id:"shrIns",text:"Insert into my filter",cls:b.isModule?"gold":"",fn:async()=>{const n=$("#shrNote");
      const rs=JSON.parse(JSON.stringify(b.f.rules));
      if(F.rules.length+rs.length>MAX_RULES){n.textContent=F.rules.length+" + "+rs.length+" = "+(F.rules.length+rs.length)+" / "+MAX_RULES+". Delete "+(F.rules.length+rs.length-MAX_RULES)+" rule"+(F.rules.length+rs.length-MAX_RULES===1?"":"s")+" first, or use Replace my filter.";n.style.color="var(--hide-fg)";return;}
      if(!(await sharedSellOk(rs)))return;
      const was=EZ.m;if(was!=="adv")ezMode("adv");
      const plan=modulePlan(F.rules,rs);if(mdPlace(plan.rules,b.filterName||"",plan.at)){setView("edit");shrClose();}else ezMode(was);}},
    {id:"shrSave",text:"Save as module",fn:()=>{const r=shLfSave(b),n=$("#shrNote");if(r.err){n.textContent=r.err;n.style.color="var(--hide-fg)";return;}n.style.color="";n.textContent="Saved as “"+r.name+"” as a module. Your current filter is unchanged.";$("#shrSave").disabled=true;}},
    {id:"shrNo",text:"Cancel",fn:shrClose}]});if(moduleSaveError(b.f.rules)){const sv=$("#shrSave");if(sv)sv.disabled=true;}const bm=$("#bzMode"),bh=$("#bzHide");if(bm)bm.onchange=()=>shPreview(bzBuild(b.j,bm.value,bh.checked),views);if(bh)bh.onchange=()=>shPreview(bzBuild(b.j,bm.value,bh.checked),views);}
function bzEasy(j,mode){
  /* Easy Mode: the build becomes part of the Easy Mode state (its own rules per gear piece, every line at its own tier); the Build focus pills it suggests are an optional extra */
  mode=mode||(EZ_PRESETS[EZ.s.pre]?EZ.s.pre:"leveling");const p=bzParse(j),pk=bzPicks(j),nm=shClean(j.name,SHARE.nameMax);
  if(!p.bld){bzAsk(p.items?"The build has no gear affixes or uniques to highlight.":"The build wears no gear.");return;}
  const nl=p.bld.g.reduce((t,x)=>t+x[1].length,0),nu=p.bld.u.length;
  const body=`<dl class="shl">${nm?`<dt>Build</dt><dd>${esc(nm)}</dd>`:""}<dt>Gear pieces</dt><dd>${p.items}</dd><dt>Gear affixes</dt><dd>${nl}</dd>${nu?`<dt>Uniques</dt><dd>${nu}</dd>`:""}</dl>`
    +`<p class="u-margin-top-8px"><label for="bzMode">Strictness </label><select id="bzMode">${BZ_MODES.map(([k,n])=>`<option value="${k}"${k===mode?" selected":""}>${n}</option>`).join("")}</select></p>`
    +(nu?`<p class="u-margin-top-6px"><label class="pkchk"><input type="checkbox" id="bzU" checked> Highlight the build's uniques</label></p>`:"")
    +(pk.length?`<p class="shw u-margin-8px-0-4px">Also pick these Build focus pills (optional)</p><p class="shw">Only pills with rare affixes (spawn weight under 50) are ticked, so fewer items light up.</p>${pk.map(x=>`<label class="pkchk" style="display:flex;margin:4px 0"><input type="checkbox" class="bzpk" value="${esc(x.k)}"${x.rare?" checked":""}> ${esc(x.n)}${x.rare?" <small>(rare affixes)</small>":""}</label>`).join("")}`:"")
    +(p.notes.length?`<p class="shw u-margin-top-8px">${p.notes.map(esc).join(" ")}</p>`:"")
    +`<p class="shw u-margin-top-8px">Quick Setup writes rules for the affixes on each gear piece of this build, every affix at its own tier. Your Build focus pills stay.</p>`
    +`<p class="shw bzbd" id="bzBd" role="status" aria-live="polite"></p>`;
  /* what Easy Mode would build with the choices made so far (the same call Apply makes; nothing is changed here) */
  const bzState=()=>{const arch=Object.assign({},EZ.s.arch);document.querySelectorAll(".bzpk").forEach(c=>{arch[c.value]=c.checked?1:0;});const u=$("#bzU");return ezPreset($("#bzMode").value,Object.assign({},EZ.s,{arch,bld:Object.assign({},p.bld,{ou:u&&!u.checked?0:1})}));};
  const bzBdShow=()=>{const el=$("#bzBd");if(!el)return;try{const n=easyGen(bzState()).rules;el.textContent="Rule budget after Apply: "+n.length+" / "+MAX_RULES+" · "+budgetLine(n);}catch(e){el.textContent="";}};
  shrShow({title:"Use this build in Quick Setup?",desc:"Nothing changes until you choose.",body,focus:"bzApply",buttons:[
    {id:"bzApply",text:"Apply",cls:"gold",fn:()=>{const arch=Object.assign({},EZ.s.arch);document.querySelectorAll(".bzpk").forEach(c=>{arch[c.value]=c.checked?1:0;});
      const u=$("#bzU"),bld=Object.assign({},p.bld,{ou:u&&!u.checked?0:1});
      EZ.s=ezPreset($("#bzMode").value,Object.assign({},EZ.s,{arch,bld}));ezTouched();shrClose();toast("Build loaded into Quick Setup"+(nm?" “"+nm+"”":"")+".");}},
    {id:"shrNo",text:"Cancel",fn:shrClose}]});
  bzBdShow();[$("#bzMode"),$("#bzU"),...document.querySelectorAll(".bzpk")].forEach(e=>{if(e)e.addEventListener("change",bzBdShow);});}
function bzAsk(msg){
  shrShow({title:"Import Build",desc:"Paste the link from the build simulator. It is read in your browser and nothing is uploaded.",
    body:`<label class="sr" for="bzIn">Paste the build link or code</label><input id="bzIn" class="field u-width-100" type="text" autocomplete="off" spellcheck="false" placeholder="Paste the build link or code"><p class="shw" id="bzErr" role="status" style="margin-top:8px;color:var(--hide-fg)">${msg?esc(msg):""}</p>`,focus:"bzGo",
    buttons:[{id:"bzGo",text:"Import Build",cls:"gold",fn:async()=>{
      const v=($("#bzIn").value||"").trim(),m=v.match(/buildz=([A-Za-z0-9_-]+)/)||v.match(/^([A-Za-z0-9_-]{20,})$/);
      if(!m){$("#bzErr").textContent="This is not a valid build link.";return;}
      try{const j=await bzUnpack(m[1]);if(EZ.m==="easy")bzEasy(j);else shPreview(bzBuild(j));}catch(e){$("#bzErr").textContent="This is not a valid build link.";}}},
     {id:"shrNo",text:"Cancel",fn:shrClose}]});
  const i=$("#bzIn");if(i){i.focus();i.onkeydown=e=>{if(e.key==="Enter")$("#bzGo").click();};}}
$("#bzOpen").onclick=()=>bzAsk();
async function shOpenFromHash(){
  const m=location.hash.match(/^#(f|s|buildz)=([A-Za-z0-9_-]+)(&m)?$/); /* &m: the link was made from a module */if(!m)return;
  const tok=++shTok,retry=()=>shOpenFromHash();
  shrShow({title:"Opening shared filter…",desc:"",body:"",buttons:[{id:"shrNo",text:"Cancel",fn:shrClose}]});
  let b,views=null;
  try{
    let pl;
    if(m[1]==="f"){
      if(!SH_ID.test(m[2]))throw {kind:"bad"};
      let r;try{r=await shFetch(SHARE.url+"/s/"+encodeURIComponent(m[2]));}catch(e){throw {kind:"net"};}
      if(r.status===404||r.status===410)throw {kind:"nf"};if(!r.ok)throw {kind:"srv",status:r.status};
      let j;try{j=await r.json();}catch(e){throw {kind:"bad"};}
      if(j&&j.data&&typeof j.data==="object"&&!j.bofilter)j=j.data;
      pl={bofilter:j&&(j.bofilter||j.code),filterName:j&&j.filterName,authorName:j&&j.authorName,ruleNames:j&&j.ruleNames};
      if(j&&j.views!=null&&Number.isFinite(+j.views))views=Math.max(0,Math.round(+j.views));
    }else if(m[1]==="buildz"){try{const j=await bzUnpack(m[2]);if(EZ.m==="easy"){if(tok===shTok)bzEasy(j);return;}b=bzBuild(j);}catch(e){throw {kind:"bad"};}}
    else{try{pl=await shUnpack(m[2]);}catch(e){throw {kind:"bad"};}}
    if(!b){b=shBuild(pl);b.isModule=!!m[3];}
  }catch(e){
    if(tok!==shTok)return;const k=(e&&shErr[e.kind])?e.kind:"bad";
    shrShow({title:shErr[k][0],desc:shErr[k][1]+(k==="srv"&&e.status?" (HTTP "+e.status+")":""),body:"",buttons:(k==="net"||k==="srv"?[{id:"shrRetry",text:"Try again",cls:"gold",fn:retry}]:[]).concat([{id:"shrNo",text:"Close",fn:shrClose}])});return;}
  if(tok!==shTok)return;shPreview(b,views);}
window.addEventListener("hashchange",shOpenFromHash);
/* ---- check one item: two inputs (item builder, screenshot / tooltip text), one result view (js/item-result.js) ---- */
let icWay="build",icHtml="";
function icPut(h){const b=$("#icRes");if(b&&h!==icHtml){icHtml=h;b.innerHTML=h;}}
function icRender(){
  if(!tdUi)return;
  const easy=$("#icEasy");if(easy)easy.hidden=!(EZ.m==="easy"&&!ezLinked());
  const text=($("#dcTxt").value||"").trim(),carry=$("#dcToBuild");let d=null;
  if(text){try{d=dcParse(text);}catch(e){}}
  if(carry)carry.disabled=!specFromShot(d);
  if(icWay==="shot"&&!text){icPut('<p class="hint">Add a screenshot or tooltip text to see the result.</p>');return;}
  const sr=simRules(),rules=sr.rules;
  if(!rules.length){icPut('<p class="dcnote">Your filter has no rules yet. Add rules in the Editor first.</p>');return;}
  try{
    let m;
    if(icWay==="build"){const c=tdUi.current();m=fromBuild(testDrop(rules,c.item),c.warnings);}
    else m=fromShot(dcCheck(d,rules),rules,DC_DET(d));
    icPut(resultHtml(m,{rules,esc,actWord,summary}));
    if(sr.easy&&!ezLinked())$$("#icRes [data-icshow]").forEach(b=>{b.disabled=true;}); /* preview rules are not in the Rule Editor yet */
  }catch(e){icPut('<p class="dcwarn">The text could not be checked.</p>');}
}
function icShowWay(w){
  icWay=w==="shot"?"shot":"build";
  $$("#icWays button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.icway===icWay?"true":"false"));
  $("#icBuild").hidden=icWay!=="build";$("#icShot").hidden=icWay!=="shot";
  $("#icCarry").hidden=true;icRender();
}
const icRefresh=()=>{if(dtOpen())icRender();};
const icOpen=()=>{if(tdUi){tdUi.render();icRender();}};
function icCarryOver(){
  let s=null;try{s=specFromShot(dcParse(($("#dcTxt").value||"").trim()));}catch(e){}
  if(!s||!tdUi||!tdUi.load(s.spec))return;
  icShowWay("build");
  const n=$("#icCarry");n.innerHTML=s.missed.length?`<span>Taken from the screenshot. Please check these, they were left out or filled with a default:</span> ${s.missed.map(x=>`<span class="dcchip">${esc(x)}</span>`).join(" ")}`:"<span>Taken from the screenshot. Please check the values.</span>";n.hidden=false;
  const f=$("#tdHost select");if(f)f.focus({preventScroll:true});
}
function dcRun(){icRender();}
function dcShowRule(id,flash="flash"){
  if(!F.rules.some(r=>r.id===id))return;
  if(window.dtModal)dtModal(false);
  V.filter="all";V.q="";V.act=false;const q=$("#rq");if(q)q.value="";S.cur=id;S.open=true;revealRule(id);
  ezMode("adv");setView("edit");renderRows();renderEditor();
  requestAnimationFrame(()=>{const el=document.querySelector('.rc[data-rid="'+id+'"]');if(!el)return;
    el.scrollIntoView({block:"center",behavior:(window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches)?"auto":"smooth"});
    el.classList.remove(flash);void el.offsetWidth;el.classList.add(flash);setTimeout(()=>el.classList.remove(flash),1800);});
}
const dcStatus=(m,bad)=>{const e=$("#dcSt");if(e){e.textContent=m;e.style.color=bad?"var(--hide-fg)":"";}};
const dcProg=v=>{const p=$("#dcPg");if(!p)return;p.hidden=v===null;if(v!==null)p.value=v;};
async function dcFile(file){
  if(!file||!/^image\//.test(file.type||"")){dcStatus("That file is not an image.",true);return;}
  if(file.size>15*1048576){dcStatus("The image is larger than 15 MB.",true);return;}
  const job=++DC.job;DC.busy=true;DC.file=file;icShowWay("shot");stats.area("shot");
  const pv=$("#dcPv");if(pv){try{if(pv.dataset.u)URL.revokeObjectURL(pv.dataset.u);pv.dataset.u=URL.createObjectURL(file);pv.src=pv.dataset.u;pv.hidden=false;}catch(e){}}
  dcStatus("Downloading the text reader from a CDN… (first time only, about 10 MB). Drop screenshots are processed locally in your browser and are only sent if you choose to attach one to the feedback form.");dcProg(0);
  try{
    await dcLoad();
    if(job!==DC.job)return;
    dcStatus("Preparing the image…");const blob=await dcPrep(file);
    const r=await Tesseract.recognize(blob,dcOcrLang(),{logger:m=>{if(job!==DC.job)return;if(m.status==="recognizing text"){dcProg(m.progress);dcStatus("Reading the text… "+Math.round(m.progress*100)+"%");}else if(/loading|initializ/i.test(m.status||"")){dcStatus("Loading the text reader…");}}});
    if(job!==DC.job)return;
    $("#dcTxt").value=dcTextOf(r.data).replace(/[ \t]*\t[ \t]*/g," \u2502 ").trim(); /* show the column split as │ */dcProg(null);
    dcStatus($("#dcTxt").value?"Done. Fix the text below if a word was misread, then press Check text.":"No text found in this image. Try a sharper screenshot of the tooltip.",!$("#dcTxt").value);
    dcRun();
  }catch(e){
    if(job!==DC.job)return;dcProg(null);
    dcStatus("The text reader could not be loaded. Check your connection, or type or paste the tooltip text below.",true);
  }finally{if(job===DC.job)DC.busy=false;}
}
(function dcInit(){
  const z=$("#dcZone");if(!z)return;
  const pick=files=>{const f=[...files||[]].find(x=>/^image\//.test(x.type));if(f)dcFile(f);else if(files&&files.length)dcStatus("That file is not an image.",true);};
  $("#dcFile").onchange=e=>{pick(e.target.files);e.target.value="";};
  $("#dcPick").onclick=()=>$("#dcFile").click();
  ["dragenter","dragover"].forEach(ev=>z.addEventListener(ev,e=>{e.preventDefault();z.classList.add("over");}));
  ["dragleave","drop"].forEach(ev=>z.addEventListener(ev,e=>{e.preventDefault();z.classList.remove("over");}));
  z.addEventListener("drop",e=>pick(e.dataTransfer&&e.dataTransfer.files));
  z.addEventListener("click",e=>{if(!e.target.closest("button,input"))$("#dcFile").click();});
  z.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();$("#dcFile").click();}});
  document.addEventListener("paste",e=>{
    const cd=e.clipboardData;if(!cd)return;
    const f=[...(cd.files||[])].find(x=>/^image\//.test(x.type))||[...(cd.items||[])].map(i=>i.kind==="file"&&/^image\//.test(i.type)?i.getAsFile():null).find(Boolean);
    if(!f)return;
    e.preventDefault();if(!dtOpen())openDropTest("#itemCheck");dcFile(f);
  });
  $("#dcCheck").onclick=dcRun;
  let tm=0;$("#dcTxt").addEventListener("input",()=>{clearTimeout(tm);tm=setTimeout(dcRun,450);});
  $("#dcClear").onclick=()=>{DC.job++;DC.file=null;$("#dcTxt").value="";icRender();dcProg(null);dcStatus("");const pv=$("#dcPv");if(pv){pv.hidden=true;pv.removeAttribute("src");}};
  $("#dcToBuild").onclick=icCarryOver;
  $("#icWays").addEventListener("click",e=>{const b=e.target.closest("[data-icway]");if(b)icShowWay(b.dataset.icway);});
  $("#icRes").addEventListener("click",e=>{const b=e.target.closest("[data-icshow]");if(b){const r=F.rules.find(x=>String(x.id)===b.dataset.icshow);if(r)dcShowRule(r.id);}});
  $("#tdOpen").onclick=()=>{icShowWay("build");openDropTest("#itemCheck");const f=$("#tdHost select");if(f)f.focus({preventScroll:true});};
  window.dcParse=dcParse;window.dcCheck=dcCheck;window.dcRun=()=>icShowWay("shot");
})();

let ezNew=false; /* the filter is still linked, but Quick Setup writes other rules by now (a page update) */
const ezOutdated=()=>ezNew&&ezLinked();
let ezT=null,ezAsk=false,ezCode="",wizAsk=false; /* wizAsk: the wizard asked "Replace your rules?" and shows its done card after the answer */
function ezShowCode(t){ezCode=t;ezPreview();const x=$("#ez-code");if(x){x.focus();x.select();}}
/* a filter of your own: not empty, not an untouched game preset (such as the start filter) and not what Quick Setup wrote */
const ownFilter=()=>F.rules.length>0&&!ezLinked()&&!PRESETS.some(p=>ezHashF(p.build())===ezHashF(F));
/* Quick Setup with an own filter beside it: ask which of the two is meant. pick(true) = the own filter */
function askWhich(verb,preview,pick){
  const n=preview.length,m=F.rules.length;
  shrShow({title:verb==="share"?"Which filter do you want to share?":"Which filter do you want to copy?",desc:"Quick Setup shows a preview. It is not the filter in your Rule Editor.",body:"",focus:"shrPrev",buttons:[
    {id:"shrPrev",text:"Quick Setup preview ("+n+" rules)",cls:"gold",fn:()=>{shrClose();pick(false);}},
    {id:"shrOwn",text:"My filter ("+m+" rules)",fn:()=>{shrClose();pick(true);}},
    {id:"shrNo",text:"Cancel",fn:shrClose}]});
}
/* sure: the wizard just made this filter, so there is nothing to ask */
function ezCopy(sure){
  const g=easyGen(EZ.s),own=()=>copyFilter(F.rules,F.preset,false,"Copied your filter ("+F.rules.length+" rules)."),prev=()=>copyFilter(g.rules,"-1",false,ezLinked()?"":"Copied the Quick Setup preview ("+g.rules.length+" rules).");
  if(sure!==true&&(ownFilter()||ezOutdated()))askWhich("copy",g.rules,mine=>mine?own():prev());else prev();
}
function ezApply(){
  if(hero)hero.collapse();
  const g=easyGen(EZ.s);
  if(g.rules.length>MAX_RULES){ezAsk=false;ezPreview(g);toast("Not applied. "+COPY.over(g.rules.length),true);return false;}
  F.preset="-1";F.rules=g.rules;F.rules.forEach(r=>{r.id=uid();});
  EZ.h=ezHashF(F);ezNew=false;ezSave();S.cur=F.rules[0]?F.rules[0].id:null;ezAsk=false;fullRender();return true;
}
function ezMode(m,quiet){
  EZ.m=m==="easy"||m==="loot"?m:"adv";
  $("#clearF").style.display=EZ.m==="easy"?"none":"";$("#ezBox").hidden=EZ.m!=="easy";$("#edCols").hidden=EZ.m!=="adv";$("#lootBox").hidden=EZ.m!=="loot";
  ui.mode=EZ.m;
  stats.area(EZ.m==="easy"?"quick":EZ.m==="loot"?"loot":"editor");
  bumpRev();renderAdvExport();renderMD(); /* the module list reads the mode, so it needs a refresh when the mode flips */
  if(!quiet)ezSave();
  if(EZ.m==="easy"&&!quiet)ezRefresh();
  lootDraw();
  if(!quiet&&window.shSync)window.shSync();
}
/* ---- controls ---- */
const EZ_CI={attack:'<path d="M4 20 15 9M13 5l6 6M15 9l5-5"/>',spell:'<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',minion:'<path d="M12 3a7 7 0 0 0-5 12v4h10v-4a7 7 0 0 0-5-12z"/><path d="M9.500 11h.01M14.500 11h.01M10 19v-3M14 19v-3"/>',melee:'<path d="M5 5l9 9M19 5l-9 9M4 20l4-4M20 20l-4-4"/>',slam:'<path d="M12 3v11M7 9l5 5 5-5M4 20h16"/>',bow:'<path d="M6 4c8 2 8 14 0 16M6 12h14M16 8l4 4-4 4"/>',chain:'<circle cx="5" cy="12" r="2"/><circle cx="19" cy="5.500" r="2"/><circle cx="19" cy="18.500" r="2"/><path d="M7 11l10-4.500M7 13l10 4.500"/>',trap:'<path d="M12 4l8 14H4z"/><path d="M12 10v3"/>',totem:'<path d="M8 3h8v18H8z"/><path d="M8 9h8M8 15h8M11 6h2"/>',channel:'<circle cx="5" cy="12" r="2.500"/><path d="M10 12h11M10 8l10-3M10 16l10 3"/>',orbit:'<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-35 12 12)"/><circle cx="19" cy="7" r="1.500"/>',phys:'<path d="M12 3l8 5v8l-8 5-8-5V8z"/>',fire:'<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 3-6 .5 1.500 1.500 2 2 3 0-3-1-4 0-7z"/>',cold:'<path d="M12 3v18M4 7.500l16 9M20 7.500l-16 9"/>',light:'<path d="M13 2 5 14h6l-1 8 8-12h-6z"/>',pois:'<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',holy:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',bleed:'<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z"/>',ign:'<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 3-6"/><path d="M12 14v4"/>',life:'<path d="M12 20s-8-5-8-11a4.500 4.500 0 0 1 8-2 4.500 4.500 0 0 1 8 2c0 6-8 11-8 11z"/>',armour:'<path d="M12 3l7 3v6c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6z"/>',evasion:'<path d="M3 8h9M3 16h9M5 12h8"/><path d="M15 5l6 7-6 7"/>',es:'<path d="M12 3l7 3v6c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6z"/><path d="M13 8l-3 5h3l-1 3"/>',res:'<path d="M12 3l8 4v5c0 5-4 8-8 9-4-1-8-4-8-9V7z"/><path d="M9 12h6M12 9v6"/>',aoe:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/>',curse:'<path d="M12 3a8 8 0 0 0-5 14v3h10v-3a8 8 0 0 0-5-14z"/><path d="M9 11l2 2M15 11l-2 2"/>',move:'<path d="M4 15l5-5 4 4 7-8M15 6h5v5"/>',mana:'<path d="M12 3l6 9-6 9-6-9z"/><path d="M12 8v8"/>',leech:'<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z"/><path d="M12 11v5M9.500 13.500 12 16l2.500-2.500"/>'};
const EZ_IC={attack:"#cbd5e1",spell:"#a78bfa",minion:"#a3e635",melee:"#fb923c",slam:"#fbbf24",bow:"#4ade80",chain:"#facc15",trap:"#f97316",totem:"#d6a35c",channel:"#38bdf8",orbit:"#818cf8",phys:"#cbd5e1",fire:"#ff7a2f",cold:"#5cd6ff",light:"#ffd21f",pois:"#34d399",holy:"#fde68a",bleed:"#fb4b6a",ign:"#ff9f43",life:"#ff5470",armour:"#7aa7ff",evasion:"#2dd4bf",es:"#60a5fa",res:"#5eead4",aoe:"#a78bfa",curse:"#c084fc",move:"#4ade80",mana:"#818cf8",leech:"#f43f5e"};
const idolChip=t=>{t=cleanLineText(t).replace(/\s*\(.*$/,"");return t.length>46?t.slice(0,44)+"…":t;}; /* chip label: the line text without its explanation in brackets */
const ezBtn=(d,label,ic)=>`<button type="button" class="cb2" data-ez="${d}" aria-pressed="false"${ic&&EZ_IC[ic]?` style="--ic:${EZ_IC[ic]}"`:""}>${ic?ezIco(ic):""}<span>${esc(label)}</span></button>`;
const iaBtn=x=>ezBtn("ia,"+x.id,idolChip(x.t)).replace("</button>","<i class=\"mbtag\">Matches your picks</i></button>"); /* #6: the tag shows only on chips with .mb */
const EZ_ICO={play:'<path d="M5 19 19 5M14 5h5v5M7 17l-3 3"/>',dmg:'<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 3-6 .5 1.5 1.5 2 2 3 0-3-1-4 0-7z"/>',def:'<path d="M12 3l7 3v6c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6z"/>',util:'<path d="M13 2 5 14h6l-1 8 8-12h-6z"/>'};
const ezIco=k=>`<svg class="ezico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EZ_ICO[k]||EZ_CI[k]||""}</svg>`;
const ezChip=k=>{const a=EZ_ARCH.find(x=>x.k===k),io=!(a.ids||[]).length&&(a.idol||[]).length&&!/\(Idols\)/.test(a.n); /* #28: picks without gear lines change Idols only */
  return io?ezBtn("arch,"+a.k,a.n,a.k).replace("</button>","<i class=\"ezio\">Idols only</i></button>"):ezBtn("arch,"+a.k,a.n,a.k);};
const EZ_OPEN=new Set(); /* focus groups opened with More */
/* core chips first; the rest (class ezx) only shows when its group is open or it is picked */
function ezFocusGroup([t,ic,blocks],gi){
  const ks=blocks.flatMap(([bt,k])=>k),core=ks.filter(k=>!EZ_MORE.includes(k));
  const extra=blocks.map(([bt,k])=>[bt||"Skill mechanics",k.filter(x=>EZ_MORE.includes(x))]).filter(b=>b[1].length);
  const n=ks.length-core.length;
  return `<div class="ezg${EZ_OPEN.has(gi)?" open":""}" role="group" aria-label="${esc(t)}"><div class="ezgt">${ezIco(ic)}<span>${esc(t)}</span></div><div class="chips">${core.map(ezChip).join("")}${extra.map(([bt,k])=>`<span class="ezsub">${esc(bt)}</span>${k.map(k=>`<span class="ezx">${ezChip(k)}</span>`).join("")}`).join("")}</div>${n?`<button type="button" class="linkbtn ezmb" data-ezmore="${gi}" data-n="${n}" aria-expanded="${EZ_OPEN.has(gi)}">${EZ_OPEN.has(gi)?"Less":"More ("+n+")"}</button>`:""}</div>`;
}
/* Easy Mode in three steps: 1 strictness (preset), 2 build highlights (picks and an imported build), 3 economy & always keep; then the live drop preview.
   Same settings as before (EZ.s): nothing new is written into the filter code. The "Custom" badge is gone: a formula pill and a Reset link show deviations. */
const EZ_ROWS=()=>[["Playstyle","play",EZ_GRP[0]],["Damage","dmg",EZ_GRP[1]],["Defense & Util","def",[EZ_GRP[2],EZ_GRP[3]]]];
/* Easy Mode colour choice: one select per group the step creates; empty = the generator's own colour (Beam and Sound never change) */
const EZ_COLNAMES={core:"Core-touched",tsw:"Truesworn bases",bases:SECTION_NAMES.bases,gear:SECTION_NAMES.gear,uniques:SECTION_NAMES.uniques,idols:SECTION_NAMES.idols,runes:SECTION_NAMES.runes,ashen:SECTION_NAMES.ashen};
function ezRow([label,ic,grp],ri){
  const groups=Array.isArray(grp[0])?grp:[grp],blocks=groups.flatMap(g=>g[2]);
  return ezFocusGroup([label,ic,blocks],ri);
}
/* Strictness cards: sample ground labels (decoration, game item names) and a strength meter, in the order of EZ_PRE_IDS */
const EZ_SCENES=[[["dim","Normal Ring"],["","Magic Bow"],["rare","Rare Ruby Ring"],["","Iron Visage"]],[["rare","Rare Ruby Ring"],["core","Core-touched Relic"]],[["core","Core-touched Relic"]]];
const EZ_PIPS=["Shows a lot","Balanced","Only the best"];
/* Economy cards: one ground label that shows what the choice does with the item */
const ezPv=(id,icon,title)=>`<h4 class="ezc3t"><span class="ezic">${li(icon)}</span>${title}</h4><div class="ezpv" aria-hidden="true"><span class="ezlbl" id="${id}"></span></div>`;
function ezBuild(){
  const pre=id=>{const p=EZ_PRESETS[id];const i=EZ_PRE_IDS.indexOf(id);return `<button type="button" data-ez="pre,${id}" aria-pressed="false" title="${esc(p.short)}"><span class="ezsc" aria-hidden="true">${(EZ_SCENES[i]||[]).map(([c,t])=>`<span class="ezlbl ${c}">${t}</span>`).join("")}</span><span class="cn">${esc(p.name)}</span><span class="cd">${esc(p.short)}</span><span class="ezpips">${[0,1,2].map(n=>`<i${n<=i?' class="on"':""}></i>`).join("")}<span>${EZ_PIPS[i]||""}</span></span></button>`;};
  const kc=[["core","Core-touched"],["runes","Rune bases"],["tsw","Truesworn"]];
  $("#ezCtl").innerHTML=`
  <section class="ezs ezstep" aria-labelledby="ez-h1"><div class="ezh"><h3 id="ez-h1" class="ezt"><span class="ezn">1</span>Strictness</h3>${hb("ezPre")}<span id="ezFormula" class="ezpill" aria-live="polite"></span><button type="button" class="linkbtn ezreset" id="ezReset" data-ezact="reset" hidden></button></div>
    <div class="seg tray ezstrict" role="group" aria-label="Strictness">${EZ_PRE_IDS.map(pre).join("")}</div><p class="hint ezpdesc" id="ezPreDesc"></p><p class="hint ezsum" id="ezPreNote" hidden></p></section>
  <section class="ezs ezstep" aria-labelledby="ez-h2"><div class="ezh"><h3 id="ez-h2" class="ezt"><span class="ezn">2</span>Build focus</h3>${hb("ezWant")}<span class="ezpk" id="ezPicked" aria-live="polite"></span><span class="ezpk" id="ezBld" hidden></span>
    </div>
    <div class="ezbzline"><span class="ezbzlab">${li("zap")}<span>Got a build? Import it:</span></span><label class="sr" for="ezBzIn">Build link</label><input id="ezBzIn" class="field" type="text" autocomplete="off" spellcheck="false" placeholder="Paste a build link"><button type="button" class="btn" data-ezact="bzin">Import Build</button><button type="button" class="btn" data-ezact="demo">Demo</button><button type="button" class="btn ezclr" data-ezact="clearall" title="Unpick every highlight and remove the build. Ctrl+Z brings them back.">Clear</button></div>
    <div class="eztags" id="ezTags" aria-live="polite"></div>
    <div class="ezrows">${EZ_ROWS().map(ezRow).join("")}</div>
    <details class="ezpickmore" id="ezPickMore"><summary>Details: Riven Lines</summary>
      <div class="ez3 ezpm">
        <div class="ezc3" id="ezT0"><h4 class="ezc3t">Riven Lines</h4><div class="chips">${ezBtn("t0,all","All Riven Lines")}${EZ_T0.map(id=>ezBtn("t0,"+id,cleanLineText(LINEN[id]))).join("")}</div><p class="hint ezsum ezhit" id="ezT0Hit" hidden><span class="hitdot"></span><span>Build focus</span></p><p class="hint ezsum">Pick the Riven Lines you want to see. None picked: every Riven Line, in Uber Strict without the resistance lines.</p></div>
      </div></details></section>
  <section class="ezs ezstep" aria-labelledby="ez-hi"><div class="ezh"><h3 id="ez-hi" class="ezt"><span class="ezn">3</span>${li("gem")}Idols</h3></div>
    <div class="ezidols l2-panel" id="ezIdols">
      <div class="seg tray ezidolm" role="group" aria-label="Idols"><button type="button" data-ez="idol,match" aria-pressed="false">Only my picks</button><button type="button" data-ez="idol,all" aria-pressed="false">Show All</button><button type="button" data-ez="idol,none" aria-pressed="false">Hide</button></div><p class="hint ezsum">Choose how Idols are handled: keep only the ones that match your picks, keep every Idol, or hide them all.</p>
      <div class="ezidsh" id="ezIS"><h5 class="ezsub">Idol shapes</h5><div class="chips">${ezBtn("isz,all","All shapes")}${EZ_IDOLSZ.map(x=>ezBtn("isz,"+x[0],x[1])).join("")}</div><p class="hint ezsum">Pick the Idol shapes you want to see. A turned shape is the same shape. None picked: every shape.</p><p class="hint ezsum">Shape lists on Idol rules are not tested in the game yet.</p></div>
      <div class="ezidsh" id="ezIA"><h5 class="ezsub">Named affixes</h5>
        <div class="chips">${ezBtn("ia,auto","Automatic")}${ezBtn("ia,none","None")}</div>
        <h6 class="ezsub2">2x2 Grand</h6><div class="chips">${EZ_IDOLG.map(iaBtn).join("")}</div>
        <details class="ezidmore"><summary>More (${EZ_IDOLN.length})<span class="ezmbn" id="ezIMn" hidden> · <span>Matches your picks</span> <b id="ezIMc"></b></span></summary><div class="chips">${EZ_IDOLN.map(iaBtn).join("")}</div></details>
        <p class="hint ezsum ezmbhint" id="ezIMh" hidden><span class="mbdot"></span><span>Blue lines are ones that your picks from step 2 look for. Only the gold chips get the beam.</span></p><p class="hint ezsum">Idols with a picked line get a green beam and the Chime. Auto picks the Grand lines with the lowest spawn weight; all other Idol lines have the same weight. Named lines on Idol rules are not confirmed in the game yet.</p><p class="hint ezsum">Auto also picks the Grand lines for faster Aura Skills and for Afterimage damage.</p></div></div></section>
  <section class="ezs ezstep" aria-labelledby="ez-h3"><div class="ezh"><h3 id="ez-h3" class="ezt"><span class="ezn">4</span>Economy &amp; always keep</h3><span class="ezprio">Always Keep overrides Sell &amp; Hide</span></div>
    <div class="ez3">
      <div class="ezc3" id="ezNM">${ezPv("ezPvNM","package","Normal &amp; Magic")}<div class="chips">${ezBtn("hn","Normal")}${ezBtn("hm","Magic")}</div>
        <div class="seg tray" role="group" aria-label="Normal and Magic gear: sell or hide"><button type="button" data-ez="nm,sell" aria-pressed="false">Sell</button><button type="button" data-ez="nm,hide" aria-pressed="false">Hide</button></div><p class="hint ezsum" id="ezSumH"></p></div>
      <div class="ezc3" id="ezDR">${ezPv("ezPvDR","sparkles","Dwarven Runes")}
        <div class="seg tray" role="group" aria-label="Normal and Magic Dwarven Runes"><button type="button" data-ez="dr,show" aria-pressed="false">Show All</button><button type="button" data-ez="dr,hide" aria-pressed="false">Hide</button></div><p class="hint ezsum">Sell does not work on Dwarven Runes in the game (they give no gold), so there is no Sell here.</p></div>
      <div class="ezc3" id="ezGH">${ezPv("ezPvGH","gem","Gems")}
        <div class="seg tray" role="group" aria-label="Gems"><button type="button" data-ez="gems,0" aria-pressed="false">Show</button><button type="button" data-ez="gems,1" aria-pressed="false">Hide</button><button type="button" data-ez="gems,2" aria-pressed="false">Sell</button></div><p class="hint ezsum">Show leaves Gems alone. Hide and Sell only work on Gems.</p></div>
      <div class="ezc3 ezkeep" id="ezKeep">${ezPv("ezPvK","shield","Always keep")}<button type="button" class="btn ezprot" data-ezact="protect" aria-pressed="false" id="ezProt"></button>
        <div class="chips">${kc.map(k=>ezBtn("keep,"+k[0],k[1])).join("")}${ezBtn("ga","Ashen & Gnome")}</div><p class="hint ezsum" id="ezSumK"></p></div>
    </div>
</section>
  <section class="ezs ezstep" aria-labelledby="ez-h5" id="ezLook"><div class="ezh"><h3 id="ez-h5" class="ezt"><span class="ezn">5</span>Look</h3>${hb("ezLook")}<span class="ezsp"></span><button type="button" class="linkbtn" data-lkreset="all" id="ezLkReset" hidden>Reset all</button></div>
    <div class="ezlkall" role="group" aria-label="All highlights and beams"><b>All highlights and beams</b><div class="seg"><button type="button" data-ez="hls,1" aria-pressed="false">On</button><button type="button" data-ez="hls,0" aria-pressed="false">Off</button></div><span class="hint">Off turns every highlight and beam of the groups below into a plain Show.</span></div><div id="ezLookBody"></div></section>
  <section class="ezs ezlive tray" aria-labelledby="ez-h4"><div class="ezh"><h3 id="ez-h4" class="ezt">Live drop preview</h3><span id="ezLiveF" class="ezpill" aria-live="polite"></span></div><div class="ezdrops" id="ezDrops"></div></section>`;
}
/* the preset the current settings come from: the picked one, otherwise the one they match best */
function ezBase(s){
  if(EZ_PRESETS[s.pre])return s.pre;
  let best=EZ_PRE_IDS[0],bn=-1;EZ_PRE_IDS.forEach(id=>{const v=EZ_PRESETS[id].vals,n=Object.keys(v).filter(k=>v[k]===s[k]).length;if(n>bn){bn=n;best=id;}});return best;
}
const ezDeviates=s=>{const b=ezPreset(ezBase(s),s);return ezOwnedChanged(b,s);};
/* the formula pill ("Endgame + 2 Highlights"), as separate pieces so each piece is translated on its own (preset name, "N Highlights", "Build", "(adjusted)") */
function ezFormulaHTML(s,rules){
  const n=EZ_ARCH.filter(a=>s.arch[a.k]).length,p=[`<span>${esc(EZ_PRESETS[ezBase(s)].name)}</span>`];
  if(n)p.push(`<span>${n} Highlight${n===1?"":"s"}</span>`);if(s.bld)p.push("<span>Build</span>");
  return p.join(" + ")+(ezDeviates(s)?" <span>(adjusted)</span>":"")+(rules!==undefined?` · <span>${rules} rule${rules===1?"":"s"}</span>`:"");
}
/* four sample drops, checked against the Easy Mode rules (first match wins, Uniques and the like are never hidden) */
const EZ_VERB={0:["Hidden","c-hide"],1:["Shown","c-show"],2:["Highlighted","c-hl"],3:["Beam","c-hl"],4:["Sold","c-hide"],5:["Salvaged","c-hide"]};
function ezSampleDrops(s){
  const picked=EZ_ARCH.filter(a=>s.arch[a.k]).flatMap(a=>a.ids||[]);
  const lbl=id=>cleanLineText(LINEN[id]||id);
  const lv=(end,early)=>s.st===0?early:end; /* Leveling shows examples from level 5 to 40 */
  const ring="ruby_ring",bow=BASE_BY_ID.bow_8?"bow_8":BASES.find(b=>b.sub==="bow").id;
  /* a line of the same text that this base can roll (the same text can have several ids) */
  const roll=(base,ids)=>{const av=linesForBase(base),out=[];ids.forEach(w=>{const a=av.find(x=>x.id===w)||av.find(x=>x.label===LINEN[w]);if(a&&!out.includes(a.id))out.push(a.id);});return out;};
  const rare=(base,ids)=>{const lines=ids.slice(0,2).map((id,i)=>({id,tier:i?2:1}));const it=testItem({base,rar:"R",lvl:lv(82,40),lines});return it&&[`Rare ${it.name.replace(/^Rare /,"")}, item level ${lv(82,40)}: `+lines.map(l=>"T"+l.tier+" "+lbl(l.id)).join(", "),it];};
  /* the base that can roll most of your picked lines (ring first, so a plain build keeps the old example) */
  const kinds=new Map();BASES.forEach(b=>{const k=b.kind+"/"+b.sub;if(!kinds.has(k))kinds.set(k,b.id);});
  let best=null;[ring,bow,...kinds.values()].forEach(id=>{const n=picked.length?roll(id,picked).length:0;if(n&&(!best||n>best.n))best={id,n};});
  const mine=best?rare(best.id,roll(best.id,picked)):null;
  const other=rare(ring,roll(ring,["life","fire_res","cold_res","life_regen"]));
  const magic=roll(bow,picked.concat(["attack_speed"]));
  const yours=picked.map(id=>LINEN[id]),otherMine=["life","fire_res"].some(id=>yours.includes(LINEN[id]));
  return [
    [`Normal ring, item level ${lv(70,30)}`,testItem({base:ring,rar:"N",lvl:lv(70,30)})],
    magic.length?[`Magic bow, item level ${lv(75,15)}: T2 ${lbl(magic[0])}`,testItem({base:bow,rar:"M",lvl:lv(75,15),lines:[{id:magic[0],tier:2}]})]:[`Magic bow, item level ${lv(75,15)}`,testItem({base:bow,rar:"M",lvl:lv(75,15)})],
    mine,
    other&&[other[0]+(picked.length&&!otherMine?" "+tx("(not your picks)"):""),other[1]],
    ["Core-touched base, Normal",testItem({base:ring,rar:"N",lvl:lv(60,5),core:true})]
  ].filter(x=>x&&x[1]);
}
function ezLive(g){
  const box=$("#ezDrops");if(!box)return;
  g=g||easyGen(EZ.s);if(window.wizRules)window.wizRules(g.rules.length,ezBadge(EZ.s,ezLinked(),!!EZ.h),budgetLine(g.rules));const lf=$("#ezLiveF");if(lf)lf.innerHTML=ezFormulaHTML(EZ.s,g.rules.length);
  box.innerHTML=ezSampleDrops(EZ.s).map(([lab,it])=>{const t=testDrop(g.rules,it),[w,c]=EZ_VERB[t.v]||EZ_VERB[1];
    const why=t.guard?`<span>never hidden</span>`:t.i>=0?`<span>Caught by</span> “${esc(g.rules[t.i].name)}”`:`<span>no rule, so shown</span>`;
    return `<div class="ezdrop"><span class="ezdn">${esc(lab)}</span><b class="${c}">${w}</b><small>${why}</small></div>`;}).join("");
}
const ezJoin=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a[a.length-1];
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
function ezSync(){
  const s=EZ.s;
  ezLookSync();
  const pk=EZ_ARCH.filter(a=>s.arch[a.k]).length,pe=$("#ezPicked"),ce=$("#ezCtl .ezclr");
  if(pe)pe.textContent=pk?pk+" picked":"";if(ce)ce.disabled=!pk&&!s.bld;
  {const tg=$("#ezTags");if(tg){const h=EZ_ARCH.filter(a=>s.arch[a.k]).map(a=>`<button type="button" class="eztag" data-eztag="${a.k}" title="Remove focus tag"><span>${esc(a.n)}</span>${li("x")}</button>`).join("");if(tg.innerHTML!==h)tg.innerHTML=h;}}
  const bl=$("#ezBld");if(bl){bl.hidden=!s.bld;bl.innerHTML=s.bld?"<b>Build</b> "+esc(s.bld.n||"imported"):"";}
  {const base=ezBase(s),f=$("#ezFormula"),r=$("#ezReset"),pd=$("#ezPreDesc");if(f)f.innerHTML=ezFormulaHTML(s);
    if(r){r.hidden=!ezDeviates(s);r.innerHTML="↺ <span>Reset to "+esc(EZ_PRESETS[base].name)+" defaults</span>";}if(pd)pd.textContent=EZ_PRESETS[base].short;
    {const pn=$("#ezPreNote"),t=EZ_UNTESTED[base]||"";if(pn){pn.textContent=t;pn.hidden=!t;}}}
  {const want=new Set(EZ_ARCH.filter(a=>s.arch[a.k]).flatMap(a=>(a.ids||[]).concat(a.idol||[])));let n=0;
    $$("#ezT0 button[data-ez]").forEach(b=>{const id=b.dataset.ez.split(",")[1],hit=id!=="all"&&want.has(id);b.classList.toggle("hit",hit);if(hit)n++;});
    const hn=$("#ezT0Hit");if(hn)hn.hidden=!n;}
  /* Idol lines the current build picks look for (same lines as the Idol rules, Easy Mode never lists them elsewhere); a chip gets the blue "Matches build" mark, the gold beam stays for the picked lines */
  {const lit=s.idol!=="none"&&(s.idol==="match"||s.hl),tx=new Set();
    if(lit)EZ_ARCH.filter(a=>s.arch[a.k]).forEach(a=>ezIdolIds(a,s).forEach(id=>tx.add(LINEN[id])));
    let all=0,more=0;
    $$("#ezIA button[data-ez^='ia,']").forEach(b=>{const id=b.dataset.ez.split(",")[1],m=!!LINEN[id]&&tx.has(LINEN[id]);b.classList.toggle("mb",m);if(m){all++;if(b.closest(".ezidmore"))more++;}});
    const sm=$("#ezIMn"),sc=$("#ezIMc"),hh=$("#ezIMh");if(sm)sm.hidden=!more;if(sc)sc.textContent=more;if(hh)hh.hidden=!all;}
  $$("#ezCtl button[data-ez]").forEach(b=>{
    const[k,v]=b.dataset.ez.split(",");
    if(k==="clear")return;
    const on=k==="pre"?ezBase(s)===v:k==="nm"?(v==="sell")===!!s.hs:k==="dr"?(v==="hide")===!!s.hr:k==="arch"?s.arch[v]:k==="keep"?s.keep[v]:k==="t0"?(v==="all"?!s.t0.length:s.t0.includes(v)):k==="isz"?(v==="all"?!s.isz.length:s.isz.includes(v)):k==="ia"?(v==="auto"?s.ia===null:v==="none"?s.ia!==null&&!s.ia.length:(s.ia===null?EZ_IDOLRARE:s.ia).includes(v)):(k==="hn"||k==="hm"||k==="hs"||k==="ga"||k==="hr"||k==="hl")?s[k]:k==="hls"?String(s.hl)===v:String(s[k])===v;
    b.setAttribute("aria-pressed",on?"true":"false");
  });
  const keep=[s.keep.core&&"Core-touched",s.keep.runes&&"Rune bases",s.keep.tsw&&"Truesworn bases",s.ga&&"Ashen & Gnome-made"].filter(Boolean);
  $("#ezSumK").textContent=keep.length?"Always shown, above every hide and sell.":"Nothing is protected.";
  {const pb=$("#ezProt"),kc=$("#ezKeep");if(pb){pb.textContent=keep.length+"/4 Protected";pb.setAttribute("aria-pressed",keep.length===4?"true":"false");}if(kc)kc.classList.toggle("on",keep.length>0);}
  {const pv=(id,cls,text)=>{const e=$(id);if(e){e.className="ezlbl "+cls;e.textContent=text;}};
    pv("#ezPvNM",s.hn||s.hm?(s.hs?"sell":"hide"):"",s.hn&&!s.hm?"Normal Ring":"Magic Bow");
    pv("#ezPvDR",s.hr?"hide":"","Dwarven Rune");
    pv("#ezPvGH",["","hide","sell"][s.gems]||"","Gem");
    pv("#ezPvK",keep.length?"core":"dim","Core-touched Relic");}
  {const nm=$("#ezNM");if(nm)nm.classList.toggle("off",!s.hn&&!s.hm);}
  const hid=[s.hn&&s.hm?"Normal and Magic gear":s.hn?"Normal gear":s.hm?"Magic gear":"",s.hr?"Normal and Magic Dwarven Runes":""].filter(Boolean);
  $("#ezSumH").textContent=hid.length?(s.hs&&(s.hn||s.hm)?"Hidden, and the gear is sold: ":"Hidden: ")+ezJoin(hid)+".":easyGen(s).rules.some(r=>r.name.includes("gear (ilvl 10+)"))?"Normal gear from item level 10 and Magic gear from item level 20 are hidden.":"Nothing is hidden by rarity.";
}
function ezPreview(g){
  g=g||easyGen(EZ.s);ezLive(g);
  const n=g.rules.length,over=n>MAX_RULES,linked=ezLinked(),div=!!EZ.h&&!linked,act=F.rules.length;
  const sh=deadRules(g.rules).map(d=>"Rule "+(d.i+1)+" ("+g.rules[d.i].name+") "+d.why+"."); /* flagged, never removed */
  const bg=ezBadge(EZ.s,linked,!!EZ.h);
  let alerts="",msg="",btn="";
  if(over)alerts+=`<div class="ezerr" role="alert"><b>${COPY.over(n)}</b><p class="hint u-margin-6px-0-0">Nothing was applied. Your filter keeps its ${act} rule${act===1?"":"s"}.</p></div>`;
  if(div)alerts+=`<div class="ezbanner" role="alert"><b>Your filter was changed outside Quick Setup.</b><p class="hint u-margin-6px-0-8px">Quick Setup stopped controlling it, so your work is safe. Replace it with the Quick Setup rules (Ctrl+Z brings yours back) or keep it and carry on in Rule Editor.</p><div class="ezrow"><button type="button" class="btn danger" data-ezact="replace"${over?" disabled":""}>Replace with Quick Setup rules</button><button type="button" class="btn" data-ezact="keep">Keep my filter, go to Rule Editor</button></div></div>`;
  else if(linked&&ezNew&&!over)alerts+=`<div class="ezbanner" role="alert"><b>Quick Setup has newer rules than your filter.</b><p class="hint u-margin-6px-0-8px">Your filter keeps its rules until you apply the new ones. Ctrl+Z brings them back.</p><div class="ezrow"><button type="button" class="btn gold" data-ezact="replace">Apply the new rules</button></div></div>`;
  else if(linked)msg="Applied. Quick Setup controls your filter.";
  else if(ezAsk&&!over)alerts+=`<div class="ezbanner" role="alert"><b>Replace your current ${act} rule${act===1?"":"s"}?</b><p class="hint u-margin-6px-0-8px">Quick Setup builds the whole filter. Ctrl+Z brings your rules back.</p><div class="ezrow"><button type="button" class="btn gold" data-ezact="replace">Replace</button><button type="button" class="btn" data-ezact="cancel">Cancel</button></div></div>`;
  else{msg="Not applied yet.";btn=`<button type="button" class="btn gold" data-ezact="apply"${over?" disabled":""}>${li("check")}Apply to my filter</button>`;}
  const w=g.notes.concat(sh);
  const top=alerts+`<div class="ezbrow">${bg?`<span class="ezbadge${bg.custom?" custom":""}">${esc(bg.label)}</span>`:""}<span class="ezcnt${over?" bad":""}"><b>${n} / ${MAX_RULES}</b> rules</span>${msg?`<span class="hint ezmsg">${esc(msg)}</span>`:""}${btn}</div>`+
  (ezCode?`<div class="sub"><textarea id="ez-code" class="field u-width-100" readonly rows="4" aria-label="Filter code">${esc(ezCode)}</textarea></div>`:"");
  const bot=`
    <ol class="ezol">${g.rules.map(r=>`<li><span class="hint">${esc(actWord(r.action))}</span> ${esc(r.name)}</li>`).join("")||"<li class=\"hint\">No rules: everything is shown.</li>"}</ol>
  ${w.length?`<span class="lab">Warnings</span>${w.map(t=>`<p class="hint ezw">${esc(t)}</p>`).join("")}`:""}
`;
  $("#ezOut").innerHTML=top;$("#ezOut2").innerHTML=bot;
  $("#ezDetT").textContent="Preview rules"+(w.length?" · "+w.length+" note"+(w.length>1?"s":""):"");$("#ezDetS").classList.toggle("bad",over);
}
const ezRefresh=()=>{ezSync();ezPreview();};
function ezTouched(){
  bumpRev();ezSave();ezCode="";ezSync();ezPreview();renderAdvExport();if(!ezLinked())snap();if(dtOpen())renderDrops();if(window.shSync)window.shSync();
  clearTimeout(ezT);ezT=setTimeout(()=>{if(ezLinked())ezApply();},250);
}
(function ezInit(){
  /* a first visit (no Easy Mode state saved yet) starts from the Endgame defaults; a saved state stays as it is */
  try{if(localStorage.getItem(EZ_KEY)===null&&!EZ.s.pre&&!EZ.h){EZ.s=ezPreset("endgame",EZ.s);EZ.w=1;EZ.m="easy";}}catch(e){}
  ezBuild();
  const bx=$("#ezBox");
  $("#ezMode").addEventListener("click",e=>{const b=e.target.closest("button[data-ezm]");if(b)ezMode(b.dataset.ezm);});
  bx.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b||b.disabled)return;
    if(b.dataset.ezact){
      const a=b.dataset.ezact;
      if(a==="apply"){if(ownFilter()){ezAsk=true;ezPreview();}else if(ezApply())toast("Quick Setup rules applied. Ctrl+Z undoes it.");}
      else if(a==="replace"){if(ezApply()){toast("Quick Setup rules applied. Ctrl+Z undoes it.");if(wizAsk){wizAsk=false;ezCopy(true);if(window.wizFinish)window.wizFinish();}}}
      else if(a==="cancel"){ezAsk=false;wizAsk=false;ezPreview();}
      else if(a==="keep"){EZ.h="";ezSave();ezAsk=false;wizAsk=false;ezMode("adv");}
      else if(a==="adv")ezMode("adv");
      else if(a==="copy")ezCopy();
      else if(a==="bz")bzAsk();
      else if(a==="reset"){EZ.s=ezPreset(ezBase(EZ.s),EZ.s);ezTouched();toast("Reset to "+EZ_PRESETS[EZ.s.pre].name+" defaults. Your highlights and build stay. "+COPY.undo);}
      else if(a==="bzin"){const v=($("#ezBzIn").value||"").trim(),m=v.match(/buildz=([A-Za-z0-9_-]+)/)||v.match(/^([A-Za-z0-9_-]{20,})$/);
        if(!m){toast("This is not a valid build link.",true);return;}
        bzUnpack(m[1]).then(j=>{$("#ezBzIn").value="";bzEasy(j);}).catch(()=>toast("This is not a valid build link.",true));}
      else if(a==="demo"){fetch("data/demo-build.json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(j=>bzEasy(j)).catch(()=>toast("The demo build could not be loaded.",true));}
      else if(a==="clearall"){const s=EZ.s;EZ_ARCH.forEach(x=>{s.arch[x.k]=0;});s.bld=null;EZ.s=ezSane(s);ezTouched();toast("Highlights and build cleared. "+COPY.undo);}
      else if(a==="protect"){const s=EZ.s,all=s.keep.core&&s.keep.runes&&s.keep.tsw&&s.ga,v=all?0:1,before=JSON.parse(JSON.stringify(s));s.keep.core=s.keep.runes=s.keep.tsw=v;s.ga=v;if(ezOwnedChanged(before,s)&&s.pre)s.pre="custom";EZ.s=ezSane(s);ezTouched();}
      return;
    }
    if(b.dataset.ezmore!==undefined){const gi=+b.dataset.ezmore,on=!EZ_OPEN.has(gi);on?EZ_OPEN.add(gi):EZ_OPEN.delete(gi);b.closest(".ezg").classList.toggle("open",on);b.setAttribute("aria-expanded",on);b.textContent=on?"Less":"More ("+b.dataset.n+")";return;}
    const pick=b.dataset.ez||(b.dataset.eztag?"arch,"+b.dataset.eztag:"");
    if(!pick)return;
    const[k,v]=pick.split(","),s=EZ.s,before=JSON.parse(JSON.stringify(s));
    /* Sell needs a confirmation first (Caution); turning it off needs none */
    if((k==="hs"&&!s.hs)||(k==="gems"&&+v===2&&s.gems!==2)){
      const kind=k==="gems"?"gems":s.hn&&!s.hm?"normal":s.hm&&!s.hn?"magic":"normalmagic";
      askCaution([kind]).then(ok=>{if(ok){if(k==="hs")s.hs=1;else s.gems=2;if(s.pre)s.pre="custom";EZ.s=ezSane(s);ezTouched();}});return;}
    if(k==="pre"){if(EZ_PRESETS[v]){EZ.s=ezPreset(v,s);ezTouched();}return;}
    if(k==="nm"){if(v==="sell"&&!s.hs){const kind=s.hn&&!s.hm?"normal":s.hm&&!s.hn?"magic":"normalmagic";askCaution([kind]).then(ok=>{if(ok){s.hs=1;if(s.pre)s.pre="custom";EZ.s=ezSane(s);ezTouched();}});return;}
      if(v==="hide"&&s.hs){s.hs=0;if(s.pre)s.pre="custom";EZ.s=ezSane(s);ezTouched();}return;}
    if(k==="dr"){const want=v==="hide"?1:0;if(s.hr!==want){s.hr=want;if(s.pre)s.pre="custom";EZ.s=ezSane(s);ezTouched();}return;}
    if(k==="clear")EZ_ARCH.forEach(a=>{s.arch[a.k]=0;});
    else if(k==="arch")s.arch[v]=s.arch[v]?0:1;
    else if(k==="keep")s.keep[v]=s.keep[v]?0:1;
    else if(k==="t0"||k==="isz"){if(v==="all")s[k]=[];else s[k]=s[k].includes(v)?s[k].filter(x=>x!==v):s[k].concat(v);}
    else if(k==="ia"){if(v==="auto")s.ia=null;else if(v==="none")s.ia=[];else{const cur=s.ia===null?EZ_IDOLRARE.slice():s.ia;s.ia=cur.includes(v)?cur.filter(x=>x!==v):cur.concat(v);}}
    else if(k==="idol")s.idol=v;
    else if(k==="hn"||k==="hm")s[k]=s[k]?0:1;
    else if(k==="hs")s.hs=s.hs?0:1;
    else if(k==="ga"||k==="hr"||k==="hl")s[k]=s[k]?0:1;
    else if(k==="hls")s.hl=+v?1:0;
    else if(k==="gems")s.gems=s.gems===+v?0:+v;
        if(ezOwnedChanged(before,s)&&s.pre)s.pre="custom"; /* the preset owns these: Custom from here. Build buttons (arch) do not count. */
    EZ.s=ezSane(s);ezTouched();
  });
  const dt=$("#ezDet");dt.open=!!EZ.r;dt.addEventListener("toggle",()=>{EZ.r=dt.open?1:0;ezSave();});
  ezMode(EZ.m,true);
  /* setup wizard: the cockpit one step at a time. First visit (EZ.w) opens it; "Replay Setup Wizard" opens it again. */
  const wiz=wizMount({max:MAX_RULES,
    onOpen:()=>{EZ.w=1;ezSave();},
    onSkip:()=>{EZ.w=0;ezSave();ezPreview();},
    /* a filter of your own (not an untouched game preset such as the start filter, not the last Easy Mode output) is never replaced without asking, even when Easy Mode was never applied (audit E-01) */
    onDone:copy=>{EZ.w=0;ezSave();ezMode("easy");let ok=true;if(ownFilter()){ezAsk=true;wizAsk=true;ezPreview();ok=false;}else if(ezApply())toast("Quick Setup rules applied. Ctrl+Z undoes it.");else{ezPreview();ok=false;}if(copy)ezCopy(true);return ok&&copy;},
    onDrop:()=>dtModal(true),onAdv:()=>ezMode("adv"),onShare:()=>{$("#shMake").click();const p=$("#shPanel");if(p&&p.scrollIntoView)p.scrollIntoView({block:"nearest",behavior:"smooth"});}});
  window.wizRules=(n,b,t)=>{if(wiz)wiz.rules(n,b,t);};
  window.wizFinish=()=>{if(wiz)wiz.finish();};
  /* Start hub / Quick Search: "Quick Filter (Easy Mode)" opens the wizard (EZ.w=1); the cockpit keeps its replay button */
  window.wizStart=step=>{if(!wiz)return false;ezMode("easy");EZ.w=1;ezSave();wiz.open(step||1);ezPreview();return true;};
  if(wiz&&EZ.w&&EZ.m==="easy"){wiz.open(1);ezPreview();}
})();

async function setLang(code,quiet){
  if(!LANGS.some(x=>x[0]===code))code="en";
  let d={lines:{},bases:{},reds:{}};
  if(code!=="en"){try{const r=await fetch("lang/"+code+".json");if(!r.ok)throw new Error(r.status);d=await r.json();}catch(e){if(!quiet)toast("Could not load that language. Showing English.",true);code="en";}}
  setLangId(code);LX.ui=d.ui||{};LX.ui2=d.ui2||{};LX.ui3=d.ui3||{};LX.raw=d.lines||{};setDcRev(null);const ll=$("#langLbl");if(ll)ll.textContent=LX.ui.lang||"Language";LX.lines={};Object.keys(d.lines||{}).forEach(k=>{LX.lines[cleanLineText(k)]=cleanLineText(d.lines[k]);});LX.bases=d.bases||{};LX.reds=d.reds||{};
  const sel=$("#langSel");if(sel)sel.value=code;
  try{localStorage.setItem("oathfilter-lang",code);}catch(e){}
  document.documentElement.setAttribute("data-gamelang",code);document.documentElement.lang=code;
  fullRender();
  I18N.apply();
}
(function langInit(){
  I18N.start();
  const sel=$("#langSel");if(!sel)return;
  sel.innerHTML=LANGS.map(x=>`<option value="${x[0]}">${esc(x[1])}</option>`).join("");
  sel.addEventListener("change",()=>setLang(sel.value));
  let c="en";try{c=localStorage.getItem("oathfilter-lang")||"en";}catch(e){}
  if(c!=="en")setTimeout(()=>setLang(c,true),0);
})();
(function init(){
  let start=null;
  let initWarn="";
  try{const c=localStorage.getItem("oathfilter4");if(c){resumable=true;const d=decode(c);start=d.filter;initWarn=d.warn.join(" ");}}catch(e){try{const raw=localStorage.getItem("oathfilter4");if(raw)localStorage.setItem("oathfilter4-unreadable",raw);}catch(x){} /* the next save would overwrite the unreadable filter: keep its text */ initWarn="Your saved filter could not be read, so the default preset was loaded. The old text was kept in this browser.";}
  setF(start||PRESETS[4].build());F.rules.forEach(r=>{r.id=uid();if(!r.extra)r.extra=[];if(!r.m)r.m=[];});
  try{const nm=JSON.parse(localStorage.getItem("oathfilter-names")||"null");if(nm&&Array.isArray(nm.n)&&nm.c===localStorage.getItem("oathfilter4"))F.rules.forEach((r,i)=>{r.name=clip(nm.n[i]||"",NAME_MAX);});}catch(e){}
  S.cur=F.rules[0]?F.rules[0].id:null;
  ezNew=ezLinked()&&ezHashF({preset:"-1",rules:easyGen(EZ.s).rules})!==EZ.h;
  tdUi=mountTestDrop($("#tdHost"),{esc,li,onChange:icRender});
  /* START tab: every visit opens on it (a saved filter stays loaded; the Editor is one click away) */
  hero=mountStart($("#startHost"),{li,esc,go:(k,pre)=>{
    setView("edit");
    /* a strictness picked in the Start scene is set like a click on it in Quick Setup; without a pick the saved settings stay */
    if(k==="easy"){if(pre&&EZ_PRESETS[pre]){EZ.s=ezPreset(pre,EZ.s);ezTouched();}if(!(window.wizStart&&window.wizStart(pre?2:1)))ezMode("easy");$("#ezBox").scrollIntoView({block:"start",behavior:"smooth"});}
    else if(k==="adv"){ezMode("adv");$("#edCols").scrollIntoView({block:"start",behavior:"smooth"});}
    else if(k==="resume"){window.scrollTo({top:0});}
    else bzAsk();
  }});
  fullRender();setView("start");
  try{performance.mark("of:ready");performance.measure("of:init","of:app","of:ready");performance.measure("of:boot",{start:0,end:"of:ready"});}catch(e){}
  if(initWarn)toast(initWarn,true);
  setTimeout(shOpenFromHash,0);
})();

{const f=$("#dtFold");if(f)f.addEventListener("toggle",()=>{if(f.open){renderDrops();icOpen();}});}
/* Guide topics are tabs; About shows its cards open */
mountGuideTabs($("#p-info"),{go:k=>{if(k==="drop")openDropTest();else if(k==="io")setView("io");else{setView("edit");ezMode(k);$(k==="easy"?"#ezBox":"#edCols").scrollIntoView({block:"start"});}}});
/* drag and drop reordering: the whole rule row follows the pointer and the other rows make room (mouse, pen; touch needs a short press and hold). Alt+Shift+Up/Down moves the focused rule. */
(function(){
  const rows=document.getElementById("rows");let dr=null,suppress=false;
  const sy=()=>window.pageYOffset||0,NODRAG="input,.qb,.qpal";
  function drop(id,next){const out=moveRule(F.rules,id,next);if(out.every((r,i)=>r===F.rules[i])){renderRows();return;}F.rules.splice(0,F.rules.length,...out);touch();}
  function reset(){rows.querySelectorAll(".rc,.sech").forEach(e=>{e.classList.remove("drag","shift");e.style.transform="";});document.body.classList.remove("dragging");}
  function begin(){
    if(!dr||dr.on)return;
    const els=[...rows.querySelectorAll(".rc:not([hidden]),.sech")]; /* section headers are drop targets too */
    if(els.length<2){end(false);return;}
    document.body.classList.add("dragging"); /* closes the editor before the rows are measured */
    dr.rects=els.map(el=>{const b=el.getBoundingClientRect();return{el,id:el.dataset.rid,sec:el.dataset.sec,first:el.dataset.first,top:b.top+sy(),h:b.height};});
    dr.from=dr.rects.findIndex(r=>r.id===dr.id);if(dr.from<0){end(false);return;}
    const g=6;dr.step=dr.rects[dr.from].h+Math.max(0,g);
    dr.s0=sy();dr.on=true;dr.to=dr.from;
    dr.rects.forEach((r,i)=>{r.el.classList.add(i===dr.from?"drag":"shift");});
    dr.scroll=setInterval(function(){if(!dr||!dr.on)return;const h=window.innerHeight,y=dr.lastY;if(y<70+hdrH())window.scrollBy(0,-14);else if(y>h-70)window.scrollBy(0,14);place();},40);
  }
  function place(){
    if(!dr||!dr.on)return;
    const dy=(dr.lastY-dr.y0)+(sy()-dr.s0),f=dr.rects[dr.from];
    f.el.style.transform="translateY("+dy+"px)";
    const c=f.top+f.h/2+dy;let to=0;
    dr.rects.forEach((r,i)=>{if(i!==dr.from&&r.top+r.h/2<c)to++;});
    dr.to=to;
    dr.rects.forEach((r,i)=>{if(i===dr.from)return;const o=i<dr.from?i:i-1;let m=0;
      if(i<dr.from&&o>=to)m=dr.step;else if(i>dr.from&&o<to)m=-dr.step;
      r.el.style.transform=m?"translateY("+m+"px)":"";});
  }
  function stop(){window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up);window.removeEventListener("pointercancel",cancel);window.removeEventListener("keydown",key,true);window.removeEventListener("touchmove",tm);}
  function end(save){
    if(!dr)return;const d=dr;dr=null;stop();clearTimeout(d.hold);clearInterval(d.scroll);
    if(!d.on){reset();return;}
    suppress=true;setTimeout(()=>{suppress=false;},0);
    if(!save||d.to===d.from){reset();return;}
    const below=d.rects.filter((r,i)=>i!==d.from)[d.to];
    reset();drop(d.id,below?(below.sec?{sec:below.sec}:{rule:below.id||below.first}):null);
  }
  function move(e){
    if(!dr)return;dr.lastY=e.clientY;
    if(!dr.on){const dy=Math.abs(e.clientY-dr.y0),dx=Math.abs(e.clientX-dr.x0);
      if(dr.touch){if(dy>8||dx>8){end(false);}return;}   /* finger moved before the hold: it is a scroll */
      if(dy<5)return;begin();}
    place();
  }
  function tm(e){if(dr&&dr.on)e.preventDefault();}
  function up(){end(true);}function cancel(){end(false);}
  function key(e){if(e.key==="Escape"){e.preventDefault();e.stopPropagation();end(false);}}
  if(!window.Sortable)rows.addEventListener("pointerdown",function(e){
    if(!rows.classList.contains("canmove")||(e.button!==undefined&&e.button>0))return;
    if(!e.target.closest||e.target.closest(NODRAG))return; /* the whole row drags, its controls do not */
    const row=e.target.closest&&e.target.closest(".rc");if(!row)return;
    dr={id:row.dataset.rid,x0:e.clientX,y0:e.clientY,lastY:e.clientY,on:false,touch:e.pointerType==="touch"};
    window.addEventListener("pointermove",move);window.addEventListener("pointerup",up);window.addEventListener("pointercancel",cancel);window.addEventListener("keydown",key,true);
    window.addEventListener("touchmove",tm,{passive:false});
    if(dr.touch)dr.hold=setTimeout(function(){if(dr){begin();place();}},320);
  });
  /* a drag must not also select the rule */
  rows.addEventListener("click",function(e){if(suppress){e.stopPropagation();e.preventDefault();}},true);
  /* keyboard: Alt+Shift+Up / Alt+Shift+Down on a focused rule */
  rows.addEventListener("keydown",function(e){
    if(!e.altKey||!e.shiftKey||(e.key!=="ArrowUp"&&e.key!=="ArrowDown")||!rows.classList.contains("canmove"))return;
    const row=e.target.closest&&e.target.closest(".rc");if(!row)return;
    const i=F.rules.findIndex(r=>r.id===row.dataset.rid),step=e.key==="ArrowUp"?-1:1;let j=i+step;if(i<0||j<0||j>=F.rules.length)return;
    {const s=sectionsOf(F.rules).find(x=>j>=x.from&&j<=x.to);if(s&&(i<s.from||i>s.to)&&F.rules.slice(s.from,s.to+1).every(r=>S.shut.has(r.id)))j=step>0?s.to:s.from;}
    {const g=ruleGroups(F.rules).find(x=>j>=x.from&&j<=x.to);if(g&&(i<g.from||i>g.to)&&!grpOpen(g))j=step>0?g.to:g.from;} /* a closed group is one step */
    e.preventDefault();const id=row.dataset.rid;const[r]=F.rules.splice(i,1);F.rules.splice(j,0,r);touch();
    const b=rows.querySelector('.rc[data-rid="'+id+'"] .pickb');if(b)b.focus();
  });
  /* SortableJS: mouse, pen and touch (short press and hold). Rows drag from anywhere but their controls; headers are only drop targets. The DOM order after a drop is read back by rule id, so the rule list in the state is always rebuilt from what the user sees: no lost rules, no index drift. */
  if(window.Sortable){
    let swallow=false;
    rowSortable=Sortable.create(rows,{
      draggable:".rc,.sech",filter:NODRAG+",.sech",preventOnFilter:false,animation:150,forceFallback:true,fallbackTolerance:5,
      delay:320,delayOnTouchOnly:true,touchStartThreshold:8,
      chosenClass:"sort-chosen",ghostClass:"sort-ghost",dragClass:"sort-drag",fallbackClass:"sort-fallback",
      disabled:!rows.classList.contains("canmove"),
      onStart(){document.body.classList.add("dragging");},
      onEnd(ev){
        document.body.classList.remove("dragging");swallow=true;setTimeout(()=>{swallow=false;},0);
        const el=ev.item;let n=el.nextElementSibling;while(n&&(n.id==="edWrap"||n.hidden))n=n.nextElementSibling;
        /* the order in the state is the truth: work out the new place from what is visibly below the dropped row, then redraw */
        if(ev.oldIndex===ev.newIndex){renderRows();return;}
        drop(el.dataset.rid,n?(n.dataset.sec?{sec:n.dataset.sec}:{rule:n.dataset.rid||n.dataset.first}):null);
      }
    });
    rows.addEventListener("click",function(e){if(swallow){e.stopPropagation();e.preventDefault();}},true);
  }
  window.__dragEnd=end;
})();
