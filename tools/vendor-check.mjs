// Checks the libraries of the site against npm:  node tools/vendor-check.mjs   (needs the network, no npm install)
// 1. every file in vendor/ is byte for byte the one in its npm package  2. no known security hole  3. newer versions (only listed)
// Exit 1 on 1 or 2. Runs weekly in .github/workflows/vendor-check.yml.
import {execFileSync} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const NPM="https://registry.npmjs.org/";
/* start of the file name in vendor/ -> [npm package, file in it] */
const LIBS={vue:["vue","dist/vue.runtime.esm-browser.prod.js"],sortable:["sortablejs","Sortable.min.js"],tesseract:["tesseract.js","dist/tesseract.min.js"]};
const json=async(u,o)=>{const r=await fetch(u,{signal:AbortSignal.timeout(20000),...o});if(!r.ok)throw new Error(u+" answered "+r.status);return r.json();};

const used=[],bad=[];
for(const f of fs.readdirSync(path.join(ROOT,"vendor")).filter(f=>f.endsWith(".js"))){
  const m=/^([a-z]+)-(\d+\.\d+\.\d+)\./.exec(f),lib=m&&LIBS[m[1]];
  if(!lib){bad.push("vendor/"+f+" is not in the list of tools/vendor-check.mjs");continue;}
  used.push({name:lib[0],ver:m[2]});
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"vendor-"));
  try{
    const tgz=path.join(tmp,"p.tgz"),r=await fetch((await json(NPM+lib[0]+"/"+m[2])).dist.tarball);
    if(!r.ok)throw new Error(lib[0]+" package answered "+r.status);
    fs.writeFileSync(tgz,Buffer.from(await r.arrayBuffer()));
    execFileSync("tar",["-xzf","p.tgz","package/"+lib[1]],{cwd:tmp});
    if(!fs.readFileSync(path.join(tmp,"package",lib[1])).equals(fs.readFileSync(path.join(ROOT,"vendor",f))))bad.push("vendor/"+f+" differs from "+lib[0]+"@"+m[2]+" on npm");
  }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
/* the OCR core comes from jsDelivr at first use; its version is in the CSP */
const core=/tesseract\.js-core@v(\d+\.\d+\.\d+)/.exec(fs.readFileSync(path.join(ROOT,"index.html"),"utf8"));
if(core)used.push({name:"tesseract.js-core",ver:core[1]});

const holes=await json(NPM+"-/npm/v1/security/advisories/bulk",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(Object.fromEntries(used.map(u=>[u.name,[u.ver]])))});
for(const [name,list] of Object.entries(holes))for(const h of list)bad.push(`${name}: ${h.severity} security hole, ${h.title} (${h.url})`);
for(const u of used){const last=(await json(NPM+u.name+"/latest")).version;console.log(`${u.name} ${u.ver}${last===u.ver?" (newest)":", newest is "+last}`);}
for(const b of bad)console.error("FAIL: "+b);
console.log(bad.length?bad.length+" problem(s)":"all library files match npm, no known security hole");
process.exitCode=bad.length?1:0;
