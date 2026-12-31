/* Presets and limits: game presets, the current filter F, the Ashen / Gnome-made block, rulesIssues().
   Part of the filter engine (split from js/filter-engine.js, which re-exports everything as before). */
import {MAXL,NAME_MAX} from "./config.js";
import {LIMITS,LIMIT_TEXTS,fill} from "./texts.js";
import {GA_ASH,GA_GM,GA_IDS} from "./catalog.js";
import {anOnBasesOrReds,decode,mlist,msetList,mval,newRule,ruleClash} from "./rule-format.js";
import {RAR} from "./rule-match.js";
/* presets */
const USER_CODE="BOFILTER:1,4|1,13,0,0,0,3,0,0,0,255|1,4,1,0,0,1,0,0,0,255|1,16,3,6,0,2,0,0,0,255|1,0,4,7,0,3,0,2,1,255|1,0,4,0,5,3,0,0,0,255|1,0,4,6,0,2,1,1,2,255|1,0,4,4,0,0,0,0,0,255|1,0,3,0,0,0,0,0,0,255";
/* the game's five built-in presets (ids 0-4), as listed by the community Broken Oath Builder */
const GAME_PRESETS=[
 ["All loot","BOFILTER:1,0|1,13,0,0,0,3,0,0,0,255"],
 ["Tidy","BOFILTER:1,1|1,13,0,0,0,3,0,0,0,255|1,4,1,0,0,1,0,0,0,255|1,16,3,0,0,2,0,0,0,255|1,0,1,0,0,0,0,0,0,255"],
 ["Strict","BOFILTER:1,2|1,13,0,0,0,3,0,0,0,255|1,4,1,0,0,1,0,0,0,255|1,16,3,6,0,2,0,0,0,255|1,0,3,0,0,0,0,0,0,255|1,0,4,6,0,3,0,0,0,255"],
 ["Very strict","BOFILTER:1,3|1,13,0,0,0,3,0,0,0,255|1,4,1,0,0,1,0,0,0,255|1,16,3,6,0,2,0,0,0,255|1,0,3,0,0,0,0,0,0,255|1,0,4,3,0,0,0,0,0,255|1,3,4,6,0,3,2,0,0,255|1,0,4,0,5,3,0,0,0,255"],
 ["Game Preset: Endgame",USER_CODE],
 ["Clear loot","BOFILTER:1,5|1,13,0,0,0,3,0,0,0,255|1,4,1,0,0,1,0,0,0,255|1,16,3,6,0,2,0,0,0,255|1,0,3,0,0,0,0,0,0,255|1,0,4,6,0,2,0,0,0,255"] /* game preset id 5, exported from the game 29.11.2026 (Patch 97 era); the name is taken from loot_tiers.json */
];
const PRESETS=GAME_PRESETS.map(p=>({label:p[0],build:()=>decode(p[1]).filter}));

/* state */
let F={preset:"-1",rules:[]};
const rngText=(lo,hi,w)=>lo&&hi?w+" "+lo+"–"+hi:lo?w+" "+lo+"+":hi?w+" up to "+hi:"";
/* ---- Ashen (ash_*) and Gnome-made (gm_*) highlight block ----
   Both families drop as Normal, Magic and Rare and the filter sees them (Mathies, in game, 25.11.2026). Since 03.12.2026 the Ashen bases are highlighted at any rarity (Mathies: "Ashen any rarity"); Gnome-made stays Rare only. 9 Highlight rules, 1 for the gm_ ids (Rare) and 8 for the ash_ ids (any rarity); 12 bases per rule at most, 7x12 + 1x9.
   The lists come from the base ids of the local game data (Build 90: 646 bases, 93 ash_, 6 gm_), read case-insensitively. Order: below the tier and affix highlights (a Rare with T1 lines keeps its tier colour), above every Hide and Sell. */
const GA_COLOUR=6; /* Ash: a colour no tier layer uses */
function gaRules(){
  const out=[],mkr=(ids,name,rar)=>{const r=newRule({type:0,rarity:rar,action:2,colour:GA_COLOUR});r.name=name.slice(0,NAME_MAX);msetList(r,"b",ids);out.push(r);};
  for(let i=0;i<GA_GM.length;i+=MAXL.b)mkr(GA_GM.slice(i,i+MAXL.b),"Gnome-made Rares",4);
  const n=Math.ceil(GA_ASH.length/MAXL.b);
  for(let i=0;i<GA_ASH.length;i+=MAXL.b)mkr(GA_ASH.slice(i,i+MAXL.b),"Ashen bases "+(i/MAXL.b+1)+"/"+n,0);
  return out;
}
/* Rare is still read: filters saved or shared before 03.12.2026 have Rare Ashen rules; Any rarity is read only for Ashen ids */
const isGaRule=r=>r.type===0&&(r.rarity===4||(r.rarity===0&&mlist(r,"b").every(i=>GA_ASH.includes(i))))&&(r.action===2||r.action===3)&&!r.line&&!r.quality&&!r.count&&!r.level&&r.m.length===1&&r.m[0][0]==="b"&&mlist(r,"b").length>0&&mlist(r,"b").every(i=>GA_IDS.has(i));
/* a Hide / Sell rule that could swallow an Ashen or Rare Gnome-made base (anyRar: an Ashen rule of any rarity is in the filter, so Normal and Magic count too): gear types only, no base list that leaves them out */
const hidesGaRares=(r,anyRar)=>(r.action===0||r.action===4||r.action===5)&&r.on!==0&&!!RAR[r.rarity]&&(anyRar||RAR[r.rarity].includes("R"))&&![14,16,17,33].includes(r.type)&&(()=>{const b=mlist(r,"b");return !b.length||mval(r,"nb")==="1"||b.some(i=>GA_IDS.has(i));})();
const affixHighlight=r=>r.on!==0&&(r.action===2||r.action===3)&&!!RAR[r.rarity]&&RAR[r.rarity].includes("R")&&!isGaRule(r)&&(!!mlist(r,"a").length||!!mval(r,"t")||!!r.line||!!r.quality||!!r.count);
/* what the compilers and the export check guarantee. level "error" = never export as it is; "warn" = tell the person. Nothing here deletes or edits a rule. */
/* per-rule list limits (MAXL, Patch 87); imported codes can go over them, the Editor never does */
const LIST_LIMIT_KEYS=["a","b","rn","na"]; /* texts: LIMIT_TEXTS.issue in texts.js */
function rulesIssues(rules){
  const out=[],ga=[];rules.forEach((r,i)=>{if(isGaRule(r))ga.push(i);});
  rules.forEach((r,i)=>{
    if(ruleClash(r))out.push({i,level:"error",code:"clash",text:"Rule "+(i+1)+": none of these (nb / nr) cannot be combined with All of them or Any N."});
    LIST_LIMIT_KEYS.forEach(k=>{const n=mlist(r,k).length;if(n>MAXL[k])out.push({i,level:"error",code:"limit-"+k,key:k,n,max:MAXL[k],text:fill(LIMIT_TEXTS.issue[k],{n:i+1,m:n,...LIMITS})});});
    if(anOnBasesOrReds(r))out.push({i,level:"error",code:"an-list",text:"Rule "+(i+1)+": Any N works on named affixes only, not on bases or reds."});
    if(r.on!==0&&r.action===4&&r.type===33)out.push({i,level:"error",code:"sell-33",text:"Rule "+(i+1)+": Sell does not work on Normal or Magic Dwarven Runes (in game, 25.11.2026). Use Hide for them."});
    if(r.on!==0&&r.action===4&&r.type===17)out.push({i,level:"warn",code:"sell-17",text:"Rule "+(i+1)+": this Sell rule sells gems, also the ones you could still use."});
    if(r.on!==0&&(r.action===0||r.action===4||r.action===5)&&r.rarity===0&&![14,17,33].includes(r.type)&&!(r.m&&r.m.length))out.push({i,level:"warn",code:"rarity0",text:"Rule "+(i+1)+": "+(r.action===4?"Sell":r.action===5?"Salvage":"Hide")+" with Any rarity also catches Rare gear."});
  });
  if(ga.length){
    const first=ga[0],last=ga[ga.length-1],ashAny=ga.some(i=>rules[i].rarity===0);
    rules.forEach((r,i)=>{
      if(i<last&&hidesGaRares(r,ashAny))out.push({i,level:"error",code:"ga-below-hide",text:"Rule "+(i+1)+" hides or sells "+(ashAny?"gear":"Rare gear")+" above the Ashen / Gnome-made highlight (rule "+(first+1)+"), so those drops are lost."});
      if(i>first&&affixHighlight(r))out.push({i,level:"error",code:"ga-above-tier",text:"Rule "+(i+1)+" is a tier or affix highlight below the Ashen / Gnome-made block (rule "+(first+1)+"): Rares with good rolls would only get the base colour."});
    });
  }
  return out;
}
function setF(v){F=v;return v;}

export {USER_CODE,GAME_PRESETS,PRESETS,F,rngText,GA_COLOUR,gaRules,isGaRule,hidesGaRares,affixHighlight,LIST_LIMIT_KEYS,rulesIssues,setF};
