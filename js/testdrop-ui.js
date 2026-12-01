/* "Test a drop" drawer above the rule list: pick type, base, rarity, item level and lines, see which rule catches it first. */
import {BASED,BASES,COPY,F,REDD,T} from "./filter-engine.js";
import {linesForBase,redsForBase,testDrop,testItem} from "./ergo.js";

const SUB={bow:"Bows",claw:"Claws",dagger:"Daggers",dual:"Dual blades",fist:"Fists",sword2h:"2H swords",axe2h:"2H axes",mace2h:"2H maces",macesh:"Mace & shield",axe1h:"1H axes",mace1h:"1H maces",sword1h:"1H swords",scythe:"Scythes",staff:"Staves",wand:"Wands"};
const KIND={helm:"Helms",chest:"Body armour",gloves:"Gloves",boots:"Boots",shield:"Shields",tome:"Foci",quiver:"Quivers",ring:"Rings",amulet:"Amulets",belt:"Belts",idol:"Idols",rune:"Dwarven Runes"};
const keyOf=b=>b.kind==="weapon"?"weapon:"+b.sub:b.kind;
const labelOf=k=>k.startsWith("weapon:")?SUB[k.slice(7)]||k.slice(7):KIND[k]||k;
const RARS=[["N","Normal"],["M","Magic"],["R","Rare"],["U","Unique / Red"]];
const WORD=["hides it","shows it","highlights it","highlights it with a beam","sells it","salvages it (not confirmed)"];

export function mountTestDrop(host,{esc,li,onShow}){
  const cats=new Map();
  BASES.forEach(b=>{const k=keyOf(b);if(!cats.has(k))cats.set(k,[]);cats.get(k).push(b);});
  cats.forEach(l=>l.sort((a,b)=>(a.variant?1:0)-(b.variant?1:0)||a.lvl-b.lvl||a.name.localeCompare(b.name)));
  const order=[...cats.keys()].sort((a,b)=>labelOf(a).localeCompare(labelOf(b)));
  const first=cats.has("ring")?"ring":order[0];
  const st={cat:first,base:cats.get(first)[0].id,rar:"R",lvl:84,lines:[],red:"",sockets:0,truesworn:false,core:false,runebase:false};
  const opt=(v,t,sel)=>`<option value="${esc(String(v))}" ${String(v)===String(sel)?"selected":""}>${esc(t)}</option>`;
  const field=(id,label,inner)=>`<div class="tdf"><label class="lab" for="${id}">${label}</label>${inner}</div>`;
  const select=(id,key,options,extra="")=>`<div class="selwrap"><select id="${id}" data-td="${key}" ${extra}>${options}</select></div>`;
  const maxLines=()=>st.rar==="R"?6:st.rar==="M"?2:0;

  function controls(){
    const reds=redsForBase(st.base);
    const rars=RARS.filter(r=>r[0]!=="U"||reds.length);
    if(!rars.some(r=>r[0]===st.rar))st.rar="R";
    const avail=linesForBase(st.base).sort((a,b)=>a.label.localeCompare(b.label));
    st.lines=st.lines.filter(l=>avail.some(a=>a.id===l.id)).slice(0,maxLines());
    const rows=st.lines.map((l,n)=>{const a=avail.find(x=>x.id===l.id);if(l.tier>a.tiers)l.tier=a.tiers;
      return `<div class="tdline"><div class="selwrap tdl"><select data-tdline="${n}" aria-label="Affix ${n+1}">${avail.map(x=>opt(x.id,x.label+" ("+(x.pre===1?"prefix":"suffix")+")",l.id)).join("")}</select></div><div class="selwrap tdt"><select data-tdtier="${n}" aria-label="Tier of affix ${n+1}">${Array.from({length:a.tiers},(_,k)=>opt(k+1,"T"+(k+1),l.tier)).join("")}</select></div><button type="button" class="btn tdx" data-tddel="${n}" aria-label="Remove affix ${n+1}">${li("x")}</button></div>`;}).join("");
    const chk=(k,t)=>`<label class="tdchk"><input type="checkbox" data-td="${k}" ${st[k]?"checked":""}> ${t}</label>`;
    return `<div class="tdgrid">${field("td-cat","Item type",select("td-cat","cat",order.map(k=>opt(k,labelOf(k),st.cat)).join("")))}
      ${field("td-base","Base",select("td-base","base",cats.get(st.cat).map(b=>opt(b.id,BASED[b.id]||b.name,st.base)).join("")))}
      ${field("td-rar","Rarity",select("td-rar","rar",rars.map(r=>opt(r[0],r[1],st.rar)).join("")))}
      ${field("td-lvl","Item level",`<input id="td-lvl" class="field" type="number" min="1" max="100" data-td="lvl" value="${st.lvl}">`)}</div>
      ${st.rar==="U"?`<div class="tdgrid">${field("td-red","Unique",select("td-red","red",reds.map(r=>opt(r.id,REDD[r.id]||r.name,st.red)).join("")))}</div>`:""}
      ${maxLines()?`<div class="tdlines"><span class="lab">Affixes</span>${rows}<button type="button" class="btn" data-tdadd="1" ${st.lines.length>=maxLines()?"disabled":""}>${li("plus")}Add affix</button></div>`:""}
      <div class="tdflags">${chk("core","Core-touched")}${chk("truesworn","Truesworn")}${st.rar==="N"?chk("runebase","Rune base"):""}<label class="tdchk">Sockets <select data-td="sockets">${[0,1,2,3,4,5,6].map(v=>opt(v,String(v),st.sockets)).join("")}</select></label></div>`;
  }
  const ruleName=i=>{const n=(F.rules[i].name||"").trim();return "Rule #"+(i+1)+(n?" “"+n+"”":"");};
  function warnings(it){
    const w=[],avail=linesForBase(st.base);
    const pre=it.mods.filter(m=>m.pre===1).length,suf=it.mods.length-pre,cap=st.rar==="M"?1:3;
    if(pre>cap||suf>cap)w.push("This item cannot drop like this: at most "+cap+" prefix and "+cap+" suffix affixes.");
    if(new Set(it.mods.map(m=>m.group)).size<it.mods.length)w.push("This item cannot drop like this: the same affix group is picked twice.");
    it.mods.forEach(m=>{const a=avail.find(x=>x.id===m.id),min=a&&a.minLevel(m.tier);if(min>it.lvl)w.push(m.lineLabel+" T"+m.tier+" needs item level "+min+".");});
    return w;
  }
  function result(){
    const it=testItem(st),res=testDrop(F.rules,it),warn=warnings(it);
    const jump=i=>`<button type="button" class="btn tdgo" data-tdshow="${F.rules[i].id}">Show rule</button>`;
    let main;
    if(res.i>=0){
      const r=F.rules[res.i];
      main=`<div class="tdhit" data-v="${res.v}"><span><b>${esc(ruleName(res.i))}</b> ${res.guard?"matches, but the game never hides this item, so it is shown":WORD[r.action]||"matches"}.</span>${jump(res.i)}</div>`;
    }else{
      main=`<div class="tdhit none"><span><b>No rule matches.</b> The game shows the item as normal.</span></div>`
        +(res.near.length?`<p class="hint tdnh">Closest rules and what does not fit:</p><ul class="tdnear">${res.near.map(n=>`<li><button type="button" class="linkbtn" data-tdshow="${F.rules[n.i].id}">${esc(ruleName(n.i))}</button><span>${esc(n.misses.join(", "))}</span></li>`).join("")}</ul>`:`<p class="hint tdnh">${F.rules.length?"All rules are switched off.":"The filter has no rules."}</p>`);
    }
    const off=res.offAbove.length?`<p class="hint">Switched off, but would match first: ${res.offAbove.map(i=>`<button type="button" class="linkbtn" data-tdshow="${F.rules[i].id}">#${i+1}</button>`).join(", ")}</p>`:"";
    return main+off+warn.map(w=>`<p class="hint tdwarn">${esc(w)}</p>`).join("")+`<p class="hint">Required level is estimated from the item level. Unsworn, base grade and runes cannot be set here. Check the result in the game.</p>`;
  }
  host.innerHTML=`<div class="tdctl"></div><div class="tdres" role="status" aria-live="polite"></div>`;
  const ctl=host.querySelector(".tdctl"),out=host.querySelector(".tdres");
  const drawer=host.closest("details");
  drawer.querySelector(":scope>summary").insertAdjacentHTML("beforeend",li("chevron-right","fold-chev"));
  const showResult=()=>{out.innerHTML=result();};
  function render(){
    const a=document.activeElement,sel=a&&host.contains(a)?["data-td","data-tdline","data-tdtier"].map(k=>a.hasAttribute(k)?`[${k}="${a.getAttribute(k)}"]`:"").join(""):"";
    ctl.innerHTML=controls();showResult();
    if(sel){const n=ctl.querySelector(sel);if(n)n.focus({preventScroll:true});}
  }
  host.addEventListener("change",e=>{
    const t=e.target,d=t.dataset;
    if(d.tdline!==undefined)st.lines[+d.tdline].id=t.value;
    else if(d.tdtier!==undefined)st.lines[+d.tdtier].tier=+t.value;
    else if(d.td){
      st[d.td]=t.type==="checkbox"?t.checked:d.td==="lvl"||d.td==="sockets"?+t.value||0:t.value;
      if(d.td==="cat")st.base=cats.get(st.cat)[0].id;
      if(d.td==="lvl")st.lvl=Math.max(1,Math.min(100,st.lvl||1));
    }else return;
    render();
  });
  host.addEventListener("input",e=>{if(e.target.dataset.td==="lvl"&&+e.target.value>0){st.lvl=Math.min(100,+e.target.value);showResult();}});
  host.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;const d=b.dataset;
    if(d.tdadd){const used=new Set(st.lines.map(l=>l.id)),a=linesForBase(st.base).sort((x,y)=>x.label.localeCompare(y.label)).find(x=>!used.has(x.id));if(a&&st.lines.length<maxLines()){st.lines.push({id:a.id,tier:1});render();}}
    else if(d.tddel!==undefined){st.lines.splice(+d.tddel,1);render();}
    else if(d.tdshow)onShow(d.tdshow);
  });
  drawer.addEventListener("toggle",()=>{if(drawer.open)render();});
  return{refresh(){if(drawer.open)showResult();},render(){if(drawer.open)render();}};
}
