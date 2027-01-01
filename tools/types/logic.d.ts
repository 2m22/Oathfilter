/* The filter logic is checked without any browser types, so a use of document, window or localStorage is an error.
   This is the only thing outside the language it may use. */
declare var console: {warn(...a: unknown[]): void};
