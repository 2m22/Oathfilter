/* The header that stays while scrolling. */
import {$} from "./dom.js";

/* header that stays: --hdr is its height (0 while it scrolls away on narrow screens), and once the Copy button of the editor bar is out of sight the header shows its own */
const hdrH=()=>{const h=$(".site-header");return h&&getComputedStyle(h).position==="sticky"?h.offsetHeight:0;};
const hdrSync=()=>{const h=hdrH(),c=$("#copyAdv"),on=!!h&&window.scrollY>0&&(c&&c.offsetParent?c.getBoundingClientRect().bottom<h:window.scrollY>120);document.body.classList.toggle("scrolled",on);};

/* tabs in one row with logo and buttons: steps f1 to f3 (css/theme.css) make room until nothing overlaps */
const hdrFit=()=>{const t=$(".header-top"),n=$("nav.nav"),wide=matchMedia("(min-width:1241px)").matches;t.classList.remove("f1","f2","f3");
  for(let i=1;wide&&i<4&&n.lastElementChild.getBoundingClientRect().right-n.firstElementChild.getBoundingClientRect().left>n.clientWidth;i++)t.classList.add("f"+i);};

/* page parts of this file: called once by app.js, in the order set there */
export function initHeader(){
$("#copyTop").onclick=()=>$("#copyAdv").click();
new ResizeObserver(()=>{document.documentElement.style.setProperty("--hdr",hdrH()+"px");hdrSync();}).observe($(".site-header"));
const fit=new ResizeObserver(()=>requestAnimationFrame(hdrFit));[$(".header-top"),$("#accHead"),...$("nav.nav").children].forEach(e=>fit.observe(e));
window.addEventListener("scroll",hdrSync,{passive:true});
document.addEventListener("scroll",hdrSync); /* also sent after a view change */
}

export {hdrH};
