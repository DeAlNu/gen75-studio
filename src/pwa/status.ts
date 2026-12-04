import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import type { StoreApi } from 'zustand/vanilla';

/**
 * unsupported: the browser or context has no service worker support (needs HTTPS or localhost).
 * disabled: off on purpose, in development mode.
 */
export type OfflineState = 'unsupported' | 'disabled' | 'idle' | 'installing' | 'ready' | 'error';

export interface PwaState {
  offline: OfflineState;
  /** A new version is downloaded and waiting. */
  updateReady: boolean;
  online: boolean;
  /** The browser offers installation as an app. */
  installable: boolean;
  standalone: boolean;
  /** Cache version serving this page. */
  version: string | null;
  checking: boolean;
  checkedAt: number | null;
}

export type PwaStore = StoreApi<PwaState>;

export function createPwaStore(): PwaStore {
  return createStore<PwaState>(() => ({
    offline: 'idle',
    updateReady: false,
    online: typeof navigator === 'undefined' ? true : navigator.onLine !== false,
    installable: false,
    standalone: false,
    version: null,
    checking: false,
    checkedAt: null,
  }));
}

export const pwaStore = createPwaStore();

export function usePwa<T>(selector: (s: PwaState) => T): T {
  return useStore(pwaStore, selector);
}
