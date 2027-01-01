/* Sound preview of a rule. */
import {$} from "./dom.js";

/* Sound preview: plays assets/sounds/<name>.ogg (or .mp3 / .wav) for the chosen sound. The game's own audio is not part of this repository; copy the files there to hear them.
   Paths resolve against the page (document.baseURI), so they work on GitHub Pages under /Oathfilter/ and /Oathfilter/test/. A found file is remembered per sound. */
const SND_FILE={1:"chime",2:"soft",3:"jewel",4:"wind"},SND_EXT=["ogg","mp3","wav"],SND_URL={};
const sndUrl=(n,ext)=>new URL("assets/sounds/"+n+"."+ext,document.baseURI).href;
/* finds the first file that loads; resolves to an Audio element or null */
function sndFind(n){
  if(SND_URL[n]!==undefined)return Promise.resolve(SND_URL[n]?new Audio(SND_URL[n]):null);
  return new Promise(done=>{let i=0;const next=()=>{if(i>=SND_EXT.length){SND_URL[n]=null;done(null);return;}
    const u=sndUrl(n,SND_EXT[i++]),a=new Audio();let settled=false;
    a.addEventListener("canplaythrough",()=>{if(settled)return;settled=true;SND_URL[n]=u;done(a);},{once:true});
    a.addEventListener("error",()=>{if(settled)return;settled=true;next();},{once:true});
    a.preload="auto";a.src=u;a.load();};next();});
}
async function playRuleSound(v){
  const msg=$("#sndMsg"),say=t=>{if(msg)msg.textContent=t;};
  if(v===255){say("Auto uses the game's default sound for the action. Pick a named sound to hear it here.");return;}
  if(v===0){say("Silent plays nothing.");return;}
  const n=SND_FILE[v];if(!n){say("No preview for this sound.");return;}
  let a=null;try{a=await sndFind(n);}catch(e){a=null;}
  if(!a){say("No sound file found. Put the game's “"+n+"” sound at assets/sounds/"+n+".ogg to hear it here.");return;}
  say("");
  try{a.currentTime=0;await a.play();}
  catch(e){say(e&&e.name==="NotAllowedError"?"The browser blocked playback. Click Play again.":"The sound could not be played in this browser.");}
}

export {playRuleSound};
