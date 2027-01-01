// Replaces 'unsafe-inline' in the script-src of a page by the SHA-256 hashes of its inline scripts (the import map).
//   node tools/csp-hash.mjs _site/index.html      (the deploy, after the build id is in; the hash depends on it)
// tests/ui-smoke.mjs serves the page through withHash() too, so it runs under the rules of the live page.
import crypto from "node:crypto";
import fs from "node:fs";
import {pathToFileURL} from "node:url";

export function withHash(html){
  const inline=[...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)]
    .map(m=>"'sha256-"+crypto.createHash("sha256").update(m[1]).digest("base64")+"'");
  const out=html.replace(/(<meta http-equiv="Content-Security-Policy" content="[^"]*script-src [^;"]*)'unsafe-inline'/,(m,a)=>a+inline.join(" "));
  if(!inline.length||out===html)throw new Error("csp-hash: no inline script or no 'unsafe-inline' in script-src");
  return out;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const f=process.argv[2];
  fs.writeFileSync(f,withHash(fs.readFileSync(f,"utf8")));
  console.log("csp-hash: "+f);
}
