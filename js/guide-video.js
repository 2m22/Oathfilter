/* Guide: the five short "How to get started" videos. Cards, and a player window with chapters and a button that opens the place it shows.
   A video file (video/<file>.mp4) is only loaded after a click. Link to one video: #video=3 */

/* file, title, text, length, [button text, place for go()], chapters [second, name] */
export const VIDEOS=[
  {f:"first-filter",t:"Your first filter",d:"Pick, click, copy. From nothing to a working filter.",l:"0:25",go:["Open Quick Setup","easy"],c:[[0,"Strictness"],[7.6,"Build focus"],[11.6,"Idols"],[14,"Economy"],[18,"Look"],[21,"Copy"]]},
  {f:"into-the-game",t:"Get it into the game",d:"Copy on the page, paste in the game.",l:"0:19",go:["Copy filter code","copy"],c:[[0,"Copy"],[4,"Game menu"],[8,"Paste"],[13.6,"Copy again"]]},
  {f:"change-a-rule",t:"Change a rule",d:"Open a rule, change it, undo it. Or use Loot.",l:"0:23",go:["Open Rule Editor","adv"],c:[[0,"Rule order"],[4.9,"Open a rule"],[10.2,"Colour"],[12,"Undo"],[13.8,"Loot"]]},
  {f:"test-your-filter",t:"Test your filter",d:"Drop items and see what stays hidden.",l:"0:19",go:["Open Drop Tester","drop"],c:[[0,"Drop Tester"],[4,"Drop 25"],[7.3,"Open a map"],[9.7,"One item"],[12.8,"Result"]]},
  {f:"modules-and-sharing",t:"Modules and sharing",d:"Ready-made rule packs, and a link for your friends.",l:"0:19",go:["Open Modules","modules"],c:[[0,"Modules"],[4.4,"Undo"],[6.5,"Share"],[12.3,"Load"]]}
];
const TXT={h:"How to get started",sub:"Five short videos. Watch one, or all of them in two minutes.",jump:"Jump to:",next:"Next:",err:"The video could not be loaded."};
export const VIDEO_KEYS=[...Object.values(TXT),...VIDEOS.flatMap(v=>[v.t,v.d,v.go[0],...v.c.map(c=>c[1])])];
const clock=s=>"0:"+String(Math.floor(s)).padStart(2,"0");
/* "#video=3" -> 2, anything else -> -1 */
export const videoInHash=h=>{const m=/^#video=(\d)$/.exec(h),i=m?+m[1]-1:-1;return VIDEOS[i]?i:-1;};

/* host = the cards, dlg = the player. o: li(icon), go(place), show() brings the Guide into view */
export function mountGuideVideos(host,dlg,o){
  const win=host.ownerDocument.defaultView;
  host.innerHTML=`<header class="ghead"><h2>${TXT.h}</h2><p>${TXT.sub}</p></header><div class="gvgrid">${VIDEOS.map((v,i)=>`<button type="button" class="gvc" data-gv="${i}"><span class="gvi"><img src="video/${v.f}.webp" alt="" width="640" height="360" loading="lazy" decoding="async"><i aria-hidden="true">${o.li("play")}</i><span class="gvl">${v.l}</span></span><span class="gvt"><b><span>${i+1}.</span> <span>${v.t}</span></b><small>${v.d}</small></span></button>`).join("")}</div>`;
  dlg.innerHTML=`<div class="gvh"><h3 id="gvDlgT" class="coltitle"></h3><button type="button" class="btn" data-gvx aria-label="Close">✕</button></div>
    <video controls playsinline preload="metadata"></video><p class="gverr" role="alert" hidden>${TXT.err}</p>
    <div class="gvch"></div><div class="gvf"><button type="button" class="btn gold" data-gvgo></button><button type="button" class="btn" data-gvnext></button></div>`;
  const $=s=>dlg.querySelector(s),vid=$("video"),err=$(".gverr"),next=$("[data-gvnext]");
  let cur=0;
  const play=()=>{const p=vid.play();if(p)p.catch(()=>{});};
  const mark=()=>{const c=VIDEOS[cur].c,at=c.filter(x=>x[0]<=vid.currentTime+.05).length-1;dlg.querySelectorAll("[data-gvt]").forEach((b,i)=>{if(i===at)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current");});};
  function open(i,start){
    cur=i;const v=VIDEOS[i],n=VIDEOS[i+1];
    $("#gvDlgT").innerHTML=`<span>${i+1}.</span> <span>${v.t}</span>`;
    $(".gvch").innerHTML=`<span>${TXT.jump}</span>`+v.c.map(([s,t])=>`<button type="button" data-gvt="${s}"><span>${clock(s)}</span> <b>${t}</b></button>`).join("");
    $("[data-gvgo]").textContent=v.go[0];
    next.hidden=!n;if(n)next.innerHTML=`<span>${TXT.next}</span> <b>${n.t}</b>`;
    err.hidden=true;vid.poster=`video/${v.f}.webp`;vid.src=`video/${v.f}.mp4`;
    if(!dlg.open)dlg.showModal();
    if(!n&&dlg.contains(dlg.ownerDocument.activeElement))$("[data-gvx]").focus();
    mark();if(start)play();
  }
  host.addEventListener("click",e=>{const b=e.target.closest("[data-gv]");if(b)open(+b.dataset.gv,true);});
  dlg.addEventListener("click",e=>{
    if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();return;}
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.gvt!==undefined){vid.currentTime=+b.dataset.gvt;play();}
    else if(b===next)open(cur+1,true);
    else{dlg.close();if(b.dataset.gvgo!==undefined)o.go(VIDEOS[cur].go[1]);}
  });
  vid.addEventListener("timeupdate",mark);
  vid.addEventListener("error",()=>{if(vid.getAttribute("src"))err.hidden=false;});
  /* closed by any way (button, Esc, Back on a phone): stop the sound and the download */
  dlg.addEventListener("close",()=>{vid.pause();vid.removeAttribute("src");vid.load();
    if(videoInHash(win.location.hash)>=0)win.history.replaceState(win.history.state,"",win.location.pathname+win.location.search);});
  const fromHash=()=>{const i=videoInHash(win.location.hash);if(i>=0){o.show();open(i,false);}};
  win.addEventListener("hashchange",fromHash);fromHash();
}
