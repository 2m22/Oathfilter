/* Logic tests: game data: data version, catalog, affix lines, which mods fit which item type and base. */
import {readFileSync} from "node:fs";
import {idolLineId,REDD,REDN,DATA,AFF,UNIQUES,genItem,LINEN,DATA_BUILD,BASES,lineFit,baseLines,baseInType,redInType} from "../js/filter-engine.js";
import * as CFG from "../js/config.js";
import {ok,eq} from "./lib.mjs";

/* ---- data version ---- */
/* no patch number, count, weight or flag is written down here: tools/patch-auto.mjs updates the data on its own and these tests decide if it may go to test */
ok(Number.isInteger(DATA_BUILD.build)&&DATA_BUILD.build>=134&&DATA_BUILD.apiChecked<=DATA_BUILD.build,"data build and API check are plausible");
{ const M=await import("../js/filter-engine.js"),red=id=>(M.DATA.reds.find(x=>x[0]===id)||[])[1];
  ok(M.DATA.reds.length>=380,"named reds are complete (409 in patch 134)");
  eq(red("sr29_nugiyens_bladebrew"),"Nugiyen's Bladebrew","new red: Bladebrew");
  eq(red("sr29_milky_way_kote"),"Milky Bushido Kote","new red: Kote");
  eq(red("the_kindled_ward"),"The Kindled Ward","new red: Kindled Ward");
  eq(red("signet_of_the_lost_order"),"Signet of the Lost Order","the Signet variants are one red since patch 132");
  ["Gravesong|scythe_5","Gravetithe|scythe_6","Nugiyen's Bladebrew|oathbound_girdle","Milky Bushido Kote|leather_gloves_7","The Kindled Ward|shield_12","Signet of the Lost Order|diamond_ring"].forEach(l=>{const p=l.split("|");ok(UNIQUES.some(u=>u.name===p[0]&&u.base.id===p[1]),"drop sample entry: "+l);});
}

/* ---- picker: no double entries, and the list is not capped below the game limit ---- */
{ const ids=DATA.lines.map(x=>x[1]);eq(new Set(ids).size,ids.length,"every named line is listed once");
  const labs=Object.keys(REDN).map(i=>REDD[i]);eq(new Set(labs).size,labs.length,"every red has its own label (Primal copies and the Signets are told apart)");
  eq(REDD.the_oath_unbroken,"The Oath Unbroken","a Primal red keeps its plain name (no separate Primal ids since patch 132)");eq(REDD.signet_of_the_lost_order,"Signet of the Lost Order","the Signet is one red");
  const app=(await import("node:fs")).readFileSync(new URL("../js/app.js",import.meta.url),"utf8"),fn=app.slice(app.indexOf("function renderPickList"),app.indexOf("function renderPickList")+400);
  ok(fn.includes("full=ids.length>=MAXL[k]")&&!/full=ids\.length>=\d/.test(fn),"the picker closes at the game limit (6 / 12), not at a fixed 4");
  let pen=0;for(let i=0;i<4000;i++){const it=genItem({kind:"amulet",ilvl:84});if(it&&it.mods&&it.mods.some(m=>/_pen95_/.test(m.id||m.group||"")))pen++;}eq(pen,0,"pen95 lines do not drop in the test (game switch)"); }

/* ---- Advanced: list only mods that fit / only fit the rule's item type ---- */
{
  { const idl=lineFit(14),labs=Object.entries(LINEN).filter(([id])=>/^idol_/.test(id)&&!/^idol_grand/.test(id)).map(x=>x[1]);
    ok(idl&&labs.every(l=>idl.fits.has(l))&&idl.fits.has(LINEN.idol_life_s),"Idols type: every normal Idol line is listed (+X to maximum Life included)"); }
  eq(lineFit(0),null,"Any gear has no mod filter");eq(lineFit(17),null,"Gems have no mod filter");
  const L=id=>LINEN[id],ring=lineFit(10),bow=lineFit(18),wep=lineFit(1),helm=lineFit(5),staff=lineFit(31),amu=lineFit(11),jew=lineFit(3);
  ok(ring.fits.has(L("life"))&&ring.fits.has(L("life_on_kill132"))&&!ring.fits.has(L("flat_armour")),"Rings can roll Life and Life on kill but not Armour");
  ok(bow.fits.has(L("fire_added_local"))&&bow.fits.has(L("life_leech"))&&bow.fits.has(L("skill_level_attack")),"Bows can roll added fire, leech and attack skill levels");
  ok(!bow.fits.has(L("fire_spell_added_2h"))&&!bow.fits.has(L("flat_armour")),"Bows cannot roll spell damage or Armour");
  ok(wep.fits.has(L("crit_global"))&&[...bow.fits].every(x=>wep.fits.has(x)),"Weapons cover everything a bow can roll");
  ok(wep.only.has(L("phys_added_local"))&&!wep.only.has(L("life")),"Weapons: Adds Physical Damage is weapon-only, Life is not");
  ok(amu.only.has(L("all_attr"))&&jew.only.has(L("all_res")),"Amulets: All Attributes is amulet-only; Jewellery: All Resistances is jewellery-only");
  ok(helm.fits.has(L("life"))&&!helm.fits.has(L("attack_added_cold")),"Helms roll Life but no attack flat damage");
  ok(staff.fits.has(L("spell_inc_2h")),"Staves can roll 2H spell damage");
  {const all9=lineFit(9),sh=lineFit(9,"shield"),to=lineFit(9,"tome"),qv=lineFit(9,"quiver");
   ok(sh&&to&&qv&&all9,"type 9 can be narrowed to shields, foci or quivers");
   ok(qv.fits.has(L("attack_speed"))&&sh.fits.has(L("attack_speed"))&&!to.fits.has(L("attack_speed")),"attack speed rolls on quivers and shields, not on foci (patch 132)");
   ok(sh.fits.has(L("max_fire_res91"))&&!to.fits.has(L("max_fire_res91"))&&!qv.fits.has(L("max_fire_res91")),"maximum resistance rolls on shields only");
   ok(to.fits.has(L("minion_dmg"))&&sh.fits.has(L("minion_dmg"))&&!qv.fits.has(L("minion_dmg")),"minion damage rolls on foci and shields, not on quivers (patch 132)");
   ok(to.fits.has(L("poison_dmg_inc"))&&!sh.fits.has(L("poison_dmg_inc")),"a focus rolls poison damage, a shield does not (patch 132)");
   ok([...sh.fits].every(x=>all9.fits.has(x))&&[...to.fits].every(x=>all9.fits.has(x))&&[...qv.fits].every(x=>all9.fits.has(x)),"each kind is a subset of the combined type");
   ok(lineFit(10,"quiver")===lineFit(10),"the kind only matters for type 9");}
  {const L2=id=>LINEN[id],shB=baseLines(["shield_1"]),toB=baseLines(["tome_1"]),qvB=baseLines(["hunters_quiver"]);
   ok(shB&&toB&&qvB,"shield, focus and quiver bases give their own mod lists");
   ok(qvB.has(L2("attack_speed"))&&shB.has(L2("attack_speed"))&&!toB.has(L2("attack_speed")),"picked bases: attack speed for the quiver and the shield, not the focus");
   ok(shB.has(L2("max_fire_res91"))&&!toB.has(L2("max_fire_res91"))&&!qvB.has(L2("max_fire_res91")),"picked bases: maximum resistance only for the shield");
   ok(toB.has(L2("minion_dmg"))&&shB.has(L2("minion_dmg"))&&!qvB.has(L2("minion_dmg")),"picked bases: minion damage for the focus and the shield, not the quiver");}
  {ok(baseInType(18,"bow_1")&&!baseInType(18,"sword1h_1")&&!baseInType(18,"iron_ring"),"base list by type: Bows keep bows only");
   ok(baseInType(9,"shield_1")&&baseInType(9,"tome_1")&&baseInType(9,"hunters_quiver")&&!baseInType(9,"iron_ring"),"type 9 keeps shields, foci and quivers");
   ok(!baseInType(9,"shield_1","quiver")&&baseInType(9,"hunters_quiver","quiver")&&baseInType(9,"tome_1","tome"),"type 9 narrowed to one kind");
   ok(baseInType(13,"ct_proj_bow_8")&&!baseInType(13,"bow_1"),"Core-touched keeps core-touched bases only");
   ok(baseInType(33,"dwarven_rune")&&!baseInType(33,"bow_1"),"Dwarven Runes keep the rune base only");
   ok(baseInType(0,"bow_1")&&baseInType(15,"bow_1"),"Any gear and flag types do not narrow the base list");}
  {ok(baseInType(0,"plate_chest_1","",1)&&!baseInType(0,"silk_chest_1","",1)&&!baseInType(0,"leather_chest_1","",1),"defence type 1 (Armour): plate only");
   ok(baseInType(0,"brigandine_chest_1","",4)&&!baseInType(0,"plate_chest_1","",4)&&baseInType(0,"chain_chest_1","",5)&&baseInType(0,"ritual_chest_1","",6),"defence types 4/5/6 match the hybrid bases");
   ok(baseInType(6,"plate_chest_1","",1)&&!baseInType(5,"plate_chest_1","",1)&&!baseInType(6,"plate_helm_1","",1)&&baseInType(5,"plate_helm_1","",1),"type and defence type combine (AND)");
   ok(!baseInType(0,"iron_ring","",1)&&!baseInType(0,"bow_1","",3),"jewellery and weapons have no defence type");
   const pa=lineFit(2,"",1),ps=lineFit(2,"",3),ph=lineFit(2,"",5),pc=lineFit(6,"",1),pall=lineFit(2);
   ok(pa&&ps&&ph&&pc,"mod filter works for type + defence type");
   ok(pa.fits.has(LINEN["flat_armour"])&&!ps.fits.has(LINEN["flat_armour"])&&ps.fits.has(LINEN["es_local"])&&!pa.fits.has(LINEN["flat_evasion"]),"local Armour only on armour bases, local ES on ES bases, no Evasion on plate (flat ES text is shared with the global ES line)");
   ok(ph.fits.has(LINEN["flat_armour"])&&ph.fits.has(LINEN["es_local"])&&!ph.fits.has(LINEN["flat_evasion"]),"Armour + ES hybrid rolls armour and ES, not evasion");
   ok([...pa.fits].every(x=>pall.fits.has(x))&&pc.fits.size<=pa.fits.size,"narrowing never adds mods");
   ok(lineFit(0,"",1)&&!lineFit(0,"",0),"Any gear gets a mod filter once a defence type is set");}
  {const rid=u=>u.id,bowU=UNIQUES.find(u=>u.base.sub==="bow"),amuU=UNIQUES.find(u=>u.base.kind==="amulet"),plateU=UNIQUES.find(u=>u.base.tags.includes("Armour")&&u.base.kind==="chest"&&!u.base.tags.includes("Evasion")&&!u.base.tags.includes("EnergyShield"));
   ok(bowU&&amuU&&plateU,"found sample uniques");
   ok(redInType(18,rid(bowU))&&!redInType(18,rid(amuU))&&redInType(11,rid(amuU))&&!redInType(11,rid(bowU)),"named reds follow the item type");
   ok(redInType(0,rid(bowU))&&redInType(15,rid(bowU)),"Any gear and flag types keep every red");
   ok(redInType(0,rid(plateU),"",1)&&!redInType(0,rid(plateU),"",3)&&!redInType(0,rid(bowU),"",1),"named reds follow the defence type");
   ok(redInType(0,rid(bowU),"",0,[bowU.base.id])&&!redInType(0,rid(bowU),"",0,[amuU.base.id])&&redInType(0,rid(bowU),"",0,[]),"named reds follow the picked bases (empty pick = all)");
   ok(redInType(0,"no_such_red_id"),"a red without a known base always stays");}
  eq(lineFit(33),null,"Dwarven Runes have no mod filter (their affixes are not in the page data)");
  {const f=lineFit(14),want=["IdolLife_s","IdolLife_x"].map(i=>LINEN[idolLineId(i)]);ok(f&&want.every(t=>t&&f.fits.has(t)),"Idols: normal Idol affixes such as life can roll on Idols");
   const miss=AFF.filter(a=>/^idol/i.test(a.id)&&!/^idol_grand/.test(a.id)&&a.tags.some(t=>BASES.some(b=>b.kind==="idol"&&b.tags.includes(t)))).map(a=>LINEN[a.id]||LINEN[idolLineId(a.id)]).filter(t=>t&&!f.fits.has(t));eq(miss.length,0,"Idols: no Idol affix is missing from the mod filter");
   const it=BASES.find(b=>b.kind==="idol");ok(baseLines([it.id]).size>0&&[...baseLines([it.id])].every(t=>f.fits.has(t))&&baseLines(BASES.filter(b=>b.kind==="idol").map(b=>b.id)).has(want[0]),"Idols: the picked-bases filter knows them too");}
  [10,18,1,5,6,7,8,11,12,31,32,34].forEach(t=>{const f=lineFit(t);ok(f&&f.fits.size>0&&[...f.only].every(x=>f.fits.has(x)),"type "+t+": only is a subset of fits");});
  ok(!bow.only.has(L("fire_added_local")),"a line shared with other types is not exclusive");
}

/* ---- Advanced: with bases picked, only mods that can roll on those bases are listed ---- */
{
  const L=id=>LINEN[id],bow=baseLines(["bow_1"]);
  eq(baseLines([]),null,"no bases: no filter");eq(baseLines(["not_a_base"]),null,"unknown base ids are ignored");
  ok(bow.has(L("fire_added_local"))&&bow.has(L("skill_level_attack"))&&bow.has(L("crit_global")),"a bow can roll added fire, attack skill levels and crit");
  ok(!bow.has(L("flat_armour"))&&!bow.has(L("fire_spell_added_2h"))&&!bow.has(L("all_attr")),"a bow cannot roll Armour, 2H spell damage or All Attributes");
  const both=baseLines(["bow_1","iron_ring"]);ok([...bow].every(x=>both.has(x))&&both.has(L("all_res"))&&!bow.has(L("all_res")),"two bases: the lines of both are listed");
  ok(baseLines(["ash_bow_7"]).has(L("fire_added_local"))&&baseLines(["ct_proj_bow_8"]).has(L("fire_added_local")),"Ashen and Core Touched bases follow their base type");
  ok(baseLines(["iron_ring"]).size<bow.size+25&&baseLines(["iron_ring"]).has(L("life")),"a ring rolls Life");
}

/* ---- game catalog: data/game.json (tools/import-gamefiles.mjs) -> js/catalog.js; filter-engine.js re-exports it ---- */
{ const C=await import("../js/catalog.js"),E=await import("../js/filter-engine.js"),{fmtGame}=await import("../tools/game-json-format.mjs");
  const txt=readFileSync(new URL("../data/game.json",import.meta.url),"utf8"),g=JSON.parse(txt);
  eq(Object.keys(g).join(),"_doc,source,data,rivenLines,switchLines,baseGroups,armour,dropWeights,variants,special,looseBases,uniques,chase,primal,affixes,tierWeights,tierMax,tierDepth,idol,condLines","game.json: the known sections in importer order");
  ok(fmtGame(g)===txt,"game.json keeps the importer layout (run the importer instead of editing by hand)");
  ok(g.source&&g.source.build===CFG.DATA_BUILD.build&&g.source.read===CFG.DATA_BUILD.read,"game.json source matches DATA_BUILD (build "+CFG.DATA_BUILD.build+", read "+CFG.DATA_BUILD.read+")");
  ok(/not official/i.test(g.source.note||""),"game.json source says it is not official data");
  /* counts as in DATA_BUILD 98 (playtest files) */
  ok(C.DATA.bases.length>=650&&C.BASES.length>=430,"catalog: bases are complete (702 names in patch 134)");eq(Object.keys(C.BASE_BY_ID).length,C.DATA.bases.length,"catalog: every base id is known");
  eq(C.UNIQUES.length,C.DATA.reds.length,"catalog: every red is in the drop list");ok(C.AFF.length>=370,"catalog: affixes are complete (397 in patch 134)");
  eq(Object.keys(C.DATA.bases.reduce((o,x)=>(o[x[0]]=1,o),{})).length,C.DATA.bases.length,"catalog: base ids are unique");
  ok(C.DATA.bases.every(x=>C.BASE_BY_ID[x[0]]&&C.BASE_BY_ID[x[0]].name===x[1]),"catalog: every base name belongs to a base with the same name");
  /* reds: every red has its own id; nothing links by name */
  const ids=g.uniques.map(u=>u.id);
  eq(new Set(ids).size,ids.length,"game.json: red ids are unique");
  ok(ids.every(i=>typeof i==="string"&&/^[a-z0-9_]+$/.test(i)),"game.json: every red has an id");
  eq(ids.slice().sort().join(),C.DATA.reds.map(x=>x[0]).sort().join(),"game.json: the drop list and the red names have the same ids");
  ok(g.uniques.every(u=>C.REDN[u.id]===u.name.replace(/ \(Primal\)$/,"")),"game.json: every red's name matches its id");
  ok(C.UNIQUES.every(u=>u.id&&C.UNIQUE_BY_ID[u.id]===u&&u.base&&C.BASE_BY_ID[u.base.id]===u.base),"catalog: every red has an id and a known base");
  ok(g.uniques.every(u=>/^[CPS]?$/.test(u.flag)&&Number.isInteger(u.lvl)&&u.w>=0&&u.stats.split(", ").every(k=>/^\w+\.\w+$/.test(k))),"game.json: red flags, levels, weights and stat keys are well-formed");
  ok(g.primal.every(i=>i in C.REDN),"game.json: every Primal id is a red");
  ok(g.chase.every(n=>C.DATA.reds.some(x=>x[1]===n)),"game.json: every chase name is a red");
  eq(C.UNIQUES.filter(u=>u.flag==="P").map(u=>u.id).sort().join(),g.primal.slice().sort().join(),"game.json: the P flag and the Primal list agree");
  /* bases */
  ok(g.variants.every(v=>C.BASE_BY_ID[v[2]]&&/^(ct|ash)_/.test(v[0])),"game.json: every variant has a known base");
  ok(g.special.every(v=>/^gm_/.test(v[0])&&["ring","amulet","belt"].includes(v[2])),"game.json: special bases are Gnome-made jewellery");
  ok(C.BASES.every(b=>b.name&&b.kind&&Number.isInteger(b.lvl)&&b.tags.length&&new Set(b.tags).size===b.tags.length),"catalog: droppable bases have a name, kind, level and tags (no tag twice)");
  /* affixes, tiers, Idols */
  eq(new Set(C.AFF.map(a=>a.id)).size,C.AFF.length,"catalog: affix ids are unique");
  ok(C.AFF.every(a=>(a.type==="P"||a.type==="S")&&a.n>=1&&a.hi>=a.lo&&(!a.lv||a.lv.length===a.n)),"catalog: affixes have a type, tiers and levels per tier");
  ok(Object.entries(g.tierWeights).every(([id,w])=>{const a=C.AFF.find(x=>x.id===id);return a&&w.length===a.n&&w.every(x=>x>0);}),"game.json: tier weights belong to an affix and have one weight per tier");
  ok(C.AFF.filter(a=>!/^Idol|^idol_grand_/.test(a.id)).every(a=>a.id in C.LINEN),"catalog: every gear affix has a line text");
  ok(C.AFF.filter(a=>/^Idol[A-Z]/.test(a.id)).every(a=>C.idolLineId(a.id) in C.LINEN),"catalog: every Idol affix leads to a line id");
  ok(g.condLines.every(i=>C.AFF.some(a=>a.id===i)&&C.COND_LINE.has(i)),"game.json: switch-only lines are affixes");
  ok(g.rivenLines.every(i=>i in C.LINEN&&C.LINEN["riven95_"+i]===C.LINEN[i]),"game.json: Riven lines show their normal line's text");
  ok(g.data.lines.every(x=>x[1] in C.LINEN),"game.json: every picker line has a text");
  /* filter-engine.js holds no game data of its own and passes the catalog on unchanged */
  /* the engine modules (filter-engine.js re-exports them) hold no game data of their own */
  const ENG=["filter-engine","display-lang","rule-format","rule-match","rule-eval","drop-sim","presets","easy-core","easy-gen","easy-state","build-import"];
  ENG.forEach(m=>{const t=readFileSync(new URL("../js/"+m+".js",import.meta.url),"utf8");ok(!/const (DATA|AFF|UNIQUES|BASES|CHASE|PRIMAL_IDS)\s*=|_SRC\s*=\s*`|\|Projectiles\.Flat/.test(t)&&t.length<40000,m+".js has no embedded game data ("+t.length+" bytes)");});
  /* filter-engine.js is only the barrel: re-exports and the one EZ start-up call */
  const barrel=readFileSync(new URL("../js/filter-engine.js",import.meta.url),"utf8").replace(/\/\*[^]*?\*\//g,"");
  ok(barrel.split("\n").filter(l=>l.trim()).every(l=>/^(export \{[^}]+\} from "\.\/[a-z-]+\.js";|import \{initEz\} from "\.\/easy-state\.js";|initEz\(\);)$/.test(l.trim())),"filter-engine.js only re-exports the engine modules");
  ok(ENG.slice(1).every(m=>barrel.includes("\"./"+m+".js\"")),"filter-engine.js re-exports every engine module");
  ok(E.EZ&&E.EZ.s&&E.EZ.m,"EZ (Easy Mode state) is loaded once the engine is loaded");
  /* no import cycles between the engine modules (easy-gen and build-import used to import each other) */
  const IMP={};ENG.slice(1).forEach(m=>{IMP[m]=[...readFileSync(new URL("../js/"+m+".js",import.meta.url),"utf8").matchAll(/^import [^\n]*from "\.\/([a-z-]+)\.js"/gm)].map(x=>x[1]).filter(x=>ENG.includes(x));});
  const cyc=[];const walk=(m,path)=>{if(path.includes(m)){cyc.push(path.concat(m).join(" -> "));return;}(IMP[m]||[]).forEach(n=>walk(n,path.concat(m)));};Object.keys(IMP).forEach(m=>walk(m,[]));
  eq(cyc.slice(0,3).join(" | "),"","engine modules import each other in one direction only (no cycle)");
  ok(!IMP["easy-gen"].includes("build-import")&&!IMP["build-import"].includes("easy-gen")||!IMP["easy-gen"].includes("build-import"),"easy-gen.js does not import build-import.js");
  ["DATA","BASES","BASE_BY_ID","UNIQUES","REDN","AFF","TIERW","IDOL","CHASE","PRIMAL","PRIMAL_IDS","GA","GA_GM","GA_ASH","GA_IDS","LINEN","VARIANTS","SPECIAL","CATKEYS","redIdOf","idolLineId"].forEach(k=>ok(E[k]!==undefined&&E[k]===C[k],"filter-engine.js re-exports "+k+" from catalog.js"));
  eq(E.redIdOf("The Oath Unbroken"),"the_oath_unbroken","redIdOf reads red names (share data, module texts)");eq(E.redIdOf("Kingbreaker (Primal)"),"kingbreaker","an old Primal name now finds the plain red (no separate Primal ids since patch 132)"); }

ok(Object.values(DATA.lid).every(t=>!/undefined/.test(t)),"no affix line is called undefined");

/* every "Has a line" value can be met by some rolled affix (the map once used group names the data no longer has) */
{ const E=await import("../js/filter-engine.js"),have=new Set(E.AFF.flatMap(a=>E.LINEMAP[a.group]||[]));
  eq(E.T.line.map(o=>o[0]).filter(v=>v&&!have.has(v)).join(),"","every line value matches at least one affix group");
  const r=E.newRule({rarity:4,line:1});let hit=0;for(let i=0;i<3000;i++)if(E.matches(r,E.genItem({cls:"raremid",lvl:84})))hit++;
  ok(hit>0,"a \"Has a line: Life\" rule matches rolled rares in the drop test");}
