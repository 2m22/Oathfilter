/* Standalone test for Task C2 (Quick Search: Affixes, Bases, Reds, Presets + Tab key).
   Not wired into tests/run.mjs yet; run directly with: node tests/quick-search-c2.mjs */
import assert from "node:assert/strict";
import {
  QS_KEYS,
  QS_EXTRA_KEYS,
  QS_CATEGORIES,
  SEARCH_ICON,
  searchBar,
  buildCatalogItems,
  filterQuickSearch,
  mountQuickSearch
} from "../js/quick-search.js";

let pass=0,fail=0;
const test=(name,fn)=>{
  try{fn();pass++;}
  catch(e){fail++;console.error("FAIL:",name,"\n ",e&&e.message||e);}
};

test("exports keep QS_KEYS backwards-compatible and expose QS_EXTRA_KEYS / QS_CATEGORIES",()=>{
  assert.deepEqual(QS_KEYS,[
    "Quick Search",
    "Search pages, rules and Guide topics",
    "No results.",
    "Pages",
    "Actions",
    "Guide topics",
    "Rules",
    "Up and down to choose, Enter to open, Esc to close"
  ]);
  assert.ok(QS_EXTRA_KEYS.includes("Presets"));
  assert.ok(QS_EXTRA_KEYS.includes("Affixes"));
  assert.ok(QS_EXTRA_KEYS.includes("Bases"));
  assert.ok(QS_EXTRA_KEYS.includes("Reds"));
  assert.ok(QS_CATEGORIES.includes("Presets")&&QS_CATEGORIES.includes("Affixes")&&QS_CATEGORIES.includes("Bases")&&QS_CATEGORIES.includes("Reds"));
  assert.ok(SEARCH_ICON.includes("<svg"));
  assert.ok(searchBar("qsbar-head").includes("qsbar-head"));
});

const SAMPLE_SRC={
  presets:[
    {label:"Very strict",desc:"Endgame tier"},
    {label:"All loot"},
    {label:"End Game",desc:"Balanced"}
  ],
  data:{
    lines:[
      ["+X% Fire Resistance","fire_res"],
      ["X to Maximum Life","flat_life"],
      ["Attack Speed","attack_speed"]
    ],
    bases:[
      ["ash_axe_1","Ashen Axe"],
      ["axe_1","Iron Axe"],
      ["gm_ring_1","Gnome Ring"]
    ],
    reds:[
      ["red_primal","The Heart"],
      ["red_norm","The Heart"],
      ["red_boot","Ash Runner"]
    ]
  },
  lineHay:{
    fire_res:"+#% fire resistance fire_res elemental"
  },
  redLab:{
    red_primal:"The Heart (Primal)"
  }
};

test("buildCatalogItems builds and sorts Presets, Affixes, Bases and Reds alphabetically",()=>{
  const items=buildCatalogItems(SAMPLE_SRC);
  assert.equal(items.length,12);
  assert.deepEqual(items.filter(x=>x.g==="Presets").map(x=>x.t),["All loot","End Game","Very strict"]);
  assert.deepEqual(items.filter(x=>x.g==="Presets").map(x=>x.k),["preset:1","preset:2","preset:0"]);
  assert.deepEqual(items.filter(x=>x.g==="Affixes").map(x=>x.t),["Attack Speed","X to Maximum Life","+X% Fire Resistance"].sort((a,b)=>a==="Attack Speed"?-1:b==="Attack Speed"?1:a.includes("Fire")?-1:1));
  assert.deepEqual(items.filter(x=>x.g==="Bases").map(x=>x.t),["Ashen Axe","Gnome Ring","Iron Axe"]);
  assert.deepEqual(items.filter(x=>x.g==="Reds").map(x=>x.t),["Ash Runner","The Heart","The Heart (Primal)"]);
  assert.equal(items.find(x=>x.k==="affix:fire_res").x,"+#% fire resistance fire_res elemental");
  assert.ok(items.find(x=>x.k==="red:red_primal").x.includes("The Heart"));
});

test("buildCatalogItems handles empty input and custom labels",()=>{
  assert.deepEqual(buildCatalogItems(),[]);
  const items=buildCatalogItems({
    presets:[{label:"Strict"}],
    labels:{presets:"Vorlagen"}
  });
  assert.deepEqual(items.map(x=>x.g),["Vorlagen"]);
});

test("filterQuickSearch keeps original order on empty query and respects max",()=>{
  const all=[
    {g:"Pages",t:"Start",k:"view:start"},
    {g:"Pages",t:"Editor",k:"view:edit"},
    {g:"Actions",t:"Advanced Rule Editor",k:"adv"}
  ];
  assert.deepEqual(filterQuickSearch(all,"",{max:2}).map(x=>x.k),["view:start","view:edit"]);
});

test("filterQuickSearch matches multi-token AND, ranks exact/prefix first, deduplicates and filters groups",()=>{
  const base=[
    {g:"Pages",t:"Import",k:"view:io"},
    {g:"Actions",t:"Import Build Link",k:"build"},
    {g:"Actions",t:"Advanced Rule Editor",k:"adv"},
    {g:"Pages",t:"Editor",k:"view:edit"},
    {g:"Pages",t:"Editor Duplicate",k:"view:edit"}
  ];
  const all=base.concat(buildCatalogItems(SAMPLE_SRC));

  assert.equal(filterQuickSearch(all,"Advanced")[0].k,"adv");
  assert.deepEqual(filterQuickSearch(all,"fire elemental").map(x=>x.k),["affix:fire_res"]);
  assert.deepEqual(filterQuickSearch(all,"ashen axe").map(x=>x.k),["base:ash_axe_1"]);
  assert.deepEqual(filterQuickSearch(all,"heart primal").map(x=>x.k),["red:red_primal"]);
  assert.deepEqual(filterQuickSearch(all,"strict").map(x=>x.k),["preset:0"]);
  assert.deepEqual(filterQuickSearch(all,"zzzqqq"),[]);
  assert.equal(filterQuickSearch(all,"editor").filter(x=>x.k==="view:edit").length,1);
  assert.deepEqual(filterQuickSearch(all,"",{groups:["Presets"],max:10}).map(x=>x.k),["preset:1","preset:2","preset:0"]);
});

test("filterQuickSearch groups results without repeating group headers",()=>{
  const all=[
    {g:"Bases",t:"Alpha Blade",k:"base:a"},
    {g:"Pages",t:"Alpha Page",k:"view:a"},
    {g:"Bases",t:"Alpha Axe",k:"base:b"},
    {g:"Rules",t:"Something Alpha",k:"rule:1"}
  ];
  const out=filterQuickSearch(all,"alpha",{max:10});
  const seen=[],groups=out.map(x=>x.g);
  for(const g of groups){
    if(seen[seen.length-1]!==g){
      assert.ok(!seen.includes(g),"group repeated: "+g);
      seen.push(g);
    }
  }
  assert.deepEqual(seen,["Pages","Rules","Bases"]);
});

/* minimal DOM shim for mountQuickSearch */
function makeShim(){
  const makeEl=tag=>({
    tagName:tag.toUpperCase(),
    value:"",
    hidden:true,
    innerHTML:"",
    isConnected:true,
    attrs:{},
    listeners:{},
    classList:{
      set:new Set(),
      add(c){this.set.add(c);},
      remove(c){this.set.delete(c);},
      toggle(c,on){if(on)this.set.add(c);else this.set.delete(c);}
    },
    setAttribute(k,v){this.attrs[k]=String(v);},
    getAttribute(k){return this.attrs[k];},
    addEventListener(type,fn){(this.listeners[type]=this.listeners[type]||[]).push(fn);},
    dispatch(type,ev={}){
      const e=Object.assign({
        key:"",
        target:this,
        defaultPrevented:false,
        immediateStopped:false,
        preventDefault(){this.defaultPrevented=true;},
        stopImmediatePropagation(){this.immediateStopped=true;}
      },ev);
      for(const fn of (this.listeners[type]||[]))fn(e);
      return e;
    },
    focus(){},
    scrollIntoView(){},
    querySelector(sel){return sel==="input"?inp:sel==="ul"?list:null;},
    querySelectorAll(){return [];}
  });
  const inp=makeEl("input"),list=makeEl("ul"),back=makeEl("div");
  const host=makeEl("div");host.firstElementChild=back;
  const body={classList:makeEl("body").classList};
  const doc={activeElement:body,body,listeners:{},addEventListener(t,f){(this.listeners[t]=this.listeners[t]||[]).push(f);}};
  return{host,back,inp,list,doc};
}

test("mountQuickSearch allows Tab key, closes on Escape, and lazily loads catalog items",()=>{
  const prevDoc=globalThis.document;
  const {host,back,inp,list,doc}=makeShim();
  globalThis.document=doc;
  try{
    let catCalls=0,went=null;
    const api=mountQuickSearch(host,{
      items:()=>[{g:"Pages",t:"Start",k:"view:start"}],
      catalog:()=>{catCalls++;return SAMPLE_SRC;},
      go:k=>{went=k;},
      esc:s=>String(s).replace(/[<>&"]/g,"")
    });
    assert.equal(catCalls,0,"catalog is not built before opening");
    api.open();
    assert.equal(catCalls,1);
    assert.equal(back.hidden,false);

    const tabEv=back.dispatch("keydown",{key:"Tab"});
    assert.equal(tabEv.defaultPrevented,false,"Tab key must not be blocked");

    inp.value="ashen axe";
    inp.dispatch("input");
    assert.ok(list.innerHTML.includes("Ashen Axe"));
    back.dispatch("keydown",{key:"Enter"});
    assert.equal(went,"base:ash_axe_1");
    assert.equal(back.hidden,true);

    api.open();
    const escEv=back.dispatch("keydown",{key:"Escape"});
    assert.equal(escEv.defaultPrevented,true);
    assert.equal(escEv.immediateStopped,true);
    assert.equal(back.hidden,true);
  }finally{
    globalThis.document=prevDoc;
  }
});

console.log(`quick-search-c2: ${pass} passed, ${fail} failed`);
if(fail>0)process.exit(1);
