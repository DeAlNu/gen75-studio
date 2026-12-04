import { tr } from '../../i18n';
import type { DeviceDefinition } from '../definition/types';
import { REPORT_SIZE } from './types';
import type { Transport } from './types';

export interface NativeDevice {
  path: string;
  product: string;
  vendorId: number;
  productId: number;
}

export type NativeEvent = { kind: 'report'; data: number[] } | { kind: 'closed' };

/** Bridge to the native side (the hid_* commands in src-tauri/src/hid.rs). */
export interface NativeHid {
  list(vendorId: number, productId: number): Promise<NativeDevice[]>;
  open(device: NativeDevice, onEvent: (event: NativeEvent) => void): Promise<number>;
  send(id: number, report: number[]): Promise<void>;
  close(id: number): Promise<void>;
}

class NativeTransport implements Transport {
  readonly label: string;
  readonly vendorId: number;
  readonly productId: number;
  private readonly listeners = new Set<(report: Uint8Array) => void>();
  private readonly closeListeners = new Set<() => void>();
  private id: number | null = null;
  private closed = false;

  constructor(
    private readonly hid: NativeHid,
    private readonly device: NativeDevice,
  ) {
    this.label = device.product || 'Keyboard';
    this.vendorId = device.vendorId;
    this.productId = device.productId;
  }

  async open(): Promise<void> {
    this.id = await this.hid.open(this.device, this.onEvent);
  }

  private readonly onEvent = (event: NativeEvent): void => {
    if (this.closed) return;
    if (event.kind === 'closed') {
      this.finish();
      return;
    }
    const data = Uint8Array.from(event.data);
    for (const l of this.listeners) l(data);
  };

  private finish(): void {
    if (this.closed) return;
    this.closed = true;
    for (const l of this.closeListeners) l();
  }

  async send(report: Uint8Array): Promise<void> {
    if (this.closed || this.id === null) throw new Error(tr('the device is already disconnected', 'perangkat sudah terputus'));
    if (report.length !== REPORT_SIZE) throw new Error(tr(`a report must be ${REPORT_SIZE} bytes`, `report harus ${REPORT_SIZE} byte`));
    await this.hid.send(this.id, Array.from(report));
  }

  subscribe(listener: (report: Uint8Array) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onClose(listener: () => void): () => void {
    this.closeListeners.add(listener);
    return () => this.closeListeners.delete(listener);
  }

  async close(): Promise<void> {
    this.finish();
    const id = this.id;
    this.id = null;
    if (id !== null) await this.hid.close(id);
  }
}

/** Opens the first matching keyboard, or null when none is attached. */
export async function openNative(hid: NativeHid, def: DeviceDefinition): Promise<Transport | null> {
  const [device] = await hid.list(def.vendorId, def.productId);
  if (!device) return null;
  const transport = new NativeTransport(hid, device);
  await transport.open();
  return transport;
}

/**
 * Calls onAppear when a keyboard shows up (absent, then present). The first reading does not
 * count, and a keyboard that stays attached after the user disconnected it is left alone.
 */
export function watchNative(hid: NativeHid, def: DeviceDefinition, onAppear: () => void, intervalMs = 2000): () => void {
  let present: boolean | null = null;
  let polling = false;

  const poll = async (): Promise<void> => {
    if (polling) return;
    polling = true;
    try {
      const now = (await hid.list(def.vendorId, def.productId)).length > 0;
      if (present === false && now) onAppear();
      present = now;
    } catch {
      /* listing failed; tried again on the next round */
    } finally {
      polling = false;
    }
  };

  void poll();
  const timer = setInterval(() => void poll(), intervalMs);
  return () => clearInterval(timer);
}
