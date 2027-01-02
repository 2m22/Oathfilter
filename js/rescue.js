/* Says so when the page cannot start, for example because one file is missing. A plain script on purpose: it imports nothing, so it still runs when
   the app does not. On a page that starts it does nothing. Shown at once when the app's files fail, 5 s after loading ended without a start,
   or after 30 s (a file that never arrives); it goes away by itself if the page starts after all. */
(function(){
  const A="Oathfilter could not start because a file did not load. Please reload the page.",B="Your saved filter is not lost.";
  const get=k=>{try{return localStorage.getItem(k)||"";}catch(e){return "";}};
  const started=()=>performance.getEntriesByName("of:ready").length>0;
  let bar=null;
  const button=(text,cls,fn)=>{const b=document.createElement("button");b.type="button";b.className=cls;b.textContent=text;b.onclick=()=>fn(b);return b;};
  /* the browser may have kept the failed answer, so every script and data file is fetched again first */
  function reload(b){
    b.disabled=true;const here=new URL(".",location.href).href;
    const files=new Set(performance.getEntriesByType("resource").map(e=>e.name).filter(u=>u.startsWith(here)&&/\.(js|json)(\?|$)/.test(u)));
    const go=()=>location.reload();setTimeout(go,10000);
    Promise.all([...files].map(u=>fetch(u,{cache:"reload"}).catch(()=>{}))).then(go);
  }
  function copy(code,b){
    const field=()=>{const t=document.createElement("textarea");t.className="field";t.readOnly=true;t.rows=3;t.value=code;b.replaceWith(t);t.select();};
    try{navigator.clipboard.writeText(code).then(()=>{b.textContent=b.dataset.done||"Copied.";},field);}catch(e){field();}
  }
  function show(){
    if(bar||started())return;
    const code=get("oathfilter4"),lang=get("oathfilter-lang"),text=document.createElement("span");
    bar=document.createElement("div");bar.className="stalebar";bar.id="rescue";bar.setAttribute("role","alert");text.textContent=A+(code?" "+B:"");
    const again=button("Reload","btn gold",reload),take=code&&button("Copy filter code","btn",b=>copy(code,b));
    bar.append(text,again);if(take)bar.append(take);document.body.append(bar);
    const wait=setInterval(()=>{if(started()){clearInterval(wait);bar.remove();}},1000);
    if(/^[A-Za-z-]{2,10}$/.test(lang)&&lang!=="en")fetch("lang/"+lang+".json?v="+(/** @type {any} */(document.querySelector('meta[name="of-build"]'))||{}).content).then(r=>r.json()).then(d=>{
      const t=d.ui3||{};text.textContent=(t[A]||A)+(code?" "+(t[B]||B):"");again.textContent=t.Reload||"Reload";
      if(take){if(take.textContent==="Copy filter code")take.textContent=t["Copy filter code"]||"Copy filter code";take.dataset.done=t["Copied."]||"Copied.";}}).catch(()=>{});
  }
  /* a missing or broken file of the app fails the script tag of js/app.js */
  addEventListener("error",e=>{const s=e.target;if(s&&s.tagName==="SCRIPT"&&/\/js\/app\.js(\?|$)/.test(s.src))show();},true);
  addEventListener("load",()=>setTimeout(show,5000));
  setTimeout(show,30000);
})();
