/* New game data from the Broken Oath public API -> this repo, checked. Run hourly by .github/workflows/patch-update.yml; the page itself never calls the API.
   Usage:  node tools/patch-auto.mjs [--last <report.json>] [--out <report.json>] [--force] [--all]
           node tools/patch-auto.mjs --fail "<reason>"   a check after the import failed: the report becomes "hand"
           node tools/patch-auto.mjs --may-live          prints "auto" when the safe part may go live without a click (tools/patch-trials.json), else "no"
           node tools/patch-auto.mjs --live click|auto   the candidate goes live: CHANGELOG entry; a click also counts as a good trial patch
   --last   the report of the previous run: the same API data on the same page data is never worked on twice (--force does it anyway)
   --out    where the new report goes (default tools/.patch/report.json)
   --all    for a person who finishes a patch: takes everything, also what normally waits; the report then lists what to fix by hand
   Without --all only the safe part is taken (tools/patch-safe.mjs): values, weights, flags, new Uniques, new bases of a known group. What needs a decision keeps its old entry and is listed in "held".
   Writes data/game.json, data/patch-new.json, data/tier-ranges.json (all through tools/import-gamefiles.mjs), tools/api-raw/ (the API files the page is built on), the patch number in js/config.js and index.html, the item names in lang/*.json (tools/names-from-api.mjs), and the report.
   Report status:  "none" nothing new (no files written) · "ready" the safe part may go on · "hand" a person has to look first (reasons in "hand")
   Exit code 0 for all three, 1 when the API or the importer failed (nothing is marked as done, the next run tries again). */
import fs from "node:fs";
import os from "node:os";
import {createHash} from "node:crypto";
import path from "node:path";
import {spawn,spawnSync} from "node:child_process";
import {fileURLToPath,pathToFileURL} from "node:url";
import {API_BASE,getCached,checkIndex} from "./api-check.mjs";
import {API_ITEM_FILES,convert,kindChanges,lineKinds,renamedAffixes,writeGameFolder} from "./api-to-gamefiles.mjs";
import {RAW_FILES,breaks,rawTexts,readRaw,safePart} from "./patch-safe.mjs";
import {updateNames} from "./names-from-api.mjs";

const HERE=path.dirname(fileURLToPath(import.meta.url)),ROOT=path.join(HERE,"..");
const rd=f=>fs.readFileSync(path.join(ROOT,f),"utf8"),wr=(f,t)=>fs.writeFileSync(path.join(ROOT,f),t);
/* values the drop tester was measured against (js/drop-sim.js); a change there is a hint, the filter does not need it */
const DROP_FILES=["scaling","quality_stones","core_ruptures","runes"];
const FILTER_WORDS=/\b(loot ?)?filters?\b|\bsounds?\b|\bcolou?rs?\b|\bhex\b/i;

const WRITTEN=[...RAW_FILES,"data/game.json","data/patch-new.json","data/tier-ranges.json","js/config.js","index.html"];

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

/* Mathies, 02.01.2027: the safe part may go live without a click once two real patches were checked by a person and started by hand.
   "passed" holds these patches. One turned out bad: delete its line. To switch the automatic off: a high "need". */
const TRIALS="tools/patch-trials.json";
export const mayGoLive=t=>Number.isInteger(t.need)&&t.need>0&&Array.isArray(t.passed)&&new Set(t.passed.map(x=>x.patch)).size>=t.need;
/* a new patch counts once, a repair of the same patch does not */
export const addTrial=(t,r,date)=>r.patch===r.from||t.passed.some(x=>x.patch===r.patch)?t:{...t,passed:[...t.passed,{patch:r.patch,date}]};
export const fmtTrials=t=>JSON.stringify(t,null,1)+"\n";

/* What the filters decide (Quick Setup, builds, modules, rules, example drops), before and after. Some of it follows the data on purpose: a Grand Idol
   line that got rare is highlighted. But no patch may make an item vanish that was shown before: that stops it.
   One line per question from tests/logic-decisions.mjs --on; indented lines are only the wording of the rules, and a score of a suggested pick is no decision. */
export const answers=t=>t.split("\n").reduce((o,l)=>{if(l.startsWith("## "))o.sec=l.slice(3);else if(l&&!l.startsWith(" ")&&!l.includes(" | suggested picks: "))o.l.push(o.sec+": "+l);return o;},{sec:"",l:[]}).l;
export function compareAnswers(a,b){
  const split=l=>l.split(" | gone:"),bits=s=>Buffer.from(s||"","base64"),drops=l=>/^The pinned drops[^:]*: ([HSLBV$. ]+) \| /.exec(l);
  const name=l=>drops(l)?l.slice(drops(l)[0].length):l.split(" | ")[0],changed=[],worse=[];
  if(a.length!==b.length)return{changed:b,worse:["other questions than before"]};
  b.forEach((y,i)=>{const x=a[i];if(x===y)return;const [tx,gx]=split(x),[ty,gy]=split(y);changed.push(ty);
    const o=bits(gx),n=bits(gy),dx=drops(x),dy=drops(y),lost=c=>"H$V".includes(c);
    const fine=name(tx)===name(ty)&&(gy?o.length===n.length&&n.every((v,k)=>!(v&~o[k])):dx&&dy?[...dy[1]].every((c,k)=>!lost(c)||lost(dx[1][k])):false);
    if(!fine)worse.push(ty);});
  return{changed,worse};
}
async function decisionsChanged(tmp,kept){
  const on=(n,text)=>{const d=path.join(tmp,n);fs.mkdirSync(d);for(const f of ["game.json","patch-new.json"])fs.writeFileSync(path.join(d,f),text("data/"+f));
    return new Promise((done,no)=>{const p=spawn(process.execPath,[path.join(ROOT,"tests/logic-decisions.mjs"),"--on",d],{stdio:["ignore","pipe","ignore"]});let t="";p.stdout.setEncoding("utf8").on("data",x=>{t+=x;});p.on("error",no);p.on("close",c=>{const l=answers(t);c||l.length<1000?no(new Error("tests/logic-decisions.mjs --on failed")):done(l);});});};
  return compareAnswers(...await Promise.all([on("decide-old",f=>kept[f]),on("decide-new",rd)]));
}

/* the draft as the newest entry of CHANGELOG.md; a second one on the same day gets a number, as by hand */
export function addChangelog(text,draft,date){
  const n=text.split("\n").filter(l=>l==="## "+date||l.startsWith("## "+date+" (")).length,i=text.indexOf("\n## ");
  if(i<0)throw new Error("CHANGELOG.md has no entry yet");
  return text.slice(0,i+1)+"## "+date+(n?" ("+(n+1)+")":"")+"\n\n### Changed\n"+draft.map(l=>"- "+l+"\n").join("")+text.slice(i);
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
  if(argv.includes("--may-live")){console.log(mayGoLive(JSON.parse(rd(TRIALS)))?"auto":"no");return 0;}
  if(argv.includes("--live")){
    const r=JSON.parse(fs.readFileSync(outFile,"utf8")),day=new Date().toISOString().slice(0,10);
    wr("CHANGELOG.md",addChangelog(rd("CHANGELOG.md"),r.changelog,day));
    if(opt("--live")==="click")wr(TRIALS,fmtTrials(addTrial(JSON.parse(rd(TRIALS)),r,day)));
    return 0;}
  const last=lastFile&&fs.existsSync(lastFile)?JSON.parse(fs.readFileSync(lastFile,"utf8")||"{}"):{};
  const finish=r=>{fs.mkdirSync(path.dirname(outFile),{recursive:true});fs.writeFileSync(outFile,JSON.stringify(r,null,1)+"\n");console.log(r.status+(r.patch?" (patch "+r.patch+")":""));(r.hand||[]).concat((r.held||[]).map(x=>"waits: "+x),r.look||[]).forEach(x=>console.log("- "+x));return 0;};
  const get=async(p,again=2)=>{try{return(await getCached(API_BASE+p,null,f)).data;}catch(e){if(!again||/HTTP 4/.test(e.message))throw e;await new Promise(r=>setTimeout(r,3000));return get(p,again-1);}};

  const index=checkIndex(await get("game-data/index.json")),build=index.game_build,hash=index.data_hash;
  const before=JSON.parse(rd("data/game.json")),from=before.source.build,all=argv.includes("--all");
  /* what is compared with what: when a person finishes the patch, the page data changes and the next run looks again */
  const seen=createHash("sha256").update(hash+RAW_FILES.map(rd).join("")).digest("hex").slice(0,16);
  if(index.build_pending||build<from||!argv.includes("--force")&&!all&&last.seen===seen)return finish({...last,status:"none"});

  const load=async(dir,q="")=>Object.fromEntries(await Promise.all(API_ITEM_FILES.map(async n=>[n,await get(dir+n+".json"+q)])));
  const now=await load("game-data/","?v="+encodeURIComponent(hash)),was=readRaw(ROOT);now.index=index;
  const texts=Object.fromEntries(["lang","js"].flatMap(d=>fs.readdirSync(path.join(ROOT,d)).filter(n=>/\.(json|js)$/.test(n)).map(n=>[d+"/"+n,rd(d+"/"+n)])).concat([["index.html",rd("index.html")],["data/easy-mode.json",rd("data/easy-mode.json")]]));
  const stop=breaks(was,now),base={patch:build,from,hash,seen,at:new Date().toISOString()};
  if(stop.length&&!all)return finish({status:"hand",...base,hand:stop,held:[],look:["nothing was taken; to work on it: node tools/patch-auto.mjs --all"]});
  const {held,set:api}=all?{held:[],set:now}:safePart(was,now,before,o=>Object.keys(texts).filter(t=>texts[t].includes(o)));
  const c=convert(api,before);
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"of-patch-"));
  try{
    const kept=Object.fromEntries(WRITTEN.map(n=>[n,rd(n)])),ranges=()=>new Map(Object.entries(JSON.parse(rd("data/tier-ranges.json")))),r0=ranges();
    const date=String(index.game_data_updated_at||new Date().toISOString()).slice(0,10);
    if(!/^\d{4}-\d\d-\d\d$/.test(date))throw new Error("API format: game_data_updated_at");
    /* notes the importer already has for the data we are on are old news */
    writeGameFolder(path.join(tmp,"old"),convert(was,before));const known=notesOf(importer(path.join(tmp,"old")));
    writeGameFolder(path.join(tmp,"new"),c);
    const notes=notesOf(importer(path.join(tmp,"new"),["--write","--build",String(build),"--read",date,"--api"]));
    setPatch(build,date);
    const meaning=kindChanges(lineKinds(was.index,was),lineKinds(index,api),before.data.lid);
    Object.entries(rawTexts(index,api)).forEach(([f,t])=>wr(f,t));
    const after=JSON.parse(rd("data/game.json")),cmp=compare(before,after);
    const moved=[...ranges()].filter(([i,v])=>r0.has(i)&&r0.get(i)!==v).length;
    /* item names in the other languages; without them the patch still works, the page shows the old name or the English one */
    let names={added:0,changed:0,gone:0},noNames="";
    try{names=await updateNames(get,{build,hash,data:after.data,write:true});}catch(e){noNames=e.message;}
    /* same patch, same values: the API only packed its files again */
    if(!all&&build===from&&cmp.same&&!moved&&!meaning.length&&!(names.added+names.changed+names.gone)){if(noNames)throw new Error("item names: "+noNames);WRITTEN.forEach(n=>wr(n,kept[n]));return finish({status:"none",...base,held});}
    /* an importer note about an affix that "reasons" names already says nothing new */
    const own=[...new Set(stop.concat(meaning,reasons(cmp,before,texts,renamedAffixes(was.affixes.affixes,api.affixes.affixes))))],hand=own.concat(handNotes(notes,known).filter(n=>!/^lines: new (line|picker line)/.test(n)||!cmp.lines.added.length));
    let other={changed:[],worse:[]};if(!all&&!hand.length&&!cmp.same)try{other=await decisionsChanged(tmp,kept);}catch(e){hand.push(e.message);}
    if(other.worse.length)hand.push("with the new data the filters hide items they showed before ("+other.worse.length+" answers), first: "+other.worse[0].slice(0,140));
    const look=[];
    if(other.changed.length&&!other.worse.length)look.push("Quick Setup follows the new drop weights ("+other.changed.length+" answers changed, nothing is hidden that was shown), first: "+other.changed[0].slice(0,140));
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
    return finish({status:hand.length?"hand":"ready",...base,read:date,same:cmp.same,
      count:{newReds:cmp.reds.added.length,newBases:cmp.bases.added.length,newLines:cmp.lines.added.length,gone:cmp.reds.gone.length+cmp.bases.gone.length+cmp.lines.gone.length,changedReds:cmp.uniques,changedAffixes:cmp.affixes,changedRanges:moved,newNames:names.added,changedNames:names.changed},
      hand,held,look,changelog:changelogDraft(build,cmp)});
  }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)
  main(process.argv.slice(2)).then(c=>{process.exitCode=c;},e=>{console.error("patch update failed: "+e.message);process.exitCode=1;});
