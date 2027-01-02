/* What the module cards and the drawer show: one entry per built-in card and per own module, the search, and the check before a module is added.
   Reads the filter and the player's choices, changes nothing. No DOM. Used by module-ui.js only.
   S: the state shared with module-ui.js (refs tick, q, group, sel; reactive picks) and rulesNow() */
import {uid,mlist,LINEN} from "./filter-engine.js";
import {CARDS,CARD_GROUPS,cardModule,cardPreview,optShown,cardChoices,AFFIX_COMMON} from "./module-card-list.js";
import {fitRules,moduleRules,filterModules,insertCheck,sellCaution,sellKind,rulesText,cleanModule,moduleCode} from "./modules.js";
import {modulePlan} from "./ergo.js";
import {MINE,COMMUNITY,LOOK,svg,hex,KIND,ACT} from "./module-look.js";

const deep=o=>JSON.parse(JSON.stringify(o));

export function moduleCards(Vue,ctx,S){
  const {computed}=Vue,{tick,q,aq,group,sel,picks,rulesNow}=S;
  /* "in your filter" is read from the rules themselves (game code of each rule), so it stays right after undo, edits and a reload */
  const codeOf=r=>moduleCode([r]);
  const have=computed(()=>{tick.value;return new Set(rulesNow().filter(r=>r.on!==0).map(codeOf));});
  const mine=computed(()=>{tick.value;return ctx.store.all().map(cleanModule).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name));});

  /* ---- what a key stands for: "c:<card id>" or "m:<own module id>" ---- */
  const picksOf=c=>picks[c.id]||c.opts.map(()=>0);
  const moduleOf=key=>{
    if(key[0]==="c"){const c=CARDS.find(x=>x.id===key.slice(2));return c&&cardModule(c,picksOf(c));}
    const m=mine.value.find(x=>x.id===key.slice(2));if(!m)return null;
    const f=fitRules(moduleRules(m).map(deep));f.rules.forEach(r=>{r.id=uid();});
    return {name:m.name,rules:f.rules,notes:f.notes,own:m};
  };
  const variant=key=>key+"|"+(key[0]==="c"?JSON.stringify(picksOf(CARDS.find(x=>x.id===key.slice(2)))):"");
  const isAdded=rs=>rs.length>0&&rs.every(r=>have.value.has(codeOf(r)));
  const lab=(labels,key)=>({labels:labels.map(l=>({text:l.text,kind:l.kind,c:hex(l.colour)})),sig:variant(key)});
  const cardItem=c=>{const key="c:"+c.id,o=picksOf(c);return {key,name:c.name,desc:c.desc,note:c.opts.length?"Built-in · adjustable":"Built-in",added:isAdded(cardModule(c,o).rules),...lab(cardPreview(c,o),key)};};
  const ownItem=m=>{
    const key="m:"+m.id,rs=moduleRules(m);
    return {key,name:m.name,desc:m.desc||(rs.length===1?"1 rule":rs.length+" rules"),note:(m.cat||"Yours")+(sellCaution(rs).length?" · Contains Sell rules":""),added:isAdded(fitRules(rs.map(deep)).rules),
      ...lab(rs.slice(0,3).map(r=>({text:r.name||ctx.describe(r),colour:r.colour,kind:KIND[r.action]||"show"})),key)};
  };
  /* search words may hit a card's name, text, choices or anything in its rules (bases, reds, affixes), in any choice */
  const hay=new Map();let hayLang="";
  const cardHay=c=>{
    const lang=ctx.tx?ctx.tx("Armour"):"";if(lang!==hayLang){hay.clear();hayLang=lang;}
    if(!hay.has(c.id)){
      const out=[c.name,c.desc,c.group];
      /* words a player would type: what the card's items are called, and the card's texts in the page language */
      cardChoices(c).forEach(o=>{out.push(rulesText(c.build(o).rules));cardPreview(c,o).forEach(l=>out.push(l.text));});
      const words=[c.name,c.desc,c.group,...c.opts.flatMap(([l,v])=>[l,...v])];
      words.forEach(t=>out.push(t,ctx.tx?ctx.tx(t):t));
      hay.set(c.id,[...new Set(out)].join(" ").toLowerCase());
    }
    return hay.get(c.id);
  };
  const found=computed(()=>{const w=q.value.toLowerCase().split(/\s+/).filter(Boolean);return w.length?CARDS.filter(c=>w.every(x=>cardHay(c).includes(x))):CARDS;});
  const ownFound=computed(()=>filterModules(mine.value,q.value));
  const chips=computed(()=>{tick.value;return ["All",...CARD_GROUPS,MINE,...(ctx.community&&ctx.community()?[COMMUNITY]:[])].map(name=>({name,rgb:LOOK[name][0],svg:svg(name),
    n:name==="All"?CARDS.length+mine.value.length:name===MINE?mine.value.length:name===COMMUNITY?"":CARDS.filter(c=>c.group===name).length}));});
  const sections=computed(()=>[...CARD_GROUPS,MINE].filter(g=>group.value==="All"||group.value===g).map(name=>({name,rgb:LOOK[name][0],svg:svg(name),
    items:name===MINE?ownFound.value.map(ownItem):found.value.filter(c=>c.group===name).map(cardItem)}))
    .filter(s=>s.items.length||(s.name===MINE&&!q.value)));

  /* the place and the pre-insert check; a split module is checked as it will stand: highlights first, its Hide at the bottom */
  const checkOf=m=>{
    const now=rulesNow(),plan=modulePlan(now,m.rules,m.pos,m.split),ck=insertCheck(now,plan.rules,plan.at,ctx.curId());
    if(plan.tail.length){
      const t=insertCheck(now.slice(0,plan.at).concat(plan.rules,now.slice(plan.at)),plan.tail,"end",ctx.curId());
      ck.total=t.total;ck.over=t.over;ck.issues=ck.issues.concat(t.issues);ck.sell=sellCaution(m.rules);
    }
    return {...ck,plan};
  };

  /* ---- drawer ---- */
  const D=computed(()=>{
    tick.value;const key=sel.value;if(!key)return null;const m=moduleOf(key);if(!m)return null;
    const c=key[0]==="c"?CARDS.find(x=>x.id===key.slice(2)):null,item=c?cardItem(c):ownItem(m.own),o=c?picksOf(c):[];
    /* affix choices: what is picked, then the matches of the search (or the common ones) */
    const words=aq.value.toLowerCase().split(/\s+/).filter(Boolean),tr=t=>(t+" "+(ctx.tx?ctx.tx(t):"")).toLowerCase();
    const affix=c?c.opts.map((x,i)=>{if(x[2]!=="affix")return null;const got=[o[i]||[]].flat().filter(v=>typeof v==="string");
      const common=AFFIX_COMMON.filter(t=>c.pool.includes(t)),rest=words.length?c.pool.filter(t=>words.every(w=>tr(t).includes(w))):common.length?common:c.pool;
      return {got,list:[...got,...rest.filter(t=>!got.includes(t)).slice(0,10)]};}):[];
            return {...item,key,own:m.own,rgb:LOOK[c?c.group:MINE][0],opts:c?c.opts:[],o,affix,shown:c?c.opts.map((x,i)=>optShown(c,i,o)):[],notes:m.notes,
      rules:m.rules.map(r=>({name:r.name||ctx.describe(r),aff:mlist(r,"a").slice(0,3).map(id=>LINEN[id]||id).join(", ")+(mlist(r,"a").length>3?", …":""),kind:KIND[r.action]||"show",act:sellKind(r)?"Sell":ACT[r.action]||"Show"})),
      ck:checkOf(m)};
  });
  return {codeOf,picksOf,mine,moduleOf,chips,sections,checkOf,D};
}
