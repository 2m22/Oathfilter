/* What the module cards and the drawer show: one entry per built-in card and per own module, the search, and the check before a module is added.
   Reads the filter and the player's choices, changes nothing. No DOM. Used by module-ui.js only.
   S: the state shared with module-ui.js (refs tick, q, group, sel; reactive picks) and rulesNow() */
import {uid,mlist,LINEN} from "./filter-engine.js";
import {CARDS,CARD_GROUPS,cardModule,cardPreview,fitRules,moduleRules,filterModules,insertCheck,sellCaution,sellKind,rulesText,cleanModule,moduleCode} from "./modules.js";
import {modulePlan} from "./ergo.js";
import {MINE,LOOK,svg,hex,KIND,ACT} from "./module-look.js";

const deep=o=>JSON.parse(JSON.stringify(o));

export function moduleCards(Vue,ctx,S){
  const {computed}=Vue,{tick,q,group,sel,picks,rulesNow}=S;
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
      c.opts.forEach(([l,v],i)=>{out.push(l,...v);v.forEach((x,j)=>{out.push(rulesText(c.build(c.opts.map((y,k)=>k===i?j:0)).rules));});});
      if(!c.opts.length)out.push(rulesText(c.build([]).rules));
      /* words a player would type: what the card's items are called, and the card's texts in the page language */
      const all=c.opts.length?c.opts.flatMap(([,v],i)=>v.map((x,j)=>c.opts.map((y,k)=>k===i?j:0))):[[]];
      all.forEach(o=>cardPreview(c,o).forEach(l=>out.push(l.text)));
      [c.name,c.desc,c.group,...c.opts.flatMap(([l,v])=>[l,...v])].forEach(t=>out.push(ctx.tx?ctx.tx(t):t));
      hay.set(c.id,out.join(" ").toLowerCase());
    }
    return hay.get(c.id);
  };
  const found=computed(()=>{const w=q.value.toLowerCase().split(/\s+/).filter(Boolean);return w.length?CARDS.filter(c=>w.every(x=>cardHay(c).includes(x))):CARDS;});
  const ownFound=computed(()=>filterModules(mine.value,q.value));
  const chips=computed(()=>["All",...CARD_GROUPS,MINE].map(name=>({name,rgb:LOOK[name][0],svg:svg(name),
    n:name==="All"?CARDS.length+mine.value.length:name===MINE?mine.value.length:CARDS.filter(c=>c.group===name).length})));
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
    const c=key[0]==="c"?CARDS.find(x=>x.id===key.slice(2)):null,item=c?cardItem(c):ownItem(m.own);
            return {...item,key,own:m.own,rgb:LOOK[c?c.group:MINE][0],opts:c?c.opts:[],o:c?picksOf(c):[],notes:m.notes,
      rules:m.rules.map(r=>({name:r.name||ctx.describe(r),aff:mlist(r,"a").map(id=>LINEN[id]||id).join(", "),kind:KIND[r.action]||"show",act:sellKind(r)?"Sell":ACT[r.action]||"Show"})),
      ck:checkOf(m)};
  });
  return {codeOf,picksOf,mine,moduleOf,chips,sections,checkOf,D};
}
