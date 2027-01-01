/* A rule as it looks on the ground: example item, label, beam. Returns HTML text, no page access. */
import {BASE_BY_ID,baseInType,lineFit,BASED,BASES,REDD,UNIQUES,colOf,mlist,mval} from "./filter-engine.js";
import {artOf,glyphOf,lookVars} from "./item-art.js";
import {esc} from "./texts.js";
import {isHl,isGone} from "./rule-text.js";

/* the example item a rule is drawn with (rows, ground preview, hover card): taken from the rule's reds, bases or item type, and steady for the same conditions */
const SAMPLES=new Map();
function sampleItem(r){
  const rn=mlist(r,"rn"),bs=mlist(r,"b"),red=mval(r,"r")==="1"||r.rarity===5;
  const key=[r.type,r.rarity,r.colour,r.action,r.level,rn[0],bs[0],red].join();
  let it=SAMPLES.get(key);
  if(!it){
    let h=0;for(const ch of key)h=(h*31+ch.charCodeAt(0))>>>0;
    const pick=l=>l.length?l[h%l.length]:null,has=i=>artOf({baseId:i});
    const u=rn.length?UNIQUES.find(x=>x.id===rn[0]):red?pick(UNIQUES.filter(x=>artOf({redId:x.id,baseId:x.base})&&baseInType(r.type,x.base))):null;
    let b=u?BASE_BY_ID[u.base]:BASE_BY_ID[bs.find(has)||bs[0]];
    if(!b){
      const t=r.type,good=f=>pick(BASES.filter(x=>!x.variant&&has(x.id)&&f(x)));
      if(t===33)b=BASE_BY_ID.dwarven_rune;
      else if(t===13)b=pick(BASES.filter(x=>x.variant==="ct"&&has(x.id)))||good(x=>x.kind==="ring");
      else if(t===17)b=null;
      else if(t===4||t===16)b=good(x=>x.kind==="chest"||x.kind==="helm");
      else if(!lineFit(t)){const k=["helm","ring","boots","chest","gloves","weapon","amulet","belt"][h%8];b=good(x=>x.kind===k);}
      else b=good(x=>baseInType(t,x.id));
    }
    it={redId:u?u.id:undefined,baseId:b?b.id:undefined,kind:b?b.kind:"",rar:u?"U":[null,"N","M","M","R","R"][r.rarity]||"R",gem:r.type===17};
    SAMPLES.set(key,it);
  }
  return it;
}
function sampleName(r){const it=sampleItem(r);if(it.redId)return REDD[it.redId]||it.redId;if(it.baseId)return BASED[it.baseId]||it.baseId;return it.gem?"Skill Gem":"Iron Visage";}
/* the label as the game draws it: filter colour for a highlight, else the rarity look (js/item-art.js) */
const lootLabel=r=>`<span class="rgl glbl g-${glyphOf(sampleItem(r))}" style="${lookVars(sampleItem(r).rar,isHl(r.action)?r.colour:null)}" data-noi18n>${esc(sampleName(r))}</span>`;
/* beam and label on the ground (no item picture in the Rule Editor, Mathies 01.01.2027) */
const lootHTML=r=>`${r.action===3?`<i class="rgbeam" style="--c:${colOf(r.colour)[2]}"></i>`:""}${lootLabel(r)}`;
function labelHTML(r){
  if(r.action===0)return`<span class="hint"><i>Hidden: no label on the ground</i></span>`;
  if(r.action===4)return`<span class="hint"><i>Sold: no label on the ground</i></span>`;
  if(r.action===5)return`<span class="hint"><i>Salvage: no label on the ground (not confirmed)</i></span>`;
  return `<span class="rg big">${lootHTML(r)}</span>`;
}
/* the rule's drop as it looks on the ground, for its row */
function groundHTML(r){return `<span class="rg${isGone(r)?" gone":""}" aria-hidden="true">${lootHTML(r)}</span>`;}

export {lootHTML,labelHTML,groundHTML};
