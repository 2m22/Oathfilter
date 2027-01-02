/* Rule check, second pass: try it instead of proving it. Builds example drops from the Show rules themselves (the items each one asks for), runs them through matches() and looks at which rule decides.
   An example found is a real hit under the page's model; finding none proves nothing. Pure logic, no DOM, no random numbers. */
import {BASES,LINEMAP,LEVEL,RAR,matcher,mlist,mrng,mval,typeMatch,LINEN} from "./filter-engine.js";

const HIDE=new Set([0,4,5]);
const PER_RULE=8;   /* bases tried per rule */
const POOL=6000;    /* about this many examples in all, shared by the Show rules, so a full filter stays quick */
const TRIES=300000; /* items built at most, shared by the Show rules: a filter from a link can ask for many millions, and the page would hang */
const LONG=100;     /* rules with longer lists are left out of the examples (the game takes 12 entries) */
const CACHE=new Map();
const spread=(a,n)=>a.length<=n?a:Array.from({length:n},(_,i)=>a[Math.floor(i*a.length/n)]);

/* what the Hide / Sell rules ask for: a Show rule's examples are also tried with these, so the two can meet */
function wishes(rules){
  const w={flags:[],levels:[],bases:[],lines:[]},seen=new Set();
  for(const r of rules){if(!HIDE.has(r.action)&&r.action!==3)continue;
    const a=HIDE.has(r.action)?mlist(r,"a"):[];
    if(a.length){const k=mval(r,"all")==="1"?Math.min(6,a.length):Math.min(6,Math.max(1,+mval(r,"n")||0,+mval(r,"an")||0)),key=k+":"+a.join();
      if(!seen.has(key)&&seen.size<8){seen.add(key);w.lines.push([a,k]);}}
    const f=r.type===16?"truesworn":r.type===13?"core":r.type===4?"runebase":r.type===15||mval(r,"s")?"sockets":"";
    if(f&&!w.flags.includes(f))w.flags.push(f);
    const[il,ih]=mrng(r,"i"),lv=LEVEL[r.level]||LEVEL[0];
    [lv[0],lv[1],il,ih].forEach(l=>{if(l>1&&l<100&&!w.levels.includes(l))w.levels.push(l);});
    if(mval(r,"nb")!=="1")mlist(r,"b").forEach(b=>{if(!w.bases.includes(b))w.bases.push(b);});
  }
  w.flags.sort();w.levels.sort((a,b)=>a-b);w.bases.sort();
  return w;
}

function examples(r,make,lines,w,tries){
  /** @type {any[] & {cut?:number}} */const out=[];const hit=matcher(r);let left=tries;
  if(r.type===17)return out; /* gems: no base to build from */
  const named=mlist(r,"a"),bl=mlist(r,"b"),nb=mval(r,"nb")==="1",rn=mlist(r,"rn");
  if(rn.length&&mval(r,"nr")!=="1")return out; /* named reds are uniques: never hidden */
  let bases=BASES.filter(b=>bl.length?(nb?!bl.includes(b.id):bl.includes(b.id)):true);
  if(r.type===13)bases=bases.filter(b=>typeMatch(13,{kind:b.kind,core:true}));
  else if(![4,15,16].includes(r.type))bases=bases.filter(b=>typeMatch(r.type,b));
  if(!r.type)bases=bases.filter(b=>b.kind!=="idol"&&b.kind!=="rune");
  const[il,ih]=mrng(r,"i"),[ql]=mrng(r,"q"),lv=LEVEL[r.level]||LEVEL[0];
  const lo=Math.max(1,lv[0],il||1,ql?Math.ceil(ql/.8):1),hi=Math.min(100,lv[1],ih||100);
  if(lo>hi)return out;
  const t=+mval(r,"t")||0,need=Math.max(+mval(r,"n")||0,+mval(r,"an")||0,r.line||r.quality||r.count?r.count+1:0,t?1:0);
  const tier=t===6?0:t||1,sock=+mval(r,"s")||(r.type===15?4:0);
  const levels=[...new Set([lo,...w.levels.filter(l=>l>lo&&l<hi),hi])];
  for(const b of new Set([...spread(bases,PER_RULE),...spread(bases.filter(b=>w.bases.includes(b.id)),PER_RULE)])){
    const avail=lines(b.id),has=named.map(id=>avail.find(a=>a.label===LINEN[id])).filter(Boolean);
    /* the line sets to try: none, the named ones (all, or just enough), lines of the wanted group, lines no rule excludes */
    const banned=new Set(mlist(r,"na").map(id=>LINEN[id])),free=avail.filter(a=>!banned.has(a.label));
    const sets=[];
    const grp=free.filter(a=>!r.line||(LINEMAP[a.group]||[]).includes(r.line));
    if(has.length){sets.push(has.slice(0,6));const k=Math.max(1,need);if(has.length>k)sets.push(has.slice(-k));}
    else if(need)sets.push(grp.slice(0,need),grp.slice(-need));
    else{sets.push([]);if(free.length)sets.push(free.slice(0,2),free.slice(-2));}
    /* the same items once more with the lines a Hide asks for, so the two can meet */
    const plain=sets.slice();
    for(const [ids,k] of w.lines){
      const want=ids.map(id=>free.find(a=>a.label===LINEN[id])).filter(Boolean).slice(0,k);
      if(want.length<k)continue;
      for(const s of plain)sets.push([...want,...s.filter(a=>!want.includes(a))].slice(0,6));
    }
    for(const rar of (RAR[r.rarity]||"")){
      if(rar==="U")continue; /* uniques are never hidden */
      for(const set of (rar==="N"?[[]]:sets))for(const lvl of levels)for(const f of ["",...w.flags]){
        if(--left<0){out.cut=tries;return out;}
        const it=make({base:b.id,rar,lvl,lines:set.map(a=>({id:a.id,tier})),sockets:f==="sockets"?Math.max(4,sock):sock,truesworn:r.type===16||f==="truesworn",core:r.type===13||f==="core",runebase:r.type===4||f==="runebase"});
        if(it&&hit(it))out.push(it);
      }
    }
  }
  return out;
}

/* every example drop of these rules, each with the positions (in the given order) of the rules that match it */
export function probeDrops(rules,make,lines){
  const on=rules.filter(r=>r.on&&["a","b","rn","na"].every(k=>mlist(r,k).length<=LONG)),items=[],w=wishes(on),wk=JSON.stringify(w);
  /* only a Show rule's examples can be "taken", so only they are built */
  const shows=on.filter(r=>!HIDE.has(r.action)),each=Math.max(1,Math.floor(POOL/(shows.length||1))),tries=Math.floor(TRIES/(shows.length||1));
  for(const r of shows){
    const k=wk+JSON.stringify([r.type,r.rarity,r.level,r.line,r.quality,r.count,r.m||[]]);
    let ex=CACHE.get(k);
    if(!ex||ex.cut&&ex.cut!==tries){ex=examples(r,make,lines,w,tries);if(CACHE.size>2000)CACHE.clear();CACHE.set(k,ex);}
    items.push(...spread(ex,each));
  }
  const tests=on.map(matcher);
  return items.map(it=>({it,m:on.filter((r,i)=>tests[i](it))}));
}
/* for an order of those rules: which Hide / Sell rule takes drops away from which Show rule below it.
   Returns [{h, s, it}] (rule objects and one example drop), at most one entry per pair. */
export function takenDrops(rules,drops){
  const pos=new Map(rules.map((r,i)=>[r,i])),seen=new Map();
  for(const d of drops){
    let first=null,show=null;
    for(const r of d.m){const i=pos.get(r);if(i===undefined)continue;
      if(!first||i<pos.get(first))first=r;
      if(!HIDE.has(r.action)&&(!show||i<pos.get(show)))show=r;}
    if(!first||!show||!HIDE.has(first.action))continue;
    let m=seen.get(first);if(!m)seen.set(first,m=new Map());
    const old=m.get(show);if(!old||d.it.lvl>old.lvl)m.set(show,d.it);
  }
  const out=[];
  seen.forEach((m,h)=>m.forEach((it,s)=>out.push({h,s,it})));
  return out;
}
const short=t=>t.replace(/^(\+?X%? to|X% increased|\+X)\s+/i,"").replace(/ \([^()]*\)/g,"");
export const dropLabel=it=>it.name+", item level "+it.lvl+(it.mods.length?" with "+it.mods.slice(0,2).map(m=>short(m.lineLabel)).join(" and "):"");
