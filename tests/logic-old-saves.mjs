/* Logic test: what a player saved in the browser with an older version still opens, and nothing of it is lost.
   tests/fixtures/old-saves.json: 10 versions of the page (24.11. to 31.12.2026), 4 saves each, written by the code of that day:
   Leveling picks, Uber Strict with own looks, an imported build (with line ids of before patch 132), and an own filter with rule names.
   "same": this version saved exactly what an earlier day did. Never edit an entry; a new storage format gets new entries. */
import {readFileSync} from "node:fs";
import {EZ,LINEN,MAX_RULES,REDN,BASE_BY_ID,decode,encode,easyGen,ezHashF,ezLinked,ezRestore,ezSave,ezSnap,ezUseStorage,setF} from "../js/filter-engine.js";
import {BACKUP_KEYS,applyBackup,makeBackup,readBackup} from "../js/backup.js";
import {ok,eq} from "./lib.mjs";

const all=JSON.parse(readFileSync(new URL("fixtures/old-saves.json",import.meta.url),"utf8"));
ok(all.length===40,"all 40 old saves are there ("+all.length+")");
const store=o=>({o:{...o},getItem(k){return this.o[k]??null;},setItem(k,v){this.o[k]=String(v);},removeItem(k){delete this.o[k];}});
/* settings whose stored value is read as another one today, on purpose */
const MOVED={rl:v=>v===90?84:v};
for(const e of all){
  const at=`${e.what} of ${e.day} (${e.commit})`,old=e.storage||all.find(x=>x.day===e.same&&x.what===e.what).storage,st=store(old);
  /* the filter itself: the same code, byte for byte */
  const f=decode(old.oathfilter4).filter;eq(encode(f),old.oathfilter4,at+": the filter code stays as it was");
  const nm=JSON.parse(old["oathfilter-names"]);
  ok(nm.c===encode(f)&&nm.n.length===f.rules.length,at+": the rule names still belong to the filter");
  /* the Quick Setup choices */
  const was=JSON.parse(old["oathfilter-easy"]);ezUseStorage(st);setF(f);
  eq([EZ.m,EZ.h,EZ.r,EZ.w].join(),[was.m,was.h,was.r,was.w||0].join(),at+": page mode and link to the filter");
  eq(ezLinked(),e.what!=="own",at+": still known as "+(e.what==="own"?"the player's own filter":"made by Quick Setup"));
  for(const [k,v] of Object.entries(was.s)){if(k==="bld"||v===null)continue;
    /* picks and keeps: what was on stays on; everything else is equal */
    if(k==="arch"||k==="keep")eq(Object.keys(v).filter(x=>x!=="tsw"&&v[x]&&!EZ.s[k][x]).join(),"",at+": "+k+" keeps every choice"); /* tsw (Truesworn) is gone on purpose: no such items in the game */
    else eq(JSON.stringify(EZ.s[k]),JSON.stringify(MOVED[k]?MOVED[k](v):v),at+": the choice "+k);}
  if(was.s.bld){const b=EZ.s.bld,o=was.s.bld,n=x=>x.g.reduce((t,g)=>t+g[1].length,0);
    ok(!!b&&n(b)===n(o)&&n(b)>10,at+": every line of the build is kept");
    eq(b.g.flatMap(g=>g[1].map(l=>l[0])).filter(id=>!LINEN[id]).join(),"",at+": no line of the build is unknown today");
    eq(b.u.filter(i=>!REDN[i]).concat((b.b||[]).flatMap(x=>x[1]).filter(i=>!BASE_BY_ID[i])).join(),"",at+": its Uniques and bases are known");}
  const g=easyGen(EZ.s);ok(g.rules.length>5&&g.rules.length<=MAX_RULES,at+": the choices still make a filter ("+g.rules.length+" rules)");
  /* saving, undo and the backup file change nothing */
  const s1=JSON.stringify(ezSnap());ezSave();ezUseStorage(st);eq(JSON.stringify(ezSnap()),s1,at+": saved and opened again, the choices are the same");
  ezRestore({e:JSON.parse(s1)});eq(JSON.stringify(ezSnap()),s1,at+": undo brings back the same choices");
  const back=readBackup(makeBackup(store(old),"2027-01-02T00:00:00Z",1),{decode,unknown:()=>0,maxRules:MAX_RULES}),to=store({});
  ok(back.ok&&!back.badParts&&applyBackup(to,back.data)&&BACKUP_KEYS.every(k=>to.getItem(k)===(old[k]??null)),at+": a backup holds it unchanged");
}
ok(all.some(e=>e.storage&&/attack_speed_local/.test(e.storage["oathfilter-easy"])),"the old builds use line ids of before patch 132");
