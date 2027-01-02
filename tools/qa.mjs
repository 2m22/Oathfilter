// All checks in one run: node tools/qa.mjs [--fast]
// Prints one line per check plus the findings of failed ones; full output in tools/.qa/report.md.
// "fail" = must be fixed (exit 1). "note" = hints, never blocks. --fast skips the two browser checks.
// The tools are installed on first use into tools/.qa/ (not committed).
import {execFileSync,spawn} from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const DIR=path.join(ROOT,"tools",".qa");
const NODE=process.execPath;
const WIN=process.platform==="win32";
process.chdir(ROOT);
fs.mkdirSync(DIR,{recursive:true});

/* ---- setup (pinned versions) ---- */
const PKGS={eslint:"10.17.0",globals:"17.15.1",knip:"6.59.0","html-validate":"11.30.0",typescript:"5.9.3"};
const GL={ver:"8.24.3",
  "linux-x64":["linux_x64.tar.gz","9991e0b2903da4c8f6122b5c3186448b927a5da4deef1fe45271c3793f4ee29c"],
  "win32-x64":["windows_x64.zip","3f1a35578631dbfe633cc5b49e6c906e55ff14a4bfd7336a10fb27fe33b6dcd2"],
  "darwin-arm64":["darwin_arm64.tar.gz","b90f13bb8c90ab72083d9b0c842e39dafb82c0e5c3f872f407366b7a58909013"]};
const write=(f,s)=>fs.writeFileSync(path.join(DIR,f),s);

const want=JSON.stringify({private:true,dependencies:PKGS},null,1);
const pkgFile=path.join(DIR,"package.json");
const installed=Object.keys(PKGS).every(p=>fs.existsSync(path.join(DIR,"node_modules",p)));
if(!installed||fs.readFileSync(pkgFile,"utf8")!==want){
  console.log("installing check tools (first run only) ...");
  write("package.json",want);
  execFileSync("npm",["install","--no-audit","--no-fund","--silent"],{cwd:DIR,stdio:"inherit",shell:WIN});
}
const bin=p=>{const d=path.join(DIR,"node_modules",p),b=JSON.parse(fs.readFileSync(path.join(d,"package.json"),"utf8")).bin;
  return path.join(d,typeof b==="string"?b:b[p]);};

const gitleaks=path.join(DIR,"gitleaks-"+GL.ver,WIN?"gitleaks.exe":"gitleaks");
let glError="";
if(!fs.existsSync(gitleaks)){
  const dl=GL[process.platform+"-"+process.arch];
  try{
    if(!dl)throw new Error("no gitleaks download for "+process.platform+"-"+process.arch);
    const arc=path.join(DIR,dl[0]);
    execFileSync("curl",["-sSfL","-o",arc,`https://github.com/gitleaks/gitleaks/releases/download/v${GL.ver}/gitleaks_${GL.ver}_${dl[0]}`]);
    if(crypto.createHash("sha256").update(fs.readFileSync(arc)).digest("hex")!==dl[1])throw new Error("gitleaks checksum mismatch");
    fs.mkdirSync(path.dirname(gitleaks),{recursive:true});
    execFileSync(WIN?"C:\\Windows\\System32\\tar.exe":"tar",["-xf",arc,"-C",path.dirname(gitleaks),path.basename(gitleaks)]);
    fs.rmSync(arc);
  }catch(e){glError=e.message;}
}

/* ---- tool configs ---- */
write("eslint.config.mjs",`import g from "globals";
export default [{files:["**/*.js","**/*.mjs"],
  languageOptions:{sourceType:"module",ecmaVersion:"latest",globals:{...g.browser,...g.node,Vue:"readonly",Sortable:"readonly",Tesseract:"readonly"}},
  rules:{"no-undef":2,"no-dupe-keys":2,"no-dupe-args":2,"no-dupe-else-if":2,"no-duplicate-case":2,"no-const-assign":2,"no-func-assign":2,"no-import-assign":2,
    "no-unreachable":2,"no-self-assign":2,"use-isnan":2,"valid-typeof":2,"no-unused-vars":[1,{args:"none",caughtErrors:"none"}]}}];
`);
write("htmlvalidate.json",JSON.stringify({extends:["html-validate:recommended"],rules:{"no-inline-style":"off","prefer-native-element":"off","no-trailing-whitespace":"off"}}));

/* knip needs a package.json, which the site does not have: it looks at a copy of the code */
const KN=path.join(DIR,"knip");
fs.rmSync(KN,{recursive:true,force:true});
for(const d of ["js","tests","tools"])fs.cpSync(d,path.join(KN,d),{recursive:true,filter:s=>!s.includes(".qa")&&!s.includes(".api-cache")});
fs.writeFileSync(path.join(KN,"package.json"),JSON.stringify({private:true,type:"module"}));
fs.writeFileSync(path.join(KN,"knip.json"),JSON.stringify({entry:["js/app.js","tests/*.mjs","tools/*.mjs"],project:["js/**/*.js","tests/**/*.mjs","tools/**/*.mjs"]}));

/* ---- run ---- */
const run=(args,{cmd=NODE,cwd=ROOT,env}={})=>new Promise(res=>{
  const t=Date.now(),p=spawn(cmd,args,{cwd,env:{...process.env,FORCE_COLOR:"0",NO_COLOR:"1",...env}});
  let out="";
  p.stdout.on("data",d=>out+=d);p.stderr.on("data",d=>out+=d);
  p.on("error",e=>res({code:127,out:e.message,s:0}));
  p.on("close",code=>res({code,out:out.trim(),s:Math.round((Date.now()-t)/1000)}));
});
const lines=o=>o.split("\n").filter(Boolean);
const results=[];
const add=(name,state,info,r,show=[])=>results.push({name,state,info,s:r.s,out:r.out,show});

const check=async(name,args,pick,opt)=>{
  const r=await run(args,opt);
  const l=lines(r.out);
  add(name,r.code===0?"ok":"fail",l.filter(x=>pick.test(x)).pop()||l.pop()||"",r,r.code===0?[]:l.filter(x=>/FAIL|Error|error/.test(x)).slice(0,15));
};

const eslint=async()=>{
  const r=await run([bin("eslint"),"-c",path.join(DIR,"eslint.config.mjs"),"-f","json","js","tests","tools/*.mjs"]);
  let j;try{j=JSON.parse(r.out);}catch{return add("lint (eslint)","fail","did not run",r,lines(r.out).slice(0,8));}
  const all=j.flatMap(f=>f.messages.map(m=>({e:m.severity===2,t:`${path.relative(ROOT,f.filePath)}:${m.line}:${m.column} ${m.message}`})));
  const err=all.filter(m=>m.e).map(m=>m.t),warn=all.filter(m=>!m.e).map(m=>m.t);
  add("lint (eslint)",err.length?"fail":warn.length?"note":"ok",`${err.length} errors, ${warn.length} unused`,{...r,out:[...err,...warn].join("\n")},err.slice(0,15));
};

const secrets=async()=>{
  if(glError)return add("secrets (gitleaks)","fail","did not run",{out:glError,s:0},[glError]);
  const base=["--redact","--no-banner","--log-level","warn","-v","-c",".gitleaks.toml","."];
  const a=await run(["git",...base],{cmd:gitleaks});          // committed history
  const b=await run(["git","--pre-commit",...base],{cmd:gitleaks}); // changed, not yet committed
  const out=[a.out,b.out].filter(Boolean).join("\n");
  const bad=a.code!==0||b.code!==0;
  add("secrets (gitleaks)",bad?"fail":"ok",bad?"possible secret":"clean",{out,s:a.s+b.s},bad?lines(out).filter(x=>/^(RuleID|File|Line|Commit):/.test(x)).slice(0,20):[]);
};

const note=async(name,args,count,opt)=>{
  const r=await run(args,opt);
  add(name,r.code===0?"ok":"note",r.code===0?"clean":count(r.out),r);
};

await Promise.all([
  check("logic tests",["tests/run.mjs"],/passed/),
  check("translations",["tools/i18n.mjs","check"],/^ui3:/),
  eslint(),
  check("types (tsc)",[path.join(DIR,"node_modules","typescript","bin","tsc"),"-p","tools/tsconfig.logic.json"],/^$/),
  check("types, page (tsc)",[path.join(DIR,"node_modules","typescript","bin","tsc"),"-p","tools/tsconfig.page.json"],/^$/),
  secrets(),
  note("dead code (knip)",[bin("knip"),"--no-progress"],o=>lines(o).filter(x=>/^\S.*\(\d+\)$/.test(x)).join(", ")||"did not run",{cwd:KN}),
  note("html (html-validate)",[bin("html-validate"),"-c",path.join(DIR,"htmlvalidate.json"),"index.html","privacy.html"],o=>(/\d+ problems?[^\n]*/.exec(o)||["findings"])[0])
]);

/* last and alone: these are sensitive to a busy machine */
await check("speed",["tests/speed.mjs"],/passed/);
if(process.argv.includes("--fast"))for(const n of ["browser smoke","visual check"])add(n,"skip","--fast",{out:"",s:0});
else{
  let env;
  if(!process.env.OF_PLAYWRIGHT){
    try{const p=path.join(execFileSync("npm",["root","-g"],{shell:WIN}).toString().trim(),"playwright","index.js");if(fs.existsSync(p))env={OF_PLAYWRIGHT:p};}catch{/* no global Playwright */}
  }
  const r=await run(["tests/ui-smoke.mjs"],{env});
  const l=lines(r.out);
  add("browser smoke",r.code===0?"ok":r.code===2?"skip":"fail",l.filter(x=>/passed|SKIPPED/.test(x)).pop()||l.pop()||"",r,r.code===1?l.filter(x=>/FAIL|Error/.test(x)).slice(0,15):[]);
  const v=await run(["tests/visual.mjs"],{env}),vl=lines(v.out);
  add("visual check",v.code===0?"ok":v.code===2?"skip":"fail",vl.filter(x=>/passed|SKIPPED/.test(x)).pop()||vl.pop()||"",v,v.code===1?vl.filter(x=>/^(CHANGED|BROKEN|Pictures)|Error/.test(x)):[]);
}

/* ---- report ---- */
const summary=results.map(r=>`${r.state.padEnd(4)}  ${r.name.padEnd(20)}  ${r.info}  (${r.s}s)`).join("\n");
const failed=results.filter(r=>r.state==="fail");
write("report.md",`# QA report\n\n\`\`\`\n${summary}\n\`\`\`\n`+results.filter(r=>r.state!=="ok"&&r.out).map(r=>`\n## ${r.name}\n\n\`\`\`\n${r.out.slice(-20000)}\n\`\`\`\n`).join(""));
console.log(summary);
for(const r of failed)if(r.show.length)console.log(`\n--- ${r.name}\n${r.show.join("\n")}`);
console.log(`\n${failed.length?failed.length+" check(s) FAILED":"all checks passed"} · full report: tools/.qa/report.md`);
process.exitCode=failed.length?1:0;
