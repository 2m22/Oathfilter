/* How a module card looks: colour and icon of each group, and the words and colours for what a rule does. No logic, no DOM. */
import {colOf} from "./rule-format.js";

export const MINE="My modules";
/* group -> [rgb, icon path] */
export const LOOK={
  "All":["var(--acc-rgb)",'<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>'],
  "Chase & reds":["248,113,113",'<path d="M6 3h12l4 6-10 12L2 9zM2 9h20"/>'],
  "Armour":["251,191,36",'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>'],
  "Affixes":["167,139,250",'<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>'],
  "Runes, quivers, gems":["74,222,128",'<path d="M7 3h10l4 7-9 11-9-11zM9 10h6"/>'],
  "Cleanup":["148,163,184",'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'],
  [MINE]:["56,189,248",'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>']};
export const svg=g=>'<svg class="li" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+LOOK[g][1]+'</svg>';
export const hex=i=>colOf(i)[2];
export const KIND=["hide","show","hl","beam","sell","hide"],ACT=["Hide","Show","Highlight","Beam","Sell","Salvage"];
