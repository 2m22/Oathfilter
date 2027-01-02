/* How a module card looks: colour and icon of each group, and the words and colours for what a rule does. No logic, no DOM. */
import {colOf} from "./rule-format.js";

export const MINE="My modules",COMMUNITY="Community";
/* group -> [rgb, icon path] */
export const LOOK={
  "All":["var(--acc-rgb)",'<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>'],
  "Bases":["251,191,36",'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>'],
  "Rares & idols":["167,139,250",'<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>'],
  "Reds, runes & more":["248,113,113",'<path d="M6 3h12l4 6-10 12L2 9zM2 9h20"/>'],
  [COMMUNITY]:["74,222,128",'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6M16 5a3.5 3.5 0 010 6M18 14c3 .5 4 3 4 6"/>'],
  [MINE]:["56,189,248",'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>']};
export const svg=g=>'<svg class="li" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+LOOK[g][1]+'</svg>';
export const hex=i=>colOf(i)[2];
export const KIND=["hide","show","hl","beam","sell","hide"],ACT=["Hide","Show","Highlight","Beam","Sell","Salvage"];
