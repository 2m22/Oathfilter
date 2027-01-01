/* The header that stays while scrolling. */
import {$} from "./dom.js";

/* header that stays: --hdr is its height (0 while it scrolls away on narrow screens), and once the Copy button of the editor bar is out of sight the header shows its own */
const hdrH=()=>{const h=$(".site-header");return h&&getComputedStyle(h).position==="sticky"?h.offsetHeight:0;};
const hdrSync=()=>{const h=hdrH(),c=$("#copyAdv"),on=!!h&&window.scrollY>0&&(c&&c.offsetParent?c.getBoundingClientRect().bottom<h:window.scrollY>120);document.body.classList.toggle("scrolled",on);};

/* page parts of this file: called once by app.js, in the order set there */
export function initHeader(){
$("#copyTop").onclick=()=>$("#copyAdv").click();
new ResizeObserver(()=>{document.documentElement.style.setProperty("--hdr",hdrH()+"px");hdrSync();}).observe($(".site-header"));
window.addEventListener("scroll",hdrSync,{passive:true});
document.addEventListener("scroll",hdrSync); /* also sent after a view change */
}

export {hdrH};
