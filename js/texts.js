/* Texts that name a limit: the English text is a template with {placeholders}; the numbers come from config.js.
   The same template is the ui3 key in lang/*.json, so a translation carries the placeholders too and never a fixed number.
   fill() is the one place where placeholders are replaced. */
import {MAX_RULES,MAXL} from "./config.js";

/* the limit values a text may name */
export const LIMITS=Object.freeze({maxRules:MAX_RULES,maxLines:MAXL.a,maxBases:MAXL.b,maxReds:MAXL.rn,maxNotLines:MAXL.na});

/* Replace {name} with vars[name] where vars has that name; any other {placeholder} (such as {n} or {name}) stays as it is.
   One pass: a value that itself contains {...} is not filled again. */
export function fill(text,vars){
  const v=vars||{};
  return String(text).replace(/\{(\w+)\}/g,(m,k)=>Object.prototype.hasOwnProperty.call(v,k)&&v[k]!==undefined&&v[k]!==null?String(v[k]):m);
}

/* the templates (English, also the ui3 keys) */
export const LIMIT_TEXTS=Object.freeze({
  /* per rule list over its limit, by MORE key; {n} = rule number, {m} = entries */
  issue:Object.freeze({
    a:"Rule {n}: {m} named affixes, the game allows {maxLines} per rule.",
    b:"Rule {n}: {m} bases, the game allows {maxBases} per rule.",
    rn:"Rule {n}: {m} reds, the game allows {maxReds} per rule.",
    na:"Rule {n}: {m} not-these affixes, the game allows {maxNotLines} per rule."
  }),
  /* {n} = rules in the shared filter / pasted code */
  moduleOver:"This filter has {n} rules. A module can hold up to {maxRules}, the game's limit. Use Replace my filter, then remove or merge rules.",
  importOver:"This code has {n} rules. The game only uses the first {maxRules}. Load it, then remove or merge rules before you copy it.",
  hero:"Runs in your browser. Up to {maxRules} rules. Your filter only goes to a server when you share it or save it to your account."
});
/* the translated templates (each one is a ui3 key in every lang file) */
export const UI3_LIMIT_KEYS=Object.freeze([...Object.values(LIMIT_TEXTS.issue),LIMIT_TEXTS.moduleOver,LIMIT_TEXTS.importOver,LIMIT_TEXTS.hero]);
/* the list limits in one phrase (import notes, English only) */
export const LIST_LIMITS="{maxLines} named affixes, {maxBases} bases, {maxReds} reds, {maxNotLines} not-these affixes";

/* Fill the limit placeholders in the static page once at start (text nodes and title / aria-label / placeholder).
   Runs before the page translation, so a translated key with the same placeholders still matches. */
export function fillPage(root,vars){
  const v=vars||LIMITS,doc=root&&root.ownerDocument||root;
  if(!root||!doc||!doc.createTreeWalker)return 0;
  let n=0;const has=s=>s&&s.indexOf("{")>=0;
  const w=doc.createTreeWalker(root,4);
  for(let t=w.nextNode();t;t=w.nextNode()){if(has(t.nodeValue)){const x=fill(t.nodeValue,v);if(x!==t.nodeValue){t.nodeValue=x;n++;}}}
  root.querySelectorAll("[title],[aria-label],[placeholder]").forEach(el=>["title","aria-label","placeholder"].forEach(a=>{
    const c=el.getAttribute(a);if(has(c)){const x=fill(c,v);if(x!==c){el.setAttribute(a,x);n++;}}}));
  return n;
}
/* text that goes into HTML */
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
