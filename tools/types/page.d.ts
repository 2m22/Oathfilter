/* What the page files may use besides the browser's own types (tools/tsconfig.page.json). Page elements are read loosely on purpose:
   the check is there for names, imports and calls that do not exist, not for the exact kind of an element. */
interface EventTarget {[k: string]: any}
interface Event {[k: string]: any}
interface Node {[k: string]: any}
interface Window {[k: string]: any}
interface ErrorConstructor {new(message?: any): Error}
interface Function {[k: string]: any}
declare var Sortable: any;
declare var Tesseract: any;
declare module "vue" {const Vue: any; export = Vue;}
