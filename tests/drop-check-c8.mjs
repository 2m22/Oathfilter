/* Tests for Aufgabe C8 (Nr. 95, 96): Screenshot checker (js/drop-check.js, js/item-result.js).
   Covers nb, nr, na, an, d, k (named & unnamed), Ashen/Core-Touched/Gnome-made bases, 3-digit rule numbers. */
import * as D from "../js/drop-check.js";
import * as R from "../js/item-result.js";
import * as FE from "../js/filter-engine.js";

let pass=0,fail=0;
const ok=(c,m)=>{if(c)pass++;else{fail++;console.error("FAIL:",m);}};
const eq=(a,b,m)=>{if(a===b)pass++;else{fail++;console.error("FAIL:",m,"got",a,"expected",b);}};
const mk=(m,o={})=>FE.newRule(Object.assign({action:2,m},o));

const ring=FE.BASES.find(b=>b.kind==="ring"&&!b.variant);
const otherRing=FE.BASES.find(b=>b.kind==="ring"&&!b.variant&&b.id!==ring.id);
const armChest=FE.BASES.find(b=>b.kind==="chest"&&FE.defOf(b.tags)===1);
const evaChest=FE.BASES.find(b=>b.kind==="chest"&&FE.defOf(b.tags)===2);
const uniq1=FE.UNIQUES[0];
const uniq2=FE.UNIQUES.find(u=>u.id!==uniq1.id);

const baseDrop=D.dcParse("Rare\n"+ring.name+"\nItem Level 82\n+52 to maximum Life [45-59]\n+38% to Fire Resistance\nRequires Level 60");
const life=FE.LINE_IDS[baseDrop.mods[0].label][0];
const fire=FE.LINE_IDS[baseDrop.mods[1].label][0];
const cold=Object.keys(FE.LINEN).find(id=>/Cold Resistance/.test(FE.LINEN[id]));

/* 1. nb (exclude bases) */
{
  const rInc=mk([["b",ring.id]]);
  const rExc=mk([["b",ring.id],["nb","1"]]);
  const rExcOther=mk([["b",otherRing.id],["nb","1"]]);
  eq(D.dcRule(rInc,baseDrop).s,"yes","nb=0: matching base passes");
  const exHit=D.dcRule(rExc,baseDrop);
  eq(exHit.s,"no","nb=1: excluded base fails");
  ok(exHit.miss.includes("bases"),"nb=1: miss reports bases");
  eq(D.dcRule(rExcOther,baseDrop).s,"yes","nb=1: other base passes");
  const noBase=Object.assign({},baseDrop,{baseId:""});
  eq(D.dcRule(rExc,noBase).s,"maybe","nb=1: unknown base is maybe");
}

/* 2. nr (exclude named reds) */
{
  const u1=D.dcParse("Unique\n"+uniq1.name+"\nItem Level 75");
  const u2=D.dcParse("Unique\n"+uniq2.name+"\nItem Level 75");
  const uUnk=D.dcParse("Unique\n"+ring.name+"\nItem Level 75");
  const rExc=mk([["rn",uniq1.id],["nr","1"]]);
  const exHit=D.dcRule(rExc,u1);
  eq(exHit.s,"no","nr=1: excluded unique fails");
  ok(exHit.miss.includes("named reds"),"nr=1: miss reports named reds");
  eq(D.dcRule(rExc,u2).s,"yes","nr=1: other unique passes");
  eq(D.dcRule(rExc,baseDrop).s,"yes","nr=1: non-unique rare passes");
  eq(D.dcRule(rExc,uUnk).s,"maybe","nr=1: unrecognised unique is maybe");
  eq(D.dcRule(mk([["rn",uniq1.id]]),baseDrop).s,"no","nr=0: non-unique rare still fails");
}

/* 3. na (exclude named affixes) */
{
  const rExLife=mk([["na",life]]);
  const rExCold=mk([["na",cold]]);
  const hit=D.dcRule(rExLife,baseDrop);
  eq(hit.s,"no","na: item with excluded affix fails");
  ok(hit.miss.includes("excluded affixes"),"na: miss reports excluded affixes");
  eq(D.dcRule(rExCold,baseDrop).s,"yes","na: item without excluded affix passes");
  const norm=D.dcParse("Normal\n"+ring.name+"\nItem Level 82");
  eq(D.dcRule(rExLife,norm).s,"yes","na: normal item with 0 affixes passes");
  const withUnl=Object.assign({},baseDrop,{mods:[baseDrop.mods[1],{label:"",tier:2,pre:null,tiers:0,lines:[]}]});
  eq(D.dcRule(rExLife,withUnl).s,"maybe","na: unrecognised affix makes result maybe");
  const emptyRare=D.dcParse("Rare\n"+ring.name+"\nItem Level 82");
  eq(D.dcRule(rExLife,emptyRare).s,"maybe","na: rare with no affixes read is maybe");
}

/* 4. an (Any N named affixes) */
{
  const dd=(t1,t2)=>Object.assign({},baseDrop,{mods:[Object.assign({},baseDrop.mods[0],{tier:t1}),Object.assign({},baseDrop.mods[1],{tier:t2})]});
  eq(D.dcRule(mk([["a",life+"+"+fire+"+"+cold],["an","2"]]),dd(4,4)).s,"yes","an=2: 2 matching named lines pass");
  eq(D.dcRule(mk([["a",life+"+"+cold],["an","2"]]),dd(4,4)).s,"no","an=2: only 1 matching named line fails");
  eq(D.dcRule(mk([["a",life+"+"+fire],["an","2"],["t","1"]]),dd(1,5)).s,"no","an=2 + t=1: fails when only one reaches T1");
  eq(D.dcRule(mk([["a",life+"+"+fire],["an","2"],["t","1"]]),dd(1,1)).s,"yes","an=2 + t=1: passes when both reach T1");
}

/* 5. d (defence type) */
{
  const dArm=D.dcParse("Rare\n"+armChest.name+"\nItem Level 80");
  const dEva=D.dcParse("Rare\n"+evaChest.name+"\nItem Level 80");
  eq(dArm.def,1,"dcParse detects Armour defence type (1)");
  eq(dEva.def,2,"dcParse detects Evasion defence type (2)");
  eq(D.dcRule(mk([["d","1"]]),dArm).s,"yes","d=1: Armour chest passes");
  const dMiss=D.dcRule(mk([["d","2"]]),dArm);
  eq(dMiss.s,"no","d=2: Armour chest fails");
  ok(dMiss.miss.includes("defence type"),"d=2: miss reports defence type");
  eq(D.dcRule(mk([["d","1"]]),baseDrop).s,"no","d=1: ring fails");
  const unkChest=D.dcParse("Rare Chest Vest\nItem Level 80");
  eq(unkChest.baseId,"","unknown chest has no baseId");
  const dMaybe=D.dcRule(mk([["d","1"]]),unkChest);
  eq(dMaybe.s,"maybe","d=1: unknown chest base is maybe");
  ok(dMaybe.why.includes("Defence type not detected"),"d=1: maybe explains missing defence type");
  const unkRing=D.dcParse("Rare Mysterious Ring\nItem Level 80");
  eq(D.dcRule(mk([["d","1"]]),unkRing).s,"no","d=1: unknown ring cannot have Armour");
}

/* 6. k (prefix/suffix) with AND without named lines */
{
  const lifePre=D.dcAff(baseDrop.mods[0].label).type==="P"?1:2;
  const firePre=D.dcAff(baseDrop.mods[1].label).type==="P"?1:2;
  eq(baseDrop.mods[0].pre,lifePre,"dcParse populates pre on parsed mods");
  const dd=(t1,t2,p1=1,p2=2)=>Object.assign({},baseDrop,{mods:[
    Object.assign({},baseDrop.mods[0],{tier:t1,pre:p1}),
    Object.assign({},baseDrop.mods[1],{tier:t2,pre:p2})
  ]});
  /* with named lines */
  eq(D.dcRule(mk([["a",life],["t","1"],["k","1"]]),dd(1,5,1,2)).s,"yes","k=1 with a+t: matching prefix passes");
  eq(D.dcRule(mk([["a",life],["t","1"],["k","2"]]),dd(1,5,1,2)).s,"no","k=2 with a+t: prefix fails suffix check");
  /* without named lines */
  eq(D.dcRule(mk([["t","1"],["k","1"]]),dd(1,5,1,2)).s,"yes","k=1 without a: T1 prefix passes");
  eq(D.dcRule(mk([["t","1"],["k","2"]]),dd(1,5,1,2)).s,"no","k=2 without a: T1 prefix fails T1 suffix check");
  eq(D.dcRule(mk([["n","2"],["k","2"]]),dd(4,4,2,2)).s,"yes","k=2 with n=2: two suffixes pass");
  eq(D.dcRule(mk([["n","2"],["k","2"]]),dd(4,4,1,2)).s,"no","k=2 with n=2: one prefix + one suffix fails");
  eq(D.dcRule(mk([["t","1"],["k","1"]]),dd(1,5,null,2)).s,"maybe","k=1 without a: unknown position is maybe");
  ok(firePre===1||firePre===2,"dcAff returns valid P/S for resistance");
}

/* 7. Ashen, Core-Touched and Gnome-made bases in dcParse, dcRule and specFromShot */
{
  const ash=Object.values(FE.BASE_BY_ID).find(b=>b.variant==="ash");
  const ct=Object.values(FE.BASE_BY_ID).find(b=>b.variant==="ct");
  const gm=FE.SPECIAL[0]||Object.values(FE.BASE_BY_ID).find(b=>b.variant==="special");
  if(ash){
    const dAsh=D.dcParse("Rare\n"+ash.name+"\nItem Level 84");
    eq(dAsh.baseId,ash.id,"dcParse recognises Ashen base: "+ash.name);
    eq(D.dcRule(mk([["b",ash.id]]),dAsh).s,"yes","dcRule matches Ashen base in b=");
    eq(D.dcRule(mk([["b",ash.id],["nb","1"]]),dAsh).s,"no","dcRule excludes Ashen base with nb=1");
    if(FE.defOf(ash.tags)>0)eq(D.dcRule(mk([["d",String(FE.defOf(ash.tags))]]),dAsh).s,"yes","dcRule checks defence type on Ashen base");
    const sp=R.specFromShot(dAsh);
    ok(sp&&sp.spec.base===ash.id&&!sp.missed.includes("base"),"specFromShot keeps Ashen base without marking base missed");
  }
  if(ct){
    const dCt=D.dcParse("Rare\n"+ct.name+"\nItem Level 84");
    eq(dCt.baseId,ct.id,"dcParse recognises Core-Touched base: "+ct.name);
    ok(dCt.core,"dcParse sets core=true for Core-Touched base");
    const sp=R.specFromShot(dCt);
    ok(sp&&sp.spec.base===ct.id&&sp.spec.core&&!sp.missed.includes("base"),"specFromShot keeps Core-Touched base and core flag");
  }
  if(gm){
    const dGm=D.dcParse("Rare\n"+gm.name+"\nItem Level 84");
    eq(dGm.baseId,gm.id,"dcParse recognises Gnome-made base: "+gm.name);
    eq(D.dcRule(mk([["b",gm.id]]),dGm).s,"yes","dcRule matches Gnome-made base in b=");
    const sp=R.specFromShot(dGm);
    ok(sp&&sp.spec.base===gm.id&&!sp.missed.includes("base"),"specFromShot keeps Gnome-made base without marking base missed");
  }
}

/* 8. 3-digit rule number in tooltip */
{
  const d150=D.dcParse("Rare\n"+ring.name+"\nItem Level 82\nLoot filter rule 150");
  eq(d150.ruleNo,150,"dcParse reads 3-digit rule number (150)");
}

console.log(`drop-check-c8: ${pass} passed, ${fail} failed`);
if(fail)process.exit(1);
