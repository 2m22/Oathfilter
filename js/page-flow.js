/* What happens after a change: redraw the parts that show it, then save. Also the switch between the pages. */
import {mountLoot} from "./loot-ui.js";
import {EZ,F,uid,setF,bumpRev,ezHashF,ezLinked,ezSave} from "./filter-engine.js";
import {fixOldIds} from "./patch-check.js";
import {tx,S,wsUi,inWs,V,ui} from "./page-state.js";
import {li,$,toast} from "./dom.js";
import {esc} from "./texts.js";
import {ALL_GEAR,summary} from "./rule-text.js";
import {dtOpen,openDropTest,renderDrops} from "./drop-test-ui.js";
import {hero,resumable} from "./start-ui.js";
import {renderRows,chkBadge} from "./rule-list-ui.js";
import {renderAdvExport,renderOut} from "./export-ui.js";
import {renderEditor,syncEditor} from "./rule-edit-ui.js";
import {H,undo,save} from "./history.js";
import {presetShow} from "./preset-ui.js";
import {renderMD} from "./modules-page-ui.js";
import {dcShowRule} from "./item-check-ui.js";
import {ezRefresh} from "./easy-view-ui.js";

function setView(v){if(v==="test"){openDropTest();return;}if(v!=="modules"&&inWs()){wsUi.leave();$("#mdPage").hidden=false;renderEditor();}V.view=v;
  if(v==="edit"&&dtOpen()){renderDrops();}if(v==="io"){renderOut();}if(v==="edit"&&EZ.m==="easy"){ezRefresh();}}
function renderHead(){presetShow();if(typeof hero!=="undefined"&&hero&&hero.resume)hero.resume(resumable?F.rules.length:0);chkBadge();renderAdvExport();if(typeof renderMD==="function")renderMD();ui.count=F.rules.length;}

/* ---- orchestration ---- */
/* a filter from before patch 132 names affixes the game no longer knows: swap them on opening, and say so */
function fixOldFilter(){
  const linked=ezLinked(),n=fixOldIds(F.rules); /* a Quick Setup filter stays linked */
  if(!n)return;
  if(linked){EZ.h=ezHashF(F);ezSave();}
  setTimeout(toast,3700,"Old affixes updated, so the game knows them again. Rules changed: "+n+"."); /* after the other message, not over it */
}
function setFilter(f){if(hero)hero.collapse();setF(f);S.open=false;S.pal=null;S.shut.clear();F.rules.forEach(r=>{r.id=uid();if(!r.extra)r.extra=[];if(!r.m)r.m=[];});fixOldFilter();S.cur=F.rules[0]?F.rules[0].id:null;fullRender();}
/* Loot view: a third way to edit the same rules (js/loot-ui.js). Drawn after save(), so its Undo button knows the history. */
let lootUi=null;
function lootDraw(){if(EZ.m!=="loot")return;
  if(!lootUi)lootUi=mountLoot($("#lootBox"),{rules:()=>F.rules,canUndo:()=>H.length>1,undo:()=>undo(),openRule:id=>dcShowRule(id),tx:(a,b)=>tx(a,b),esc,li,toast,summary,
    changed:()=>{F.preset="-1";if(!F.rules.some(r=>r.id===S.cur))S.cur=F.rules[0]?F.rules[0].id:null;fullRender();}});
  lootUi.draw();}
function fullRender(){wakeFresh();bumpRev();renderHead();renderRows();renderEditor();if(dtOpen())renderDrops();if(V.view==="io")renderOut();if(V.view==="edit"&&EZ.m==="easy")ezRefresh();save();lootDraw();if(window.shSync)window.shSync();}
/* a new rule has no condition yet and would catch every item, so it starts switched off and goes on with its first condition. Sell rules wait for the user's own switch, which asks first. */
function wakeFresh(){if(!S.fresh)return;const r=F.rules.find(x=>x.id===S.fresh);if(!r||r.on){S.fresh=null;return;}if(summary(r)===ALL_GEAR||S.freshOff)return;S.fresh=null;if(r.action===4||r.action===5)return;r.on=1;const c=$("#f-on");if(c&&S.cur===r.id)c.checked=true;}
function touch(){if(inWs()){wsUi.changed();syncEditor();return;}wakeFresh();bumpRev();F.preset="-1";renderHead();renderRows();syncEditor();if(dtOpen())renderDrops();if(V.view==="io")renderOut();if(V.view==="edit"&&EZ.m==="easy")ezRefresh();save();lootDraw();if(window.shSync)window.shSync();}

export {setView,setFilter,fixOldFilter,lootDraw,fullRender,touch};
