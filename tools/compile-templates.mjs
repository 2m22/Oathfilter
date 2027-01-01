// Compiles tools/templates.mjs to js/templates.js:  node tools/compile-templates.mjs
// Needs the network once (the compiler goes to tools/.qa/, not committed), in the version of vendor/vue-*.js.
// tests/run.mjs checks offline that js/templates.js fits the templates and was not edited by hand.
import {execFileSync} from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import {createRequire} from "node:module";
import path from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {TEMPLATES} from "./templates.mjs";

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const OUT=path.join(ROOT,"js","templates.js");
const vue=()=>/^vue-(\d+\.\d+\.\d+)\./.exec(fs.readdirSync(path.join(ROOT,"vendor")).find(f=>f.startsWith("vue-")))[1];
const stamp=(ver,body)=>crypto.createHash("sha256").update(JSON.stringify([ver,TEMPLATES,body])).digest("hex").slice(0,16);

/* "" when js/templates.js is up to date, otherwise what is wrong */
export function templatesProblem(){
  const s=fs.readFileSync(OUT,"utf8"),m=/^\/\/ stamp ([0-9a-f]+)\n/m.exec(s);
  if(m&&m[1]===stamp(vue(),s.slice(m.index+m[0].length)))return "";
  return "js/templates.js does not fit tools/templates.mjs or the Vue version: node tools/compile-templates.mjs";
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const ver=vue(),dir=path.join(ROOT,"tools",".qa","vue-"+ver);
  if(!fs.existsSync(path.join(dir,"node_modules"))){
    fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,"package.json"),'{"private":true}');
    execFileSync("npm",["install","--no-audit","--no-fund","--silent","@vue/compiler-dom@"+ver],{cwd:dir,stdio:"inherit",shell:process.platform==="win32"});
  }
  const {compile}=createRequire(path.join(dir,"package.json"))("@vue/compiler-dom");
  let body="";
  for(const [name,tpl] of Object.entries(TEMPLATES)){
    /* prefixIdentifiers: plain _ctx.x instead of a with block, which modules do not allow */
    const {code}=compile(tpl,{mode:"function",prefixIdentifiers:true,hoistStatic:true,onError:e=>{throw e;}});
    body+=`\nexport const ${name}=Vue=>{\n${code}\n};\n`;
  }
  fs.writeFileSync(OUT,`// Generated from tools/templates.mjs by tools/compile-templates.mjs (Vue ${ver}). Do not edit.\n// stamp ${stamp(ver,body)}\n${body}`);
  console.log("js/templates.js written, "+Object.keys(TEMPLATES).length+" templates");
}
