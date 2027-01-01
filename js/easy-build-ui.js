/* Quick Setup: the markup of its controls. */
import {EZ_MORE} from "./intro.js";
import {SECTION_NAMES} from "./ergo.js";
import {EZ_T0,EZ_IDOLSZ,EZ_IDOLG,EZ_IDOLN,EZ_ARCH,EZ_GRP,LINEN,EZ_PRESETS,EZ_PRE_IDS,cleanLineText} from "./filter-engine.js";
import {li,$} from "./dom.js";
import {esc} from "./texts.js";
import {hb} from "./page-prep.js";

/* ---- controls ---- */
const EZ_CI={attack:'<path d="M4 20 15 9M13 5l6 6M15 9l5-5"/>',spell:'<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',minion:'<path d="M12 3a7 7 0 0 0-5 12v4h10v-4a7 7 0 0 0-5-12z"/><path d="M9.500 11h.01M14.500 11h.01M10 19v-3M14 19v-3"/>',melee:'<path d="M5 5l9 9M19 5l-9 9M4 20l4-4M20 20l-4-4"/>',slam:'<path d="M12 3v11M7 9l5 5 5-5M4 20h16"/>',bow:'<path d="M6 4c8 2 8 14 0 16M6 12h14M16 8l4 4-4 4"/>',chain:'<circle cx="5" cy="12" r="2"/><circle cx="19" cy="5.500" r="2"/><circle cx="19" cy="18.500" r="2"/><path d="M7 11l10-4.500M7 13l10 4.500"/>',trap:'<path d="M12 4l8 14H4z"/><path d="M12 10v3"/>',totem:'<path d="M8 3h8v18H8z"/><path d="M8 9h8M8 15h8M11 6h2"/>',channel:'<circle cx="5" cy="12" r="2.500"/><path d="M10 12h11M10 8l10-3M10 16l10 3"/>',orbit:'<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-35 12 12)"/><circle cx="19" cy="7" r="1.500"/>',phys:'<path d="M12 3l8 5v8l-8 5-8-5V8z"/>',fire:'<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 3-6 .5 1.500 1.500 2 2 3 0-3-1-4 0-7z"/>',cold:'<path d="M12 3v18M4 7.500l16 9M20 7.500l-16 9"/>',light:'<path d="M13 2 5 14h6l-1 8 8-12h-6z"/>',pois:'<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',holy:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',bleed:'<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z"/>',ign:'<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 3-6"/><path d="M12 14v4"/>',life:'<path d="M12 20s-8-5-8-11a4.500 4.500 0 0 1 8-2 4.500 4.500 0 0 1 8 2c0 6-8 11-8 11z"/>',armour:'<path d="M12 3l7 3v6c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6z"/>',evasion:'<path d="M3 8h9M3 16h9M5 12h8"/><path d="M15 5l6 7-6 7"/>',es:'<path d="M12 3l7 3v6c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6z"/><path d="M13 8l-3 5h3l-1 3"/>',res:'<path d="M12 3l8 4v5c0 5-4 8-8 9-4-1-8-4-8-9V7z"/><path d="M9 12h6M12 9v6"/>',aoe:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/>',curse:'<path d="M12 3a8 8 0 0 0-5 14v3h10v-3a8 8 0 0 0-5-14z"/><path d="M9 11l2 2M15 11l-2 2"/>',move:'<path d="M4 15l5-5 4 4 7-8M15 6h5v5"/>',mana:'<path d="M12 3l6 9-6 9-6-9z"/><path d="M12 8v8"/>',leech:'<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z"/><path d="M12 11v5M9.500 13.500 12 16l2.500-2.500"/>'};
const EZ_IC={attack:"#cbd5e1",spell:"#a78bfa",minion:"#a3e635",melee:"#fb923c",slam:"#fbbf24",bow:"#4ade80",chain:"#facc15",trap:"#f97316",totem:"#d6a35c",channel:"#38bdf8",orbit:"#818cf8",phys:"#cbd5e1",fire:"#ff7a2f",cold:"#5cd6ff",light:"#ffd21f",pois:"#34d399",holy:"#fde68a",bleed:"#fb4b6a",ign:"#ff9f43",life:"#ff5470",armour:"#7aa7ff",evasion:"#2dd4bf",es:"#60a5fa",res:"#5eead4",aoe:"#a78bfa",curse:"#c084fc",move:"#4ade80",mana:"#818cf8",leech:"#f43f5e"};
const idolChip=t=>{t=cleanLineText(t).replace(/\s*\(.*$/,"");return t.length>46?t.slice(0,44)+"…":t;}; /* chip label: the line text without its explanation in brackets */
const ezBtn=(d,label,ic)=>`<button type="button" class="cb2" data-ez="${d}" aria-pressed="false"${ic&&EZ_IC[ic]?` style="--ic:${EZ_IC[ic]}"`:""}>${ic?ezIco(ic):""}<span>${esc(label)}</span></button>`;
const iaBtn=x=>ezBtn("ia,"+x.id,idolChip(x.t)).replace("</button>","<i class=\"mbtag\">Matches your picks</i></button>"); /* #6: the tag shows only on chips with .mb */
const EZ_ICO={play:'<path d="M5 19 19 5M14 5h5v5M7 17l-3 3"/>',dmg:'<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 3-6 .5 1.5 1.5 2 2 3 0-3-1-4 0-7z"/>',def:'<path d="M12 3l7 3v6c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6z"/>',util:'<path d="M13 2 5 14h6l-1 8 8-12h-6z"/>'};
const ezIco=k=>`<svg class="ezico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EZ_ICO[k]||EZ_CI[k]||""}</svg>`;
const ezChip=k=>{const a=EZ_ARCH.find(x=>x.k===k),io=!(a.ids||[]).length&&(a.idol||[]).length&&!/\(Idols\)/.test(a.n); /* #28: picks without gear lines change Idols only */
  return io?ezBtn("arch,"+a.k,a.n,a.k).replace("</button>","<i class=\"ezio\">Idols only</i></button>"):ezBtn("arch,"+a.k,a.n,a.k);};
const EZ_OPEN=new Set(); /* focus groups opened with More */
/* core chips first; the rest (class ezx) only shows when its group is open or it is picked */
function ezFocusGroup([t,ic,blocks],gi){
  const ks=blocks.flatMap(([bt,k])=>k),core=ks.filter(k=>!EZ_MORE.includes(k));
  const extra=blocks.map(([bt,k])=>[bt||"Skill mechanics",k.filter(x=>EZ_MORE.includes(x))]).filter(b=>b[1].length);
  const n=ks.length-core.length;
  return `<div class="ezg${EZ_OPEN.has(gi)?" open":""}" role="group" aria-label="${esc(t)}"><div class="ezgt">${ezIco(ic)}<span>${esc(t)}</span></div><div class="chips">${core.map(ezChip).join("")}${extra.map(([bt,k])=>`<span class="ezsub">${esc(bt)}</span>${k.map(k=>`<span class="ezx">${ezChip(k)}</span>`).join("")}`).join("")}</div>${n?`<button type="button" class="linkbtn ezmb" data-ezmore="${gi}" data-n="${n}" aria-expanded="${EZ_OPEN.has(gi)}">${EZ_OPEN.has(gi)?"Less":"More ("+n+")"}</button>`:""}</div>`;
}
/* Easy Mode in three steps: 1 strictness (preset), 2 build highlights (picks and an imported build), 3 economy & always keep; then the live drop preview.
   Same settings as before (EZ.s): nothing new is written into the filter code. The "Custom" badge is gone: a formula pill and a Reset link show deviations. */
const EZ_ROWS=()=>[["Playstyle","play",EZ_GRP[0]],["Damage","dmg",EZ_GRP[1]],["Defense & Util","def",[EZ_GRP[2],EZ_GRP[3]]]];
/* Easy Mode colour choice: one select per group the step creates; empty = the generator's own colour (Beam and Sound never change) */
const EZ_COLNAMES={core:"Core-touched",tsw:"Truesworn bases",bases:SECTION_NAMES.bases,gear:SECTION_NAMES.gear,uniques:SECTION_NAMES.uniques,idols:SECTION_NAMES.idols,runes:SECTION_NAMES.runes,ashen:SECTION_NAMES.ashen};
function ezRow([label,ic,grp],ri){
  const groups=Array.isArray(grp[0])?grp:[grp],blocks=groups.flatMap(g=>g[2]);
  return ezFocusGroup([label,ic,blocks],ri);
}
/* Strictness cards: sample ground labels (decoration, game item names) and a strength meter, in the order of EZ_PRE_IDS */
const EZ_SCENES=[[["dim","Normal Ring"],["","Magic Bow"],["rare","Rare Ruby Ring"],["","Iron Visage"]],[["rare","Rare Ruby Ring"],["core","Core-touched Relic"]],[["core","Core-touched Relic"]]];
const EZ_PIPS=["Shows a lot","Balanced","Only the best"];
/* Economy cards: one ground label that shows what the choice does with the item */
const ezPv=(id,icon,title)=>`<h4 class="ezc3t"><span class="ezic">${li(icon)}</span>${title}</h4><div class="ezpv" aria-hidden="true"><span class="ezlbl" id="${id}"></span></div>`;
function ezBuild(){
  const pre=id=>{const p=EZ_PRESETS[id];const i=EZ_PRE_IDS.indexOf(id);return `<button type="button" data-ez="pre,${id}" aria-pressed="false" title="${esc(p.short)}"><span class="ezsc" aria-hidden="true">${(EZ_SCENES[i]||[]).map(([c,t])=>`<span class="ezlbl ${c}">${t}</span>`).join("")}</span><span class="cn">${esc(p.name)}</span><span class="cd">${esc(p.short)}</span><span class="ezpips">${[0,1,2].map(n=>`<i${n<=i?' class="on"':""}></i>`).join("")}<span>${EZ_PIPS[i]||""}</span></span></button>`;};
  const kc=[["core","Core-touched"],["runes","Rune bases"],["tsw","Truesworn"]];
  $("#ezCtl").innerHTML=`
  <section class="ezs ezstep" aria-labelledby="ez-h1"><div class="ezh"><h3 id="ez-h1" class="ezt"><span class="ezn">1</span>Strictness</h3>${hb("ezPre")}<span id="ezFormula" class="ezpill" aria-live="polite"></span><button type="button" class="linkbtn ezreset" id="ezReset" data-ezact="reset" hidden></button></div>
    <div class="seg tray ezstrict" role="group" aria-label="Strictness">${EZ_PRE_IDS.map(pre).join("")}</div><p class="hint ezpdesc" id="ezPreDesc"></p><p class="hint ezsum" id="ezPreNote" hidden></p></section>
  <section class="ezs ezstep" aria-labelledby="ez-h2"><div class="ezh"><h3 id="ez-h2" class="ezt"><span class="ezn">2</span>Build focus</h3>${hb("ezWant")}<span class="ezpk" id="ezPicked" aria-live="polite"></span><span class="ezpk" id="ezBld" hidden></span>
    </div>
    <div class="ezbzline"><span class="ezbzlab">${li("zap")}<span>Got a build? Import it:</span></span><label class="sr" for="ezBzIn">Build link</label><input id="ezBzIn" class="field" type="text" autocomplete="off" spellcheck="false" placeholder="Paste a build link"><button type="button" class="btn" data-ezact="bzin">Import Build</button><button type="button" class="btn" data-ezact="demo">Demo</button><button type="button" class="btn ezclr" data-ezact="clearall" title="Unpick every highlight and remove the build. Ctrl+Z brings them back.">Clear</button></div>
    <div class="eztags" id="ezTags" aria-live="polite"></div>
    <div class="ezrows">${EZ_ROWS().map(ezRow).join("")}</div>
    <details class="ezpickmore" id="ezPickMore"><summary>Details: Riven Lines</summary>
      <div class="ez3 ezpm">
        <div class="ezc3" id="ezT0"><h4 class="ezc3t">Riven Lines</h4><div class="chips">${ezBtn("t0,all","All Riven Lines")}${EZ_T0.map(id=>ezBtn("t0,"+id,cleanLineText(LINEN[id]))).join("")}</div><p class="hint ezsum ezhit" id="ezT0Hit" hidden><span class="hitdot"></span><span>Build focus</span></p><p class="hint ezsum">Pick the Riven Lines you want to see. None picked: every Riven Line, in Uber Strict without the resistance lines.</p></div>
      </div></details></section>
  <section class="ezs ezstep" aria-labelledby="ez-hi"><div class="ezh"><h3 id="ez-hi" class="ezt"><span class="ezn">3</span>${li("gem")}Idols</h3></div>
    <div class="ezidols l2-panel" id="ezIdols">
      <div class="seg tray ezidolm" role="group" aria-label="Idols"><button type="button" data-ez="idol,match" aria-pressed="false">Only my picks</button><button type="button" data-ez="idol,all" aria-pressed="false">Show All</button><button type="button" data-ez="idol,none" aria-pressed="false">Hide</button></div><p class="hint ezsum">Choose how Idols are handled: keep only the ones that match your picks, keep every Idol, or hide them all.</p>
      <div class="ezidsh" id="ezIS"><h5 class="ezsub">Idol shapes</h5><div class="chips">${ezBtn("isz,all","All shapes")}${EZ_IDOLSZ.map(x=>ezBtn("isz,"+x[0],x[1])).join("")}</div><p class="hint ezsum">Pick the Idol shapes you want to see. A turned shape is the same shape. None picked: every shape.</p><p class="hint ezsum">Shape lists on Idol rules are not tested in the game yet.</p></div>
      <div class="ezidsh" id="ezIA"><h5 class="ezsub">Named affixes</h5>
        <div class="chips">${ezBtn("ia,auto","Automatic")}${ezBtn("ia,none","None")}</div>
        <h6 class="ezsub2">2x2 Grand</h6><div class="chips">${EZ_IDOLG.map(iaBtn).join("")}</div>
        <details class="ezidmore"><summary>More (${EZ_IDOLN.length})<span class="ezmbn" id="ezIMn" hidden> · <span>Matches your picks</span> <b id="ezIMc"></b></span></summary><div class="chips">${EZ_IDOLN.map(iaBtn).join("")}</div></details>
        <p class="hint ezsum ezmbhint" id="ezIMh" hidden><span class="mbdot"></span><span>Blue lines are ones that your picks from step 2 look for. Only the gold chips get the beam.</span></p><p class="hint ezsum">Idols with a picked line get a green beam and the Chime. Auto picks the Grand lines with the lowest spawn weight; all other Idol lines have the same weight. Named lines on Idol rules are not confirmed in the game yet.</p><p class="hint ezsum">Auto also picks the Grand lines for faster Aura Skills and for Afterimage damage.</p></div></div></section>
  <section class="ezs ezstep" aria-labelledby="ez-h3"><div class="ezh"><h3 id="ez-h3" class="ezt"><span class="ezn">4</span>Economy &amp; always keep</h3><span class="ezprio">Always Keep overrides Sell &amp; Hide</span></div>
    <div class="ez3">
      <div class="ezc3" id="ezNM">${ezPv("ezPvNM","package","Normal &amp; Magic")}<div class="chips">${ezBtn("hn","Normal")}${ezBtn("hm","Magic")}</div>
        <div class="seg tray" role="group" aria-label="Normal and Magic gear: sell or hide"><button type="button" data-ez="nm,sell" aria-pressed="false">Sell</button><button type="button" data-ez="nm,hide" aria-pressed="false">Hide</button></div><p class="hint ezsum" id="ezSumH"></p></div>
      <div class="ezc3" id="ezDR">${ezPv("ezPvDR","sparkles","Dwarven Runes")}
        <div class="seg tray" role="group" aria-label="Normal and Magic Dwarven Runes"><button type="button" data-ez="dr,show" aria-pressed="false">Show All</button><button type="button" data-ez="dr,hide" aria-pressed="false">Hide</button></div><p class="hint ezsum">Sell does not work on Dwarven Runes in the game (they give no gold), so there is no Sell here.</p></div>
      <div class="ezc3" id="ezGH">${ezPv("ezPvGH","gem","Gems")}
        <div class="seg tray" role="group" aria-label="Gems"><button type="button" data-ez="gems,0" aria-pressed="false">Show</button><button type="button" data-ez="gems,1" aria-pressed="false">Hide</button><button type="button" data-ez="gems,2" aria-pressed="false">Sell</button></div><p class="hint ezsum">Show leaves Gems alone. Hide and Sell only work on Gems.</p></div>
      <div class="ezc3 ezkeep" id="ezKeep">${ezPv("ezPvK","shield","Always keep")}<button type="button" class="btn ezprot" data-ezact="protect" aria-pressed="false" id="ezProt"></button>
        <div class="chips">${kc.map(k=>ezBtn("keep,"+k[0],k[1])).join("")}${ezBtn("ga","Ashen & Gnome")}</div><p class="hint ezsum" id="ezSumK"></p></div>
    </div>
</section>
  <section class="ezs ezstep" aria-labelledby="ez-h5" id="ezLook"><div class="ezh"><h3 id="ez-h5" class="ezt"><span class="ezn">5</span>Look</h3>${hb("ezLook")}<span class="ezsp"></span><button type="button" class="linkbtn" data-lkreset="all" id="ezLkReset" hidden>Reset all</button></div>
    <div class="ezlkall" role="group" aria-label="All highlights and beams"><b>All highlights and beams</b><div class="seg"><button type="button" data-ez="hls,1" aria-pressed="false">On</button><button type="button" data-ez="hls,0" aria-pressed="false">Off</button></div><span class="hint">Off turns every highlight and beam of the groups below into a plain Show.</span></div><div id="ezLookBody"></div></section>
  <section class="ezs ezlive tray" aria-labelledby="ez-h4"><div class="ezh"><h3 id="ez-h4" class="ezt">Live drop preview</h3><span id="ezLiveF" class="ezpill" aria-live="polite"></span></div><div class="ezdrops" id="ezDrops"></div></section>`;
}

export {EZ_OPEN,EZ_COLNAMES,ezBuild};
