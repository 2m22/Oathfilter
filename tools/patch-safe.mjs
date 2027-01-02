/* New API data against the data this page is built on (tools/api-raw/): what may go on without a person, and what stops.
   Pure functions, no network; used by tools/patch-auto.mjs. A "set" is {item_bases, uniques, affixes, affixes_riven, stat_text} as the API sends it.
     breaks(was, now)              reasons to stop the whole patch: the files are built differently or hold impossible values
     safePart(was, now, game, …)   the new data without what a person has to decide; those entries stay as they were, "held" says which
   tools/api-raw/ is always what the page really shows: an entry that is held keeps its old raw data there, so every later run finds it again. */
import fs from "node:fs";
import path from "node:path";
import {API_ITEM_FILES,SECRET,kindChanges,lineKinds,oddValues,renamedAffixes} from "./api-to-gamefiles.mjs";

const LIST={item_bases:"bases",uniques:"uniques",affixes:"affixes",affixes_riven:"affixes",stat_text:"texts"};
/* the fields tools/import-gamefiles.mjs reads */
const USED={item_bases:["Id","Name","Slot","Class","Level","Tags","DropWeight","MergedInto"],uniques:["Id","Name","BaseId","Level","DropWeight","Mods","Chase","Primal","Signature"],
  affixes:["Id","Type","Group","BaseTags","ExcludeTags","Weight","Line","Tiers","Fits"],affixes_riven:["Id","Line","Tiers","Weight"],stat_text:["Key","Text"],tiers:["ILvl","ILvlMax","Min","Max","Min2","Max2","Weight"]};
const FLAGS=["Chase","Primal","Signature"];

/* ---- the kept raw files: one entry per line, so git shows and stores only what changed ---- */
const fmt=(d,list)=>"{\n"+Object.keys(d).map(k=>JSON.stringify(k)+":"+(k===list?"[\n"+d[k].map(x=>JSON.stringify(x)).join(",\n")+"\n]":JSON.stringify(d[k]))).join(",\n")+"\n}\n";
export const RAW_FILES=["index",...API_ITEM_FILES].map(n=>"tools/api-raw/"+n+".json");
export function rawTexts(index,set){
  const i={game_build:index.game_build,data_hash:index.data_hash,schema:index.schema??null,rules_version:index.rules_version??null};
  return Object.fromEntries([["tools/api-raw/index.json",JSON.stringify(i)+"\n"],...API_ITEM_FILES.map(n=>["tools/api-raw/"+n+".json",fmt(set[n],LIST[n])])]);
}
export const readRaw=root=>Object.fromEntries(["index",...API_ITEM_FILES].map(n=>[n,JSON.parse(fs.readFileSync(path.join(root,"tools/api-raw",n+".json"),"utf8"))]));

/* ---- stop everything ---- */
const count=l=>{const c={};l.forEach(x=>Object.keys(x).forEach(k=>{if(x[k]!==null&&x[k]!==false)c[k]=(c[k]||0)+1;}));return c;};
const some=(l,n=12)=>l.slice(0,n).join(", ")+(l.length>n?" and "+(l.length-n)+" more":"");
export function breaks(was,now){
  const r=["schema","rules_version"].filter(k=>(was.index[k]??null)!==(now.index[k]??null)).map(k=>"API "+k+" "+was.index[k]+" -> "+now.index[k]+": read the notes in game-data/index.json, values or lines can mean something else");
  const fields=(name,a,b)=>{const x=count(a),y=count(b);
    USED[name].filter(k=>x[k]&&(y[k]||0)<x[k]/2).forEach(k=>r.push("API field "+name+"."+k+": "+x[k]+" entries had it, now "+(y[k]||0)+" (renamed or gone?)"));
    Object.keys(y).filter(k=>!(k in x)&&!USED[name].includes(k)).forEach(k=>r.push("API field "+name+"."+k+" is new ("+y[k]+" entries): what does it mean for the filter?"));};
  for(const n of API_ITEM_FILES){const k=LIST[n],a=was[n][k],b=now[n][k];
    Object.keys(was[n]).filter(x=>!(x in now[n])).forEach(x=>r.push("API file "+n+": \""+x+"\" is gone"));
    fields(n,a,b);
    const id=x=>x.Id||x.Key,have=new Set(b.map(id)),gone=a.filter(x=>!have.has(id(x)));
    if(gone.length>a.length*.03)r.push(gone.length+" of "+a.length+" entries of "+n+" gone at once: is the API complete?");}
  for(const n of ["affixes","affixes_riven"])fields("tiers",was[n].affixes.flatMap(a=>a.Tiers||[]),now[n].affixes.flatMap(a=>a.Tiers||[]));
  const d=x=>Object.keys((x.affixes.Drop||{}).TierByDepth||{}).length;
  if(d(was)&&!d(now))r.push("API file affixes: Drop.TierByDepth is gone");
  return[...new Set(r.concat(oddValues(now).slice(0,10)))];
}

/* ---- the safe part ----
   game: data/game.json. textsWith(name): the page files that name an item in their own words. */
export function safePart(was,now,game,textsWith=()=>[]){
  const by=(l,k="Id")=>new Map(l.map(x=>[x[k],x])),why=new Map(),hold=(t,id)=>{(why.get(t)||why.set(t,[]).get(t)).push(id);};
  /* known entries in their old order, then new ones; pick() gives the new entry, the old one, or nothing */
  const merge=(a,b,pick)=>{const o=by(a),n=by(b);return[...[...o].map(([i,x])=>pick(x,n.get(i))),...[...n].filter(([i])=>!o.has(i)).map(([,x])=>pick(undefined,x))].filter(Boolean);};
  const S=JSON.stringify,said=kindChanges(lineKinds({},was),lineKinds({},now),game.data.lid),changed=new Set(said.map(t=>t.split(" ")[1]));
  /* Quick Setup highlights the Grand Idol lines with the lowest weight (EZ_IDOLRARE in js/easy-gen.js): one that leaves this group could be hidden then, and a new lowest weight pushes out all others */
  const grand=was.affixes.affixes.filter(a=>/^idol_grand_/.test(a.Id)),low=Math.min(...grand.map(a=>a.Weight)),rare=new Set(grand.filter(a=>a.Weight===low).map(a=>a.Id));
  const affix=(x,y)=>{
    if(!y){hold("affix gone, stays on the page (old filters, Quick Setup, modules use it)",x.Id);return x;}
    if(changed.has(y.Id))return x;
    const id=y.Id.replace(/^riven95_/,"");
    if(!x||!(id in game.data.lid)){hold("new affix, needs a text and a look at the Quick Setup picks",y.Id);return x;}
    if(/^idol_grand_/.test(y.Id)&&(y.Weight<low||rare.has(y.Id)&&y.Weight>low)){hold("Grand Idol line changes which ones are the rarest, Quick Setup would stop marking some",y.Id+" ("+x.Weight+" -> "+y.Weight+")");return x;}
    return y;};
  const affixes={...now.affixes,affixes:merge(was.affixes.affixes,now.affixes.affixes,affix)},affixes_riven={...now.affixes_riven,affixes:merge(was.affixes_riven.affixes,now.affixes_riven.affixes,affix)};

  const names={bases:new Map(game.data.bases),reds:new Map(game.data.reds)};
  /* a new name is fine, unless our own texts still say the old one */
  const renamed=(k,x,y)=>{const o=names[k].get(y.Id);if(o===undefined||o===y.Name||y.Id==="hidden"||SECRET.test(y.Name))return y;
    const f=textsWith(o);if(!f.length)return y;hold("renamed, the old name is still in "+some(f,3),o+" -> "+y.Name);return{...y,Name:x?x.Name:o};};
  /* kind of item per id prefix, and the prefixes the importer has a group for */
  const pre=i=>i.replace(/_\d+$/,""),cls=new Map(was.item_bases.bases.map(b=>[pre(b.Id),b.Class])),group=new Set(game.baseGroups.flatMap(g=>g.rows.map(r=>pre(r[0]))));
  const plain=new Set(now.item_bases.bases.filter(b=>!/^(ct|ash|gm)_/.test(b.Id)).map(b=>b.Name));
  const bases=merge(was.item_bases.bases,now.item_bases.bases,(x,y)=>{
    if(!y){hold("base gone, stays on the page",x.Id);return x;}
    if(names.bases.has(y.Id)&&x){
      if(y.Class!==x.Class||y.Slot!==x.Slot){hold("base is another kind of item now",y.Id+" ("+x.Class+" -> "+y.Class+")");return x;}
      if(y.MergedInto!==x.MergedInto&&y.MergedInto){hold("base became part of another one, Quick Setup may name it",y.Id+" -> "+y.MergedInto);return x;}
      return renamed("bases",x,y);}
    if(y.Id==="hidden"||SECRET.test(y.Name))return y; /* left out by convert() */
    const v=/^(ct|ash|gm)_/.exec(y.Id),ok=v?v[1]==="gm"||plain.has(y.Name.replace(/^(Core Touched|Ashen) /,"")):group.has(pre(y.Id));
    if(!ok||!v&&cls.get(pre(y.Id))!==y.Class){hold("new base of a kind this page does not know",y.Id+" ("+y.Name+", "+y.Class+")");return x;}
    return y;});
  const has=new Set(bases.map(b=>b.Id));
  const uniques=merge(was.uniques.uniques,now.uniques.uniques,(x,y)=>{
    if(!y){hold("Unique gone, stays on the page",x.Id);return x;}
    if(!has.has(y.BaseId)){hold("Unique on a base that waits",y.Id);return x;}
    if(!x)return y;
    const z={...renamed("reds",x,y)};
    FLAGS.filter(f=>x[f]&&!y[f]).forEach(f=>{hold("Unique lost its "+f+" mark, keeps it here",y.Id);z[f]=x[f];});
    return z;});
  const hints=new Map(renamedAffixes(was.affixes.affixes,now.affixes.affixes));
  const held=said.concat([...why].map(([t,l])=>t+" ("+l.length+"): "+some(l)),[...hints].map(([o,n])=>"affix "+o+" is probably "+n+" now: add the pair to OLD_ID in js/patch-check.js"));
  return{held,set:{item_bases:{...now.item_bases,bases},uniques:{...now.uniques,uniques},affixes,affixes_riven,stat_text:now.stat_text}};
}
