/* Quick Setup: keeps its controls and its preview in step with the settings. */
import {deadRules} from "./modules.js";
import {testItem,testDrop,linesForBase} from "./ergo.js";
import {ezIdolIds,EZ_IDOLRARE,BASE_BY_ID,BASES,COPY,EZ,EZ_ARCH,F,LINEN,MAX_RULES,ezBadge,ezOwnedChanged,EZ_PRESETS,EZ_PRE_IDS,ezPreset,cleanLineText,easyGen,ezLinked} from "./filter-engine.js";
import {tx} from "./page-state.js";
import {li,$,$$} from "./dom.js";
import {esc} from "./texts.js";
import {actWord} from "./rule-text.js";
import {budgetLine} from "./share-open-ui.js";
import {ezNew,ezAsk,ezCode} from "./easy-ui.js";
import {ezLookSync} from "./easy-look-ui.js";

/* mechanics the page writes but nobody has tested in the game yet (audit D-02); also listed in the Guide under Real vs. guessed */
const EZ_UNTESTED={endgame:"The Rare rule that needs 2 or more top-roll lines is not tested in the game yet.",uber:"Tier 6 together with named lines is not tested in the game yet."};
/* the preset the current settings come from: the picked one, otherwise the one they match best */
function ezBase(s){
  if(EZ_PRESETS[s.pre])return s.pre;
  let best=EZ_PRE_IDS[0],bn=-1;EZ_PRE_IDS.forEach(id=>{const v=EZ_PRESETS[id].vals,n=Object.keys(v).filter(k=>v[k]===s[k]).length;if(n>bn){bn=n;best=id;}});return best;
}
const ezDeviates=s=>{const b=ezPreset(ezBase(s),s);return ezOwnedChanged(b,s);};
/* the formula pill ("Endgame + 2 Highlights"), as separate pieces so each piece is translated on its own (preset name, "N Highlights", "Build", "(adjusted)") */
function ezFormulaHTML(s,rules){
  const n=EZ_ARCH.filter(a=>s.arch[a.k]).length,p=[`<span>${esc(EZ_PRESETS[ezBase(s)].name)}</span>`];
  if(n)p.push(`<span>${n} Highlight${n===1?"":"s"}</span>`);if(s.bld)p.push("<span>Build</span>");
  return p.join(" + ")+(ezDeviates(s)?" <span>(adjusted)</span>":"")+(rules!==undefined?` · <span>${rules} rule${rules===1?"":"s"}</span>`:"");
}
/* four sample drops, checked against the Easy Mode rules (first match wins, Uniques and the like are never hidden) */
const EZ_VERB={0:["Hidden","c-hide"],1:["Shown","c-show"],2:["Highlighted","c-hl"],3:["Beam","c-hl"],4:["Sold","c-hide"],5:["Salvaged","c-hide"]};
function ezSampleDrops(s){
  const picked=EZ_ARCH.filter(a=>s.arch[a.k]).flatMap(a=>a.ids||[]);
  const lbl=id=>cleanLineText(LINEN[id]||id);
  const lv=(end,early)=>s.st===0?early:end; /* Leveling shows examples from level 5 to 40 */
  const ring="ruby_ring",bow=BASE_BY_ID.bow_8?"bow_8":BASES.find(b=>b.sub==="bow").id;
  /* a line of the same text that this base can roll (the same text can have several ids) */
  const roll=(base,ids)=>{const av=linesForBase(base),out=[];ids.forEach(w=>{const a=av.find(x=>x.id===w)||av.find(x=>x.label===LINEN[w]);if(a&&!out.includes(a.id))out.push(a.id);});return out;};
  const rare=(base,ids)=>{const lines=ids.slice(0,2).map((id,i)=>({id,tier:i?2:1}));const it=testItem({base,rar:"R",lvl:lv(82,40),lines});return it&&[`Rare ${it.name.replace(/^Rare /,"")}, item level ${lv(82,40)}: `+lines.map(l=>"T"+l.tier+" "+lbl(l.id)).join(", "),it];};
  /* the base that can roll most of your picked lines (ring first, so a plain build keeps the old example) */
  const kinds=new Map();BASES.forEach(b=>{const k=b.kind+"/"+b.sub;if(!kinds.has(k))kinds.set(k,b.id);});
  /** @type {any} */let best=null;[ring,bow,...kinds.values()].forEach(id=>{const n=picked.length?roll(id,picked).length:0;if(n&&(!best||n>best.n))best={id,n};});
  const mine=best?rare(best.id,roll(best.id,picked)):null;
  const other=rare(ring,roll(ring,["life","fire_res","cold_res","life_regen"]));
  const magic=roll(bow,picked.concat(["attack_speed"]));
  const yours=picked.map(id=>LINEN[id]),otherMine=["life","fire_res"].some(id=>yours.includes(LINEN[id]));
  return [
    [`Normal ring, item level ${lv(70,30)}`,testItem({base:ring,rar:"N",lvl:lv(70,30)})],
    magic.length?[`Magic bow, item level ${lv(75,15)}: T2 ${lbl(magic[0])}`,testItem({base:bow,rar:"M",lvl:lv(75,15),lines:[{id:magic[0],tier:2}]})]:[`Magic bow, item level ${lv(75,15)}`,testItem({base:bow,rar:"M",lvl:lv(75,15)})],
    mine,
    other&&[other[0]+(picked.length&&!otherMine?" "+tx("(not your picks)"):""),other[1]],
    ["Core-touched base, Normal",testItem({base:ring,rar:"N",lvl:lv(60,5),core:true})]
  ].filter(x=>x&&x[1]);
}
function ezLive(g){
  const box=$("#ezDrops");if(!box)return;
  g=g||easyGen(EZ.s);if(window.wizRules)window.wizRules(g.rules.length,ezBadge(EZ.s,ezLinked(),!!EZ.h),budgetLine(g.rules));const lf=$("#ezLiveF");if(lf)lf.innerHTML=ezFormulaHTML(EZ.s,g.rules.length);
  box.innerHTML=ezSampleDrops(EZ.s).map(([lab,it])=>{const t=testDrop(g.rules,it),[w,c]=EZ_VERB[t.v]||EZ_VERB[1];
    const why=t.guard?`<span>never hidden</span>`:t.i>=0?`<span>Caught by</span> “${esc(g.rules[t.i].name)}”`:`<span>no rule, so shown</span>`;
    return `<div class="ezdrop"><span class="ezdn">${esc(lab)}</span><b class="${c}">${w}</b><small>${why}</small></div>`;}).join("");
}
function ezSync(){
  const s=EZ.s;
  ezLookSync();
  const pk=EZ_ARCH.filter(a=>s.arch[a.k]).length,pe=$("#ezPicked"),ce=$("#ezCtl .ezclr");
  if(pe)pe.textContent=pk?pk+" picked":"";if(ce)ce.disabled=!pk&&!s.bld;
  {const tg=$("#ezTags");if(tg){const h=EZ_ARCH.filter(a=>s.arch[a.k]).map(a=>`<button type="button" class="eztag" data-eztag="${a.k}" title="Remove focus tag"><span>${esc(a.n)}</span>${li("x")}</button>`).join("");if(tg.innerHTML!==h)tg.innerHTML=h;}}
  const bl=$("#ezBld");if(bl){bl.hidden=!s.bld;bl.innerHTML=s.bld?"<b>Build</b> "+esc(s.bld.n||"imported"):"";}
  {const base=ezBase(s),f=$("#ezFormula"),r=$("#ezReset"),pd=$("#ezPreDesc");if(f)f.innerHTML=ezFormulaHTML(s);
    if(r){r.hidden=!ezDeviates(s);r.innerHTML="↺ <span>Reset to "+esc(EZ_PRESETS[base].name)+" defaults</span>";}if(pd)pd.textContent=EZ_PRESETS[base].short;
    {const pn=$("#ezPreNote"),t=EZ_UNTESTED[base]||"";if(pn){pn.textContent=t;pn.hidden=!t;}}}
  {const want=new Set(EZ_ARCH.filter(a=>s.arch[a.k]).flatMap(a=>(a.ids||[]).concat(a.idol||[])));let n=0;
    $$("#ezT0 button[data-ez]").forEach(b=>{const id=b.dataset.ez.split(",")[1],hit=id!=="all"&&want.has(id);b.classList.toggle("hit",hit);if(hit)n++;});
    const hn=$("#ezT0Hit");if(hn)hn.hidden=!n;}
  /* Idol lines the current build picks look for (same lines as the Idol rules, Easy Mode never lists them elsewhere); a chip gets the blue "Matches build" mark, the gold beam stays for the picked lines */
  {const lit=s.idol!=="none"&&(s.idol==="match"||s.hl),tx=new Set();
    if(lit)EZ_ARCH.filter(a=>s.arch[a.k]).forEach(a=>ezIdolIds(a,s).forEach(id=>tx.add(LINEN[id])));
    let all=0,more=0;
    $$("#ezIA button[data-ez^='ia,']").forEach(b=>{const id=b.dataset.ez.split(",")[1],m=!!LINEN[id]&&tx.has(LINEN[id]);b.classList.toggle("mb",m);if(m){all++;if(b.closest(".ezidmore"))more++;}});
    const sm=$("#ezIMn"),sc=$("#ezIMc"),hh=$("#ezIMh");if(sm)sm.hidden=!more;if(sc)sc.textContent=more;if(hh)hh.hidden=!all;}
  $$("#ezCtl button[data-ez]").forEach(b=>{
    const[k,v]=b.dataset.ez.split(",");
    if(k==="clear")return;
    const on=k==="pre"?ezBase(s)===v:k==="nm"?(v==="sell")===!!s.hs:k==="dr"?(v==="hide")===!!s.hr:k==="arch"?s.arch[v]:k==="keep"?s.keep[v]:k==="t0"?(v==="all"?!s.t0.length:s.t0.includes(v)):k==="isz"?(v==="all"?!s.isz.length:s.isz.includes(v)):k==="ia"?(v==="auto"?s.ia===null:v==="none"?s.ia!==null&&!s.ia.length:(s.ia===null?EZ_IDOLRARE:s.ia).includes(v)):(k==="hn"||k==="hm"||k==="hs"||k==="ga"||k==="hr"||k==="hl")?s[k]:k==="hls"?String(s.hl)===v:String(s[k])===v;
    b.setAttribute("aria-pressed",on?"true":"false");
  });
  const keep=[s.keep.core&&"Core-touched",s.keep.runes&&"Rune bases",s.ga&&"Ashen & Gnome-made"].filter(Boolean);
  $("#ezSumK").textContent=keep.length?"Always shown, above every hide and sell.":"Nothing is protected.";
  {const pb=$("#ezProt"),kc=$("#ezKeep");if(pb){pb.textContent=keep.length+"/3 Protected";pb.setAttribute("aria-pressed",keep.length===3?"true":"false");}if(kc)kc.classList.toggle("on",keep.length>0);}
  {const pv=(id,cls,text)=>{const e=$(id);if(e){e.className="ezlbl "+cls;e.textContent=text;}};
    pv("#ezPvNM",s.hn||s.hm?(s.hs?"sell":"hide"):"",s.hn&&!s.hm?"Normal Ring":"Magic Bow");
    pv("#ezPvDR",s.hr?"hide":"","Dwarven Rune");
    pv("#ezPvGH",["","hide","sell"][s.gems]||"","Gem");
    pv("#ezPvK",keep.length?"core":"dim","Core-touched Relic");}
  {const nm=$("#ezNM");if(nm)nm.classList.toggle("off",!s.hn&&!s.hm);}
  /* one sentence per element, so each is translated on its own; Uber Strict salvages the Rare runes (see easyGen) */
  const gear=s.hn&&s.hm?"Normal and Magic gear":s.hn?"Normal gear":s.hm?"Magic gear":"",out=[];
  if(gear)out.push((s.hs?"Sold: ":"Hidden: ")+gear+".");
  else if(easyGen(s).rules.some(r=>r.name.includes("gear (ilvl 10+)")))out.push("Normal gear from item level 10 and Magic gear from item level 20 are hidden.");
  const R=easyGen(s).rules;if(R.some(r=>r.type===14&&r.action===4))out.push("Weak Normal and Magic Idols are sold too.");
  if(s.hr&&!s.ex.runes)out.push("Normal and Magic Dwarven Runes are hidden.");
  if(R.some(r=>r.action===5))out.push("Weak Rares are salvaged: they give affixes for crafting, but the items are gone.");
  $("#ezSumH").innerHTML=(out.length?out:["Nothing is hidden by rarity."]).map(t=>`<span>${t}</span>`).join(" ");
}
function ezPreview(g){
  g=g||easyGen(EZ.s);ezLive(g);
  const n=g.rules.length,over=n>MAX_RULES,linked=ezLinked(),div=!!EZ.h&&!linked,act=F.rules.length;
  const sh=deadRules(g.rules).map(d=>"Rule "+(d.i+1)+" ("+g.rules[d.i].name+") "+d.why+"."); /* flagged, never removed */
  const bg=ezBadge(EZ.s,linked,!!EZ.h);
  let alerts="",msg="",btn="";
  if(over)alerts+=`<div class="ezerr" role="alert"><b>${COPY.over(n)}</b><p class="hint u-margin-6px-0-0">Nothing was applied. Your filter keeps its ${act} rule${act===1?"":"s"}.</p></div>`;
  if(div)alerts+=`<div class="ezbanner" role="alert"><b>Your filter was changed outside Quick Setup.</b><p class="hint u-margin-6px-0-8px">Quick Setup stopped controlling it, so your work is safe. Replace it with the Quick Setup rules (Ctrl+Z brings yours back) or keep it and carry on in Rule Editor.</p><div class="ezrow"><button type="button" class="btn danger" data-ezact="replace"${over?" disabled":""}>Replace with Quick Setup rules</button><button type="button" class="btn" data-ezact="keep">Keep my filter, go to Rule Editor</button></div></div>`;
  else if(linked&&ezNew&&!over)alerts+=`<div class="ezbanner" role="alert"><b>Quick Setup has newer rules than your filter.</b><p class="hint u-margin-6px-0-8px">Your filter keeps its rules until you apply the new ones. Ctrl+Z brings them back.</p><div class="ezrow"><button type="button" class="btn gold" data-ezact="replace">Apply the new rules</button></div></div>`;
  else if(linked)msg="Applied. Quick Setup controls your filter.";
  else if(ezAsk&&!over)alerts+=`<div class="ezbanner" role="alert"><b>Replace your current ${act} rule${act===1?"":"s"}?</b><p class="hint u-margin-6px-0-8px">Quick Setup builds the whole filter. Ctrl+Z brings your rules back.</p><div class="ezrow"><button type="button" class="btn gold" data-ezact="replace">Replace</button><button type="button" class="btn" data-ezact="cancel">Cancel</button></div></div>`;
  else{msg="Not applied yet.";btn=`<button type="button" class="btn gold" data-ezact="apply"${over?" disabled":""}>${li("check")}Apply to my filter</button>`;}
  const w=g.notes.concat(sh);
  const top=alerts+`<div class="ezbrow">${bg?`<span class="ezbadge${bg.custom?" custom":""}">${esc(bg.label)}</span>`:""}<span class="ezcnt${over?" bad":""}"><b>${n} / ${MAX_RULES}</b> rules</span>${msg?`<span class="hint ezmsg">${esc(msg)}</span>`:""}${btn}</div>`+
  (ezCode?`<div class="sub"><textarea id="ez-code" class="field u-width-100" readonly rows="4" aria-label="Filter code">${esc(ezCode)}</textarea></div>`:"");
  const bot=`
    <ol class="ezol">${g.rules.map(r=>`<li><span class="hint">${esc(r.on?actWord(r.action):"Off")}</span> ${esc(r.name)}</li>`).join("")||"<li class=\"hint\">No rules: everything is shown.</li>"}</ol>
  ${w.length?`<span class="lab">Warnings</span>${w.map(t=>`<p class="hint ezw">${esc(t)}</p>`).join("")}`:""}
`;
  $("#ezOut").innerHTML=top;$("#ezOut2").innerHTML=bot;
  $("#ezDetT").textContent="Preview rules"+(w.length?" · "+w.length+" note"+(w.length>1?"s":""):"");$("#ezDetS").classList.toggle("bad",over);
}
const ezRefresh=()=>{ezSync();ezPreview();};

export {ezBase,ezSync,ezPreview,ezRefresh};
