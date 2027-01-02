/* Logic tests: patch tools: API check, automatic data update, patch check of own rules. */
import {getCached,planFiles,compareSets,checkVersion,checkIndex} from "../tools/api-check.mjs";
import {decode,encode,LINEN} from "../js/filter-engine.js";
import {ok,eq} from "./lib.mjs";

/* ---- automatic patch update: tools/api-to-gamefiles.mjs, tools/patch-auto.mjs ---- */
{ const {convert}=await import("../tools/api-to-gamefiles.mjs"),P=await import("../tools/patch-auto.mjs");
  const game={data:{bases:[["b1","Known Dagger"]],reds:[["r1","Old Red"]],lid:{life:"+# to maximum Life",cold:"#% increased Cold Damage"}}};
  const aff=(Id,Line)=>({Id,Line,Type:"Prefix",Group:Id,BaseTags:["Ring"],ExcludeTags:[],Weight:1,Tiers:[{ILvl:1,Min:1,Max:2,Weight:1}]});
  const api=()=>({item_bases:{bases:[{Id:"b1",Name:"a secret Oathword Dagger"},{Id:"b2",Name:"a secret Oathword Bow"},{Id:"b3",Name:"New Ring"}]},
    uniques:{uniques:[{Id:"r1",Name:"Old Red",BaseId:"b1",Mods:[{Line:{Stat:"life",V:1}},{Line:{Rule:"splash",Args:{}}}]},{Id:"hidden",Name:"hidden",BaseId:"b3",Mods:[]},{Id:"r2",Name:"On a secret base",BaseId:"b2",Mods:[]}]},
    affixes:{Drop:{},affixes:[aff("life",{Stat:"life"}),aff("cold",{Stat:"damage_inc",Types:["cold"]}),aff("life_big",{Stat:"life"}),aff("brand_new",{Stat:"never_seen"}),aff("riven95_life",{Stat:"life"})]},
    affixes_riven:{affixes:[aff("riven95_life",{Stat:"life"})]},stat_text:{texts:[{Key:"x",Text:"y"}]}});
  const c=convert(api(),game);
  eq(c.files["item_bases.json"].bases.map(b=>b.Id+"="+b.Name).join(),"b1=Known Dagger,b3=New Ring","API import: a secret base keeps the known name, an unknown one stays out");
  eq(c.files["uniques.json"].uniques.map(u=>u.Id).join(),"r1","API import: hidden reds and reds on a secret base stay out");eq(c.secret.length,3,"API import: what was left out is counted");
  eq(c.files["uniques.json"].uniques[0].Mods.map(m=>m.Mod.Stat+"."+m.Mod.Mode).join(),"life.New,splash.New","API import: lines get the stat key of the game files");
  eq(c.files["affixes.json"].affixes.map(a=>a.Id).join(),"life,cold,life_big,brand_new","API import: Riven lines are not taken twice");
  eq(c.words["affixes/life_big"],"+# to maximum Life","API import: a new affix takes the text of the same kind of line");eq(c.unclear.join(),"brand_new","API import: a new kind of line is reported, not guessed");
  { const a=api();delete a.uniques.uniques[0].Mods[0].Line;let stop=false;try{convert(a,game);}catch{stop=true;}ok(stop,"API import: a changed file format stops the import"); }
  { const a=api();a.affixes.affixes[3].Id="x`;alert(1)//";let stop=false;try{convert(a,game);}catch{stop=true;}ok(stop,"API import: an id that is not a plain word stops the import"); }
  for(const[f,k]of[["item_bases","Level"],["uniques","Level"],["uniques","DropWeight"]]){const a=api(),l=a[f].bases||a[f].uniques;l[0][k]=70;convert(a,game);l[0][k]="<img src=x>";let stop=false;try{convert(a,game);}catch{stop=true;}ok(stop,"API import: "+f+" "+k+" that is not a number stops the import"); }
  const g2={source:{build:2},data:{bases:[["b1","Renamed Dagger"]],reds:[["r1","Old Red"],["r9","New Red"]],lid:{life:"x",extra:"y"}},uniques:[],affixes:[]},g1={...game,source:{build:1},uniques:[],affixes:[]};
  const d=P.compare(g1,g2),why=P.reasons(d,g1,{"lang/de.json":"Known Dagger"});
  ok(why.some(x=>/new affix extra/.test(x))&&why.some(x=>/affix id gone: cold/.test(x))&&why.some(x=>/Known Dagger -> Renamed Dagger/.test(x)),"patch update: new, lost and renamed entries need a look by hand");
  eq(P.reasons(P.compare(g1,{...g1,data:{...g1.data,reds:g2.data.reds}}),g1,{}).length,0,"patch update: a new red alone needs no hand");
  eq(P.handNotes(["bases: old note","bases: new base bow_12 (X) placed in weapon/bow","bases: new base zz_1 (Y, Z): not in any group yet","bases: new variant ct_x -> base ?"],["bases: old note"]).length,2,"patch update: known and harmless importer notes do not stop it");
  const {oddValues,renamedAffixes}=await import("../tools/api-to-gamefiles.mjs");eq(oddValues(api()).length,0,"API import: normal values pass");
  { const a=api(),f=a.affixes.affixes;f[0].Weight=-1;f[1].Tiers[0].Min=5;f[2].Tiers[0].Max=null;a.uniques.uniques.push(a.uniques.uniques[0]);eq(oddValues(a).length,4,"API import: a negative weight, a turned range, a missing number and a double entry are reported"); }
  { const {lineKinds,kindChanges}=await import("../tools/api-to-gamefiles.mjs"),K=(ix,f)=>{const a=api();f&&f(a.affixes.affixes);return lineKinds(ix,a);},ix={schema:2,rules_version:2},was=K(ix),lid=game.data.lid;
    eq(kindChanges(was,K(ix,f=>{f[0].Line.V=9;f[1].Line={Types:["cold"],V:[1,2],Stat:"damage_inc"};f.push(aff("more",{Stat:"x"}));}),lid).length,0,"patch update: new numbers, another key order and new affixes are no change of meaning");
    const r=kindChanges(was,K(ix,f=>{f[0].Line={Stat:"life_inc"};f[1].Line={Rule:"burst_on",Args:{n:8,v:3}};}),lid);eq(r.length,2,"patch update: a known affix with another line is reported");ok(r[0].includes("life_inc")&&r[0].includes("+# to maximum Life"),"patch update: the report names the new line and the old text");
    eq(kindChanges(was,K({schema:3,rules_version:3}),lid).length,2,"patch update: a new API schema or rules_version is reported"); }
  const mv=renamedAffixes([aff("old_cold",{Stat:"damage_inc",Types:["cold"]}),aff("old_life",{Stat:"life"}),aff("old_odd",{Stat:"gone"})],[aff("new_cold",{Stat:"damage_inc",Types:["cold"],V:3}),aff("life_a",{Stat:"life"}),aff("life_b",{Stat:"life"})]);
  eq(mv.join(";"),"old_cold,new_cold","patch update: a renamed affix is found only when one new line fits");
  ok(P.reasons({...d,lines:{added:[],gone:["old_cold"]}},g1,{},mv).some(x=>/new_cold.*OLD_ID/.test(x)),"patch update: the report names the new id of a renamed affix");
}
/* ---- new data against the data before: tools/patch-safe.mjs, on the real files in tools/api-raw/ ---- */
{ const {breaks,readRaw,safePart,rawTexts}=await import("../tools/patch-safe.mjs"),{readFileSync}=await import("node:fs"),{fileURLToPath}=await import("node:url");
  const ROOT=fileURLToPath(new URL("../",import.meta.url)),was=readRaw(ROOT),game=JSON.parse(readFileSync(ROOT+"data/game.json","utf8"));
  const B=s=>s.item_bases.bases,U=s=>s.uniques.uniques,A=s=>s.affixes.affixes,by=(l,id)=>l.find(x=>x.Id===id);
  const run=(change,texts)=>{const now=structuredClone(was);change(now);const stop=breaks(was,now),{held,set}=safePart(was,now,game,texts);return{stop,held,set,now};};
  eq(was.index.game_build,game.source.build,"raw API files: the same patch as data/game.json");
  ok(Object.keys(game.data.lid).every(i=>by(A(was),i)),"raw API files: every affix of the page is in them");
  eq(Object.entries(rawTexts(was.index,was)).filter(([f,t])=>readFileSync(ROOT+f,"utf8")!==t).map(x=>x[0]).join(),"","raw API files: written the way the tool writes them");
  { const r=run(()=>{});eq(r.stop.length+r.held.length,0,"patch check: the same data is no finding");eq(JSON.stringify(r.set.affixes),JSON.stringify(was.affixes),"patch check: and stays the same"); }
  const bow=B(was).find(b=>/^bow_\d+$/.test(b.Id)),chase=U(was).find(u=>u.Chase).Id;
  /* faults that once passed as "ready": each one stops everything ... */
  for(const [n,f,re] of [["a flag with a new name",s=>U(s).forEach(u=>{if(u.Chase){u.Hunt=true;delete u.Chase;}}),/uniques\.Chase/],["drop weights with a new name",s=>B(s).forEach(b=>{b.Weight=b.DropWeight;delete b.DropWeight;}),/item_bases\.DropWeight/],
    ["the drop table is gone",s=>{delete s.affixes.Drop;},/"Drop" is gone/],["a flag nobody knows",s=>{U(s)[3].Mythic=true;},/uniques\.Mythic is new/],["item level 999",s=>{by(B(s),bow.Id).Level=999;},/level 999/],
    ["half a file",s=>{s.uniques.uniques=U(s).slice(0,200);},/gone at once/],["another API format",s=>{s.index.rules_version=99;},/rules_version/],["a tier field is gone",s=>A(s).forEach(a=>a.Tiers.forEach(t=>{delete t.ILvlMax;})),/tiers\.ILvlMax/]])ok(run(f).stop.some(x=>re.test(x)),"patch check stops: "+n);
  /* ... or keeps its old entry and waits */
  const keeps=(n,f,re,same)=>{const r=run(f);ok(!r.stop.length&&r.held.length===1&&re.test(r.held[0]),"patch check holds back: "+n+" ("+r.stop.concat(r.held).join(" / ").slice(0,200)+")");ok(same(r.set),"patch check keeps the old entry: "+n);};
  const eqTo=(l,id)=>s=>JSON.stringify(by(l(s),id))===JSON.stringify(by(l(was),id));
  keeps("an affix with a new meaning",s=>{by(A(s),"life").Line={Stat:"life_inc"};},/^affix life means/,eqTo(A,"life"));
  keeps("a crossbow with a bow id",s=>B(s).push({...bow,Id:"bow_977",Name:"Test Crossbow",Class:"Crossbow"}),/bow_977/,s=>!by(B(s),"bow_977"));
  keeps("one lost Chase mark",s=>{delete by(U(s),chase).Chase;by(U(s),chase).DropWeight=77;},/lost its Chase/,s=>by(U(s),chase).Chase&&by(U(s),chase).DropWeight===77);
  keeps("a merged base",s=>{by(B(s),bow.Id).MergedInto="bow_9";},/part of another/,eqTo(B,bow.Id));
  keeps("a new affix",s=>A(s).push({...A(s)[0],Id:"zz_new"}),/zz_new/,s=>!by(A(s),"zz_new"));
  { const g=A(was).filter(a=>/^idol_grand_/.test(a.Id)).sort((a,b)=>a.Weight-b.Weight)[0].Id;keeps("a rare Grand Idol line that got common",s=>{by(A(s),g).Weight=60;},/the rarest/,eqTo(A,g));keeps("a Grand Idol line below the lowest weight",s=>{by(A(s),g).Weight=0;},/the rarest/,eqTo(A,g)); }
  keeps("a lost affix",s=>A(s).splice(A(s).findIndex(a=>a.Id==="life"),1),/affix gone/,eqTo(A,"life"));
  keeps("a lost base",s=>B(s).splice(B(s).indexOf(by(B(s),bow.Id)),1),/base gone/,eqTo(B,bow.Id));
  /* what goes on alone */
  { const r=run(s=>{by(A(s),"life").Weight=5;by(B(s),bow.Id).DropWeight=5;B(s).push({...bow,Id:"bow_978",Name:"Test Bow"});U(s).push({...U(s)[3],Id:"zz_red",Name:"Test Red"});});
    eq(r.stop.concat(r.held).join(),"","patch check: new values, a new Unique and a new bow need nobody");eq(JSON.stringify(r.set.item_bases)+JSON.stringify(r.set.uniques)+JSON.stringify(r.set.affixes),JSON.stringify(r.now.item_bases)+JSON.stringify(r.now.uniques)+JSON.stringify(r.now.affixes),"patch check: and all of it is taken"); }
  { const ren=s=>{by(B(s),bow.Id).Name="Other Bow";};eq(by(B(run(ren).set),bow.Id).Name,"Other Bow","patch check: a new name is taken");eq(by(B(run(ren,o=>o===bow.Name?["js/x.js"]:[]).set),bow.Id).Name,bow.Name,"patch check: unless our texts still use the old one"); }
}
/* ---- going live without a click: tools/patch-trials.json ---- */
{ const P=await import("../tools/patch-auto.mjs"),t0={need:2,passed:[]},r=(patch,from)=>({patch,from}),t1=P.addTrial(t0,r(135,134),"d"),t2=P.addTrial(t1,r(136,135),"d");
  eq([t0,t1,t2].map(P.mayGoLive).join(),"false,false,true","patch live: only after two trial patches");
  eq(P.mayGoLive(P.addTrial(P.addTrial(t1,r(135,134),"d"),r(135,135),"d")),false,"patch live: the same patch or its repair does not count twice");
  eq([{},{need:0,passed:[]},{need:"x",passed:[]},{need:1}].some(P.mayGoLive),false,"patch live: a broken file means no");
  const c="# Changelog\n\nText.\n\n## 2027-01-02\n\n### Fixed\n- x\n",c2=P.addChangelog(c,["A","B"],"2027-01-02");
  ok(c2.startsWith("# Changelog\n\nText.\n\n## 2027-01-02 (2)\n\n### Changed\n- A\n- B\n\n## 2027-01-02\n")&&P.addChangelog(c2,["C"],"2027-01-02").includes("## 2027-01-02 (3)\n")&&P.addChangelog(c,["C"],"2027-01-03").includes("## 2027-01-03\n"),"patch live: the CHANGELOG entry is the newest one, counted per day");
  { const g=(...n)=>{const b=Buffer.alloc(2);n.forEach(i=>{b[i>>3]|=1<<(i&7);});return " | gone:"+b.toString("base64");},c=(x,y)=>P.compareAnswers([x],[y]).worse.length;
    eq([c("Q: a | H2 #1"+g(1,9),"Q: a | H1 #2"+g(9)),c("Q: a | H2 #1"+g(1,9),"Q: a | H2 #2"+g(1,8)),c("Q: a | H1"+g(1),"Q: b | H1 #2"+g(1)),c("R: a | 5 #1","R: a | 6 #2")].join(),"0,1,1,1","patch live: fewer hidden items are fine, a newly hidden one or another answer is not");
    eq([c("The pinned drops, one by one (x): HLB | Bow | m","The pinned drops, one by one (x): LLS | Bow | m"),c("The pinned drops, one by one (x): HLB | Bow | m","The pinned drops, one by one (x): HL$ | Bow | m")].join(),"0,1","patch live: no example drop may turn to Hide, Sell or Salvage"); }
  eq(P.answers("\n## Quick Setup\na | 1\n  rule\n## Imported builds\nb | suggested picks: bow 3\nb | 2 rules\n").join(),"Quick Setup: a | 1,Imported builds: b | 2 rules","patch live: the filter comparison takes decisions, not wording or scores");
}
/* ---- item names in the page languages: tools/names-from-api.mjs ---- */
{ const {mergeNames}=await import("../tools/names-from-api.mjs"),names=(b,u)=>({text:{item_bases:Object.fromEntries(Object.entries(b).map(([i,n])=>["bases."+i+".Name",n])),uniques:Object.fromEntries(Object.entries(u).map(([i,n])=>["uniques."+i+".Name",n]))}});
  const data={bases:[["b1","Bow"],["b2","Rune Dagger"],["b3","Katana"],["b4","Ring"]],reds:[["r1","Old Red"],["r2","New Red"]]};
  const lang={ui3:{a:"b"},bases:{b1:"Bogen",b2:"Runendolch",b4:"Ring alt"},reds:{r1:"Alter Roter",r0:"Weg"}};
  const r=mergeNames(lang,names({b1:"Bogen",b2:"ein Geheimnis",b3:"Katana",b4:"<b>Ring</b>"},{r1:"Alte Rote",r2:"Neue Rote"}),names({b1:"Bow",b2:"a secret recipe Dagger",b3:"Katana",b4:"Ring"},{r1:"Old Red",r2:"New Red"}),data);
  eq(JSON.stringify(r.reds),'{"r1":"Alte Rote","r2":"Neue Rote"}',"item names: missing ones are added, outdated ones replaced, removed items go");
  eq(JSON.stringify(r.bases),'{"b1":"Bogen","b2":"Runendolch","b4":"Ring alt"}',"item names: a secret or odd name from the API is not taken, one equal to English is left out");
  eq([r.added,r.changed.length,r.gone].join(),"1,1,1","item names: the counts for the report");
}
/* the screenshot reader knows an item by its name in the language of the game */
{ const {LX,setLangId,setDcRev}=await import("../js/display-lang.js"),{dcParse}=await import("../js/drop-check.js"),{UNIQUES}=await import("../js/catalog.js"),{readLang}=await import("../tools/i18n.mjs"),was={...LX},L=readLang("de");
  setLangId("de");Object.assign(LX,{ui2:L.ui2,raw:L.lines,bases:L.bases,reds:L.reds});setDcRev(null);
  const miss=UNIQUES.filter(u=>L.reds[u.id]&&dcParse("Unique\n"+L.reds[u.id]+"\nItem Level 75").redName!==u.name);
  setLangId("en");Object.assign(LX,was);setDcRev(null);
  ok(miss.length<UNIQUES.length*.02&&!miss.some(u=>/\bRot\b/.test(u.name)),"screenshot reader: German unique names are recognised, also with an English word that is a German one ("+miss.map(u=>u.name).join(", ")+")");
  ok(UNIQUES.filter(u=>L.reds[u.id]).length>UNIQUES.length*.9,"nearly every unique has a German name");
}
/* ---- worn gear test: tools/hero-test.mjs (the run itself needs the API) ---- */
{ const H=await import("../tools/hero-test.mjs"),{OLD_ID}=await import("../js/patch-check.js"),{LINEN}=await import("../js/catalog.js");
  const row=(name,a,b)=>({name,a:a.flatMap(([v,n])=>Array(n).fill(v)),b:b.flatMap(([v,n])=>Array(n).fill(v))});
  eq(H.judge([row("x",[["show",100]],[["show",99],["hide",1]])]).length,0,"worn gear: one newly hidden item of 100 is no alarm");
  eq(H.judge([row("x",[["mark",100]],[["hide",5],["mark",95]])]).length,1,"worn gear: 5 newly hidden items of 100 are one");
  eq(H.judge([row("x",[["mark",100]],[["show",10],["mark",90]])]).length,1,"worn gear: 10 lost highlights of 100 are one");
  eq(H.judge([row("x",[["show",10]],[["hide",10]])]).length,0,"worn gear: too few items say nothing");
  const L=(id,trade,hardcore,a,b)=>({id,trade,hardcore,starts_at:a,ends_at:b}),now=Date.parse("2027-02-01");
  eq(H.currentLeague([L("hc",true,true,"2027-01-01","2027-03-01"),L("old",true,false,"2026-12-01","2027-01-01"),L("now",true,false,"2027-01-01","2027-03-01")],now).id,"now","worn gear: the running softcore trade league is used");
  eq(Object.entries(OLD_ID).filter(([o,n])=>o.replace(/^riven95_/,"") in LINEN&&!/^riven95_/.test(o)||!(n in LINEN||n.replace(/^riven95_/,"") in LINEN)).join(" "),"","old affix ids: every new id exists and no old one does");
}
/* ---- old affix ids in loaded filters are replaced (patch-check.js, fixOldIds) ---- */
{ const PC=await import("../js/patch-check.js");
  const fix=m=>{const f=decode("BOFILTER:1,-1|1,0,0,0,0,1,0,0,0,255,3:"+m).filter,n=PC.fixOldIds(f.rules);return n+" "+encode(f).split(",3:")[1];};
  eq(fix("a=attack_speed_local+Life+skill_level_bow;an=2;na=crit_local"),"1 a=attack_speed+Life+skill_level;an=2;na=crit_global","old ids become new ones, the rest stays as typed");
  eq(fix("a=armour_local+armour_local_small+flat_armour"),"1 a=flat_armour","no id twice");
  eq(fix("a=riven95_ring_attack_speed+riven95_skill_level_bow"),"1 a=riven95_attack_speed+skill_level","riven ids too, never one the game does not have");
  eq(fix("a=Life+fire_spell_added"),"0 a=Life+fire_spell_added","removed affixes without a successor are left alone");
}
/* ---- patch check: removed affixes, bases and reds in own rules (patch-check.js, ruleIssues kind "gone") ---- */
{ const G=await import("../js/ergo.js"),PC=await import("../js/patch-check.js"),{patchNew}=await import("../tools/patch-new.mjs"),{BUILTIN,builtinRules}=await import("../js/modules.js");
  const R=t=>decode("BOFILTER:1,-1|"+t).filter.rules,run=t=>G.ruleIssues(R(t)).filter(x=>x.kind==="gone").map(x=>x.sev+":"+x.fix).join();
  eq(run("1,0,0,0,0,1,0,0,0,255,3:a=armour_local"),"error:","only removed affixes: the rule never matches, no fix button");
  eq(run("1,0,0,0,0,1,0,0,0,255,3:a=armour_local+Life"),"warn:","one affix left: a note");
  eq(run("1,0,0,0,0,1,0,0,0,255,3:a=armour_local+life;all=1"),"error:","All of them with a removed affix never matches");
  eq(run("1,0,0,0,0,1,0,0,0,255,3:b=nope"),"error:","only unknown bases");
  eq(run("1,0,0,0,0,1,0,0,0,255,3:b=nope;nb=1"),"warn:","unknown id in a none-of list");
  eq(run("1,0,5,0,0,1,0,0,0,255,3:rn=kingbreaker_primal"),"error:","only removed reds");
  eq(run("0,0,0,0,0,1,0,0,0,255,3:a=armour_local"),"","rules that are off are ignored");
  eq(run("1,0,0,0,0,1,0,0,0,255,3:a=Life+Mana;b=Bow_1"),"","capital ids are known");
  ok(PC.goneIn(R("1,0,0,0,0,1,0,0,0,255,3:a=attack_speed_local")[0]).names[0].includes("→"),"a renamed affix names its new line");
  ok(BUILTIN.every(m=>builtinRules(m).rules.every(r=>!PC.goneIn(r))),"no built-in module names a removed id");
  const g=(b,lines)=>({source:{build:b},data:{lid:Object.fromEntries(lines),bases:[],reds:[]}});
  const pn=patchNew(g(1,[["x","X"],["y","Y"]]),g(2,[["y","Y"],["z","Z"],["x2","X"]]),null);
  eq(JSON.stringify([pn.added.lines,pn.gone]),JSON.stringify([["Z"],{x:"X"}]),"patchNew: new names and removed ids");
  eq(patchNew(g(2,[["y","Y"]]),g(3,[["y","Y"]]),pn),null,"patchNew: nothing changed");
}

/* API check (tools/api-check.mjs): no network, fake fetch. 304 keeps the cached copy, bad answers throw, the plan fetches only on a change */
{
  const send=(status,body,etag)=>async()=>({status,ok:status>=200&&status<300,headers:{get:k=>(k==="etag"?etag:null)},json:async()=>{if(body===undefined)throw new SyntaxError("not json");return body;}});
  const cached={etag:'W/"a"',data:{game_build:130}};
  let seen=null;
  const r304=await getCached("u",cached,async(u,o)=>{seen=o.headers["If-None-Match"];return {status:304,ok:false,headers:{get:()=>null}};});
  eq(seen,'W/"a"',"api-check: If-None-Match is sent");eq(r304.changed+"|"+r304.data.game_build,"false|130","api-check: 304 keeps the cached copy");
  const r200=await getCached("u",cached,send(200,{game_build:131},'W/"b"'));
  eq(r200.data.game_build+"|"+r200.etag+"|"+r200.changed,"131|W/\"b\"|true","api-check: 200 replaces the copy and its ETag");
  let t500=false,tbad=false;
  try{await getCached("u",null,send(500,{}));}catch{t500=true;}
  try{await getCached("u",null,send(200,undefined));}catch{tbad=true;}
  ok(t500&&tbad,"api-check: HTTP error and bad JSON throw (cache is then not written)");
  let tv=false;try{checkVersion({patch:"130"});}catch{tv=true;}
  ok(tv&&checkIndex({game_build:130,data_hash:"h",files:[]}).data_hash==="h","api-check: format check on version and index");
  const prev={index:{etag:"x",data:{data_hash:"h1",game_build:130}},version:{data:{game_data:{patch:"130"}}},files:{a:{}}};
  const idx={data_hash:"h1",game_build:130},vs={game_data:{patch:"130"}};
  eq(planFiles(prev,vs,idx).fetch,false,"api-check: unchanged hash, build and patch fetch no game files");
  eq(planFiles(prev,vs,{data_hash:"h2",game_build:130}).fetch,true,"api-check: new data_hash fetches game files");
  eq(planFiles(prev,{game_data:{patch:"131"}},idx).fetch,true,"api-check: new game_data.patch fetches game files");
  eq(planFiles(null,vs,idx).fetch,true,"api-check: first run fetches game files");
  eq(compareSets([["a","A"],["b","B"]],[["a","A2"],["c","C"]]).onlyApi.join()+"|"+compareSets([["a","A"],["b","B"]],[["a","A2"],["c","C"]]).onlyRepo.join()+"|"+compareSets([["a","A"]],[["a","A2"]]).nameDiff.join(),"b|c|a","api-check: only-in-API, only-in-repo and name differences");
}
