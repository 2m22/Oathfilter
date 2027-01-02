/* Screenshot reader, text side (Drop Test tab): reads the OCR text of a drop tooltip (rarity, base, item level, affix lines with tiers),
   translates other game languages back to English, and checks the drop against the rules top to bottom.
   No DOM: loading the OCR library and preparing the image is in drop-ocr.js, the page part (file drop, progress, result list) in item-check-ui.js. */
import {AFF,BASEN,BASES,BASE_BY_ID,DATA,DC_REV,F,LANG,LEVEL,LINEMAP,LINEN,LINE_IDS,LX,OLD_WORDS,RAR,REDN,UNIQUES,defOf,idolLineId,mlist,mrng,mval,rollOk,setDcRev,typeMatch} from "./filter-engine.js";
/* per-tier value ranges of every affix (game data, written by tools/import-gamefiles.mjs), used to check or derive the tier shown as "T3 [7-8]" */
import TIER_RANGES from "../data/tier-ranges.json" with {type:"json"};
/* ---- drop screenshot checker (Drop Test tab): text parser, top-to-bottom rule check ---- */
const DC_RAR={normal:"N",magic:"M",rare:"R",unique:"U",red:"U"};
/** @type {[RegExp,string,string][]} */
const DC_KW=[[/\b(?:rings?)\b/i,"ring",""],[/\bamulets?\b/i,"amulet",""],[/\bbelts?\b/i,"belt",""],[/\b(?:gloves|gauntlets|mitts)\b/i,"gloves",""],[/\b(?:boots|greaves|sandals|shoes)\b/i,"boots",""],[/\b(?:helm|helmet|circlet|crown|cap|hood|diadem)\b/i,"helm",""],[/\b(?:shield|ward|buckler|aegis)\b/i,"shield",""],[/\btomes?\b/i,"tome",""],[/\b(?:vest|robe|cuirass|plate|jerkin|vestment|hauberk|garb|coat|brigandine)\b/i,"chest",""],[/\bbows?\b/i,"weapon","bow"],[/\bwands?\b/i,"weapon","wand"],[/\bstaff|staves\b/i,"weapon","staff"],[/\bscythes?\b/i,"weapon","scythe"],[/\bdaggers?\b/i,"weapon","dagger"],[/\bclaws?\b/i,"weapon","claw"]];
const dcNorm=s=>String(s||"").replace(/[‘’´`]/g,"'").replace(/[×]/g,"x").replace(/\s+/g," ").trim().toLowerCase();
let DC_LR=null;
let DC_TR=null;
function dcTR(){ /* range key -> [{id,t}] ; riven affixes are tier 0 */
  if(DC_TR)return DC_TR;DC_TR={};TR_BY_ID={};
  Object.entries(TIER_RANGES).forEach(([id,v])=>{const riv=/^riven/.test(id);
    TR_BY_ID[id]=v.split(";");
    TR_BY_ID[id].forEach((k,j)=>{(DC_TR[k]=DC_TR[k]||[]).push({id,t:riv?0:j+1});});});
  return DC_TR;
}
let TR_BY_ID={};
const dcRngKey=str=>{const m=String(str).match(/\[\s*(\d+)\s*(?:-\s*(\d+))?\s*(?:to\s*(\d+)\s*-\s*(\d+))?/i);if(!m)return null;
  return m[1]+"-"+(m[2]||m[1])+(m[3]?"~"+m[3]+"-"+m[4]:"");};
/* Tier check. ids: affix ids the line can belong to (null = unknown line). Returns {tier,unsure,src}. */
function dcResolveTier(ocrTier,key,ids){
  if(!key)return{tier:ocrTier,unsure:false,src:"text"};
  const all=dcTR()[key]||[],pref=ids?all.filter(h=>ids.includes(h.id)):all,hits=pref.length?pref:all,ts=[...new Set(hits.map(h=>h.t))]; /* idol and riven ids are not in the line list, so fall back to every affix with this range */
  if(ts.length===1){
    if(ocrTier!==null&&ocrTier!==ts[0]&&ids){ /* the digit and the range disagree: if the digit's own range also half-fits, we cannot tell which one is misread */
      const half=(a,b)=>{const x=a.split(/[-~]/),y=b.split(/[-~]/);return x.length===y.length&&x.length>=2&&x.some((v,i)=>v===y[i]);};
      for(const id of ids){const r=(TR_BY_ID[id]||[])[ocrTier===0?0:ocrTier-1];if(r&&half(r,key))return{tier:null,unsure:true,src:"conflict",guess:ocrTier};}
    }
    return{tier:ts[0],unsure:false,src:ocrTier===ts[0]||ocrTier===null?"range":"range-fix",was:ocrTier};}
  if(ts.length>1){return ocrTier!==null&&ts.includes(ocrTier)?{tier:ocrTier,unsure:false,src:"text+range"}:{tier:null,unsure:true,src:"ambiguous",guess:ocrTier};}
  /* the range is not in the table: a digit may be misread. Accept the OCR tier only if its range is one digit away. */
  if(ocrTier!==null&&ids){
    const near=(a,b)=>{const x=a.split(/[-~]/),y=b.split(/[-~]/);if(x.length!==y.length)return false;let d=0;for(let i=0;i<x.length;i++){if(x[i]!==y[i]){if(Math.abs(+x[i]-+y[i])>1)return false;d++;}}return d<=1;};
    for(const id of ids){const r=(TR_BY_ID[id]||[])[ocrTier===0?0:ocrTier-1];if(r&&near(r,key))return{tier:ocrTier,unsure:false,src:"text+near"};}
    /* half the range still matches this tier's range (one number misread): the tier digit is corroborated */
    const half=(a,b)=>{const x=a.split(/[-~]/),y=b.split(/[-~]/);return x.length===y.length&&x.length>=2&&x.filter((v,i)=>v===y[i]).length>=Math.ceil(x.length/2)&&x.some((v,i)=>v===y[i]);};
    for(const id of ids){const r=(TR_BY_ID[id]||[])[ocrTier===0?0:ocrTier-1];if(r&&half(r,key))return{tier:ocrTier,unsure:false,src:"text+half"};}
  }
  return{tier:null,unsure:true,src:"no-match",guess:ocrTier};
}
/* fuzzy line match: numbers become #, then a similarity score against every line template */
const dcFzN=t=>t.toLowerCase().replace(/\s*[\u00b7\u2022]\s*(adds|multiplies)\b.*$/,"").replace(/\s+-\s*adds\b.*$/,"").replace(/[+\-]?\d[\d.,]*(?:\s*-\s*\d[\d.,]*)?/g,"#").replace(/[^a-z#%\s]/g," ").replace(/\s+/g," ").trim();
const dcLev=(a,b)=>{const m=a.length,n=b.length;let p=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c;}return p[n];};
const DC_FZ_MIN=.86,DC_FZ_GAP=.04;
let DC_FZL=null;const DC_FZC={};
const dcTri=t=>{const o=new Set();for(let i=0;i<t.length-2;i++)o.add(t.slice(i,i+3));return o;};
function dcFuzzy(text){
  const a=dcFzN(text);if((a.match(/[a-z]/g)||[]).length<10)return"";
  if(a in DC_FZC)return DC_FZC[a];
  if(!DC_FZL)DC_FZL=[...Object.keys(LINE_IDS).map(l=>[l,l]),...OLD_WORDS].map(([l,label])=>{const n=dcFzN(l.replace(/\(local\)/i,"").replace(/\b[XY]\b/g,"#"));return{label,n,tri:dcTri(n)};});
  const ta=dcTri(a),sc=[];
  for(const x of DC_FZL){ /* cheap trigram filter first, edit distance only for plausible templates */
    let hit=0;for(const g of x.tri)if(ta.has(g))hit++;if(!x.tri.size||hit/x.tri.size<.5)continue;
    let best=0;for(let L=Math.max(3,x.n.length-3);L<=x.n.length+3;L++){const pre=a.slice(0,L),v=1-dcLev(pre,x.n)/Math.max(pre.length,x.n.length);if(v>best)best=v;}
    sc.push([best,x.label]);}
  sc.sort((u,v)=>v[0]-u[0]);const other=sc.find(x=>x[1]!==sc[0][1]);
  return DC_FZC[a]=sc.length&&sc[0][0]>=DC_FZ_MIN&&sc[0][0]-(other?other[0]:0)>=DC_FZ_GAP?sc[0][1]:"";
}
function dcLineRes(){
  if(DC_LR)return DC_LR;
  DC_LR=[...Object.keys(LINE_IDS).map(l=>[l,l]),...OLD_WORDS].map(([t,label])=>{
    const src=t.replace(/\(local\)/i,"").trim().replace(/[.*+?^${}()|[\]\\]/g,m=>m==="|"||m==="("||m===")"?m:"\\"+m);
    let p=src.replace(/\b[XY]\b/g,"#").replace(/#\|plural\\?\(one=([^,]+),other=([^)]+)\\?\)/g,"(?:$1|$2)").replace(/#/g,"[+\\-]?[\\d.,]+").replace(/\s+/g,"\\s*");
    try{return{label,re:new RegExp("^\\W{0,3}"+p,"i"),len:t.length};}catch(e){return null;}
  }).filter(Boolean).sort((a,b)=>b.len-a.len);
  return DC_LR;
}
const dcLblOf=a=>LINEN[a.id]||LINEN[idolLineId(a.id)]||"";
const dcAff=label=>AFF.find(a=>dcLblOf(a)===label);
/* Screenshot reader in other game languages: the text is translated back to English (affix lines, base and unique names, tooltip words) and then read by the English parser below. */
const dcEsc=s=>String(s).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const dcCjk=s=>/[぀-ヿ㐀-鿿가-힯฀-๿]/.test(s);
function dcRev(){
  if(DC_REV)return DC_REV;
  const R={lines:[],names:[],terms:[],tier:null};
  Object.keys(LX.raw).forEach(en=>{
    const loc=LX.raw[en];if(!loc||loc===en)return;
    const parts=String(loc).split("#");if(parts.length>4)return;
    const src=parts.map(p=>dcEsc(p).replace(/\s+/g,"\\s*")).join("([+\\-]?[\\d.,]+)");
    let re;try{re=new RegExp("^(\\W{0,3})"+src,"i");}catch(e){return;}
    R.lines.push({re,en:en.replace(/#\|plural\(one=[^,]*,other=([^)]*)\)/g,"#$1"),len:String(loc).length});
  });
  R.lines.sort((a,b)=>b.len-a.len);
  const add=(arr,loc,en)=>{loc=String(loc||"");if(!loc||(loc.length<2&&!dcCjk(loc)))return;if(loc.toLowerCase()===String(en).toLowerCase())return;arr.push({loc,en,len:loc.length});};
  Object.keys(LX.bases).forEach(id=>add(R.names,LX.bases[id],BASEN[id]));
  Object.keys(LX.reds).forEach(id=>add(R.names,LX.reds[id],REDN[id]));
  Object.keys(LX.ui2).forEach(k=>{if(k==="tier")R.tier=LX.ui2[k];else add(R.terms,LX.ui2[k],k);});
  [R.names,R.terms].forEach(a=>a.sort((x,y)=>y.len-x.len));
  const wr=loc=>{const e=dcEsc(loc);return dcCjk(loc)?new RegExp(e,"giu"):new RegExp("(?<![\\p{L}\\d])"+e+"(?![\\p{L}])","giu");};
  [R.names,R.terms].forEach(a=>a.forEach(x=>{try{x.re=wr(x.loc);}catch(e){}}));
  return setDcRev(R);
}
function dcLocalize(text){
  if(LANG==="en"||!LX.raw)return text;
  const R=dcRev();let t=String(text||"");
  if(R.tier&&R.tier!=="T")try{t=t.replace(new RegExp("(^|[^\\p{L}\\d])"+dcEsc(R.tier)+"(?=\\s?[0-9OoIl|]\\s*\\[)","gmu"),"$1T");}catch(e){}
  t=t.split(/\r?\n/).map(ln=>{
    for(const x of R.lines){const m=ln.match(x.re);if(!m)continue;const nums=m.slice(2);let k=0;
      const eng=x.en.replace(/#/g,()=>nums.length?nums[Math.min(k++,nums.length-1)]:"0");
      return m[1]+eng+ln.slice(m[0].length);}
    return ln;
  }).join("\n");
  /* a found name is held as one private character until the end: a shorter name or a tooltip word must not change it again (German "rot" in "The Clinging Rot") */
  R.names.forEach((x,i)=>{if(x.re)t=t.replace(x.re,String.fromCharCode(0xE000+i));});
  R.terms.forEach(x=>{if(x.re)t=t.replace(x.re,x.en);});
  return t.replace(/[\uE000-\uF8FF]/g,c=>(R.names[c.charCodeAt(0)-0xE000]||{en:""}).en);
}
function dcParse(text){
  text=dcLocalize(text);
  const raw=String(text||""),lines=raw.split(/\r?\n/).map(s=>s.replace(/\s*\u2502\s*/g,"\t").replace(/[^\S\t]+/g," ").replace(/ ?\t ?/g,"\t").trim()).filter(Boolean),all=dcNorm(raw);
  const d={rar:null,kind:null,sub:"",def:null,rune:false,rtier:null,gem:false,core:false,truesworn:false,unsworn:null,ilvl:null,req:null,sock:null,grade:null,mods:[],baseId:"",baseName:"",redId:"",redName:"",ruleNo:null,ruleName:"",alt:false,nameHit:[],seen:[]};
  let m;
  for(const ln of lines){ /* rarity + type line, e.g. "Magic Idol 2x1" */
    m=ln.match(/^(normal|magic|rare|unique|red)\b\s+(.+)$/i);
    if(m&&!/^requires/i.test(ln)){d.rar=DC_RAR[m[1].toLowerCase()];break;}
  }
  if(!d.rar){m=raw.match(/\b(Normal|Magic|Rare|Unique|Red)(?=[A-Z\s]|$)/);if(m)d.rar=DC_RAR[m[1].toLowerCase()];}
  if(/\bidols?\b/i.test(raw)&&(/\b\d\s*x\s*\d\b/i.test(raw)||d.rar))d.kind="idol";
  if(/\bdwarven rune\b/i.test(raw)){d.dwarven=true;}
  else if(!/item\s*level/i.test(raw)&&(/\brune\s+\d+\s*of\s*\d+/i.test(raw)||lines.some(l=>/\brune\s*$/i.test(l)&&l.split(/\s+/).length<=3))){d.rune=true;m=raw.match(/\btier\s*([1-6])\b/i)||raw.match(/\bT\s*([1-6])\b/);if(m)d.rtier=+m[1];}
  if(!d.kind&&!d.rune&&/\b(?:skill|support)\s+gem\b|\bgem\b/i.test(raw)&&!/item level/i.test(raw))d.gem=true;
  d.core=/core[- ]?touched/i.test(raw);d.truesworn=/truesworn/i.test(raw);
  if(/\bunsworn\b/i.test(raw))d.unsworn=!/not unsworn/i.test(raw);
  m=raw.match(/[Il1\[|]tem\s*Lev[eo]l\s*[:\-!]?\s*(\d{1,3})/i);if(m)d.ilvl=+m[1];
  m=raw.match(/requires?\s*(?:hero\s*)?level\s*[:\-]?\s*(\d{1,3})/i);if(m)d.req=+m[1];
  m=raw.match(/^\W*sockets?\s*:\s*(.+)$/im);if(m){const t=m[1].split(/[\u00b7\-:|,]+/).map(x=>x.trim()).filter(x=>/[a-z]/i.test(x));if(t.length&&t.length<=6)d.sock=t.length;}else{m=raw.match(/(\d)\s*sockets?\b/i);if(m)d.sock=+m[1];}
  m=raw.match(/grade\s*[:\-]?\s*(\d{2,3})/i);if(m)d.grade=+m[1];
  d.alt=/\balt\s*:/i.test(raw);d.jewel=!/item\s*level/i.test(raw)&&(/^\W*Jewel\s*[\u00b7\-]\s*\S/im.test(raw)||/\bCut\s+[A-Za-z]+\s+Jewel\b/i.test(raw)||/\bFaceted\b.*\bJewel\b/i.test(raw));d.runeBase=d.rar==="N"&&(d.sock>0||/oathword\s+base/i.test(raw)); /* a white item with at least 1 socket (Mathies, 02.01.2027) */
  m=raw.match(/(?:loot\s*filter\s*)?\brule\s*(?:#|no\.?|number)?\s*(\d{1,3})\b\s*(?::\s*([^\n]+))?/i);
  if(m){d.ruleNo=+m[1];d.ruleName=(m[2]||"").trim();}
  /* base / unique names: longest name that appears in the text (includes Ashen, Core-Touched and Gnome-made bases) */
  let best=/** @type {any} */(null);Object.values(BASE_BY_ID).forEach(b=>{if(b.kind==="rune")return;const n=dcNorm(b.name);if(n.length>=4&&all.includes(n)&&(!best||n.length>dcNorm(best.name).length))best=b;});
  if(best){d.baseId=best.id;d.baseName=best.name;d.def=defOf(best.tags);if(best.variant==="ct")d.core=true;if(!d.kind||d.kind!=="idol"){d.kind=best.kind;d.sub=best.sub||"";}}
  let ub=/** @type {any} */(null);UNIQUES.forEach(u=>{const n=dcNorm(u.name);if(n.length>=4&&all.includes(n)&&(!ub||n.length>dcNorm(ub.name).length))ub=u;});
  if(ub&&(!d.rar||d.rar==="U")){d.redName=ub.name;d.redId=ub.id||(DATA.reds.find(x=>x[1]===ub.name)||[])[0]||"";d.rar="U";if(!d.baseId){d.baseId=ub.base.id;d.baseName=ub.base.name;d.def=defOf(ub.base.tags);if(ub.base.variant==="ct")d.core=true;}if(!d.kind){d.kind=ub.base.kind;d.sub=ub.base.sub||"";}}
  if(!d.kind&&!d.rune&&!d.gem)for(const k of DC_KW)if(k[0].test(raw)){d.kind=k[1];d.sub=k[2];break;}
  /* lines and tiers. The game puts "T3 [7-8]" right of the affix text or on the next line (uniques: only "[160-190]").
     Long affixes wrap onto a second line. Lines before the first marker (and diamond lines) are implicits. */
  const LR=dcLineRes(),nz=t=>t.replace(/\b(Physical|Fire|Cold|Lightning|Poison|Chaos|Elemental)\s+Damage\s+to\s+(Spells|Attacks)\b/gi,(m,e,k)=>e+(/^s/i.test(k)?" Spell":" Attack")+" Damage"),
    fnd=t=>{t=nz(t);for(const v of [t,t.replace(/^\W{0,3}Damage\s+(?=Penetrates)/i,"")])for(const x of LR)if(x.re.test(v))return x.label;return dcFuzzy(t);};
  const TIERC=s=>{const m=s.match(/^\W{0,2}(?:T|t)?\s?([0-9OoIl|])(?=\s|\[|$)/);if(!m)return null;const v=/[OoQ]/.test(m[1])?0:/[Il|]/.test(m[1])?1:+m[1];return v<=9?v:null;};
  const TIER=s=>{const m=s.match(/(?:^|[^A-Za-z0-9])(?:T|[1Il|])\s?([0-9OoQIl|])\s*\[\s*\d/);if(!m)return null;const v=/[OoQ]/.test(m[1])?0:/[Il|]/.test(m[1])?1:+m[1];return v<=9?v:null;};
  const ents=[];let last=null,prevText=false,pend="";
  for(let ln of lines){
    if(/^if equipped\b/i.test(ln))break;
    let bul=false;const ln2=ln.replace(/^[*\u2022\u00b7\u00a2\u2666\u25c6\u2756]\s*/,"");if(ln2!==ln){bul=true;ln=ln2;}
    let text,mkStr="",hasMk;
    if(ln.includes("\t")){const ti=ln.indexOf("\t");text=ln.slice(0,ti).trim();mkStr=ln.slice(ti+1);hasMk=/\d/.test(mkStr);}
    else{const bi=ln.search(/\[\s*\d/);hasMk=bi>=0;if(hasMk)mkStr=ln.slice(Math.max(0,bi-6));
      text=(hasMk?ln.slice(0,bi).replace(/(?:^|[\s_\u2014\u2013-])(?:T|[1Il|])\s?[0-9OoQIl|]\s*$/,""):ln).trim();}
    const tier=hasMk?TIER(mkStr)??TIERC(mkStr):null,rng=hasMk?dcRngKey(mkStr):null,riven=hasMk&&/riven/i.test(mkStr);
    if(hasMk&&!/[A-Za-z]{3}/.test(text)){ /* marker-only line belongs to the entry above */
      if(last&&!last.mk){last.mk=true;last.tier=tier;last.rng=rng;last.riven=riven;}
      prevText=false;continue;
    }
    const lab=fnd(text);
    if(lab){last={label:lab,text,tier,rng,riven,mk:hasMk,bul};ents.push(last);prevText=true;pend="";continue;}
    if(last&&prevText){ /* wrapped second line: join only if it gives a better label */
      const j=fnd(last.text+" "+text);
      if(j&&j!==last.label){last.label=j;last.text+=" "+text;if(hasMk&&!last.mk){last.mk=true;last.tier=tier;last.rng=rng;last.riven=riven;}pend="";continue;}
    }
    if(pend){const j=fnd(pend+" "+text);if(j){last={label:j,text:pend+" "+text,tier,rng,riven,mk:hasMk,bul};ents.push(last);prevText=true;pend="";continue;}}
    if(hasMk){last={label:"",text,tier,rng,riven,mk:true,bul};ents.push(last);prevText=true;pend="";continue;}
    pend=/[A-Za-z]{3}/.test(text)?text:"";prevText=false;
  }
  const first=ents.findIndex(e=>e.mk);
  d.implicit=ents.filter((e,i)=>e.bul||(first>0&&i<first)).map(e=>e.label);
  ents.forEach((e,i)=>{if(e.bul||(first>0&&i<first))return;
    const ids=e.label?(LINE_IDS[e.label]||null):null,
      r=d.rar==="U"||d.kind==="idol"?{tier:e.tier,unsure:false,src:"text"}  /* uniques have no tiers; idol ranges in the tooltip are scaled and do not match the table */
       :e.riven?{tier:0,unsure:false,src:"riven"}:dcResolveTier(e.tier,e.rng,ids);
    d.mods.push({label:e.label,tier:r.tier,unsure:!!r.unsure,src:r.src,rng:e.rng||null,fixed:r.src==="range-fix"});});
  d.riven=d.mods.some(x=>x.tier===0);
  d.mods.forEach(x=>{const a=x.label?dcAff(x.label):null;x.tiers=a?a.n:0;x.pre=a?(a.type==="P"?1:2):null;x.lines=a?(LINEMAP[a.group]||[]):[];});
  for(let i=0;i<F.rules.length;i++){const n=(F.rules[i].name||"").trim();if(n.length>=3&&all.includes(dcNorm(n)))d.nameHit.push(i);}
  return d;
}
/* three-way check of one rule: yes / no / maybe (a needed detail is not visible in the screenshot) */
function dcRule(r,d){
  const why=[],soft=[],miss=[];let no=false;
  const fail=cat=>{no=true;if(cat&&!miss.includes(cat))miss.push(cat);}; /* miss: what does not fit, words like ruleMisses(), screenshots know a few more */
  const need=(c,msg,cat)=>{if(c===null)why.push(msg);else if(!c)fail(cat);};
  const rt=+mval(r,"rt")||0;
  if(d.rune){need(rt?(d.rtier===null?null:d.rtier<=rt):false,"Rune tier not visible","rune tier");return dcOut(no,why,soft,miss);}
  if(rt){return{s:"no",why:[],soft:[],miss:["rune tier"]};}
  if(d.gem){return{s:r.type===17&&r.rarity===0&&r.level===0&&!r.line&&!r.quality&&!r.count&&!r.m.length?"yes":"no",why:[],soft:[],miss:["item type"]};}
  need(d.rar===null?null:!!(RAR[r.rarity]&&RAR[r.rarity].includes(d.rar)),"Rarity not detected","rarity");
  const t=r.type;
  if(t===0)need(d.kind==="idol"?false:true,"","item type");
  else if(t===13)need(d.core,"Core-touched not detected","item type");
  else if(t===15)need(d.sock===null?null:d.sock>=4,"Sockets not visible","sockets");
  else if(t===16)need(d.grade===null?(d.truesworn?true:null):d.grade>=90,"Grade not visible (Truesworn = grade 90+)","grade");
  else if(t===17)need(false,"","item type");
  else if(t===4)need(d.runeBase?true:(d.rar&&d.kind?false:null),"Rune base not detectable","item type");
  else if(d.kind===null)why.push("Item type not detected");
  else need(typeMatch(t,{kind:d.kind,sub:d.sub,runebase:!!d.runeBase,core:d.core,sockets4Plus:d.sock>=4,truesworn:d.truesworn}),"","item type");
  const lv=LEVEL[r.level]||LEVEL[0];
  if(r.level)need(d.ilvl===null?null:(d.ilvl>=lv[0]&&d.ilvl<=lv[1]),"Item Level not visible","item level");
  const labelled=d.mods.filter(x=>x.label),unl=d.mods.filter(x=>!x.label).length;
  if(r.line||r.quality||r.count){
    if(!d.mods.length)why.push("No affixes read from the screenshot");
    else{
      const n=d.mods.filter(x=>(!r.line||x.lines.includes(r.line))&&(!r.quality||(x.tier!==null&&x.tiers&&rollOk(r.quality,{tier:x.tier,tiers:x.tiers})))).length;
      if(n<r.count+1){if(unl||d.mods.some(x=>x.tier===null&&r.quality))why.push("Some affixes were not recognised");else fail("affixes");}
    }
  }
  const dd=+mval(r,"d")||0;
  if(dd){
    const def=d.def!==undefined&&d.def!==null?d.def:(d.baseId&&BASE_BY_ID[d.baseId]?defOf(BASE_BY_ID[d.baseId].tags):null);
    if(def!==null)need(def===dd,"","defence type");
    else need(d.kind&&!BASES.some(b=>b.kind===d.kind&&defOf(b.tags)===dd)?false:null,"Defence type not detected","defence type");
  }
  const tt=+mval(r,"t")||0,nn=+mval(r,"n")||0,kk=(tt||nn)?+mval(r,"k")||0:0,as=mlist(r,"a");
  const tierOk=x=>!tt||(x.tier!==null&&(tt===6?x.tier===0:x.tier<=tt)),tierSure=x=>!tt||x.tier===null||tierOk(x);
  const kOk=x=>!kk||x.pre===kk,kSure=x=>!kk||x.pre===null||x.pre===undefined||x.pre===kk;
  /* t and n belong to the named lines when the rule has some (same reading as moreMatch in rule-match.js); only without named lines they run over every line */
  if(!as.length&&(tt||nn)){
    if(!d.mods.length)why.push("No affixes/tiers read from the screenshot");
    else{
      const c=d.mods.filter(x=>tierOk(x)&&kOk(x)).length;
      if(c<Math.max(1,nn)){
        const cMaybe=d.mods.filter(x=>tierSure(x)&&kSure(x)).length;
        if(cMaybe>=Math.max(1,nn))why.push(tt&&d.mods.some(x=>x.tier===null)?"Some tiers not readable":"Some affixes were not recognised");
        else fail("affixes");
      }
    }
  }
  const s=+mval(r,"s")||0;if(s)need(d.sock===null?null:d.sock>=s,"Sockets not visible","sockets");
  const g=+mval(r,"g")||0,gx=+mval(r,"gx")||0;
  if(g)need(d.grade===null?null:d.grade>=g,"Grade not visible","grade");if(gx)need(d.grade===null?null:d.grade<gx,"Grade not visible","grade");
  const rd=+mval(r,"r")||0;if(rd===1)need(d.rar===null?null:d.rar==="U","","reds");if(rd===2)need(d.rar&&d.rar!=="U"?false:null,"Chase red cannot be told from the screenshot","reds");
  const u=+mval(r,"u")||0;if(u===1)need(d.unsworn===null?null:!d.unsworn,"Unsworn state not visible","unsworn");if(u===2)need(d.unsworn===null?null:d.unsworn,"Unsworn state not visible","unsworn");
  const[il,ih]=mrng(r,"i");if(il||ih)need(d.ilvl===null?null:!((il&&d.ilvl<il)||(ih&&d.ilvl>ih)),"Item Level not visible","item level");
  const[ql,qh]=mrng(r,"q");if(ql||qh)need(d.req===null?null:!((ql&&d.req<ql)||(qh&&d.req>qh)),"Required Level not visible","required level");
  const bs=mlist(r,"b"),nb=mval(r,"nb")==="1";if(bs.length)need(d.baseId?(nb?!bs.includes(d.baseId):bs.includes(d.baseId)):null,"Base not recognised","bases");
  const rs=mlist(r,"rn"),nr=mval(r,"nr")==="1";if(rs.length)need(d.rar&&d.rar!=="U"?nr:(d.redId?(nr?!rs.includes(d.redId):rs.includes(d.redId)):null),"Red not recognised","named reds");
  if(as.length){
    const an=+mval(r,"an")||0,all=mval(r,"all")==="1";
    const hit=id=>labelled.some(x=>x.label===LINEN[id]&&tierOk(x)&&kOk(x)),maybeHit=id=>labelled.some(x=>x.label===LINEN[id]&&tierSure(x)&&kSure(x));
    const done=n=>all?n===as.length:n>=Math.max(1,an,nn);
    if(!done(as.filter(hit).length)){
      if(unl||!labelled.length)why.push("Some affixes were not recognised");
      else if((tt||kk)&&done(as.filter(maybeHit).length))why.push(tt&&labelled.some(x=>x.tier===null)?"Some tiers not readable":"Some affixes were not recognised");
      else fail("named affixes");
    }
  }
  const nas=mlist(r,"na");
  if(nas.length){
    if(nas.some(id=>labelled.some(x=>x.label===LINEN[id])))fail("excluded affixes");
    else if(unl)why.push("Some affixes were not recognised");
    else if(!d.mods.length&&d.rar!=="N")why.push("No affixes read from the screenshot");
  }
  return dcOut(no,why,soft,miss);
}
const dcOut=(no,why,soft,miss=[])=>({s:no?"no":(why.filter(Boolean).length?"maybe":"yes"),why:[...new Set(why.filter(Boolean))],soft,miss});
function dcCheck(d,rules=F.rules){
  const res={d,win:null,maybe:[],stated:null,notes:[],none:false,near:[],offAbove:[]};
  if(d.rune||d.dwarven||d.jewel){res.notes.push((d.jewel?"Jewels":"Runes")+" are not checked here. Only gear, idols and rune bases (Normal items with an Oathword line) are.");return res;}
  const near=[];
  rules.forEach((r,i)=>{if(res.win)return;const c=dcRule(r,d);
    if(!r.on){if(c.s==="yes")res.offAbove.push(i);return;}
    if(c.s==="yes"){res.win={i,c};}else if(c.s==="maybe")res.maybe.push({i,c});else near.push({i,misses:c.miss.length?c.miss:["other conditions"]});});
  if(!res.win&&!res.maybe.length)res.near=near.sort((a,b)=>a.misses.length-b.misses.length||a.i-b.i).slice(0,5);
  const guard=i=>(rules[i].action===0||rules[i].action===4||rules[i].action===5)&&d.rar==="U";
  if(res.win){res.win.guard=guard(res.win.i);}
  if(d.ruleNo!==null){
    const i=d.ruleNo-1;
    if(i>=0&&i<rules.length){const c=dcRule(rules[i],d);res.stated={i,c,name:d.ruleName,agree:res.win?res.win.i===i:null};}
    else res.notes.push("The tooltip names rule "+d.ruleNo+", but your filter has only "+rules.length+" rules. Paste the filter you used in the game.");
  }else if(d.nameHit.length){const i=d.nameHit[0];res.stated={i,c:dcRule(rules[i],d),byName:true};}
  if(!res.win&&!res.maybe.length&&!res.stated)res.none=true;
  const uns=d.mods.map((x,i)=>x.unsure?i+1:0).filter(Boolean);
  uns.forEach(n=>res.notes.push("The tier of affix "+n+" does not fit the affix table (a digit may be misread), so it is treated as unknown. Fix the text and check again."));
  if(d.mods.some(x=>x.fixed))res.notes.push("A tier was corrected from its value range in brackets.");
  if(d.alt)res.notes.push("The tooltip is not expanded (Alt: compare, rules). Hold Alt in the game and scan again to see the rule details.");
  if(d.rar&&d.rar==="U")res.notes.push("Uniques and Reds are never hidden.");
  return res;
}
const DC_DET=d=>{
  const p=[];
  p.push(d.rar?{N:"Normal",M:"Magic",R:"Rare",U:"Unique / Red"}[d.rar]:"Rarity: unknown");
  p.push(d.jewel?"Jewel":d.rune?"Rune"+(d.rtier?" T"+d.rtier:""):d.gem?"Gem":d.kind==="idol"?"Idol":d.kind?(d.baseName||d.kind):"Type: unknown");
  p.push("Item level: "+(d.ilvl!==null?d.ilvl:"?"));
  if(d.req!==null)p.push("Requires level: "+d.req);
  if(d.sock!==null)p.push(d.sock+" sockets");
  if(d.grade!==null)p.push("Grade: "+d.grade);
  if(d.core)p.push("Core-touched");if(d.truesworn)p.push("Truesworn");
  const tiers=d.mods.map(x=>x.tier!==null?"T"+x.tier:"T?");
  p.push(d.mods.length?"Affixes: "+d.mods.length+" ("+tiers.join(", ")+")":"No affixes read");
  return p;
};

/* so app.js can keep importing everything from here */
export {DC_RAR,DC_KW,dcNorm,DC_LR,TIER_RANGES,DC_TR,dcTR,TR_BY_ID,dcRngKey,dcResolveTier,dcFzN,dcLev,DC_FZ_MIN,DC_FZ_GAP,DC_FZL,DC_FZC,dcTri,dcFuzzy,dcLineRes,dcLblOf,dcAff,dcEsc,dcCjk,dcRev,dcLocalize,dcParse,dcRule,dcOut,dcCheck,DC_DET};
