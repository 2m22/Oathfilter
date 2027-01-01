/* Anonymous daily counters for the admin hub: copies, strictness, areas used, language. No cookies, no storage, no ids;
   what was already counted lives only in this page's memory. Off while STATS.url is empty, never on the test site and never for a browser driven by a test (robot). */
import {STATS} from "./config.js";

export function createStats({url,page,robot,send,lang}){
  const live=!!url&&!robot&&!!page&&page.hostname==="2m22.github.io"&&!/\/test(\/|$)/i.test(page.pathname);
  let pending={},langSent=false;const seen=new Set();
  const add=k=>{if(live)pending[k]=(pending[k]||0)+1;};
  return{
    /* an area counts once per tab */
    area(name){if(!seen.has(name)){seen.add(name);add("area:"+name);}},
    copy(strict){add("copy");add("strict:"+strict);},
    /* bundled: one request when the tab is hidden or closed */
    flush(){
      if(!live)return;
      if(!langSent){langSent=true;add("lang:"+((lang&&lang())||"en"));}
      if(!Object.keys(pending).length)return;
      const body=JSON.stringify({c:pending});pending={};
      try{send(url,body);}catch(e){}
    }
  };
}

const win=typeof window!=="undefined"?window:null;
export const stats=createStats({url:STATS.url,page:win&&win.location,robot:!!win&&navigator.webdriver,
  send:(u,b)=>navigator.sendBeacon(u,b),lang:()=>document.documentElement.lang});
if(win){
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")stats.flush();});
  win.addEventListener("pagehide",()=>stats.flush());
}
