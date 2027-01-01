/* What can take the keyboard focus inside a dialog, in order; hidden elements are left out. */
const FOCUSABLE='a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
export const focusables=root=>[...root.querySelectorAll(FOCUSABLE)].filter(e=>e.offsetParent!==null||e===document.activeElement);
