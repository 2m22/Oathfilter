/* New game data from the Broken Oath public API -> this repo, checked. Run hourly by .github/workflows/patch-update.yml; the page itself never calls the API.
   Usage:  node tools/patch-auto.mjs [--last <report.json>] [--out <report.json>] [--force]
           node tools/patch-auto.mjs --fail "<reason>"   a check after the import failed: the report becomes "hand"
   --last   the report of the previous run: the same data_hash is never worked on twice (--force does it anyway)
   --out    where the new report goes (default tools/.patch/report.json)
   Writes data/game.json, data/patch-new.json, data/tier-ranges.json (all through tools/import-gamefiles.mjs), tools/line-kinds.json (what every affix means, to notice when a known id changes its meaning), the patch number in js/config.js and index.html, the item names in lang/*.json (tools/names-from-api.mjs), and the report.
   Report status:  "none" nothing new (no files written) · "ready" may go to test · "hand" a person has to look first (reasons in "hand")
   Exit code 0 for all three, 1 when the API or the importer failed (nothing is marked as done, the next run tries again). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {fileURLToPath,pathToFileURL} from "node:url";
import {API_BASE,getCached,checkIndex} from "./api-check.mjs";
import {API_ITEM_FILES,convert,kindChanges,lineKinds,oddValues,renamedAffixes,writeGameFolder} from "./api-to-gamefiles.mjs";
import {updateNames} from "./names-from-api.mjs";

const HERE=path.dirname(fileURLToPath(import.meta.url)),ROOT=path.join(HERE,"..");
const rd=f=>fs.readFileSync(path.join(ROOT,f),"utf8"),wr=(f,t)=>fs.writeFileSync(path.join(ROOT,f),t);
/* values the drop tester was measured against (js/drop-sim.js); a change there is a hint, the filter does not need it */
const DROP_FILES=["scaling","quality_stones","core_ruptures","runes"];
const FILTER_WORDS=/\b(loot ?)?filters?\b|\bsounds?\b|\bcolou?rs?\b|\bhex\b/i;

const KINDS="tools/line-kinds.json";
const WRITTEN=[KINDS,"data/game.json","data/patch-new.json","data/tier-ranges.json","js/config.js","index.html"];

/* one affix per line, so a diff names what changed */
export const fmtKinds=k=>"{\"schema\":"+JSON.stringify(k.schema)+",\"rules_version\":"+JSON.stringify(k.rules_version)+",\"lines\":{\n"+Object.entries(k.lines).map(([i,s])=>JSON.stringify(i)+":"+JSON.stringify(s)).join(",\n")+"\n}}\n";

/* importer notes that are only information: the entry was placed without guessing */
const FINE=/^bases: new base \S+ \(.*\) placed in |^bases: new variant \S+ -> base (?!\?)\S|^bases: Great Idol \(idol_great\) kept/;
export const handNotes=(notes,before)=>{const old=new Set(before);return notes.filter(n=>!old.has(n)&&!FINE.test(n));};
export const notesOf=md=>{const i=md.indexOf("\n## Check by hand");return i<0?[]:md.slice(i).split("\n").filter(l=>l.startsWith("- ")).map(l=>l.slice(2));};

/* what changed between two game.json, for the report and for the checks no test does */
export function compare(a,b){
  const pairs=k=>[new Map(a.data[k]),new Map(b.data[k])],out={};
  for(const k of ["bases","reds"]){const [x,y]=pairs(k);
    out[k]={added:[...y].filter(([i])=>!x.has(i)).map(e=>e[1]),gone:[...x].filter(([i])=>!y.has(i)).map(e=>e[1]),renamed:[...y].filter(([i,n])=>x.has(i)&&x.get(i)!==n).map(([i,n])=>[x.get(i),n])};}
  const la=Object.keys(a.data.lid),lb=Object.keys(b.data.lid);
  out.lines={added:lb.filter(i=>!(i in a.data.lid)),gone:la.filter(i=>!(i in b.data.lid))};
  const S=JSON.stringify,by=k=>new Map(a[k].map(x=>[x.id,S(x)]));
  for(const k of ["uniques","affixes"]){const m=by(k);out[k]=b[k].filter(x=>m.has(x.id)&&m.get(x.id)!==S(x)).length;}
  out.same=S({...a,source:0})===S({...b,source:0});
  return out;
}

/* moved: [old affix id, new one] pairs from renamedAffixes, a hint for the person who looks */
export function reasons(c,a,texts,moved=[]){
  const to=new Map(moved);
  const r=[];
  c.lines.added.forEach(i=>r.push("new affix "+i+": check its text and the Quick Setup picks"));
  c.lines.gone.forEach(i=>r.push("affix id gone: "+i+" (old filters, Quick Setup, modules)"+(to.has(i)?", same kind of line as the new "+to.get(i)+": add the pair to OLD_ID in js/patch-check.js":"")));
  for(const k of ["bases","reds"]){
    if(c[k].gone.length>a.data[k].length*.03)r.push(c[k].gone.length+" "+k+" gone at once: is the API complete?");
    c[k].renamed.forEach(([o,n])=>{const f=Object.keys(texts).filter(t=>texts[t].includes(o));if(f.length)r.push("renamed: "+o+" -> "+n+", old name still in "+f.slice(0,3).join(", ")+(f.length>3?" and "+(f.length-3)+" more":""));});
  }
  return r;
}

/* English, for the players; a draft for the CHANGELOG at the merge */
export function changelogDraft(patch,c){
  const n=(k,w)=>c[k].added.length?[c[k].added.length+" new "+w+(c[k].added.length>1?"s":"")+": "+c[k].added.slice(0,12).join(", ")+(c[k].added.length>12?" and more":"")]:[];
  return["Game data updated to patch "+patch+".",...n("reds","Unique"),...n("bases","base"),...(c.lines.added.length?[c.lines.added.length+" new affix line"+(c.lines.added.length>1?"s":"")]:[])];
}

export function setPatch(build,date){
  const cfg=rd("js/config.js"),c2=cfg.replace(/DATA_BUILD=Object\.freeze\(\{.*?\}\)/,'DATA_BUILD=Object.freeze({build:'+build+',source:"Broken Oath public API (patch '+build+')",read:"'+date+'",apiChecked:'+build+'})');
  const old=+(cfg.match(/DATA_BUILD=Object\.freeze\(\{build:(\d+)/)||[])[1];
  if(!old||c2===cfg&&old!==build)throw new Error("DATA_BUILD not found in js/config.js");
  wr("js/config.js",c2);
  wr("index.html",rd("index.html").replace(new RegExp("patch "+old+"\\b","g"),"patch "+build));
}

function importer(dir,extra=[]){
  const r=spawnSync(process.execPath,[path.join(HERE,"import-gamefiles.mjs"),dir,...extra],{encoding:"utf8",maxBuffer:1<<28});
  if(r.status>1||!r.stdout.startsWith("# Game data import report"))throw new Error("importer: "+(r.stderr||"").trim().split("\n").slice(0,6).join(" / "));
  return r.stdout;
}

export async function main(argv,f=fetch){
  const opt=k=>{const i=argv.indexOf(k);return i>=0?argv[i+1]:null;};
  const outFile=path.resolve(opt("--out")||path.join(HERE,".patch","report.json")),lastFile=opt("--last");
  if(argv.includes("--fail")){const r=JSON.parse(fs.readFileSync(outFile,"utf8"));r.status="hand";r.hand=(r.hand||[]).concat(opt("--fail"));fs.writeFileSync(outFile,JSON.stringify(r,null,1)+"\n");console.log("hand: "+opt("--fail"));return 0;}
  const last=lastFile&&fs.existsSync(lastFile)?JSON.parse(fs.readFileSync(lastFile,"utf8")||"{}"):{};
  const finish=r=>{fs.mkdirSync(path.dirname(outFile),{recursive:true});fs.writeFileSync(outFile,JSON.stringify(r,null,1)+"\n");console.log(r.status+(r.patch?" (patch "+r.patch+")":""));(r.hand||[]).concat(r.look||[]).forEach(x=>console.log("- "+x));return 0;};
  const get=async(p,again=2)=>{try{return(await getCached(API_BASE+p,null,f)).data;}catch(e){if(!again||/HTTP 4/.test(e.message))throw e;await new Promise(r=>setTimeout(r,3000));return get(p,again-1);}};

  const index=checkIndex(await get("game-data/index.json")),build=index.game_build,hash=index.data_hash;
  const before=JSON.parse(rd("data/game.json")),from=before.source.build;
  if(index.build_pending||build<from||!argv.includes("--force")&&last.hash===hash)return finish({...last,status:"none"});

  const load=async(dir,q="")=>Object.fromEntries(await Promise.all(API_ITEM_FILES.map(async n=>[n,await get(dir+n+".json"+q)])));
  const api=await load("game-data/","?v="+encodeURIComponent(hash)),c=convert(api,before);
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"of-patch-"));
  try{
    const kept=Object.fromEntries(WRITTEN.map(n=>[n,rd(n)])),ranges=()=>new Map(Object.entries(JSON.parse(rd("data/tier-ranges.json")))),r0=ranges();
    const date=String(index.game_data_updated_at||new Date().toISOString()).slice(0,10);
    if(!/^\d{4}-\d\d-\d\d$/.test(date))throw new Error("API format: game_data_updated_at");
    /* notes the importer already has for the build we are on are old news */
    let known=[],was=null;
    try{was=await load("static/b"+from+"/");writeGameFolder(path.join(tmp,"old"),convert(was,before));known=notesOf(importer(path.join(tmp,"old")));}
    catch(e){if(!/HTTP 4/.test(e.message))throw e;console.log("no archive of build "+from+" to compare the notes with: "+e.message);}
    writeGameFolder(path.join(tmp,"new"),c);
    const notes=notesOf(importer(path.join(tmp,"new"),["--write","--build",String(build),"--read",date,"--api"]));
    setPatch(build,date);
    const kinds=lineKinds(index,api),meaning=kindChanges(JSON.parse(kept[KINDS]),kinds,before.data.lid);
    wr(KINDS,fmtKinds(kinds));
    const after=JSON.parse(rd("data/game.json")),cmp=compare(before,after);
    const moved=[...ranges()].filter(([i,v])=>r0.has(i)&&r0.get(i)!==v).length;
    /* item names in the other languages; without them the patch still works, the page shows the old name or the English one */
    let names={added:0,changed:0,gone:0},noNames="";
    try{names=await updateNames(get,{build,hash,data:after.data,write:true});}catch(e){noNames=e.message;}
    /* same patch, same values: the API only packed its files again */
    if(build===from&&cmp.same&&!moved&&!meaning.length&&!(names.added+names.changed+names.gone)){if(noNames)throw new Error("item names: "+noNames);WRITTEN.forEach(n=>wr(n,kept[n]));return finish({status:"none",patch:build,from,hash,at:new Date().toISOString()});}
    const texts=Object.fromEntries(["lang","js"].flatMap(d=>fs.readdirSync(path.join(ROOT,d)).filter(n=>/\.(json|js)$/.test(n)).map(n=>[d+"/"+n,rd(d+"/"+n)])).concat([["index.html",rd("index.html")],["data/easy-mode.json",rd("data/easy-mode.json")]]));
    /* an importer note about an affix that "reasons" names already says nothing new */
    const own=oddValues(api).slice(0,10).concat(meaning,reasons(cmp,before,texts,was?renamedAffixes(was.affixes.affixes,api.affixes.affixes):[])),hand=own.concat(handNotes(notes,known).filter(n=>!/^lines: new (line|picker line)/.test(n)||!cmp.lines.added.length));
    const look=[];
    if(build!==from){
      const diff=(await Promise.all(DROP_FILES.map(async n=>{try{const [a,b]=await Promise.all([get("static/b"+from+"/"+n+".json"),get("game-data/"+n+".json?v="+encodeURIComponent(hash))]);return JSON.stringify(a)===JSON.stringify(b)?"":n;}catch{return n+" (not compared)";}}))).filter(Boolean);
      if(diff.length)look.push("drop tester: values changed in "+diff.join(", "));
      look.push("patch notes are only in the game: look for filter changes (own sounds, free colours)");
    }
    const said=(index.notes||[]).filter(n=>FILTER_WORDS.test(n));
    if(said.length)look.push("the API notes name the filter: "+said[0].slice(0,200));
    if(noNames)look.push("item names in other languages not updated ("+noNames+"): run node tools/names-from-api.mjs --write");
    if(c.secret.length)look.push(c.secret.length+" secret entries left out");
    if(cmp.reds.added.length||cmp.bases.added.length)look.push("new items have no game picture yet");
    return finish({status:hand.length?"hand":"ready",patch:build,from,hash,read:date,at:new Date().toISOString(),same:cmp.same,
      count:{newReds:cmp.reds.added.length,newBases:cmp.bases.added.length,newLines:cmp.lines.added.length,gone:cmp.reds.gone.length+cmp.bases.gone.length+cmp.lines.gone.length,changedReds:cmp.uniques,changedAffixes:cmp.affixes,changedRanges:moved,newNames:names.added,changedNames:names.changed},
      hand,look,changelog:changelogDraft(build,cmp)});
  }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)
  main(process.argv.slice(2)).then(c=>{process.exitCode=c;},e=>{console.error("patch update failed: "+e.message);process.exitCode=1;});
