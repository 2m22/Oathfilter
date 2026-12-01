/* Display language for game texts (lang/<code>.json): name maps, the current language and the ground name of an item.
   Part of the filter engine (split from js/filter-engine.js, which re-exports everything as before). */
import {BASEN,LINEN,REDLAB,REDN} from "./catalog.js";
/* Display language (game texts only). Logic, export and share data keep the English names; the maps below only change what is shown. Files: lang/<code>.json, loaded when picked. */
const LANGS=[["en","English"],["bg","Български"],["cs","Čeština"],["da","Dansk"],["de","Deutsch"],["el","Ελληνικά"],["es-ES","Español (España)"],["es-419","Español (Latinoamérica)"],["fi","Suomi"],["fr","Français"],["hu","Magyar"],["id","Indonesia"],["it","Italiano"],["ja","日本語"],["ko","한국어"],["ms","Melayu"],["nb","Norsk bokmål"],["nl","Nederlands"],["pl","Polski"],["pt-BR","Português (Brasil)"],["pt-PT","Português (Portugal)"],["ro","Română"],["ru","Русский"],["sv","Svenska"],["th","ไทย"],["tr","Türkçe"],["uk","Українська"],["vi","Tiếng Việt"],["zh-Hans","简体中文"],["zh-Hant","繁體中文"]];
const LX={ui:{},ui2:{},raw:{},lines:{},bases:{},reds:{}};let DC_REV=null;let LANG="en";
const dl=t=>LX.lines[t]||t;
const BASED=new Proxy(BASEN,{get:(o,k)=>typeof k==="string"?(LX.bases[k]||o[k]):o[k]});
const REDD=new Proxy(REDN,{get:(o,k)=>typeof k==="string"?(LX.reds[k]||REDLAB[k]||o[k]):o[k]});
const LINED=new Proxy(LINEN,{get:(o,k)=>typeof k==="string"&&o[k]!==undefined?dl(o[k]):o[k]});
/* item name on the ground: unique/base part in the chosen language, a rare's random prefix stays English */
function dItemName(it){
  if(LANG==="en"||!it)return it&&it.name;
  if(it.rar==="U"&&it.redId&&LX.reds[it.redId])return LX.reds[it.redId];
  const bn=it.baseId&&BASEN[it.baseId],lb=it.baseId&&LX.bases[it.baseId];
  if(bn&&lb&&it.name.endsWith(bn))return it.name.slice(0,it.name.length-bn.length)+lb;
  return it.name;
}
function setLangId(v){LANG=v;return v;}
function setDcRev(v){DC_REV=v;return v;}

export {LANGS,LX,DC_REV,LANG,dl,BASED,REDD,LINED,dItemName,setLangId,setDcRev};
