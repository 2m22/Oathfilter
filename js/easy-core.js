/* Easy Mode core shared by the generator and the build import: Easy Mode data (groups), tier thresholds, pair cover,
   and the build's sanitiser and rules (bzSane, bzEzRules). Lowest Easy layer: easy-gen.js, easy-state.js and build-import.js import it, it imports none of them. */
import EZ_JSON from "../data/easy-mode.json" with {type:"json"};
import {BUILD_RULES,EZ_TMAX,MAXL,NAME_MAX} from "./config.js";
import {AFF,BASE_BY_ID,DATA,LINEN,LINE_IDS,REDN,UNIQUE_BY_ID,idolLineId} from "./catalog.js";
import {tierLvl} from "./drop-sim.js";
import {CLR,clip,mset,msetList,newRule} from "./rule-format.js";
import {OLD_ID} from "./patch-check.js";
/* g: gear lines (type 0). Idol rules use the gear lines whose text also exists on Idols, plus the Idol-only lines in "idol". */
/* Groups, chip layout, More chips and presets live in data/easy-mode.json (editable on GitHub). Ids the game data does not know are dropped with a console warning, so a typo cannot break the page. */
const EZ_DATA=EZ_JSON;
const EZ_KNOWN=new Set(DATA.lines.map(x=>x[1]));
const EZ_EXCLUDED=EZ_DATA.excluded||[];
const EZ_EXCL=new Set(EZ_EXCLUDED);
const EZ_ARCH=EZ_DATA.groups.map(g=>{const ok=id=>(EZ_KNOWN.has(id)||/^idol_/.test(id))&&!EZ_EXCL.has(id);const bad=g.ids.concat(g.idol).filter(id=>!ok(id));if(bad.length&&typeof console!=="undefined")console.warn("easy-mode.json: unknown or excluded affix id(s) in "+g.k+": "+bad.join(", "));return{...g,ids:g.ids.filter(ok),idol:g.idol.filter(ok)};});
function ezThr(id,rl,keep,idol){
  if(!rl)return 0;const t=LINEN[id];let thr=0,top=0;if(idol&&!t)return 0;
  AFF.forEach(a=>{if(/^idol/i.test(a.id)!==!!idol||(idol?LINEN[idolLineId(a.id)]:LINEN[a.id])!==t)return; /* Idol affixes (also the idol_grand_* ones) never drop on gear, so they must not loosen a gear rule */
   top=Math.max(top,a.n);
    let kb=0;for(let k=1;k<=a.n;k++)if(tierLvl(a,k)<=rl){kb=k;break;}
    if(kb)thr=Math.max(thr,kb+keep-1);});
  if(thr&&top===1)return 1; /* a one-tier line is always T1, so it must not lift the limit of the rule it sits in */
  return thr&&thr<Math.min(top,EZ_TMAX)?thr:0;
}
/* pair cover (greedy): sets of up to MAXL.a lines so that every two of the items share a set. A set's tier is its highest cap; rules keep one tier each, so lines with a lower cap are only loosened by the set's tier. Deterministic. */
function coverSets(items){const n=items.length;if(!n)return[];if(n===1)return[{t:items[0].c,p:[items[0].id]}];
 let best=null;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const r=coverGreedy(items,i,j);if(!best||r.length<best.length)best=r;}
 return best;}
function coverGreedy(items,i0,j0){const n=items.length;
 const key=(i,j)=>i<j?i*n+j:j*n+i,unc=new Set();for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)unc.add(key(i,j));
 const out=[];let start=[i0,j0];
 for(;;){const S=start;start=null;
  for(;;){if(S.length>=MAXL.a)break;const mx=Math.max(...S.map(s=>items[s].c));let best=-1,bg=0,bd=0;
   for(let k=0;k<n;k++){if(S.includes(k))continue;let g=0;for(const s of S)if(unc.has(key(k,s)))g++;if(!g)continue;const d=Math.abs(items[k].c-mx);if(g>bg||(g===bg&&d<bd)){best=k;bg=g;bd=d;}}
   if(best<0)break;S.push(best);}
  for(const a of S)for(const b of S)if(a<b)unc.delete(key(a,b));
  out.push({t:Math.max(...S.map(s=>items[s].c)),p:S.map(s=>items[s].id)});
  let nx=null;for(let i=0;i<n&&!nx;i++)for(let j=i+1;j<n;j++)if(unc.has(key(i,j))){nx=[i,j];break;}
  if(!nx)break;start=nx;}
 return out;}
/* Leveling tier steps. Item-level steps of the compiler (rule level 1..4 = <20, <40, <60, <75, 6 = 75+). Each step caps a line at the best tier that can drop at the step's LOWER item level plus keep-1 tiers, so the best droppable tier is never hidden. */
const LV_STEPS=[{lv:1,lo:1,n:"<20"},{lv:2,lo:20,n:"<40"},{lv:3,lo:40,n:"<60"},{lv:4,lo:60,n:"<75"},{lv:6,lo:75,n:"75+"}];

/* Simulator build link (#buildz=): worn gear of a build -> highlight rules. Only lifts, never hides. The build is an example, not a spec:
   tiers are ignored, a rule needs several wanted lines on one item (n=2 / 3), and attributes, resistances and regeneration count as filler, everything else is core.
   Per item type: "core" rule (Beam, <= 6 core lines, n=2) and a weaker "good" rule below it (core first, then filler, n=3).
   Leveling (default): both are written per item-level step (<20, <40, <60, <75, 75+) with one tier cap per step (best droppable tier at the step's lower item level + 1: none / T7 / T6 / T4 / T3), so the tier opens up from T8 to T1 while you level. The build's rare bases are highlighted from item level 82 (one rule, <= 12 bases). Uniques: one rule with the unique's id.
   Idols and Dwarven Runes are not part of the export. Unknown ids are skipped and listed in notes. */
const BZ_ORDER=[10,11,12,5,6,7,8,34,9,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,1];
const BZ_TN={0:"Any gear",1:"Weapons",5:"Helms",6:"Body armour",7:"Gloves",8:"Boots",9:"Shields/foci",10:"Rings",11:"Amulets",12:"Belts",34:"Quivers"};
/* tier cap (T{n} or better, 0 = none) of one line at item level lo: the line's own tier curve (best droppable tier + keep-1), and in the last step never looser than the tier the build has on it (+keep-1) */
/* ---- simulator build (#buildz=): the build's gear lines per item type, kept in the Easy Mode state (s.bld) and written by easyGen ----
   Stored: the source line id (riven95_ prefix removed), the best tier the build wears on that item type and how often it appears. Names are looked up when the rules are written, so after a game patch only the lines the data no longer knows drop out (with a note). */
const BZ_FILL=/^(?!.*penetrat).*\b(strength|dexterity|intelligence|attributes?|resistances?|regenerat)/i; /* filler: attributes, resistances, regeneration are on almost every Rare, so they never count as build lines (the max resistances have their own rule). Penetration names a resistance but is a damage line (Mathies, 02.01.2027) */
const bzLab=raw=>LINEN[raw]||LINEN[String(raw).replace(/^riven95_/,"")];
const BZ_TYPES=new Set(BZ_ORDER.concat([0]));
/* a build saved before a patch keeps its lines: renamed ids are read as the id the game uses now */
function bzSane(o){
  if(!o||typeof o!=="object"||!Array.isArray(o.g))return null;
  const str=v=>typeof v==="string"?v.slice(0,64):"",n=(v,lo,hi)=>Math.max(lo,Math.min(hi,Math.round(+v)||lo));
  const g=o.g.slice(0,16).filter(x=>Array.isArray(x)&&BZ_TYPES.has(+x[0])&&Array.isArray(x[1])).map(x=>[+x[0],x[1].slice(0,24).filter(l=>Array.isArray(l)&&typeof l[0]==="string"&&l[0]).map(l=>[str(OLD_ID[l[0]])||str(l[0]),n(l[1],1,8),n(l[2],1,99)])]).filter(x=>x[1].length);
  const u=Array.isArray(o.u)?o.u.slice(0,24).filter(x=>typeof x==="string"&&x).map(str):[];
  const b=Array.isArray(o.b)?o.b.slice(0,16).filter(x=>Array.isArray(x)&&BZ_TYPES.has(+x[0])&&Array.isArray(x[1])).map(x=>[+x[0],x[1].slice(0,12).filter(i=>typeof i==="string"&&i).map(str)]):[];
  if(!g.length&&!u.length&&!b.length)return null;
  return{n:clip(str(o.n).replace(/[\u0000-\u001f]/g,""),40),ou:o.ou===0?0:1,g,u,b};}
/* The build's rules: per item type, and every line keeps its own tier limit. A rule has one tier limit and counts its lines (n) only inside itself, so per item type there is one rule for each tier limit the type's lines use, listing every line whose own limit is at least that loose (a tier ladder). That way a match never takes a line below its own limit. Two lines are needed (one when the type has a single build line).
   Limits: Leveling = the Easy Mode steps (best tier that drops at the step's lower item level + keep), the build's tier is not used. Endgame = the preset limit, loosened to the build's tier on that item type (+ keep) where the build wears a worse tier. Uber Strict (keep 1) = the preset limit only.
   Skill levels (with Leveling) and the max resistances are left out: they have rules of their own. */
/* the build's rules: pair cover where it stays within the budget (BUILD_RULES), otherwise chunking only */
function bzEzRules(bld,s){const a=bzEzRulesOnce(bld,s,true);return a.typed<=BUILD_RULES?a:bzEzRulesOnce(bld,s,false);}
function bzEzRulesOnce(bld,s,cover){
  const R=[],notes=[],gone=new Set();let typed=0;
  if(!bld)return{rules:R,notes,typed};
  const mk=(o,name,fn)=>{const r=newRule(o);r.name=name.slice(0,NAME_MAX);if(fn)fn(r);R.push(r);return r;};
  const tn=t=>BZ_TN[t]||"Weapons",act=s.hl?2:1,rar=s.hm?4:0;
  const own=new Set(["max_fire_res91","max_cold_res91","max_lightning_res91","max_poison_res91"].concat(s.lv?["skill_level"]:[]).map(i=>LINEN[i]).filter(Boolean));
  const us=bld.u.filter(i=>REDN[i]);bld.u.filter(i=>!REDN[i]).forEach(i=>gone.add(i));
  /* "Any gear" catches neither Idols nor Dwarven Runes, so worn red ones get a rule of their own type */
  const kindOf=i=>{const b=UNIQUE_BY_ID[i]&&UNIQUE_BY_ID[i].base;return b&&b.kind==="idol"?14:b&&b.kind==="rune"?33:0;};
  if(bld.ou!==0)[[14,"Build Idols"],[33,"Build runes"],[0,"Build uniques"]].forEach(([type,name])=>{const l=us.filter(i=>kindOf(i)===type);
    for(let i=0;i<l.length;i+=MAXL.rn)mk({type,rarity:0,action:3,colour:CLR.unique},name,r=>msetList(r,"rn",l.slice(i,i+MAXL.rn)));});
  const coreOf=new Map();
  bld.g.forEach(([t,ls])=>{
    const L=[],seen=new Set();
    ls.forEach(([sid,tier,c])=>{const l=bzLab(sid);if(!l){gone.add(sid);return;}if(seen.has(l)||own.has(l)||BZ_FILL.test(l))return;seen.add(l);L.push({id:(LINE_IDS[l]||[])[0]||sid,tier,c});});
    L.sort((a,b)=>b.c-a.c||a.tier-b.tier);coreOf.set(t,L.map(x=>x.id));
    if(!L.length)return;
    const cap=(x,lo)=>{let v=ezThr(x.id,lo,s.tk)||99;if(!s.lv){const tc=x.tier+s.tk-1;if(v===99)v=tc;else if(s.tk>1)v=Math.max(v,tc);}return v>EZ_TMAX?99:v;}; /* untiered lines (Skill levels, for example) take the build tier outside Leveling; Leveling keeps its own steps (spec 4.8) */
    const need=L.length>1?2:1;
    /* a rung holds the lines whose own cap is at most the rung's tier. Two ways to write a rung as rules of at most 12 lines:
       chunk (cut in order, as before) and cover (every two lines share a rule, see coverSets). Cover is taken for this item type only when it costs at most 1.6 times the rules of chunk plus 2, so dense builds stay within the rule limit. */
    const ladderChunk=caps=>{const out=[];[...new Set(caps)].sort((a,b)=>a-b).forEach(c=>{const ids=L.filter((x,i)=>c===99?caps[i]===99:caps[i]<=c).map(x=>x.id);
      for(let i=0;i<ids.length;i+=MAXL.a){const p=ids.slice(i,i+MAXL.a);if(p.length>=need)out.push({t:c===99?0:c,p});}});return out;};
    const ladderCover=caps=>{const out=[],tg=[],un=[];L.forEach((x,i)=>(caps[i]===99?un:tg).push({id:x.id,c:caps[i]}));
      coverSets(tg).forEach(q=>{if(q.p.length>=need)out.push({t:q.t,p:q.p});});
      coverSets(un).forEach(q=>{if(q.p.length>=need)out.push({t:0,p:q.p});});
      if(s.lv&&tg.length&&un.length&&need>1)coverSets(tg.concat(un)).forEach(q=>{if(q.p.length>=need&&q.p.some(i=>un.some(u=>u.id===i))&&q.p.some(i=>tg.some(u=>u.id===i)))out.push({t:0,p:q.p});}); /* Leveling: a pair of one capped and one free line cannot share a rule with a tier limit, so such pairs get a rule without one (a looser tier for that pair, instead of never matching) */
      return out;};
    const ladder=caps=>{if(!cover)return ladderChunk(caps);const c=ladderCover(caps),h=ladderChunk(caps);return c.length<=h.length*1.6+2?c:h;};
    const write=(sp,lv,sn)=>{sp.forEach((q,i)=>{const same=sp.filter(z=>z.t===q.t);
      mk({type:t,rarity:rar,action:act,colour:CLR.pick,level:lv},"Build "+tn(t)+(q.t?" T"+q.t:"")+(sn?" "+sn:"")+(same.length>1?" "+(same.indexOf(q)+1):""),r=>{if(q.t)mset(r,"t",String(q.t));msetList(r,"a",q.p);mset(r,"n",String(need));});});typed+=sp.length;};
    if(!s.lv){write(ladder(L.map(x=>cap(x,s.rl))),0,"");return;}
    /* Leveling: the nested steps <20 ⊂ <40 ⊂ <60 ⊂ <75 are written only where their limits differ from the next wider step; when <75 and 75+ have the same limits, one rule set without a level covers both */
    const st=LV_STEPS.map(z=>ladder(L.map(x=>cap(x,z.lo)))),sg=st.map(x=>JSON.stringify(x));
    [0,1,2].forEach(k=>{if(sg[k]!==sg[k+1])write(st[k],LV_STEPS[k].lv,LV_STEPS[k].n);});
    if(sg[3]===sg[4])write(st[4],0,"");else{write(st[3],4,"<75");write(st[4],6,"75+");}
  });
  /* the build's Rare bases from item level 82 (Beam); Endgame and Uber Strict only with at least one build line of that item type.
     A build without any rolled lines (the simulator can export bases only) gets its bases without a line condition in every strictness. */
  const lines=[...coreOf.values()].some(x=>x.length);
  bld.b.forEach(([t,bl])=>{const ok=bl.filter(i=>BASE_BY_ID[i]),a=(coreOf.get(t)||[]).slice(0,MAXL.a);bl.filter(i=>!BASE_BY_ID[i]).forEach(i=>gone.add(i));
    if(!ok.length||lines&&!s.lv&&!a.length)return;
    for(let i=0;i<ok.length;i+=MAXL.b)mk({type:t,rarity:4,level:7,action:3,colour:CLR.pick},"Build bases "+tn(t)+" 82+",r=>{msetList(r,"b",ok.slice(i,i+MAXL.b));if(lines&&!s.lv){msetList(r,"a",a);mset(r,"n","1");}});});
  if(gone.size)notes.push("Build affixes or items this game data does not know were left out ("+gone.size+"): "+[...gone].slice(0,6).join(", ")+(gone.size>6?", …":"")+".");
  return{rules:R,notes,typed};}

export {EZ_DATA,EZ_KNOWN,EZ_EXCLUDED,EZ_EXCL,EZ_ARCH,ezThr,coverSets,coverGreedy,LV_STEPS,BZ_ORDER,BZ_TN,BZ_FILL,bzLab,BZ_TYPES,bzSane,bzEzRules,bzEzRulesOnce};
