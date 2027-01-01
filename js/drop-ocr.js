/* Screenshot reader, browser side: loads the OCR library, prepares the image, picks the OCR language and turns the OCR result into text lines.
   The text is read and checked in drop-check.js. No DOM at load; dcLoad / dcPrep only touch it when called. */
import {LANG} from "./display-lang.js";
import {CDN} from "./config.js";
/* page language -> Tesseract language pack */
import DC_OCR from "../data/ocr-langs.json" with {type:"json"};
const DC={job:0,tess:null,text:"",busy:false};
const dcOcrLang=()=>DC_OCR[LANG]?DC_OCR[LANG]+"+eng":"eng";
/* Word boxes -> text lines. Right-aligned "T3 [7-8]" markers are split from the text by position and joined with a TAB. */
function dcFromWords(words,W){
  const ws=(words||[]).filter(w=>w&&String(w.t).trim()).map(w=>({t:String(w.t).trim(),x0:w.x0,y0:w.y0,x1:w.x1,y1:w.y1}));
  if(!ws.length)return"";
  W=W||Math.max(...ws.map(w=>w.x1));
  const hs=ws.map(w=>w.y1-w.y0).sort((a,b)=>a-b),mh=hs[hs.length>>1]||10;
  ws.sort((a,b)=>(a.y0+a.y1)-(b.y0+b.y1));
  const rows=[];
  for(const w of ws){const yc=(w.y0+w.y1)/2,r=rows[rows.length-1];if(r&&Math.abs(yc-r.yc)<mh*.5){r.w.push(w);r.yc=(r.yc*(r.w.length-1)+yc)/r.w.length;}else rows.push({yc,w:[w]});}
  return rows.map(r=>{
    const a=r.w.sort((p,q)=>p.x0-q.x0);let k=a.findIndex(w=>/^\[\s*\d/.test(w.t)&&w.x0>=W*.3);
    if(k>0&&/^[_\u2014\u2013-]*(?:[Tt])?[0-9OoIl|]{1,2}$/.test(a[k-1].t)&&a[k-1].x0>=W*.3)k--;
    const left=(k<0?a:a.slice(0,k)).map(w=>w.t).join(" "),tail=k<0?[]:a.slice(k).map(w=>w.t).filter(t=>/[A-Za-z0-9]/.test(t));
    return tail.length?left+"\t"+tail.join(" "):left;
  }).join("\n");
}
function dcTextOf(data){ /* tesseract.js result -> text with a column split when word boxes exist */
  try{
    let ws=data.words;
    if(!ws&&data.blocks)ws=data.blocks.flatMap(b=>b.paragraphs.flatMap(p=>p.lines.flatMap(l=>l.words)));
    if(ws&&ws.length){const m=ws.map(w=>({t:w.text,x0:w.bbox.x0,y0:w.bbox.y0,x1:w.bbox.x1,y1:w.bbox.y1}));const t=dcFromWords(m);if(t.trim())return t;}
  }catch(e){}
  return data.text||"";
}
/* OCR library URL: CDN.tesseract in config.js, loaded on first use */
const dcLoad=()=>window.Tesseract?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement("script");s.src=CDN.tesseract;s.async=true;s.onload=ok;s.onerror=()=>no(new Error("load"));document.head.appendChild(s);});
function dcPrep(file){ /* bigger, grayscale, dark background inverted: helps the OCR with light text on dark tooltips */
  return new Promise(res0=>{
    let done=false;const res=v=>{if(!done){done=true;res0(v);}};setTimeout(()=>res(file),5000); /* never hang if the image cannot be decoded */
    try{const img=new Image(),url=URL.createObjectURL(file);
      img.onload=()=>{try{const sc=Math.min(3,Math.max(1,1600/Math.max(img.width,1))),c=document.createElement("canvas");c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);
        const x=c.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(img,0,0,c.width,c.height);const im=x.getImageData(0,0,c.width,c.height),p=im.data;let sum=0;
        for(let i=0;i<p.length;i+=4){const g=.299*p[i]+.587*p[i+1]+.114*p[i+2];p[i]=p[i+1]=p[i+2]=g;sum+=g;}
        const inv=sum/(p.length/4)<128;if(inv)for(let i=0;i<p.length;i+=4){p[i]=p[i+1]=p[i+2]=255-p[i];}
        x.putImageData(im,0,0);URL.revokeObjectURL(url);c.toBlob(b=>res(b||file),"image/png");}catch(e){URL.revokeObjectURL(url);res(file);}};
      img.onerror=()=>{URL.revokeObjectURL(url);res(file);};img.src=url;}catch(e){res(file);}
  });
}

export {DC,DC_OCR,dcOcrLang,dcFromWords,dcTextOf,dcLoad,dcPrep};
