/** True when the app runs inside the desktop shell, not in a browser. */
export const NATIVE = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
