/* Oathfilter configuration: the one place for game limits, the data version and app limits.
   No imports, so the browser and the Node tests load this file as it is. Other modules import from here
   (filter-engine.js and modules.js re-export the old names, so existing imports keep working).
   Texts that name a limit build it from these values; translated texts in lang/*.json still carry the numbers. */

/* ---- services: the test page can use its own copies (own databases), so trying things there never touches real data ---- */
/* main and test share one browser storage, so what belongs to a service (links, sign-in) gets its own key there. */
/* services the test page replaces by their "-test" copy (repo oathfilter-admin, test branch). Not in the list: feedback, so no message
   gets lost, and the account, until the test copy has its own Discord sign-in */
const TEST_COPIES=["oathfilter-share","oathfilter-public"];
const onTest=n=>TEST_COPIES.includes(n)&&/** @type {any} */(globalThis).location?.pathname.startsWith("/Oathfilter/test/"); /* the only look at the page; Node has no location */
const service=n=>"https://"+n+(onTest(n)?"-test":"")+".mathiesjng.workers.dev";

/* ---- game: confirmed in game or in the game's own files ---- */
/* rules per filter: the game cuts a pasted filter silently after this rule (in game, 25.11.2026) */
export const MAX_RULES=200;
/* list limits per rule (Patch 87; a=12 per Mathies, Patch 87 was 6): named lines (a), bases (b), reds (rn), not-these lines (na) */
export const MAXL=Object.freeze({a:12,b:12,rn:12,na:6});
/* highest T{n} or better the game's Tier list offers (Any, T1 lines, T2-T5 or better, T0 lines; checked 01.12.2026). t=6 is the T0 lines entry, not a tier number */
export const EZ_TMAX=5;
/* item level / Rupture Level steps offered in the level pickers */
export const LVSTEPS=Object.freeze([10,20,30,40,50,60,68,70,75,80,84,90]);

/* ---- data version of the item lists in filter-engine.js ---- */
export const DATA_BUILD=Object.freeze({build:135,source:"Broken Oath public API (patch 135)",read:"2027-01-02",apiChecked:135});

/* ---- app limits (this page, not the game) ---- */
/* rules a build import may write before it falls back to chunking (the Easy Mode limit stays MAX_RULES) */
export const BUILD_RULES=100;
/* rules a code from outside (link, import, module, backup, account) may hold. Far above the game's 200, so an over-full filter still opens; beyond it the page would hang. The player's own saved filter has no such limit. */
export const LOAD_RULES=1000;
/* rule name length (names live in localStorage and share data only, never in the game code) */
export const NAME_MAX=40;
/* own modules kept in this browser (store "oathfilter-modules"; also the limit when a shared filter is saved as a module) */
export const MODULE_MAX=50;
/* old store "oathfilter-saved": only moved into the modules once, kept here so its value is not lost */
export const LEGACY_SAVED_MAX=50;
/* condition tags shown on a rule row before "+N more" */
export const TAG_SHOW_MAX=4;
/* share links: the share service, name lengths, the longest filter code the service takes (MAX_BOFILTER there), and the cap for an unpacked offline link (a 200 rule filter with names is about 30 KB) */
export const SHARE=Object.freeze({url:service("oathfilter-share"),keyEnd:onTest("oathfilter-share")?"-test":"",nameMax:40,byMax:30,codeMax:20000,maxUnpacked:262144});

/* player account (js/account.js). The privacy page names what it stores.
   dataMax and nameMax are the service's limits. */
export const ACCOUNT=Object.freeze({on:true,key:"oathfilter-account"+(onTest("oathfilter-account")?"-test":""),url:service("oathfilter-account"),dataMax:40000,nameMax:40});

/* feedback form: its own service (mail only) and the limits it enforces. on:true shows the footer button. */
export const FEEDBACK=Object.freeze({on:true,url:service("oathfilterfeedback"),
  path:"/feedback",textMax:4000,imageMax:122880,imageWidth:1280,queueMax:5,queueBytes:600000});

/* anonymous usage counters (js/stats.js). Empty url = off: set it to the oathfilter-public worker (".../count")
   only once the privacy page names these counters. */
export const STATS=Object.freeze({url:service("oathfilter-public")+"/count"});

/* crash reports (js/errors.js), named on the privacy page. Empty url = off. */
export const ERRORS=Object.freeze({url:service("oathfilter-public")+"/error"});

/* ---- libraries loaded only when needed ---- */
export const CDN=Object.freeze({tesseract:"vendor/tesseract-5.1.1.min.js"});
