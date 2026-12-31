/* Single item check: one result view for both inputs (item builder and screenshot / tooltip text).
   fromBuild() and fromShot() turn the two check results into the same model, resultHtml() draws it.
   specFromShot() carries what the screenshot reader found over into the item builder. No DOM here. */
import {BASES,BASE_BY_ID} from "./filter-engine.js";
import {linesForBase,redsForBase} from "./ergo.js";

const BUILD_NOTE="Required level is estimated from the item level. Unsworn, base grade and runes cannot be set here. Check the result in the game.";
const MORE_NOTE="MORE conditions are checked only where the screenshot shows the value (item level, tiers, affixes, base).";
const empty=()=>({chips:[],hit:null,none:false,maybe:[],near:[],offAbove:[],stated:null,notes:[],warns:[]});

/* res: testDrop() result */
export function fromBuild(res,warnings=[]){
  const m=empty();
  if(res.i>=0)m.hit={i:res.i,v:res.v,guard:res.guard};else{m.none=true;m.near=res.near;}
  m.offAbove=res.offAbove;m.warns=warnings;m.notes=[BUILD_NOTE];
  return m;
}
/* res: dcCheck() result, chips: DC_DET(res.d) */
export function fromShot(res,rules,chips=[]){
  const m=empty(),d=res.d;
  m.chips=chips;
  if(res.win){const r=rules[res.win.i],guard=!!res.win.guard;m.hit={i:res.win.i,v:guard?1:r.action,guard};}
  m.maybe=res.maybe.filter(x=>!res.win||x.i<res.win.i).map(x=>({i:x.i,why:x.c.why}));
  m.offAbove=res.offAbove||[];m.near=res.near||[];
  m.none=!res.win&&!res.maybe.length&&!(d.rune||d.dwarven||d.jewel);
  if(res.stated){const s=res.stated;
    m.stated={i:s.i,name:s.name||"",byName:!!s.byName,
      state:rules[s.i]&&!rules[s.i].on?"off":res.win?(res.win.i===s.i?"agree":"differ"):s.c.s==="no"?"nomatch":"unsure",why:s.c.why};}
  const soft=[...new Set([...(res.win?res.win.c.soft:[]),...(res.stated?res.stated.c.soft:[])])];
  m.notes=[...res.notes,...soft];
  if(res.win&&res.win.c.s==="yes"&&!res.stated&&rules[res.win.i]&&(rules[res.win.i].m||[]).length)m.notes.push(MORE_NOTE);
  return m;
}

/* ctx: {rules, esc, actWord, summary} */
export function resultHtml(m,{rules,esc,actWord,summary}){
  const name=i=>{const n=(rules[i].name||"").trim();return "Rule #"+(i+1)+(n?" “"+n+"”":"");};
  const jump=(i,text,cls="linkbtn")=>`<button type="button" class="${cls}" data-icshow="${esc(String(rules[i].id))}">${esc(text)}</button>`;
  let h="";
  if(m.chips.length)h+=`<div class="dcdet" aria-label="Detected">${m.chips.map(x=>`<span class="dcchip">${esc(x)}</span>`).join("")}</div>`;
  if(m.hit){
    const r=rules[m.hit.i];
    h+=`<div class="dcrule ichit" data-v="${m.hit.v}"><b>${esc(name(m.hit.i))}</b> · <span class="dcact a${r.action}">${esc(actWord(r.action))}</span><div class="dcsum">${esc(summary(r))}</div><div class="dcsrc">First rule that fits, top to bottom.</div>${m.hit.guard?`<div class="dcsrc">It would hide this item, but the game never hides it, so it is shown.</div>`:""}${jump(m.hit.i,"Show rule","btn")}</div>`;
  }else if(m.maybe.length){
    h+=`<p class="dcnote">No rule matches for sure. These could match if the missing details fit:</p>`;
  }else if(m.none){
    h+=`<div class="dcrule ichit none"><b>No rule matches.</b><div class="dcsum">The game shows the item as normal.</div></div>`;
  }
  if(m.stated){
    const s=m.stated;
    h+=`<div class="icstated" data-state="${s.state}"><p class="dcsrc">${s.byName?"Named in the screenshot text.":"Named by the game in the tooltip."}</p><p class="dcsrc">${jump(s.i,name(s.i))}</p>`;
    if(s.state==="agree")h+=`<p class="dcok">Our top-to-bottom check agrees.</p>`;
    else if(s.state==="differ")h+=`<p class="dcwarn">Our top-to-bottom check picks another rule. Either the screenshot does not show everything, or the Drop Tester treats something differently from the game.</p>`;
    else if(s.state==="off")h+=`<p class="dcwarn">This rule is switched off in your filter.</p>`;
    else if(s.state==="nomatch")h+=`<p class="dcwarn">By what the screenshot shows, this rule should not match. Check that the filter in the Editor is the one you used in the game.</p>`;
    else h+=`<p class="dcnote">Cannot confirm:</p><ul class="dcnotes">${s.why.map(w=>`<li>${esc(w)}</li>`).join("")}</ul>`;
    h+=`</div>`;
  }
  if(m.maybe.length)h+=`<div class="dcmay"><b>${m.hit||m.stated?"Earlier rules that might also catch it":"Possible rules"}</b><ul>${m.maybe.slice(0,8).map(x=>`<li>${jump(x.i,name(x.i))} <span>${esc(actWord(rules[x.i].action))}</span>: ${x.why.map(w=>`<span>${esc(w)}</span>`).join("; ")}</li>`).join("")}${m.maybe.length>8?`<li>…and ${m.maybe.length-8} more</li>`:""}</ul></div>`;
  if(!m.hit&&m.none){
    if(m.near.length)h+=`<p class="hint tdnh">Closest rules and what does not fit:</p><ul class="tdnear">${m.near.map(n=>`<li>${jump(n.i,name(n.i))}<span class="icmiss">${n.misses.map(x=>`<span class="dcchip">${esc(x)}</span>`).join("")}</span></li>`).join("")}</ul>`;
    else if(!rules.some(r=>r.on))h+=`<p class="hint tdnh">${rules.length?"All rules are switched off.":"The filter has no rules."}</p>`;
  }
  if(m.offAbove.length)h+=`<p class="hint icoff"><span>Switched off, but would match first:</span> ${m.offAbove.map(i=>jump(i,"#"+(i+1))).join(", ")}</p>`;
  h+=m.warns.map(w=>`<p class="hint tdwarn">${esc(w)}</p>`).join("");
  if(m.notes.length)h+=`<ul class="dcnotes">${m.notes.map(n=>`<li>${esc(n)}</li>`).join("")}</ul>`;
  return h;
}

/* d: dcParse() result. Returns {spec, missed} or null when the builder cannot hold the item. Nothing is guessed silently: missed says what was filled in by default or left out. */
export function specFromShot(d){
  if(!d||d.rune||d.dwarven||d.jewel||d.gem||(!d.kind&&!d.baseId))return null;
  const missed=[],add=x=>{if(!missed.includes(x))missed.push(x);};
  let b=d.baseId&&BASE_BY_ID[d.baseId]&&BASE_BY_ID[d.baseId].kind!=="rune"?BASE_BY_ID[d.baseId]:null;
  if(!b){
    const same=BASES.filter(x=>x.kind===d.kind&&(!d.sub||x.sub===d.sub)).sort((x,y)=>(x.variant?1:0)-(y.variant?1:0)||x.lvl-y.lvl||x.name.localeCompare(y.name));
    b=same[0];if(!b)return null;add("base");
  }
  const reds=redsForBase(b.id);
  let rar=d.rar;
  if(!rar){rar="R";add("rarity");}
  if(rar==="U"&&!reds.length){rar="R";add("rarity");}
  const red=rar==="U"?(reds.find(u=>u.id===d.redId)||null):null;
  if(rar==="U"&&!red)add("unique name");
  if(d.ilvl===null)add("item level");
  const max=rar==="R"?6:rar==="M"?2:0,avail=linesForBase(b.id),lines=[];
  (max?d.mods:[]).forEach(x=>{
    const a=x.label&&avail.find(y=>y.label===x.label);
    if(!a||lines.length>=max||lines.some(l=>l.id===a.id)){add("some affixes");return;}
    let tier=x.tier;
    if(!tier||tier>a.tiers){tier=a.tiers;add("some tiers");}
    lines.push({id:a.id,tier});
  });
  if(d.sock===null)add("sockets");
  if(d.grade!==null)add("grade");
  if(d.unsworn)add("unsworn");
  return{spec:{base:b.id,rar,lvl:Math.max(1,Math.min(100,d.ilvl===null?84:d.ilvl)),lines,red:red?red.id:"",
    sockets:Math.max(0,Math.min(6,d.sock||0)),truesworn:!!d.truesworn,core:b.variant==="ct"||!!d.core,runebase:!!d.runeBase},missed};
}
