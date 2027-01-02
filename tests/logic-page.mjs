/* Logic tests: index.html, css and build: page texts, icons, SEO tags, import map, landing page, Guide. */
import {withHash} from "../tools/csp-hash.mjs";
import {templatesProblem} from "../tools/compile-templates.mjs";
import {readFileSync,readdirSync,existsSync} from "node:fs";
import {EZ_ARCH,DATA_BUILD} from "../js/filter-engine.js";
import * as CFG from "../js/config.js";
import {ok,eq,PAGE} from "./lib.mjs";

/* ---- 7A: wording, Guide, module names, sound paths ---- */
{ const html=readFileSync(new URL("../index.html",import.meta.url),"utf8"),app=PAGE,M=await import("../js/modules.js"),RF=await import("../js/rule-format.js");
  eq(RF.T.line[0][1],"Any affix","the affix group list starts with Any affix");eq(RF.T.count.map(x=>x[1]).join("|"),"1+ affixes|2+ affixes|3+ affixes","Affixes needed options say affixes");
  ok(/>Affix group</.test(app)&&!/>Line group</.test(app),"the editor field is called Affix group");
  ok(M.BUILTIN.every(b=>!/patch\s*\d/i.test(b.name+" "+(b.tags||[]).join(" ")+" "+b.desc)&&M.builtinRules(b).rules.every(r=>!/patch\s*\d/i.test(r.name||""))),"built-in modules carry no patch number in names, tags, texts or rule names");
  ok(/id="g-real"/.test(html)&&/Good roll/.test(html.slice(html.indexOf('id="g-real"')))&&!/id="h-rg"/.test(html),"Real vs. guessed and the roll quality table are in the Guide, not in About");
  ok(/roll:\["Roll quality"/.test(app)&&/segRow\("quality",r,"Roll quality","roll"\)/.test(app),"Roll quality has a ? help in the editor");
  ok(/new URL\("assets\/sounds\/"/.test(app)&&/document\.baseURI/.test(app)&&!/new Audio\("assets\/sounds/.test(app),"sound files resolve against the page (GitHub Pages sub-paths)");
  ok(/NotAllowedError/.test(app),"blocked autoplay gets its own message"); }
/* ---- cache busting: one import map maps every relative module / data import to ?v=__BUILD__; pinned CDN versions ---- */
{ const rdf=f=>readFileSync(new URL("../"+f,import.meta.url),"utf8"),html=rdf("index.html"),yml=rdf(".github/workflows/pages.yml")+rdf(".github/workflows/publish.yml");
  const maps=[...html.matchAll(/<script type="importmap">([\s\S]*?)<\/script>/g)];
  eq(maps.length,1,"index.html has exactly one import map");
  let im={};try{im=JSON.parse(maps[0][1]).imports||{};}catch(e){ok(false,"the import map is valid JSON");}
  /* every relative import in js/*.js, resolved to a path from the site root */
  const want=new Set();
  readdirSync(new URL("../js/",import.meta.url)).filter(f=>f.endsWith(".js")).forEach(f=>{
    const src=rdf("js/"+f);
    for(const m of src.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["'](\.{1,2}\/[^"']+)["']/g)){
      const p=new URL(m[1],"http://x/js/"+f).pathname.slice(1);want.add(p);}
  });
  ok(want.size>=10&&want.has("js/config.js")&&want.has("data/easy-mode.json"),"the import scan finds the modules and the data file ("+want.size+")");
  want.forEach(p=>eq(im["./"+p],"./"+p+"?v=__BUILD__","import map: ./"+p+" -> ?v=__BUILD__"));
  Object.keys(im).filter(k=>k.startsWith("./")).forEach(k=>ok(want.has(k.slice(2)),"import map entry is still imported somewhere: "+k));
  ok(/<script type="module" src="js\/app\.js\?v=__BUILD__"><\/script>/.test(html),"the entry script carries ?v=__BUILD__");
  ok(html.indexOf('type="importmap"')<html.indexOf('type="module"'),"the import map comes before the first module script");
  ok(Object.values(im).filter(v=>/\.js(\?|$)/.test(v)).every(v=>html.includes('<link rel="modulepreload" href="'+v+'">')),"every module in the import map is preloaded (node tools/importmap.mjs)");
  for(const f of ["fonts","theme"])ok(html.includes('<link rel="stylesheet" href="css/'+f+'.css?v=__BUILD__">'),"css/"+f+".css carries ?v=__BUILD__: Update now must not keep the old styles");
  {const m=/<link rel="stylesheet" href="css\/phone\.css\?v=__BUILD__" media="([^"]+)">/.exec(html),p=/const PHONE="([^"]+)"/.exec(readFileSync(new URL("../js/dom.js",import.meta.url),"utf8"));
   ok(m&&p&&m[1]===p[1],"css/phone.css loads with the same media query as PHONE in js/dom.js, so a PC never gets it");}
  /* the deploy stamps every __BUILD__, not only the first one on a line */
  ok(/sed -i "s\/__BUILD__\/\$v\/g"/.test(yml),"the deploy replaces every __BUILD__ (sed /g)");
  /* CDN versions are fixed, no open major tags */
  /* the libraries are self-hosted in vendor/ with the exact version in the file name (audit SEC-01, step 1) */
  const vend=[...html.matchAll(/(?:src="|"vue":"\.\/)(vendor\/[^"]+)"/g)].map(m=>m[1]).concat(CFG.CDN.tesseract);
  ok(vend.length>=3,"vendor libraries found: "+vend.join(" "));
  vend.forEach(f=>{ok(/^vendor\/[a-z-]+-\d+\.\d+\.\d+[.\w-]*\.js$/.test(f),"vendor file "+f+" carries an exact version");ok(existsSync(new URL("../"+f,import.meta.url)),"vendor file exists: "+f);});
  ok(!/https:\/\/cdn\.jsdelivr\.net/.test(html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,"")),"index.html loads nothing from a CDN");
  { const m=html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);ok(!!m,"index.html has a Content-Security-Policy meta");
    const csp=m?m[1]:"",hosts=[...csp.matchAll(/https:\/\/[^\s;]+/g)].map(x=>x[0]).sort();
    ok(/default-src 'self'/.test(csp)&&/object-src 'none'/.test(csp)&&/base-uri 'self'/.test(csp),"CSP: default-src 'self', no plugins, fixed base");
    ok(html.indexOf("Content-Security-Policy")<html.indexOf("<script"),"the CSP meta comes before the first script");
    ok(!/'unsafe-eval'/.test(csp),"CSP: no 'unsafe-eval' (Vue templates are compiled beforehand)");
    { const live=withHash(html),src=/content="[^"]*script-src ([^;"]+)/.exec(live)[1];
      ok(!src.includes("'unsafe-inline'")&&/'sha256-[\w+/]{43}='/.test(src),"the deploy replaces 'unsafe-inline' for scripts by a hash (tools/csp-hash.mjs)");
      ok(live.includes("style-src 'self' 'unsafe-inline'"),"csp-hash leaves style-src alone"); }
    eq(templatesProblem(),"","the compiled Vue templates are up to date");
    ok(!hosts.includes("https://cdn.jsdelivr.net"),"CSP restricts jsDelivr to concrete Tesseract paths, not the whole CDN");
    const wantHosts=[
      "https://cdn.jsdelivr.net/npm/tesseract.js@v5.1.1/",
      "https://cdn.jsdelivr.net/npm/tesseract.js-core@v5.1.1/",
      "https://cdn.jsdelivr.net/npm/tesseract.js@v5.1.1/",
      "https://cdn.jsdelivr.net/npm/tesseract.js-core@v5.1.1/",
      "https://cdn.jsdelivr.net/npm/@tesseract.js-data/",
      "https://oathfilter-share.mathiesjng.workers.dev",
      "https://oathfilter-share-test.mathiesjng.workers.dev",
      "https://oathfilterfeedback.mathiesjng.workers.dev",
      "https://oathfilterfeedback-test.mathiesjng.workers.dev",
      "https://oathfilter-public.mathiesjng.workers.dev",
      "https://oathfilter-public-test.mathiesjng.workers.dev",
      "https://oathfilter-account.mathiesjng.workers.dev",
      "https://oathfilter-account-test.mathiesjng.workers.dev",
      "https://static.cloudflareinsights.com",
      "https://cloudflareinsights.com"
    ].sort();
    eq(hosts.join(" "),wantHosts.join(" "),"CSP names only the Tesseract jsDelivr paths, the share, feedback, counter and account services");
    ok(csp.includes(new URL(CFG.SHARE.url).origin),"the share service host in the CSP matches config.js");
    ok(csp.includes(new URL(CFG.FEEDBACK.url).origin),"the feedback service host in the CSP matches config.js"); }
  /* Sortable does not block parsing; the module script still runs after it */
  ["sortable"].forEach(n=>ok(new RegExp('<script defer src="vendor/'+n+'-').test(html),n+" loads with defer"));
  /* no executable inline <script> tags in index.html; build/rel come via <meta> tags */
  { const scripts=[...html.matchAll(/<script\b([^>]*)>/gi)].map(m=>m[1]);
    const execInline=scripts.filter(a=>!/\bsrc=/.test(a)&&!/type=["']importmap["']/.test(a));
    eq(execInline.length,0,"index.html has no executable inline <script> tags");
    ok(/<meta name="of-build" content="__BUILD__">/.test(html),"index.html passes __BUILD__ via meta tag");
    ok(/<meta name="of-rel" content="__REL__">/.test(html),"index.html passes __REL__ via meta tag");
    const app=PAGE;
    ok(app.includes('metaOf("of-build")')&&app.includes('metaOf("of-rel")'),"app.js reads build and rel from meta tags");
    ok(app.includes('performance.measure("of:modules"')&&app.includes('performance.measure("of:boot"'),"app.js measures startup timing without inline script"); }
  /* local i18n harvest server guards against path-prefix traversal and malformed URIs */
  { const i18nTool=rdf("tools/i18n.mjs");
    ok(i18nTool.includes("path.resolve(ROOT)+path.sep")&&i18nTool.includes("p.startsWith(rootPrefix)"),"i18n harvest server checks path.resolve against ROOT + path.sep");
    ok(/try\{[^}]*decodeURIComponent/.test(i18nTool),"i18n harvest server wraps decodeURIComponent in try/catch"); }
}

/* page texts, colours and SEO tags */
{ const rd=f=>readFileSync(new URL("../"+f,import.meta.url),"utf8");
  const html=rd("index.html"),app=PAGE,css=rd("css/theme.css"),eng=["filter-engine","display-lang","rule-format","rule-match","rule-eval","drop-sim","presets","easy-core","easy-gen","easy-state","build-import"].map(m=>rd("js/"+m+".js")).join("\n"),mui=["module-ui","module-cards","module-own","module-look","caution-ui","templates"].map(m=>rd("js/"+m+".js")).join("\n"),yml=rd(".github/workflows/publish.yml");
  const sellTexts=[html,app,mui,eng.split("\n").filter(l=>/^\s*sell:/.test(l)).join("\n")].join("\n");
  ok(!/\(unconfirmed\)|Sell behaviour is not confirmed|exact behaviour is not confirmed|known only for gems|How the Sell action behaves/i.test(sellTexts),"no outdated Sell 'unconfirmed' text");
  ok(/Dwarven Runes give no gold/.test(eng)&&/Dwarven Runes give no gold/.test(app)&&/Dwarven Runes give no gold/.test(mui)&&/Dwarven Runes give no gold/.test(html),"Sell texts say that Dwarven Runes give no gold");
  { const R=await import("../js/rule-match.js"),rune={kind:"rune",rar:"N",lvl:40,mods:[],sub:""}; /* Hide works on Dwarven Runes (in game, 08.12.2026, Mathies) */
    ok(!R.NEVER_HIDDEN(rune),"the engine lets a Hide rule hide a Dwarven Rune");
    ok(!/Dwarven Runes, the Cube/.test(eng)&&!/Dwarven Runes, the Cube/.test(app)&&!/Dwarven Runes are never hidden/.test(rd("js/drop-check.js"))&&!/Dwarven Runes[^.]*never hidden/.test(rd("js/rule-match.js")),"no text lists Dwarven Runes as never hidden"); }
  ok(!html.includes("patch "+"92"),"no patch 92 left on the page");
  eq((html.match(new RegExp("patch "+DATA_BUILD.build,"g"))||[]).length,3,"the three patch mentions match DATA_BUILD");
  const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
  const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};
  const dim=css.match(/--text-dim:(#[0-9a-f]{6})/i)[1];
  const bgs=[...css.matchAll(/--bg-[a-z-]+:(#[0-9a-f]{6})/gi)].map(m=>m[1]);
  ok(bgs.length>=5,"background colours found");
  bgs.forEach(bg=>ok(ratio(dim,bg)>=4.5,"--text-dim "+dim+" on "+bg+" is "+ratio(dim,bg).toFixed(2)+":1"));
  /* icons come from the LI map in app.js: a name without a shape would draw an empty icon */
  {const li=app.match(/^const LI=.*$/m)[0],has=n=>li.includes('"'+n+'":')||new RegExp("[{,]"+n+":").test(li),names=new Set();
   readdirSync(new URL("../js/",import.meta.url)).filter(f=>f.endsWith(".js")).forEach(f=>[...rd("js/"+f).matchAll(/\b(?:li|icon)\(["']([a-z0-9-]+)["']/g)].forEach(m=>names.add(m[1])));
   ok(names.size>=10,"icon names found in js/");names.forEach(n=>ok(has(n),"icon "+n+" has a shape in LI"));
   ok(!/tailwindcss|lucide-/.test(html),"no runtime Tailwind or Lucide on the page");}
  ok(/<meta name="description" content="[^"]{50,160}">/.test(html),"meta description (50-160 characters)");
  ok(html.includes('<link rel="canonical" href="https://2m22.github.io/Oathfilter/">'),"canonical link to the main site");
  ok(!/name="robots"/.test(html),"index.html itself is indexable");
  {const og=k=>(html.match(new RegExp('<meta property="og:'+k+'" content="([^"]+)">'))||[])[1]||"",base="https://2m22.github.io/Oathfilter/";
   ok(og("title")&&/unofficial/i.test(og("site_name")+og("description")),"link preview: title, and it says unofficial");
   ok(og("image").startsWith(base)&&existsSync(new URL("../"+og("image").slice(base.length),import.meta.url)),"link preview: absolute picture address, and the picture exists");}
  const sed=yml.split("\n").filter(l=>/sed -i/.test(l)&&/noindex, nofollow/.test(l));
  ok(sed.length===1&&sed[0].includes("_site/test/index.html"),"only the /test/ build gets noindex");
}


/* ---- landing hero, calmer Build focus, tabbed Guide, About badges ---- */
{ const I=await import("../js/intro.js"),{EZ_ARCH}=await import("../js/filter-engine.js");
  const keys=EZ_ARCH.map(a=>a.k);
  ok(I.EZ_MORE.every(k=>keys.includes(k)),"every extra focus chip exists");
  eq(I.EZ_MORE.join(),"slam,trap,totem,holy,bleed,ign,chaos,aoe,chain,channel,orbit","extra focus chips");
  eq(keys.length-I.EZ_MORE.length,19,"all other chips are core chips");
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  eq((html.match(/data-gtab="/g)||[]).length,7,"the Guide has seven topics (Real vs. guessed included)");
  eq((html.match(/data-gpanel="/g)||[]).length,7,"one panel per Guide topic");
  { const panels=html.slice(html.indexOf('class="gmain"'),html.indexOf('id="p-about"')).split('data-gpanel="').slice(1);
    ok(panels.length===7&&panels.every(p=>["t-a","t-b","t-c"].every(t=>p.includes('class="gc '+t))),"every Guide topic uses all three accent cards");
    ok(!/class="gkey"/.test(html),"no key cards above the Guide");
    eq(JSON.stringify(I.guideHits("Hide and HIDE","hide")),"[[0,4],[9,13]]","Guide search finds every hit, any case");
    eq(I.guideHits("abc","a").length,0,"one letter does not search");
    const de2=JSON.parse(readFileSync(new URL("../lang/de.json",import.meta.url),"utf8")).ui3;
    I.GUIDE_KEYS.forEach(k=>ok(!!de2[k],"German translates: "+k)); }
  { const G=await import("../js/guide-video.js"),d3=JSON.parse(readFileSync(new URL("../lang/de.json",import.meta.url),"utf8")).ui3,size=f=>readFileSync(new URL("../video/"+f,import.meta.url)).length/1024;
    G.VIDEO_KEYS.forEach(k=>ok(!!d3[k],"German translates: "+k));
    G.VIDEOS.forEach(v=>{ok(size(v.f+".mp4")<=3072&&size(v.f+".webp")<=90,"Guide video "+v.f+": file and picture are there and small (3 MB, 90 KB)");
      ok(v.c[0][0]===0&&v.c.every((c,i)=>!i||c[0]>v.c[i-1][0])&&v.c.at(-1)[0]<+v.l.slice(2),"Guide video "+v.f+": chapters are in order and inside the video");});
    eq(["#video=1","#video=5","#video=0","#video=6","#video=12","#s=abc",""].map(G.videoInHash).join(),"0,4,-1,-1,-1,-1,-1","#video=N links only to the five videos"); }
  ["Verified","From data","Assumed","Unchecked"].forEach(b=>ok(html.includes(">"+b+"</span>"),"About has the status badge "+b));
  const de=JSON.parse(readFileSync(new URL("../lang/de.json",import.meta.url),"utf8")).ui3;
  I.HERO_KEYS.forEach(k=>ok(!!de[k],"German translates: "+k));
}

/* ---- START loot scene: the sample drops against the three strictness presets (js/start-scene.js) ---- */
{ const S=await import("../js/start-scene.js"),E=await import("../js/filter-engine.js");
  const D=JSON.parse(readFileSync(new URL("../data/start-drops.json",import.meta.url),"utf8")).drops,V=S.sceneVerdicts();
  eq(Object.keys(V).join(),"leveling,endgame,uber","one verdict list per strictness");
  const shown=id=>V[id].drops.filter(o=>o.v>0&&o.v<4).length;
  ok(shown("leveling")>shown("endgame")&&shown("endgame")>shown("uber")&&shown("uber")>0,"each stricter preset shows fewer sample drops ("+["leveling","endgame","uber"].map(shown).join("/")+")");
  ok(["endgame","uber"].every(id=>V[id].drops.some(o=>o.v===3)),"Endgame and Uber Strict have a beam in the scene");
  ok(D.every((d,i)=>d.item.rar!=="U"||Object.keys(V).every(id=>V[id].drops[i].v>0)),"uniques are never hidden in the scene");
  ok(D.every(d=>d.x>=0&&d.x<=100&&d.y>=0&&d.y<=100&&E.dItemName(d.item)),"every sample drop has a place and a name");
  const de=JSON.parse(readFileSync(new URL("../lang/de.json",import.meta.url),"utf8")).ui3;
  S.SCENE_KEYS.forEach(k=>ok(!!de[k],"German translates: "+k));
}
{ /* audit SEC-02: esc() from js/texts.js escapes single quotes too */
  const {esc}=await import("../js/texts.js");
  eq(esc("'\"><img onerror=x>&"),"&#39;&quot;&gt;&lt;img onerror=x&gt;&amp;","esc() escapes & < > \" and '"); }
{ /* issue #5: Cinzel 700 comes as latin and latin-ext (unicode-range), so Czech, Hungarian, Polish, Romanian and Turkish headings stay in Cinzel */
  const css=readFileSync(new URL("../css/fonts.css",import.meta.url),"utf8"),faces=[...css.matchAll(/@font-face\{font-family:"Cinzel"[^}]*?font-weight:700[^}]*?unicode-range:([^;}]+)/g)].map(m=>m[1]);
  eq(faces.length,2,"fonts.css: two Cinzel 700 faces (latin and latin-ext)");
  const rng=faces.join(",").split(",").map(x=>x.trim().replace("U+","").split("-").map(h=>parseInt(h,16))).map(([a,b])=>[a,b===undefined?a:b]),inR=c=>rng.some(([a,b])=>c>=a&&c<=b);
  for(const code of ["cs","hu","pl","ro","tr"]){const d=JSON.parse(readFileSync(new URL("../lang/"+code+".json",import.meta.url),"utf8")),txt=Object.values(d.ui3||{}).concat(Object.values(d.ui||{})).filter(v=>typeof v==="string").join("");
    const miss=[...new Set([...txt].filter(ch=>/\p{L}/u.test(ch)&&ch.codePointAt(0)<0x2000&&!inR(ch.codePointAt(0))))];
    eq(miss.join(""),"","fonts.css: every letter of the "+code+" texts lies in a Cinzel unicode-range"+(miss.length?" (missing: "+miss.join("")+")":""));}
  ok(/@font-face\{font-family:"Cinzel"[^}]*font-weight:700[^}]*src:url\(data:font\/woff2;base64,/.test(css),"fonts.css: Cinzel stays bundled (no external font host)");
}
{ /* a rule in words can carry text from a code of someone else: inside HTML it always goes through esc() */
  const raw=readdirSync(new URL("../js/",import.meta.url)).filter(f=>f.endsWith(".js")).filter(f=>/\$\{(o\.)?(summary|actWord|nameOf)\((?![^}]*\)\.split)/.test(readFileSync(new URL("../js/"+f,import.meta.url),"utf8").replace(/\$\{[^{}]*actWord\([^}]*\}/g,"")));
  eq(raw.join(", "),"","rule texts in HTML are escaped"); }
