/* Page translations (lang/<code>.json, "ui3": {"English text": "translation"}) and the game-term glossary.
     node tools/i18n.mjs check [--verbose]     errors: extra keys, placeholders, empty values; counts open translations; glossary hints (exit 1 on errors)
     node tools/i18n.mjs check --strict        before a merge to main: an open translation is an error too
     node tools/i18n.mjs todo [--lang de,fr]   JSON of English keys without a translation, per language, with glossary hints
     node tools/i18n.mjs split [--out dir]     the same, cut into job files of a few languages each, one per parallel translator (see CONTRIBUTING.md)
     node tools/i18n.mjs fmt                   rewrites every lang file in the standard layout (one entry per line, so git can merge two branches)
     node tools/i18n.mjs unused [--delete]     ui3 keys whose text (or every fixed fragment around {n}-style placeholders) is nowhere in js/ or index.html; --delete removes them from every language
     node tools/i18n.mjs apply <file.json ...> adds or replaces translations: {"de": {"English": "Deutsch"}, ...}; refuses placeholder mismatches
     node tools/i18n.mjs align [--write]       lists (and writes) the mechanical game-word fixes in ALIGN (wrong spelling or machine word -> the game's word)
     node tools/i18n.mjs glossary [--write]    rebuilds data/i18n-glossary.json from the game's own words (ui2 in every lang file)
     node tools/i18n.mjs harvest --lang de     opens the page (Playwright, same OF_* variables as tests/ui-smoke.mjs) and lists visible English text without a ui3 entry
   Reference: lang/de.json has every ui3 key. On test the other languages may lag (the page shows English); main needs all of them
   (.github/workflows/pages.yml runs check --strict there).
   Thai (th) stays English on purpose. About and help texts stay English (harvest skips them); the Guide is translated.
   Translations made with DeepL: give DeepL whole sentences, keep {n}-style placeholders, then run check; game terms come from the glossary,
   not from DeepL (DeepL turned "Drop" into "Tropfen" and "Item level" into "Artikelebene"). */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const LANG_DIR=path.join(ROOT,"lang"),GLOSSARY=path.join(ROOT,"data","i18n-glossary.json");
const REF="de",SKIP_LANG=new Set(["th"]);
/* one entry per line: two branches that add texts then merge in git without redoing the translations */
export const langText=j=>JSON.stringify(j,null,1)+"\n";
const args=process.argv.slice(2),cmd=args[0]||"check",opt=k=>{const i=args.indexOf(k);return i>=0?args[i+1]:null;},flag=k=>args.includes(k);

export const langCodes=()=>fs.readdirSync(LANG_DIR).filter(f=>f.endsWith(".json")).map(f=>f.slice(0,-5)).sort();
export const readLang=c=>JSON.parse(fs.readFileSync(path.join(LANG_DIR,c+".json"),"utf8"));
export const placeholders=s=>(String(s).match(/\{\w+\}/g)||[]).slice().sort().join(",");

/* game terms: English label -> ui2 key. The words are the game's own (its loot filter and tooltips), one per language. */
const TERMS=[["Item level","itemlevel"],["Requires level","requireslevel"],["Sockets","sockets"],["Grade","grade"],["Normal","normal"],["Magic","magic"],["Rare","rare"],["Unique","unique"],
  ["Truesworn","truesworn"],["Unsworn","unsworn"],["Core-touched","core-touched"],["Jewel","jewel"],["If equipped","if equipped"],["Oathword base","oathword base"],["Rune bases","rune bases"],["Idol","idol"],["Red","red"],["Loot filter rule","rule"]];
export function buildGlossary(){
  const codes=langCodes().filter(c=>!SKIP_LANG.has(c)),L=Object.fromEntries(codes.map(c=>[c,readLang(c).ui2||{}]));
  return{_doc:"Game terms in every page language, taken from the game's own texts (ui2 in lang/<code>.json). Use these words in ui3 translations instead of a machine translation. Rebuilt by: node tools/i18n.mjs glossary --write",
    terms:TERMS.map(([en,k])=>({en,key:k,tr:Object.fromEntries(codes.filter(c=>L[c][k]).map(c=>[c,L[c][k]]))}))};
}
const fmtGlossary=g=>"{\n \"_doc\": "+JSON.stringify(g._doc)+",\n \"terms\": [\n"+g.terms.map(t=>"  "+JSON.stringify(t)).join(",\n")+"\n ]\n}\n";
export const glossaryText=()=>fmtGlossary(buildGlossary());

/* glossary hints for one English key: terms in it and the game's word in this language */
const termRe=en=>new RegExp("(^|[^A-Za-z])"+en.replace(/[-]/g,"\\-")+"s?(?![A-Za-z])","i");
export function hints(key,code,gl){return gl.terms.filter(t=>t.tr[code]&&termRe(t.en).test(key)).map(t=>({en:t.en,game:t.tr[code]}));}
/* Community terms the page may keep in English inside a translation (players use them so): "Uniques", "Reds", "Truesworn", "Rare-Basen".
   A translation that keeps one of these English words (any plural or compound form) is accepted for that term. */
export const ALLOW_EN={Unique:/\bunique/i,Red:/\breds?\b|\bred[-\s]/i,Truesworn:/truesworn/i,Rare:/\brare[-\s]|\brares?\b/i};
/* a translation that names the term but not with the game's word (inflection allowed: the game word or its stem must appear) */
export function glossaryMiss(key,val,code,gl){
  return hints(key,code,gl).filter(h=>{const v=String(val).toLowerCase(),g=h.game.toLowerCase();if(v.includes(g))return false;
    if(ALLOW_EN[h.en]&&ALLOW_EN[h.en].test(String(val)))return false;
    /* inflection: every word of the game term, cut by its ending (2 letters from 6 up, 1 letter from 4 up), must appear */
    const cut=w=>w.length>5?w.slice(0,-2):w.length>3?w.slice(0,-1):w;return !g.split(/\s+/).every(w=>v.includes(cut(w)));});
}
/* mechanical fixes: a wrong spelling or a machine word for a game term, replaced by the game's word (glossary). [lang, wrong, right] */
export const ALIGN=[
  ["de","Kern-berührt","Kernberührt"],["de","Artikelebene","Gegenstandsstufe"],
  ["fr","Touché par le Cœur","Touché par le Noyau"],
  ["ja","コア接触","コアタッチ"],["ja","アイドル","偶像"],["ja","ルーンのベース","ルーンベース"],["ja","のレッドのみ","の赤のみ"]
];
/* the ui3 values ALIGN would change: [lang, key, old, new] */
export function alignPlan(){const out=[];for(const [c,wrong,right] of ALIGN){const u=readLang(c).ui3||{};for(const [k,v] of Object.entries(u))if(v.includes(wrong))out.push([c,k,v,v.split(wrong).join(right)]);}return out;}

/* ---- check ---- */
export function check(strict=false){
  const errors=[],warn=[],open=[],codes=langCodes(),ref=readLang(REF).ui3||{},refKeys=Object.keys(ref),gl=buildGlossary();
  for(const c of codes){
    let j;try{j=readLang(c);}catch(e){errors.push(c+": not valid JSON ("+e.message+")");continue;}
    if(fs.readFileSync(path.join(LANG_DIR,c+".json"),"utf8").replace(/\r\n/g,"\n")!==langText(j))errors.push(c+": not in the standard layout (node tools/i18n.mjs fmt)");
    if(SKIP_LANG.has(c)){if(j.ui3&&Object.keys(j.ui3).length)errors.push(c+": has ui3 entries, but this language stays English");continue;}
    const u=j.ui3||{};
    refKeys.filter(k=>!(k in u)).forEach(k=>(strict?errors:open).push(c+": missing \""+k+"\""));
    Object.keys(u).filter(k=>!(k in ref)).forEach(k=>errors.push(c+": extra key \""+k+"\" (not in "+REF+")"));
    for(const [k,v] of Object.entries(u)){
      if(typeof v!=="string"||!v.trim())errors.push(c+": empty translation for \""+k+"\"");
      else if(placeholders(k)!==placeholders(v))errors.push(c+": placeholders differ in \""+k+"\" ("+placeholders(k)+" vs "+placeholders(v)+")");
      else glossaryMiss(k,v,c,gl).forEach(h=>warn.push({lang:c,key:k,val:v,term:h.en,game:h.game}));
    }
  }
  return{errors,warn,open};
}

/* ---- apply ---- */
/* a new key goes in front of the first key that sorts after it: additions of two branches then land on different lines */
function insert(obj,k,v){const e=Object.entries(obj),i=e.findIndex(([x])=>x>k);e.splice(i<0?e.length:i,0,[k,v]);return Object.fromEntries(e);}
export function applyTranslations(data,dir=LANG_DIR){
  /* all languages are prepared and checked first; files are written only when every one is fine */
  const rl=c=>JSON.parse(fs.readFileSync(path.join(dir,c+".json"),"utf8")),ref=rl(REF).ui3||{},out=[],writes=[];
  for(const [c,tr] of Object.entries(data)){
    if(SKIP_LANG.has(c))throw new Error(c+" stays English");
    const file=path.join(dir,c+".json");if(!fs.existsSync(file))throw new Error("no lang/"+c+".json");
    const j=rl(c);if(!j.ui3)throw new Error(c+": no ui3 block");
    for(const [k,v] of Object.entries(tr)){
      if(typeof v!=="string"||!v.trim())throw new Error(c+": empty translation for "+k);
      if(placeholders(k)!==placeholders(v))throw new Error(c+": placeholders differ in \""+k+"\"");
      if(c!==REF&&!(k in ref)&&!(data[REF]&&k in data[REF]))throw new Error(c+": \""+k+"\" is not a "+REF+" key; add it to "+REF+" in the same file");
      if(Object.prototype.hasOwnProperty.call(j.ui3,k))j.ui3[k]=v;else j.ui3=insert(j.ui3,k,v);
      out.push(c+": "+k);
    }
    writes.push([file,langText(j)]);
  }
  writes.forEach(([f,t])=>fs.writeFileSync(f,t));
  return out;
}

/* ---- todo / split ---- */
function missing(codes){
  const ref=readLang(REF).ui3,out={};
  codes.filter(c=>!SKIP_LANG.has(c)).forEach(c=>{const u=readLang(c).ui3||{},m=Object.keys(ref).filter(k=>!(k in u));if(m.length)out[c]=m;});
  return out;
}
/* job files for parallel translators: about 200 translations each, at most 7 jobs, every language in exactly one */
export function jobs(miss,gl){
  const codes=Object.keys(miss),total=codes.reduce((n,c)=>n+miss[c].length,0),count=Math.min(7,codes.length,Math.ceil(total/200));
  return Array.from({length:count},(_,i)=>{
    const langs=codes.filter((c,x)=>x%count===i),keys=[...new Set(langs.flatMap(c=>miss[c]))];
    return{langs,texts:keys.map(k=>{const game={};langs.forEach(c=>hints(k,c,gl).forEach(h=>{(game[h.en]=game[h.en]||{})[c]=h.game;}));
      return Object.keys(game).length?{en:k,game}:{en:k};})};
  });
}

/* ---- harvest: English text the page shows in a language without a ui3 entry ---- */
async function harvest(code){
  let chromium;try{const m=await import(process.env.OF_PLAYWRIGHT?pathToFileURL(process.env.OF_PLAYWRIGHT).href:"playwright");chromium=m.chromium||m.default.chromium;}
  catch(e){console.error("harvest needs Playwright (see tests/ui-smoke.mjs)");process.exit(2);}
  const http=await import("node:http");const MIME={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".svg":"image/svg+xml",".png":"image/png"};
  const rootPrefix=path.resolve(ROOT)+path.sep;
  const server=http.createServer((q,r)=>{
    let reqPath;
    try{reqPath=decodeURIComponent((q.url||"/").split("?")[0]);}
    catch(e){r.writeHead(400);r.end();return;}
    const rel=reqPath.replace(/\/$/,"/index.html").replace(/^\/+/,"");
    const p=path.resolve(ROOT,rel);
    if(!p.startsWith(rootPrefix)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);r.end();return;}
    r.writeHead(200,{"Content-Type":MIME[path.extname(p)]||"application/octet-stream"});fs.createReadStream(p).pipe(r);
  });
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const browser=await chromium.launch(),page=await browser.newPage();
  const local=n=>process.env[n]&&fs.existsSync(process.env[n])?fs.readFileSync(process.env[n],"utf8"):null;
  await page.route(/cdn\.jsdelivr\.net\/npm\/vue@/,async r=>{const b=local("OF_VUE_FILE");b!==null?r.fulfill({body:b,contentType:"text/javascript"}):r.continue();});
  await page.route(/(sortablejs|fonts\.googleapis|fonts\.gstatic)/,r=>r.fulfill({body:"",contentType:"text/plain"}));
  await page.addInitScript(c=>{try{localStorage.setItem("oathfilter-lang",c);}catch(e){}},code);
  await page.goto("http://127.0.0.1:"+server.address().port+"/index.html");await page.waitForTimeout(1200);
  const seen=new Set();
  const collect=async()=>{const l=await page.evaluate(()=>{const out=[],SKIP=/^(SCRIPT|STYLE|TEXTAREA|CODE|PRE)$/,EN=/^p-about$/;
    const vis=el=>{for(let e=el;e;e=e.parentElement){if(e.hidden||e.id&&EN.test(e.id)||e.hasAttribute&&e.hasAttribute("data-noi18n")||e.classList&&e.classList.contains("helppop"))return false;}return true;};
    const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||SKIP.test(p.tagName)||!vis(p))continue;const t=n.nodeValue.replace(/\s+/g," ").trim();if(/[A-Za-z]{2}/.test(t)&&n.__t===undefined)out.push(t);}
    document.querySelectorAll("[title],[aria-label],[placeholder]").forEach(e=>{if(!vis(e))return;["title","aria-label","placeholder"].forEach(a=>{const v=e.getAttribute(a);if(v&&/[A-Za-z]{3}/.test(v)&&!(e.__a&&e.__a[a]))out.push(v.trim());});});return out;});
    l.forEach(t=>seen.add(t));};
  await collect();
  for(const tab of await page.$$eval("[data-view]",a=>a.map(e=>e.getAttribute("data-view")))){try{await page.click("[data-view=\""+tab+"\"]",{timeout:800});await page.waitForTimeout(300);await collect();}catch(e){}}
  /* states that only show after a click: Easy Mode, the Drop Test fold with drops, the rule check dialog */
  const step=async(sel,wait=350)=>{try{await page.click(sel,{timeout:800});await page.waitForTimeout(wait);await collect();}catch(e){}};
  await step("#t-edit");await step('#ezMode [data-ezm="easy"]',600);await step('#ezCtl [data-ez="arch,cold"]');await step('#ezMode [data-ezm="adv"]');
  /* the Rule Editor with an open rule and its conditions (the labels only exist once a rule is open) */
  await step("#t-edit");await step('#ezMode [data-ezm="adv"]');await step('#newRule');await step('#newDlg [data-tile="gear"]');
  for(const k of ["level","tier","a","q","s","g","u","r"])await step('#editor [data-cadd="'+k+'"]',150);
  await step("#dtFold>summary");await step("#roll25",500);await step("#chkOrder",500);try{await page.keyboard.press("Escape");}catch(e){}
  await browser.close();server.close();
  /* text that is only a game name, a number or a rule summary is not page text */
  /* left out: text the dictionary already covers (also when the translation is the same word), game names, language names, rule summaries and codes */
  const j=readLang(code),u=j.ui3||{},{createI18n}=await import(pathToFileURL(path.join(ROOT,"js","i18n.js")).href),I=createI18n(()=>u);
  const {LANGS}=await import(pathToFileURL(path.join(ROOT,"js","display-lang.js")).href);
  const {DATA}=await import(pathToFileURL(path.join(ROOT,"js","catalog.js")).href); /* affix, base and red names are the game's own texts (lines / bases / reds in the language file), not page text */
  const known=new Set([...DATA.lines.map(x=>x[0]),...DATA.bases.map(x=>x[1]),...DATA.reds.map(x=>x[1]),...Object.values(j.ui||{}),...Object.values(j.ui2||{}),...Object.values(j.lines||{}),...Object.values(j.bases||{}),...Object.values(j.reds||{}),...LANGS.map(x=>x[1])]);
  return[...seen].filter(t=>!(t in u)&&I.lookup(t)===t&&!known.has(t)&&!/^BOFILTER:|^(Edit rule|Rule) \d+:|^(Normal|Magic|Rare|Unique) [A-ZÀ-ÿЀ-鿿]/.test(t)).sort();
}

/* ---- CLI ---- */
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(cmd==="check"){const {errors,warn,open}=check(flag("--strict"));errors.forEach(e=>console.error("ERROR "+e));
    const by={};warn.forEach(w=>{(by[w.lang]=by[w.lang]||[]).push(w);});
    console.log("ui3: "+Object.keys(readLang(REF).ui3).length+" keys, "+langCodes().filter(c=>!SKIP_LANG.has(c)).length+" languages, "+errors.length+" errors"+(open.length?", "+open.length+" translations open (needed before a merge to main)":""));
    console.log("glossary hints (translation does not use the game's word; often fine for plurals or kept English jargon): "+warn.length+" in "+Object.keys(by).length+" languages");
    if(flag("--verbose"))warn.forEach(w=>console.log("  "+w.lang+" | "+w.term+" -> "+w.game+" | "+w.key.slice(0,70)+" | "+w.val.slice(0,70)));
    process.exitCode=errors.length?1:0;}
  else if(cmd==="todo"){const gl=buildGlossary(),miss=missing(opt("--lang")?opt("--lang").split(","):langCodes());
    const out={};for(const [c,keys] of Object.entries(miss))out[c]=keys.map(k=>({en:k,hints:hints(k,c,gl)}));
    console.log(JSON.stringify(out,null,1));}
  else if(cmd==="split"){const dir=path.resolve(opt("--out")||path.join(ROOT,"tools",".i18n"));fs.mkdirSync(dir,{recursive:true});
    const list=jobs(missing(langCodes()),buildGlossary());
    list.forEach((job,i)=>{const f=path.join(dir,"job"+(i+1)+".json");fs.writeFileSync(f,JSON.stringify(job,null,1)+"\n");console.log(f+": "+job.langs.join(",")+", "+job.texts.length+" texts");});
    if(!list.length)console.log("nothing to translate (new English texts need their "+REF+" entry first)");}
  else if(cmd==="fmt"){let n=0;for(const c of langCodes()){const f=path.join(LANG_DIR,c+".json"),old=fs.readFileSync(f,"utf8"),t=langText(JSON.parse(old));if(t!==old){fs.writeFileSync(f,t);n++;}}console.log(n+" files rewritten");}
  else if(cmd==="apply"){const files=args.slice(1);if(!files.length)throw new Error("usage: apply <file.json ...>");
    const data={};files.forEach(f=>{for(const [c,tr] of Object.entries(JSON.parse(fs.readFileSync(f,"utf8"))))data[c]=Object.assign(data[c]||{},tr);});
    const done=applyTranslations(data);console.log(done.length+" translations written");const {errors}=check();errors.forEach(e=>console.error("ERROR "+e));process.exitCode=errors.length?1:0;}
  else if(cmd==="align"){const plan=alignPlan();plan.forEach(([c,k,a,b])=>console.log(c+" | "+k.slice(0,60)+" | "+a.slice(0,60)+" -> "+b.slice(0,60)));
    if(flag("--write")&&plan.length){const data={};plan.forEach(([c,k,a,b])=>{(data[c]=data[c]||{})[k]=b;});applyTranslations(data);console.log(plan.length+" translations aligned to the game words");}}
  else if(cmd==="unused"){let src=fs.readdirSync(path.join(ROOT,"js")).filter(f=>f.endsWith(".js")).map(f=>fs.readFileSync(path.join(ROOT,"js",f),"utf8")).join("\n")+fs.readFileSync(path.join(ROOT,"index.html"),"utf8")+["data"].flatMap(d=>fs.existsSync(path.join(ROOT,d))?fs.readdirSync(path.join(ROOT,d)).filter(f=>/\.(json|js)$/.test(f)&&!/glossary/.test(f)).map(f=>fs.readFileSync(path.join(ROOT,d,f),"utf8")):[]).join("\n");
    src=src.replace(/&amp;/g,"&").replace(/&rarr;/g,"→").replace(/&middot;/g,"·");
    const has=t=>{const x=t.replace(/\\/g,"");return src.includes(x)||src.includes(x.replace(/"/g,'\\"'))||src.includes(x.replace(/\u2019/g,"'"));};
    const used=k=>has(k)||has(k.replace(/[.…“”"]+$/,"").slice(0,Math.min(k.length,24)))&&k.length>26||k.split(/\{\w+\}/).map(f=>f.trim()).filter(f=>f.length>=3).every(has)&&/\{\w+\}/.test(k);
    const keys=Object.keys(readLang(REF).ui3).filter(k=>!used(k));keys.forEach(k=>console.log("  - "+k.slice(0,100)));console.log(keys.length+" unused ui3 keys (candidates: text composed at runtime from other pieces is not found)");
    if(flag("--delete")){for(const c of langCodes()){if(SKIP_LANG.has(c))continue;const d=readLang(c);keys.forEach(k=>delete d.ui3[k]);fs.writeFileSync(path.join(LANG_DIR,c+".json"),langText(d));}console.log("deleted from every language");}}
  else if(cmd==="glossary"){const t=glossaryText();if(flag("--write")){fs.writeFileSync(GLOSSARY,t);console.log("wrote data/i18n-glossary.json");}else process.stdout.write(t);}
  else if(cmd==="harvest"){const c=opt("--lang")||"de";const l=await harvest(c);console.log(l.length+" visible English texts without a translation ("+c+"):");l.forEach(t=>console.log("  "+t));}
  else{console.error("unknown command "+cmd);process.exitCode=2;}
}
