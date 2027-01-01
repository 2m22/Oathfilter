/* Game data importer: local Broken Oath game files -> data/game.json (read by js/catalog.js).
   Usage:  node tools/import-gamefiles.mjs <game folder | BrokenOath/Data | Data/Items> [--write] [--report <file.md>] [--read YYYY-MM-DD] [--build N]
   --api: the folder was made from the public API (tools/api-to-gamefiles.mjs); only the source label changes.
   Without --write it only compares and prints the diff report; with --write it saves data/game.json (and the report, if asked).
   Reads only these files under Items/: item_bases.json, uniques.json, affixes.json, affixes_riven95.json, affixes_pen95.json,
   affixes_vowfx98.json, stat_text.json. Nothing is fetched from the network or the public API.

   What comes from the game files (checked value by value): base ids, names, levels and tags; red ids, names, bases, levels,
   drop weights and Chase / Primal / Signature flags; the stat keys of each red; affix ids, types, groups, base and exclude tags,
   weights, tier item levels and tier weights; Idol groups, sizes and tiers; Riven, switch-only and Primal lists.
   What stays from the current data/game.json because the game files do not hold it: the line texts and the picker lines
   (game texts were reworded for the filter UI), how bases are grouped (kind, sub, shared tags), the order of every list,
   and how many stat keys a red keeps. New entries get a generated value and are listed in the report as "check by hand". */
import fs from "node:fs";
import path from "node:path";
import {fmtGame} from "./game-json-format.mjs";
import {patchNew} from "./patch-new.mjs";

const args=process.argv.slice(2),flag=k=>args.includes(k),opt=k=>{const i=args.indexOf(k);return i>=0?args[i+1]:null;};
const inArg=args.find((a,i)=>!a.startsWith("--")&&!["--report","--read","--build"].includes(args[i-1]));
if(!inArg){console.error("usage: node tools/import-gamefiles.mjs <game Data folder> [--write] [--report file.md]");process.exit(2);}
const ROOT=new URL("../",import.meta.url),OUT=new URL("data/game.json",ROOT);

/* ---- find Items/ ----
   Since patch 132 the game reads NewMeta/Items/<file>.json.nm (plain JSON, new line schema); the old Items/*.json are no longer kept up to date.
   NewMeta is used when it exists next to the folder given (use --legacy for the old files). Line texts of the new data come from NewMeta/Texts/line_words.en.json.nm. */
function itemsDir(p){
  const c=[p,path.join(p,"Items"),path.join(p,"Data","Items"),path.join(p,"BrokenOath","Data","Items"),path.join(p,"NewMeta","Items"),path.join(p,"Data","NewMeta","Items"),path.join(p,"BrokenOath","Data","NewMeta","Items")];
  const d=c.find(x=>fs.existsSync(path.join(x,"item_bases.json"))||fs.existsSync(path.join(x,"item_bases.json.nm")));
  if(!d)throw new Error("no Items/item_bases.json under "+p);
  const nm=path.basename(path.dirname(d))==="NewMeta"?d:path.join(path.dirname(d),"NewMeta","Items");
  if(!flag("--legacy")&&fs.existsSync(path.join(nm,"item_bases.json.nm")))return nm;
  return d;}
const DIR=itemsDir(path.resolve(inArg)),NEWMETA=path.basename(path.dirname(DIR))==="NewMeta";
const FILES=["item_bases.json","uniques.json","affixes.json","affixes_riven95.json","affixes_pen95.json","affixes_vowfx98.json","stat_text.json"];
/* NewMeta has no affixes_pen95.json (its lines moved into affixes.json); an empty list stands in for it */
const rd=f=>{const p=path.join(DIR,f+(NEWMETA?".nm":""));if(!fs.existsSync(p)){if(NEWMETA&&f==="affixes_pen95.json")return{affixes:[]};throw new Error("missing game file: "+p);}return JSON.parse(fs.readFileSync(p,"utf8"));};
const WORDS=(()=>{if(!NEWMETA)return{};const p=path.join(path.dirname(DIR),"Texts","line_words.en.json.nm");return fs.existsSync(p)?JSON.parse(fs.readFileSync(p,"utf8")).Words||{}:{};})();
const F={drop:rd("affixes.json").Drop,bases:rd("item_bases.json").bases,uniques:rd("uniques.json").uniques,affixes:rd("affixes.json").affixes,
  riven:rd("affixes_riven95.json").affixes,pen:rd("affixes_pen95.json").affixes,vow:rd("affixes_vowfx98.json").affixes,text:rd("stat_text.json").texts};
const PREV=JSON.parse(fs.readFileSync(OUT,"utf8"));

/* ---- helpers ---- */
const notes=[];/* [section, text]: entries that need a look by hand */
const note=(s,t)=>notes.push([s,t]);
const uniq=a=>[...new Set(a)];
/* keep the previous order; drop what the files no longer have; append new keys in file order */
function keepOrder(prevKeys,fileKeys){const fs_=new Set(fileKeys),ps=new Set(prevKeys);return prevKeys.filter(k=>fs_.has(k)).concat(fileKeys.filter(k=>!ps.has(k)));}
/* line text of a new line: NewMeta words (affixes/<id>, {v} {w} -> #) when there are any, else built from the stat key like before */
/* the game's own template per stat, for an affix without words of its own (shield_damage): "{v}% increased {types}Damage of this Weapon | ..." */
const VOCAB=(()=>{if(!NEWMETA)return{};const p=path.join(path.dirname(DIR),"Texts","_vocab_seen.json.nm");return fs.existsSync(p)?JSON.parse(fs.readFileSync(p,"utf8")):{};})();
const textOf=a=>{const s=a.Line&&a.Line.Stat,w=WORDS["affixes/"+a.Id]||(VOCAB[s]||"").split("|")[0].replace("{types}","").trim();return w?w.replace(/\{[vw]2?\}|\{abs\}/g,"#").replace(/\s+/g," ").trim():a.Mod?genText(a.Mod):a.Id;};
const BASE=new Map(F.bases.map(b=>[b.Id,b])),UNQ=new Map(F.uniques.map(u=>[u.Id,u]));
const tagsOf=b=>uniq(b.Tags||[]);
const sameSet=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));
/* game text from stat_text.json (for new lines only): # for a number, tags in place of {tags} */
const STXT=new Map(F.text.map(t=>[t.Key,t.Text]));
function genText(m){const base=m.Stat+"."+m.Mode;const tk=(m.Tags||[]).find(t=>STXT.has(base+"+"+t));const key=tk?base+"+"+tk:base;const T=STXT.get(key);
  if(T===undefined)return key;return T.replace(/\{v2?\}|\{abs\}/g,"#").replace(/\{tags\}/g,(m.Tags||[]).filter(t=>t!==tk).join(" ")).replace(/\s+/g," ").trim();}

/* ---- sections ---- */
const next={_doc:PREV._doc,source:null};

/* display names: every base and every red in the files */
next.data={};
{ const pb=new Map(PREV.data.bases);next.data.bases=keepOrder([...pb.keys()],F.bases.map(b=>b.Id)).map(id=>[id,BASE.get(id).Name]);
  const pr=new Map(PREV.data.reds);next.data.reds=keepOrder([...pr.keys()],F.uniques.map(u=>u.Id)).map(id=>[id,UNQ.get(id).Name]); }

/* affix lines: every id of affixes.json and affixes_vowfx98.json (pen95 lines come in as switch lines, Riven lines as aliases) */
{ const all=F.affixes.concat(F.vow),byId=new Map(all.map(a=>[a.Id,a]));
  const ids=keepOrder(Object.keys(PREV.data.lid),all.map(a=>a.Id));next.data.lid={};
  ids.forEach(id=>{if(id in PREV.data.lid)next.data.lid[id]=PREV.data.lid[id];else{next.data.lid[id]=textOf(byId.get(id));note("lines","new line "+id+": generated text \""+next.data.lid[id]+"\" (check, add a picker line if it should be pickable)");}});
  /* picker: one row per text. A row whose id is gone moves to another id with the same text (gear before Idol); a text no row has yet gets a row for its first new id */
  { const prefer=i=>/^(idol|drune)_/.test(i)?1:0,seen=new Set(),rows=[];
    PREV.data.lines.forEach(x=>{let id=x[1];
      if(!(id in next.data.lid)){const alt=Object.keys(next.data.lid).filter(k=>next.data.lid[k]===x[0]).sort((a,b)=>prefer(a)-prefer(b))[0];
        if(!alt){note("lines","picker line \""+x[0]+"\" ("+id+") has no line with that text any more, dropped");return;}note("lines","picker line \""+x[0]+"\": id "+id+" -> "+alt);id=alt;}
      if(seen.has(id))return;seen.add(id);rows.push([x[0],id]);});
    const texts=new Set(rows.map(x=>x[0]));
    Object.keys(next.data.lid).filter(k=>(!(k in PREV.data.lid)||PREV.switchLines.some(x=>x[0]===k))&&!texts.has(next.data.lid[k])).sort((a,b)=>prefer(a)-prefer(b)).forEach(id=>{const t=next.data.lid[id];if(texts.has(t))return;texts.add(t);rows.push([t,id]);note("lines","new picker line \""+t+"\" ("+id+")");});
    next.data.lines=rows; }
  const lid=next.data.lid;delete next.data.lid;next.data.lid=lid; /* key order: bases, reds, lines, lid */ }
next.rivenLines=keepOrder(PREV.rivenLines,F.riven.map(a=>a.Id.replace(/^riven95_/,""))).filter(id=>id in next.data.lid);
{ const pt=new Map(PREV.switchLines.map(x=>[x[0],x]));next.switchLines=keepOrder([...pt.keys()],F.pen.map(a=>a.Id)).map(id=>pt.get(id)||(note("lines","new switch line "+id),[id,textOf(F.pen.find(a=>a.Id===id)),0])); }

/* bases: groups and shared tags stay as they are; ids, names, levels and the remaining tags come from the files */
{ const used=new Set();
  next.baseGroups=PREV.baseGroups.map(g=>({kind:g.kind,sub:g.sub,tags:g.tags.slice(),rows:g.rows.filter(r=>BASE.has(r[0])).map(r=>{used.add(r[0]);const b=BASE.get(r[0]),t=tagsOf(b),extra=t.filter(x=>!g.tags.includes(x));
    /* game tags that do not fit the group (a curated group such as spears under sword2h): keep the row as it was, report it */
    if(!g.tags.every(x=>t.includes(x))||extra.length>1){note("bases",r[0]+": game tags "+t.join(",")+" do not fit group "+g.kind+"/"+g.sub+" ("+g.tags.join(",")+"), row kept");return[r[0],b.Name,b.Level].concat(r.slice(3));}
    return extra.length?[r[0],b.Name,b.Level,extra[0]]:[r[0],b.Name,b.Level];})}));
  const A=PREV.armour;next.armour={n:A.n.slice(),l:A.l.slice(),families:{}};
  Object.entries(A.families).forEach(([f,o])=>{const fam={tag:o.tag};["chest","helm","gloves","boots"].forEach(s=>{fam[s]=A.n.map((n,i)=>{const id=f+"_"+s+"_"+n,b=BASE.get(id);used.add(id);
      if(!b){note("bases","armour base "+id+" is gone from the game files (kept the old name)");return o[s][i];}
      if(b.Level!==A.l[i])note("bases",id+": level "+b.Level+" in the game files, the armour table says "+A.l[i]);
      const want=[s[0].toUpperCase()+s.slice(1)].concat(o.tag.split(","),["Defences"]);if(!sameSet(tagsOf(b),want))note("bases",id+": game tags "+tagsOf(b).join(",")+", expected "+want.join(","));
      return b.Name;});});next.armour.families[f]=fam;});
  const droppable=new Set(next.baseGroups.flatMap(g=>g.rows.map(x=>x[0]))); /* weight 0 is only worth a row for a base that would drop otherwise (Ronin Blades, mace with shield) */
  next.dropWeights=Object.fromEntries(F.bases.filter(b=>b.DropWeight||b.DropWeight===0&&droppable.has(b.Id)).map(b=>[b.Id,b.DropWeight]));
  const pv=new Map(PREV.variants.map(v=>[v[0],v]));
  next.variants=keepOrder([...pv.keys()],F.bases.filter(b=>/^(ct|ash)_/.test(b.Id)).map(b=>b.Id)).map(id=>{const b=BASE.get(id);used.add(id);
    let par=pv.has(id)?pv.get(id)[2]:null;
    if(!par){const nm=b.Name.replace(/^(Core Touched|Ashen) /,"");const c=F.bases.find(x=>x.Name===nm&&!/^(ct|ash|gm)_/.test(x.Id));par=c?c.Id:"";note("bases","new variant "+id+" -> base "+(par||"?"));}
    return[id,b.Name,par,b.Level];});
  const ps=new Map(PREV.special.map(v=>[v[0],v]));
  next.special=keepOrder([...ps.keys()],F.bases.filter(b=>/^gm_/.test(b.Id)).map(b=>b.Id)).map(id=>{const b=BASE.get(id);used.add(id);return[id,b.Name,b.Slot.toLowerCase(),b.Level];});
  next.looseBases=PREV.looseBases.filter(x=>BASE.has(x.id)).map(x=>{used.add(x.id);const b=BASE.get(x.id);return{...x,name:b.Name,lvl:b.Level};});
  /* the Great Idol only exists as a red base (BaseTag IdolGreat): known by id, never a droppable base */
  F.bases.filter(b=>b.Id==="idol_great"&&!used.has(b.Id)&&!next.looseBases.some(x=>x.id===b.Id)).forEach(b=>{next.looseBases.push({id:b.Id,name:b.Name,kind:"idol",sub:"",lvl:b.Level,tags:["Idol","IdolGreat"]});used.add(b.Id);note("bases","Great Idol (idol_great) kept as a loose base: it only exists as a red base");});
  /* new bases: placed in the group whose rows share the id prefix (bow_11 next to bow_1..), by level; no such group: reported for a hand placement */
  F.bases.filter(b=>!used.has(b.Id)&&!/^(ct|ash|gm)_/.test(b.Id)).forEach(b=>{const pre=b.Id.replace(/_\d+$/,"");
    const g=next.baseGroups.find(g=>g.rows.some(r=>r[0].replace(/_\d+$/,"")===pre))||null;if(!g)return;
    const t=tagsOf(b),extra=t.filter(x=>!g.tags.includes(x));
    const row=extra.length?[b.Id,b.Name,b.Level,extra[0]]:[b.Id,b.Name,b.Level];let i=g.rows.length;while(i>0&&g.rows[i-1][2]>b.Level)i--;g.rows.splice(i,0,row);used.add(b.Id);note("bases","new base "+b.Id+" ("+b.Name+") placed in "+g.kind+"/"+g.sub);});
  F.bases.filter(b=>!used.has(b.Id)).forEach(b=>note("bases","new base "+b.Id+" ("+b.Name+", "+b.Class+"): not in any group yet, add it to a base group by hand"));
}

/* reds with a drop weight: every red of uniques.json, the stat keys in file order (each key once, as many as before, 3 for new reds) */
{ const flagOf=u=>u.Chase?"C":u.Primal?"P":u.Signature?"S":"";
  const keys=u=>uniq((u.Mods||[]).map(m=>m.Mod.Stat+"."+m.Mod.Mode));
  const pu=new Map(PREV.uniques.map(u=>[u.id,u]));
  next.uniques=keepOrder([...pu.keys()],F.uniques.map(u=>u.Id)).map(id=>{const u=UNQ.get(id),p=pu.get(id),n=p?p.stats.split(", ").length:3;
    return{id,name:u.Name+(u.Primal&&/_primal$/.test(id)?" (Primal)":""),base:u.BaseId,lvl:u.Level,w:u.DropWeight||0,flag:flagOf(u),stats:keys(u).slice(0,n).join(", ")};});
  next.chase=keepOrder(PREV.chase,uniq(F.uniques.filter(u=>u.Chase).map(u=>u.Name)));
  next.primal=keepOrder(PREV.primal,F.uniques.filter(u=>u.Primal).map(u=>u.Id)); }

/* gear affixes: affixes.json without Idol and Dwarven Rune lines, then the switch-only files */
{ const gear=F.affixes.filter(a=>!/^(idol|drune)_/.test(a.Id)).concat(F.pen,F.vow),by=new Map(gear.map(a=>[a.Id,a]));
  const conv=a=>{const lv=a.Tiers.map(t=>t.ILvl);return{id:a.Id,type:a.Type==="Prefix"?"P":"S",group:a.Group,tags:a.BaseTags.slice(),ex:a.ExcludeTags.slice(),w:a.Weight,n:a.Tiers.length,hi:lv[0],lo:lv[lv.length-1],lv};};
  const pa=new Map(PREV.affixes.map(a=>[a.id,a]));
  next.affixes=keepOrder([...pa.keys()],gear.map(a=>a.Id)).map(id=>{const c=conv(by.get(id)),p=pa.get(id);if(p&&p.lv===null)c.lv=null;return c;});
  /* tier weights: every affix that has them, gear and Idol (ids as in the line list) */
  const idolG=F.affixes.filter(a=>/^idol_grand_/.test(a.Id)),tw=new Map(gear.concat(idolG).map(a=>[a.Id,a.Tiers.map(t=>t.Weight)]));
  next.tierWeights={};keepOrder(Object.keys(PREV.tierWeights),[...tw.keys()]).filter(id=>tw.has(id)&&(id in PREV.tierWeights||!/^idol_/.test(id))).forEach(id=>{next.tierWeights[id]=tw.get(id);});
  /* tiers that stop dropping above an item level (ILvlMax below 999), and how much heavier good tiers get with depth (affixes.json Drop.TierByDepth) */
  next.tierMax={};gear.forEach(a=>{const mx=a.Tiers.map(t=>t.ILvlMax===undefined?999:t.ILvlMax);if(mx.some(v=>v<999))next.tierMax[a.Id]=mx;});
  { const d=(J=>J&&J.TierByDepth)(F.drop);next.tierDepth=d?Object.entries(d).map(([k,v])=>[+k.slice(3)+(k.startsWith("RT ")?200:0),v]):PREV.tierDepth||[]; } /* Riven Tier n is stored as 200 + n, the way the game's own reward_clock.json counts on */
  /* the Fit rule: how a damage line is used and its damage types; the damage lines of one found item share at least one of each */
  next.fits={};gear.forEach(a=>{if(a.Fits)next.fits[a.Id]=[a.Fits.Use,a.Fits.Types];});
  next.condLines=keepOrder(PREV.condLines,F.pen.concat(F.vow).map(a=>a.Id)); }

/* Idol affixes: groups (P/S, sizes s m l x, tiers), item levels per tier, grand prefixes */
{ const idol=F.affixes.filter(a=>/^idol_/.test(a.Id)&&!/^idol_grand_/.test(a.Id)),grand=F.affixes.filter(a=>/^idol_grand_/.test(a.Id));
  const SZ={Idol1:"s",Idol2:"m",Idol3:"l",Idol4:"x"};
  /* group name: the game Group, unless it does not lead back to the line id the way idolLineId (catalog.js) reads it; then a name from the id (IdolChaospen for idol_chaospen_x) */
  const back=(k,id)=>{const x=k.replace(/([a-z0-9])([A-Z])/g,"$1_$2").toLowerCase();return[x,x.replace(/^idol_totem_/,"idol_ballista_"),x.replace(/^idol_(\w+?)_([smlx])$/,"idol_$1_damage_$2")].includes(id);};
  const gname=a=>{const sz=a.Id.slice(-1);if(back(a.Group+"_"+sz,a.Id))return a.Group;return "Idol"+a.Id.slice(5,-2).split("_").map(w=>w[0].toUpperCase()+w.slice(1)).join("");};
  const groups=new Map();idol.forEach(a=>{const sz=a.Id.slice(-1);if(!/_[smlx]$/.test(a.Id))return;a={...a,Group:gname(a)};const g=groups.get(a.Group)||{type:a.Type==="Prefix"?"P":"S",sizes:"",tiers:0,rows:[]};g.sizes+=sz;g.tiers=Math.max(g.tiers,a.Tiers.length);g.rows.push([sz,a]);groups.set(a.Group,g);});
  const pg=new Map(PREV.idol.groups.map(g=>[g[0],g]));
  next.idol={groups:keepOrder([...pg.keys()],[...groups.keys()]).map(k=>{const g=groups.get(k);const xr=g.rows.find(r=>r[0]==="x");return[k,g.type,"smlx".split("").filter(s=>g.sizes.includes(s)).join(""),pg.has(k)?pg.get(k)[3]:g.tiers].concat(xr?[xr[1].BaseTags.includes("IdolGrand")?1:0]:[]);}),lv:{},grand:[]};
  /* item levels per tier: written where the default (84 ... 20, or 84 70 56 for three tiers) does not fit, as before */
  const lvPrev=PREV.idol.lv;
  keepOrder(Object.keys(lvPrev),[...groups].flatMap(([k,g])=>g.rows.map(([sz])=>k+"_"+sz))).forEach(key=>{const [k,sz]=[key.slice(0,key.lastIndexOf("_")),key.slice(-1)];const g=groups.get(k);if(!g)return;
    const row=g.rows.find(r=>r[0]===sz);if(!row)return;const lv=row[1].Tiers.map(t=>t.ILvl);
    next.idol.lv[key]=lv;});
  const pgr=new Map(PREV.idol.grand.map(g=>[g[0],g]));
  next.idol.engine=F.affixes.filter(a=>/^idol_engine_/.test(a.Id)).map(a=>[a.Id,a.Weight]); /* Engine prefixes of the X-Large (Idol4) idol: one tier, no item level in the files */
  next.idol.grand=keepOrder([...pgr.keys()],grand.map(a=>a.Id.replace(/^idol_grand_/,""))).map(k=>{const a=grand.find(x=>x.Id==="idol_grand_"+k);const lv=a.Tiers.map(t=>t.ILvl);return[k,a.Weight,a.Tiers.length,lv[0],lv[lv.length-1]].concat(lv.length>2?[lv]:[]);});
}

/* source block */
const rel=f=>"Items/"+f;
next.source={...PREV.source,build:+(opt("--build")||PREV.source.build),read:opt("--read")||PREV.source.read,files:FILES.map(f=>NEWMETA?"NewMeta/"+rel(f)+".nm":rel(f))};
next.source.from=flag("--api")?"Broken Oath public API":"local game files (Steam, Broken Oath, BrokenOath/Data)";
if(flag("--api"))next.source.files=["item_bases.json","uniques.json","affixes.json","affixes_riven.json","stat_text.json"].map(f=>"game-data/"+f);
const ORDER=["_doc","source","data","rivenLines","switchLines","baseGroups","armour","dropWeights","variants","special","looseBases","uniques","chase","primal","affixes","tierWeights","tierMax","tierDepth","fits","idol","condLines"];
const OUTJ={};ORDER.forEach(k=>{OUTJ[k]=next[k];});

/* ---- counts as js/catalog.js builds them ---- */
function counts(j){const pick=j.baseGroups.reduce((n,g)=>n+g.rows.length,0)+Object.keys(j.armour.families).length*4*j.armour.n.length;
  const idolAff=j.idol.groups.reduce((n,g)=>n+g[2].length,0);
  return{bases:j.data.bases.length,droppable:pick,variants:j.variants.length,reds:j.data.reds.length,uniques:j.uniques.length,affixes:j.affixes.length+idolAff+j.idol.grand.length,lines:Object.keys(j.data.lid).length,picker:j.data.lines.length};}

/* ---- diff report ---- */
const S=v=>JSON.stringify(v);
function diffList(name,a,b,key){const ka=new Map(a.map(x=>[key(x),x])),kb=new Map(b.map(x=>[key(x),x]));
  const add=[...kb.keys()].filter(k=>!ka.has(k)),del=[...ka.keys()].filter(k=>!kb.has(k)),chg=[...kb.keys()].filter(k=>ka.has(k)&&S(ka.get(k))!==S(kb.get(k)));
  const order=S([...ka.keys()].filter(k=>kb.has(k)))!==S([...kb.keys()].filter(k=>ka.has(k)));
  return{name,same:!add.length&&!del.length&&!chg.length&&!order,add,del,chg:chg.map(k=>[k,ka.get(k),kb.get(k)]),order};}
const obj=o=>Object.entries(o);
const D=[
  diffList("base names",PREV.data.bases,OUTJ.data.bases,x=>x[0]),
  diffList("red names",PREV.data.reds,OUTJ.data.reds,x=>x[0]),
  diffList("line texts",obj(PREV.data.lid),obj(OUTJ.data.lid),x=>x[0]),
  diffList("picker lines",PREV.data.lines,OUTJ.data.lines,x=>x[1]),
  diffList("Riven lines",PREV.rivenLines.map(x=>[x]),OUTJ.rivenLines.map(x=>[x]),x=>x[0]),
  diffList("switch lines",PREV.switchLines,OUTJ.switchLines,x=>x[0]),
  diffList("droppable bases",PREV.baseGroups.flatMap(g=>g.rows.map(r=>[g.kind,g.sub,...r])),OUTJ.baseGroups.flatMap(g=>g.rows.map(r=>[g.kind,g.sub,...r])),x=>x[2]),
  diffList("armour bases",obj(PREV.armour.families).flatMap(([f,o])=>["chest","helm","gloves","boots"].flatMap(s=>o[s].map((n,i)=>[f+"_"+s+"_"+PREV.armour.n[i],n]))),obj(OUTJ.armour.families).flatMap(([f,o])=>["chest","helm","gloves","boots"].flatMap(s=>o[s].map((n,i)=>[f+"_"+s+"_"+OUTJ.armour.n[i],n]))),x=>x[0]),
  diffList("variants (Ashen, Core Touched)",PREV.variants,OUTJ.variants,x=>x[0]),
  diffList("special bases (Gnome-made)",PREV.special,OUTJ.special,x=>x[0]),
  diffList("loose bases",PREV.looseBases,OUTJ.looseBases,x=>x.id),
  diffList("reds (drop list)",PREV.uniques,OUTJ.uniques,x=>x.id),
  diffList("chase reds",PREV.chase.map(x=>[x]),OUTJ.chase.map(x=>[x]),x=>x[0]),
  diffList("Primal reds",PREV.primal.map(x=>[x]),OUTJ.primal.map(x=>[x]),x=>x[0]),
  diffList("gear affixes",PREV.affixes,OUTJ.affixes,x=>x.id),
  diffList("tier weights",obj(PREV.tierWeights),obj(OUTJ.tierWeights),x=>x[0]),
  diffList("tiers at depth",PREV.tierDepth||[],OUTJ.tierDepth,x=>x[0]),
  diffList("Fit rule",obj(PREV.fits||{}),obj(OUTJ.fits),x=>x[0]),
  diffList("Idol groups",PREV.idol.groups,OUTJ.idol.groups,x=>x[0]),
  diffList("Idol tier levels",obj(PREV.idol.lv),obj(OUTJ.idol.lv),x=>x[0]),
  diffList("grand Idol prefixes",PREV.idol.grand,OUTJ.idol.grand,x=>x[0]),
  diffList("switch-only lines",PREV.condLines.map(x=>[x]),OUTJ.condLines.map(x=>[x]),x=>x[0])];
const c0=counts(PREV),c1=counts(OUTJ);
const short=v=>{const s=S(v);return s.length>160?s.slice(0,157)+"...":s;};
let md="# Game data import report\n\nGame files: `"+DIR+"`\n\n| | data/game.json | game files |\n|---|---:|---:|\n"+Object.keys(c0).map(k=>"| "+k+" | "+c0[k]+" | "+c1[k]+" |").join("\n")+"\n\n";
const changed=D.filter(d=>!d.same);
md+=changed.length?"## Changes ("+changed.length+" of "+D.length+" sections)\n":"## No changes: every section matches the game files ("+D.length+" sections).\n";
changed.forEach(d=>{md+="\n### "+d.name+"\n";if(d.add.length)md+="- added ("+d.add.length+"): "+d.add.join(", ")+"\n";if(d.del.length)md+="- removed ("+d.del.length+"): "+d.del.join(", ")+"\n";
  if(d.chg.length){md+="- changed ("+d.chg.length+"):\n";d.chg.forEach(([k,a,b])=>{md+="  - `"+k+"`: "+short(a)+" -> "+short(b)+"\n";});}if(d.order)md+="- order differs\n";});
if(notes.length){md+="\n## Check by hand ("+notes.length+")\n";notes.forEach(([s,t])=>{md+="- "+s+": "+t+"\n";});}
md+="\nSame sections: "+(D.filter(d=>d.same).map(d=>d.name).join(", ")||"none")+"\n";
process.stdout.write(md);
const rep=opt("--report");if(rep)fs.writeFileSync(rep,md);

/* ---- write ---- */
if(flag("--write")){fs.writeFileSync(OUT,fmtGame(OUTJ));console.error("wrote data/game.json");
  const PN=new URL("data/patch-new.json",ROOT),pn=patchNew(PREV,OUTJ,fs.existsSync(PN)?JSON.parse(fs.readFileSync(PN,"utf8")):null);
  if(pn){fs.writeFileSync(PN,JSON.stringify(pn)+"\n");console.error("wrote data/patch-new.json");}
  /* per-tier value ranges for the screenshot checker (data/tier-ranges.json): every affix of affixes.json, affixes_riven95.json and the switch files, old order first, new ids after it */
  const TRF=new URL("data/tier-ranges.json",ROOT);
  const nf=v=>String(Math.round(v*100)/100),rng=t=>nf(t.Min)+"-"+nf(t.Max)+(t.Min2!=null?"~"+nf(t.Min2)+"-"+nf(t.Max2):"");
  const all=F.affixes.concat(F.riven,F.pen,F.vow),by=new Map(all.map(x=>[x.Id,x]));
  const ids=keepOrder(Object.keys(JSON.parse(fs.readFileSync(TRF,"utf8"))),all.map(x=>x.Id));
  fs.writeFileSync(TRF,"{\n"+ids.map(id=>JSON.stringify(id)+":"+JSON.stringify(by.get(id).Tiers.map(rng).join(";"))).join(",\n")+"\n}\n");console.error("wrote data/tier-ranges.json ("+ids.length+" lines)");}
process.exitCode=changed.length?1:0;
