import G from "../data/game.json" with {type:"json"};
/* Oathfilter game catalog: bases, reds (uniques), affix lines, tiers and Idols, built from data/game.json.
   data/game.json is written by tools/import-gamefiles.mjs from the local game files (see its _doc and source fields).
   No filter logic here and no language state: display translations stay in filter-engine.js. Every structure is built once at load. */

/* ---- texts: bases, reds and affix lines (game texts carry #, plural() and similar templates) ---- */
const DATA={bases:G.data.bases.map(x=>x.slice()),reds:G.data.reds.map(x=>x.slice()),lines:G.data.lines.map(x=>x.slice()),lid:Object.assign({},G.data.lid)};
/* raw game text per line id (search text). Built before the aliases below, so Riven and switch lines carry no raw text of their own. */
const RAW_LINE=Object.assign({},DATA.lid);DATA.lines.forEach(x=>{RAW_LINE[x[1]]=x[0];});
/* lines that exist only while a game switch is on (affixes_pen95.json, affixes_vowfx98.json) */
const COND_LINE=new Set(G.condLines);
/* Riven T0 lines (affixes_riven95.json) show the same text as their normal line; switch lines [id, text, in the picker] */
G.rivenLines.forEach(id=>{DATA.lid["riven95_"+id]=DATA.lid[id];});
const RIVEN_IDS=G.rivenLines.slice();
G.switchLines.forEach(([id,t,pick])=>{DATA.lid[id]=t;if(pick&&!DATA.lines.some(x=>x[1]===id))DATA.lines.push([t,id]);});
/* game texts carry template syntax: "#" is a number, "#|plural(one=a,other=b)" picks a word by that number. Show them as plain, readable text. */
function cleanLineText(t){
  let n=0;const L=["X","Y","Z","W"];
  return String(t).replace(/#\|plural\(one=([^,)]*),other=([^)]*)\)/g,(m,a,b)=>b.startsWith(a)?a+"("+b.slice(a.length)+")":a+"/"+b)
    .replace(/#|\{n\}/g,()=>L[Math.min(n++,L.length-1)]);
}
DATA.lines.forEach(x=>{x[0]=cleanLineText(x[0]);});
Object.keys(DATA.lid).forEach(k=>{DATA.lid[k]=cleanLineText(DATA.lid[k]);});
/* alphabetical order by the readable text: leading symbols, numbers and X/Y placeholders do not count */
const COLL=new Intl.Collator("en",{numeric:true,sensitivity:"base"});
const sortKey=t=>String(t).replace(/^(?:[^A-Za-z]|\b[XYZW]\b)+/,"").replace(/^The\s+/i,"");
const byText=(a,b)=>COLL.compare(sortKey(a[1]),sortKey(b[1]))||COLL.compare(String(a[1]),String(b[1]))||COLL.compare(String(a[0]),String(b[0]));
DATA.lines.sort((a,b)=>byText([a[1],a[0]],[b[1],b[0]]));DATA.bases.sort(byText);DATA.reds.sort(byText);
const LINE_IDS={};Object.keys(DATA.lid).forEach(i=>{(LINE_IDS[DATA.lid[i]]=LINE_IDS[DATA.lid[i]]||[]).push(i);});
/* other wordings of a line (older patches, or a shorter label here) -> its text on the page. Only for reading: the line search and the screenshot check still know the old words (old screenshots, habits). */
const OLD_WORDS=new Map(Object.entries({
  "Penetrates #% Poison Resistance":"Damage Penetrates #% Poison Resistance",
  "#% increased Spell Damage":"#% increased Damage with Spells",
  "+#% chance to cause Bleeding with Physical hits":"#% chance to cause Bleeding on Hit",
  "+#% chance to Ignite with Fire hits":"#% chance to Ignite on Hit",
  "+#% chance to Shock with Lightning hits":"#% chance to Shock on Hit",
  "#% increased effect of Shock":"#% increased Effect of Shock",
  "#% increased effect of Chill":"#% increased Effect of Chill",
  "#% increased effect of your Curses":"#% increased Effect of Curses",
  "#% increased effect of your Vows":"#% increased Effect of Vows",
  "#% of Physical Damage taken as Fire, Cold and Lightning, split evenly":"#% of Physical Damage you take becomes Elemental Damage",
  "#% of Hit Damage Leeched as Life":"#% of Damage Leeched as Life",
  "#% of Hit Damage Leeched as Mana":"#% of Damage Leeched as Mana",
  "#% of Hit Damage Leeched as Energy Shield":"#% of Damage Leeched as Energy Shield",
  "#% increased Melee Damage":"#% increased Damage with Melee Skills",
  "Ballistas and Totems have #% increased Life":"Totems and Ballistas have #% increased maximum Life",
  "#% increased Slam Damage with Slam Skills":"#% increased Damage with Slams",
  "#% increased Chain Damage with Chain Skills":"#% increased Damage with Chain Skills",
  "#% increased Orbit Damage":"#% increased Damage with Orbit Skills",
  "#% increased Projectile Damage":"#% increased Damage with Projectiles",
  "#% increased Holy Damage":"#% increased Damage with Holy Skills",
  "#% increased Trap Damage":"#% increased Damage with Traps",
  "Your Ignites deal #% increased damage":"Your Ignites deal #% increased Damage",
  "Your Bleeds deal #% increased damage":"Your Bleeds deal #% increased Damage"
}).filter(([,b])=>LINE_IDS[cleanLineText(b)]).map(([a,b])=>/** @type {[string,string]} */([cleanLineText(a),cleanLineText(b)])));
/* search text per named line: readable text, the raw game text with # and plural(), and every game id that shows this line */
const LINE_HAY={};DATA.lines.forEach(x=>{const ids=LINE_IDS[x[0]]||[x[1]];LINE_HAY[x[1]]=(x[0]+" "+ids.map(i=>RAW_LINE[i]||"").join(" ")+" "+ids.join(" ")).toLowerCase();});
OLD_WORDS.forEach((t,old)=>DATA.lines.forEach(x=>{if(x[0]===t)LINE_HAY[x[1]]+=" "+old.toLowerCase();}));
const BASEN=Object.fromEntries(DATA.bases),REDN=Object.fromEntries(DATA.reds),LINEN=DATA.lid,RED_IDS={};DATA.reds.forEach(x=>(RED_IDS[x[1]]=RED_IDS[x[1]]||[]).push(x[0]));
/* label for reds that share a name: "(Primal)" or the variant part of the id */
const REDLAB={};Object.entries(RED_IDS).forEach(([n,ids])=>{if(ids.length<2)return;const norm=ids.filter(i=>!/_primal$/.test(i)),slug=n.toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");
  ids.forEach(i=>{if(/_primal$/.test(i))REDLAB[i]=n+" (Primal)";else if(norm.length>1){const bi=i.replace(/^u200_/,""),rest=bi.startsWith(slug+"_")?bi.slice(slug.length+1):i;REDLAB[i]=n+" ("+rest.split("_").map(w=>w[0].toUpperCase()+w.slice(1)).join(" ")+")";}});});
/* red ids that are Primal versions (same name as the normal red in the game files) */
const PRIMAL_IDS=new Set(G.primal),PRIMAL=PRIMAL_IDS;
/* name -> red id. Only for names from old share data and module texts: the catalog itself links reds by id. */
const redIdOf=n=>{const base=n.replace(/ \(Primal\)$/,""),pr=base!==n,l=RED_IDS[base]||[];return l.find(i=>PRIMAL_IDS.has(i)===pr)||l[0]||"";};

/* ---- bases ---- */
/* body armour families: names per slot, ids family_slot_N with N from ARM_N, item levels from ARM_L */
const ARM_N=G.armour.n.slice(),ARM_L=G.armour.l.slice();
const ARM=Object.fromEntries(Object.entries(G.armour.families).map(([f,o])=>[f,{tag:o.tag,chest:o.chest.join("|"),helm:o.helm.join("|"),gloves:o.gloves.join("|"),boots:o.boots.join("|")}]));
const BASES=[],BASE_BY_ID={};
function addBase(id,name,kind,sub,lvl,tags){const b={id,name,kind,sub,lvl,tags:tags.split(",").filter(Boolean)};BASES.push(b);BASE_BY_ID[id]=b;}
G.baseGroups.forEach(({kind,sub,tags,rows})=>rows.forEach(p=>addBase(p[0],p[1],kind,sub,+p[2],tags.join(",")+(p[3]?","+p[3]:""))));
Object.keys(ARM).forEach(f=>["chest","helm","gloves","boots"].forEach(s=>{const names=ARM[f][s].split("|");names.forEach((n,i)=>addBase(f+"_"+s+"_"+ARM_N[i],n,s,"",ARM_L[i],s[0].toUpperCase()+s.slice(1)+","+ARM[f].tag+",Defences"));}));
Object.entries(G.dropWeights).forEach(([id,w])=>{if(BASE_BY_ID[id])BASE_BY_ID[id].w=w;});
/* Ashen and Core Touched variants (id, name, base, level) are never picked as a base of their own: a normal drop sometimes becomes one.
   Special bases (Gnome-made jewellery) drop rarely. Loose bases (Dwarven Rune) are known by id but never drop as gear. */
const VARIANTS={},VAR_IDS=[],SPECIAL=[];
/** @type {any[][]} */(G.variants).forEach(p=>{const par=BASE_BY_ID[p[2]];if(!par)return;const ash=p[0].startsWith("ash_"),v={id:p[0],name:p[1],kind:par.kind,sub:par.sub,lvl:+p[3],tags:par.tags.concat([ash?"Ashen":"CoreTouched"]),variant:ash?"ash":"ct"};BASE_BY_ID[v.id]=v;VAR_IDS.push(v.id);(VARIANTS[p[2]]=VARIANTS[p[2]]||[]).push(v);});
G.special.forEach(p=>{const b={id:p[0],name:p[1],kind:p[2],sub:"",lvl:+p[3],tags:["Jewellery",p[2]==="ring"?"Ring":p[2]==="amulet"?"Amulet":"Belt"],variant:"special"};BASE_BY_ID[b.id]=b;SPECIAL.push(b);});
G.looseBases.forEach(b=>{BASE_BY_ID[b.id]={id:b.id,name:b.name,kind:b.kind,sub:b.sub,lvl:b.lvl,tags:b.tags.slice()};});
/* categories a drop can fall into, one pick per category before the base is chosen */
const CATKEYS=[];BASES.forEach(b=>{const k=b.kind+":"+b.sub;if(!CATKEYS.includes(k))CATKEYS.push(k);});
/* red uniques that are chase reds in the game files (by name) */
const CHASE=new Set(G.chase);

/* ---- affixes, tier weights and Idols ---- */
/* gear affixes: id, P or S, group, BaseTags, ExcludeTags, weight, tiers, top ilvl, lowest ilvl, item level per tier */
/** tw: tier weights, mx: highest item level a tier still drops at, fit: [ways of attacking, damage types] of a damage line
    @typedef {{id:string,type:string,group:string,tags:string[],ex:string[],w:number,n:number,hi:number,lo:number,lv:number[]|null,tw?:number[]|null,mx?:any,fit?:any}} Affix */
/** @type {Affix[]} */
const AFF=G.affixes.map(a=>({id:a.id,type:a.type,group:a.group,tags:a.tags.slice(),ex:a.ex.slice(),w:a.w,n:a.n,hi:a.hi,lo:a.lo,lv:a.lv?a.lv.slice():null}));
/* tier weights per affix (Items/affixes.json Tiers[].Weight): T1 first, the same order as the item levels. Idol lines (not listed) use the default scheme. */
const TIERW=new Map(Object.entries(G.tierWeights).map(([k,v])=>[k,v.slice()]));
AFF.forEach(a=>{a.tw=TIERW.get(a.id)||null;a.mx=(G.tierMax||{})[a.id]||null;a.fit=(G.fits||{})[a.id]||null;});
/* [Rupture Level, how much heavier each tier step above T5 weighs]; Riven Tier n counts as 200 + n */
const TIERDEPTH=G.tierDepth||[];
/* idol affixes: group, P or S, sizes (s,m,l,x = Idol1-4), tiers; "x" suffixes also fit grand idols. IDOL_LV: item level per tier where it differs. */
const IDOL_G=G.idol.groups.map(p=>p.join("|")).join(";");
const IDOL_LV=Object.fromEntries(Object.entries(G.idol.lv).map(([k,v])=>[k,v.join(";")]));
/** @type {any[][]} */(G.idol.groups).forEach(p=>{const n=+p[3];p[2].split("").forEach(sz=>{
  const tag="Idol"+({s:1,m:2,l:3,x:4})[sz];const tiers=(sz==="s"&&n===3)?3:n;
  const tg=[tag];if(sz==="x"&&(p.length>4?p[4]===1:p[1]==="S"&&!/Total|TotemLife|ManaLeech|Minion(Life|Speed)|Channel|Slam|Bow/.test(p[0])))tg.push("IdolGrand"); /* p[4]: 1 when the game lists the X-Large line for Grand idols (BaseTags IdolGrand), written by the importer since patch 132 */
  const lvs=IDOL_LV[p[0]+"_"+sz],lv=lvs?lvs.split(";").map(Number):null;
  AFF.push({id:p[0]+"_"+sz,type:p[1],group:p[0],tags:tg,ex:[],w:100,n:lv?lv.length:tiers,hi:lv?lv[0]:84,lo:lv?lv[lv.length-1]:(tiers===3?56:20),lv});});});
/* Engine prefixes (Idol4, one tier): id, weight */
/** @type {any[][]} */(G.idol.engine||[]).forEach(p=>AFF.push({id:p[0],type:"P",group:"IdolEngine",tags:["Idol4"],ex:[],w:+p[1],n:1,hi:84,lo:84,lv:[84]}));
/* fixed grand idol prefixes (group IdolGrand): name, weight, tiers, top ilvl, lowest ilvl */
/** @type {any[][]} */(G.idol.grand).forEach(p=>{AFF.push({id:"idol_grand_"+p[0],type:"P",group:"IdolGrand",tags:["IdolGrand"],ex:[],w:+p[1],n:+p[2],hi:+p[3],lo:+p[4],lv:p[5]?p[5].slice():+p[2]===1?[+p[3]]:[+p[3],+p[4]]});}); /* p[5]: all tier item levels, written when a Grand line has more than two tiers (patch 132) */
const IDOL={groups:G.idol.groups,lv:IDOL_LV,grand:G.idol.grand};
/* The affix table names Idol size tiers IdolFireRes_s; the game and the line list name the same affix idol_fire_res_s. A few differ in the middle (IdolTotemSpeed_m = idol_ballista_speed_m, IdolFire_m = idol_fire_damage_m). Returns the line id (or the input when it is not an Idol size tier). */
const IDOL_IDS=new Map(); /* asked thousands of times per click */
const idolLineId=id=>{let r=IDOL_IDS.get(id);if(r===undefined)IDOL_IDS.set(id,r=findIdolLine(id));return r;};
const findIdolLine=id=>{if(!/^Idol[A-Z]/.test(id))return id;const k=id.replace(/([a-z0-9])([A-Z])/g,"$1_$2").toLowerCase();return[k,k.replace(/^idol_totem_/,"idol_ballista_"),k.replace(/^idol_(\w+?)_([smlx])$/,"idol_$1_damage_$2")].find(c=>c in LINEN)||id;};

/* ---- reds (uniques) with a drop weight above 0: id, name, base, level, weight, flag (C chase, P primal, S signature), first stat keys.
   Every red has its own id (the same id as in DATA.reds), so nothing links by name. ---- */
const UNIQUES=G.uniques.map(u=>({name:u.name,base:BASE_BY_ID[u.base],lvl:u.lvl,w:u.w,flag:u.flag,stats:u.stats,id:u.id})).filter(u=>u.base);
const UNIQUE_BY_ID=Object.fromEntries(UNIQUES.map(u=>[u.id,u]));

/* ---- Ashen (ash_*) and Gnome-made (gm_*) base ids, read case-insensitively ---- */
const gaIds=pre=>DATA.bases.map(x=>String(x[0]).toLowerCase()).filter(i=>i.startsWith(pre)).sort();
const GA_GM=gaIds("gm_"),GA_ASH=gaIds("ash_"),GA_IDS=new Set(GA_GM.concat(GA_ASH));
const GA={gm:GA_GM,ash:GA_ASH,ids:GA_IDS};

/* where the data comes from (game build, files, date); DATA_BUILD in config.js stays the page's own label */
const GAME_SOURCE=G.source;

export {DATA,RAW_LINE,COND_LINE,cleanLineText,COLL,sortKey,byText,LINE_IDS,LINE_HAY,OLD_WORDS,BASEN,REDN,LINEN,RED_IDS,REDLAB,PRIMAL_IDS,PRIMAL,redIdOf,
  ARM,ARM_N,ARM_L,BASES,BASE_BY_ID,addBase,VARIANTS,VAR_IDS,SPECIAL,CATKEYS,CHASE,
  AFF,TIERW,TIERDEPTH,IDOL_G,IDOL_LV,IDOL,idolLineId,UNIQUES,UNIQUE_BY_ID,RIVEN_IDS,GA_GM,GA_ASH,GA_IDS,GA,GAME_SOURCE};
