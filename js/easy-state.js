/* Easy Mode state: hash, storage, snapshots, presets and the badge; EZ is the live state.
   Part of the filter engine (split from js/filter-engine.js, which re-exports everything as before). */
import {EZ_ARCH,EZ_DATA} from "./easy-core.js";
import {EZ_KEY,ezSane} from "./easy-gen.js";
import {F} from "./presets.js";
import {encode} from "./rule-format.js";
/* ---- state, hash and storage ---- */
function ezHash(str){let h=0x811c9dc5;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return h.toString(16);}
const ezHashF=f=>ezHash(encode(f).replace(/^BOFILTER:1,[^|]*/,""));
/* where the state is kept: the page hands over its localStorage (js/page-state.js). Without one, as in the tests, nothing is read or saved. */
/** @type {{getItem(k:string):string|null,setItem(k:string,v:string):void}|null} */
let store=null;
function ezLoad(){let o=null;try{o=JSON.parse(store&&store.getItem(EZ_KEY)||"null");}catch(e){}
  return{s:ezSane(o&&o.s),h:o&&typeof o.h==="string"?o.h:"",m:o&&(o.m==="easy"||o.m==="loot")?o.m:"adv",r:o&&o.r===1?1:0,w:o&&o.w===1?1:0};}
let held=false; /* another tab changed the filter: write nothing until the person decided */
const ezFreeze=v=>{held=v;};
function ezSave(){if(held||!store)return;try{store.setItem(EZ_KEY,JSON.stringify({s:EZ.s,h:EZ.h,m:EZ.m,r:EZ.r?1:0,w:EZ.w?1:0}));}catch(e){}}
const ezSnap=()=>EZ?{s:EZ.s,h:EZ.h}:null;
function ezRestore(f){if(f&&f.e&&f.e.s){EZ.s=ezSane(f.e.s);EZ.h=typeof f.e.h==="string"?f.e.h:"";ezSave();}if(f)delete f.e;}
const ezLinked=()=>!!EZ.h&&EZ.h===ezHashF(F);
/* ---- state label: preset name, "+ builds" chip, Custom ----
   A preset owns the hides, the tier limits, the level, the rule order and the Ashen block. The build buttons (arch) only add lines to keep, so they never change the label; they show as a "+ builds" chip.
   Changing anything the preset owns, or editing the filter outside Easy Mode, makes the state Custom. The presets are defined in EZ_PRESETS (id -> {name, short, vals}): Leveling, Endgame and Uber Strict. */
/* Strictness presets, from presets in data/easy-mode.json. A fresh copy, so the data file object stays untouched. */
const EZ_PRESETS=JSON.parse(JSON.stringify(EZ_DATA.presets));
const EZ_PRE_IDS=Object.keys(EZ_PRESETS);
const EZ_OWNED=["lv","rl","tk","hl","idol","hn","hm","hs","gems","ga","hr","st"];
/* the state after choosing a preset: everything the preset owns is reset, the build picks stay. Uber Strict does not keep Rune bases (02.01.2027, Mathies: the Cube turns a Rare into one) */
const ezPreset=(id,s)=>ezSane(Object.assign({},s,EZ_PRESETS[id].vals,{keep:{core:1,runes:EZ_PRESETS[id].vals.st===2?0:1},pre:id,arch:s.arch}));
const ezOwnedChanged=(a,b)=>EZ_OWNED.some(k=>a[k]!==b[k])||["core","runes"].some(k=>a.keep[k]!==b.keep[k]);
function ezBadge(s,linked,hasHash){
  const builds=EZ_ARCH.filter(a=>s.arch[a.k]).length+(s.bld?1:0);
  if(hasHash&&!linked)return{label:"Custom",custom:true,builds:0,chip:""};
  if(!s.pre)return null;
  const p=EZ_PRESETS[s.pre];
  if(!p)return{label:"Custom",custom:true,builds:0,chip:""};
  return{label:p.name,custom:false,builds,chip:builds?"+ builds":""};
}
/* EZ: the live Easy Mode state. Filled by initEz(), which js/filter-engine.js calls once every engine module is loaded:
   ezLoad reads a saved build through bzSane (build-import.js), so it cannot run while the modules are still loading. */
let EZ=null;
function initEz(){EZ=ezLoad();return EZ;}
/* keep the state in this storage from now on, and load what is saved there */
function ezUseStorage(s){store=s;return initEz();}

export {ezHash,ezHashF,ezLoad,ezSave,ezFreeze,ezSnap,ezRestore,ezLinked,EZ_PRESETS,EZ_PRE_IDS,EZ_OWNED,ezPreset,ezOwnedChanged,ezBadge,EZ,initEz,ezUseStorage};
