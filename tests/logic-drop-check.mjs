/* Logic tests: screenshot reader (text side) and the item result view. */
import {readFileSync} from "node:fs";
import {newRule,BASES} from "../js/filter-engine.js";
import {ok,eq} from "./lib.mjs";

/* ---- screenshot reader, text side (js/drop-check.js): loads without a page, reads tooltip text, checks it against the rules ---- */
{ const D=await import("../js/drop-check.js"),app=readFileSync(new URL("../js/app.js",import.meta.url),"utf8"),dc=readFileSync(new URL("../js/drop-check.js",import.meta.url),"utf8");
  ok(!/from "\.\/app\.js"/.test(dc)&&!/\b(?:document|window)\.|\bnew Image\b|Tesseract/.test(dc),"drop-check.js is the plain reader: no page, no OCR library (that is drop-ocr.js)");
  ok(!/^(?:document|window)\./m.test(readFileSync(new URL("../js/drop-ocr.js",import.meta.url),"utf8")),"drop-ocr.js needs no page at load");
  { const FE=await import("../js/filter-engine.js"),no=FE.LANGS.map(l=>l[0]).filter(c=>c!=="en"&&!/^[a-z]{3}(_[a-z]+)?$/.test(D.DC_OCR[c]||""));
    eq(no.join(),"","data/ocr-langs.json has an OCR language for every page language");
    eq(Object.entries(D.TIER_RANGES).filter(([,v])=>!v.split(";").every(x=>/^[\d.]+-[\d.]+(~[\d.]+-[\d.]+)?$/.test(x))).map(x=>x[0]).join(),"","data/tier-ranges.json: every tier is min-max or min-max~min-max"); }
  ok(/from "\.\/drop-check\.js"/.test(app)&&!/function dcParse\(|const dcPrep=/.test(app),"app.js uses drop-check.js instead of its own copy");
  const r=D.dcParse("Rare\nAmethyst Ring\nItem Level 82\n+52 to maximum Life [45-59]\n+38% to Fire Resistance\nRequires Level 60");
  eq([r.rar,r.baseId,r.ilvl,r.req].join(),"R,amethyst_ring,82,60","screenshot text: rarity, base, item level, required level");
  eq(r.mods.map(m=>m.label).join("|"),"+X to maximum Life|+X% to Fire Resistance","screenshot text: affix lines");
  eq(r.mods[0].rng,"45-59","screenshot text: the tier range in brackets is kept");
  const u=D.dcParse("Unique\nKingbreaker\nItem Level 75");
  eq([u.rar,u.redId,u.baseId].join(),"U,kingbreaker,greatmace_7","screenshot text: a red is found by name and gets its id and base");
  const c=D.dcCheck(r);ok(c&&c.d===r,"dcCheck returns the parsed drop with the rule check");
  { /* t and n belong to the named lines (a=), like in rule-match.js: T5 Life + T1 Fire Res must not pass "Life, T1" */
    const mk=m=>({type:0,rarity:0,level:0,action:2,on:1,line:0,quality:0,count:0,m}),dd=(t1,t2)=>Object.assign({},r,{mods:[{label:r.mods[0].label,tier:t1,tiers:8,lines:[]},{label:r.mods[1].label,tier:t2,tiers:8,lines:[]}]});
    const life=D.dcAff(r.mods[0].label).id,fire=D.dcAff(r.mods[1].label).id;
    eq(D.dcRule(mk([["a",life],["t","1"]]),dd(5,1)).s,"no","screenshot check: a=Life t=1 does not pass when only another line is T1");
    eq(D.dcRule(mk([["a",life],["t","1"]]),dd(1,5)).s,"yes","screenshot check: a=Life t=1 passes when Life is T1");
    eq(D.dcRule(mk([["a",life+"+"+fire],["t","1"],["n","2"]]),dd(1,5)).s,"no","screenshot check: n=2 counts named lines that reach t");
    eq(D.dcRule(mk([["a",life],["t","1"]]),dd(null,1)).s,"maybe","screenshot check: unreadable tier of a named line is maybe");
    { const pf=D.dcAff(r.mods[0].label).type==="P"?1:2; /* k=1 only prefix lines, k=2 only suffix lines (confirmed in game) */
      const d2=dd(1,5);d2.mods[0].pre=pf;d2.mods[1].pre=3-pf;
      eq(D.dcRule(mk([["a",life],["t","1"],["k",String(pf)]]),d2).s,"yes","screenshot check: k matches the position of the named line");
      eq(D.dcRule(mk([["a",life],["t","1"],["k",String(3-pf)]]),d2).s,"no","screenshot check: k rejects the named line on the other position"); } } }
/* ---- single item check: one result view for builder and screenshot (js/item-result.js) ---- */
{ const R=await import("../js/item-result.js"),E=await import("../js/ergo.js"),D=await import("../js/drop-check.js"),FE=await import("../js/filter-engine.js");
  const keep=FE.F.rules;
  const rare=newRule({action:2,rarity:4}),idol=newRule({action:0,type:14}),off=newRule({action:3,on:0});
  [off,idol,rare].forEach((r,i)=>r.id="ic"+i);
  FE.F.rules=[off,idol,rare];
  const ring=BASES.find(b=>b.kind==="ring"&&!b.variant);
  const ctx={rules:FE.F.rules,esc:s=>String(s),actWord:a=>"act"+a,summary:()=>"sum"};
  const text="Rare "+ring.name+"\nItem Level 77";
  const d=D.dcParse(text),shot=R.fromShot(D.dcCheck(d),FE.F.rules,D.DC_DET(d));
  const built=R.fromBuild(E.testDrop(FE.F.rules,E.testItem({base:ring.id,rar:"R",lvl:77,lines:[]})));
  eq([shot.hit&&shot.hit.i,shot.offAbove.join()].join("|"),[built.hit&&built.hit.i,built.offAbove.join()].join("|"),"both ways name the same first rule and the same switched-off rule");
  ok(/First rule that fits/.test(R.resultHtml(shot,ctx))&&/First rule that fits/.test(R.resultHtml(built,ctx)),"one renderer for both ways");
  FE.F.rules=[idol];ctx.rules=FE.F.rules;
  const miss=R.fromShot(D.dcCheck(d),FE.F.rules,[]),bmiss=R.fromBuild(E.testDrop(FE.F.rules,E.testItem({base:ring.id,rar:"R",lvl:77,lines:[]})));
  ok(miss.none&&miss.near.length===1&&miss.near[0].misses.includes("item type")&&bmiss.near[0].misses.includes("item type"),"without a hit both ways list the closest rule and what does not fit");
  ok(/Closest rules/.test(R.resultHtml(miss,ctx)),"closest rules are drawn");
  FE.F.rules=[idol,rare];ctx.rules=FE.F.rules;
  const named=D.dcParse(text+"\nLoot filter rule 1"),m=R.fromShot(D.dcCheck(named),FE.F.rules,[]);
  eq(m.stated&&m.stated.state,"differ","a tooltip rule that differs from our check is said so");
  FE.F.rules=[idol,Object.assign({},rare,{on:0})];ctx.rules=FE.F.rules;
  const dis=R.fromShot(D.dcCheck(D.dcParse(text+"\nLoot filter rule 2")),FE.F.rules,[]);
  ok(dis.stated.state==="off"&&/switched off in your filter/.test(R.resultHtml(dis,ctx))&&!/Cannot confirm/.test(R.resultHtml(dis,ctx)),"a tooltip rule that is switched off is said so");
  const s=R.specFromShot(d);
  eq([s.spec.base,s.spec.rar,s.spec.lvl].join(","),[ring.id,"R",77].join(","),"the read values go into the builder");
  ok(s.missed.includes("sockets")&&!s.missed.includes("item level"),"what was not read is named");
  const life=E.linesForBase(ring.id).find(a=>/Life/.test(a.label));
  const w=R.specFromShot(Object.assign({},d,{mods:[{label:life.label,tier:null},{label:"",tier:1}]}));
  eq([w.spec.lines.length,w.spec.lines[0].tier].join(","),[1,life.tiers].join(","),"an unknown tier becomes the lowest one");
  ok(w.missed.includes("some tiers")&&w.missed.includes("some affixes"),"and is reported, like unread affixes");
  eq(R.specFromShot(D.dcParse("nothing here")),null,"no item, nothing to take over");
  { const {createI18n}=await import("../js/i18n.js"),{readFileSync}=await import("node:fs");
    const de=JSON.parse(readFileSync(new URL("../lang/de.json",import.meta.url),"utf8")).ui3,I=createI18n(()=>de);
    const two=D.dcCheck(Object.assign({},d,{mods:[{label:"",tier:null,unsure:true},{label:"",tier:null,unsure:true}]})).notes.filter(n=>/does not fit the affix table/.test(n));
    eq(two.length,2,"one note per unsure affix tier");
    const shown=[...two,...D.DC_DET(Object.assign({},d,{rar:null,kind:null,ilvl:null,req:40,grade:90,mods:[]})),"Reading the text… 40%","Uniques and Reds are never hidden."];
    eq(shown.filter(t=>I.lookup(t)===t).join(" | "),"","checker notes, chips and status texts have a German translation"); }
  FE.F.rules=keep; }
