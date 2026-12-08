/* A picture of the page as it looks now, without screen capture and without a library: the visible DOM is put into an
   SVG <foreignObject> and drawn on a canvas. Web fonts are not available there, so text uses a fallback font.
   Some browsers do not allow reading such a canvas; the promise then fails and the person can choose a screenshot instead. */
const DROP="script,noscript,link,style,iframe,[hidden]";

function cssText(){
  let out="";
  for(const sheet of document.styleSheets){
    let rules;try{rules=sheet.cssRules;}catch(e){continue;}
    for(const r of rules)if(!/^@(font-face|import)/.test(r.cssText))out+=r.cssText+"\n";
  }
  return out;
}

/* skip: selector of parts that must not show (the open dialog itself) */
export async function pageSnapshot(skip){
  const w=window.innerWidth,h=window.innerHeight,root=document.documentElement.cloneNode(true);
  const live=document.documentElement.querySelectorAll("input,textarea,select"),copy=root.querySelectorAll("input,textarea,select");
  live.forEach((el,i)=>{const c=copy[i];if(!c)return;
    if(el.type==="password"||el.type==="file")return;
    if(el.tagName==="TEXTAREA")c.textContent=el.value;
    else if(el.tagName==="SELECT")[...c.options].forEach((o,j)=>{if(j===el.selectedIndex)o.setAttribute("selected","");else o.removeAttribute("selected");});
    else{c.setAttribute("value",el.value);if(el.checked)c.setAttribute("checked","");else c.removeAttribute("checked");}});
  root.querySelectorAll(DROP+(skip?","+skip:"")).forEach(el=>el.remove());
  /* only pictures that are part of the document itself can be drawn */
  root.querySelectorAll("img").forEach(img=>{if(!/^data:/.test(img.getAttribute("src")||""))img.removeAttribute("src");});
  const head=root.querySelector("head")||root.insertBefore(document.createElement("head"),root.firstChild);
  head.textContent="";
  const style=document.createElement("style");
  style.textContent=cssText()+"\nhtml{overflow:hidden}body{margin-top:-"+Math.round(window.scrollY)+"px !important}";
  head.appendChild(style);
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><foreignObject width="100%" height="100%">'+new XMLSerializer().serializeToString(root)+"</foreignObject></svg>";
  const img=new Image();
  await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(new Error("snapshot"));img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);});
  const cv=document.createElement("canvas");cv.width=w;cv.height=h;
  const g=cv.getContext("2d");g.fillStyle=getComputedStyle(document.body).backgroundColor||"#0b0c10";g.fillRect(0,0,w,h);g.drawImage(img,0,0);
  const blob=await new Promise(ok=>cv.toBlob(ok,"image/png"));
  if(!blob)throw new Error("snapshot");
  return blob;
}
