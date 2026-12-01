/* Quick Search: a centred palette (Ctrl+K, or the search bars on START and in the header) to jump to a page, an action, a Guide topic or a rule.
   No filter logic here: app.js passes the entries (items) and does the action (go). Entries are built when the palette opens. */
export const QS_KEYS=["Quick Search","Search pages, rules and Guide topics","No results.","Pages","Actions","Guide topics","Rules","Up and down to choose, Enter to open, Esc to close"];
export const SEARCH_ICON='<svg class="qs-ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>';
/* the search bar button used on START and in the header */
export const searchBar=cls=>`<button type="button" class="qsbar ${cls||""}" data-qs aria-haspopup="dialog" aria-keyshortcuts="Control+K">${SEARCH_ICON}<span class="qs-lab">Quick Search</span><kbd>Ctrl K</kbd></button>`;

const MAX=14;
export function mountQuickSearch(host,{items,go,esc}){
  host.innerHTML=`<div class="qs-back" hidden><div class="qs-box" role="dialog" aria-modal="true" aria-label="Quick Search">
    <div class="qs-in">${SEARCH_ICON}<input type="search" class="qs-input" placeholder="Search pages, rules and Guide topics" aria-label="Quick Search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="qsList"></div>
    <ul class="qs-list" id="qsList" role="listbox"></ul><p class="qs-foot">Up and down to choose, Enter to open, Esc to close</p></div></div>`;
  const back=host.firstElementChild,inp=back.querySelector("input"),list=back.querySelector("ul");
  let rows=[],sel=0,opener=null;
  const draw=()=>{
    const q=inp.value.trim().toLowerCase(),all=items();
    rows=all.filter(x=>!q||(x.t+" "+(x.x||"")).toLowerCase().includes(q)).slice(0,MAX);
    sel=Math.min(sel,Math.max(0,rows.length-1));
    let g="",h="";
    rows.forEach((x,i)=>{if(x.g!==g){g=x.g;h+=`<li class="qs-grp" role="presentation">${esc(g)}</li>`;}
      h+=`<li role="option" id="qso${i}" class="qs-item${i===sel?" on":""}" data-i="${i}" aria-selected="${i===sel}"><span class="qs-t">${esc(x.t)}</span>${x.s?`<small>${esc(x.s)}</small>`:""}</li>`;});
    list.innerHTML=h||`<li class="qs-none" role="presentation">No results.</li>`;
    inp.setAttribute("aria-activedescendant",rows.length?"qso"+sel:"");
  };
  const mark=()=>{list.querySelectorAll(".qs-item").forEach((e,i)=>{e.classList.toggle("on",i===sel);e.setAttribute("aria-selected",i===sel);if(i===sel)e.scrollIntoView({block:"nearest"});});inp.setAttribute("aria-activedescendant","qso"+sel);};
  const close=()=>{if(back.hidden)return;back.hidden=true;document.body.classList.remove("qs-open");if(opener&&opener.isConnected)opener.focus({preventScroll:true});opener=null;};
  const open=()=>{opener=document.activeElement&&document.activeElement!==document.body?document.activeElement:null;inp.value="";sel=0;draw();back.hidden=false;document.body.classList.add("qs-open");inp.focus();};
  const pick=i=>{const x=rows[i];if(!x)return;close();go(x.k);};
  inp.addEventListener("input",()=>{sel=0;draw();});
  back.addEventListener("keydown",e=>{
    if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();close();}
    else if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(rows.length){sel=(sel+(e.key==="ArrowDown"?1:rows.length-1))%rows.length;mark();}}
    else if(e.key==="Enter"){e.preventDefault();pick(sel);}
    else if(e.key==="Tab"){e.preventDefault();}
  });
  list.addEventListener("click",e=>{const li=e.target.closest(".qs-item");if(li)pick(+li.dataset.i);});
  list.addEventListener("mousemove",e=>{const li=e.target.closest(".qs-item");if(li&&+li.dataset.i!==sel){sel=+li.dataset.i;mark();}});
  back.addEventListener("mousedown",e=>{if(e.target===back)close();});
  document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-qs]"))open();});
  document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==="k"){e.preventDefault();back.hidden?open():close();}},true);
  return{open,close};
}
