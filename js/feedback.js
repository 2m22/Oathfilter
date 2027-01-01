/* Feedback form: category, text and a little context go to the feedback service (POST /feedback), which mails them.
   Pictures are chosen by the person and only sent when their box is ticked. If the service cannot take a message, it waits in this browser.
   No DOM at load: only mountFeedback touches the page. */
import {FEEDBACK} from "./config.js";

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

/* "sent", "reject" / "size" (will not work like this), "limit" (wait and send again) or "queue" (service not available: keep and try later) */
export const outcome=status=>status>=200&&status<300?"sent":status===413?"size":[400,403,415].includes(status)?"reject":status===429?"limit":"queue";

/* info.wait: seconds the service asks to wait (429) */
export async function send(url,body,fetchFn,info){
  const ac=new AbortController(),t=setTimeout(()=>ac.abort(),8000);
  try{const r=await fetchFn(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:ac.signal});
    if(info&&r.status===429)info.wait=Number(r.headers&&r.headers.get("Retry-After"))||0;
    return outcome(r.status);}
  catch(e){return "queue";}
  finally{clearTimeout(t);}
}

export function queued(storage){
  try{const a=JSON.parse(storage.getItem(QUEUE_KEY)||"[]");return Array.isArray(a)?a.filter(x=>x&&typeof x.message==="string"):[];}catch(e){return [];}
}
function putQueue(storage,a){
  try{if(a.length)storage.setItem(QUEUE_KEY,JSON.stringify(a));else storage.removeItem(QUEUE_KEY);return true;}catch(e){return false;}
}
const noPics=({snapshot,ocr,...rest})=>rest;
/* Keeps the newest messages within a size budget, so waiting messages never crowd out the saved filter: pictures of the
   oldest go first, then the oldest messages. Returns "all", "text" (the new one lost its pictures) or false (no room). */
export function keep(storage,body){
  let a=queued(storage).concat([body]).slice(-FEEDBACK.queueMax);
  const big=()=>JSON.stringify(a).length>FEEDBACK.queueBytes;
  for(let i=0;i<a.length&&big();i++)a[i]=noPics(a[i]);
  while(a.length>1&&big())a.shift();
  const had=!!(body.snapshot||body.ocr),state=()=>had&&!(a[a.length-1].snapshot||a[a.length-1].ocr)?"text":"all";
  if(!big()&&putQueue(storage,a))return state();
  a=a.map(noPics);
  return !big()&&putQueue(storage,a)?state():false;
}
export const discard=storage=>putQueue(storage,[]);

/* sends waiting messages, oldest first; stops at an outage or a rate limit. Returns how many were sent;
   info.dropped counts messages the service will never take. */
export async function flush(storage,url,fetchFn,info){
  let sent=0;
  for(;;){
    const a=queued(storage);if(!a.length)return sent;
    const r=await send(url,a[0],fetchFn);
    if(r==="queue"||r==="limit")return sent;
    if(r==="sent")sent++;else if(info)info.dropped=(info.dropped||0)+1;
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
    const g=cv.getContext("2d");g.fillStyle="#000";g.fillRect(0,0,cv.width,cv.height);g.drawImage(bmp,0,0,cv.width,cv.height); /* JPEG has no transparency */
    const blobOf=type=>new Promise(ok=>cv.toBlob(ok,type,quality));
    let blob=await blobOf("image/webp");
    if(!blob||blob.type!=="image/webp")blob=await blobOf("image/jpeg");
    if(blob&&blob.size<=FEEDBACK.imageMax){
      const url=await new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=no;fr.readAsDataURL(blob);});
      bmp.close();return{type:blob.type,data:url.slice(url.indexOf(",")+1)};
    }
    if(quality>.45)quality-=.12;else width=Math.max(320,Math.round(width*.8));
  }
  bmp.close();throw new Error("too large");
}

const picBlock=(key,title)=>`<fieldset class="fb-pic" data-pic="${key}"><legend class="lab">${title}</legend>
  <p class="hint fb-note" hidden></p>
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
  <p class="hint">Drop screenshots are processed locally in your browser and are only sent if you choose to attach one to the feedback form.</p>
  <p class="hint">Pictures are only sent if you tick their box (off by default).</p>
  <p class="hint">You can also paste a screenshot with Ctrl+V.</p>
  <p class="hint">Sent along:</p>
  <dl class="fb-ctx"><dt>Game data build</dt><dd id="fbcBuild"></dd><dt>Mode</dt><dd id="fbcMode"></dd><dt>Language</dt><dd id="fbcLang" data-noi18n></dd><dt>Rules</dt><dd id="fbcRules"></dd><dt>Gems</dt><dd id="fbcGems"></dd><dt>Window size</dt><dd id="fbcView"></dd></dl>
  <p class="hint">Rule names and your filter are not sent as data. A picture shows what is on screen, rule names included, and is only sent if you tick it.</p>
  <p class="hint" id="fbSt" role="status" aria-live="polite"></p>
  <div class="fb-wait" id="fbWait" hidden><span class="hint" id="fbWaitT"></span><button type="button" class="btn" id="fbRetry">Send now</button><button type="button" class="btn danger" id="fbDiscard">Discard</button></div>
  <div class="fb-acts"><button type="button" class="btn gold" id="fbSend">Send</button></div>
</div>`;

export function mountFeedback(ctx,host,opener){
  const url=FEEDBACK.url+FEEDBACK.path,fetchFn=(u,o)=>window.fetch(u,o);
  let store=null;try{store=window.localStorage;}catch(e){} /* blocked site data: the form works, only waiting messages are not kept */
  host.className="mdm-back";host.hidden=true;host.innerHTML=TPL;
  const q=s=>host.querySelector(s),cat=q("#fbCat"),msg=q("#fbMsg"),btn=q("#fbSend");
  const pics={snapshot:null,ocr:null},turn={snapshot:0,ocr:0};let from=null,busy=false,filled="",auto=false;
  /* "filled" also recognises a template written before the language was changed */
  const empty=()=>msg.value.trim()===filled.trim()||untouched(msg.value,ctx.tx);
  const fill=()=>{msg.value=filled=templateText(cat.value,ctx.tx);};
  const status=t=>{q("#fbSt").textContent=t;};
  const showWait=()=>{const n=queued(store).length;q("#fbWait").hidden=!n;q("#fbWaitT").textContent=n?"Messages waiting in this browser: "+n:"";};
  const note=(key,t)=>{const n=q(`[data-pic="${key}"] .fb-note`);n.textContent=t;n.hidden=!t;};
  const keysStay=()=>{if(!host.hidden&&!host.contains(document.activeElement))btn.focus();}; /* a disabled button loses the focus */
  const lock=on=>{busy=on;[btn,q("#fbRetry"),q("#fbDiscard")].forEach(b=>{b.disabled=on;});};
  const clearPic=key=>{turn[key]++;if(key==="snapshot")auto=false;note(key,"");pics[key]=null;const b=q(`[data-pic="${key}"]`);b.querySelector(".fb-prev").hidden=true;b.querySelector("input[type=checkbox]").checked=false;b.querySelector("img").removeAttribute("src");b.querySelector(".fb-file").value="";};
  /* a picture that is still being made is dropped when the person picks or removes one in the meantime */
  const setPic=async(key,file)=>{
    clearPic(key);
    if(!file||!/^image\//.test(file.type||""))return;
    const mine=turn[key];
    try{const p=await shrink(file);if(mine!==turn[key])return;
      const b=q(`[data-pic="${key}"]`);pics[key]=p;b.querySelector("img").src="data:"+p.type+";base64,"+p.data;b.querySelector(".fb-prev").hidden=false;status("");}
    catch(e){if(mine===turn[key])status("This picture could not be used.");}
  };
  /* a fresh picture of the page for every opening; its box stays off */
  const snap=async()=>{
    if(!ctx.snapshot||(pics.snapshot&&!auto))return;
    clearPic("snapshot");const mine=turn.snapshot;note("snapshot","Creating a picture of the page…");
    try{const blob=await ctx.snapshot();if(mine!==turn.snapshot)return;await setPic("snapshot",blob);auto=!!pics.snapshot;}
    catch(e){if(mine===turn.snapshot)note("snapshot","No picture of the page could be made. You can choose a screenshot instead.");}
  };
  const showContext=()=>{
    const c=ctx.context(),set=(id,v)=>{q(id).textContent=v;};
    set("#fbcBuild",c.build);set("#fbcMode",c.mode==="easy"?"Quick Setup":"Rule Editor");set("#fbcLang",c.lang);
    set("#fbcRules",c.rules+" / "+c.max);set("#fbcGems",c.modules.includes("gems")?"Yes":"No");set("#fbcView",c.viewport);
  };
  host.querySelectorAll(".fb-pic").forEach(b=>{const key=b.dataset.pic;
    b.querySelector(".fb-file").onchange=e=>setPic(key,e.target.files[0]);
    b.querySelector(".fb-drop").onclick=()=>{clearPic(key);b.querySelector(".fb-file").focus();};});
  cat.onchange=()=>{if(empty())fill();};
  const close=()=>{host.hidden=true;if(from&&from.isConnected)from.focus({preventScroll:true});};
  const open=()=>{from=document.activeElement;host.hidden=false;status("");if(empty())fill();showWait();showContext();cat.focus();
    snap();
    const reader=ctx.readerImage&&ctx.readerImage();if(reader&&!pics.ocr)setPic("ocr",reader);};
  const sendWaiting=async()=>{
    if(busy||!queued(store).length)return 0;
    const info={};
    lock(true);
    try{const n=await flush(store,url,fetchFn,info);if(info.dropped)status("Waiting messages that were not accepted and are removed: "+info.dropped);else if(n)status("Waiting messages sent.");return n;}
    finally{lock(false);showWait();}
  };
  btn.onclick=async()=>{
    if(busy)return;
    if(empty()){status("Please describe it first.");msg.focus();return;}
    const checked=key=>q(`[data-pic="${key}"] input[type=checkbox]`).checked;
    const body=payload({category:cat.value,message:msg.value,website:q("#fbWeb").value,context:ctx.context(),
      snapshot:pics.snapshot,useSnapshot:checked("snapshot"),ocr:pics.ocr,useOcr:checked("ocr")});
    lock(true);status("Sending…");
    const info={},r=await send(url,body,fetchFn,info);
    lock(false);keysStay();
    /* the text and the pictures stay in the form whenever the person can fix it or send it again */
    if(r==="reject"){status("The message was not accepted. Please check your text and try again.");return;}
    if(r==="size"){status("Too large. Shorten the text or remove a picture, then try again.");return;}
    if(r==="limit"){status("Too many messages. Your text is still here. Minutes to wait: "+Math.max(1,Math.ceil((info.wait||600)/60)));return;}
    const kept=r==="queue"?keep(store,body):"";
    if(r==="queue"&&!kept){status("Not sent, and this browser has no room to keep it. Please copy your text.");return;}
    status(r==="sent"?"Thank you, your message was sent.":kept==="text"?"Not sent: the service is not available. Your text is kept in this browser; the pictures did not fit.":"Not sent: the service is not available. Your message is kept in this browser and sent later.");
    fill();clearPic("snapshot");clearPic("ocr");showWait();
  };
  q("#fbX").onclick=close;
  q("#fbRetry").onclick=async()=>{status("Sending…");const n=await sendWaiting();keysStay();if(!n&&q("#fbSt").textContent==="Sending…")status("Still not available. Please try again later.");};
  q("#fbDiscard").onclick=()=>{discard(store);showWait();btn.focus();status("Waiting messages discarded.");};
  host.addEventListener("pointerdown",e=>{if(e.target===host)close();});
  host.addEventListener("keydown",e=>{
    e.stopPropagation();
    if(e.key==="Escape"){e.preventDefault();close();return;}
    if(e.key==="Tab"){const f=[...host.querySelectorAll(FOCUSABLE)].filter(x=>x.offsetParent);if(!f.length)return;const a=document.activeElement;
      if(e.shiftKey&&a===f[0]){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&a===f[f.length-1]){e.preventDefault();f[0].focus();}}});
  host.addEventListener("paste",e=>{
    const file=[...(e.clipboardData&&e.clipboardData.files)||[]].find(x=>/^image\//.test(x.type));
    if(!file)return;e.preventDefault();e.stopPropagation();setPic(pics.snapshot&&!auto?"ocr":"snapshot",file);});
  opener.addEventListener("click",open);
  /* messages that waited are tried once when the page is opened */
  setTimeout(sendWaiting,4000);
  return{open,close,isOpen:()=>!host.hidden};
}
