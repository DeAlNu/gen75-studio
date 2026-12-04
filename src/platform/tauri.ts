import { Channel, invoke } from '@tauri-apps/api/core';
import type { NativeDevice, NativeEvent, NativeHid } from '../core/transport/native';

export const tauriHid: NativeHid = {
  list: (vendorId, productId) => invoke<NativeDevice[]>('hid_list', { vendorId, productId }),
  open: (device, onEvent) => {
    const events = new Channel<NativeEvent>();
    events.onmessage = onEvent;
    const { vendorId, productId, path } = device;
    return invoke<number>('hid_open', { vendorId, productId, path, events });
  },
  send: (id, report) => invoke<void>('hid_send', { id, report }),
  close: (id) => invoke<void>('hid_close', { id }),
};
