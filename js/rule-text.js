/* A rule in words: summary, badges, conditions, lists. Pure text from a rule, no page access. */
import {ruleLists} from "./ergo.js";
import {ALPHA,BASED,BASEN,LINED,LINEN,REDD,REDN,encode,hasRaw,mlist,mrng,mval,nameOf,rngText} from "./filter-engine.js";
import {esc} from "./texts.js";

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
function badges(r){
  const b=[];if(r.type)b.push(["cls",nameOf("type",r.type)]);if(r.rarity)b.push(["rar",nameOf("rarity",r.rarity)]);if(r.level)b.push(["lvl","Level "+nameOf("level",r.level).toLowerCase()]);
  if(r.line||r.quality||r.count){const n=r.count+1;b.push(["afx",n+"+ "+(r.line?nameOf("line",r.line)+" ":"")+(n>1?"affixes":"affix")+(r.quality?" · "+nameOf("quality",r.quality).toLowerCase():"")]);}
  moreParts(r,"many").forEach(x=>b.push(["more",x])); /* longer lists are named in their own line, see rowLists */
  if(!b.length&&!ruleLists(r).length)b.push(["any",ALL_GEAR]);
  if((r.extra&&r.extra.length)||hasRaw(r))b.push(["more","Unknown fields (ignored in Drop Tester)"]);
  return b.map(x=>`<span class="b ${x[0]}">${esc(x[1])}</span>`).join("");
}
const isGone=r=>r.action===0||r.action===4||r.action===5;
/* the names in a rule's lists: search text and the line under the rule name */
const LIST_EN={a:LINEN,na:LINEN,b:BASEN,rn:REDN};
const listNames=l=>{const N=l.k==="b"?BASED:l.k==="rn"?REDD:LINED;return l.ids.map(id=>String(N[id]||id));};
function tipList(r,k,N){const seen=new Set(),out=[];mlist(r,k).forEach(id=>{const t=String(N[id]||id);if(!seen.has(t)){seen.add(t);out.push(t);}});return out.sort((x,y)=>ALPHA([0,x],[0,y]));}
function condParts(r){
  const p=[];
  if(r.type)p.push(nameOf("type",r.type));
  if(r.rarity)p.push(nameOf("rarity",r.rarity));
  if(r.level)p.push("Level "+nameOf("level",r.level).toLowerCase());
  if(r.line||r.quality||r.count){const n=r.count+1;p.push(n+"+ "+(r.line?nameOf("line",r.line)+" ":"")+(n>1?"affixes":"affix")+(r.quality?" · "+nameOf("quality",r.quality).toLowerCase():""));}
  return p.concat(moreParts(r,true));
}

/* ---- events ---- */
/* Game preset dropdown: loading replaces the whole filter, so with rules in the editor it asks first (Ctrl+Z still undoes it). An untouched game preset is replaced without asking: nothing is lost. */
const ruleBody=f=>encode(f).split("|").slice(1).join("|");
/* one line per rule for the rule check: name or summary, plus the action word */
function mdDescribe(r){
  const nm=(r.name||"").trim(),sm=summary(r),AC=["hide","show","highlight","beam","sell","salvage"][r.action]||"show";
  return {title:nm||sm,sub:nm?sm:"",act:r.on?actWord(r.action):"Off",cls:"action-badge action-badge--"+(r.on?AC:"off")};
}

export {ALL_GEAR,summary,actWord,isHl,badges,isGone,LIST_EN,listNames,tipList,condParts,ruleBody,mdDescribe};
