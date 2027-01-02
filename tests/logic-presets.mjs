/* Logic tests: strictness presets and Leveling: colours, item level steps, what they hide. */
import {isGaRule,encode,decode,EZ_ARCH,AFF,MAX_RULES,genItem,newRule,LINEN,setF,bumpRev,evaluate,easyGen,ezSane,mval,rulesIssues,EZ_PRESETS,ezOwnedChanged,ezBadge,EZ_PRE_IDS,ezPreset,ezThr,tierLvl,LEVEL,mlist} from "../js/filter-engine.js";
import * as CFG from "../js/config.js";
import {ok,eq} from "./lib.mjs";

/* ---- one colour per meaning, no highlighted item in yellow (Mathies, 01.01.2027): Ember and Gold look yellow in game ---- */
{ const M=await import("../js/filter-engine.js"),yellow=r=>(r.action===2||r.action===3)&&(r.colour===0||r.colour===4);
  for(const k of M.EZ_PRE_IDS){const p=M.EZ_PRESETS[k],rs=M.easyGen(M.ezSane(Object.assign({},p.vals||p,{arch:{minion:1,cold:1,res:1},ex:{uniques:1,bases:1,runes:1}}))).rules;
    ok(rs.length>0&&!rs.some(yellow),k+": no highlighted rule is Ember or Gold");}
  const Md=await import("../js/modules.js");for(const m of Md.BUILTIN)ok(!Md.builtinRules(m).rules.some(yellow),"module "+m.id+": no Ember or Gold highlight"); }

/* ---- Easy Mode never writes Hide or Sell with Any rarity on gear ---- */
{ const all=Object.fromEntries(EZ_ARCH.map(a=>[a.k,1]));
  const combos=[];[0,1].forEach(hn=>[0,1].forEach(hm=>[0,1].forEach(hs=>[{},{attack:1},{attack:1,cold:1},all].forEach(arch=>combos.push({hn,hm,hs,arch,rl:0})))));
  let n=0;
  combos.forEach(c=>{const g=easyGen(ezSane(c)).rules;n++;
    ok(g.every(r=>!((r.action===0||r.action===4||r.action===5)&&r.rarity===0&&![14,17].includes(r.type))),"Easy Mode hn="+c.hn+" hm="+c.hm+" hs="+c.hs+" picks="+Object.keys(c.arch).length+": no gear Hide or Sell with Any rarity");
    ok(rulesIssues(g).every(x=>x.code!=="rarity0"),"Easy Mode: the order check finds no rarity0 warning");
    /* same decisions as one Any-rarity catch-all: replace the split rules by it and compare on a sample */
    const old=[];let put=false;g.forEach(r=>{if(/^Everything else/.test(r.name)){if(!put){const o=newRule({type:0,rarity:0,action:0});old.push(o);put=true;}}else old.push(r);});
    const items=[];for(let i=0;i<150;i++)items.push(genItem());
    const run=rs=>{setF({preset:"-1",rules:rs});bumpRev();return items.map(it=>{const e=evaluate({...it,_rv:-1});return e.v;}).join("");};
    if(put)eq(run(g).replace(/5/g,"0"),run(old).replace(/5/g,"0"),"Easy Mode hn="+c.hn+" hm="+c.hm+" hs="+c.hs+" picks="+Object.keys(c.arch).length+": the split catch-all decides every item like the Any-rarity rule did");
  });
  setF({preset:"-1",rules:[]});bumpRev();
  const g=easyGen(ezSane({hn:0,hm:0,arch:{attack:1}})).rules.filter(r=>/^Everything else/.test(r.name));
  eq(g.map(r=>r.rarity).join(","),"3,4","neither hidden: Normal and magic (3), then Rare (4)");
  eq(easyGen(ezSane({hn:1,hm:0,arch:{attack:1}})).rules.filter(r=>/^Everything else/.test(r.name)).map(r=>r.rarity).join(","),"2,4","Normal hidden above: Magic (2), then Rare (4)");
  eq(easyGen(ezSane({hn:0,hm:1,arch:{attack:1}})).rules.filter(r=>/^Everything else/.test(r.name)).map(r=>r.rarity).join(","),"1,4","Magic hidden above: Normal (1), then Rare (4)");
  eq(easyGen(ezSane({hn:1,hm:1,arch:{attack:1}})).rules.filter(r=>/^Everything else/.test(r.name)).map(r=>r.rarity).join(","),"4","both hidden above: only Rare (4)");
}

/* ---- strictness presets: Leveling, Endgame, Uber Strict ---- */
{ eq(EZ_PRE_IDS.join(","),"leveling,endgame,uber","three strictness presets");
  const bad=["rarity0","ga-below-hide","ga-above-tier","clash","an-list","sell-33"];
  EZ_PRE_IDS.forEach(id=>[{},{attack:1},{spell:1,cold:1},{minion:1,life:1,res:1}].forEach(arch=>{
    const s=ezPreset(id,ezSane({arch})),g=easyGen(s).rules;
    eq(s.pre,id,id+": state carries the preset id");
    ok(g.every(r=>!((r.action===0||r.action===4||r.action===5)&&r.rarity===0&&![14,17].includes(r.type))),id+" "+Object.keys(arch).join("+")+": no Hide/Sell with Any rarity");
    ok(rulesIssues(g).every(x=>!bad.includes(x.code)),id+" "+Object.keys(arch).join("+")+": no order or guard issue");
    ok(g.length<=MAX_RULES,id+": within the rule limit");
    const b=ezBadge(s,true,true);ok(b&&b.label===EZ_PRESETS[id].name&&!b.custom,id+": badge shows the preset name");
  }));
  const rn=id=>easyGen(ezPreset(id,ezSane({}))).rules.map(r=>r.name);
  ok(!rn("leveling").some(n=>/^Keep/.test(n)||/^Everything else/.test(n)||/Rare/.test(n)&&/^Hide/.test(n)),"Leveling without picks has no catch-all and never hides Rares");
  { /* Leveling base (04.12.2026): without picks or build only Normal gear from item level 10, Magic gear from 20 and Normal Idols are hidden; Rares are never touched, and most of the rule budget stays free */
    const lvR=easyGen(ezPreset("leveling",ezSane({}))).rules,L=await import("./bz-lib.mjs"),G=genItem;
    ok(lvR.length<=25&&rulesIssues(lvR).length===0,"Leveling base: "+lvR.length+" rules, no rule issues, at least 175 of 200 free");
    const ln=rn("leveling");ok(ln.includes("Hide Normal gear (ilvl 10+)")&&ln.includes("Hide Magic gear (ilvl 20+)")&&ln.includes("Hide Normal Idols"),"Leveling base: Normal gear from item level 10, Magic gear from 20 and Normal Idols are hidden");
    L.seed(11);const c={low:[0,0],rare:[0,0],idolKeep:[0,0],idolN:[0,0]},keepN=/^(Rune bases|Core-touched)/;
    for(let i=0;i<8000;i++){const lv=1+Math.floor(Math.random()*99);let it=G({real:true,lvl:lv});if(it.kind==="idol"&&i%2)it={...it,rar:"N",mods:[]}; /* real Idols drop Magic; half are turned Normal to check the rule */if(it.kind==="misc"||it.rar==="U")continue;const r=L.first(lvR,it),shown=!r||(r.action!==0&&r.action!==4);
      if(it.kind==="idol"){if(it.rar==="N"){c.idolN[1]++;if(shown&&!keepN.test(r.name))c.idolN[0]++;}else{c.idolKeep[1]++;if(shown)c.idolKeep[0]++;}continue;}
      if(it.rar==="R"){c.rare[1]++;if(shown)c.rare[0]++;}else if(it.rar==="N"&&lv<10||it.rar==="M"&&lv<20){c.low[1]++;if(shown)c.low[0]++;}}
    ok(c.rare[1]>0&&c.rare[0]===c.rare[1],"Leveling base: every Rare is shown");
    ok(c.low[1]>0&&c.low[0]/c.low[1]>=.95,"Leveling base: Normal gear under item level 10 and Magic under 20 stay shown (>= 95 %)");
    ok(c.idolN[1]>0&&c.idolN[0]===0,"Leveling base: no Normal Idol is shown (except Rune base and Core-touched keeps)");
    ok(c.idolKeep[1]>0&&c.idolKeep[0]===c.idolKeep[1],"Leveling base: Magic and Rare Idols stay shown");}
    { /* Leveling Idol picks follow the item level like gear picks (04.12.2026); Idol lines without a known tier limit stay on at every level */
      const ir=easyGen(ezPreset("leveling",ezSane({arch:{life:1,es:1}}))).rules,id=ir.filter(r=>r.type===14&&/^Idols:/.test(r.name));
      ok(rulesIssues(ir).length===0&&ir.length<=200,"Leveling Idol picks: "+ir.length+" rules, no rule issues");
      ok(id.some(r=>r.level===6&&r.m.some(x=>x[0]==="t")),"Leveling Idol picks: a tier limit applies from item level 75");
      ok(id.some(r=>r.level===0&&!r.m.some(x=>x[0]==="t")),"Leveling Idol picks: lines without a known tier limit have a rule at every level");
      const eg=easyGen(ezPreset("endgame",ezSane({arch:{life:1,es:1}}))).rules.filter(r=>r.type===14&&/^Idols:/.test(r.name));
      ok(eg.length>0&&eg.every(r=>r.level===0&&!r.m.some(x=>x[0]==="t")),"Endgame Idol picks stay without level and tier limit");}
  ok(rn("endgame").includes("Salvage Rare gear under item level 70")&&rn("endgame").includes("Sell normal and magic gear"),"Endgame without picks: takes away Rares under 70 and Normal/Magic");
  const u=easyGen(ezPreset("uber",ezSane({}))).rules,e=easyGen(ezPreset("endgame",ezSane({}))).rules;
  ok(!u.some(r=>/^Keep top-roll Rares/.test(r.name)),"Uber Strict has no top-roll Rares rule (only T0 Rares are kept)");
  { const ki=e.findIndex(r=>r.name==="Keep top-roll Rares (2+ lines)"),hi=e.findIndex(r=>r.name==="Salvage Rare gear under item level 70");
    ok(ki>=0&&hi>ki&&e[ki].quality===2&&e[ki].count===1&&e[ki].rarity===4&&!e[ki].level,"Endgame: Rares with 2+ top-roll lines are kept above the Rare hide");
    eq(e[hi].level+" "+mval(e[hi],"i"),"0 1-69","Endgame: the Rare hide ends at item level 69"); }
  /* 02.01.2027 (Mathies): Rares nobody wants are salvaged, never hidden; Uber Strict shows any Rare with one T1 affix */
  ["leveling","endgame","uber"].forEach(id=>[{},{arch:{attack:1,fire:1}},{hn:0},{hm:0,hs:1}].forEach((o,k)=>{const g=easyGen(ezPreset(id,ezSane(o))).rules,g2=easyGen(Object.assign(ezPreset(id,ezSane(o)),o)).rules;
    [g,g2].forEach(l=>{ok(!l.some(r=>r.type===0&&r.rarity===4&&(r.action===0||r.action===4)),id+" #"+k+": no Rare gear is hidden or sold");
      ok(l.every(r=>r.action!==5||[0,14,33].includes(r.type)&&r.rarity===4),id+" #"+k+": Salvage only takes Rares");
      ok(l.every(r=>r.action!==4||[0,14].includes(r.type)&&[1,2,3].includes(r.rarity)),id+" #"+k+": Sell only takes Normal and Magic, no red Idols, no Dwarven Runes");
      const ru=l.filter(r=>r.name==="Rune bases"),ri=l.indexOf(ru[0]),any=l.some(r=>r.action===0||r.action>3),ash=l.reduce((n,r,i)=>isGaRule(r)?i:n,-1);
      eq(ru.map(r=>r.on).join(),!any?"":id==="uber"?"0":"1",id+" #"+k+": Rune bases are kept, in Uber Strict the rule is there but switched off");
      if(id==="uber")ok(ri>ash&&ash>=0&&ri<l.findIndex(r=>r.action===0||r.action>3),id+" #"+k+": the switched off rule sits below Ashen and above every Sell, Salvage and Hide");
      const t1=l.findIndex(r=>r.name==="Rares with a T1 affix"),sv=l.findIndex(r=>r.action===5);
      ok(id==="uber"?l.filter(r=>r.name==="Rares with a T1 affix").length===1&&t1<sv&&l[t1].action===1&&l[t1].quality===2&&l[t1].count===0&&l[t1].rarity===4:t1<0,id+" #"+k+": one rule for T1 Rares above the Salvage rule, only in Uber Strict");});}));
  ["leveling","endgame","uber"].forEach(id=>[{},{arch:{attack:1,fire:1}},{hn:0,hm:0,hr:1,gems:1,idol:"none"}].forEach((o,k)=>{
    const g=easyGen(ezPreset(id,ezSane(o))).rules,fi=g.findIndex(r=>r.action===0||r.action===4||r.action===5);
    ok(fi<0||g.slice(fi).every(r=>r.action===0||r.action===4||r.action===5),id+" #"+k+": every Hide and Sell rule is at the end of the filter");}));
  ok(!easyGen(ezPreset("leveling",ezSane({}))).rules.some(r=>/^Keep top-roll Rares/.test(r.name)),"Leveling has no top-roll Rares rule");
  /* Truesworn items do not exist (Mathies, 02.01.2027): nothing new asks for them, an old rule stays as it is */
  ["leveling","endgame","uber"].forEach(id=>[{},{arch:{attack:1,fire:1}},{keep:{tsw:1},ex:{tsw:1},sc:{tsw:2}}].forEach(o=>{const s=ezPreset(id,ezSane(o)),x=ezSane(Object.assign({},s,o));
    ok(![...easyGen(s).rules,...easyGen(x).rules].some(r=>r.type===16)&&!("tsw" in x.keep),id+": no rule for Truesworn, also not from an old save");}));
  { const c="BOFILTER:1,-1|1,16,3,6,0,2,0,0,0,255|1,0,4,0,0,2,0,0,0,255,3:g=90";eq(encode(decode(c).filter),c,"an old Truesworn rule and grade 90 go through unchanged");eq(decode(c).notes.length,0,"... and without a warning"); }
  ok(rulesIssues(u).filter(x=>x.code==="ga-below-hide").length===0,"Uber Strict: no hide is flagged as hiding Ashen gear");
  ok(u.some(r=>r.type===33&&r.action===0),"Uber Strict hides Normal and Magic Dwarven Runes");
  /* builds on top of a preset: label stays, + builds chip */
  const sb=ezPreset("endgame",ezSane({arch:{attack:1,fire:1}}));const bb=ezBadge(sb,true,true);
  ok(bb.label==="Endgame"&&bb.chip==="+ builds"&&bb.builds===2,"Endgame + 2 picks: Endgame, + builds");
  ok(!ezOwnedChanged(ezPreset("endgame",ezSane({})),sb),"picks do not change what the preset owns");
  /* changing something the preset owns */
  const base=ezPreset("endgame",ezSane({}));
  ["rl","tk","hl","hn","hm","hs","ga","hr","st","gems"].forEach(k=>ok(ezOwnedChanged(base,{...base,[k]:k==="rl"?60:k==="tk"?(base.tk===1?2:1):k==="gems"?1:base[k]?0:1,keep:base.keep}),"Endgame owns "+k));
  ok(ezOwnedChanged(base,{...base,keep:{...base.keep,core:0}}),"Endgame owns the Always keep switches");
  ok(ezBadge({...base,pre:"custom"},true,true).custom,"the custom marker shows Custom");
  /* each preset really differs */
  const sig=id=>easyGen(ezPreset(id,ezSane({}))).rules.map(r=>[r.type,r.rarity,r.level,r.action,r.quality].join()).join("|");
  ok(new Set(EZ_PRE_IDS.map(sig)).size===3,"the three presets produce three different filters");
}

/* ---- Leveling: automatic tier steps by item level (no UI), skill levels always shown ---- */
{
  const lv0=ezPreset("leveling",ezSane({}));
  eq(lv0.lv,1,"the Leveling preset turns the tier steps on");eq(lv0.tk,2,"Leveling keeps 2 tiers (tk=2)");
  ["endgame","uber"].forEach(id=>eq(ezPreset(id,lv0).lv,0,id+" has no tier steps"));
  ok(!("band" in ezSane({})),"no level band in the state");
  const gen=(arch,over)=>easyGen(Object.assign(ezPreset("leveling",ezSane({arch})),over||{}),false,false);
  const lvOf=r=>r.level||0,inLv=(r,n)=>{const[a,b]=LEVEL[lvOf(r)];return n>=a&&n<=b;};
  const picks={attack:1,fire:1,cold:1,res:1,move:1};
  const g=gen(picks),R=g.rules.filter(r=>r.type===0&&r.action>0&&mlist(r,"a").length&&!/^Max res/.test(r.name));
  ok(new Set(R.map(lvOf)).size>1,"Leveling with picks uses several item-level steps");
  ok(R.every(r=>[0,1,2,3,4,6].includes(lvOf(r))),"only compiler level steps are used (<20, <40, <60, <75, 75+)");
  /* property: at every item level the best droppable tier of every picked line is still shown */
  const pickIds=new Set();R.forEach(r=>mlist(r,"a").forEach(i=>pickIds.add(i)));
  let chk=0,hid=0;const untiered=new Set();
  pickIds.delete("skill_level"); /* permanent exception, checked below */
  pickIds.forEach(id=>{const t=LINEN[id];const as=AFF.filter(a=>!/^idol/i.test(a.id)&&LINEN[a.id]===t);if(!as.length)return;
    for(let n=1;n<=90;n++){let kb=99,top=0;as.forEach(a=>{top=Math.max(top,a.n);for(let k=1;k<=a.n;k++)if(tierLvl(a,k)<=n){kb=Math.min(kb,k);break;}});if(kb===99)continue;
      const hit=R.filter(r=>mlist(r,"a").includes(id)&&inLv(r,n));chk++;
      const open=[1,20,40,60,75].every(lo=>!(ezThr(id,lo,2)));if(open)untiered.add(id);
      if(open&&n>=75)ok(hit.length===0,"untiered line "+id+" has run out at item level "+n); /* upper limit <75 */
      else ok(hit.some(r=>!mval(r,"t")||kb<=+mval(r,"t")),"best droppable tier T"+kb+" of "+id+" is shown at item level "+n);
      /* the worst tier of a long line must be hidden somewhere */
      if(top>=8&&n>=60&&!hit.some(r=>!mval(r,"t")||8<=+mval(r,"t")))hid++;}});
  ok(untiered.size===0,"no untiered lines are left in the picks: the maximum resistances have their own always-on rule ("+untiered.size+")");
  ok([...untiered].every(id=>R.filter(r=>mlist(r,"a").includes(id)).every(r=>lvOf(r)===4&&!mval(r,"t"))),"untiered lines only sit in <75 rules without a tier limit");
  ok(chk>1000,"property check ran over many lines and levels ("+chk+")");ok(hid>0,"T8 is hidden on 8-tier lines at higher item levels");
  /* skill levels: one general rule, never tier- or level-limited, and not repeated inside the picks */
  const sk=R.filter(r=>mlist(r,"a").includes("skill_level"));
  eq(sk.length,1,"skill_level is in exactly one rule");ok(sk[0]&&[1,30,74,75,90].every(n=>inLv(sk[0],n)),"skill levels stay on at every item level (permanent exception)");ok(sk[0]&&!mval(sk[0],"t")&&lvOf(sk[0])===0&&mlist(sk[0],"a").join()==="skill_level","the skill level rule has no tier or level limit");
  const skOf=a=>mlist(gen(a).rules.find(r=>r.name==="Skill levels"),"a").join();
  eq([skOf({spell:1}),skOf({spell:1,bow:1}),skOf({minion:1})].join(" | "),"skill_level_spell | skill_level,skill_level_spell | skill_level,skill_level_spell","skill levels follow the picks: spell gems for Spells, both when no style is picked");
  ok(!gen({spell:1,bow:1,attack:1}).rules.filter(r=>r.name!=="Skill levels"&&mlist(r,"a").length>1).some(r=>mlist(r,"a").includes("skill_level")),"skill_level is not repeated inside pick rules");
  /* no picks: no tier steps, no skill rule; endgame keeps one rule per pick part */
  ok(!gen({}).rules.some(r=>lvOf(r)&&r.type===0&&mlist(r,"a").length),"no picks: no tier steps");
  ok(!gen({}).rules.some(r=>mlist(r,"a").includes("skill_level")),"no picks: no skill level rule");
  /* maximum resistances: shown with the Resists pick only (01.01.2027), in their own rule, never tier- or level-limited, not repeated in the picks; the Resists pick keeps no Idols */
  { const mr=gen({res:1}).rules.filter(x=>/^Max res/.test(x.name));
    ok(mr.length===1&&mlist(mr[0],"a").length===4&&!mval(mr[0],"t")&&!mr[0].level,"Max resistances: one rule with all four lines, no tier or level limit");
    ok(!gen({res:1,attack:1}).rules.some(x=>!/^Max res/.test(x.name)&&mlist(x,"a").some(i=>/^max_/.test(i))),"Max resistances are not repeated inside the picks");
    ok(gen({}).rules.every(x=>!/^Max res/.test(x.name)),"no picks: no Max resistances rule");
    ok([0,1].every(st=>gen({attack:1,armour:1},{st}).rules.every(x=>!/^Max res/.test(x.name))),"without the Resists pick: no Max resistances rule");
    ok(gen({armour:1},{st:2}).rules.every(x=>!/^Max res/.test(x.name)),"Uber Strict with only Armour: no Max resistances rule");
    ok(gen({res:1},{st:2}).rules.filter(x=>/^Max res/.test(x.name)).length===1,"Uber Strict with the Resists pick: Max resistances rule stays");
    ok(!gen({res:1}).rules.some(x=>x.type===14&&/Resists/.test(x.name)),"the Resists pick writes no Idol rule"); }
  /* resistances, movement speed, attributes only come through Build focus */
  { const used=r=>gen({attack:1}).rules.filter(x=>x.type===0&&!/^Max res/.test(x.name)).flatMap(x=>mlist(x,"a")).filter(i=>/res|move|^str|^dex|^int|attr/.test(i));
    eq(used().length,0,"Resistances, Movement Speed and Attributes are not forced without a pick");
    ok(gen({res:1}).rules.some(x=>mlist(x,"a").some(i=>/res/.test(i))),"a Resistances pick lists the resistance lines (and they follow the tier steps)");}
  /* budget and limits, also with every pick */
  const all=Object.fromEntries(EZ_ARCH.map(a=>[a.k,1]));
  [{},{attack:1},picks,all].forEach((p,i)=>{const e=gen(p),n=e.rules.length;
    ok(n<=MAX_RULES,"Leveling stays within 200 rules for pick set "+i+" ("+n+")");
    ok(e.rules.every(r=>mlist(r,"a").length<=CFG.MAXL.a),"at most "+CFG.MAXL.a+" named lines per rule, pick set "+i);
    ok(rulesIssues(e.rules).length===0,"no rule issues, pick set "+i+": "+JSON.stringify(rulesIssues(e.rules)).slice(0,120));});
  console.log("Leveling rule counts: none "+gen({}).rules.length+", 1 pick "+gen({attack:1}).rules.length+", 5 picks "+gen(picks).rules.length+", all picks "+gen(all).rules.length);
  /* the built-in gear affixes: 115 (25 raw drune_* affixes are Dwarven Runes and not in the page data, 8 page-only affixes: vow_effect98, 6 pen95, elemental_pen95_amulet) */
  ok(AFF.filter(a=>!/^idol/i.test(a.id)).length>=130,"the page data holds the non-Idol gear affixes (139 in patch 134)");
  ok(AFF.some(a=>a.id==="es_recharge"&&a.lv[0]===84&&a.n===8)&&AFF.find(a=>a.id==="attack_speed").lv[0]===84,"patch 132 data: es_recharge has 8 tiers, top tiers at item level 84");
}
/* Leveling: the catch-all hides start late, Endgame hides from item level 1 */
{
  const lv=easyGen(ezPreset("leveling",{arch:{fire:1}})).rules,en=easyGen(ezPreset("endgame",{arch:{fire:1}})).rules;
  const nm=l=>l.find(r=>r.name==="Everything else: Normal and magic gear"),rr=l=>l.find(r=>r.name==="Everything else: Rare gear");
  ok(nm(lv)&&mval(nm(lv),"i")==="20-0"&&mval(rr(lv),"i")==="60-0","Leveling: Normal/Magic are hidden from item level 20, Rares from 60");
  ok(en.filter(r=>/^Everything else/.test(r.name)).length>0&&en.filter(r=>/^Everything else/.test(r.name)).every(r=>mval(r,"i")===""),"without Leveling the catch-all hide has no item level start");
}
