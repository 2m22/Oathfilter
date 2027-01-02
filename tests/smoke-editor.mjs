/* Browser tests: Rule Editor (Advanced): editor, folds, presets, Drop Test, rule list, groups, Rule Check. Run: node tests/ui-smoke.mjs editor */
import {passBox,ok,eq,ROT,ROTATED,icons,openPage,box,addCond,newRule} from "./ui-lib.mjs";

async function runEditor(){
  passBox().name="editor";
  const {browser,page,errors}=await openPage("on");
  await page.click("[data-view=edit]");await page.waitForTimeout(300);
  await icons(page,"editor, first load");
  { /* Content-Security-Policy: no text becomes code; the OCR core (WebAssembly in a blob worker) still may run */
    const r=await page.evaluate(async()=>{const o={};
      /* in a timer: what Playwright runs itself may use eval */
      await new Promise(f=>setTimeout(()=>{try{new Function("return 1")();o.fn="ran";}catch(e){o.fn="blocked";}f();}));
      const s=document.createElement("script");s.textContent="window.__inl=1";document.head.append(s);s.remove();o.inline=window.__inl?"ran":"blocked";
      const b=document.createElement("b");b.setAttribute("onclick","window.__att=1");b.click();o.attr=window.__att?"ran":"blocked";
      const u=URL.createObjectURL(new Blob(["WebAssembly.compile(new Uint8Array([0,97,115,109,1,0,0,0])).then(()=>postMessage('ran'),()=>postMessage('blocked'))"]));
      o.wasm=await new Promise(f=>{const w=new Worker(u);w.onmessage=e=>f(e.data);w.onerror=()=>f("no worker");});
      return o;});
    eq(JSON.stringify(r),'{"fn":"blocked","inline":"blocked","attr":"blocked","wasm":"ran"}',"script rules of the live page");
    for(let i=errors.length;i--;)if(/Content.Security.Policy/i.test(errors[i]))errors.splice(i,1); /* the three blocks above report themselves */}

  /* warnings and the Clear filter button where they matter */
  {const sh=await box(page,"#shMake"),cl=await box(page,"#clearF");
   ok(cl.l-sh.r>=60,"Clear filter sits well apart from Copy and Share ("+Math.round(cl.l-sh.r)+"px)");
   ok(await page.$eval("#clearF",e=>e.classList.contains("danger")),"Clear filter has the danger style");}
  await page.click('#rows .pickb');await page.waitForTimeout(200); /* open the editor under the first rule */
  await page.click('button[data-set="action,4"]');await page.waitForTimeout(300);
  ok(await page.isVisible("#cautionHost [role=alertdialog]"),"choosing Sell opens the caution dialog");
  ok(/Dwarven Runes give no gold/.test(await page.textContent("#cautionHost [role=alertdialog]")),"the Sell caution says what Sell does in the game");
  await page.click("#cautionHost [role=alertdialog] button:has-text('Cancel')");await page.waitForTimeout(250);
  ok(!(await page.isVisible("#cautionHost [role=alertdialog]")),"Cancel closes the Sell caution");
  { /* named lines: show only the mods that fit the rule's item type */
    await addCond(page,"a","b");
    const list=()=>page.$$eval("#pl-a button[data-padd]",b=>b.map(x=>x.textContent));
    await page.selectOption("#f-type","0");await page.waitForTimeout(150);
    ok(!(await page.$("#pkfitsel-a")),"no mod filter while the rule is on Any gear");
    const all=(await list()).length,baseList=()=>page.$$eval("#pl-b button[data-padd]",b=>b.map(x=>x.textContent)),allB=(await baseList()).length;
    await page.selectOption("#f-type","10");await page.waitForTimeout(200);
    ok(!!(await page.$("#pkfitsel-a")),"the mod filter shows for a specific item type (Rings)");
    const fit=await list();
    ok(fit.length>0&&fit.length<all,"choosing an item type filters the mods at once ("+fit.length+" of "+all+")");
    ok(!fit.some(t=>/to Armour/.test(t))&&fit.some(t=>/Life/.test(t)),"Rings: no Armour line, Life is there");
    const bl=await baseList();
    ok(bl.length>0&&bl.length<allB&&!bl.some(t=>/Boots|Helm|Bow/.test(t)),"the base list follows the item type too ("+bl.length+" of "+allB+")");
    await page.selectOption("#pkfitsel-a","0");await page.waitForTimeout(200);
    ok((await list()).length===all,"All mods shows every mod again");
    await page.selectOption("#pkfitsel-a","1");await page.waitForTimeout(100);
    await page.selectOption("#f-type","0");await page.waitForTimeout(200);
    ok((await list()).length===all&&(await baseList()).length===allB,"back on Any gear the full lists return");
    /* item type + defence type combine for the base list */
    await page.selectOption("#f-type","6");await page.waitForTimeout(200);
    await addCond(page,"d");
    const body=(await baseList()).length;
    await page.selectOption("#m-d","1");await page.waitForTimeout(250);
    const bodyPlate=await baseList();
    ok(bodyPlate.length>0&&bodyPlate.length<body&&body>bodyPlate.length,"body armour + defence type Armour: fewer bases ("+bodyPlate.length+" of "+body+")");
    ok(!bodyPlate.some(t=>/Silk|Leather|Helm|Gloves|Boots/.test(t)),"only plate body armours are listed");
    await page.selectOption("#m-d","");await page.selectOption("#f-type","0");await page.waitForTimeout(200);
    /* Idol-Uniques: the red list is offered on Idol rules */
    await page.selectOption("#f-type","14");await page.waitForTimeout(200);
    ok(!(await page.$('#editor [data-cadd="s"]')),"Idol rule: sockets are not offered");
    await addCond(page,"r","rn");
    ok(await page.isVisible('[data-pkbox="rn"]')&&await page.isVisible("#m-r")&&(await page.$$("#pl-rn button[data-padd]")).length===50,"Idol rule: Red field and the 50 Idol reds are offered");
    await page.selectOption("#f-type","0");await page.waitForTimeout(200);
    /* named reds follow the item type and the picked bases */
    const redList=()=>page.$$eval("#pl-rn button[data-padd]",b=>b.map(x=>x.textContent));
    const allR=(await redList()).length;
    await page.selectOption("#f-type","18");await page.waitForTimeout(250);
    const bowR=await redList();
    ok(bowR.length>0&&bowR.length<allR,"named reds follow the item type ("+bowR.length+" of "+allR+")");
    await page.fill("#pk-b","Hunter's Bow");await page.waitForTimeout(150);
    await page.click('#pl-b button[data-padd]');await page.waitForTimeout(300);
    const oneR=await redList();
    ok(!!(await page.$("#pkfit-rn input[data-pkbase]")),"a switch for reds appears once a base is picked");
    ok(oneR.length<bowR.length,"picked base narrows the reds further ("+oneR.length+" of "+bowR.length+")");
    await page.uncheck("#pkfit-rn input[data-pkbase]");await page.waitForTimeout(150);
    ok((await redList()).length===bowR.length,"switch off: back to the item type's reds");
    await page.click('[data-pclr="b"]');await page.selectOption("#f-type","0");await page.waitForTimeout(250);
    ok((await redList()).length===allR,"Any gear: every red again");
    /* type 9 is split into shields, foci and quivers for the mod check */
    await page.selectOption("#f-type","9");await page.waitForTimeout(200);
    ok(!!(await page.$("#pkscope-a")),"shields/foci/quivers: an item-kind select shows");
    const k0=(await list()).length;
    await page.selectOption("#pkscope-a","quiver");await page.waitForTimeout(200);
    const kq=await list();await page.selectOption("#pkscope-a","shield");await page.waitForTimeout(200);const ks=await list();
    ok(kq.length>0&&ks.length>0&&kq.length<k0&&ks.length<k0&&kq.join("|")!==ks.join("|"),"quivers and shields list different mods ("+kq.length+" / "+ks.length+" of "+k0+")");
    await page.selectOption("#pkscope-a","");await page.selectOption("#f-type","0");await page.waitForTimeout(150);
    /* bases picked: the list hides the mods that cannot roll on them */
    await page.selectOption("#f-type","0");await page.waitForTimeout(150);
    const full=(await list()).length;
    await page.fill("#pk-b","Hunter");await page.waitForTimeout(150);
    await page.click('#pl-b button[data-padd]');await page.waitForTimeout(300);
    ok(!!(await page.$("#pkfit-a input[data-pkbase]")),"a checkbox appears once a base is picked");
    const some=await list();
    ok(some.length>0&&some.length<full&&!some.some(t=>/to Armour/.test(t)),"with a bow picked, mods it cannot roll are hidden ("+some.length+" of "+full+")");
    await page.uncheck("#pkfit-a input[data-pkbase]");await page.waitForTimeout(150);
    ok((await list()).length===full,"unchecking shows every mod again");
    await page.check("#pkfit-a input[data-pkbase]");await page.waitForTimeout(100);
    await page.click('[data-pclr="b"]');await page.waitForTimeout(250);
    ok(!(await page.$("#pkfit-a input[data-pkbase]")),"no bases: no checkbox");
    await page.selectOption("#f-type","10");await page.selectOption("#pkfitsel-a","0").catch(()=>{});await page.waitForTimeout(100);
  }

  /* Advanced folds: mouse, keyboard, remembered state */
  const sum="details.fold[data-fold=preset]>summary",det="details.fold[data-fold=preset]";
  ok(await page.$eval(det,d=>d.open),"preset fold starts open");
  /* #7: loading a game preset over your own rules asks first; an untouched preset or an empty filter loads straight away */
  {const cnt=()=>page.evaluate(()=>document.querySelectorAll("#rows .rc,#rows [data-rid]").length),ask=()=>page.$("#presetAsk:not([hidden]) #presetYes"),
   pick=async i=>{await page.selectOption("#preset",String(i));await page.waitForTimeout(100);},load=async()=>{await page.click("#presetLoad");await page.waitForTimeout(250);};
   ok(await page.$eval("#presetLoad",b=>b.disabled),"Load preset is disabled until a preset is chosen");
   await pick(0);const before=await cnt();
   ok(!(await page.$eval("#presetLoad",b=>b.disabled))&&!(await ask())&&await cnt()===before,"choosing a preset only selects it");
   await load();if(await ask()){await page.click("#presetYes");await page.waitForTimeout(250);}
   ok(/^Loaded: /.test(await page.textContent("#presetLoaded"))&&(await page.$eval("#preset",e=>e.value))==="0","after loading the card shows Loaded: name and keeps the choice");
   await pick(1);await load();
   ok(!(await ask()),"an untouched game preset is replaced by another one without asking");
   await pick(0);await load();
   await page.$eval("#addRule",b=>b.click());await page.$eval("#newDlg [data-tile=blank]",b=>b.click());await page.waitForTimeout(150);const mine=await cnt(); /* DOM click: a toast can sit over the button */
   ok(await page.$eval("#presetLoaded",e=>e.hidden),"changing a rule hides the Loaded note");
   await pick(1);
   ok(!(await ask())&&await cnt()===mine,"nothing happens before Load preset is pressed");
   await load();
   ok(!!(await ask())&&/Replace your current \d+ rules? with/.test(await page.textContent("#presetAsk")),"your own rules: the preset asks first");
   ok(await cnt()===mine,"nothing changed while the question is open");
   await page.click("#presetNo");await page.waitForTimeout(150);
   ok(!(await ask())&&await cnt()===mine&&(await page.$eval("#preset",e=>e.value))==="1","Cancel keeps the filter and the choice");
   await load();await page.click("#presetYes");await page.waitForTimeout(250);
   ok(!(await ask())&&await cnt()!==mine&&/Ctrl\+Z|Undo/i.test(await page.evaluate(()=>document.body.innerText)),"Replace loads the preset and the toast names Undo");
   await page.keyboard.press("Control+z");await page.waitForTimeout(200);}
  ok(await page.evaluate(ROT,det+" .fold-chev")===ROTATED,"open fold: chevron is turned down");
  await page.click(sum);await page.waitForTimeout(200);
  ok(!(await page.$eval(det,d=>d.open)),"click closes the fold");
  ok(await page.evaluate(ROT,det+" .fold-chev")!==ROTATED,"closed fold: chevron points right");
  await page.focus(sum);await page.keyboard.press("Enter");await page.waitForTimeout(150);
  ok(await page.$eval(det,d=>d.open),"Enter on the heading opens the fold");
  await page.keyboard.press("Space");await page.waitForTimeout(150);
  ok(!(await page.$eval(det,d=>d.open)),"Space on the heading closes the fold");
  await page.reload();await page.waitForTimeout(900);await page.click("[data-view=edit]");await page.waitForTimeout(300);
  ok(!(await page.$eval(det,d=>d.open)),"a closed fold stays closed after a reload");
  await page.click(sum);await page.waitForTimeout(150);
  await page.click('#rows .pickb');await page.waitForTimeout(200); /* the reload closed the editor */

  /* "+ Roll quality": the focus goes to the choice, not to the "?" before it (its help opens on focus) */
  if(await page.$('#editor [data-cadd="quality"]')){await addCond(page,"quality");await page.waitForTimeout(200);
   eq(await page.evaluate(()=>{const a=document.activeElement;return !!a.closest('#editor [data-cond="quality"]')+":"+a.classList.contains("hlp")+":"+document.querySelectorAll('.hlp[aria-expanded="true"]').length;}),"true:false:0","+ Roll quality does not open the help");
   await page.click('#editor [data-cdel="quality"]');await page.waitForTimeout(100);}
  else ok(false,"+ Roll quality is offered");
  /* conditions: only used or added ones show; removing one brings its "+" button back */
  {const had=await page.$$eval("#editor [data-cond]",c=>c.map(x=>x.dataset.cond));
   const k=(await page.$("#editor [data-cadd=s]"))?"s":"u";await addCond(page,k);
   ok(!!(await page.$(`#editor [data-cond="${k}"]`))&&!(await page.$(`#editor [data-cadd="${k}"]`)),"+ condition shows its fields");
   await icons(page,"editor, with an added condition");
   await page.click(`#editor [data-cdel="${k}"]`);await page.waitForTimeout(150);
   ok(!(await page.$(`#editor [data-cond="${k}"]`))&&!!(await page.$(`#editor [data-cadd="${k}"]`))&&(await page.$$("#editor [data-cond]")).length===had.length,"removing a condition offers it again");}

  /* Drop Test: the SHOW* legend is shown whenever a SHOW* sample is on screen; the Sell tile says unconfirmed */
  ok((await page.$$("#nav [data-view=test],#nav [data-view=about]")).length===0,"the top tabs have no Drop Test or About tab");
  eq((await page.$$eval("#nav [role=tab]",b=>b.map(x=>x.textContent.trim()))).join("|"),"Start|Editor|Modules|Import filter|Guide","five top tabs: Start, Editor, Modules, Paste Filter, Guide");
  await page.click("#dtFold>summary");await page.waitForTimeout(300);
  ok(await page.$eval("#dtFold",d=>d.open)&&await page.isVisible("#h-dc"),"the Drop Test is a fold in the Editor, with the single item check");
  for(let i=0;i<8;i++){await page.click("button:has-text('Drop 25')");await page.waitForTimeout(120);}
  const guarded=await page.$$eval(".vd",v=>v.some(x=>x.textContent.trim()==="SHOW*"));
  ok(!guarded||await page.isVisible("#guardNote"),"SHOW* samples are explained by a visible note");
  ok(await page.$eval("#guardNote",e=>e.hidden)===!guarded||guarded,"the SHOW* note stays hidden when no SHOW* sample exists");
  ok(!/unconfirmed/.test(await page.$eval("#stSell",e=>e.textContent)),"the Sell result tile has no unconfirmed note");
  await icons(page,"Drop Test");
  await page.click("#dtFold>summary");await page.waitForTimeout(200);

  ok(errors.length===0,"script errors: "+errors.join(" | "));
  await browser.close();
}

/* unchanged rows keep their node when a rule changes; a changed row, the order and the open editor stay right */
async function runRowReuse(){
  passBox().name="row reuse";
  const {browser,page,errors}=await openPage("on");await page.click("[data-view=edit]");await page.waitForTimeout(300);
  await page.evaluate(()=>{document.querySelectorAll("#rows .rc").forEach((r,i)=>{r.__n=i+1;});});
  await page.evaluate(()=>document.querySelectorAll("#rows .pickb")[1].click());await page.waitForTimeout(150);
  await page.evaluate(()=>{const b=[...document.querySelectorAll("#editor [data-set^='action,']")].find(x=>x.getAttribute("aria-pressed")!=="true"&&/action,[0-3]/.test(x.dataset.set));b.click();});await page.waitForTimeout(250);
  const r=await page.evaluate(()=>{const l=[...document.querySelectorAll("#rows .rc")];return {n:l.length,kept:l.filter((x,i)=>x.__n===i+1).length,nbs:l.map(x=>x.querySelector(".nb").textContent).join(),ed:document.querySelector("#edWrap").previousElementSibling===l[1]};});
  ok(r.kept>0&&r.kept<r.n,"unchanged rows keep their node, the changed one is new ("+r.kept+" of "+r.n+")");
  eq(r.nbs,Array.from({length:r.n},(_,i)=>"#"+(i+1)).join(),"rows stay in order");ok(r.ed,"the editor sits under its rule");
  if(await page.$("#rows [data-qcol]")){await page.click("#rows [data-qcol]");await page.waitForTimeout(100);
    const t=await page.evaluate(()=>{const c=document.querySelectorAll("#rows input[data-on]"),x=c[c.length-1],was=x.checked,id=x.dataset.on;x.click();return {was,now:document.querySelector('#rows input[data-on="'+id+'"]').checked,pal:!!document.querySelector("#rows .qpal")};});
    ok(t.was!==t.now&&!t.pal,"with the colour palette open, a click on a rule switch works at once and closes the palette");}
  eq(errors.join(" | "),"","no script errors");await browser.close();
}

/* Rule list: search inside the lists, names in the row, split rules as a group; "+ New Rule" lands above the Hide block and in view */
async function runRuleRows(){
  passBox().name="rule rows";
  const {browser,page,errors}=await openPage("on"),names=["Good affixes","Ash 1/2","Ash 2/2","Everything else"];
  const code="BOFILTER:1,-1|1,0,4,0,0,2,0,0,0,255,3:a=life+fire_res+cold_res+lightning_res+poison_res|1,0,0,0,0,2,6,0,0,255,3:b=ring_1+ring_2|1,0,0,0,0,2,6,0,0,255,3:b=amulet_1+amulet_2|1,0,4,0,0,0,0,0,0,255";
  await page.evaluate(([c,n])=>{localStorage.setItem("oathfilter4",c);localStorage.setItem("oathfilter-names",JSON.stringify({c,n}));},[code,names]);
  await page.reload();await page.waitForTimeout(700);await page.click("[data-view=edit]");await page.click('#ezMode [data-ezm="adv"]');await page.waitForTimeout(200);
  const codes=()=>page.evaluate(()=>localStorage.getItem("oathfilter4")),shown=()=>page.$$eval("#rows .rc:not([hidden]) .nb",x=>x.map(y=>y.textContent).join());
  eq(await page.locator("#rows .grph").count(),1,"split rules are one group");eq(await shown(),"#1,#4","a closed group hides its rules");
  ok(/2 rules/.test(await page.textContent("#rows .grph")),"the group says how many rules it holds");
  await page.click("#rows .grph");eq(await shown(),"#1,#2,#3,#4","the group opens");await page.click("#rows .grph");eq(await codes(),code,"opening a group changes nothing");
  ok(/any of/.test(await page.textContent("#rows .rlist"))&&/\+2 more/.test(await page.textContent("#rows .rlist")),"a row names the first affixes and counts the rest");
  await page.fill("#rq","poison resist");await page.waitForTimeout(150);eq(await shown(),"#1","the search finds an affix inside a list");ok(/poison/i.test(await page.textContent("#rows mark")),"and marks it");await page.fill("#rq","");
  await page.evaluate(()=>window.scrollTo(0,0));await newRule(page);await page.waitForTimeout(300);
  const at=await page.evaluate(()=>{const r=document.querySelector("#rows .rc.open"),b=r.getBoundingClientRect();return{n:r.querySelector(".nb").textContent,y:b.top,h:innerHeight,f:document.activeElement.id,on:r.querySelector(".sw").checked};});
  eq(at.n,"#4","a new rule lands above the closing Hide rule");ok(at.y>=0&&at.y<at.h/2,"it opens in view ("+Math.round(at.y)+"px)");eq(at.f,"f-type","the first condition has the focus");ok(!at.on,"without a condition it is off");
  await page.selectOption("#f-type","10");await page.waitForTimeout(150);ok(await page.isChecked("#f-on"),"the first condition switches it on");
  await icons(page,"rule rows");eq(errors.join(" | "),"","no script errors");await browser.close();
}

/* ---- full-width rule list: slim rows, editor under the row, sections, style themes, Test a drop ---- */
async function runRules(mode){
  passBox().name="rule list ("+mode+")";
  const {browser,page,errors}=await openPage(mode);
  await page.click("[data-view=edit]");await page.waitForTimeout(400);
  const codes=()=>page.evaluate(()=>localStorage.getItem("oathfilter4"));
  const ids=()=>page.$$eval("#rows .rc",r=>r.map(x=>x.dataset.rid));
  const N=(await ids()).length,start=await codes();
  {const list=await box(page,"#edCols>.plate.l"),all=await box(page,"#edCols");ok(all.w-list.w<2,"the rule list takes the full width ("+Math.round(list.w)+" of "+Math.round(all.w)+"px)");}
  ok(await page.$eval("#edWrap",e=>e.hidden),"the editor is closed at first");
  eq(await page.$$eval("#rows .rc .nb",n=>n.map(x=>x.textContent).join()),Array.from({length:N},(_,i)=>"#"+(i+1)).join(),"every row shows its real rule number");
  ok(await page.$$eval("#rows .rc",r=>r.every(x=>x.querySelectorAll("button,input").length<=4&&x.getBoundingClientRect().height<=90)),"rows stay slim: toggle, name, at most two quick actions");
  ok(!(await page.$("#rows .rc [data-rm]")),"no remove button in the row");
  /* open under the row, close again */
  await page.click("#rows .rc:nth-of-type(1) .pickb").catch(()=>{});
  const second=(await ids())[1];
  await page.click(`#rows .rc[data-rid="${second}"] .pickb`);await page.waitForTimeout(200);
  ok(await page.$eval("#edWrap",(e,id)=>!e.hidden&&e.previousElementSibling.dataset.rid===id,second),"the editor opens directly under the clicked row");
  await page.click("#f-name");await page.keyboard.type("My rule",{delay:20});await page.waitForTimeout(150);
  ok(await page.evaluate(()=>document.activeElement.id==="f-name"&&document.activeElement.value==="My rule"),"typing a rule name keeps the focus while the list redraws");
  eq(await page.textContent(`#rows .rc[data-rid="${second}"] .rname`),"My rule","the row shows the name");
  await page.click(`#rows .rc[data-rid="${second}"] .pickb`);await page.waitForTimeout(150);
  ok(await page.$eval("#edWrap",e=>e.hidden),"clicking the row again closes the editor");
  /* sections */
  const heads=await page.$$("#rows .sech");ok(heads.length>=2,"section headers are there ("+heads.length+")");
  eq((await ids()).length,N,"headers add no rules");
  await heads[0].click();await page.waitForTimeout(150);
  ok(await page.$eval("#rows .rc",e=>e.hidden&&getComputedStyle(e).display==="none"),"a collapsed section hides its rows");
  ok(await page.$eval("#rows",e=>e.classList.contains("canmove")),"rules stay movable while a section is collapsed");
  eq((await ids()).length,N,"collapsed rows stay in the list");
  await page.click("#secAll");await page.waitForTimeout(150);
  ok(await page.$$eval("#rows .rc",r=>r.every(x=>!x.hidden)),"Open all sections");
  await page.click("#secAll");await page.waitForTimeout(150);
  ok(await page.$$eval("#rows .rc",r=>r.every(x=>x.hidden)),"Collapse all sections");
  await page.fill("#rq","a");await page.waitForTimeout(150);
  ok(await page.$$eval("#rows .rc",r=>r.every(x=>!x.hidden)),"a search shows its hits even in collapsed sections");
  await page.fill("#rq","");await page.waitForTimeout(100);await page.click("#secAll");await page.waitForTimeout(150);
  /* reorder by handle, row and keyboard */
  {const a=await ids(),h=await box(page,`#rows .rc[data-rid="${a[0]}"] .grip`),t=await box(page,`#rows .rc[data-rid="${a[2]}"]`);
   await page.mouse.move(h.l+h.w/2,h.t+h.h/2);await page.mouse.down();await page.mouse.move(h.l+h.w/2,t.t+t.h*.8,{steps:20});await page.waitForTimeout(200);await page.mouse.up();await page.waitForTimeout(400);
   const b=await ids();ok(b.indexOf(a[0])>0&&b.length===N,"dragging the handle moves the rule (now #"+(b.indexOf(a[0])+1)+")");
   await page.focus(`#rows .rc[data-rid="${b[0]}"] .pickb`);await page.keyboard.press("Alt+Shift+ArrowDown");await page.waitForTimeout(200);
   eq((await ids())[1],b[0],"Alt+Shift+Down moves the focused rule");}
  /* the whole row is draggable, its controls are not */
  {const pull=async(sel,toId)=>{const h=await box(page,sel);await page.mouse.move(h.l+h.w/2,h.t+h.h/2);await page.mouse.down();await page.mouse.move(h.l+h.w/2,h.t+h.h/2+8,{steps:3});
     const t=await box(page,`#rows .rc[data-rid="${toId}"]`);await page.mouse.move(h.l+h.w/2,t.t+t.h*.85,{steps:30});await page.waitForTimeout(300);await page.mouse.up();await page.waitForTimeout(400);};
   let a=await ids();await pull(`#rows .rc[data-rid="${a[0]}"] .pickb`,a[1]);let b=await ids();
   ok(b.indexOf(a[0])>0&&b.length===N,"drag a row by its middle");
   ok(!(await page.isVisible("#edWrap")),"dragging a row does not open it");
   a=b;await pull(`#rows .rc[data-rid="${a[0]}"] input[data-on]`,a[2]);eq((await ids()).join(),a.join(),"pulling the switch does not move the row");
   await page.click(`#rows .rc[data-rid="${a[0]}"] .pickb`);ok(await page.isVisible("#edWrap"),"a plain click still opens the rule");
   await page.click(`#rows .rc[data-rid="${a[0]}"] .pickb`);}
  /* drag past collapsed sections */
  {const secOf=()=>page.$$eval("#rows .sech",h=>h.map(x=>x.dataset.sec));
   const drag=async(id,toSel,frac)=>{const h=await box(page,`#rows .rc[data-rid="${id}"] .grip`);await page.mouse.move(h.l+h.w/2,h.t+h.h/2);await page.mouse.down();await page.mouse.move(h.l+h.w/2,h.t+h.h/2-8,{steps:3});
     const t=await box(page,toSel);await page.mouse.move(h.l+h.w/2,t.t+t.h*frac,{steps:30});await page.waitForTimeout(300);await page.mouse.up();await page.waitForTimeout(400);};
   const keys=await secOf(),lastKey=keys[keys.length-1];
   /* close every section but the last one */
   for(const k of keys.slice(0,-1))await page.click(`#rows [data-sec="${k}"]`);
   await page.waitForTimeout(150);
   const before=await ids(),vis=await page.$$eval("#rows .rc:not([hidden])",r=>r.map(x=>x.dataset.rid)),mover=vis[vis.length-1];
   await drag(mover,`#rows [data-sec="${keys[0]}"]`,.2);
   const after=await ids();
   ok(after.indexOf(mover)===0&&after.length===N,"drag a rule above a collapsed section (now #"+(after.indexOf(mover)+1)+")");
   eq(after.filter(x=>x!==mover).join(),before.filter(x=>x!==mover).join(),"the other rules keep their order");
   ok((await page.$$eval("#rows .rc[hidden]",r=>r.length))>0,"closed sections stay closed after the drop");
   await page.focus(`#rows .rc[data-rid="${mover}"] .pickb`);await page.keyboard.press("Alt+Shift+ArrowDown");await page.waitForTimeout(200);
   ok((await ids()).indexOf(mover)>1&&await page.isVisible(`#rows .rc[data-rid="${mover}"]`),"Alt+Shift+Down jumps over a collapsed section");
   await page.click("#secAll");await page.waitForTimeout(150);ok(await page.$$eval("#rows .rc",r=>r.every(x=>!x.hidden)),"open again");}
  /* quick actions */
  {const id=await page.$eval("#rows [data-qbeam]",e=>e.dataset.qbeam),sel=`#rows [data-qbeam="${id}"]`,was=await page.getAttribute(sel,"aria-pressed");
   await page.click(sel);await page.waitForTimeout(150);ok(await page.getAttribute(sel,"aria-pressed")!==was,"the beam button toggles the beam");
   await page.click(`#rows [data-qcol="${id}"]`);await page.waitForTimeout(150);ok(await page.isVisible("#rows .qpal"),"the colour dot opens the swatches");
   await page.click(`#rows .qpal [data-qset="${id},2"]`);await page.waitForTimeout(150);
   ok(!(await page.$("#rows .qpal"))&&/Frost/.test(await page.getAttribute(`#rows [data-qcol="${id}"]`,"title")),"a swatch sets the colour and closes");
   await page.click(`#rows [data-qcol="${id}"]`);await page.keyboard.press("Escape");await page.waitForTimeout(150);ok(!(await page.$("#rows .qpal")),"Esc closes the swatches");}
  /* #2: colour per section changes only the colour of that section's highlight rules (beam and sound stay), Original look brings it back */
  {const snap=()=>page.evaluate(()=>[...document.querySelectorAll("#secCols select")].map(e=>e.dataset.seccol+":"+e.value+(e.disabled?"x":"")).join(","));
   await page.click("details.fold[data-fold=secs]>summary");await page.waitForTimeout(150);
   ok(await page.$$eval("#secCols select",l=>l.length)===6,"one colour choice per section");
   const sec=await page.$eval("#secCols select:not([disabled])",e=>e.dataset.seccol),before=await codes();
   await page.selectOption('#secCols select[data-seccol="'+sec+'"]',"3");await page.waitForTimeout(250);
   const after=await codes();
   ok(after!==before&&after.split("|").length===before.split("|").length,"a section colour changes the look, not the number of rules");
   eq(await page.$eval('#secCols select[data-seccol="'+sec+'"]',e=>e.value),"3","the section select shows the chosen colour");
   await page.focus('#secCols select[data-seccol="'+sec+'"]'); /* undo must also work while a dropdown holds the focus */
   await page.keyboard.press("Control+z");await page.waitForTimeout(250);
   eq(await codes(),before,"Ctrl+Z undoes the section colour");}
  /* Test a drop */
  await page.click("#tdOpen");await page.waitForTimeout(300);
  ok(await page.$eval("#dtFold",d=>d.open)&&await page.isVisible("#tdHost")&&!(await page.isVisible("#icShot")),"Test a drop opens the single item check on the builder");
  ok(/Rule #\d+|No rule matches/.test(await page.textContent("#icRes")),"Test a drop answers at once");
  await page.selectOption("#td-cat","ring");await page.selectOption("#td-rar","R");await page.fill("#td-lvl","84");await page.click("#tdHost [data-tdadd]");await page.waitForTimeout(150);
  ok(!!(await page.$("#tdHost [data-tdtier]")),"a line with a tier can be added");
  {const go=await page.$("#icRes [data-icshow]");ok(!!go,"the result links to a rule");
   const id=await go.getAttribute("data-icshow");await page.click("#secAll");await page.click(`#icRes [data-icshow="${id}"] >> nth=0`);await page.waitForTimeout(500);
   ok(await page.$eval("#edWrap",(e,id)=>!e.hidden&&e.previousElementSibling.dataset.rid===id&&!e.previousElementSibling.hidden,id),"Show rule opens that rule, also in a collapsed section");}
  /* editing a rule updates the result */
  {await page.click("#clearF");await page.waitForTimeout(250);
   ok(/no rules yet/.test(await page.textContent("#icRes")),"the result follows the rules");
   ok(await page.isVisible("#addRule"),"an empty filter offers Add new rule");
   await newRule(page,"#addRule");await page.waitForTimeout(250);
   ok(await page.isVisible("#f-name")&&!/Rule #1/.test(await page.textContent("#icRes")),"a new rule opens its editor and catches nothing while it has no condition");
   await page.selectOption("#f-type","10");await page.waitForTimeout(250);ok(/Rule #1/.test(await page.textContent("#icRes")),"with its first condition it catches the drop");}
  /* screenshot way: same result view, and the read values can be taken into the builder */
  {await page.click('#icWays [data-icway="shot"]');
   ok(await page.isVisible("#dcZone")&&!(await page.isVisible("#tdHost"))&&/Add a screenshot/.test(await page.textContent("#icRes"))&&await page.$eval("#dcToBuild",b=>b.disabled),"screenshot way starts empty");
   await page.fill("#dcTxt","Rare Ring\nItem Level 77\nRequires Level 20");await page.waitForTimeout(700);
   ok(/Rare/.test(await page.textContent("#icRes .dcdet"))&&/Rule #1|No rule matches|could match/.test(await page.textContent("#icRes")),"tooltip text is checked into the shared result");
   await page.click("#dcToBuild");await page.waitForTimeout(250);
   ok(await page.isVisible("#tdHost")&&await page.inputValue("#td-lvl")==="77"&&await page.inputValue("#td-cat")==="ring"&&await page.isVisible("#icCarry"),"Use in item builder takes the values over and says so");
   {const keep=await page.inputValue("#langSel"),chips=async t=>{await page.click('#icWays [data-icway="shot"]');await page.fill("#dcTxt",t);await page.waitForTimeout(800);return page.$$eval("#icRes .dcchip",l=>l.map(x=>x.textContent));};
    await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));await page.selectOption("#langSel","es-ES");await page.waitForTimeout(700);
    const rc=await chips("Fehu Rune\nTier 3"),gc=await chips("Fireball\nSkill Gem");
    ok(rc.includes("Runa T3"),"the rune chip is translated: "+rc.join(", "));
    ok(gc.includes("Gema"),"the gem chip is translated: "+gc.join(", "));
    await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));await page.selectOption("#langSel",keep);await page.waitForTimeout(500);}
   await page.click('#icWays [data-icway="shot"]');await page.click("#dcClear");ok(/Add a screenshot/.test(await page.textContent("#icRes")),"Clear empties the result");
   await page.click('#icWays [data-icway="build"]');}
  {const many="BOFILTER:1,-1"+"|1,0,4,0,0,3,0,0,0,255|1,0,1,0,0,0,0,0,0,255".repeat(100);
   await page.click("[data-view=io]");await page.fill("#codeIn",many);await page.click("#load");await page.waitForTimeout(200);
   if(await page.isVisible("#loadYes"))await page.click("#loadYes");await page.waitForTimeout(500);
   await page.click("[data-view=edit]");await page.waitForTimeout(400);
   eq((await ids()).length,200,"200 rules render");await page.click("#newRule");await page.waitForTimeout(300);ok(!(await page.isVisible("#newDlg")),"no start choice at the limit");eq((await ids()).length,200,"the 200 rule limit holds");}
  ok(errors.length===0,"no script errors: "+errors.join(" / "));
  await browser.close();
}

/* ---- rule check dialog: status, Jump to rule (scroll + gold flash), one-click fix, Escape and focus return ---- */
async function runCheck(){
  const {browser,page,errors}=await openPage("normal");
  await page.click("[data-view=io]");await page.fill("#codeIn","BOFILTER:1,-1|1,0,2,0,0,4,0,0,0,255|1,1,2,0,0,1,0,0,0,255|1,0,4,0,0,2,0,0,0,255");await page.click("#load");await page.waitForTimeout(200);
  const before=await page.evaluate(()=>localStorage.getItem("oathfilter4")),sell="#cautionHost [role=alertdialog]";
  await page.click("#loadYes");await page.waitForTimeout(300);ok(await page.isVisible(sell),"import: a code with Sell rules asks first");
  await page.click(sell+" button:has-text('Cancel')");await page.waitForTimeout(250);eq(await page.evaluate(()=>localStorage.getItem("oathfilter4")),before,"import: Cancel leaves the filter alone");
  await page.click("#loadYes");await page.check(sell+" input[type=checkbox]");await page.click(sell+" button:not(:has-text('Cancel'))");await page.waitForTimeout(300);
  await page.click("[data-view=edit]");await page.waitForTimeout(300);
  {const bd=await page.$eval("#chkBadge",e=>({hidden:e.hidden,cls:e.className,txt:e.textContent.trim(),icon:!!e.querySelector("svg,i")}));
   ok(!bd.hidden&&/warn/.test(bd.cls)&&bd.txt==="1"&&bd.icon,"rule check: the button badge shows the finding, orange with an icon for a conflict ("+JSON.stringify(bd)+")");}
  await page.click("#chkOrder");await page.waitForTimeout(250);
  ok(await page.isVisible(".chk-dlg"),"rule check: the dialog opens");
  ok(/1 conflict found/.test(await page.textContent("#chkS")),"rule check: status names one conflict ("+(await page.textContent("#chkS"))+")");
  ok(/Shadowed/i.test(await page.textContent(".chk-card"))&&/Rule #1 above catches every item/.test(await page.textContent(".chk-card")),"rule check: the shadowed rule and why");
  {const nm=await page.$$eval(".chk-name",l=>l.map(e=>e.textContent.trim()));ok(nm.length===2&&nm.every(t=>t&&!/[{}]|action-badge/.test(t)),"rule check: names the rules in words, no raw data ("+nm.join(" | ")+")");}
  const box=await page.$eval(".chk-dlg",e=>{const r=e.getBoundingClientRect();return{c:Math.abs((r.left+r.right)/2-innerWidth/2),w:r.width};});
  ok(box.c<4,"rule check: the dialog is centred");
  await page.click(".chk-card .btn:has-text('Jump to rule #2')");await page.waitForTimeout(250);
  ok(!(await page.isVisible(".chk-dlg")),"rule check: Jump closes the dialog");
  ok(await page.$$eval("#rows .rc",l=>l.length>1&&l[1].classList.contains("highlight-flash")&&l.filter(x=>x.classList.contains("highlight-flash")).length===1),"rule check: rule #2's row flashes gold");
  await page.click("#chkOrder");await page.waitForTimeout(250);
  await page.click(".chk-card .btn.gold");await page.waitForTimeout(300);
  ok(/0 conflicts/.test(await page.textContent("#chkS")),"rule check: after Move above the filter is valid");
  ok(await page.isVisible(".chk-none"),"rule check: the empty state is shown");
  await page.keyboard.press("Escape");await page.waitForTimeout(200);
  ok(!(await page.isVisible(".chk-dlg"))&&await page.evaluate(()=>document.activeElement&&document.activeElement.id)==="chkOrder","rule check: Escape closes and focus returns to the button");
  eq((await page.$$eval("#rows .rc",r=>r.length)),3,"rule check: the fix keeps every rule");
  /* example drops: a broad Hide above two Show rules gets one card that moves it down */
  await page.click("[data-view=io]");await page.fill("#codeIn","BOFILTER:1,-1|1,0,0,0,0,0,0,0,0,255|1,0,4,0,0,3,5,0,0,255,3:a=life;t=1|1,8,4,0,0,2,5,0,0,255");await page.click("#load");await page.waitForTimeout(200);
  if(await page.isVisible("#loadYes"))await page.click("#loadYes");await page.waitForTimeout(300);
  await page.click("[data-view=edit]");await page.waitForTimeout(300);await page.click("#chkOrder");await page.waitForTimeout(400);
  ok(await page.$$eval(".chk-card",l=>l.length===1&&/Hides too much/i.test(l[0].textContent)&&/for example/.test(l[0].textContent)),"rule check: one card for the Hide, with an example drop");
  await page.click(".chk-card .btn.gold:has-text('Move rule #1 below #3')");await page.waitForTimeout(300);
  ok(await page.isVisible(".chk-none"),"rule check: after Move down the filter is valid");
  /* a Sell below a beam with the same conditions: the button switches it off and never moves it up */
  await page.keyboard.press("Escape");await page.click("[data-view=io]");await page.fill("#codeIn","BOFILTER:1,-1|1,0,4,0,0,3,3,0,0,255|1,0,4,0,0,4,0,0,0,255");await page.click("#load");await page.waitForTimeout(200);
  if(await page.isVisible("#loadYes"))await page.click("#loadYes");await page.waitForTimeout(300);
  await page.click("[data-view=edit]");await page.waitForTimeout(300);await page.click("#chkOrder");await page.waitForTimeout(400);
  ok(await page.$$eval(".chk-card .btn.gold",l=>l.length===1&&/Switch off rule #2/.test(l[0].textContent)),"rule check: a Sell under a beam is switched off, not moved up");
  ok(errors.length===0,"no script errors: "+errors.join(" | "));
  await browser.close();
}

export const PASSES=[["editor",runEditor,20],["row reuse",runRowReuse],["rule rows",runRuleRows],["rule list (normal)",()=>runRules("normal"),23],["rule list (none)",()=>runRules("none"),22],["rule check",()=>{passBox().name="rule check";return runCheck();}]];
