/* Build import measurement library: shared by tests/bz-measure.mjs (report) and tests/run.mjs (regression check).
   A "spec" item is one the documented rules must catch, written independently of how the rules are assembled:
     a Rare of an item type the build wears that carries at least `need` of that type's core lines (need 2, or 1 when the type has a single core line),
     each inside the strictness's tier limit: Leveling = best tier that drops at the item's own level + keep 2;
     Endgame = best tier that drops at item level 75 (keep 1), item level 75+; Uber Strict = best tier that drops at item level 84 (keep 1).
     A line the data has no tiers for (ezThr gives 0) uses the build's own tier.
   Core lines exclude attributes, resistances and regeneration (BZ_FILL) and the lines with a rule of their own (max resistances, skill levels in Leveling).
   The older "wish" definition (build tier + 1, whatever the preset allows) is kept as an informational number. */
import * as m from "../js/filter-engine.js";
const {bzParse,LINEN,LINE_IDS,bzType,bzRules,easyGen,ezPreset,matches,genItem,ezThr,bzPicks,EZ_IDOLRARE,rulesIssues}=m;
export const MODES=["leveling","endgame","uber"];
export const RL={leveling:0,endgame:75,uber:84};
const FILL=/^(?!.*penetrat).*\b(strength|dexterity|intelligence|attributes?|resistances?|regenerat)/i;
const OWN=lv=>/maximum .*resistance|skill level/i; /* max resistances and skill levels have rules of their own */
export const seed=n=>{let s=(+n)>>>0;Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
const lab=raw=>LINEN[raw]||LINEN[raw.replace(/^riven95_/,"")];
/* per item type: core lines (label -> build tier), from the raw simulator items, not from bzParse */
export function parse(bd){const byT=new Map(),uniq=new Set();
  bd.items.forEach(it=>{if(it.unique){uniq.add(it.base||it.id||"");return;}const t=bzType(it.base);(it.affixes||[]).forEach(a=>{const l=lab(a.id);if(!l)return;
    if(!byT.has(t))byT.set(t,new Map());byT.get(t).set(l,Math.min(byT.get(t).get(l)||9,a.tier));});});
  const core=new Map();byT.forEach((mp,t)=>{const c=new Map();mp.forEach((tier,l)=>{if(FILL.test(l)||/maximum .*resistance/i.test(l))return;c.set(l,tier);});core.set(t,c);});
  return{byT,core};}
const lineId=l=>(LINE_IDS[l]||[])[0];
/* the limit of one line for a strictness; hi = also the limit when the item level does not matter */
function cap(mode,l,it,tier){const id=lineId(l);if(mode==="leveling")return ezThr(id,it.lvl,2)||8;return ezThr(id,RL[mode],1)||tier;}
/* core lines of an item within their limit, split into "free" (the preset has no tier limit for the line, Leveling only: ezThr = 0)
   and "capped". A rule carries ONE tier limit, so the engine writes free and capped lines into separate rules (ladderChunk/ladderCover in easy-core.js):
   a pair of one free and one capped line can never match. Such items are "mixed" and are counted apart (engine limit, not a measurement error). */
function qual(p,mode,it){const t=bzType(it.baseId),want=p.core.get(t);let free=0,capped=0;const seen=new Set(); /* since patch 132 two ids can share one text: a text rolled twice counts once */
  for(const md of it.mods){const l=md.lineLabel;if(!want.has(l)||seen.has(l))continue;seen.add(l);const raw=mode==="leveling"?ezThr(lineId(l),it.lvl,2):ezThr(lineId(l),RL[mode],1);
    if(md.tier<=(raw||(mode==="leveling"?8:want.get(l)))){if(raw||mode!=="leveling")capped++;else free++;}}
  return{free,capped,need:Math.min(2,want.size)};}
function specBase(p,mode,it){if(it.rar!=="R"||it.kind==="idol")return null;const want=p.core.get(bzType(it.baseId));if(!want||!want.size)return null;if(mode==="endgame"&&it.lvl<75)return null;return qual(p,mode,it);}
export function isSpec(p,mode,it){const q=specBase(p,mode,it);return !!q&&(q.free>=q.need||q.capped>=q.need);}
export function isMixed(p,mode,it){const q=specBase(p,mode,it);return !!q&&!isSpec(p,mode,it)&&q.free+q.capped>=q.need;}
export function isWish(p,mode,it){if(it.rar!=="R"||it.kind==="idol")return false;const t=bzType(it.baseId),want=p.core.get(t);if(!want||!want.size)return false;
  if(mode==="endgame"&&it.lvl<75)return false;if(mode==="uber"&&it.lvl<82)return false;
  let n=0;const seen=new Set();for(const md of it.mods){const l=md.lineLabel;if(!want.has(l)||seen.has(l))continue;seen.add(l);const c=mode==="leveling"?ezThr(lineId(l),it.lvl,2)||8:mode==="endgame"?want.get(l)+1:1;if(md.tier<=c)n++;}
  return n>=Math.min(2,want.size);}
export const first=(rules,it)=>{for(const r of rules)if(r.on!==0&&matches(r,it))return r;return null;};
export const shown=a=>a!==0&&a!==4&&a!==5; /* Hide, Sell and Salvage all take the item off the ground */
export const hl=a=>a===2||a===3;
const lv=mode=>({leveling:[1,84],endgame:[75,84],uber:[82,84]}[mode]);
const rr=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const gen=(lo,hi,cls)=>genItem({cls,lvl:rr(lo,hi)});
/* pools; sizes are arguments so the regression test can use small ones */
export function pools(p,mode,nRec,nNoise){const [lo,hi]=lv(mode),ts=new Set(p.core.keys()),rec=[],noise=[];let g=0;
  /* Leveling: mostly mid rares; Endgame and Uber Strict need good tiers, so most samples are the "decent" and "valuable" classes */
  const cls=()=>{const x=Math.random();return mode==="leveling"?(x<.6?"raremid":x<.85?"raredecent":"rarevaluable"):(x<.15?"raremid":x<.5?"raredecent":"rarevaluable");};
  while(rec.length<nRec&&g<nRec*150){g++;const it=gen(lo,hi,cls());if(it.kind!=="idol"&&it.rar==="R"&&ts.has(bzType(it.baseId)))rec.push(it);}
  while(noise.length<nNoise){const it=mode==="leveling"?genItem():gen(lo,hi,"raremid");if(it.rar==="R"&&it.kind!=="idol")noise.push(it);}
  return{rec,noise};}
export function variants(bd,mode){const out={"build import":bzRules(bd,{mode,hide:true})};
  const pk=bzPicks(bd);out["import + picks"]=easyGen(ezPreset(mode,{arch:Object.fromEntries(pk.map(x=>[x.k,1])),bld:bzParse(bd).bld}));return out;}
const pc=(a,b)=>b?Math.round(a*1000/b)/10:null;
export function rareStats(p,mode,rules,P){let G=0,gs=0,gh=0,gb=0,gm=0,M=0,ms=0,W=0,ws=0,wh=0,N=0,ns=0,nh=0,nb=0;const bad=[];
  for(const it of P.rec){if(isMixed(p,mode,it)){M++;const r=first(rules,it);if(shown(r?r.action:1))ms++;continue;}const w=isWish(p,mode,it);if(isSpec(p,mode,it)){G++;const r=first(rules,it),a=r?r.action:1;if(shown(a))gs++;else bad.push(it);if(hl(a))gh++;if(hl(a)&&/^Build/.test(r.name))gb++;}
    if(w){W++;const r=first(rules,it),a=r?r.action:1;if(shown(a))ws++;if(hl(a))wh++;}}
  for(const it of P.noise){if(isSpec(p,mode,it)||isMixed(p,mode,it))continue;N++;const r=first(rules,it),a=r?r.action:1;if(shown(a))ns++;if(hl(a))nh++;if(hl(a)&&r&&/^Build/.test(r.name))nb++;}
  return{G,mixed:M,mixedShown:pc(ms,M),shown:pc(gs,G),hl:pc(gh,G),hlBuild:pc(gb,G),wishG:W,wishShown:pc(ws,W),wishHl:pc(wh,W),N,noiseShown:pc(ns,N),noiseHl:pc(nh,N),noiseBuildHl:pc(nb,N),hidden:bad};}
/* uniques: the build's reds must be highlighted with a beam; every other red must not be caught by the Build uniques rule */
export function uniqueStats(bd,rules,n){const bld=bzParse(bd).bld,mine=new Set(bld?bld.u:[]);let A=0,ah=0,B=0,bb=0;
  for(let i=0,g=0;i<n&&g<n*4;g++){const it=genItem({cls:"unique"});if(it.rar!=="U")continue;i++;const r=first(rules,it),a=r?r.action:1;
    if(mine.has(it.redId)){A++;if(a===3)ah++;}else{B++;if(r&&r.name==="Build uniques")bb++;}}
  return{mine:A,mineBeam:pc(ah,A),others:B,othersCaught:bb};}
/* Normal / Magic gear and Idols */
export function gearStats(rules,n,minLvl=0){const c={N:[0,0],M:[0,0]},left=[];for(let i=0;i<n;i++){const it=genItem({cls:Math.random()<.5?"white":"magicgood",plain:true});
  if(it.kind==="idol"||it.kind==="misc"||!c[it.rar]||it.runebase||it.core||it.lvl<minLvl)continue; /* Rune bases and Core-touched bases are kept on purpose (Always keep) */
  const r=first(rules,it),s=shown(r?r.action:1);c[it.rar][0]++;if(s){c[it.rar][1]++;if(left.length<3)left.push((r?r.name:"(none)")+": "+it.name);}}
  return{normal:c.N[0],normalShown:pc(c.N[1],c.N[0]),magic:c.M[0],magicShown:pc(c.M[1],c.M[0]),left};}
export function idolStats(rules,n){const rare=new Set(EZ_IDOLRARE);let R=0,rh=0,O=0,oh=0;
  EZ_IDOLRARE.forEach(id=>["1x2","1x3","2x2","1x4"].forEach(sz=>{const it=genItem({cls:"idol",size:sz});if(it.kind!=="idol")return;it.mods=[Object.assign({},it.mods[0],{lineLabel:LINEN[id],tier:1})];const r=first(rules,it),a=r?r.action:1;R++;if(hl(a))rh++;}));
  for(let i=0;i<n;i++){const it=genItem({cls:"idol",size:["1x2","1x3","2x2","1x4"][i%4]});if(it.kind!=="idol"||it.mods.some(x=>rare.has(lineId(x.lineLabel))))continue;const r=first(rules,it),a=r?r.action:1;O++;if(hl(a))oh++;}
  return{rareLines:R,rareLineHl:pc(rh,R),idolsOther:O,otherHl:pc(oh,O)};}
export {rulesIssues};
