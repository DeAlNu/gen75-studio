import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { gen75 } from '../src/core/definition';
import { DeviceSession } from '../src/core/session';
import { MockViaDevice } from '../src/core/transport/mock';
import { openNative, watchNative } from '../src/core/transport/native';
import type { NativeDevice, NativeEvent, NativeHid } from '../src/core/transport/native';
import { REPORT_SIZE } from '../src/core/transport/types';
import { ALLOWED_COMMANDS } from '../src/core/via/commands';

const DEVICE: NativeDevice = { path: 'hid#1', product: 'Gen75', vendorId: gen75.vendorId, productId: gen75.productId };

/** Jembatan palsu yang meneruskan report ke perangkat simulasi. */
function fakeHid(devices: NativeDevice[] = [DEVICE]) {
  const mock = new MockViaDevice(gen75);
  const sent: number[][] = [];
  const closed: number[] = [];
  let emit: (event: NativeEvent) => void = () => undefined;
  const hid: NativeHid = {
    list: async () => [...devices],
    open: async (_device, onEvent) => {
      emit = onEvent;
      mock.subscribe((data) => onEvent({ kind: 'report', data: Array.from(data) }));
      return 7;
    },
    send: async (_id, report) => {
      sent.push(report);
      await mock.send(Uint8Array.from(report));
    },
    close: async (id) => {
      closed.push(id);
    },
  };
  return { hid, sent, closed, devices, emit: (event: NativeEvent) => emit(event) };
}

describe('transport native', () => {
  it('mengembalikan null bila keyboard tidak terpasang', async () => {
    expect(await openNative(fakeHid([]).hid, gen75)).toBeNull();
  });

  it('menjalankan sesi perangkat lengkap lewat jembatan', async () => {
    const fake = fakeHid();
    const transport = await openNative(fake.hid, gen75);
    expect(transport?.label).toBe('Gen75');
    const state = await new DeviceSession(transport!, gen75).open();
    expect(state.keymap.length).toBeGreaterThan(0);
    expect(fake.sent.every((r) => r.length === REPORT_SIZE)).toBe(true);
  });

  it('menolak report dengan panjang salah', async () => {
    const transport = await openNative(fakeHid().hid, gen75);
    await expect(transport!.send(new Uint8Array(3))).rejects.toThrow('32 byte');
  });

  it('memberi tahu sekali saat perangkat dicabut, lalu menolak kirim', async () => {
    const fake = fakeHid();
    const transport = await openNative(fake.hid, gen75);
    const onClose = vi.fn();
    transport!.onClose(onClose);
    fake.emit({ kind: 'closed' });
    fake.emit({ kind: 'closed' });
    expect(onClose).toHaveBeenCalledTimes(1);
    await expect(transport!.send(new Uint8Array(REPORT_SIZE))).rejects.toThrow('disconnected');
  });

  it('menutup handle native sekali saja', async () => {
    const fake = fakeHid();
    const transport = await openNative(fake.hid, gen75);
    await transport!.close();
    await transport!.close();
    expect(fake.closed).toEqual([7]);
  });
});

describe('pemantau colokan native', () => {
  afterEach(() => vi.useRealTimers());

  it('hanya memberi tahu saat keyboard muncul kembali', async () => {
    vi.useFakeTimers();
    const fake = fakeHid();
    const onAppear = vi.fn();
    const stop = watchNative(fake.hid, gen75, onAppear, 1000);

    await vi.advanceTimersByTimeAsync(3000);
    expect(onAppear).not.toHaveBeenCalled();

    fake.devices.length = 0;
    await vi.advanceTimersByTimeAsync(1000);
    fake.devices.push(DEVICE);
    await vi.advanceTimersByTimeAsync(3000);
    expect(onAppear).toHaveBeenCalledTimes(1);

    stop();
    fake.devices.length = 0;
    await vi.advanceTimersByTimeAsync(1000);
    fake.devices.push(DEVICE);
    await vi.advanceTimersByTimeAsync(1000);
    expect(onAppear).toHaveBeenCalledTimes(1);
  });
});

describe('daftar putih perintah di sisi Rust', () => {
  it('sama persis dengan daftar di sisi TypeScript', () => {
    const source = readFileSync(new URL('../src-tauri/src/hid.rs', import.meta.url), 'utf8');
    const body = /const ALLOWED_COMMANDS: \[u8; \d+\] = \[([^\]]+)\]/.exec(source)?.[1] ?? '';
    const commands = body
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => Number(part));
    expect([...commands].sort((a, b) => a - b)).toEqual([...ALLOWED_COMMANDS].sort((a, b) => a - b));
  });
});
