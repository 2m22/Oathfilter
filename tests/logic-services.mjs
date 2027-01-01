/* Logic tests: backup, account, feedback, usage counters, crash reports. */
import {readFileSync} from "node:fs";
import * as CFG from "../js/config.js";
import {ok,eq} from "./lib.mjs";

/* ---- usage counters (js/stats.js): off without a url, on the test site and for test browsers, bundled, areas once ---- */
{ const {createStats}=await import("../js/stats.js"),sent=[];
  const make=(url,pathname,robot)=>createStats({url,robot,page:{hostname:"2m22.github.io",pathname},send:(u,b)=>sent.push(JSON.parse(b).c),lang:()=>"de"});
  eq(new URL(CFG.STATS.url).origin,"https://oathfilter-public.mathiesjng.workers.dev","the usage counters go to the counter service");
  [make("","/Oathfilter/"),make("https://x/count","/Oathfilter/test/"),make("https://x/count","/Oathfilter/",true)].forEach(s=>{s.copy("uber");s.area("quick");s.flush();});
  eq(sent.length,0,"nothing is sent without a url, from the test site or by a test browser");
  const s=make("https://x/count","/Oathfilter/");s.area("quick");s.area("quick");s.copy("uber");s.copy("uber");s.flush();s.area("quick");s.flush();
  eq(JSON.stringify(sent),JSON.stringify([{"area:quick":1,copy:2,"strict:uber":2,"lang:de":1}]),"one bundle, areas and language once per tab"); }
/* ---- crash reports (js/errors.js): off without a url, on the test site and for test browsers, only our own code, no filter content, capped ---- */
{ const {createErrorReporter,browserName}=await import("../js/errors.js"),sent=[],O="https://2m22.github.io";
  const make=(url,pathname="/Oathfilter/",robot=false)=>createErrorReporter({url,robot,page:{hostname:"2m22.github.io",origin:O,pathname},send:(u,b)=>sent.push(JSON.parse(b)),build:"abc",browser:"Firefox 140, Windows"});
  const err=(message,stack)=>({name:"TypeError",message,stack}),at=f=>"    at x ("+O+"/Oathfilter/"+f+")";
  make("")(err("x",at("js/app.js?v=1:2:3")));make("https://x/error","/Oathfilter/test/")(err("x",O+"/Oathfilter/test/js/app.js:2:3"));make("https://x/error","/Oathfilter/",true)(err("x",at("js/app.js:2:3")));
  eq(sent.length,0,"no crash report without a url, from the test site or by a test browser");
  const r=make("https://x/error");
  r(err("x is null",at("vendor/vue-3.5.46.runtime.esm-browser.prod.js:1:9")+"\n"+at("js/app.js?v=ab12:10:5")));r(err("x is null",at("js/app.js?v=ab12:10:5")));
  eq(JSON.stringify(sent),JSON.stringify([{m:"TypeError: x is null",p:"js/app.js:10:5",v:"abc",b:"Firefox 140, Windows"}]),"a crash is reported once, with the place in our own code");
  r(err("x","at y (chrome-extension://abc/js/app.js:1:1)"));r("Script error.",":0:0");r(err("Failed to fetch",at("js/app.js:1:1")));r(undefined);
  eq(sent.length,1,"extensions, foreign scripts and lost connections are not reported");
  r(err('bad "1,13,my secret rule" in BOFILTER:1,-1|1,2 \'foo\'',"x@"+O+"/Oathfilter/js/loot.js?v=1:7:8"));
  eq(sent[1].m+" "+sent[1].p,"TypeError: bad \"…\" in BOFILTER… 'foo' js/loot.js:7:8","quoted text and filter codes are removed, Firefox stacks work");
  r("plain",O+"/Oathfilter/js/a.js:1:1");r("more",O+"/Oathfilter/js/b.js:1:1");eq(sent.length,3,"at most three reports per page view");
  eq(browserName("Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537.36 Edg/140.0"),"Edge 140, Windows","browser name and main version only");
  eq(CFG.ERRORS.url,new URL(CFG.STATS.url).origin+"/error","crash reports go to the counter service");
  ok(CFG.ERRORS.url===""||/crash report/i.test(readFileSync(new URL("../privacy.html",import.meta.url),"utf8")),"crash reports stay off until the privacy page names them"); }

/* ---- 1-click backup (js/backup.js) ---- */
{ const B=await import("../js/backup.js"),E=await import("../js/filter-engine.js");
  const mem=(o={})=>({o,getItem:k=>k in o?o[k]:null,setItem(k,v){o[k]=String(v);},removeItem(k){delete o[k];}});
  const code=E.encode({preset:"-1",rules:[E.newRule({}),E.newRule({})]});
  const src=mem({"oathfilter4":code,"oathfilter-modules":'[{"id":"a","name":"n","c":"x"}]',"oathfilter-lang":"de","oathfilter-share-cache":"[]","other":"x"});
  const known={a:id=>id in E.LINEN,b:id=>id in E.BASEN||id in E.BASE_BY_ID,rn:id=>id in E.REDN};
  const unknown=rs=>B.unknownIdRules(rs,E.mlist,known),check={decode:E.decode,maxRules:CFG.MAX_RULES,unknown};
  const text=B.makeBackup(src,"2026-12-08T09:00:00Z",104),p=B.readBackup(text,check);
  ok(p.ok&&p.rules===2&&p.modules===0&&p.badModules===1&&p.build===104,"backup: counts rules, an unreadable module and the data build");
  ok(!/share-cache|"other"/.test(text),"backup: only the listed keys");
  eq(B.backupName("2026-12-08T09:05:00Z"),"oathfilter-backup-2026-12-08-0905.json","backup: file name");
  const dst=mem({"oathfilter-names":"old","oathfilter4":"old","keep":"1"});
  ok(B.applyBackup(dst,p.data),"backup: restore succeeds");
  ok(dst.o.oathfilter4===code&&dst.o["oathfilter-lang"]==="de"&&!("oathfilter-names" in dst.o)&&dst.o.keep==="1","backup: restore replaces the listed keys only");
  const full=mem({"oathfilter4":"old"}),set=full.setItem.bind(full);let n=0;full.setItem=(k,v)=>{if(++n===2)throw new Error("quota");set(k,v);};
  ok(!B.applyBackup(full,p.data)&&full.o.oathfilter4==="old"&&!("oathfilter-modules" in full.o),"backup: a failed restore changes nothing");
  for(const bad of ["","{","{}",JSON.stringify({app:"oathfilter",v:1,data:{}}),JSON.stringify({app:"oathfilter",v:1,data:{oathfilter4:5}}),JSON.stringify({app:"oathfilter",v:1,data:{oathfilter4:"nonsense"}}),JSON.stringify({app:"oathfilter",v:2,data:{oathfilter4:code}})])
    ok(!B.readBackup(bad,check).ok,"backup: rejects "+bad.slice(0,40));
  const why=t=>B.readBackup(t,check).why,wrap=(d,v=1)=>JSON.stringify({app:"oathfilter",v,data:d});
  eq([why("{"),why("{}"),why(wrap({oathfilter4:code},2)),why(wrap({}))].join(),"json,foreign,newer,damaged","backup: says why a file is refused");
  /* what the person made comes back byte for byte: rule order, umlauts, Gems, Idols, ids with capitals */
  const full4=E.decode("BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a=life+Area|1,17,4,0,0,3,0,0,0,255|1,0,4,0,0,2,0,0,0,255,3:a=mana").filter,c4=E.encode(full4);
  const rich={oathfilter4:c4,"oathfilter-names":JSON.stringify({c:c4,n:["Äxte & Öl “ß”","Gems 💎",""]}),"oathfilter-lists":'{"a":[{"n":"Idole","ids":["x"]}]}',"oathfilter-easy":'{"m":"easy"}',"oathfilter-modules":JSON.stringify([{id:"m1",name:"Überblick",c:c4}])};
  const rp=B.readBackup(B.makeBackup(mem({...rich}),"2026-12-08T09:00:00Z",104),check),out=mem({});B.applyBackup(out,rp.data);
  eq(JSON.stringify(out.o),JSON.stringify(rp.data),"backup: restore writes exactly the saved strings");
  ok(Object.keys(rich).every(k=>out.o[k]===rich[k])&&rp.rules===3&&rp.modules===1&&rp.unknown===0&&!rp.over&&!rp.badParts,"backup: lossless round trip, nothing reported");
  /* structural validation of oathfilter-lists in readBackup() */
  for(const badList of ['[]','{"a":"not-array"}','{"a":["x"]}','{"a":[{"n":"no-ids"}]}','{"a":[{"n":"bad-ids","ids":"life"}]}','{"a":[{"n":123,"ids":["life"]}]}','{"a":[{"n":"non-str-id","ids":[1]}]}']){
    const rBad=B.readBackup(wrap({oathfilter4:c4,"oathfilter-lists":badList}),check);
    ok(rBad.ok&&rBad.badParts===1,"backup: flags malformed oathfilter-lists: "+badList);
  }
  /* decode() length limit and linear-time parsing */
  { const RF=await import("../js/rule-format.js");
    let limErr="";
    try{RF.decode("BOFILTER:1,-1"+"|1,0,0,0,0,1,0,0,0,255".repeat(Math.ceil(RF.DECODE_MAX_CHARS/20)+5));}catch(e){limErr=e.message;}
    ok(/too long/i.test(limErr),"decode: rejects oversized filter code with a clean error message");
    const bigCode="BOFILTER:1,-1"+"|1,0,0,0,0,1,0,0,0,255".repeat(1000)+"|1,bad,0";
    const bigDec=RF.decode(bigCode);
    eq(bigDec.filter.rules.length,1001,"decode: parses 1001 rules cleanly");
    ok(bigDec.warn.some(w=>w.includes("unreadable fields")),"decode: still reports unreadable fields on large filters"); }
  const odd=B.readBackup(wrap({oathfilter4:"BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a=no_such_line|1,0,4,0,0,2,0,0,0,255,3:b=no_such_base","oathfilter-easy":"{cut"}),check);
  ok(odd.ok&&odd.unknown===2&&odd.badParts===1,"backup: unknown ids and unreadable parts are reported, not dropped");
  const many=E.encode({preset:"-1",rules:Array.from({length:203},()=>E.newRule({}))});
  eq(B.readBackup(wrap({oathfilter4:many}),check).over,3,"backup: rules over the limit are reported");
  { const w=B.readBackup(wrap({oathfilter4:"BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a="+Array.from({length:CFG.MAXL.a+1},()=>"life").join("+")}),check),x=B.readBackup(wrap({oathfilter4:"BOFILTER:1,-1|1,x,4"}),check);
    ok(w.wide===1&&x.bad===1,"backup: list limit and unreadable fields are reported (matched against the decoder's warnings)"); }
  /* the check must not flag anything the page itself offers */
  ok(E.PRESETS.length>3,"backup: built-in presets found");
  eq(E.PRESETS.reduce((n,x)=>n+unknown(x.build().rules),0),0,"backup: no unknown ids in the built-in presets");
  { let n=0,bad=0;
    for(const k of ["leveling","endgame","uber"])for(const lv of [0,1,2]){const g=E.easyGen(E.ezSane({...E.ezPreset(k,E.ezDef()),gems:lv}));const rs=Array.isArray(g)?g:g.rules;n+=rs.length;bad+=unknown(rs);}
    ok(n>20&&bad===0,"backup: no unknown ids in generated Easy Mode filters ("+n+" rules, "+bad+" flagged)"); }
}

/* ---- player account (js/account-data.js; the sync itself: tests/logic-account.mjs) ---- */
{ const A=await import("../js/account-data.js"),E=await import("../js/filter-engine.js");
  const at=(origin,pathname)=>A.accountSite({origin,pathname});
  eq([at("https://2m22.github.io","/Oathfilter/test/"),at("http://localhost:5500","/index.html"),at("https://2m22.github.io","/Oathfilter/"),at("https://2m22.github.io","/other/test/")].join(),"test,local,main,","account: on the live page, the test page and localhost, nowhere else");
  const r=E.newRule();r.name="Mine";const text=A.filterData({preset:"-1",rules:[r]},E.encode),g=A.readFilterData(text,E.decode);
  ok(g&&g.filter.rules.length===1&&g.filter.rules[0].name==="Mine","account: a saved filter comes back with its rule names");
  ok(A.readFilterData("{}",E.decode)===null&&A.readModuleData('{"id":"x"}',E.decode)===null,"account: unreadable account data is refused");
  const it=(rev,deleted)=>({rev,deleted:!!deleted});
  eq([A.syncStep({},false),A.syncStep({rev:2},true,it(3,1)),A.syncStep({rev:2},true,it(2)),A.syncStep({rev:2},false,it(2)),A.syncStep({rev:2},true,it(3)),A.syncStep({rev:2},false,it(3)),A.syncStep({},false,it(1))].join(),
    "push,push,none,push,pull,both,both","account sync: only an unchanged local filter is replaced without asking");
  ok(/automatic sync/.test(readFileSync(new URL("../privacy.html",import.meta.url),"utf8")),"account sync: the privacy page names it");
  ok(!(await import("../js/backup.js")).BACKUP_KEYS.some(k=>k.startsWith("oathfilter-account")||k==="oathfilter-sync"),"account: the sign-in is not in backup files"); }

/* ---- feedback (js/feedback.js) ---- */
{ const F=await import("../js/feedback.js");
  const mem=()=>{const o={};return{o,getItem:k=>k in o?o[k]:null,setItem(k,v){o[k]=String(v);},removeItem(k){delete o[k];}};};
  eq(Object.keys(F.CATEGORIES).join(","),"bug,rule,ocr,idea","feedback: categories as the worker expects");
  ok(F.untouched("")&&F.untouched(F.CATEGORIES.bug.template)&&!F.untouched("my own text"),"feedback: template counts as untouched");
  { const de={"What happened?":"Was ist passiert?","What did you expect?":"Was hast du erwartet?","Steps to reproduce:":"Schritte:"},tx=x=>de[x]||x;
    eq(F.templateText("bug",tx),"Was ist passiert?\n\nWas hast du erwartet?\n\nSchritte:\n","feedback: template is translated line by line, line breaks stay");
    ok(F.untouched(F.templateText("bug",tx),tx)&&F.untouched(F.templateText("bug"),tx)&&!F.untouched("Mein eigener Text",tx),"feedback: a translated template counts as untouched too"); }
  const ctx={build:104,mode:"adv",lang:"de",rules:201,modules:["gems"],viewport:"1920x1080"},img={type:"image/webp",data:"AAAA"};
  const a=F.payload({category:"bug",message:" hi ",context:ctx,snapshot:img,useSnapshot:false,ocr:img,useOcr:false,website:""});
  ok(a.message==="hi"&&!("snapshot" in a)&&!("ocr" in a)&&a.context.build==="104"&&a.context.mode==="advanced"&&a.context.rules===201,"feedback: images are left out without opt-in");
  const b=F.payload({category:"bug",message:"hi",context:ctx,snapshot:img,useSnapshot:true,ocr:img,useOcr:true,website:""});
  ok(b.snapshot===img&&b.ocr===img,"feedback: images go along with opt-in");
  eq([200,201,202,400,403,413,415,429,404,500,502,503,0].map(F.outcome).join(","),"sent,sent,sent,reject,reject,size,reject,limit,queue,queue,queue,queue,queue","feedback: each answer of the service");
  { const info={};eq(await F.send("u",{},async()=>({status:429,headers:{get:()=>"120"}}),info),"limit","feedback: rate limit");eq(info.wait,120,"feedback: waiting time is read"); }
  { const m=mem(),pic={type:"image/webp",data:"A".repeat(160000)};
    for(let i=0;i<4;i++)F.keep(m,{message:"p"+i,snapshot:pic,ocr:pic});
    ok(m.o["oathfilter-feedback-queue"].length<=CFG.FEEDBACK.queueBytes&&F.queued(m).length===4&&F.queued(m)[3].snapshot&&!F.queued(m)[0].snapshot,"feedback: the queue stays within its size, oldest pictures go first");
    eq(F.keep(mem(),{message:"x",snapshot:{type:"image/webp",data:"A".repeat(700000)}}),"text","feedback: a message too big for the queue keeps its text");
    const info={};await F.flush(m,"u",async()=>({status:429}),info);eq(F.queued(m).length,4,"feedback: a rate limit keeps the queue");
    eq(await F.flush(m,"u",async()=>({status:400}),info),0,"feedback: refused messages are not counted as sent");eq(info.dropped,4,"feedback: and are reported"); }
  const res=s=>async()=>({status:s});
  eq(await F.send("u",a,res(202)),"sent","feedback: sent");
  eq(await F.send("u",a,async()=>{throw new Error("net");}),"queue","feedback: network error is kept");
  const st=mem();ok(F.keep(st,a)&&F.queued(st).length===1,"feedback: kept in the browser");
  for(let i=0;i<9;i++)F.keep(st,{...a,message:"m"+i});
  ok(F.queued(st).length===5&&F.queued(st)[4].message==="m8","feedback: only the newest 5 are kept");
  const small=mem(),set=small.setItem.bind(small);small.setItem=(k,v)=>{if(v.includes('"snapshot"'))throw new Error("quota");set(k,v);};
  ok(F.keep(small,b)&&!F.queued(small)[0].snapshot,"feedback: without room the images are dropped, the text is kept");
  await F.flush(st,"u",res(503));eq(F.queued(st).length,5,"feedback: outage keeps everything");
  eq(await F.flush(st,"u",res(202)),5,"feedback: all sent later");eq(F.queued(st).length,0,"feedback: queue empty");
}
