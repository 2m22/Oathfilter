/* Module library (no DOM, no Vue): built-in modules, auto-split to the Patch 87 list limits, pre-insert check, Sell caution, custom module helpers.
   Names (module, rule, author) live only in app storage and share files, never in the BOFILTER code. */
import {LOAD_RULES,MODULE_MAX as CUSTOM_MAX} from "./config.js";
import {fill,LIMITS,LIMIT_TEXTS} from "./texts.js";
import {fixOldIds} from "./patch-check.js";
import {rulesIssues,MAXL,MAX_RULES,NAME_MAX,ARM_N,BASE_BY_ID,BASES,GA_ASH,GA_COLOUR,BASEN,REDN,LINEN,RAR,LEVEL,T,CLR,newRule,mset,mval,mlist,msetList,mrng,hasRaw,clip,encode,decode,uid} from "./filter-engine.js";

/* does an earlier active rule catch at least everything this rule catches? (same reading as the drop test) */
export const TYPE_KIDS={1:[18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],2:[5,6,7,8],3:[10,11,12],9:[34]};
/* "Any gear" (type 0) never catches idols (14), gems (17) or Dwarven Runes (33) (rule-match.js typeMatch / matches): an Any rule must not shadow or overlap them */
const ANY_NOT=[14,17,33];
const anyHits=t=>!ANY_NOT.includes(t);
/* true when every item that passes rule b's MORE options also passes rule a's (so a's options cannot exclude anything b would take) */
export function moreImplies(a,b){
  if(mval(a,"rt")||mval(b,"rt"))return false; /* runes match only a rule with a rune tier, so even a rule without options does not catch them */
  if(!a.m.length)return true;
  if(hasRaw(a)||hasRaw(b))return false;
  const N=(r,k)=>+mval(r,k)||0;
  const ta=N(a,"t"),na=N(a,"n"),tb=N(b,"t"),nb=N(b,"n");
  const A=mlist(a,"a"),B=mlist(b,"a"),need=Math.max(1,na);
  if(A.length*B.length>1e4||mlist(a,"b").length*mlist(b,"b").length>1e4||mlist(a,"rn").length*mlist(b,"rn").length>1e4)return false; /* absurdly long lists (the game takes 12 entries) would freeze the page: nothing is claimed about them */
  /* what every item of b surely has: how many of b's named lines (they may share a text, then only one is sure) */
  const allB=mval(b,"all")==="1",uniqB=new Set(B.map(x=>LINEN[x]||x)).size;
  const sureB=!B.length?0:uniqB<B.length?1:allB?B.length:Math.max(1,nb,N(b,"an"));
  if(ta){if(ta===6||tb===6){if(ta!==tb)return false;}else if(!(tb&&tb<=ta))return false;} /* t=6 is the "T0 lines" entry, a separate list and no tier number: it only covers (and is only covered by) T0 */
  /* t and n without named lines count over every line of the item */
  if(!A.length&&(ta||na)){
    const sure=B.length?sureB:(tb||nb)?Math.max(1,nb):0;
    if(!(sure>=need||(!ta&&!b.line&&!b.quality&&b.count&&b.count+1>=need)))return false;
  }
  if(N(a,"s")&&N(b,"s")<N(a,"s"))return false;
  for(const k of ["i","q"]){
    const[al,ah]=mrng(a,k),[bl,bh]=mrng(b,k);
    if(al&&bl<al)return false;
    if(ah&&!(bh&&bh<=ah))return false;
  }
  if(N(a,"g")&&N(b,"g")<N(a,"g"))return false;
  if(N(a,"gx")&&!(N(b,"gx")&&N(b,"gx")<=N(a,"gx")))return false;
  const ra=N(a,"r"),rb=N(b,"r");if(ra===1&&rb<1)return false;if(ra===2&&rb!==2)return false;
  const ua=N(a,"u");if(ua&&N(b,"u")!==ua)return false;
  for(const k of ["b","rn"]){const A=mlist(a,k),B=mlist(b,k);if(A.length&&!(B.length&&B.every(x=>A.includes(x))))return false;}
  if(A.length){
    if(!B.length)return false;
    const every=allB||(B.length===1&&nb<=1);
    if(mval(a,"all")==="1"||(A.length===1&&need===1)){if(!(every&&A.every(x=>B.includes(x))))return false;}   /* a needs every line: b must need at least those */
    else if(allB){if(B.filter(x=>A.includes(x)).length<need)return false;}                                   /* b needs all of B: enough of them are in A */
    else if(!(B.every(x=>A.includes(x))&&sureB>=need))return false;                                          /* both "any": every line b accepts counts for a, and b asks for as many */
  }
  return true;
}
/* Patch 87 keys: a rule that uses d, k, na, nb, nr or an is never reported as covering another rule (not provable here) */
const NEWKEYS=["d","k","na","nb","nr","an"];
export function covers(a,b){
  if(!a.on||!b.on)return false;
  /* cheap checks first: this runs for every pair of rules */
  if(!((a.line===0||a.line===b.line)&&a.quality<=b.quality&&a.count<=b.count))return false;
  if(!((a.type===0&&anyHits(b.type))||a.type===b.type||(TYPE_KIDS[a.type]||[]).includes(b.type)))return false;
  if(NEWKEYS.some(k=>mval(a,k)!==""))return false;if((mval(b,"nb")==="1"&&mlist(a,"b").length)||(mval(b,"nr")==="1"&&mlist(a,"rn").length))return false;if(!moreImplies(a,b))return false;
  const ra=RAR[a.rarity],rb=RAR[b.rarity];if(!ra||!rb||![...rb].every(c=>ra.includes(c)))return false;
  const la=LEVEL[a.level],lb=LEVEL[b.level];
  return !!la&&!!lb&&la[0]<=lb[0]&&la[1]>=lb[1];
}

/* ---------- conflict hints for the rule check (ergo.js): notes only, never a proof that a rule is dead ---------- */
/* A "plain" rule only looks at type, rarity and item level: no line, quality or count, no MORE options. Only plain Hide rules are used for the overlap hints, because only for them the page can say exactly which items they catch. */
const plain=r=>!!r.on&&!(r.m||[]).length&&!(r.extra||[]).length&&!r.line&&!r.quality&&!r.count&&r.type!==17;
const typeHits=(a,b)=>a.type===0?anyHits(b.type):b.type===0?anyHits(a.type):a.type===b.type||(TYPE_KIDS[a.type]||[]).includes(b.type)||(TYPE_KIDS[b.type]||[]).includes(a.type);
const typeHolds=(a,b)=>(a.type===0&&anyHits(b.type))||a.type===b.type||(TYPE_KIDS[a.type]||[]).includes(b.type);
/* Hide rules never apply to uniques (the game keeps them), so the rarity of a Hide is read without U */
const hideRar=r=>(RAR[r.rarity]||"").replace("U","");
/* true when the Show rule b is a kind of item that Hide rules can reach (not gems, not Runes of Reid, not red-only rules: uniques are never hidden) */
const showReach=b=>b.type!==17&&!mval(b,"rt")&&!(mlist(b,"rn").length&&mval(b,"nr")!=="1")&&!!hideRar(b);
/* hide a and show b (both plain) catch some of the same items, but a does not catch all of b: a hides only part of what b shows.
   A Show with a line, quality, count or MORE option is left out: hiding the low end first and then showing the good items is the normal way to build a filter (the game's own Very strict preset does it). */
export function partialOverlap(a,b){
  if(!plain(a)||!plain(b)||!showReach(b)||!typeHits(a,b))return false;
  const ra=hideRar(a),rb=(RAR[b.rarity]||"").replace("U","");if(![...rb].some(c=>ra.includes(c)))return false;
  const la=LEVEL[a.level],lb=LEVEL[b.level];if(!la||!lb||la[0]>lb[1]||lb[0]>la[1])return false;
  return !covers(a,b);
}
/* the plain Hide rules (in the order given) that together catch every item rule b can catch, when no single one does; [] when they do not */
export function hidesTogether(hides,b){
  if(!b.on||!showReach(b))return[];
  const lb=LEVEL[b.level];if(!lb)return[];
  const use=new Set();
  for(const c of (RAR[b.rarity]||"").replace("U","")){
    const iv=hides.filter(h=>plain(h)&&typeHolds(h,b)&&hideRar(h).includes(c)&&LEVEL[h.level]).map(h=>({h,l:LEVEL[h.level]})).sort((x,y)=>x.l[0]-y.l[0]||y.l[1]-x.l[1]);
    let cur=lb[0];
    for(const v of iv){if(v.l[0]<=cur&&v.l[1]>=cur){use.add(v.h);cur=v.l[1]+1;}}
    if(cur<=lb[1])return[];
  }
  return hides.filter(h=>use.has(h)); /* only counted when more than one Hide is needed: a single cover is a shadow (covers) */
}
/* a Hide with Patch 87 keys (or All of them) sits above Show b: with the keys taken away it would catch every item of b, so the keys alone decide whether b still gets to show.
   Not reported when the lists provably never meet (b needs a line the Hide forbids, b names only bases or reds the Hide leaves out, the Hide needs a line b forbids). */
const HINTKEYS=[...NEWKEYS,"all"];
export function newkeysAbove(a,b){
  if(!a.on||!b.on||hasRaw(a)||hasRaw(b)||!HINTKEYS.some(k=>mval(a,k)!==""))return false;
  const bare=Object.assign({},a,{m:(a.m||[]).filter(p=>!HINTKEYS.includes(p[0])&&!(mval(a,"nb")==="1"&&p[0]==="b")&&!(mval(a,"nr")==="1"&&p[0]==="rn"))});
  if(!covers(bare,b))return false;
  const A=k=>mlist(a,k),B=k=>mlist(b,k),needAll=r=>mval(r,"all")==="1"||mlist(r,"a").length===1;
  if(A("na").length&&B("a").length&&(needAll(b)?B("a").some(x=>A("na").includes(x)):B("a").every(x=>A("na").includes(x))))return false;
  if(B("na").length&&A("a").length&&(needAll(a)?A("a").some(x=>B("na").includes(x)):A("a").every(x=>B("na").includes(x))))return false;
  if(mval(a,"nb")==="1"&&A("b").length&&mval(b,"nb")!=="1"&&B("b").length&&B("b").every(x=>A("b").includes(x)))return false;
  if(mval(a,"nr")==="1"&&A("rn").length&&mval(b,"nr")!=="1"&&B("rn").length&&B("rn").every(x=>A("rn").includes(x)))return false;
  return true;
}

/* ---------- export plan: the 200 rule limit, checked only when a filter leaves the page ---------- */
/* The game cuts a pasted filter silently at rule 200 (in game, 25.11.2026: rule 201 was gone), which drops the Hide and Sell rules at the end. So editing is never blocked; Copy filter code and Share link ask first.
   The only change proposed is a "safe merge": two NEIGHBOURING rules that are the same in every field except one any-of list (a=, b= or rn=) become one rule with both lists. First match wins, so the result decides every item the same way.
   Not merged: All of them, Any N, n with named lines (the lines are counted together), none-of-these lists (nb, nr, na), rules that are off, and lists that would pass the limit (12 lines, 12 bases, 12 reds). The merged copy is exported; the filter on the page is never changed. */
const MERGE_LISTS=["a","b","rn"];
const sameBut=(x,y,key)=>{
  if(!x.on||!y.on||x.extra.length||y.extra.length)return false;
  for(const f of ["type","rarity","level","line","action","colour","quality","count","sound"])if(x[f]!==y[f])return false;
  const rest=r=>JSON.stringify(r.m.filter(p=>p[0]!==key));
  if(rest(x)!==rest(y))return false;
  if(!mlist(x,key).length||!mlist(y,key).length)return false;
  if(["all","an","na","nb","nr"].some(k=>mval(x,k)!==""))return false;
  if(key==="a"&&(+mval(x,"n")>1||mval(x,"all")==="1"))return false;
  return true;
};
export function mergeAdjacent(rules){
  const out=[];let merged=0;
  rules.forEach(r=>{
    const prev=out[out.length-1];
    if(prev){
      for(const key of MERGE_LISTS){
        if(!sameBut(prev,r,key))continue;
        const u=[...new Set(mlist(prev,key).concat(mlist(r,key)))];
        if(u.length>MAXL[key])continue;
        msetList(prev,key,u);merged++;return;
      }
    }
    out.push(JSON.parse(JSON.stringify(r)));
  });
  return {rules:out,merged};
}
/* what Copy / Share must do with these rules: {ok} when it fits, otherwise a merged copy when that fits, otherwise a block. errors = order or guard errors in what would be exported. */
export function exportPlan(rules){
  const n=rules.length,errs=rs=>rulesIssues(rs).filter(x=>x.level==="error");
  if(n<=MAX_RULES)return {ok:true,n,rules,errors:errs(rules),merged:0};
  const m=mergeAdjacent(rules);
  if(m.rules.length<=MAX_RULES)return {ok:false,n,over:n-MAX_RULES,canMerge:true,rules:m.rules,merged:m.merged,after:m.rules.length,errors:errs(m.rules)};
  const plan={ok:false,n,over:n-MAX_RULES,canMerge:false,rules:rules,merged:m.merged,after:m.rules.length,errors:errs(rules)};
  const d=withoutOff(rules);
  if(d)plan.dropOff=Object.assign(d,{errors:errs(d.rules)});
  return plan;
}
/* the second way under the limit, only on a separate choice: a copy without the switched-off rules, merged as well when that alone is not enough. Switched-off rules decide nothing, so every item is decided the same way. null when it does not help. */
function withoutOff(rules){
  const on=rules.filter(r=>r.on),off=rules.length-on.length;
  if(!off||!on.length)return null;
  if(on.length<=MAX_RULES)return {rules:on,off,merged:0};
  const m=mergeAdjacent(on);
  return m.rules.length<=MAX_RULES?{rules:m.rules,off,merged:m.merged}:null;
}
/* a shared filter that is too long for a module: the text to show, or "" when it fits */
export function moduleSaveError(rules){
  return rules.length>MAX_RULES?fill(LIMIT_TEXTS.moduleOver,{n:rules.length,...LIMITS}):"";
}
/* the module entry for a shared filter, or {err}. The rule count is checked first, so a filter over the limit never reaches the module list; the list passed in is not changed. */
export function sharedModuleEntry(list,b,{max,id,t}){
  const moduleRuleCount=b.f.rules.length,over=moduleSaveError(b.f.rules);
  if(over)return {err:over,moduleRuleCount};
  if(list.length>=max)return {err:"You can keep up to "+max+" modules. Delete one first.",moduleRuleCount};
  const name=(b.filterName||("Shared filter"+(b.authorName?" by "+b.authorName:""))).slice(0,36);
  let n=name,k=2;while(list.some(x=>x.name.toLowerCase()===n.toLowerCase()))n=name+" ("+k++ +")";
  const entry={id,name:n,c:encode(b.f),n:b.f.rules.map(r=>r.name||""),t};
  return {name:n,entry,list:[entry,...list],moduleRuleCount};
}
/* Import tab: a note when the pasted code has more rules than the game takes ("" otherwise, also for text that is not a code) */
export function importLimitNote(text){
  let n;try{n=decode(text).filter.rules.length;}catch(e){return "";}
  return n>MAX_RULES?fill(LIMIT_TEXTS.importOver,{n,...LIMITS}):"";
}
/* rules that can never match, as a list of {i, why}. Nothing is removed or changed: the page marks them "never matches" and leaves the decision to the person. */
export function deadRules(rules){
  const out=[];
  rules.forEach((r,i)=>{
    if(!r.on||+mval(r,"rt")>0)return; /* a rune rule matches by its tier, and covers() never holds for it */
    if(r.type===17&&r.rarity!==0){out.push({i,by:-1,why:"never matches: Gems are only handled with Any rarity"});return;}
    const k=(()=>{for(let j=0;j<i;j++)if(covers(rules[j],r))return j;return -1;})();
    if(k>=0){out.push({i,by:k,why:"never matches: rule "+(k+1)+" above already catches everything it would"});return;}
    if(mval(r,"nb")==="1"&&mval(r,"all")==="1"||mval(r,"nr")==="1"&&mval(r,"all")==="1")out.push({i,by:-1,why:"never matches: none-of-these cannot be combined with All of them"});
  });
  return out;
}

/* ---------- auto-split to the per-rule list limits ---------- */
/* Lists that are "any of them" (b, rn, a) can be cut into several rules with the same action: the first matching rule wins, so the result is the same.
   Not split (the cut would change the meaning, so the rule is kept as it is and reported): an=N and all=1 (a rule needs several lines of one list), nb / nr (none of these, the lists are AND-ed),
   and na (not these lines, every line must be absent from the same rule). */
const SPLIT_KEYS=["b","rn","a"];
const KEY_WORD={b:"bases",rn:"reds",a:"named affixes",na:"not-these affixes"};
export function ruleIssues(r){
  const out=[];
  if((mval(r,"nb")==="1"||mval(r,"nr")==="1")&&(mval(r,"all")==="1"||mval(r,"an")!==""))out.push({code:"neg-all",text:"None of these (nb / nr) cannot be combined with All of them or Any N of them."});
  Object.keys(MAXL).forEach(k=>{const n=mlist(r,k).length;if(n>MAXL[k])out.push({code:"limit-"+k,key:k,text:n+" "+KEY_WORD[k]+" in one rule, the limit is "+MAXL[k]+"."});});
  return out;
}
const chunk=(a,n)=>{const o=[];for(let i=0;i<a.length;i+=n)o.push(a.slice(i,i+n));return o;};
const cloneRule=r=>JSON.parse(JSON.stringify(r));
/* returns {rules, notes}: one rule in, one or more rules out (the same rule when nothing is over a limit or the rule cannot be cut) */
export function splitRule(r){
  const notes=[],over=Object.keys(MAXL).filter(k=>mlist(r,k).length>MAXL[k]);
  if(!over.length)return {rules:[r],notes};
  const label=r.name||"A rule";
  const blocked=mval(r,"an")!==""||mval(r,"all")==="1"||mval(r,"nb")==="1"||mval(r,"nr")==="1"||over.includes("na");
  if(blocked){
    notes.push(label+": "+over.map(k=>mlist(r,k).length+" "+KEY_WORD[k]+" (limit "+MAXL[k]+")").join(", ")+" cannot be split without changing what the rule does. Reduce the list or make several rules yourself.");
    return {rules:[r],notes};
  }
  const need=SPLIT_KEYS.reduce((n,k)=>n*Math.max(1,Math.ceil(mlist(r,k).length/MAXL[k])),1);
  if(need>MAX_RULES){notes.push(label+": splitting would need "+need+" rules.");return {rules:[r],notes};}
  let parts=[{}];
  SPLIT_KEYS.forEach(k=>{const l=mlist(r,k);if(l.length<=MAXL[k]){return;}const ch=chunk(l,MAXL[k]);parts=parts.flatMap(p=>ch.map(c=>Object.assign({},p,{[k]:c})));});
  const rules=parts.map((p,i)=>{const c=cloneRule(r);Object.keys(p).forEach(k=>msetList(c,k,p[k]));if(c.name)c.name=(clip(c.name,Math.max(0,NAME_MAX-6))+" "+(i+1)+"/"+parts.length).slice(0,NAME_MAX);if(c.id)c.id=uid();return c;});
  notes.push(label+" was split into "+rules.length+" rules to stay within the list limits.");
  return {rules,notes};
}
export function fitRules(rules){const out=[],notes=[];rules.forEach(r=>{const s=splitRule(r);out.push(...s.rules);notes.push(...s.notes);});
  return out.length>LOAD_RULES?{rules,notes:["Splitting the long lists would need "+out.length+" rules, so they stay as they are."]}:{rules:out,notes};}

/* ---------- Sell + Caution ---------- */
export const CAUTION={
  base:"Sell sells matching items automatically when they land. A broad or misordered rule can sell items, bases or rolls you wanted, and a sold item is gone.",
  normal:"Sell Normal gear: every Normal piece that reaches this rule is sold, including good bases for crafting.",
  magic:"Sell Magic gear: every Magic piece that reaches this rule is sold, including magic items with a good roll.",
  normalmagic:"Sell Normal and Magic gear: every Normal and Magic piece that reaches this rule is sold.",
  custom:"A custom Sell rule sells everything it matches. Put it below your Show and Highlight rules and check it in the Drop Test.",
  gems:"Sell gems: every gem is sold when it lands, also the ones you could still use."};
/* what kind of Sell rule is this? null when the rule does not sell */
export function sellKind(r){
  if(!r||r.action!==4||r.on===0)return null;
  if(r.type===17)return "gems";
  const bare=!r.line&&!r.quality&&!r.count&&!r.level&&!(r.m&&r.m.length);
  if(r.type===0&&bare){if(r.rarity===1)return "normal";if(r.rarity===2)return "magic";if(r.rarity===3)return "normalmagic";}
  return "custom";
}
/* [{kind, rules:n, text}] for a list of rules (empty list = nothing to confirm) */
export function sellCaution(rules){
  const m=new Map();(rules||[]).forEach(r=>{const k=sellKind(r);if(k)m.set(k,(m.get(k)||0)+1);});
  return [...m.entries()].map(([kind,n])=>({kind,rules:n,text:CAUTION[kind]}));
}

/* ---------- pre-insert check ---------- */
export function placeAt(existing,pos,curId){
  if(typeof pos==="number")return Math.max(0,Math.min(existing.length,Math.floor(pos)||0));
  if(pos==="top")return 0;
  if(pos==="after"){const i=existing.findIndex(r=>r.id===curId);if(i>=0)return i+1;}
  return existing.length;
}
export function insertCheck(existing,incoming,pos="end",curId=null){
  const at=placeAt(existing,pos,curId),total=existing.length+incoming.length;
  const combined=existing.slice(0,at).concat(incoming,existing.slice(at));
  const shadowed=[],shadows=[];
  incoming.forEach((r,i)=>{const idx=at+i;for(let k=0;k<idx;k++)if(covers(combined[k],r)){shadowed.push({rule:i,by:k,byNew:k>=at});break;}});
  existing.slice(at).forEach((r,j)=>{for(let k=at;k<at+incoming.length;k++)if(covers(combined[k],r)){shadows.push({rule:at+j,by:k-at});break;}});
  const issues=incoming.flatMap((r,i)=>ruleIssues(r).map(x=>Object.assign({rule:i},x)));
  return {added:incoming.length,total,max:MAX_RULES,over:total>MAX_RULES,at,shadowed,shadows,issues,sell:sellCaution(incoming)};
}

/* ---------- built-in modules ---------- */
const R=(o,more,name)=>{const r=newRule(o);r.name=(name||"").slice(0,NAME_MAX);Object.keys(more||{}).forEach(k=>{if(Array.isArray(more[k]))msetList(r,k,more[k]);else mset(r,k,String(more[k]));});return r;};
const SLOTS=[["chest","Body armour"],["helm","Helms"],["gloves","Gloves"],["boots","Boots"]];
const FAMS=[["plate","Armour"],["leather","Evasion"],["silk","Energy Shield"],["brigandine","Armour + Evasion"],["chain","Armour + Energy Shield"],["ritual","Evasion + Energy Shield"]];
const armIds=(tiers,slots,fams)=>{const o=[];fams.forEach(([f])=>slots.forEach(([s])=>tiers.forEach(t=>{const id=f+"_"+s+"_"+ARM_N[t];if(BASE_BY_ID[id])o.push(id);})));return o;};
const TIER_IDX={t1:[8],t2:[7],t12:[8,7]}; /* ARM_N index: 8 = highest base (item level 82), 7 = next (68) */
const TIER_TXT={t1:"T1 (highest, item level 82)",t2:"T2 (item level 68)",t12:"T1 + T2 (item level 68 and 82)"};
const mods=[];
const add=(m)=>mods.push(m);
[["t1","T1"],["t2","T2"],["t12","T1 + T2"]].forEach(([tk,tn])=>{
  add({id:"arm-"+tk+"-all",name:"Armour bases "+tn+": all slots",cat:"Armour bases",tags:["armour","base tier",tk],desc:"Highlights the "+TIER_TXT[tk]+" armour bases of every slot and defence type. The list is split into several rules when it is longer than "+MAXL.b+" bases.",pos:"top",
    build:()=>[R({action:2,colour:CLR.base},{b:armIds(TIER_IDX[tk],SLOTS,FAMS)},"Armour bases "+tn)]});
});
SLOTS.forEach(([s,sn])=>add({id:"arm-t1-"+s,name:"Armour bases T1: "+sn,cat:"Armour bases",tags:["armour","base tier","t1",s],desc:"Highlights the highest "+sn.toLowerCase()+" bases (item level 82) of all six defence types.",pos:"top",
  build:()=>[R({action:2,colour:CLR.base},{b:armIds([8],[[s]],FAMS)},sn+" bases T1")]}));
FAMS.forEach(([f,fn])=>add({id:"arm-t1-"+f,name:"Armour bases T1: "+fn,cat:"Armour bases",tags:["armour","base tier","t1",f],desc:"Highlights the highest "+fn+" bases (item level 82) of every slot.",pos:"top",
  build:()=>[R({action:2,colour:CLR.base},{b:armIds([8],SLOTS,[[f]])},fn+" bases T1")]}));
FAMS.forEach(([f,fn],i)=>add({id:"def-"+f,name:"Defence type: "+fn,cat:"Defence types",tags:["armour","defence",fn.toLowerCase()],desc:"Highlights Rare armour with the defence type "+fn+" (Defence type filter, value "+(({plate:1,leather:2,silk:3,brigandine:4,chain:5,ritual:6})[f])+").",pos:"top",
  build:()=>[R({type:2,rarity:4,action:2,colour:CLR.pick},{d:({plate:1,leather:2,silk:3,brigandine:4,chain:5,ritual:6})[f]},fn+" armour")]}));
/* "Any gear" does not catch Idols in the game, so every reds module carries a second rule for red Idols */
const chaseReds=(head,more,name)=>[R(head,more,name),R({...head,type:14},more,name+" (Idols)")];
const CHASE_NEW=["u200_shard_of_the_fourth_spark"];
add({id:"chase-beam",name:"Chase reds: beam",cat:"Chase",tags:["chase","red","beam"],desc:"Every Chase red gets the beam and a red colour. Uses the game's Chase flag, so new Chase reds are covered without a list.",pos:"top",
  build:()=>chaseReds({rarity:5,action:3,colour:CLR.unique,sound:1},{r:2},"Chase reds")});
add({id:"chase-gold",name:"Chase reds: white beam + chime",cat:"Chase",tags:["chase","red","beam","sound"],desc:"Chase reds with a white beam and the Chime sound.",pos:"top",
  build:()=>chaseReds({rarity:5,action:3,colour:CLR.core,sound:1},{r:2},"Chase reds white")});
add({id:"chase-p87",name:"Chase reds: Fourth Spark",cat:"Chase",tags:["chase","red","new chase","shard of the fourth spark"],desc:"Shard of the Fourth Spark, named in the rule, with a red beam and the Jewel sound.",pos:"top",
  build:()=>chaseReds({rarity:5,action:3,colour:CLR.unique,sound:3},{rn:CHASE_NEW.filter(id=>REDN[id])},"Newer chase reds")});
add({id:"red-all",name:"All reds: highlight",cat:"Chase",tags:["red","highlight"],desc:"Highlights every red (named unique) that is not Chase. Put it below the Chase module.",pos:"end",
  build:()=>chaseReds({rarity:5,action:2,colour:CLR.unique},{r:1},"Reds")});
const SPELL=["spell_inc","cast_speed","skill_level_spell"];
const ATKFLAT=["fire_added_local","cold_added_local","lightning_added_local","attack_added_fire","attack_added_cold","attack_added_lightning"];
add({id:"caster-hide-attack",name:"Caster: hide attack flat damage",cat:"Caster & affixes",tags:["caster","spell","affix control","hide"],pos:"top",
  desc:"First rule keeps and highlights Rare gear with a spell affix (Spell damage, Cast speed, Skill levels, Fire, Cold and Lightning Damage to Spells). The second rule hides the Rare gear that is left and has an attack flat damage affix (Adds X to Y Fire, Cold, Lightning Damage, Adds Fire / Cold / Lightning Attack Damage). Order matters: keep the pair together, highlight first.",
  build:()=>[R({rarity:4,action:2,colour:CLR.pick},{a:SPELL},"Caster: keep spell affixes"),R({rarity:4,action:0},{a:ATKFLAT},"Caster: hide attack flat")]});
[["cold","Cold","cold_dmg_inc","","chill_effect",""],["fire","Fire","fire_dmg_inc","","fire_pen95_1h",""],["lightning","Lightning","lightning_dmg_inc","","shock_chance","shock_effect"]].forEach(([k,n,inc,sp,x1,x2])=>
  add({id:"caster-"+k,name:"Caster "+n+": highlight",cat:"Caster & affixes",tags:["caster","spell",k,"elemental"],pos:"top",desc:"Highlights Rare gear with "+n+" damage affixes and the shared spell affixes.",
    build:()=>[R({rarity:4,action:2,colour:CLR.pick},{a:[inc,sp,"spell_inc","cast_speed","skill_level_spell",x1,x2].filter(Boolean)},"Caster "+n)]}));
add({id:"focus-t1-prefix",name:"Focus: two T1 prefixes",cat:"Caster & affixes",tags:["prefix","tier","affix control"],pos:"top",desc:"Highlights Rare gear with at least two prefix affixes at T1 (Tier T1, Count affixes of type Prefix, Affixes 2+).",
  build:()=>[R({rarity:4,action:2,colour:CLR.top},{t:1,k:1,n:2},"Two T1 prefixes")]});
add({id:"focus-t1-suffix",name:"Focus: two T1 suffixes",cat:"Caster & affixes",tags:["suffix","tier","affix control"],pos:"top",desc:"Highlights Rare gear with at least two suffix affixes at T1.",
  build:()=>[R({rarity:4,action:2,colour:CLR.top},{t:1,k:2,n:2},"Two T1 suffixes")]});
add({id:"focus-high-tier",name:"Focus: three affixes T1-T2",cat:"Caster & affixes",tags:["tier","high tier","affix control"],pos:"top",desc:"Highlights Rare gear with at least three affixes at T1 or T2 and adds the beam.",
  build:()=>[R({rarity:4,action:3,colour:CLR.top},{t:2,n:3},"Three affixes T1-T2")]});
add({id:"bow-lines",name:"Bow & quiver: attack affixes",cat:"Caster & affixes",tags:["bow","quiver","attack"],pos:"top",desc:"Highlights Rare bows and Rare quivers with attack speed, crit or physical affixes.",
  build:()=>[R({type:18,rarity:4,action:2,colour:CLR.pick},{a:["attack_speed","crit_global","crit_multi","phys_inc_local","phys_added_local","attack_added_phys"]},"Bow affixes"),R({type:34,rarity:4,action:2,colour:CLR.pick},{a:["attack_speed","crit_global","crit_multi","phys_added_local","attack_added_phys","attack_added_lightning"]},"Quiver affixes")]});
add({id:"melee-lines",name:"Melee weapons: attack affixes",cat:"Caster & affixes",tags:["melee","weapon","attack"],pos:"top",desc:"Highlights Rare weapons with physical, attack speed or crit affixes.",
  build:()=>[R({type:1,rarity:4,action:2,colour:CLR.pick},{a:["phys_inc_local","phys_added_local","attack_speed","crit_global","crit_multi","attack_added_phys"]},"Melee affixes")]});
add({id:"runes-dwarven-hl",name:"Dwarven Runes: highlight",cat:"Runes & quivers",tags:["dwarven rune","rune"],pos:"top",desc:"Highlights every Dwarven Rune.",build:()=>[R({type:33,action:2,colour:CLR.base},{},"Dwarven Runes")]});
add({id:"runes-dwarven-beam",name:"Dwarven Runes: beam",cat:"Runes & quivers",tags:["dwarven rune","rune","beam"],pos:"top",desc:"Dwarven Runes with the beam and the Soft sound.",build:()=>[R({type:33,action:3,colour:CLR.base,sound:2},{},"Dwarven Runes beam")]});
add({id:"quiver-rare",name:"Quivers: highlight Rare",cat:"Runes & quivers",tags:["quiver"],pos:"top",desc:"Highlights Rare quivers.",build:()=>[R({type:34,rarity:4,action:2,colour:CLR.pick},{},"Rare quivers")]});
add({id:"quiver-hide-nm",name:"Quivers: hide Normal and Magic",cat:"Runes & quivers",tags:["quiver","hide"],pos:"end",desc:"Hides Normal and Magic quivers. Put it below the quiver highlights.",build:()=>[R({type:34,rarity:3,action:0},{},"Hide weak quivers")]});
add({id:"gems-hide",name:"Gems: hide all",cat:"Gems",tags:["gem","hide"],pos:"end",desc:"Hides every gem (Type Gems, Rarity Any). The game only allows Gems rules with Rarity Any and no other condition.",build:()=>[R({type:17,action:0},{},"Hide gems")]});
add({id:"gems-sell",name:"Gems: sell all",cat:"Gems",tags:["gem","sell"],pos:"end",desc:"Sells every gem when it lands. Caution: a sold gem is gone.",build:()=>[R({type:17,action:4},{},"Sell gems")]});
/* Ashen bases (ash_*): any rarity, same colour as the Easy Mode block. Gnome-made (Rare only) is not part of these modules. The list is cut to MAXL.b bases per rule by fitRules. */
const ashRules=(action,sound)=>{const n=Math.ceil(GA_ASH.length/MAXL.b),o=[];for(let i=0;i<GA_ASH.length;i+=MAXL.b)o.push(R(Object.assign({type:0,rarity:0,action,colour:GA_COLOUR},sound?{sound}:{}),{b:GA_ASH.slice(i,i+MAXL.b)},"Ashen bases "+(i/MAXL.b+1)+"/"+n));return o;};
add({id:"ashen-hl",name:"Ashen bases: highlight",cat:"Ashen bases",tags:["ashen","ash","base","highlight"],pos:"top",desc:"Highlights every Ashen base at any rarity (Normal, Magic, Rare). Gnome-made bases are not included. Put it below your tier and affix highlights and above every Hide.",build:()=>ashRules(2)});
add({id:"ashen-beam",name:"Ashen bases: beam",cat:"Ashen bases",tags:["ashen","ash","base","beam"],pos:"top",desc:"Every Ashen base at any rarity with the beam and the Soft sound. Gnome-made bases are not included.",build:()=>ashRules(3,2)});
const KEEP=()=>[R({type:13,action:3,colour:CLR.core},{},"Core-touched"),R({type:4,rarity:1,action:1},{},"Rune bases")];
add({id:"trash-normal",name:"Cleanup: hide Normal gear",cat:"Cleanup",tags:["trash","hide","normal","strictness"],pos:"end",desc:"Light cleanup. Keeps Core-touched and Rune bases visible, then hides Normal gear. Currency, runes, gold, flasks and uniques are never hidden by the game.",build:()=>[...KEEP(),R({type:0,rarity:1,action:0},{},"Hide Normal gear")]});
add({id:"trash-nm",name:"Cleanup: hide Normal and Magic gear",cat:"Cleanup",tags:["trash","hide","magic","normal","strictness"],pos:"end",desc:"Keeps Core-touched and Rune bases, then hides Normal and Magic gear.",build:()=>[...KEEP(),R({type:0,rarity:3,action:0},{},"Hide Normal and Magic gear")]});
add({id:"trash-leveling",name:"Cleanup: leveling (below level 40)",cat:"Cleanup",tags:["trash","leveling","hide"],pos:"end",desc:"Hides Normal and Magic gear that dropped below item level 40, so early gear stays visible while you level.",build:()=>[...KEEP(),R({type:0,rarity:3,level:2,action:0},{},"Hide weak low-level gear")]});
add({id:"trash-mid",name:"Cleanup: mapping (hide Rare below 60)",cat:"Cleanup",tags:["trash","midgame","hide","rare"],pos:"end",desc:"Hides Normal and Magic gear and Rare gear below item level 60.",build:()=>[...KEEP(),R({type:0,rarity:3,action:0},{},"Hide Normal and Magic gear"),R({type:0,rarity:4,level:3,action:0},{},"Hide Rare below 60")]});
add({id:"trash-endgame",name:"Cleanup: endgame (hide Rare below 75)",cat:"Cleanup",tags:["trash","endgame","strict","hide","rare"],pos:"end",desc:"Hides Normal and Magic gear and Rare gear below item level 75. Strict: check the Drop Test first.",build:()=>[...KEEP(),R({type:0,rarity:3,action:0},{},"Hide Normal and Magic gear"),R({type:0,rarity:4,level:4,action:0},{},"Hide Rare below 75")]});
export const BUILTIN=mods.map(m=>Object.assign({builtin:true},m));
export const builtinRules=m=>{const r=fitRules(m.build());r.rules.forEach(x=>{x.id=uid();});return r;};
export const moduleCode=rules=>encode({preset:"-1",rules});

/* ---------- module cards: the built-in modules grouped into one card each, with choices ----------
   A card only picks which built-in rules to take; armour and caster choices that have no built-in module are generated the same way. */
export const CARD_GROUPS=["Chase & reds","Bases","Affixes","Runes, quivers, gems","Cleanup"];
const bi=id=>mods.find(m=>m.id===id);
const pick=(id,o)=>({rules:bi(id).build(),pos:bi(id).pos,...o});
const L=(text,rule,kind)=>({text,colour:rule.colour,kind:kind||["hide","show","hl","beam","sell","hide"][rule.action]||"show"});
const cards=[];
const card=c=>cards.push(Object.assign({opts:[]},c));
card({id:"chase",group:"Chase & reds",name:"Chase reds",desc:"The rarest uniques get a beam, so you never miss one.",opts:[["Look",["Red beam","White beam + chime","Only Fourth Spark"]]],
  build:o=>pick(["chase-beam","chase-gold","chase-p87"][o[0]]),prev:(o,r)=>[L("Chase unique",r[0])]});
card({id:"reds",group:"Chase & reds",name:"All other reds",desc:"Highlights every red that is not Chase. Lands below your other highlights.",build:()=>pick("red-all"),prev:(o,r)=>[L("Named unique",r[0])]});
const AT=["t1","t2","t12"],TN=["T1","T2","T1 + T2"];
/* a multi choice: 0 = All, a number = one entry, an array = several (1-based positions in list) */
const chosen=(v,list)=>{const l=[v].flat().filter(Boolean).sort((a,b)=>a-b);return l.length?l.map(j=>list[j-1]):list;};
const basePrev=(o,r)=>mlist(r[0],"b").slice(0,2).map(id=>L(BASE_BY_ID[id].name,r[0]));
const baseRule=(ids,name)=>({rules:[R({action:2,colour:CLR.base},{b:ids},name)],pos:"top"});
const armPick=o=>{
  const tk=AT[o[0]],slots=chosen(o[1],SLOTS),fams=chosen(o[2],FAMS);
  const s=slots.length===1?slots[0]:null,f=fams.length===1?fams[0]:null;
  const id=slots===SLOTS&&fams===FAMS?"arm-"+tk+"-all":tk==="t1"&&s&&fams===FAMS?"arm-t1-"+s[0]:tk==="t1"&&f&&slots===SLOTS?"arm-t1-"+f[0]:"";
  if(id)return pick(id);
  const nm=[fams===FAMS?"":fams.map(x=>x[1]).join(", "),slots===SLOTS?"Armour":slots.map(x=>x[1]).join(", "),"bases",TN[o[0]]].filter(Boolean).join(" ");
  return baseRule(armIds(TIER_IDX[tk],slots,fams),nm);
};
card({id:"arm",group:"Bases",name:"Best armour bases",desc:"Highlights the highest armour bases, for the slots and defence types you pick.",
  opts:[["Base tier",TN],["Slot",["All",...SLOTS.map(x=>x[1])],true],["Defence",["All",...FAMS.slice(0,3).map(x=>x[1]),"Armour/Evasion hybrid","Armour/Energy Shield hybrid","Evasion/Energy Shield hybrid"],true]],
  build:armPick,prev:basePrev});
/* Other bases: T1 is the highest item level of a type, T2 the next one. Shields count per defence type, as armour does. */
const topIds=(keys,tiers)=>keys.flatMap(([k])=>{
  const groups={};BASES.filter(b=>(b.sub||b.kind)===k).forEach(b=>{const g=k==="shield"?b.tags[b.tags.length-1]:"";(groups[g]=groups[g]||[]).push(b);});
  return Object.values(groups).flatMap(l=>{const lv=[...new Set(l.map(b=>b.lvl))].sort((a,b)=>b-a);return l.filter(b=>tiers.some(t=>b.lvl===lv[t])).map(b=>b.id);});
});
/** @type {[string,string,string,string,string[][]][]} */
const BASE_CARDS=[
  ["weapon","Best weapon bases","Highlights the highest weapon bases, for the weapon types you pick.","Weapon type",
    [["bow","Bows"],["claw","Claws"],["dagger","Daggers"],["dual","Dual blades"],["fist","Fist weapons"],["axe2h","Great axes"],["mace2h","Great maces"],["sword2h","Greatswords & spears"],["macesh","Mace & shield"],["axe1h","One-hand axes"],["mace1h","One-hand maces"],["sword1h","One-hand swords"],["scythe","Scythes"],["staff","Staves"],["wand","Wands"]]],
  ["offhand","Best off-hand bases","Highlights the highest shield, tome and quiver bases.","Off-hand",[["quiver","Quivers"],["shield","Shields"],["tome","Tomes"]]],
  ["jewel","Best jewellery bases","Highlights the ring, amulet and belt bases with the highest item level.","Jewellery",[["amulet","Amulets"],["belt","Belts"],["ring","Rings"]]]
];
BASE_CARDS.forEach(([id,name,desc,label,types])=>card({id,group:"Bases",name,desc,
  opts:[["Base tier",TN],[label,["All",...types.map(x=>x[1])],true]],
  build:o=>{const t=chosen(o[1],types);return baseRule(topIds(t,[[0],[1],[0,1]][o[0]]),(t===types?name.replace("Best ",""):t.map(x=>x[1]).join(", ")+" bases")+" "+TN[o[0]]);},
  prev:basePrev}));
card({id:"def",group:"Bases",name:"One defence type",desc:"Highlights Rare armour of one defence type.",opts:[["Defence",FAMS.map(x=>x[1])]],
  build:o=>pick("def-"+FAMS[o[0]][0]),prev:(o,r)=>[L("Rare piece: "+FAMS[o[0]][1],r[0])]});
card({id:"ashen",group:"Bases",name:"Ashen bases",desc:"Keeps every Ashen base visible, at any rarity.",opts:[["Look",["Highlight","Beam + sound"]]],
  build:o=>pick(["ashen-hl","ashen-beam"][o[0]]),prev:(o,r)=>[L("Ashen base",r[0])]});
card({id:"caster",group:"Affixes",name:"Caster gear",desc:"Highlights Rare gear with spell affixes.",opts:[["Element",["All spells","Fire","Cold","Lightning"]],["Flat attack damage",["Keep","Hide"]]],
  build:o=>{const pair=bi("caster-hide-attack").build(),el=o[0]?pick(["caster-fire","caster-cold","caster-lightning"][o[0]-1]).rules:[pair[0]];return {rules:o[1]?[...el,pair[1]]:el,pos:"top",split:!!o[1]};},
  prev:(o,r)=>[L(["Rare Ruby Ring","Rare Ember Wand","Rare Hoarfrost Staff","Rare Storm Amulet"][o[0]],r[0]),...(r[1]?[L("Rare attack ring",r[1])]:[])]});
card({id:"tier",group:"Affixes",name:"Top tier rolls",desc:"Highlights Rare gear with several high affixes.",opts:[["Wanted",["Two T1 prefixes","Two T1 suffixes","Three T1-T2"]]],
  build:o=>pick(["focus-t1-prefix","focus-t1-suffix","focus-high-tier"][o[0]]),prev:(o,r)=>[L("Rare Ruby Ring",r[0])]});
card({id:"attack",group:"Affixes",name:"Attack weapons",desc:"Highlights Rare weapons with attack affixes.",opts:[["Weapon",["Melee","Bow & quiver"]]],
  build:o=>pick(["melee-lines","bow-lines"][o[0]]),prev:(o,r)=>o[0]?[L("Rare Gravewind Bow",r[0]),L("Rare Quiver",r[1])]:[L("Rare Cinder Greatsword",r[0])]});
card({id:"runes",group:"Runes, quivers, gems",name:"Dwarven Runes",desc:"Highlights every Dwarven Rune.",opts:[["Look",["Highlight","Beam + sound"]]],
  build:o=>pick(["runes-dwarven-hl","runes-dwarven-beam"][o[0]]),prev:(o,r)=>[L("Dwarven Rune",r[0])]});
card({id:"quivers",group:"Runes, quivers, gems",name:"Quivers",desc:"Shows Rare quivers, hides weak ones, or both.",opts:[["Do",["Highlight Rare","Highlight Rare, hide Normal and Magic","Only hide Normal and Magic"]]],
  build:o=>o[0]===0?pick("quiver-rare"):o[0]===2?pick("quiver-hide-nm"):{rules:[...bi("quiver-rare").build(),...bi("quiver-hide-nm").build()]},
  prev:(o,r)=>r.map(x=>L(x.action?"Rare Quiver":"Magic Quiver",x))});
card({id:"gems",group:"Runes, quivers, gems",name:"Gems",desc:"Hides or sells every gem.",opts:[["Gems",["Hide","Sell"]]],
  build:o=>pick(["gems-hide","gems-sell"][o[0]]),prev:(o,r)=>[L("Gem",r[0])]});
card({id:"cleanup",group:"Cleanup",name:"Hide weak gear",desc:"One card for every strictness. Core-touched and Rune bases stay visible.",opts:[["How strict",["Normal","Normal + Magic","Leveling","Mapping","Endgame"]]],
  build:o=>pick(["trash-normal","trash-nm","trash-leveling","trash-mid","trash-endgame"][o[0]]),
  prev:(o,r)=>[L("Normal Ring",r[2]),...(o[0]?[L("Magic Bow",r[2])]:[]),...(o[0]>2?[L(o[0]>3?"Rare, level 74":"Rare, level 59",r[r.length-1])]:[])]});
export const CARDS=cards;
/* the rules of a card with the chosen options o (one index per option), split to the list limits; pos is where the module wants to sit */
export function cardModule(c,o){
  const b=c.build(o),f=fitRules(b.rules);f.rules.forEach(r=>{r.id=uid();});
  const label=c.opts.map(([,v],i)=>[o[i]].flat().map(j=>v[j]).join(", ")).join(", ");
  return {name:c.name+(label?": "+label:""),rules:f.rules,notes:f.notes,pos:b.pos,split:b.split};
}
export const cardPreview=(c,o)=>c.prev(o,c.build(o).rules);
/* where a module goes without asking: hide-only at the end; "top" modules first; "end" modules that hide at the end;
   everything else (highlights that belong under others, own modules with hides) right above the first Hide or Sell of the filter. */
export function autoAt(existing,rules,pos){
  const hides=r=>r.action===0||r.action===4;
  if(rules.every(hides))return existing.length;
  if(pos==="top"||(!pos&&!rules.some(hides)))return 0;
  if(pos==="end"&&rules.some(hides))return existing.length;
  const i=existing.findIndex(r=>r.on&&hides(r));
  return i<0?existing.length:i;
}

/* ---------- search over modules (built-in and custom) ---------- */
const TXT=(k,v)=>{const o=(T[k]||[]).find(x=>x[0]===v);return o?o[1]:"";};
export function rulesText(rules){
  const o=[];(rules||[]).forEach(r=>{
    o.push(r.name||"",TXT("type",r.type),TXT("rarity",r.rarity),TXT("action",r.action));
    mlist(r,"b").forEach(id=>o.push(id,BASEN[id]||""));mlist(r,"rn").forEach(id=>o.push(id,REDN[id]||""));mlist(r,"a").forEach(id=>o.push(id,LINEN[id]||""));mlist(r,"na").forEach(id=>o.push(id,LINEN[id]||""));
    if(r.line)o.push(TXT("line",r.line));});
  return o.join(" ");
}
const cache=new Map();
export function moduleRules(m){
  if(m.builtin){if(!cache.has(m.id))cache.set(m.id,builtinRules(m).rules);return cache.get(m.id);}
  try{const rs=decode(m.c).filter.rules.map((r,i)=>{if(m.n&&m.n[i])r.name=clip(m.n[i],NAME_MAX);return r;});fixOldIds(rs);return rs;}catch(e){return [];}
}
export function moduleHay(m){
  const names=(m.n||[]).join(" ");
  return [m.name,m.desc,m.cat,(m.tags||[]).join(" "),names,rulesText(moduleRules(m))].join(" ").toLowerCase();
}
export function filterModules(list,query,cat,tag){
  const q=String(query||"").toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter(m=>(!cat||m.cat===cat)&&(!tag||(m.tags||[]).includes(tag))&&q.every(w=>moduleHay(m).includes(w)));
}

/* ---------- custom modules ---------- */
/* own modules kept in this browser: MODULE_MAX in config.js (old name CUSTOM_MAX stays exported) */
export {CUSTOM_MAX};
/* optional free tags of a custom module: up to 8, lower case, 20 characters each */
export function cleanTags(v){
  const a=Array.isArray(v)?v:typeof v==="string"?v.split(","):[];
  return [...new Set(a.map(t=>typeof t!=="string"?"":t.trim().toLowerCase().slice(0,20)).filter(Boolean))].slice(0,8);
}
export function cleanModule(x){
  if(!x||typeof x.id!=="string"||typeof x.name!=="string"||typeof x.c!=="string")return null;
  const o={id:x.id,name:clip(x.name,40),c:x.c,n:Array.isArray(x.n)?x.n.map(v=>typeof v==="string"?clip(v,NAME_MAX):""):[],t:Number.isFinite(x.t)?x.t:0};
  if(typeof x.desc==="string"&&x.desc)o.desc=x.desc.slice(0,200);
  if(typeof x.cat==="string"&&x.cat)o.cat=x.cat.slice(0,30);
  const tg=cleanTags(x.tags);if(tg.length)o.tags=tg;
  return o;
}
export function uniqueName(list,base){
  const has=n=>list.some(x=>x.name.toLowerCase()===n.toLowerCase());
  let n=clip(base,40),i=2;while(has(n)){const suf=" "+i++;n=clip(base,40-suf.length)+suf;}return n;
}
export function duplicateModule(list,id){
  const x=list.find(y=>y.id===id);if(!x)return {err:"Module not found."};
  if(list.length>=CUSTOM_MAX)return {err:"You can keep up to "+CUSTOM_MAX+" modules. Delete one first."};
  const c=cleanModule(Object.assign({},x,{id:"m"+Date.now().toString(36)+uid().slice(0,3),name:uniqueName(list,x.name+" copy"),t:Date.now()}));
  return {list:[c].concat(list),module:c};
}
/* share file: names live here and in storage, never in the in-game code */
export const SHARE_TAG="oathfilter-module";
export const moduleToShare=x=>JSON.stringify({[SHARE_TAG]:1,name:x.name,desc:x.desc||"",cat:x.cat||"",tags:x.tags||[],c:x.c,n:x.n||[]});
export function moduleFromShare(text){
  let o;try{o=JSON.parse(String(text).trim());}catch(e){return {err:"This is not a module file."};}
  if(!o||o[SHARE_TAG]!==1||typeof o.c!=="string"||typeof o.name!=="string")return {err:"This is not a module file."};
  let d;try{d=decode(o.c);}catch(e){return {err:"The module code could not be read."};}
  if(!d.filter.rules.length)return {err:"The module has no rules."};
  return {module:cleanModule({id:"m"+Date.now().toString(36)+uid().slice(0,3),name:o.name,desc:o.desc,cat:o.cat,tags:o.tags,c:o.c,n:o.n,t:Date.now()}),rules:d.filter.rules.length};
}
