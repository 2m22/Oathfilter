/* data/patch-new.json: what the last data update that changed ids added (names that did not exist before), and the names of every id it or an earlier one removed.
   Written by tools/import-gamefiles.mjs on --write; read by js/patch-check.js. Returns null when no id changed (the old file stays). */
const names=g=>({lines:Object.entries(g.data.lid),bases:g.data.bases,reds:g.data.reds});
export function patchNew(before,after,prev){
  const A=names(before),B=names(after),out={from:before.source.build,to:after.source.build,added:{},gone:Object.assign({},prev&&prev.gone)};
  let changed=false;
  for(const k of ["lines","bases","reds"]){
    const oldIds=new Set(A[k].map(x=>x[0])),newIds=new Set(B[k].map(x=>x[0])),oldNames=new Set(A[k].map(x=>x[1]));
    out.added[k]=[...new Set(B[k].filter(x=>!oldIds.has(x[0])&&!oldNames.has(x[1])&&!x[1].startsWith("undefined")).map(x=>x[1]))];
    A[k].forEach(([id,n])=>{if(!newIds.has(id)){out.gone[id]=n;changed=true;}});
    B[k].forEach(([id])=>{delete out.gone[id];if(!oldIds.has(id))changed=true;});
  }
  return changed?out:null;
}
