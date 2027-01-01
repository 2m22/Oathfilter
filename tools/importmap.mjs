// Writes the import map and the preload list in index.html from the imports found in js/:  node tools/importmap.mjs [--check]
// Run it after adding, renaming or removing a file in js/, and after a merge conflict there (take either side, then run it).
// The map gives every file its ?v=<build>; the preload list fetches them all at once instead of one import level after the other.
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),".."),PAGE=path.join(ROOT,"index.html");
const IMPORT=/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["'](\.{1,2}\/[^"']+)["']/g;
const BLOCK=/<script type="importmap">([\s\S]*?)<\/script>\n(?:<link rel="modulepreload"[^>]*>\n)*/;

const html=fs.readFileSync(PAGE,"utf8"),found=html.match(BLOCK);
if(!found)throw new Error("index.html has no import map");
const files=new Set();
for(const f of fs.readdirSync(path.join(ROOT,"js")).filter(f=>f.endsWith(".js")))
  for(const m of fs.readFileSync(path.join(ROOT,"js",f),"utf8").matchAll(IMPORT))files.add(path.posix.normalize("js/"+m[1]));

/* libraries ("vue") are kept as they are; while a conflict is open the JSON may be broken, so they are read line by line */
const libs=[...found[1].matchAll(/"([a-z][\w-]*)":"(\.\/vendor\/[^"]+)"/g)].map(m=>[m[1],m[2]]);
const map=[...new Map(libs),...[...files].sort().map(f=>["./"+f,"./"+f+"?v=__BUILD__"])];
const out='<script type="importmap">{"imports":{\n'+map.map(([k,v])=>JSON.stringify(k)+":"+JSON.stringify(v)).join(",\n")+"\n}}</script>\n"
  +map.filter(([,v])=>/\.js(\?|$)/.test(v)).map(([,v])=>`<link rel="modulepreload" href="${v}">\n`).join("");
const next=html.replace(BLOCK,()=>out);

if(process.argv.includes("--check")){if(next!==html){console.error("index.html: import map is out of date, run node tools/importmap.mjs");process.exitCode=1;}}
else{fs.writeFileSync(PAGE,next);console.log(map.length+" entries"+(next===html?", no change":" written"));}
