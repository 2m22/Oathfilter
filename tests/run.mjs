/* Logic tests, plain Node, no dependencies:
     node tests/run.mjs               all topics
     node tests/run.mjs codes easy    only tests/logic-codes.mjs and tests/logic-easy.mjs
   One file per topic: tests/logic-<topic>.mjs. New files are found on their own, there is no list to edit. Each file runs in
   its own process, several at once, so no topic can change the result of another. A file also runs alone: node tests/logic-codes.mjs */
import {spawn} from "node:child_process";
import {readdirSync} from "node:fs";
import {availableParallelism} from "node:os";
import {fileURLToPath} from "node:url";

const DIR=fileURLToPath(new URL(".",import.meta.url));
const all=readdirSync(DIR).map(f=>/^logic-(.+)\.mjs$/.exec(f)?.[1]).filter(Boolean).sort();
const want=process.argv.slice(2),bad=want.filter(t=>!all.includes(t));
if(bad.length||!all.length){console.error(`FAIL: no such topic: ${bad.join(", ")}\nTopics: ${all.join(", ")}`);process.exit(1);}
const topics=want.length?all.filter(t=>want.includes(t)):all;

const runFile=t=>new Promise(done=>{
  const p=spawn(process.execPath,[DIR+`logic-${t}.mjs`],{stdio:["ignore","pipe","pipe"]});let out="",err="";
  p.stdout.setEncoding("utf8").on("data",d=>{out+=d;});p.stderr.setEncoding("utf8").on("data",d=>{err+=d;});
  p.on("error",e=>{err+=e.message+"\n";});
  p.on("close",code=>{
    const m=/^(\d+) passed, (\d+) failed\n?$/m.exec(out),r={t,passed:m?+m[1]:0,failed:m?+m[2]:0,err,out:m?out.replace(m[0],""):out};
    /* a file that stops early or checks nothing is a failure, never a silent gap */
    if(!r.failed&&(code!==0||!r.passed)){r.failed=1;r.err+=`FAIL: tests/logic-${t}.mjs ${code!==0?"stopped early (exit "+code+")":"ran no tests"}\n`;}
    done(r);});
});

const results=[],queue=topics.slice();
await Promise.all(Array.from({length:Math.min(availableParallelism(),queue.length)},async()=>{while(queue.length)results.push(await runFile(queue.shift()));}));
results.sort((a,b)=>topics.indexOf(a.t)-topics.indexOf(b.t));
for(const r of results){process.stdout.write(r.out);process.stderr.write(r.err);if(r.failed)console.error(`   in tests/logic-${r.t}.mjs`);}
const sum=k=>results.reduce((n,r)=>n+r[k],0);
console.log(sum("passed")+" passed, "+sum("failed")+" failed");
process.exitCode=sum("failed")?1:0;
