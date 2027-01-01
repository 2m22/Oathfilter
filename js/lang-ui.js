/* Language of the page. */
import {LANGS,LX,cleanLineText,setLangId,setDcRev} from "./filter-engine.js";
import {I18N} from "./page-state.js";
import {$,toast} from "./dom.js";
import {esc} from "./texts.js";
import {fullRender} from "./page-flow.js";
import {BUILD} from "./update-ui.js";

async function setLang(code){
  if(!LANGS.some(x=>x[0]===code))code="en";
  let d={lines:{},bases:{},reds:{}},failed=false;
  if(code!=="en"){try{const r=await fetch("lang/"+code+".json?v="+BUILD);if(!r.ok)throw new Error(r.status);d=await r.json();}catch(e){toast("Could not load that language. Showing English.",true);code="en";failed=true;}}
  setLangId(code);LX.ui=d.ui||{};LX.ui2=d.ui2||{};LX.ui3=d.ui3||{};LX.raw=d.lines||{};setDcRev(null);const ll=$("#langLbl");if(ll)ll.textContent=LX.ui.lang||"Language";LX.lines={};Object.keys(d.lines||{}).forEach(k=>{LX.lines[cleanLineText(k)]=cleanLineText(d.lines[k]);});LX.bases=d.bases||{};LX.reds=d.reds||{};
  const sel=$("#langSel");if(sel)sel.value=code;
  if(!failed)try{localStorage.setItem("oathfilter-lang",code);}catch(e){} /* a file that did not load keeps the player's choice for the next visit */
  document.documentElement.setAttribute("data-gamelang",code);document.documentElement.lang=code;
  fullRender();
  I18N.apply();
}

/* page parts of this file: called once by app.js, in the order set there */
export function initLang(){
(function langInit(){
  I18N.start();
  const sel=$("#langSel");if(!sel)return;
  sel.innerHTML=LANGS.map(x=>`<option value="${x[0]}">${esc(x[1])}</option>`).join("");
  sel.addEventListener("change",()=>setLang(sel.value));
  let c="en";try{c=localStorage.getItem("oathfilter-lang")||"en";}catch(e){}
  if(c!=="en")setTimeout(()=>setLang(c),0);
})();
}
