/* Start of the page. Every part lives in its own file (js/*-ui.js, see CONTRIBUTING.md); this file only starts them, in this order.
   page-prep.js comes first: it sets theme and folds while page-state.js still fetches Vue. */
import "./page-prep.js";
import {initPageState} from "./page-state.js";
import {initDropTest} from "./drop-test-ui.js";
import {initRuleTip} from "./rule-tip-ui.js";
import {initHistory} from "./history.js";
import {initRuleEvents} from "./rule-events-ui.js";
import {initRuleActions} from "./rule-actions-ui.js";
import {initExport} from "./export-ui.js";
import {initHeader} from "./header-ui.js";
import {initModulesPage} from "./modules-page-ui.js";
import {initImport} from "./import-ui.js";
import {initTools} from "./tools-ui.js";
import {initPreset} from "./preset-ui.js";
import {initUpdate} from "./update-ui.js";
import {initShare} from "./share-ui.js";
import {initBackup} from "./backup-ui.js";
import {initDialog} from "./dialog-ui.js";
import {initShareOpen} from "./share-open-ui.js";
import {initItemCheck} from "./item-check-ui.js";
import {initEasy} from "./easy-ui.js";
import {initLang} from "./lang-ui.js";
import {initStart} from "./start-ui.js";
import {initRuleDrag} from "./rule-drag-ui.js";
import {initBack} from "./back-ui.js";
/* timing: of:modules = page start to here (all modules loaded and run), of:init / of:boot are measured when the editor is ready */
try{performance.mark("of:app");performance.measure("of:modules",{start:0,end:"of:app"});}catch(e){}

initPageState();
initDropTest();
initRuleTip();
initHistory();
initRuleEvents();
initRuleActions();
initExport();
initHeader();
initModulesPage();
initImport();
initTools();
initPreset();
initUpdate();
initShare();
initBackup();
initDialog();
initShareOpen();
initItemCheck();
initEasy();
initLang();
/* the parts above only listen; this one loads the saved filter and draws the page */
initStart();
/* needs the drawn rule list */
initRuleDrag();
initBack();
