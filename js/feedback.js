/* Feedback form: category, text and a little context go to the share service (POST /feedback), which mails them.
   Pictures are chosen by the person and only sent when their box is ticked. If the service cannot take a message, it waits in this browser.
   No DOM at load: only mountFeedback touches the page. */
import {SHARE,FEEDBACK} from "./config.js";

export const CATEGORIES=Object.freeze({
  bug:{label:"Bug",template:"What happened?\n\nWhat did you expect?\n\nSteps to reproduce:\n"},
  rule:{label:"Affix or Idol rule",template:"Which affix or Idol?\n\nWhat does the rule do now?\n\nWhat should it do?\n"},
  ocr:{label:"Screenshot reader",template:"Which line was read wrong?\n\nWhat should it say?\n"},
  idea:{label:"Idea or wish",template:"What would you like to have?\n\nWhat would it help you with?\n"}
});
const QUEUE_KEY="oathfilter-feedback-queue";

/* the template in the page language: translated line by line (a text box is never touched by the page translation) */
export const templateText=(key,tx=s=>s)=>CATEGORIES[key].template.split("\n").map(l=>l?tx(l):l).join("\n");
export const untouched=(text,tx)=>!text.trim()||Object.keys(CATEGORIES).some(k=>templateText(k).trim()===text.trim()||templateText(k,tx).trim()===text.trim());

export function payload(o){
  const c=o.context;
  const p={category:o.category,message:o.message.trim(),website:o.website||"",
    context:{build:String(c.build),mode:c.mode==="easy"?"easy":"advanced",lang:c.lang,rules:c.rules,modules:c.modules,viewport:c.viewport}};
  if(o.useSnapshot&&o.snapshot)p.snapshot=o.snapshot;
  if(o.useOcr&&o.ocr)p.ocr=o.ocr;
  return p;
}

/* "sent", "reject" (will never work like this) or "queue" (service not available: keep and try later) */
export const outcome=status=>status===202?"sent":[400,403,413,415].includes(status)?"reject":"queue";

export async function send(url,body,fetchFn){
  const ac=new AbortController(),t=setTimeout(()=>ac.abort(),8000);
  try{const r=await fetchFn(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:ac.signal});return outcome(r.status);}
  catch(e){return "queue";}
  finally{clearTimeout(t);}
}

export function queued(storage){
  try{const a=JSON.parse(storage.getItem(QUEUE_KEY)||"[]");return Array.isArray(a)?a.filter(x=>x&&typeof x.message==="string"):[];}catch(e){return [];}
}
function putQueue(storage,a){
  try{if(a.length)storage.setItem(QUEUE_KEY,JSON.stringify(a));else storage.removeItem(QUEUE_KEY);return true;}catch(e){return false;}
}
/* keeps the newest messages; if the browser storage is too small, the pictures are dropped before the text */
export function keep(storage,body){
  const a=queued(storage).concat([body]).slice(-FEEDBACK.queueMax);
  if(putQueue(storage,a))return true;
  return putQueue(storage,a.map(({snapshot,ocr,...rest})=>rest));
}
export const discard=storage=>putQueue(storage,[]);

/* sends waiting messages, oldest first; stops at the first outage. Returns how many were sent. */
export async function flush(storage,url,fetchFn){
  let sent=0;
  for(;;){
    const a=queued(storage);if(!a.length)return sent;
    const r=await send(url,a[0],fetchFn);
    if(r==="queue")return sent;
    if(r==="sent")sent++;
    putQueue(storage,queued(storage).slice(1));
  }
}

/* ---- page part ---- */
const FOCUSABLE="button:not([disabled]),input:not([disabled]):not([tabindex='-1']),select,textarea";

/* picture -> {type,data} below the size limit: WebP, or JPEG where the browser cannot write WebP */
async function shrink(file){
  const bmp=await createImageBitmap(file);
  let width=Math.min(FEEDBACK.imageWidth,bmp.width),quality=.72;
  for(let i=0;i<12;i++){
    const cv=document.createElement("canvas");cv.width=width;cv.height=Math.max(1,Math.round(bmp.height*width/bmp.width));
    cv.getContext("2d").drawImage(bmp,0,0,cv.width,cv.height);
    const blobOf=type=>new Promise(ok=>cv.toBlob(ok,type,quality));
    let blob=await blobOf("image/webp");
    if(!blob||blob.type!=="image/webp")blob=await blobOf("image/jpeg");
    if(blob&&blob.size<=FEEDBACK.imageMax){
      const url=await new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=no;fr.readAsDataURL(blob);});
      return{type:blob.type,data:url.slice(url.indexOf(",")+1)};
    }
    if(quality>.45)quality-=.12;else width=Math.max(320,Math.round(width*.8));
  }
  throw new Error("too large");
}

const picBlock=(key,title)=>`<fieldset class="fb-pic" data-pic="${key}"><legend class="lab">${title}</legend>
  <input type="file" class="fb-file" accept="image/*" aria-label="${title}">
  <div class="fb-prev" hidden><img alt="Preview of the picture"><label class="fb-opt"><input type="checkbox"> <span>Send this picture</span></label><button type="button" class="btn fb-drop">Remove picture</button></div></fieldset>`;

const TPL=`<div class="mdm fb-dlg" role="dialog" aria-modal="true" aria-labelledby="fbT" tabindex="-1">
  <header class="mdm-head"><h2 id="fbT" class="mdm-title">Send feedback</h2><button type="button" class="btn mdm-x" id="fbX">Close</button></header>
  <label class="lab" for="fbCat">Category</label>
  <select id="fbCat" class="field">${Object.entries(CATEGORIES).map(([k,c])=>`<option value="${k}">${c.label}</option>`).join("")}</select>
  <label class="lab" for="fbMsg">Message</label>
  <textarea id="fbMsg" class="field fb-msg" maxlength="${FEEDBACK.textMax}"></textarea>
  <input class="fb-hp" id="fbWeb" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
  ${picBlock("snapshot","Screenshot of the page (optional)")}
  ${picBlock("ocr","Tooltip screenshot for the reader (optional)")}
  <p class="hint">You can also paste a screenshot with Ctrl+V.</p>
  <p class="hint">Sent along: game data build, mode, language, number of rules, whether a Gems rule is used, and the window size. Rule names and your filter are not sent.</p>
  <p class="hint" id="fbSt" role="status" aria-live="polite"></p>
  <div class="fb-wait" id="fbWait" hidden><span class="hint" id="fbWaitT"></span><button type="button" class="btn" id="fbRetry">Send now</button><button type="button" class="btn danger" id="fbDiscard">Discard</button></div>
  <div class="fb-acts"><button type="button" class="btn gold" id="fbSend">Send</button></div>
</div>`;

export function mountFeedback(ctx,host,opener){
  const url=SHARE.url+FEEDBACK.path,store=window.localStorage,fetchFn=(u,o)=>window.fetch(u,o);
  host.className="mdm-back";host.hidden=true;host.innerHTML=TPL;
  const q=s=>host.querySelector(s),cat=q("#fbCat"),msg=q("#fbMsg"),btn=q("#fbSend");
  const pics={snapshot:null,ocr:null};let from=null,busy=false,filled="";
  /* "filled" also recognises a template written before the language was changed */
  const empty=()=>msg.value.trim()===filled.trim()||untouched(msg.value,ctx.tx);
  const fill=()=>{msg.value=filled=templateText(cat.value,ctx.tx);};
  const status=t=>{q("#fbSt").textContent=t;};
  const showWait=()=>{const n=queued(store).length;q("#fbWait").hidden=!n;q("#fbWaitT").textContent=n?"Messages waiting in this browser: "+n:"";};
  const clearPic=key=>{pics[key]=null;const b=q(`[data-pic="${key}"]`);b.querySelector(".fb-prev").hidden=true;b.querySelector("input[type=checkbox]").checked=false;b.querySelector("img").removeAttribute("src");b.querySelector(".fb-file").value="";};
  const setPic=async(key,file)=>{
    clearPic(key);
    if(!file||!/^image\//.test(file.type||""))return;
    try{const p=await shrink(file),b=q(`[data-pic="${key}"]`);pics[key]=p;b.querySelector("img").src="data:"+p.type+";base64,"+p.data;b.querySelector(".fb-prev").hidden=false;status("");}
    catch(e){status("This picture could not be used.");}
  };
  host.querySelectorAll(".fb-pic").forEach(b=>{const key=b.dataset.pic;
    b.querySelector(".fb-file").onchange=e=>setPic(key,e.target.files[0]);
    b.querySelector(".fb-drop").onclick=()=>{clearPic(key);b.querySelector(".fb-file").focus();};});
  cat.onchange=()=>{if(empty())fill();};
  const close=()=>{host.hidden=true;if(from&&from.isConnected)from.focus({preventScroll:true});};
  const open=()=>{from=document.activeElement;host.hidden=false;status("");if(empty())fill();showWait();cat.focus();};
  const sendWaiting=async()=>{
    if(busy||!queued(store).length)return 0;
    busy=true;try{return await flush(store,url,fetchFn);}finally{busy=false;showWait();}
  };
  btn.onclick=async()=>{
    if(busy)return;
    if(empty()){status("Please describe it first.");msg.focus();return;}
    const checked=key=>q(`[data-pic="${key}"] input[type=checkbox]`).checked;
    const body=payload({category:cat.value,message:msg.value,website:q("#fbWeb").value,context:ctx.context(),
      snapshot:pics.snapshot,useSnapshot:checked("snapshot"),ocr:pics.ocr,useOcr:checked("ocr")});
    busy=true;btn.disabled=true;status("Sending…");
    const r=await send(url,body,fetchFn);
    busy=false;btn.disabled=false;
    if(!host.hidden&&!host.contains(document.activeElement))btn.focus(); /* a disabled button loses the focus: keys must stay in the dialog */
    if(r==="reject"){status("The message was not accepted. Shorten the text or remove the pictures and try again.");return;}
    if(r==="queue"&&!keep(store,body)){status("Not sent, and this browser has no room to keep it. Please copy your text.");return;}
    status(r==="sent"?"Thank you, your message was sent.":"Not sent: the service is not available. Your message is kept in this browser and sent later.");
    fill();clearPic("snapshot");clearPic("ocr");showWait();
  };
  q("#fbX").onclick=close;
  q("#fbRetry").onclick=async()=>{status("Sending…");const n=await sendWaiting();if(!host.hidden&&!host.contains(document.activeElement))btn.focus();status(n?"Waiting messages sent.":"Still not available. Please try again later.");};
  q("#fbDiscard").onclick=()=>{discard(store);showWait();btn.focus();status("Waiting messages discarded.");};
  host.addEventListener("pointerdown",e=>{if(e.target===host)close();});
  host.addEventListener("keydown",e=>{
    e.stopPropagation();
    if(e.key==="Escape"){e.preventDefault();close();return;}
    if(e.key==="Tab"){const f=[...host.querySelectorAll(FOCUSABLE)].filter(x=>x.offsetParent);if(!f.length)return;const a=document.activeElement;
      if(e.shiftKey&&a===f[0]){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&a===f[f.length-1]){e.preventDefault();f[0].focus();}}});
  host.addEventListener("paste",e=>{
    const file=[...(e.clipboardData&&e.clipboardData.files)||[]].find(x=>/^image\//.test(x.type));
    if(!file)return;e.preventDefault();e.stopPropagation();setPic(pics.snapshot?"ocr":"snapshot",file);});
  opener.addEventListener("click",open);
  /* messages that waited are tried once when the page is opened */
  setTimeout(sendWaiting,4000);
  return{open,close,isOpen:()=>!host.hidden};
}
