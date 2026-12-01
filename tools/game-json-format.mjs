/* data/game.json layout: top-level keys on their own lines, one list entry or object key per line below that (long lists one level deeper).
   Shared by tools/import-gamefiles.mjs and tests/run.mjs, so a hand edit that breaks the layout shows up as a test failure. */
export function fmtGame(j){
  const one=v=>JSON.stringify(v);
  const sub=v=>Array.isArray(v)?"[\n   "+v.map(one).join(",\n   ")+"\n  ]":"{\n   "+Object.keys(v).map(k=>one(k)+": "+one(v[k])).join(",\n   ")+"\n  }";
  const big=v=>v&&typeof v==="object"&&(Array.isArray(v)?v.length>40:Object.keys(v).length>40);
  const block=v=>{
    if(Array.isArray(v))return v.length?"[\n  "+v.map(one).join(",\n  ")+"\n ]":"[]";
    if(v&&typeof v==="object"){const ks=Object.keys(v);return ks.length?"{\n  "+ks.map(k=>one(k)+": "+(big(v[k])?sub(v[k]):one(v[k]))).join(",\n  ")+"\n }":"{}";}
    return one(v);};
  return "{\n "+Object.keys(j).map(k=>one(k)+": "+block(j[k])).join(",\n ")+"\n}\n";
}
