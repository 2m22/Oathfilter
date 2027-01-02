/* Logic tests: size limits of what a visitor downloads, and of single source files. gzip in KB, close to what the host sends.
   Over a limit? First look for the cause (a library, a copied table, a picture in the code). Raise the number only on purpose. */
import {readFileSync,readdirSync} from "node:fs";
import {gzipSync} from "node:zlib";
import {ok} from "./lib.mjs";

const ROOT=new URL("../",import.meta.url),list=(d,re)=>readdirSync(new URL(d+"/",ROOT)).filter(f=>re.test(f)).map(f=>d+"/"+f);
const read=f=>readFileSync(new URL(f,ROOT)),kb=n=>Math.ceil(n/1024),gz=l=>kb(l.reduce((n,f)=>n+gzipSync(read(f)).length,0));
const js=list("js",/\.js$/);
const max=(name,size,limit)=>ok(size<=limit,`${name}: ${size} KB, limit ${limit} KB`);

max("index.html",gz(["index.html"]),22);
max("own scripts together",gz(js),300);
max("own styles (css/theme.css)",gz(["css/theme.css"]),36);
max("phone styles (css/phone.css)",gz(["css/phone.css"]),8);
max("libraries together",gz(list("vendor",/\.js$/)),90);
/* every patch adds data: room to grow, so a normal patch never stops here */
max("game data together",gz(list("data",/\.json$/)),120);
for(const f of list("lang",/\.json$/))max(f,gz([f]),90);
/* one file, one job: no new all-in-one file (templates.js is generated) */
for(const f of js)max(f,kb(read(f).length),f==="js/templates.js"?80:48);
