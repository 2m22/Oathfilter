/* Loot view, the logic without DOM: an item type's affixes are sorted into lanes (Beam, Highlight, Show) and every lane is one normal filter rule.
   Nothing extra is stored: a rule is a lane because of what it says (item type, rarity, action, named affixes with at most a tier), so it survives reload, share links and codes from the game.
   Rules the user wrote are never deleted here. Only rules this view named itself (LOOT_NAME) are removed when they become empty; others are switched off. */
import {affixPool} from "./affix-pool.js";
import {LINEN} from "./catalog.js";
import {MAXL,MAX_RULES} from "./config.js";
import {CLR,T,mlist,mset,msetList,mval,nameOf,newRule,uid} from "./rule-format.js";
export const LOOT_NAME="Loot: ";
/* key, label, action, colour, tier of a new lane */
export const LANES=[["beam","Beam",3,4,"1"],["hl","Highlight",2,1,"2"],["show","Show",1,0,""]];
export const LOOT_CATS=[["Jewellery",[11,12,10]],["Armour",[6,8,7,5,34,9]],["Weapons",T.type.map(x=>x[0]).filter(t=>t>=18&&t<=32)],["Special",[13,33,17,14,4,16]]];
const hides=a=>a===0||a===4||a===5;
/* no affixes to sort (gems, Rune bases) / types where rarity is left open */
export const plainType=t=>t===4||t===17;
const anyRarity=t=>plainType(t)||[13,14,16,33].includes(t);
/* Core-touched and Truesworn are only coloured, their affixes are not sorted */
export const colourType=t=>t===13||t===16;
const bare=(r,t)=>!!r.on&&r.type===t&&!r.level&&!r.line&&!r.quality&&!r.count&&!(r.extra||[]).length;
const lane=k=>LANES.find(l=>l[0]===k);
const isLane=(r,t,k)=>bare(r,t)&&r.rarity===(anyRarity(t)?0:4)&&r.action===lane(k)[2]&&mlist(r,"a").length>0&&r.m.every(x=>x[0]==="a"||x[0]==="t");
/* rest = everything of the type that no lane took, low = normal and magic */
const isRest=(r,t,k)=>bare(r,t)&&!r.m.length&&r.rarity===(k==="low"?3:anyRarity(t)?0:4)&&!(k==="low"&&anyRarity(t));
export const laneRule=(rules,t,k)=>rules.find(r=>isLane(r,t,k))||null;
export const restRule=(rules,t,k)=>rules.find(r=>isRest(r,t,k))||null;
export const lootCount=(rules,t)=>LANES.filter(l=>laneRule(rules,t,l[0])).length+["rest","low"].filter(k=>restRule(rules,t,k)).length;
/* can the two item types catch the same item? Unknown pairs count as yes. */
const PARTS={1:[18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],2:[5,6,7,8],3:[10,11,12],9:[34]};
const ALONE=new Set([14,17,33]),FLAG=new Set([0,4,13,15,16]);
function meets(a,b){
  if(a===b)return true;
  if(ALONE.has(a)||ALONE.has(b))return false;
  if(FLAG.has(a)||FLAG.has(b))return true;
  return (PARTS[a]||[]).includes(b)||(PARTS[b]||[]).includes(a);
}
/* first match wins, so the better treatment goes higher: Beam on top, Highlight below the last beam and above every Show, Show right above the first hide; all above the "everything else" rule of the type */
function slot(rules,t,k,act){
  if(k==="beam")return 0;
  const lit=k==="hl"||act>1,shows=r=>lit&&r.action===1&&!(k!=="hl"&&r.type===t&&LANES.some(l=>isLane(r,t,l[0])));
  const cut=rules.findIndex(r=>r.on&&meets(r.type,t)&&(hides(r.action)||shows(r)||(k!=="rest"&&k!=="low"&&isRest(r,t,"rest")))),end=cut<0?rules.length:cut;
  if(k!=="hl")return end;
  let at=0;for(let i=0;i<end;i++)if(rules[i].on&&rules[i].action===3&&meets(rules[i].type,t))at=i+1;
  return at;
}
const add=(rules,t,k,o,label)=>{const r=newRule(Object.assign({type:t,name:LOOT_NAME+nameOf("type",t)+", "+label},o));r.id=uid();return r;};
/* returns true when a rule of the user was switched off instead of removed */
function retire(rules,r){if((r.name||"").startsWith(LOOT_NAME)){rules.splice(rules.indexOf(r),1);return false;}r.on=0;return true;}
const sameLine=(a,b)=>a===b||(!!LINEN[a]&&LINEN[a]===LINEN[b]);
/* the rules change in place. Result: "" done, "full" the lane has no room, "limit" the filter has no room, "off" done and a rule of the user was switched off */
export function putAffix(rules,t,id,to,colour){
  const from=LANES.map(l=>laneRule(rules,t,l[0])).filter(r=>r&&mlist(r,"a").some(x=>sameLine(x,id))),goal=to?laneRule(rules,t,to):null;
  if(goal&&from.length===1&&from[0]===goal)return "";
  if(goal&&mlist(goal,"a").length>=MAXL.a)return "full";
  const frees=from.some(r=>mlist(r,"a").length===1&&(r.name||"").startsWith(LOOT_NAME));
  if(to&&!goal&&rules.length>=MAX_RULES&&!frees)return "limit";
  let off=false;
  from.forEach(r=>{if(r===goal)return;const left=mlist(r,"a").filter(x=>!sameLine(x,id));if(left.length)msetList(r,"a",left);else off=retire(rules,r)||off;});
  if(goal)msetList(goal,"a",mlist(goal,"a").concat(id));
  else if(to){const l=lane(to),r=add(rules,t,to,{rarity:anyRarity(t)?0:4,action:l[2],colour:colour??l[3]},l[1]);msetList(r,"a",[id]);if(l[4]&&t!==33)mset(r,"t",l[4]);rules.splice(slot(rules,t,to),0,r);}
  return off?"off":"";
}
export function setLaneTier(rules,t,k,v){const r=laneRule(rules,t,k);if(r)mset(r,"t",v);}
/* k: a row (beam, hl, show) or "rest" / "low" */
export function setColour(rules,t,k,c){const r=lane(k)?laneRule(rules,t,k):restRule(rules,t,k);if(r)r.colour=+c;}
/* act: "" = no rule of its own, the general rules of the filter decide */
export function setRest(rules,t,k,act,colour){
  const old=restRule(rules,t,k);
  if(old&&act!==""&&old.action===+act)return "";
  if(!old&&act==="")return "";
  if(act!==""&&rules.length>=MAX_RULES&&!(old&&(old.name||"").startsWith(LOOT_NAME)))return "limit";
  const off=old?retire(rules,old):false;
  if(act!==""){const r=add(rules,t,k,{rarity:k==="low"?3:anyRarity(t)?0:4,action:+act,colour:colour??(old?old.colour:CLR.pick)},k==="low"?"normal and magic":plainType(t)?"all":"the others");
    /* a plain type, or a colour for Core-touched / Truesworn, has to win over every other rule */
    rules.splice((plainType(t)&&!hides(+act))||(colourType(t)&&+act>1)?0:slot(rules,t,k,+act),0,r);}
  return off?"off":"";
}
/* test Dwarven Runes: affixes from the game files, tiers by their weights at item level 84 (T3 120, T4 400, T5 1000). How often each rarity drops is a guess. */
export function testRunes(n){
  const P=affixPool(33),out=[];
  for(let i=0;i<n;i++){
    const x=Math.random(),rar=x<.3?"N":x<.8?"M":"R",mods=[];
    for(let k=0;k<({N:0,M:1,R:2})[rar];k++){const l=P.filter(y=>!k||y.pre!==mods[0].pre),a=l[Math.floor(Math.random()*l.length)],w=Math.random()*1520;
      mods.push({id:a.id,pre:a.pre,lineLabel:a.text,group:"",tier:w<120?3:w<520?4:5,tiers:5,lines:[]});}
    out.push({kind:"rune",baseId:"dwarven_rune",sub:"",name:{N:"",M:"Magic ",R:"Rare "}[rar]+"Dwarven Rune",rar,lvl:84,mods,sock:0,grade:0,req:1,def:0});
  }
  return out;
}
