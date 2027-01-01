/* Logic tests: translation lookup, translation tool and glossary. */
import {readFileSync} from "node:fs";
import {T} from "../js/filter-engine.js";
import {ok,eq} from "./lib.mjs";

/* Page translation: ui3 tables and the lookup (templates, English fallback) */
{ const fsx=await import("node:fs"),{createI18n}=await import("../js/i18n.js");
  const rd=c=>JSON.parse(fsx.readFileSync(new URL("../lang/"+c+".json",import.meta.url),"utf8")).ui3||{};
  const de=rd("de"),keys=Object.keys(de);
  ok(keys.length>=120,"German has a page translation table ("+keys.length+" strings)");
  ["fr","es-ES","es-419","it","pt-BR","nl","pl","ru","uk","zh-Hans","ja","ko","tr","sv","bg","cs","da","el","fi","hu","ro","id","nb","vi","zh-Hant","pt-PT","ms"].forEach(c=>{const d=rd(c);
    /* open translations are allowed on test; tools/i18n.mjs check --strict blocks them on main */
    ok(Object.keys(d).length>=120,c+" has a page translation table");
    ok(keys.every(k=>!d[k]||(k.match(/\{\w+\}/g)||[]).sort().join()===((d[k]||"").match(/\{\w+\}/g)||[]).sort().join()),c+" keeps the {n}/{m} placeholders");});
  let dict=de;const I=createI18n(()=>dict);
  ok(I.tx("Filter strictness")==="Filterstrenge","tx translates a known string");
  ok(I.tx("Never heard of this")==="Never heard of this","tx leaves an unknown string English");
  ok(I.tx("3 picked")==="3 gewählt"&&I.tx("{n} picked",{n:5})==="5 gewählt","tx fills {n} templates");
  ok(I.tx("Ashen bases 2/8")==="Ashen-Basen 2/8","tx matches templates with two placeholders");
  dict={};ok(I.tx("Filter strictness")==="Filter strictness","an empty table returns English");
}
/* ---- translation tool and game-term glossary (tools/i18n.mjs, data/i18n-glossary.json) ---- */
{ const T=await import("../tools/i18n.mjs"),fsx=await import("node:fs"),os=await import("node:os"),px=await import("node:path");
  eq(readFileSync(new URL("../data/i18n-glossary.json",import.meta.url),"utf8"),T.glossaryText(),"i18n-glossary.json matches the game words in lang/*.json (node tools/i18n.mjs glossary --write)");
  const g=JSON.parse(T.glossaryText());ok(g.terms.length>=15&&g.terms.every(t=>Object.keys(t.tr).length===28),"glossary: every game term in all 28 page languages");
  eq(g.terms.find(t=>t.en==="Item level").tr.de,"Gegenstandsstufe","glossary: German Item level is the game word");
  const r=T.check();eq(r.errors.join(" | "),"","tools/i18n.mjs check: no errors");
  ok(T.check(true).errors.length===r.errors.length+r.open.length,"check --strict (main) counts every open translation as an error");
  ok(/i18n\.mjs check \$\{\{ github\.ref == 'refs\/heads\/main' && '--strict'/.test(readFileSync(new URL("../.github/workflows/pages.yml",import.meta.url),"utf8")),"deploy of main requires every translation");
  eq(T.hints("Item level {n}+","de",g).map(h=>h.game).join(),"Gegenstandsstufe","glossary hints name the game word for a key");
  ok(T.glossaryMiss("Item level","Artikelebene","de",g).length===1&&T.glossaryMiss("Item level","Gegenstandsstufe","de",g).length===0,"glossary flags a machine word (Artikelebene) and accepts the game word");
  /* apply on a copy: adds and replaces in place, one entry per line, refuses a placeholder mismatch */
  const tmp=fsx.mkdtempSync(px.join(os.tmpdir(),"of-i18n-"));["de","fr"].forEach(c=>fsx.copyFileSync(new URL("../lang/"+c+".json",import.meta.url),px.join(tmp,c+".json")));
  const before=fsx.readFileSync(px.join(tmp,"fr.json"),"utf8");
  T.applyTranslations({de:{"Zz test {n}":"Zz Test {n}","Close":"Zu"},fr:{"Zz test {n}":"Zz essai {n}"}},tmp);
  const de2=JSON.parse(fsx.readFileSync(px.join(tmp,"de.json"),"utf8")),fr2=fsx.readFileSync(px.join(tmp,"fr.json"),"utf8");
  ok(de2.ui3["Zz test {n}"]==="Zz Test {n}"&&de2.ui3.Close==="Zu","apply adds a key and replaces a value");
  ok(fr2.split("\n").length===before.split("\n").length+1,"apply adds exactly one line per new text");
  const j=T.jobs({fr:["a {n}"],it:["a {n}","b"]},g);ok(j.length===1&&j[0].langs.join()==="fr,it"&&j[0].texts.length===2,"split: few texts stay in one job");
  const many=Object.fromEntries(Object.keys(g.terms[0].tr).filter(c=>c!=="de").map(c=>[c,Array.from({length:60},(_,i)=>"t"+i)]));
  const jm=T.jobs(many,g);ok(jm.length===7&&jm.flatMap(x=>x.langs).sort().join()===Object.keys(many).sort().join(),"split: many texts go to 7 jobs, every language once");
  let threw=false;try{T.applyTranslations({fr:{"Zz test {n}":"Zz essai"}},tmp);}catch(e){threw=/placeholders/.test(e.message);}ok(threw,"apply refuses a translation that drops a placeholder");
  threw=false;try{T.applyTranslations({fr:{"Never seen key":"x"}},tmp);}catch(e){threw=/not a de key/.test(e.message);}ok(threw,"apply refuses a key that German does not have");
  const fr3=fsx.readFileSync(px.join(tmp,"fr.json"),"utf8");threw=false;try{T.applyTranslations({fr:{"Zz test {n}":"Zz nouvel essai {n}"},de:{"Zz test {n}":"kaputt"}},tmp);}catch(e){threw=true;}
  ok(threw&&fsx.readFileSync(px.join(tmp,"fr.json"),"utf8")===fr3,"apply writes nothing when one language fails");
  fsx.rmSync(tmp,{recursive:true}); }
