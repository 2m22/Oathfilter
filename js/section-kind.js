/* Which section a rule belongs to (uniques, idols, gear, bases, runes, ashen, hide). Pure logic, shared by the rule list (ergo.js) and the Easy Mode colour choice (easy-gen.js). */
import {isGaRule} from "./presets.js";
import {mlist,mval} from "./rule-format.js";
const isHlAct=a=>a===2||a===3;
export function sectionKind(r){
  if(isGaRule(r))return "ashen";
  if(r.type===14)return r.action===0||r.action===4||r.action===5?"hide":"idols"; /* Easy Mode puts every Hide at the end (03.12.2026), so an Idol hide belongs to "Hide & sell" */
  if(r.type===33)return "runes";
  if(r.action===0||r.action===4||r.action===5)return "hide";
  if(mlist(r,"rn").length||mval(r,"r"))return "uniques";
  if(isHlAct(r.action)&&(r.line||r.quality||r.count||mlist(r,"a").length||(mval(r,"t")&&mval(r,"t")!=="6")||mval(r,"n")))return "gear";
  return "bases";
}
