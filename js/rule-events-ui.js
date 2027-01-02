/* Clicks, keys and inputs of the rule list and the rule editor. */
import {sellKind} from "./modules.js";
import {sectionsOf,applySectionColour,ruleGroups,lookSnapshot} from "./ergo.js";
import {lineFit,fixAn,MAXL,COPY,EZ,F,MAX_RULES,NAME_MAX,clip,ezLinked,ezSave,mlist,mset,msetList,msetRng,mval,uid} from "./filter-engine.js";
import {S,wsUi,inWs,curRule,V} from "./page-state.js";
import {$,$$,toast,isPhone} from "./dom.js";
import {isHl} from "./rule-text.js";
import {askCaution,setRuleOn,addRuleFrom} from "./rule-actions-ui.js";
import {setView,fullRender,touch} from "./page-flow.js";
import {renderRows,DIM,secIds,isShut,grpOpen,SECS,revealRule,openRule} from "./rule-list-ui.js";
import {chgMark,CONDS,renderEditor} from "./rule-edit-ui.js";
import {PK,PL,refreshFit,renderPickList,pickFocus} from "./rule-pick-ui.js";
import {renderDrops,dropEdit} from "./drop-test-ui.js";
import {undo,saveNameSoon} from "./history.js";
import {presetClose,presetLoad,presetPick} from "./preset-ui.js";
import {playRuleSound} from "./sound-ui.js";
import {dcShowRule} from "./item-check-ui.js";
import {ezLookClick} from "./easy-look-ui.js";

let rowT=null,rqT=null;

/* page parts of this file: called once by app.js, in the order set there */
export function initRuleEvents(){
document.addEventListener("click",e=>{
  if(e.target.id==="presetYes"){presetLoad(+$("#presetAsk").dataset.pick);return;}
  if(e.target.id==="presetNo"){presetClose();const b=$("#presetLoad");if(b)b.focus();return;}
  {const lb=e.target.closest("#ezLook [data-lkc],#ezLook [data-lkm],#ezLook [data-lkreset],#ezLook [data-lkex]");if(lb){ezLookClick(lb);return;}}
  if(e.target.id==="presetLoad"){presetPick(+$("#preset").value);return;}
  if(S.pal&&!e.target.closest(".qpal,[data-qcol]")){S.pal=null;renderRows();if(!e.target.isConnected)return;}
  const rc=e.target.closest(".rc");if(rc&&!e.target.closest("button,input,label,.grip,.qpal")){openRule(rc.dataset.rid,!(S.open&&S.cur===rc.dataset.rid));return;}
  const t=e.target.closest("button");if(!t)return;const d=t.dataset;
  if(d.view){setView(d.view);if(isPhone())window.scrollTo(0,0);return;} /* phone: the page bar is always in reach, a new page starts at its top */
  if(t.id==="undo"){undo();return;}
  if(d.rfact){V.act=!V.act;renderRows();return;}
  if(d.clearf){V.q="";V.filter="all";V.act=false;$("#rq").value="";renderRows();return;}
  if(d.sm){S.hlOnly=d.sm==="hl";renderDrops();return;}
  if(d.drop){dropEdit.open(d.drop);return;}
  if(d.rf){V.filter=d.rf;renderRows();return;}
  if(d.go){const s=SECS.find(x=>x.key===d.go);if(!s)return;if(isShut(s)){secIds(s).forEach(x=>S.shut.delete(x));renderRows();}const h=document.querySelector('#rows [data-sec="'+d.go+'"]');if(h)h.scrollIntoView({block:"start",behavior:"smooth"});return;}
  if(d.tile!==undefined){$("#newDlg").close();if(d.tile)addRuleFrom(d.tile);return;}
  if(d.pick){if(t.classList.contains("chkb"))dcShowRule(d.pick);else openRule(d.pick,!(S.open&&S.cur===d.pick));return;}
  if(d.grp){const g=ruleGroups(F.rules).find(x=>F.rules[x.from].id===d.first);if(g)S.grp.set(g.key,!grpOpen(g));renderRows();const h=document.querySelector('#rows [data-first="'+d.first+'"]');if(h)h.focus({preventScroll:true});return;}
  if(d.sec){const s=sectionsOf(F.rules).find(x=>x.key===d.sec);if(s){const was=isShut(s);secIds(s).forEach(x=>was?S.shut.delete(x):S.shut.add(x));}renderRows();const h=document.querySelector('#rows [data-sec="'+d.sec+'"]');if(h)h.focus({preventScroll:true});return;}
  if(t.id==="secAll"){if(sectionsOf(F.rules).some(isShut))S.shut.clear();else F.rules.forEach(x=>S.shut.add(x.id));renderRows();return;}
  if(d.qcol){S.pal=S.pal===d.qcol?null:d.qcol;renderRows();const b=document.querySelector(S.pal?'#rows .qpal [aria-pressed="true"],#rows .qpal button':'#rows [data-qcol="'+d.qcol+'"]');if(b)b.focus({preventScroll:true});return;}
  if(d.qset){const[id,v]=d.qset.split(","),x=F.rules.find(y=>y.id===id);S.pal=null;if(x){x.colour=+v;touch();const b=document.querySelector('#rows [data-qcol="'+id+'"]');if(b)b.focus({preventScroll:true});}return;}
  if(d.rup){const a=F.rules.findIndex(x=>x.id===d.rup),b=F.rules.findIndex(x=>x.id===DIM.get(d.rup));if(b>=0&&a>b){F.preset="-1";const[x]=F.rules.splice(a,1);F.rules.splice(b,0,x);S.cur=x.id;fullRender();toast("Rule moved. "+COPY.undo);}return;}
  if(d.qbeam){const x=F.rules.find(y=>y.id===d.qbeam);if(x&&isHl(x.action)){x.action=x.action===3?2:3;touch();const b=document.querySelector('#rows [data-qbeam="'+d.qbeam+'"]');if(b)b.focus({preventScroll:true});}return;}
  if(t.id==="newRule"||t.id==="addRule"){if(F.rules.length<MAX_RULES)$("#newDlg").showModal();else toast(COPY.limit,true);return;}
  const r=curRule();
  if(t.id==="sndPlay"&&r){playRuleSound(r.sound);return;}
  if(t.id==="dupRule"&&r){if(F.rules.length<MAX_RULES){F.preset="-1";const c=JSON.parse(JSON.stringify(r));c.id=uid();F.rules.splice(F.rules.indexOf(r)+1,0,c);S.cur=c.id;S.open=true;revealRule(c.id);fullRender();toast("Rule duplicated.");}return;}
  if(t.id==="delRule"&&r){F.preset="-1";const i=F.rules.indexOf(r);F.rules.splice(i,1);const n=F.rules[Math.min(i,F.rules.length-1)];S.cur=n?n.id:null;S.open=false;fullRender();toast("Rule removed. "+COPY.undo);return;}
  if(!r)return;
  if(d.cadd){S.added.add(r.id+":"+d.cadd);renderEditor();const f=$('#editor [data-cond="'+d.cadd+'"]')?.querySelector("select,input,button:not(.hlp)");if(f)f.focus({preventScroll:true});return;} /* not the "?": its help opens on focus */
  if(d.cdel){const c=CONDS.find(x=>x.k===d.cdel),used=c.used(r);S.added.delete(r.id+":"+c.k);if(used){c.clr(r);fixAn(r);touch();}renderEditor();return;}
  if(d.mv){const i=F.rules.indexOf(r),j=i+ +d.mv;if(j>=0&&j<F.rules.length){F.preset="-1";F.rules.splice(i,1);F.rules.splice(j,0,r);revealRule(r.id);touch();renderEditor();const b=$('#editor [data-mv="'+d.mv+'"]');if(b&&!b.disabled)b.focus({preventScroll:true});}return;}
  if(d.plsave){const k=d.plsave,ids=mlist(r,k);if(!ids.length)return;const n=(prompt("Name for this list",PK[k].title+" list")||"").trim();if(!n)return;const o=PL.load();(o[k]=o[k]||[]).push({n:clip(n,40),ids:ids.slice()});PL.save(o);renderEditor();toast("List saved in this browser.");return;}
  if(d.pldel){const k=d.pldel,sel=$("#pls-"+k),o=PL.load();if(!sel||sel.value===""||!(o[k]||[])[+sel.value]){toast("Pick a saved list first.",true);return;}const n=o[k][+sel.value].n;o[k].splice(+sel.value,1);PL.save(o);renderEditor();toast("List \""+n+"\" deleted.");return;}
  if(d.allm!==undefined){
    if(d.allm==="n"){mset(r,"all","");if(!mval(r,"an"))mset(r,"an",2);}
    else{mset(r,"all",d.allm);mset(r,"an","");}
    if(d.allm!==""){mset(r,"nb","");mset(r,"nr","");}
    touch();renderEditor();return;}
  if(d.invm){const[key,v]=d.invm.split(",");if(v==="1"){mset(r,"all","");mset(r,"an","");}mset(r,key,v==="1"?"1":"");touch();renderEditor();return;}
  if(d.padd){const[k,id]=d.padd.split(/,(.+)/);const l=mlist(r,k);if(l.length<MAXL[k]&&!l.includes(id)){l.push(id);msetList(r,k,l);fixAn(r);touch();renderEditor("#pl-"+k);if(!e.detail||window.matchMedia&&matchMedia("(pointer:fine)").matches)pickFocus(k);}return;} /* e.detail 0 = keyboard: the chosen button is redrawn, so focus goes back to the search field */
  if(d.pclr){const k=d.pclr;msetList(r,k,[]);fixAn(r);touch();renderEditor("#pl-"+k);if(!e.detail)pickFocus(k);return;}
  if(d.prm){const[k,id]=d.prm.split(/,(.+)/);msetList(r,k,mlist(r,k).filter(x=>x!==id));fixAn(r);touch();renderEditor("#pl-"+k);if(!e.detail)pickFocus(k);return;}
  if(d.set){const[k,v]=d.set.split(",");
    if(k==="action"&&+v===4&&r.action!==4){askCaution([sellKind(Object.assign({},r,{action:4,on:1}))]).then(ok=>{if(ok){r.action=4;touch();}});return;}
    r[k]=+v;touch();return;}
  if(d.col){r.colour=+d.col;touch();return;}
});
document.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==="d"&&V.view==="edit"&&EZ.m==="adv"){e.preventDefault();const b=$("#dupRule");if(b&&!b.disabled)b.click();return;}
  if(e.altKey&&!e.shiftKey&&/^Arrow(Up|Down)$/.test(e.key)&&V.view==="edit"&&EZ.m==="adv"&&F.rules.length){e.preventDefault();const i=Math.max(0,F.rules.findIndex(r=>r.id===S.cur)),j=Math.min(F.rules.length-1,Math.max(0,i+(e.key==="ArrowDown"?1:-1)));S.cur=F.rules[j].id;revealRule(S.cur);renderRows();renderEditor();{const el=document.querySelector('#rows .rc[data-rid="'+S.cur+'"]');if(el)el.scrollIntoView({block:"nearest"});}return;}
  if(e.key==="Escape"&&e.target.matches&&e.target.matches("input[data-pk]")&&e.target.value){const k=e.target.dataset.pk;S.pk[k]="";e.target.value="";renderPickList(k);e.preventDefault();return;}
  if(e.key==="Escape"&&S.pal){const id=S.pal;S.pal=null;renderRows();const b=document.querySelector('#rows [data-qcol="'+id+'"]');if(b)b.focus();return;}
  if(e.key==="Escape"&&V.q){V.q="";$("#rq").value="";renderRows();return;}
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==="z"&&V.view==="edit"&&!e.target.matches("textarea,[contenteditable],input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button])")){e.preventDefault();undo();return;}
  if(!e.target.matches("#nav button")||!/^Arrow(Left|Right)$/.test(e.key))return;
  const bs=$$("#nav button"),i=bs.indexOf(e.target),n=bs[(i+(e.key==="ArrowRight"?1:bs.length-1))%bs.length];setView(n.dataset.view);n.focus();e.preventDefault();
});
document.addEventListener("change",e=>{
  const t=e.target;
  if(t.dataset.on){const r=F.rules.find(x=>x.id===t.dataset.on);if(r){const want=t.checked;t.checked=!!r.on;setRuleOn(r,want);}return;}
  if(t.id==="f-on"){const r=curRule();if(r){const want=t.checked;t.checked=!!r.on;setRuleOn(r,want);}return;}
  if(t.dataset.seccol){const v=t.value;if(v==="")return;lookSnapshot(F.rules,S.looks);const n=applySectionColour(F.rules,t.dataset.seccol,+v);if(n){touch();renderEditor();toast("Changed the colour of "+n+" rule"+(n===1?"":"s")+". "+COPY.undo);}else renderEditor();return;}
  if(t.id==="preset"){presetClose();$("#presetLoad").disabled=t.value==="";return;}
  if(t.dataset.m&&t.tagName==="SELECT"){const r=curRule();if(r){mset(r,t.dataset.m,t.value);chgMark(t);touch();if(t.dataset.m==="rt")renderEditor();if(t.dataset.m==="d")refreshFit();}return;}
  if(t.dataset.mr&&t.tagName==="SELECT"){const r=curRule(),k=t.dataset.mr.split(",")[0];if(r){msetRng(r,k,+$("#m-"+k+"0").value||0,+$("#m-"+k+"1").value||0);chgMark(t);touch();}return;}
  if(t.dataset.pkscope){S.sc=t.value;refreshFit();return;}
  if(t.dataset.pkfit){S.fit=+t.value;refreshFit();return;}
  if(t.dataset.pkbase){if(t.dataset.pkbase==="rn"){S.redBase=t.checked;renderPickList("rn");}else{S.baseFit=t.checked;["a","na"].forEach(renderPickList);}return;}
  if(t.dataset.f&&t.tagName==="SELECT"){const r=curRule();if(r){r[t.dataset.f]=+t.value;touch();if(t.dataset.f==="type"){const lf=lineFit(r.type);if(S.fit===2&&!(lf&&lf.only.size))S.fit=1;if(r.type!==9)S.sc="";refreshFit();}}return;}
});
document.addEventListener("change",e=>{
  const t=e.target,k=t.dataset&&t.dataset.pls;if(!k||t.value==="")return;
  const r=curRule(),l=(PL.load()[k]||[])[+t.value];if(!r||!l)return;
  msetList(r,k,l.ids.slice(0,MAXL[k]));fixAn(r);touch();renderEditor();toast("List applied: "+l.n);
});
document.addEventListener("input",e=>{
  const t=e.target;
  if(t.id==="f-name"){const r=curRule();if(r){const linked=!inWs()&&ezLinked();r.name=clip(t.value,NAME_MAX);if(inWs()){wsUi.changed();return;}if(linked){EZ.h+="*";ezSave();} /* own names: Quick Setup asks before it writes over them */clearTimeout(rowT);rowT=setTimeout(renderRows,150);saveNameSoon();}return;}
  if(t.id==="rq"){V.q=t.value;clearTimeout(rqT);rqT=setTimeout(renderRows,100);return;}
  if(t.dataset.pk){S.pk[t.dataset.pk]=t.value;renderPickList(t.dataset.pk);}
});
}
