import type { DeviceDefinition } from '../core/definition/types';
import { openNative, watchNative } from '../core/transport/native';
import type { Transport } from '../core/transport/types';
import { findPairedWebHid, isWebHidSupported, requestWebHid } from '../core/transport/webhid';
import { tr } from '../i18n';
import { NATIVE } from './env';
import { tauriHid } from './tauri';

/** How the app finds the keyboard: WebHID in the browser, native commands in the .exe. */
export interface HidBackend {
  readonly supported: boolean;
  /** Called from the Connect button. */
  request(def: DeviceDefinition): Promise<Transport | null>;
  /** Automatic connection without a dialog. */
  findPaired(def: DeviceDefinition): Promise<Transport | null>;
  /** Reports when a keyboard is plugged in; returns a function that stops watching. */
  watch(def: DeviceDefinition, onDevice: () => void): () => void;
}

const web: HidBackend = {
  supported: isWebHidSupported(),
  request: requestWebHid,
  findPaired: findPairedWebHid,
  watch(_def, onDevice) {
    if (!isWebHidSupported()) return () => undefined;
    navigator.hid.addEventListener('connect', onDevice);
    return () => navigator.hid.removeEventListener('connect', onDevice);
  },
};

const native: HidBackend = {
  supported: true,
  async request(def) {
    const transport = await openNative(tauriHid, def);
    if (!transport) throw new Error(tr('No Gen 75 keyboard found. Use the USB cable', 'Keyboard Gen 75 tidak terdeteksi. Pakai kabel USB'));
    return transport;
  },
  findPaired: (def) => openNative(tauriHid, def),
  watch: (def, onDevice) => watchNative(tauriHid, def, onDevice),
};

export const hid: HidBackend = NATIVE ? native : web;
