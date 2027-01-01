/* Crash reports for the admin hub: error text, place in our code, page version, browser. No filter content, no cookies, no ids.
   Each error once and at most three per page view. Off while ERRORS.url is empty, never on the test site and never for a browser driven by a test (robot). */
import {ERRORS} from "./config.js";

const MAX=3;
/* not our bug: lost connection, cancelled requests */
const SKIP=/failed to fetch|networkerror|load failed|aborterror/i;
/* quoted text can come from the player's filter: only short 'names' stay */
const scrub=m=>m.replace(/BOFILTER\S*/g,"BOFILTER…").replace(/"[^"]*("|$)/g,'"…"').replace(/'[^']{31,}('|$)/g,"'…'").slice(0,200);
export function browserName(ua){
  const m=/(Edg|OPR|Firefox)\/(\d+)/.exec(ua)||/(Chrome)\/(\d+)/.exec(ua)||/(Version)\/(\d+).*Safari/.exec(ua);
  const os=/Windows|Android|iPhone|iPad|Mac OS|Linux/.exec(ua);
  return(m?({Edg:"Edge",OPR:"Opera",Version:"Safari"}[m[1]]||m[1])+" "+m[2]:"Other")+(os?", "+os[0]:"");}

export function createErrorReporter({url,page,robot,send,build,browser}){
  const live=!!url&&!robot&&!!page&&page.hostname==="2m22.github.io"&&!/\/test(\/|$)/i.test(page.pathname);
  const base=page?page.origin+page.pathname.replace(/[^/]*$/,""):"",seen=new Set();
  /* first place in our own files; errors from browser extensions have none and are dropped */
  const place=text=>{const all=text.split(base).slice(1).map(t=>/^([\w./-]+\.js)(?:\?[^:\s)]*)?:(\d+):(\d+)/.exec(t)).filter(Boolean).map(m=>m.slice(1).join(":"));
    return all.find(p=>!p.startsWith("vendor/"))||all[0]||"";};
  return(err,file)=>{
    if(!live||seen.size>=MAX)return;
    const raw=err&&err.message!==undefined?(err.name||"Error")+": "+err.message:String(err);
    const p=place(String(err&&err.stack||""))||place(file||"");
    if(!p||SKIP.test(raw))return;
    const m=scrub(raw),k=m+p;if(seen.has(k))return;seen.add(k);
    try{send(url,JSON.stringify({m,p,v:build,b:browser}));}catch(e){}
  };
}

if(typeof window!=="undefined"){
  const meta=document.querySelector('meta[name="of-build"]');
  const report=createErrorReporter({url:ERRORS.url,page:location,robot:navigator.webdriver,send:(u,b)=>navigator.sendBeacon(u,b),build:meta?meta.content:"",browser:browserName(navigator.userAgent)});
  addEventListener("error",e=>report(e.error||e.message,e.filename+":"+e.lineno+":"+e.colno));
  addEventListener("unhandledrejection",e=>report(e.reason));
}
