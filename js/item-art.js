/* Game look for dropped items: the item picture, the label colours and the drop beam. One place for the Start scene and the Drop Tester. */
import ICONS from "../data/item-icons.json" with {type:"json"};
/* label [frame, fill, text]. FILTER: by filter colour id, measured on game screenshots (7 = White: not seen, derived). */
const FILTER={0:["#ffcf71","#846a36","#ffe8a0"],1:["#9cf7c3","#4e8063","#e3f5b9"],2:["#a8e7ff","#7298a9","#e6efd2"],3:["#fff9ed","#84827b","#fff7ca"],4:["#fff09c","#847c4e","#fff3ab"],5:["#fa9c8d","#824e46","#fddba7"],6:["#dad7d1","#706e6c","#f3ebbf"],7:["#ffffff","#8c8c8c","#ffffff"]};
/* label without a filter colour, by rarity. M is measured, the others are derived from it. */
const RARITY={N:["#a8a8a6","#36363a","#e4e4e2"],M:["#a7b1e1","#3d426d","#bdc8ff"],R:["#d9c978","#4a4428","#ffec7d"],U:["#e0705c","#4e2626","#ff9a86"],X:["#8fd6c8","#2c4a46","#c4f5ea"]};
/* the beam the game gives a rarity on its own (loot_beam_* colours from the game files); Normal has none */
const BEAM={M:"#6f83ff",R:"#ffec7d",U:"#ff472c"};
export function artOf(it){
  const n=(it.redId&&ICONS.unique[it.redId])||ICONS.base[it.baseId];
  return n?"img/game/"+n+".webp":"";
}
/* colour: filter colour id of a highlight, or null for the rarity look */
export const lookOf=(rar,colour)=>(colour!==null&&colour!==undefined&&FILTER[colour])||RARITY[rar]||RARITY.N;
export const lookVars=(rar,colour)=>{const [b,f,t]=lookOf(rar,colour);return`--lb:${b};--lf:${f};--lt:${t}`;};
export const beamOf=rar=>BEAM[rar]||"";
/* weapons carry a sword in front of the name, shields and tomes a shield, everything else a diamond */
export const glyphOf=it=>it.kind==="weapon"?"sword":it.kind==="shield"||it.kind==="tome"?"shield":"gem";
