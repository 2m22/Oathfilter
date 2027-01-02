/* Single item check: read a drop screenshot or build an item, then show which rule decides. */
import {stats} from "./stats.js";
import {testDrop} from "./ergo.js";
import {fromBuild,fromShot,resultHtml,specFromShot} from "./item-result.js";
import {EZ,F,ezLinked,simRules} from "./filter-engine.js";
import {dcParse,dcCheck,DC_DET} from "./drop-check.js";
import {DC,dcTextOf,dcOcrLang,dcLoad,dcPrep} from "./drop-ocr.js";
import {S,V} from "./page-state.js";
import {$,$$} from "./dom.js";
import {esc} from "./texts.js";
import {summary,actWord} from "./rule-text.js";
import {dtOpen,openDropTest,dtModal} from "./drop-test-ui.js";
import {setView} from "./page-flow.js";
import {tdUi} from "./start-ui.js";
import {renderRows,revealRule} from "./rule-list-ui.js";
import {renderEditor} from "./rule-edit-ui.js";
import {ezMode} from "./easy-ui.js";

/* ---- check one item: two inputs (item builder, screenshot / tooltip text), one result view (js/item-result.js) ---- */
let icWay="build",icHtml="";
function icPut(h){const b=$("#icRes");if(b&&h!==icHtml){icHtml=h;b.innerHTML=h;}}
function icRender(){
  if(!tdUi)return;
  const easy=$("#icEasy");if(easy)easy.hidden=!(EZ.m==="easy"&&!ezLinked());
  const text=($("#dcTxt").value||"").trim(),carry=$("#dcToBuild");let d=null;
  if(text){try{d=dcParse(text);}catch(e){}}
  if(carry)carry.disabled=!specFromShot(d);
  if(icWay==="shot"&&!text){icPut('<p class="hint">Add a screenshot or tooltip text to see the result.</p>');return;}
  const sr=simRules(),rules=sr.rules;
  if(!rules.length){icPut('<p class="dcnote">Your filter has no rules yet. Add rules in the Editor first.</p>');return;}
  try{
    let m;
    if(icWay==="build"){const c=tdUi.current();m=fromBuild(testDrop(rules,c.item),c.warnings);}
    else m=fromShot(dcCheck(d,rules),rules,DC_DET(d));
    icPut(resultHtml(m,{rules,esc,actWord,summary}));
    if(sr.easy&&!ezLinked())$$("#icRes [data-icshow]").forEach(b=>{b.disabled=true;}); /* preview rules are not in the Rule Editor yet */
  }catch(e){icPut('<p class="dcwarn">The text could not be checked.</p>');}
}
function icShowWay(w){
  icWay=w==="shot"?"shot":"build";
  $$("#icWays button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.icway===icWay?"true":"false"));
  $("#icBuild").hidden=icWay!=="build";$("#icShot").hidden=icWay!=="shot";
  $("#icCarry").hidden=true;icRender();
}
const icRefresh=()=>{if(dtOpen())icRender();};
const icOpen=()=>{if(tdUi){tdUi.render();icRender();}};
function icCarryOver(){
  let s=null;try{s=specFromShot(dcParse(($("#dcTxt").value||"").trim()));}catch(e){}
  if(!s||!tdUi||!tdUi.load(s.spec))return;
  icShowWay("build");
  const n=$("#icCarry");n.innerHTML=s.missed.length?`<span>Taken from the screenshot. Please check these, they were left out or filled with a default:</span> ${s.missed.map(x=>`<span class="dcchip">${esc(x)}</span>`).join(" ")}`:"<span>Taken from the screenshot. Please check the values.</span>";n.hidden=false;
  const f=$("#tdHost select");if(f)f.focus({preventScroll:true});
}
function dcRun(){icRender();}
function dcShowRule(id,flash="flash"){
  if(!F.rules.some(r=>r.id===id))return;
  if(window.dtModal)dtModal(false);
  V.filter="all";V.q="";V.act=false;const q=$("#rq");if(q)q.value="";S.cur=id;S.open=true;revealRule(id);
  ezMode("adv");setView("edit");renderRows();renderEditor();
  requestAnimationFrame(()=>{const el=document.querySelector('.rc[data-rid="'+id+'"]');if(!el)return;
    el.scrollIntoView({block:"center",behavior:(window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches)?"auto":"smooth"});
    el.classList.remove(flash);void el.offsetWidth;el.classList.add(flash);setTimeout(()=>el.classList.remove(flash),1800);});
}
const dcStatus=(m,bad)=>{const e=$("#dcSt");if(e){e.textContent=m;e.style.color=bad?"var(--hide-fg)":"";}};
const dcProg=v=>{const p=$("#dcPg");if(!p)return;p.hidden=v===null;if(v!==null)p.value=v;};
async function dcFile(file){
  if(!file||!/^image\/(?!svg)/.test(file.type||"")){dcStatus("That file is not an image.",true);return;}
  if(file.size>15*1048576){dcStatus("The image is larger than 15 MB.",true);return;}
  const job=++DC.job;DC.busy=true;DC.file=file;icShowWay("shot");stats.area("shot");
  const pv=$("#dcPv");if(pv){try{if(pv.dataset.u)URL.revokeObjectURL(pv.dataset.u);pv.dataset.u=URL.createObjectURL(file);pv.src=pv.dataset.u;pv.hidden=false;}catch(e){}}
  dcStatus("Downloading the text reader from a CDN… (first time only, about 10 MB). Drop screenshots are processed locally in your browser and are only sent if you choose to attach one to the feedback form.");dcProg(0);
  try{
    await dcLoad();
    if(job!==DC.job)return;
    dcStatus("Preparing the image…");const blob=await dcPrep(file);
    const r=await Tesseract.recognize(blob,dcOcrLang(),{logger:m=>{if(job!==DC.job)return;if(m.status==="recognizing text"){dcProg(m.progress);dcStatus("Reading the text… "+Math.round(m.progress*100)+"%");}else if(/loading|initializ/i.test(m.status||"")){dcStatus("Loading the text reader…");}}});
    if(job!==DC.job)return;
    $("#dcTxt").value=dcTextOf(r.data).replace(/[ \t]*\t[ \t]*/g," \u2502 ").trim(); /* show the column split as │ */dcProg(null);
    dcStatus($("#dcTxt").value?"Done. Fix the text below if a word was misread, then press Check text.":"No text found in this image. Try a sharper screenshot of the tooltip.",!$("#dcTxt").value);
    dcRun();
  }catch(e){
    if(job!==DC.job)return;dcProg(null);
    dcStatus("The text reader could not be loaded. Check your connection, or type or paste the tooltip text below.",true);
  }finally{if(job===DC.job)DC.busy=false;}
}

/* page parts of this file: called once by app.js, in the order set there */
export function initItemCheck(){
(function dcInit(){
  const z=$("#dcZone");if(!z)return;
  const pick=files=>{const f=[...files||[]].find(x=>/^image\//.test(x.type));if(f)dcFile(f);else if(files&&files.length)dcStatus("That file is not an image.",true);};
  $("#dcFile").onchange=e=>{pick(e.target.files);e.target.value="";};
  $("#dcPick").onclick=()=>$("#dcFile").click();
  ["dragenter","dragover"].forEach(ev=>z.addEventListener(ev,e=>{e.preventDefault();z.classList.add("over");}));
  ["dragleave","drop"].forEach(ev=>z.addEventListener(ev,e=>{e.preventDefault();z.classList.remove("over");}));
  z.addEventListener("drop",e=>pick(e.dataTransfer&&e.dataTransfer.files));
  z.addEventListener("click",e=>{if(!e.target.closest("button,input"))$("#dcFile").click();});
  z.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();$("#dcFile").click();}});
  document.addEventListener("paste",e=>{
    const cd=e.clipboardData;if(!cd)return;
    const f=[...(cd.files||[])].find(x=>/^image\//.test(x.type))||[...(cd.items||[])].map(i=>i.kind==="file"&&/^image\//.test(i.type)?i.getAsFile():null).find(Boolean);
    if(!f)return;
    e.preventDefault();if(!dtOpen())openDropTest("#itemCheck");dcFile(f);
  });
  $("#dcCheck").onclick=dcRun;
  let tm=0;$("#dcTxt").addEventListener("input",()=>{clearTimeout(tm);tm=setTimeout(dcRun,450);});
  $("#dcClear").onclick=()=>{DC.job++;DC.file=null;$("#dcTxt").value="";icRender();dcProg(null);dcStatus("");const pv=$("#dcPv");if(pv){pv.hidden=true;pv.removeAttribute("src");}};
  $("#dcToBuild").onclick=icCarryOver;
  $("#icWays").addEventListener("click",e=>{const b=e.target.closest("[data-icway]");if(b)icShowWay(b.dataset.icway);});
  $("#icRes").addEventListener("click",e=>{const b=e.target.closest("[data-icshow]");if(b){const r=F.rules.find(x=>String(x.id)===b.dataset.icshow);if(r)dcShowRule(r.id);}});
  $("#tdOpen").onclick=()=>{icShowWay("build");openDropTest("#itemCheck");const f=$("#tdHost select");if(f)f.focus({preventScroll:true});};
  window.dcParse=dcParse;window.dcCheck=dcCheck;window.dcRun=()=>icShowWay("shot");
})();
}

export {icRender,icShowWay,icRefresh,icOpen,dcShowRule};
