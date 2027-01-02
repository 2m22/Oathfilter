/* Easy Mode: groups, settings, tier thresholds, pair cover and the rule generator easyGen().
   Part of the filter engine (split from js/filter-engine.js, which re-exports everything as before). */
import {LVSTEPS,MAXL,NAME_MAX} from "./config.js";
import {AFF,DATA,LINEN,RIVEN_IDS,idolLineId} from "./catalog.js";
import {EZ_ARCH,EZ_DATA,LV_STEPS,bzEzRules,bzSane,ezThr} from "./easy-core.js";
import {OLD_ID} from "./patch-check.js";
import {gaRules} from "./presets.js";
import {sectionKind} from "./section-kind.js";
import {CLR,COLOURS,EASY_PACK_LIMIT,mset,msetList,msetRng,newRule} from "./rule-format.js";
/* ---- Easy Mode v1 ----
   Builds a whole filter from a few controls. Only uses things confirmed in the game data or the game's own exports:
   named lines with a= (max 12 per rule), i= item level steps, type 14 for Idols (type 0 does not cover Idols).
   Named lines match by their text, so a gear line such as spell_inc also catches the Idol line with the same text.
   Gems only through the optional Hide/Sell gems setting, no roll quality, no line 1..26 guesses. The state lives in its own storage key; the filter code carries nothing of it. */
const EZ_KEY="oathfilter-easy";
/* Style-bound element lines. A line tagged "spell" or "attack" only stays when that style is picked (or no style is picked). Everything else of a picked element stays. */
const EZ_ST=EZ_DATA.st;
const EZ_NOTUBER=new Set(EZ_DATA.notUber||[]);
const EZ_ATK=["attack","melee","slam","bow"];
const EZ_GRP=EZ_DATA.layout.map(x=>[x.n,x.k,x.rows.map(r=>[r.n,r.chips])]); /* [section label, id, [[row label, chip ids]]], from layout in data/easy-mode.json */
const EZ_RL=[["0","Any"]].concat(LVSTEPS.filter(v=>v<=84).map(v=>[String(v),String(v)])); /* the numbers are item levels: a drop has the item level of its Rupture Level only up to 70, above that see ilvlRL in js/drop-sim.js (RL 120 drops item level 76, 84 starts at RL 177). The item level decides which affix tiers can drop */
const EZ_KEEP=[["1","Best tier only"],["2","Best 2 tiers"],["3","Best 3 tiers"]]; /* how many of the tiers that can drop at that level a rule keeps */
const EZ_LINEIDS=new Set(DATA.lines.map(x=>x[1]));
/* a saved choice can name an id that now shares its text with another line: take the id the line list uses */
const EZ_ROW=new Map(DATA.lines.map(x=>[x[0],x[1]])),ezRow=id=>EZ_ROW.get(LINEN[id]||LINEN[OLD_ID[id]])||id;
const EZ_GEARTXT=new Set(Object.keys(LINEN).filter(k=>k.indexOf("idol_")!==0).map(k=>LINEN[k])); /* line texts that exist on gear: a line only Idols have (damage with Traps, for example) never matches in a gear rule */
const EZ_IDOLTXT=new Set(Object.keys(LINEN).filter(k=>k.indexOf("idol_")===0).map(k=>LINEN[k]));
/* T0 (Riven) lines, one per distinct text; the resistance lines are the ones Uber Strict does not keep by default (Mathies, 03.12.2026) */
const EZ_T0=(()=>{const byText=new Map(DATA.lines.map(x=>[LINEN[x[1]],x[1]])),seen=new Set(),out=[];RIVEN_IDS.forEach(id=>{const t=LINEN[id],line=EZ_LINEIDS.has(id)?id:byText.get(t);if(!t||!line||seen.has(t))return;seen.add(t);out.push(line);});return out;})(); /* the Named lines list has one id per text, so a Riven line listed under another id is taken by its text (01.01.2027: "% maximum Life" was missing) */
const EZ_T0RES=EZ_T0.filter(id=>/_res\d*$/.test(id));
/* Idol shapes: a turned shape is the same shape (1x3 and 3x1 share one rule) */
/* Idol lines the Idols section offers: one entry per line text of the game's Named lines list (same text = same line).
   Grand Idols (2x2) have real spawn weights (1 to 70); every other Idol affix has weight 100, so "rarest" only exists among the Grand lines. */
const {EZ_IDOLG,EZ_IDOLN,EZ_IDOLRARE,EZ_IDOLIA}=(()=>{
  const idOf=new Map(DATA.lines.map(x=>[x[0],x[1]]));
  const gw=new Map(),nt=new Set();
  AFF.forEach(a=>{if(a.group==="IdolGrand"){const t=LINEN[a.id];if(t)gw.set(t,Math.min(gw.has(t)?gw.get(t):1e9,a.w));}
    else if(/^idol/i.test(a.id)){const t=LINEN[idolLineId(a.id)]||LINEN[a.id];if(t)nt.add(t);}});
  const G=[],N=[];
  idOf.forEach((id,t)=>{if(nt.has(t))N.push({id,t});else if(gw.has(t))G.push({id,t,w:gw.get(t)});});
  G.sort((x,y)=>x.w-y.w||x.t.localeCompare(y.t));N.sort((x,y)=>x.t.localeCompare(y.t));
  const low=Math.min(...G.map(x=>x.w)),rare=G.filter(x=>x.w===low||x.id==="idol_grand_aura"||x.id==="idol_grand_eng_afterimage").map(x=>x.id); /* plus two lines Mathies always wants (31.12.2026) */ /* the rarest Grand lines: the lowest weight, read from the data (audit E-03; patch 102: all ten 2x2 Grand lines have weight 1, before only one had) */
  return{EZ_IDOLG:G,EZ_IDOLN:N,EZ_IDOLRARE:rare,EZ_IDOLIA:new Set(G.concat(N).map(x=>x.id))};
})();
const EZ_IDOLLOW=["cold_res","fire_res","lightning_res","poison_res","life_regen","minion_life"].filter(id=>EZ_IDOLIA.has(id)); /* Idol lines that do not make a T1 Idol worth a highlight */
const EZ_IDOLSZ=[["1","1x1",["idol_pebble"]],["2","1x2 / 2x1",["idol_chisel","idol_ingot"]],["3","1x3 / 3x1",["idol_pick","idol_seam"]],["4","1x4 / 4x1",["idol_pillar","idol_tunnel"]],["g","2x2 Grand",["idol_ancestor"]]];
const ezDef=()=>({t0:[],isz:[],lv:0,rl:0,tk:2,hl:1,idol:"match",hn:1,hm:1,hs:0,gems:0,ga:1,hr:0,st:0,pre:"",arch:{},keep:{core:1,runes:1},bld:null,ex:{}}); /* st: strictness extras for a filter without picks, 0 none, 1 salvage Rare gear under item level 70, 2 salvage every Rare without a top roll. gems: 0 no Gems rule (default, so old saves and codes do not change), 1 hide gems, 2 sell gems (game: a gem under a Gems Sell rule is sold on landing) */
/* groups whose highlight colour the user can choose: the five rule-list sections plus the two fixed Strictness rules */
/* Look groups the user can add as a real rule when the filter has none for them (uniques, runes, bases) */
const EZ_EXKEYS=["uniques","runes","bases"];
const EZ_COLKEYS=["core","bases","gear","uniques","idols","runes","ashen"];
/* Look (Easy Mode step 5): per group a colour (sc) and a display mode (sm: show, hl = highlight, beam); per pick (pk[archKey]={c,m}) the same, and a pick beats its group.
   A mode only changes highlight rules (Show, Highlight, Highlight + beam are the game's actions 1, 2, 3); pick rules count as highlight rules even when the global Highlight switch made them plain Show. Sound, name, order and rule count stay. T1 Idols count as Idols. */
const EZ_MODES=["show","hl","beam"],EZ_ACT={show:1,hl:2,beam:3};
/* the Look group of a highlight rule; "" for a top find, which is no Look group: it stays Jade unless changed in the Rule Editor */
const lookKey=r=>r.name==="Show Riven Lines"?"":/^Core-touched/.test(r.name)?"core":sectionKind(r);
function ezRestyle(rules,s,PK){
  const sc=s.sc||{},sm=s.sm||{},pk=s.pk||{};
  if(!Object.keys(sc).length&&!Object.keys(sm).length&&!Object.keys(pk).length)return rules;
  rules.forEach(r=>{
    const t=PK&&PK.get(r);
    if(!t&&(r.action!==2&&r.action!==3||!lookKey(r)))return;
    if(t&&r.action!==1&&r.action!==2&&r.action!==3)return;
    const k=t?t.kind:lookKey(r),p=t&&pk[t.k]||{};
    const m=p.m||sm[k],c=p.c!==undefined?p.c:sc[k];
    if(m)r.action=EZ_ACT[m];
    if(c!==undefined&&(r.action===2||r.action===3))r.colour=c;
  });
  return rules;
}
/* what the generator does without any Look choice, per group: {c,m} of its first highlight rule (picks and build left out, so a pick's own colour never stands for the group) */
const EZ_LOOKFB={core:{c:CLR.core,m:"beam"},bases:{c:CLR.base,m:"hl"},gear:{c:CLR.pick,m:"hl"},uniques:{c:CLR.unique,m:"beam"},idols:{c:CLR.top,m:"beam"},runes:{c:CLR.base,m:"hl"},ashen:{c:CLR.ashen,m:"hl"}};
function ezDefLook(s){
  const out={};
  try{easyGen(ezSane(Object.assign({},s,{sc:{},sm:{},pk:{},arch:{},bld:null}))).rules.forEach(r=>{if(r.action!==2&&r.action!==3)return;const k=lookKey(r);if(k&&!out[k])out[k]={c:r.colour,m:r.action===3?"beam":"hl"};});}catch(e){}
  EZ_COLKEYS.forEach(k=>{if(!out[k])out[k]=EZ_LOOKFB[k];});
  return out;
}
function ezSane(o){
  o=o&&typeof o==="object"?o:{};const d=ezDef();
  if(o.rl&&typeof o.rl==="object")o=Object.assign({},o,{rl:0}); /* a damaged save must not stop the page */
  const n=(v,lo,hi,df)=>{v=v&&typeof v==="object"?NaN:Math.round(+v);return Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):df;};
  const on=(v,df)=>v===undefined?df:(v?1:0);
  const s={lv:n(o.lv,0,1,d.lv),rl:+o.rl===90?84:LVSTEPS.includes(+o.rl)?+o.rl:d.rl,tk:n(o.tk,1,3,d.tk),hl:on(o.hl,d.hl),
    idol:["match","all","none"].includes(o.idol)?o.idol:d.idol,hn:on(o.hn,d.hn),hm:on(o.hm,d.hm),hs:on(o.hs,d.hs),gems:n(o.gems,0,2,d.gems),ga:on(o.ga,d.ga),hr:on(o.hr,d.hr),st:n(o.st,0,2,d.st),pre:typeof o.pre==="string"?o.pre.slice(0,24):d.pre,arch:{},keep:{}};
  EZ_ARCH.forEach(a=>{s.arch[a.k]=o.arch&&o.arch[a.k]?1:0;});
  if(o.arch&&o.arch.elem){s.arch.fire=s.arch.cold=s.arch.light=1;} /* older saves had one Elemental pick */
  if(o.arch&&o.arch.dot){s.arch.pois=s.arch.bleed=s.arch.ign=1;} /* ... and one Damage over time pick */
  if(o.arch&&o.arch.def){s.arch.armour=s.arch.evasion=s.arch.es=1;} /* ... and one Defences pick */
  if(o.idol==="orbit")s.arch.orbit=1; /* older saves had "only orbiting" as an Idol mode */
  ["core","runes"].forEach(k=>{s.keep[k]=on(o.keep&&o.keep[k],d.keep[k]);});
  {const w=new Set(Array.isArray(o.t0)?o.t0:[]);[...w].forEach(id=>w.add(ezRow(id)));s.t0=EZ_T0.filter(id=>w.has(id));} /* T0 lines the user wants to see; none = every T0 line (Uber Strict: without the resistance lines) */
  {const w=new Set(Array.isArray(o.isz)?o.isz:[]);s.isz=EZ_IDOLSZ.map(x=>x[0]).filter(k=>w.has(k));} /* Idol shapes the user wants to see; none = every shape */
  s.ia=Array.isArray(o.ia)?[...new Set(o.ia.map(ezRow))].filter(id=>EZ_IDOLIA.has(id)):null; /* Idol lines to beam; null = the rarest Grand lines (worked out from the weights, never stored) */
  s.sc={};if(o.sc&&typeof o.sc==="object")EZ_COLKEYS.forEach(k=>{const v=o.sc[k];if(Number.isInteger(v)&&COLOURS.some(c=>c[0]===v))s.sc[k]=v;}); /* colour per group (Easy Mode): only the groups the user chose, everything else keeps the generator's colour */
  s.sm={};if(o.sm&&typeof o.sm==="object")EZ_COLKEYS.forEach(k=>{if(EZ_MODES.includes(o.sm[k]))s.sm[k]=o.sm[k];}); /* display mode per group: only what the user chose, the rest keeps the generator's */
  s.pk={};if(o.pk&&typeof o.pk==="object")EZ_ARCH.forEach(a=>{const q=o.pk[a.k];if(!q||typeof q!=="object")return;const e={};if(Number.isInteger(q.c)&&COLOURS.some(c=>c[0]===q.c))e.c=q.c;if(EZ_MODES.includes(q.m))e.m=q.m;if(Object.keys(e).length)s.pk[a.k]=e;}); /* colour and mode per picked affix group (Minion, Cold ...), beats the group choice */
  s.ex={};if(o.ex&&typeof o.ex==="object")EZ_EXKEYS.forEach(k=>{if(o.ex[k])s.ex[k]=1;}); /* extra highlight rules the user added in Look */
  s.bld=bzSane(o.bld); /* an imported build (see bzParse) */
  return s;
}
/* lines the game data knows, one per distinct text (same text = same line) */
function ezLines(ids,only){
  const seen=new Set(),out=[];
  ids.forEach(id=>{const t=LINEN[id];if(!t||!EZ_LINEIDS.has(id)||seen.has(t))return;if(only&&!only(id,t))return;seen.add(t);out.push(id);});
  return out;
}
const EZ_SKILLTY=new Set(["skill_level","skill_level_spell"]); /* since patch 125 skill_level is attack gems only, the same line as skill_level_attack */
/* the gear lines one pick really contributes, given all picks: an element pick drops its style-bound lines of a style that was not picked; Attacks / Spells bring their style-bound element lines only while no element is picked */
function ezEff(a,s){
  if(s.st===2)a={...a,ids:a.ids.filter(id=>!EZ_NOTUBER.has(id))}; /* lines added for Leveling and Endgame only (01.01.2027, Mathies: Uber Strict stays as it is) */
  if(s.st===2&&(a.k==="attack"||a.k==="spell"))a={...a,ids:a.ids.filter(id=>!EZ_SKILLTY.has(id))}; /* Uber Strict: one skill level line alone is not enough there */
  const S=[];if(s.arch.spell)S.push("spell");if(EZ_ATK.some(k=>s.arch[k]))S.push("attack");
  if(a.el)return a.ids.filter(id=>!EZ_ST[id]||!S.length||S.includes(EZ_ST[id]));
  if((a.k==="attack"||a.k==="spell")&&!EZ_ARCH.some(x=>x.el&&s.arch[x.k]))return a.ids.concat(EZ_ARCH.filter(x=>x.el).flatMap(x=>x.ids.filter(id=>EZ_ST[id]===a.k&&!(s.st===2&&EZ_NOTUBER.has(id)))));
  return a.ids;
}
const ezGearIds=(a,s)=>ezLines(ezEff(a,s),(id,t)=>EZ_GEARTXT.has(t));
const ezIdolIds=(a,s)=>ezLines(ezEff(a,s).concat(a.idol),(id,t)=>a.idol.includes(id)||(a.k!=="res"&&EZ_IDOLTXT.has(t))); /* Resists: an Idol with +2% Cold Resistance is not wanted, so the pick never matches Idols by text */
/* tier limit t for one gear line at Rupture Level rl: for each affix with this text, the best tier whose item level is <= rl, plus (keep-1) tiers; the loosest affix decides. 0 = no limit. */
function ezTP(ids){const parts=[];[ids.filter(x=>x.t!==99),ids.filter(x=>x.t===99)].forEach(g=>{for(let i=0;i<g.length;i+=MAXL.a){const c=g.slice(i,i+MAXL.a),m=Math.max(...c.map(x=>x.t));parts.push({p:c.map(x=>x.id),t:m===99?0:m});}});
  /* an unlimited line that has no more tiers than a limited rule's limit loses nothing there (a limit of T4 on a 4-tier line hides nothing), so it joins that rule instead of getting its own */
  const free=ids.filter(x=>x.t===99);
  free.forEach(x=>{if(!x.top)return;const host=parts.find(q=>q.t&&q.t>=x.top&&q.p.length<MAXL.a&&!q.own);if(!host)return;const own=parts.find(q=>!q.t&&q.p.includes(x.id));if(!own)return;own.p.splice(own.p.indexOf(x.id),1);host.p.push(x.id);});
  return parts.filter(q=>q.p.length);}
const ezTop=(id,idol)=>{const t=LINEN[id];let top=0;AFF.forEach(a=>{if(/^idol/i.test(a.id)===!!idol&&(idol?LINEN[idolLineId(a.id)]:LINEN[a.id])===t)top=Math.max(top,a.n);});return top;}; /* most tiers any gear affix of this line has (0 = unknown) */ /* lines without a known tier limit get their own rules, so they never lift the limit of the other lines */
const ezChunks=ids=>{const p=[];for(let i=0;i<ids.length;i+=MAXL.a)p.push(ids.slice(i,i+MAXL.a));return p;};
/* ids: [{id,t,top,c}] with c = cap per step (99 = no cap). Returns [{lv,n,parts}]. <20 .. <75 are nested, so a narrow step is only written where its cap is looser than the next wider one; when <75 and 75+ have the same cap one rule without a level covers both. */
function ezStages(ids,lvOn){
  const mkp=(list,ti)=>ezTP(list.map(x=>({id:x.id,top:x.top,t:ti(x)})).sort((a,b)=>a.t-b.t));
  if(!lvOn)return[{lv:0,n:"",parts:mkp(ids,x=>x.t)}];
  /* untiered lines (no tier limit at any step) would stay on for ever, so they run out with the Leveling range: the widest upper limit the compiler has is <75 (rule level 4), they join that step */
  const open=x=>x.c.every(v=>v===99),same=ids.filter(x=>x.c[3]===x.c[4]&&!open(x)),diff=ids.filter(x=>x.c[3]!==x.c[4]),un=ids.filter(open);
  const out=[];
  [0,1,2].forEach(k=>{const l=ids.filter(x=>x.c[k]>x.c[k+1]);if(l.length)out.push({lv:LV_STEPS[k].lv,n:LV_STEPS[k].n,parts:mkp(l,x=>x.c[k])});});
  const w=diff.concat(un);if(w.length)out.push({lv:4,n:"<75",parts:mkp(w,x=>x.c[3])});
  if(diff.length)out.push({lv:6,n:"75+",parts:mkp(diff,x=>x.c[4])});
  if(same.length)out.push({lv:0,n:"",parts:mkp(same,x=>x.c[4])});
  return out.filter(x=>x.parts.length);
}
function easyGen(s,pack,merge){
  s=ezSane(s);
  const notes=[],R=[],H=[],rl=s.rl,PK=new WeakMap(); /* rule -> the pick it was made for (see ezRestyle) */
  const mk=(o,name,fn)=>{const r=newRule(o);r.name=name.slice(0,NAME_MAX);if(fn)fn(r);(r.action===0||r.action===4||r.action===5?H:R).push(r);return r;}; /* Hide and Sell rules are collected in H and go to the very end (03.12.2026, Mathies: Hide rules always at the end), in the order they were made */
  const act=EZ_ARCH.filter(a=>s.arch[a.k]);
  const bz=bzEzRules(s.bld,s),hasB=bz.typed>0;bz.notes.forEach(x=>notes.push(x)); /* an imported build: its own rules per item type, they work like a gear pick */
  act.forEach(a=>{[a.ids,a.idol].forEach(l=>l.forEach(id=>{if(!EZ_LINEIDS.has(id)||!LINEN[id])notes.push("Affix "+id+" is not in the game data of this page and was skipped.");}));});
  /* a line that two picks share (crit, for example) is listed once, under the first pick that has it, so it never wastes an a= slot or a rule */
  const own=()=>{const seen=new Set();return id=>{const t=LINEN[id];if(seen.has(t))return false;seen.add(t);return true;};};
  const og=own(),oi=own();
  const MAXRES=["max_fire_res91","max_cold_res91","max_lightning_res91","max_poison_res91"].filter(i=>LINEN[i]); /* maximum resistances: always shown (like skill levels), so they are taken out of the picks */
  /* Leveling: the Attack / Spell skill level lines of a pick sit in the same always-on rule, else they would run out at item level 75 like other untiered lines */
  /* only the levels that fit the picks: attack gems for attack picks, spell gems for Spells, both when neither is picked */
  const atk=EZ_ATK.some(k=>s.arch[k]),skills=s.lv?[...EZ_SKILLTY].filter(id=>LINEN[id]&&(id==="skill_level_spell"?s.arch.spell||!atk:atk||!s.arch.spell)):[];
  skills.forEach(og);
  const MAXTX=new Set(MAXRES.map(i=>LINEN[i])); /* the max resistance rule needs a pick that holds one of those lines (Resists): the presets are general filters (01.01.2027, Mathies). An imported build keeps it outside Uber Strict, its own rules leave these lines out */
  const MAXON=(s.st!==2&&hasB)||act.some(a=>ezGearIds(a,s).some(id=>MAXTX.has(LINEN[id])));
  if(MAXON&&(act.length||hasB))MAXRES.forEach(i=>og(i));
  /* Rupture Level -> tier: per line, the best tier that can drop at that level (tier item levels from the game data) plus how many tiers to keep. Lines are sorted by limit and grouped 6 per rule. */
  /* Uber Strict counts two lines inside one rule, so there every pick keeps its shared lines: listed only under the first pick, the second pick could never count them and hid Rares it wanted */
  const taken=new Set(MAXON?MAXTX:[]);skills.forEach(i=>taken.add(LINEN[i]));
  const mine=s.st===2&&!pack&&!merge?id=>!taken.has(LINEN[id]):og;
  const gearA=act.map(a=>{const ids=ezGearIds(a,s).filter(mine).map(id=>({id,t:ezThr(id,rl,s.tk)||99,top:ezTop(id),c:s.lv?LV_STEPS.map(z=>ezThr(id,z.lo,s.tk)||99):null})).sort((x,y)=>x.t-y.t);
    const parts=pack?[]:ezStages(ids,s.lv); /* sorted by limit, up to 12 per rule, the loosest line of a rule sets its limit */
    return{a,parts,ids};}).filter(x=>x.ids.length);
  /* Idol picks: in Leveling the tier limit follows the item level like the gear picks (Mathies, 04.12.2026); the Idol tier item levels come from the Idol affixes. Other presets keep Idol lines without a tier limit (23.11.2026). Item level = drop level is confirmed (Mathies, 04.12.2026); the level condition on Idol rules themselves is not measured in game. */
  const idolIds=a=>ezIdolIds(a,s).filter(oi).map(id=>({id,t:99,top:ezTop(id,1),c:s.lv?LV_STEPS.map(z=>ezThr(id,z.lo,s.tk,1)||99):null}));
  const idolSt=ids=>{ /* Idol lines without a known tier limit at any step stay on at every level (unlike untiered gear lines, which run out at 75): an Idol line that cannot be limited must not vanish */
    if(!s.lv)return[{lv:0,n:"",parts:ezChunks(ids.map(x=>x.id)).map(p=>({p,t:0}))}];
    const open=ids.filter(x=>x.c.every(v=>v===99)),rest=ids.filter(x=>!open.includes(x)),out=ezStages(rest,1);
    if(open.length)out.push({lv:0,n:"",parts:ezChunks(open.map(x=>x.id)).map(p=>({p,t:0}))});return out;};
  /** @type {{a:{n:string,col:number,k?:string},ids:any[],stages:any[]}[]} */
  let idolA=act.map(a=>{const ids=idolIds(a);return{a,ids,stages:idolSt(ids)};}).filter(x=>x.ids.length);
  /** @type {{a:{n:string,col:number,k?:string},parts:any[]}[]} */
  let gearP=gearA;
  /* too many rules: one shared list for all picks (up to 12 lines per rule across picks, one colour). The caller falls back to this only when the normal build is over the limit. */
  if(pack){
    const gi=gearA.flatMap(x=>x.ids),ii=idolA.flatMap(x=>x.ids);
    const col=act[0]?act[0].col:CLR.pick;
    gearP=gi.length?[{a:{n:"Gear picks",col},parts:ezStages(gi,s.lv)}]:[];
    idolA=ii.length?[{a:{n:"Idol picks",col},ids:ii,stages:idolSt(ii)}]:[];
  }
  /* picks with the same colour share rules (any-of lines with the same action, colour and tier limit behave exactly like one rule), so 12 lines fill a rule even across picks */
  /* each pick keeps its own rules by default; picks of the same colour share rules only when the separate build would pass the rule limit (merge), and everything shares one list as the last step (pack) */
  if(!pack&&merge){
    const byCol=(list,get)=>{const m=new Map();list.forEach(x=>{const c=x.a.col;if(!m.has(c))m.set(c,{n:[],col:c,ids:[]});const g=m.get(c);g.n.push(x.a.n);g.ids.push(...get(x));});return[...m.values()];};
    gearP=byCol(gearA,x=>x.ids).map(g=>({a:{n:g.n.length>3?"Picks":g.n.join(" + "),col:g.col},parts:ezStages(g.ids,s.lv)}));
    idolA=byCol(idolA,x=>x.ids).map(g=>({a:{n:g.n.length>3?"Picks":g.n.join(" + "),col:g.col},ids:g.ids,stages:idolSt(g.ids)}));
  }
  const rarHide=(s.hn||s.hm)?1:0;
  const white=gearA.length>0||hasB;
  const idolWhite=s.idol==="match"&&act.length>0; /* picks without Idol lines (Resists, for example) hide the Idols that do not match too */
  const lvBase=s.lv&&!white&&!rarHide; /* Leveling without picks or build: junk stops being shown (see lvBaseR) */
  const anyHide=white||rarHide||lvBase;
  /* 1 specials: the game's own End Game preset rules (kept above every hide so they are never caught) */
  if(s.keep.core)mk({type:13,action:3,colour:CLR.core},"Core-touched");
  const bzTop=bz.rules.filter(r=>r.type===14||r.type===33),bzGear=bz.rules.filter(r=>!bzTop.includes(r));
  R.push(...bzTop); /* worn red Idols and runes: above every Idol and rune rule, or a plain highlight would take their beam */
  /* Look: groups the user added as a real rule (a Uniques rule needs the "r" list with Rarity Any: Rarity Unique would also catch Rares) */
  if(s.ex.uniques)mk({type:0,rarity:0,action:3,colour:CLR.unique},"Uniques & reds",r=>mset(r,"r","1"));
  if(s.ex.bases)mk({type:4,rarity:1,action:2,colour:CLR.base},"Rune bases (highlight)");
  if(s.ex.runes)mk({type:33,rarity:0,action:2,colour:CLR.base},"Dwarven Runes highlight");
  if(s.keep.runes&&anyHide&&!s.ex.bases)mk({type:4,rarity:1,action:s.hl?2:1,colour:CLR.base},"Rune bases");
  if(s.gems)mk({type:17,action:s.gems===2?4:0},s.gems===2?"Sell gems":"Hide gems"); /* a Gems rule only catches gems, so its place in the list does not matter */
  if(s.hr&&!s.ex.runes)mk({type:33,rarity:3,action:0},"Hide Normal and Magic Dwarven Runes");
  if(s.hr&&s.st===2&&!s.ex.runes)mk({type:33,rarity:4,action:5},"Salvage Rare Dwarven Runes"); /* Uber Strict takes every Dwarven Rune off the ground; a rule per rarity (never with Any rarity). Rare runes are not Carving material. */ /* Sell does not work on Dwarven Runes (in game, 25.11.2026), so Hide; it costs Dwarven Carving material. A rune rule only catches runes, so its place does not matter */
  /* Normal and Magic are sold when the Sell switch is on, Rare is salvaged, the same on gear and Idols (02.01.2027, Mathies: "Magic Sell, Rare Salvage"). Never with Any rarity on Idols: that would take red ones too. */
  const nmAct=s.hs&&(s.hn||s.hm)?4:0;
  /* 2 Idols: Type 0 does not cover Idols, so they get their own rules. Picks come first, the hide of the other Idols after them. */
  const szOn=s.isz.length>0&&s.isz.length<EZ_IDOLSZ.length,szIn=EZ_IDOLSZ.filter(x=>s.isz.includes(x[0])).flatMap(x=>x[2]),szOut=EZ_IDOLSZ.filter(x=>!s.isz.includes(x[0])).flatMap(x=>x[2]);
  const shp=r=>{if(szOn)msetList(r,"b",szIn);}; /* chosen Idol shapes: 1x3 and 3x1 are the same shape, so they sit in one rule. A base list on Idol rules is not yet tested in game */
  /* chosen (or rarest) Idol lines: green beam + Chime, before every other Idol rule so they always win. Named lines on Idol rules (type 14) are not yet confirmed in game. */
  if(s.idol!=="none"){
    const gset=new Set(EZ_IDOLG.map(x=>x.id)),ia=s.ia===null?(s.st>=1?EZ_IDOLG.map(x=>x.id):EZ_IDOLRARE):s.ia,gi=s.st===1?EZ_IDOLG.map(x=>x.id):ia.filter(id=>gset.has(id)),ni=ia.filter(id=>!gset.has(id)); /* 04.12.2026 emergency (Mathies): Endgame beams every Grand (T0) Idol line, whatever you picked; Uber Strict beams your picks, or every Grand line while you picked none; Leveling keeps the rarest Grand lines */
    const gOk=!szOn||s.isz.includes("g"); /* a Grand line only rolls on Grand Idols: skip when that shape is switched off */
    const beamed=new Set((gOk?gi:[]).concat(s.st===2?[]:ni).map(id=>LINEN[id]));
    idolA=idolA.map(x=>{const ids=x.ids.filter(y=>!beamed.has(LINEN[y.id]));return ids.length===x.ids.length?x:{...x,ids,stages:idolSt(ids)};}).filter(x=>x.ids.length);
    if(gOk)ezChunks(gi).forEach((c,i,all)=>mk({type:14,rarity:0,action:3,colour:CLR.top,sound:1},"Rare Idol lines"+(all.length>1?" "+(i+1)+"/"+all.length:""),r=>msetList(r,"a",c)));
    ezChunks(ni).forEach((c,i,all)=>mk({type:14,rarity:0,action:3,colour:CLR.top,sound:1},"Idol lines"+(all.length>1?" "+(i+1)+"/"+all.length:""),r=>{msetList(r,"a",c);if(s.st===2)mset(r,"t","1");shp(r);})); /* Uber Strict (Mathies, 06.12.2026): a picked Idol line beams only at T1; a T3 Tripwire Idol beamed through this rule before */
  }
  const idolTop=s.st===2&&s.idol!=="none";
  if(idolTop)mk({type:14,rarity:0,quality:2,action:3,colour:CLR.top,sound:1},"Top-roll Idols",shp); /* Uber Strict: an Idol with a top-roll line gets the green beam and Chime. Top roll on Idols works in game (tested several times by Mathies, 02.12.2026; idea from two Uber Strict streamers) */
  if(!idolTop)mk({type:14,rarity:0,action:s.hl?3:2,colour:CLR.top},"Show T1 Idols",r=>{mset(r,"t","1");msetList(r,"na",EZ_IDOLLOW);shp(r);}); /* 31.12.2026 (Mathies, #38): T1 Idols with a low-value line (resistances, Life regeneration, Minion life) are not highlighted; they stay shown. Named lines on Idol rules are not confirmed in game. T1 Idols stay shown before any Idol hide. The tier limit on Idol rules works in game (confirmed 28.11.2026). */
  if(s.idol!=="none"&&(s.idol==="match"||s.hl))idolA.forEach(x=>x.stages.forEach(st=>st.parts.forEach((q,i)=>PK.set(mk({type:14,rarity:0,action:s.hl?2:1,colour:x.a.col,level:st.lv},"Idols: "+x.a.n+(st.n?" "+st.n:"")+(st.parts.length>1?" "+(i+1)+"/"+st.parts.length:""),r=>{if(q.t)mset(r,"t",String(q.t));msetList(r,"a",q.p);shp(r);}),{k:x.a.k,kind:"idols"}))));
  if(!idolTop&&(idolWhite||s.idol==="none"||szOn))mk({type:14,rarity:0,action:1},"Keep other T1 Idols",r=>{mset(r,"t","1");shp(r);}); /* the T1 Idols the rule above leaves out (low-value lines) stay shown, as before: only the highlight is gone */
  if(idolWhite&&s.st)mk({type:14,rarity:0,action:s.hl?2:1,colour:CLR.unique},"Red Idols",r=>{mset(r,"r","1");shp(r);}); /* red Idols are not caught by "Other idols" (01.01.2027); a chosen Idol shape still counts for them */
  if(s.idol==="none"){mk({type:14,action:0},"Idols");if(act.some(a=>!a.ids.length))notes.push("Idol-only picks do nothing while all Idols are hidden.");}
  else if(idolWhite&&s.st){mk({type:14,rarity:3,action:nmAct},"Other idols: Normal and magic");mk({type:14,rarity:4,action:5},"Other idols: Rare");} /* 01.01.2027 (Mathies): Leveling shows the other Idols */
  else if(s.idol==="match"&&s.st>=1&&rarHide&&!lvBase){const w=s.hn&&s.hm?"Normal and magic":s.hn?"Normal":"Magic";mk({type:14,rarity:s.hn&&s.hm?3:s.hn?1:2,action:nmAct},(nmAct?"Sell "+w[0].toLowerCase()+w.slice(1):"Hide "+w)+" Idols");} /* Endgame and Uber Strict (04.12.2026, Mathies): Idols that no rule above shows or highlights lose their Normal and Magic copies, like gear; Rare Idols stay shown. Rarity on an Idol hide is already used by the Leveling base; not yet tested in game for Magic */
  if(s.idol!=="none"&&szOn){const o=r=>msetList(r,"b",szOut);mk({type:14,rarity:3,action:nmAct},"Other Idol shapes: Normal and magic",o);mk({type:14,rarity:4,action:5},"Other Idol shapes: Rare",o);mk({type:14,action:0},"Hide other Idol shapes",o);} /* the shapes the user did not choose; the last rule is for red Idols, which are never sold or salvaged */
  else if(s.idol==="all"&&!s.hl&&idolA.length)notes.push("Idols stay shown and Highlight is off, so Idol picks change nothing. Turn Highlight on or use Only my picks.");
  /* 3 hide normal / magic gear. With gear picks it comes after them (so shown Magic matches are never caught) and before the catch-all.
        Without picks it must come before the level-floor show rule, or Normal and Magic gear above the floor would be shown first. */
  const hideR=()=>{if(rarHide){const w=s.hn&&s.hm?"Normal and magic gear":s.hn?"Normal gear":"Magic gear";mk({type:0,rarity:s.hn&&s.hm?3:s.hn?1:2,action:s.hs?4:0},s.hs?"Sell "+w[0].toLowerCase()+w.slice(1):w);}};
  /* Rune bases switched off: their rule stays in the list, switched off, below the Ashen block and above every Sell, Salvage and Hide (02.01.2027, Mathies), so the Rule Editor can switch it on in the right place */
  const ga=()=>{if(s.ga)gaRules().forEach(r=>R.push(r));if(!s.keep.runes&&anyHide&&!s.ex.bases)mk({on:0,type:4,rarity:1,action:s.hl?2:1,colour:CLR.base},"Rune bases");};
  /* strictness extras (filters without gear picks; with picks the catch-all below already hides every other Rare). Always an explicit Rare rarity, never Any. */
  const stTop=()=>{if(s.st===1)mk({type:0,rarity:4,quality:2,count:1,action:s.hl?3:1,colour:CLR.top},"Keep top-roll Rares (2+ lines)");}; /* Endgame (03.12.2026, Mathies): Rares with 2 or more top-roll lines stay; Uber Strict has stT1. A tier highlight: it sits above the Ashen block. Count 1 = 2+ lines is read from the 0 = 1 line / 2 = 3+ lines scale and not yet tested in game */
  const stT0=()=>{if(s.st<1){mk({type:0,rarity:0,action:s.hl?3:1,colour:CLR.top},"Show Riven Lines",r=>mset(r,"t","6"));return;} /* Leveling (04.12.2026, Mathies): one rule for any item with a T0 line, highlighted as a top find (01.01.2027: every kept item carries its preset colour), so no hide below it takes a T0 item. Tier 6 without named lines is not yet tested in game */ const ids=s.st===2&&s.t0.length?s.t0:EZ_T0.filter(id=>!EZ_T0RES.includes(id)),ch=ezChunks(ids);ch.forEach((c,i)=>mk({type:0,rarity:4,action:3,colour:CLR.top,sound:1},"Keep Riven Rares"+(ch.length>1?" "+(i+1)+"/"+ch.length:""),r=>{mset(r,"t","6");msetList(r,"a",c);}));}; /* Uber Strict: a Rare with a T0 line ("T0 lines" in the game's Tier list = t=6, confirmed by export 01.12.2026). The T0 lines are listed (6 per rule): the ones the user picked, else every one except the resistance lines (they stay out of Uber Strict, 03.12.2026). Tier 6 together with a named line is not yet tested in game */
  /* Uber Strict (02.01.2027, Mathies): any Rare with one T1 affix stays visible, in one rule. It sits below the picks and the Ashen block, so it only takes Rares that would be salvaged. Plain Show, no highlight: about 3 of 10 Rares have a T1 affix at Rupture Level 200 (tools/sim-bench.mjs), and the real top finds have to stand out. */
  const stT1=()=>{if(s.st===2)mk({type:0,rarity:4,quality:2,action:1},"Rares with a T1 affix");};
  /* Rares nobody wants are salvaged, not hidden (02.01.2027, Mathies): it gives affixes for crafting. It works on gear, Idols and Dwarven Runes (Mathies, in game). */
  const stHide=()=>{
    if(s.st===1)mk({type:0,rarity:4,action:5},"Salvage Rare gear under item level 70",r=>msetRng(r,"i",1,69)); /* 70 instead of 75 (01.01.2027, Mathies): Endgame maps drop item level 70 and up, 75 is only reached at Rupture Level 113, so the old floor hid nearly all Rares before that */
    if(s.st===2)mk({type:0,rarity:4,action:5},"Salvage other Rare gear");
  };
  /* Leveling base (04.12.2026, noise cut 04.12.2026): with no picks and no build only junk is hidden. Normal gear from item level 10 (it has no affixes; below 10 any gear helps), Magic gear from 20 (Mathies: Magic should drop off after 19), Normal Idols (no lines at all). Rares are never touched, Idols with a Rare line or a T1 line are kept by the rules above. The 10 is a judgement call, not measured in game; hiding by Rarity on Idol rules is assumed to work like on gear and is not confirmed in game. No level or tier limit on Idol rules is used here. */
  const lvBaseR=()=>{if(!lvBase)return;const a=s.hs?4:0,w=s.hs?"Sell":"Hide";
    mk({type:0,rarity:1,action:a},w+" Normal gear (ilvl 10+)",r=>msetRng(r,"i",10,0));
    mk({type:0,rarity:2,action:a},w+" Magic gear (ilvl 20+)",r=>msetRng(r,"i",20,0));
    if(s.idol==="match")mk({type:14,rarity:1,action:a},w+" Normal Idols");};
  if(!white){R.push(...bzGear);stT0();stTop();ga();stT1();stHide();hideR();lvBaseR();} /* the Ashen / Gnome-made block sits above every Hide and Sell */
  /* 4 gear picks and the level floor */
  if(white){
    R.push(...bzGear);stT0(); /* the build first: its rules are per item type with their own tier limits */
    if(!gearA.length)stTop(); /* Spec 4.8: the strictness rules apply without Gear picks; with picks the catch-all hides the other Rares */
    gearP.forEach(x=>x.parts.forEach(st=>st.parts.forEach((q,i)=>PK.set(mk({type:0,rarity:s.hm?4:0,action:s.hl?2:1,colour:x.a.col,level:st.lv},x.a.n+(st.n?" "+st.n:"")+(st.parts.length>1?" "+(i+1)+"/"+st.parts.length:""),r=>{if(q.t)mset(r,"t",String(q.t));msetList(r,"a",q.p);if(s.st===2&&q.t&&q.p.length>=2)mset(r,"n","2");}),{k:x.a.k,kind:"gear"}))));
    if(skills.length)mk({type:0,rarity:s.hm?4:0,action:s.hl?2:1,colour:(act[0]||{col:CLR.pick}).col},"Skill levels",r=>msetList(r,"a",skills)); /* all skill levels (+1, +2, +3), whatever the tier or the item level */
    if(MAXON&&MAXRES.length)for(let i=0;i<MAXRES.length;i+=MAXL.a)mk({type:0,rarity:s.hm?4:0,action:s.hl?2:1,colour:(act[0]||{col:CLR.pick}).col},"Max resistances"+(MAXRES.length>MAXL.a?" "+(i/MAXL.a+1):""),r=>msetList(r,"a",MAXRES.slice(i,i+MAXL.a)));
    ga();stT1();if(!gearA.length)stHide();hideR(); /* below the tier highlights of the picks, above the hides */
    /* the catch-all hide never uses Any rarity: it is written per rarity. Normal and Magic that the hide above did not take, then Rare. */
    /* Leveling: while you level, gear is an upgrade candidate, so the catch-all hide starts later (Normal and Magic from item level 20, Rare from 60) instead of hiding everything without a picked line from item level 1 */
    const fl=(r,lo)=>{if(s.lv)msetRng(r,"i",lo,0);};
    if(s.hn&&s.hm)mk({type:0,rarity:4,action:5},"Everything else",r=>fl(r,60)); /* Normal and Magic are already hidden above, so only Rares are left to hide */
    else{const rest=s.hn?2:s.hm?1:3;mk({type:0,rarity:rest,action:0},"Everything else: "+(rest===3?"Normal and magic":rest===1?"Normal":"Magic")+" gear",r=>fl(r,20));mk({type:0,rarity:4,action:5},"Everything else: Rare gear",r=>fl(r,60));}
  }
  R.push(...H);
  if(act.length&&!gearA.length&&!white&&!lvBase&&act.every(a=>!a.ids.length))notes.push("Your picks are Idol-only, so gear is not touched.");
  if(!pack&&R.length>EASY_PACK_LIMIT&&act.length){
    const g=merge?easyGen(s,true):easyGen(s,false,true);
    if(g.rules.length<R.length){g.notes.push(merge?"Too many rules for Quick Setup ("+EASY_PACK_LIMIT+"), so the picks share rules and one colour: "+R.length+" rules became "+g.rules.length+".":"Too many separate rules for Quick Setup ("+EASY_PACK_LIMIT+"), so picks of the same colour share rules: "+R.length+" rules became "+g.rules.length+".");return g;}
  }
  /* the Look groups that have a rule a colour or a display mode can change (before ezRestyle, so the Look step only offers what does something) */
  const look=new Set();R.forEach(r=>{const t=PK.get(r),k=t?t.kind:lookKey(r);if(k&&r.on&&(r.action===2||r.action===3||t&&r.action===1))look.add(k);});
  return{rules:ezRestyle(R,s,PK),mode:white?"white":"black",notes,look:[...look]};
}

export {EZ_EXKEYS,EZ_COLKEYS,EZ_MODES,ezDefLook,EZ_IDOLG,EZ_IDOLN,EZ_IDOLRARE,EZ_T0,EZ_T0RES,EZ_IDOLSZ,EZ_KEY,EZ_ST,EZ_ATK,EZ_GRP,EZ_RL,EZ_KEEP,EZ_LINEIDS,EZ_IDOLTXT,ezDef,ezSane,ezLines,ezEff,ezGearIds,ezIdolIds,ezTP,ezTop,ezChunks,ezStages,easyGen};
