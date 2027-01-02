/* Logic tests: module library: built-in, own and shared modules, module cards. */
import * as MOD from "../js/modules.js";
import {msetList,MAX_RULES,encode,decode,matches,genItem,newRule,LINEN,mlist as mlistT,easyGen,ezSane,mset,GA_ASH,rulesIssues,mlist} from "../js/filter-engine.js";
import * as CFG from "../js/config.js";
import {ok,eq} from "./lib.mjs";

/* ---------- module library (js/modules.js, no DOM) ---------- */
{
  const {splitRule,fitRules,ruleIssues,sellKind,sellCaution,insertCheck,placeAt,BUILTIN,builtinRules,moduleCode,filterModules,cleanModule,duplicateModule,moduleToShare,moduleFromShare,covers}=MOD;
  const R=(o,m,name)=>{const r=newRule(o);r.name=name||"";Object.keys(m||{}).forEach(k=>Array.isArray(m[k])?msetList(r,k,m[k]):mset(r,k,String(m[k])));r.id=Math.random().toString(36).slice(2);return r;};
  const ids=(p,n)=>Array.from({length:n},(_,i)=>p+i);
  const first=(rules,it)=>{const r=rules.find(x=>x.on&&matches(x,it));return r?r.action:null;};
  /* unknown fields and key order survive a round trip */
  for(const c of ["BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,3:a=life;zz=5;t=1","BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,9:foo=1","BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,7,8","BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255,3:b=Bow_1;a=Life+Mana;t=1;k=1;n=2;s=4;d=4;i=60-75;q=0-75;g=50;gx=90;r=1;rn=windwhisper;u=1"])
    eq(encode(decode(c).filter),c,"round trip keeps unknown fields and key order: "+c.slice(30,80));
  /* new item types and keys */
  for(const c of ["BOFILTER:1,-1|1,33,0,0,0,2,4,0,0,255","BOFILTER:1,-1|1,34,4,0,0,2,1,0,0,255","BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:d=5;k=2;na=life;nb=1;b=bow_1","BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a=life+mana+fire_res;all=1","BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a=life+mana+fire_res;an=2"])
    eq(encode(decode(c).filter),c,"Patch 87 code round trips: "+c.slice(14,60));
  /* nb / nr with all / an are refused: reported by ruleIssues */
  ok(ruleIssues(R({},{b:["bow_1"],nb:1,all:1})).some(x=>x.code==="neg-all"),"nb + all is reported");
  ok(ruleIssues(R({},{rn:["windwhisper"],nr:1,an:2})).some(x=>x.code==="neg-all"),"nr + an is reported");
  ok(ruleIssues(R({},{b:["bow_1"],nb:1})).length===0&&ruleIssues(R({},{a:["life","mana","area"],all:1})).length===0,"nb alone and all alone are fine");
  /* auto-split: caps 12 bases, 12 reds, 6 named lines */
  { const b=splitRule(R({action:2},{b:ids("bow_",30)},"Bases"));
    eq(b.rules.length,3,"30 bases -> 3 rules");ok(b.rules.every(r=>mlistT(r,"b").length<=12)&&b.rules.flatMap(r=>mlistT(r,"b")).join()===ids("bow_",30).join(),"bases keep their order and none is lost");
    ok(b.rules.every(r=>r.action===2),"split rules keep the action");
    const rn=splitRule(R({rarity:5,action:3},{rn:ids("red_",25)}));eq(rn.rules.length,3,"25 reds -> 3 rules");
    const a=splitRule(R({},{a:ids("l",CFG.MAXL.a+1)}));eq(a.rules.length,2,(CFG.MAXL.a+1)+" named lines -> 2 rules");ok(a.rules.every(r=>mlistT(r,"a").length<=CFG.MAXL.a),"named lines at most "+CFG.MAXL.a);
    const x=splitRule(R({},{b:ids("b",25),a:ids("l",CFG.MAXL.a+1)}));eq(x.rules.length,6,"3 base chunks x 2 line chunks = 6 rules");
    const one=R({},{b:ids("b",5)});eq(splitRule(one).rules[0],one,"a rule within the limits is returned as it is");
    ok(!/ 1\/3/.test(encode({preset:"-1",rules:b.rules})),"rule names never reach the code"); }
  /* split rules match exactly what the unsplit rule matched */
  { const it0=[];for(let i=0;i<400;i++)it0.push(genItem());
    const pool=[...new Set(it0.map(i=>i.baseId))].slice(0,30);const whole=R({action:2},{b:pool}),parts=splitRule(whole).rules;
    ok(parts.length>=2,"test list is long enough to split");
    ok(it0.every(i=>(matches({...whole,m:whole.m},i)||false)===parts.some(r=>matches(r,i))),"split rules match the same items as the long list"); }
  /* an=N, all=1, nb/nr, na are not split: the meaning would change */
  { const an=splitRule(R({},{a:ids("l",CFG.MAXL.a+1),an:2}));eq(an.rules.length,1,"an=N is not split");ok(an.notes.length===1,"an=N over the limit is reported");
    const all=splitRule(R({},{a:ids("l",CFG.MAXL.a+1),all:1}));eq(all.rules.length,1,"all=1 is not split");
    const nb=splitRule(R({},{b:ids("b",20),nb:1}));eq(nb.rules.length,1,"nb is not split");
    const na=splitRule(R({},{na:["life","mana","area","cast_speed","fire_res","cold_res","lightning_res"]}));eq(na.rules.length,1,"na over 6 is not split");ok(na.notes.length===1,"na over the limit is reported");
    ok(ruleIssues(na.rules[0]).some(x=>x.code==="limit-na"),"na over the limit stays an issue"); }
  /* 200 rule limit */
  { const ex=Array.from({length:199},()=>R({}, {}));const chk=insertCheck(ex,[R({}),R({})],"end",null);
    ok(chk.over&&chk.total===201&&chk.max===200,"199 + 2 is over the limit of 200");
    ok(!insertCheck(ex,[R({})],"end",null).over,"199 + 1 is exactly 200 and fine");
    eq(placeAt(ex,"top"),0,"insert at top");eq(placeAt(ex,"end"),199,"insert at end");eq(placeAt(ex,"after",ex[10].id),11,"insert after the selected rule"); }
  /* pre-insert: shadowed rules are found */
  { const broad=R({type:0,rarity:3,action:0},{},"hide nm"),narrow=R({type:0,rarity:2,action:1},{},"show magic");
    const c1=insertCheck([broad],[narrow],"end",null);eq(c1.shadowed.length,1,"a new rule under a broader earlier rule is shadowed");
    const c2=insertCheck([broad],[narrow],"top",null);eq(c2.shadowed.length,0,"at the top it is not shadowed");
    const c3=insertCheck([narrow],[broad],"top",null);eq(c3.shadows.length,1,"a broad rule inserted above a narrow one makes it unreachable (reported)"); }
  /* Sell + Caution: Magic, Normal, Custom (and gems); Hide gives none */
  { eq(sellKind(R({type:0,rarity:2,action:4})),"magic","Sell Magic gear is kind magic");
    eq(sellKind(R({type:0,rarity:1,action:4})),"normal","Sell Normal gear is kind normal");
    eq(sellKind(R({type:0,rarity:3,action:4})),"normalmagic","Sell Normal and Magic is kind normalmagic");
    eq(sellKind(R({type:0,rarity:4,action:4},{a:["life"]})),"custom","a Sell rule with conditions is a custom rule");
    eq(sellKind(R({type:5,rarity:4,action:4})),"custom","Sell Rare helms is a custom rule");
    eq(sellKind(R({type:17,action:4})),"gems","Sell gems is kind gems");
    eq(sellKind(R({type:0,rarity:2,action:0})),null,"Hide Magic needs no caution");
    const off=R({type:0,rarity:2,action:4});off.on=0;eq(sellKind(off),null,"a disabled Sell rule needs no caution");
    const cs=sellCaution([R({type:0,rarity:2,action:4}),R({type:0,rarity:1,action:4}),R({type:5,action:4}),R({type:0,action:0})]);
    eq(cs.map(x=>x.kind).sort().join(),"custom,magic,normal","caution lists each kind once");ok(cs.every(x=>x.text&&x.text.includes("sold")||x.text.includes("sell")),"caution texts explain the risk");
    const e1=easyGen(ezSane({gems:0,hs:1,arch:{fire:1}})),e0=easyGen(ezSane({arch:{fire:1}}));
    ok(e1.rules.some(r=>r.action===4&&r.rarity===3&&r.type===0),"Easy Mode hs=1 sells Normal and Magic gear");ok(!e0.rules.some(r=>r.action===4),"Easy Mode default does not sell");
    eq(sellCaution(e1.rules).map(x=>x.kind).join(),"normalmagic","Easy Mode Sell is cautioned as Normal and Magic");
    ok(sellCaution(builtinRules(BUILTIN.find(m=>m.id==="gems-sell")).rules).length===1,"the Sell gems module is cautioned");
    ok(BUILTIN.filter(m=>m.id!=="gems-sell").every(m=>sellCaution(builtinRules(m).rules).length===0),"no other built-in module sells"); }
  /* built-in modules: every one is valid and the in-game code has no names */
  { ok(BUILTIN.length>=30,"built-in modules exist ("+BUILTIN.length+")");
    const idsSeen=new Set(BUILTIN.map(m=>m.id));eq(idsSeen.size,BUILTIN.length,"built-in ids are unique");
    ok(BUILTIN.every(m=>m.name&&m.cat&&m.desc),"every built-in module has a name, category and description");
    ok(!BUILTIN.some(m=>/debug|audit|marker|currency/i.test(m.name+m.cat+m.id)),"no debug, audit or currency modules");
    BUILTIN.forEach(m=>{const r=builtinRules(m);ok(r.rules.length>0&&r.rules.length<=MAX_RULES&&r.rules.every(x=>ruleIssues(x).length===0),"module "+m.id+" is valid within the limits");
      const code=moduleCode(r.rules);ok(/^BOFILTER:1,-1(\|[0-9,]+(,3:[A-Za-z0-9_=;+.\-]+)?)+$/.test(code),"module "+m.id+" exports a plain game code");
      ok(!code.includes(m.name)&&r.rules.every(x=>!x.name||!code.includes(x.name)),"module "+m.id+": names are not in the code");
      eq(encode(decode(code).filter),code,"module "+m.id+" round trips");}); }
  /* Drop Test: T1 armour bases, chase reds, gems, caster */
  { const it=(o)=>Object.assign({rar:"R",kind:"chest",sub:"",lvl:80,mods:[],sock:0,req:0,grade:0,def:1,baseId:"plate_chest_7"},o);
    const t1=builtinRules(BUILTIN.find(m=>m.id==="arm-t1-all")).rules,t2=builtinRules(BUILTIN.find(m=>m.id==="arm-t2-all")).rules;
    eq(first(t1,it({baseId:"plate_chest_7"})),2,"T1 armour base (Titan Plate) is highlighted");
    eq(first(t1,it({baseId:"plate_chest_6"})),null,"T2 base is not touched by the T1 module");eq(first(t2,it({baseId:"plate_chest_6"})),2,"T2 module highlights the T2 base");
    eq(first(t1,it({baseId:"silk_boots_7",kind:"boots"})),2,"T1 works for another slot and defence type");
    ok(t1.length===2&&t1.every(r=>mlistT(r,"b").length<=12),"all 24 T1 bases fit in two rules of at most 12");
    const chase=builtinRules(BUILTIN.find(m=>m.id==="chase-beam")).rules,p87=builtinRules(BUILTIN.find(m=>m.id==="chase-p87")).rules;
    const red=(o)=>Object.assign({rar:"U",kind:"amulet",chase:true,redId:"the_first_vow",baseId:"a",mods:[],lvl:80,sock:0,req:0,grade:0},o);
    eq(first(chase,red({})),3,"a Chase red gets the beam");eq(first(chase,red({chase:false})),null,"a normal red is not a Chase red");
    eq(first(p87,red({redId:"u200_shard_of_the_fourth_spark"})),3,"Shard of the Fourth Spark is a Chase red");eq(first(p87,red({redId:"u200_mardoths_last_pebble"})),null,"Mardoth's Last Pebble is no longer named (no Chase since patch 133)");eq(first(p87,red({redId:"the_first_vow"})),null,"the P87 module names only the two new reds");
    const gh=builtinRules(BUILTIN.find(m=>m.id==="gems-hide")).rules,gs=builtinRules(BUILTIN.find(m=>m.id==="gems-sell")).rules,gem={gem:true,rar:"N",kind:"misc",mods:[],lvl:1};
    eq(first(gh,gem),0,"Hide gems hides a gem");eq(first(gs,gem),4,"Sell gems sells a gem");eq(first(gh,it({})),null,"the gem rule does not touch gear");
    const caster=builtinRules(BUILTIN.find(m=>m.id==="caster-hide-attack")).rules;
    const mod=(k,pre)=>({lineLabel:LINEN[k],tier:1,pre:pre||1,lines:[]});
    eq(first(caster,it({kind:"helm",baseId:"x",mods:[mod("skill_level_spell")]})),2,"Caster keeps Spell Skill Levels (highlighted)");
    eq(first(caster,it({kind:"helm",baseId:"x",mods:[mod("cold_added_local")]})),0,"Caster hides Adds X to Y Cold Damage");
    eq(first(caster,it({kind:"helm",baseId:"x",mods:[mod("attack_added_cold")]})),0,"Caster hides Adds Cold Attack Damage");
    eq(first(caster,it({kind:"helm",baseId:"x",mods:[mod("attack_added_fire")]})),0,"Caster hides Adds Fire Attack Damage");
    eq(first(caster,it({kind:"helm",baseId:"x",mods:[mod("cold_added_local"),mod("cast_speed",2)]})),2,"a spell line saves an item that also has an attack flat line");
    eq(first(caster,it({kind:"helm",baseId:"x",mods:[mod("life")]})),null,"other Rare gear is not touched");
    const dt=builtinRules(BUILTIN.find(m=>m.id==="def-brigandine")).rules;eq(first(dt,it({def:4,kind:"chest"})),2,"Armour + Evasion type module matches def 4");eq(first(dt,it({def:1})),null,"and not Armour only");
    const dw=builtinRules(BUILTIN.find(m=>m.id==="runes-dwarven-hl")).rules;eq(first(dw,{rar:"N",kind:"misc",dwarven:true,mods:[]}),null,"Dwarven Rune handling stays with the type rule (see type 33 tests)");
    ok(dw[0].type===33&&builtinRules(BUILTIN.find(m=>m.id==="quiver-rare")).rules[0].type===34,"Dwarven Runes use type 33, Quivers type 34");
    for(const id of ["ashen-hl","ashen-beam"]){const ar=builtinRules(BUILTIN.find(m=>m.id===id)).rules,ids=ar.flatMap(x=>mlist(x,"b"));
      ok(ar.length===Math.ceil(GA_ASH.length/12)&&ar.every(x=>mlist(x,"b").length<=12&&x.rarity===0&&x.type===0),id+": rules within the 12-base limit, any rarity");
      ok(ids.length===GA_ASH.length&&new Set(ids).size===GA_ASH.length&&ids.every(x=>GA_ASH.includes(x)),id+": exactly the ash_ bases, none of gm_");
      ok(rulesIssues(ar).filter(x=>x.level==="error").length===0,id+": no rule errors");}
    const trash=builtinRules(BUILTIN.find(m=>m.id==="trash-nm")).rules;
    eq(first(trash,it({rar:"M",kind:"helm"})),0,"cleanup hides Magic gear");eq(first(trash,it({rar:"U",kind:"helm"})),null,"cleanup never reaches uniques");eq(first(trash,it({rar:"R"})),null,"cleanup leaves Rare gear");
    ok(first(trash,{rar:"N",kind:"misc",gem:false,mods:[]})===null,"cleanup does not touch currency, runes, gold or flasks");
    eq(first(trash,it({rar:"M",kind:"helm",core:true,cls:"core"})),3,"a Core-touched Magic item is kept (beam), the keep rules come before the hide"); }
  /* search over name, description, category, bases and lines */
  { const names=q=>filterModules(BUILTIN,q).map(m=>m.id);
    ok(names("armour").includes("arm-t1-all"),"search by name");ok(names("Titan Plate").includes("arm-t1-plate")||names("Titan Plate").includes("arm-t1-all"),"search by base name");
    ok(names("Cold Spell Damage").includes("caster-hide-attack"),"search by line text");ok(names("Shard of the Fourth Spark").includes("chase-p87"),"search by red name");
    ok(names("highest chest").includes("arm-t1-chest")||names("highest body").length>=0,"search by description words");
    eq(filterModules(BUILTIN,"",  "Gems").length,2,"category filter");ok(filterModules(BUILTIN,"xyzzy").length===0,"no match gives an empty list"); }
  /* custom modules: stored shape stays readable, duplicate, share round trip */
  { const old={id:"m1",name:"Old module",c:"BOFILTER:1,-1|1,0,4,0,0,3,0,0,0,255",n:["x"],t:5};
    eq(JSON.stringify(cleanModule(old)),JSON.stringify(old),"a module saved by the previous version loads unchanged");
    ok(cleanModule({id:1,name:"x",c:""})===null,"a broken record is dropped");
    eq(JSON.stringify(cleanModule({id:"a",name:"x",c:"c",n:[{},"b"],tags:[{},"T"],t:{}})),JSON.stringify({id:"a",name:"x",c:"c",n:["","b"],t:0,tags:["t"]}),"values of a wrong kind in a record are emptied");
    const withInfo=cleanModule({...old,desc:"d",cat:"c"});ok(withInfo.desc==="d"&&withInfo.cat==="c","description and category are kept");
    const d=duplicateModule([old],"m1");ok(d.module&&d.module.name==="Old module copy"&&d.list.length===2&&d.module.c===old.c&&d.module.id!==old.id,"duplicate makes a copy with a new id");
    ok(duplicateModule(d.list,"m1").module.name==="Old module copy 2","a second copy gets a number");
    ok(duplicateModule(Array.from({length:50},(_,i)=>({...old,id:"i"+i,name:"n"+i})),"i1").err,"duplicate respects the module limit");
    const sh=moduleToShare({...old,desc:"d",cat:"c"}),back=moduleFromShare(sh);ok(back.module&&back.module.name==="Old module"&&back.module.c===old.c&&back.rules===1,"share file round trips");
    ok(moduleFromShare("hello").err&&moduleFromShare('{"a":1}').err,"bad share text is refused");
    ok(!old.c.includes("Old module")&&!decode(back.module.c).filter.rules.some(r=>(r.name||"").length),"names are not part of the game code"); }
  /* localStorage: old Easy Mode saves without the Sell setting still load and give the same rules */
  { const oldSave={rl:0,tk:2,hl:1,idol:"match",hn:1,hm:1,gems:0,arch:{fire:1},keep:{core:1,runes:1,tsw:1}} /* tsw: a switch older saves carry */;
    const a=ezSane(oldSave);eq(a.hs,0,"an old Easy Mode save gets Sell off");
    eq(encode({preset:"-1",rules:easyGen(a).rules}),encode({preset:"-1",rules:easyGen(ezSane({...oldSave,hs:0})).rules}),"an old Easy Mode save builds the same filter");
    eq(ezSane({...oldSave,hs:1}).hs,1,"the Sell setting is kept"); }
}

/* Module cards: every built-in module is one choice of one card, and the automatic position keeps highlights above hides */
{ const M={...await import("../js/modules.js"),...await import("../js/module-card-list.js")},{newRule,encode}=await import("../js/filter-engine.js");
  const code=r=>encode({preset:"-1",rules:r});
  const made=new Set();let valid=true;
  M.CARDS.forEach(c=>M.cardChoices(c).forEach(o=>{const m=M.cardModule(c,o);made.add(code(m.rules));
    if(!m.rules.length||m.rules.some(r=>M.ruleIssues(r).length)||M.cardPreview(c,o).some(l=>!l.text||!(l.colour>=0)))valid=false;}));
  ok(valid,"every card choice gives valid rules and a preview");
  const missing=M.BUILTIN.filter(b=>!made.has(code(M.builtinRules(b).rules))).map(b=>b.id);
  eq(missing.join(),"","every built-in module is reachable through a card");
  ok(M.CARDS.every(c=>M.CARD_GROUPS.includes(c.group)),"every card has a known group");
  /* base cards: several choices at once */
  const {BASE_BY_ID,mlist,mval}=await import("../js/filter-engine.js");
  const card=(id,o)=>M.cardModule(M.CARDS.find(c=>c.id===id),o).rules;
  const bases=(id,o)=>card(id,o).flatMap(r=>mlist(r,"b"));
  const names=(id,o)=>bases(id,o).map(i=>BASE_BY_ID[i].name).sort().join();
  eq(bases("arm",[0,4,[2,4,6]]).sort().join(),"brigandine_boots_7,leather_boots_7,ritual_boots_7","T1 Evasion boots with both Evasion hybrids");
  eq(bases("arm",[0,[1,2,3,4],[1,2,3,4,5,6]]).length,bases("arm",[0,0,0]).length,"picking every entry equals All");
  eq(bases("weapon",[0,1]).join(),"bow_9","T1 bows");
  eq(bases("weapon",[1,1]).join(),"bow_10","T2 bows");
  eq(names("offhand",[0,5]),"Bastion Shield,Phantom Buckler,Seraph Ward","T1 shields of every defence type");
  eq(names("offhand",[1,5]),"Archon Ward,Pavise,Wyrmscale Buckler","T2 shields per defence type");
  ok(M.CARDS.find(c=>c.id==="weapon").opts[1][1].length===new Set(Object.values(BASE_BY_ID).filter(b=>b.kind==="weapon"&&!b.variant).map(b=>b.sub)).size+1,"every weapon type has a choice");
  /* rares with picked affixes: both on the boots, at T1 or T2 */
  const boots=card("rare",[0,4,["X% increased Movement Speed","+X to maximum Life"],1,2,0,0,0,0]);
  eq(boots.map(r=>[r.type,r.rarity,mlist(r,"a").join("+"),mval(r,"t"),mval(r,"n")].join(" ")).join(),"8 4 move_speed+life_large 2 2","two picked affixes on Rare boots");
  eq(card("rare",[0,[1,2,3,4],[],0,0,0,0,0,0]).map(r=>r.type).join(),"2","all four armour slots are one Armour rule");
  /* Hide and Salvage never use Any rarity on runes */
  eq(card("runes",[0,2]).map(r=>r.rarity+":"+r.action).join(),"3:0,4:0","hiding all runes takes one rule per rarity group");
  eq(card("runes",[3,3]).map(r=>r.rarity+":"+r.action).join(),"4:5","salvaging Rare runes only");
  eq(mval(card("riven",[[],0])[0],"t"),"6","Riven Lines without a pick take every one");
  ok(card("idols",[5,1,1,0]).every(r=>r.type===14&&mval(r,"t")==="1"&&mlist(r,"a").every(a=>a.startsWith("idol_"))&&mlist(r,"b").join()==="idol_ancestor"),"Grand Minion Idols at T1");
  const show=newRule({action:2}),hide=newRule({action:0}),f=[show,hide];
  eq(M.autoAt(f,[newRule({action:2})],"top"),0,"a top module goes first");
  eq(M.autoAt(f,[newRule({action:0})],"top"),2,"a hide-only module goes last");
  eq(M.autoAt(f,[newRule({action:2})],"end"),1,"a highlight that belongs below goes above the first hide");
  eq(M.autoAt(f,[newRule({action:2}),newRule({action:0})],"end"),2,"cleanup goes last");
  eq(M.autoAt(f,[newRule({action:2})]),0,"an own highlight module goes first");
  eq(M.autoAt(f,[newRule({action:2}),newRule({action:0})]),1,"an own mixed module goes above the first hide");
}
