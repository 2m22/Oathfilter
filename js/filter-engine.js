/* Oathfilter filter engine: the filter logic without the page, shared by the page, the tests and the tools. It must not touch the page or the
   browser; the type check (tools/tsconfig.logic.json) fails if it does. The code lives in topic modules; this file re-exports their API under the old names, so every import keeps working:
   display-lang.js (game texts in the chosen language), rule-format.js (BOFILTER format), rule-match.js (matching),
   drop-sim.js (sample drops), presets.js (presets, limits), easy-gen.js / easy-state.js (Easy Mode), build-import.js (simulator builds),
   catalog.js (game data). */
import {initEz} from "./easy-state.js";
export {coverSets,EZ_EXCLUDED,EZ_ARCH,ezThr,bzSane,bzEzRules} from "./easy-core.js";
export {EZ_EXKEYS,EZ_COLKEYS,EZ_MODES,ezDefLook,EZ_IDOLG,EZ_IDOLN,EZ_IDOLRARE,EZ_T0,EZ_T0RES,EZ_IDOLSZ,EZ_KEY,EZ_ST,EZ_ATK,EZ_GRP,EZ_RL,EZ_KEEP,EZ_LINEIDS,EZ_IDOLTXT,ezDef,ezSane,ezLines,ezEff,ezGearIds,ezIdolIds,ezTP,ezChunks,easyGen} from "./easy-gen.js";
export {bzPicks,bzRules,bzParse,bzType,BZ_MODES} from "./build-import.js";
export {lineFit,baseLines,baseInType,redInType,defOf,LINEMAP,LEVEL,RAR,typeMatch,rollOk,moreMatch,matcher,matches,NEVER_HIDDEN} from "./rule-match.js";
export {idolLineId,REDLAB,DATA,RAW_LINE,COND_LINE,cleanLineText,COLL,sortKey,byText,LINE_IDS,LINE_HAY,OLD_WORDS,BASEN,REDN,LINEN,RED_IDS,PRIMAL_IDS,redIdOf,GA_GM,GA_ASH,GA_IDS,ARM,ARM_N,ARM_L,BASES,BASE_BY_ID,addBase,VARIANTS,VAR_IDS,SPECIAL,CHASE,AFF,TIERW,IDOL_G,IDOL_LV,IDOL,UNIQUES,UNIQUE_BY_ID,PRIMAL,GA,GAME_SOURCE,CATKEYS,RIVEN_IDS} from "./catalog.js";
export {DATA_BUILD,MAXL,MAX_RULES,LVSTEPS,EZ_TMAX,NAME_MAX} from "./config.js";
export {fixAn,COPY,T,COLOURS,CLR,FIELDS,NEW_RULE,ALPHA,alphaKeep,nameOf,colOf,uid,newRule,MORE_ORDER,parseMore,moreStr,mval,mset,mrng,msetRng,mlist,msetList,hasRaw,ruleClash,anOnBasesOrReds,impossible,clip,encode,decode} from "./rule-format.js";
export {LANGS,LX,DC_REV,LANG,dl,BASED,REDD,LINED,dItemName,setLangId,setDcRev} from "./display-lang.js";
export {GA_COLOUR,gaRules,isGaRule,rulesIssues,USER_CODE,GAME_PRESETS,PRESETS,F,rngText,setF} from "./presets.js";
export {SIM,simRules,evaluate,REV,evalC,bumpRev} from "./rule-eval.js";
export {rnd,pick,wpick,MISC,tierLvl,tierPick,rollMods,CLASSES,HEROES,genItem,t0Chance,ilvlRL,mapSizes,mapMean,redPerMap,dropBases} from "./drop-sim.js";
export {ezHash,ezHashF,ezUseStorage,EZ,ezSave,ezSnap,ezRestore,ezLinked,EZ_PRESETS,EZ_PRE_IDS,ezPreset,EZ_OWNED,ezOwnedChanged,ezBadge} from "./easy-state.js";
/* the live Easy Mode state (EZ) starts once all engine modules exist; the page then loads the saved one (ezUseStorage) */
initEz();
