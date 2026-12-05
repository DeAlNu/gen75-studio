import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ESCAPE_HOLD_MS, guardKeys } from '../src/features/tester/keyGuard';
import { REPORT_AFTER, startMatrixPoll } from '../src/features/tester/matrixPoll';
import type { MatrixResult } from '../src/state/store';

const ok: MatrixResult = { ok: true, pressed: new Set(['0,0']) };
const lost: MatrixResult = { ok: false, message: 'no answer', unsupported: false };
const unknown: MatrixResult = { ok: false, message: 'unknown command', unsupported: true };

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

/** Answers with the listed results, then keeps answering with the last one. */
function poll(results: MatrixResult[]) {
  let reads = 0;
  const onPressed = vi.fn();
  const onUnsupported = vi.fn();
  const onTrouble = vi.fn();
  const stop = startMatrixPoll({
    read: async () => results[Math.min(reads++, results.length - 1)]!,
    onPressed,
    onUnsupported,
    onTrouble,
  });
  return { stop, onPressed, onUnsupported, onTrouble, reads: () => reads };
}

describe('startMatrixPoll', () => {
  it('keeps reading after a lost reply without showing an error', async () => {
    const p = poll([ok, lost, ok]);
    await vi.advanceTimersByTimeAsync(500);
    expect(p.onTrouble).not.toHaveBeenCalled();
    expect(p.onPressed.mock.calls.length).toBeGreaterThan(3);
    p.stop();
  });

  it('reports a run of failures, slows down, and recovers', async () => {
    const p = poll([ok, ...Array<MatrixResult>(REPORT_AFTER + 2).fill(lost), ok]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(p.onTrouble).toHaveBeenCalledWith('no answer');
    expect(p.onTrouble).toHaveBeenCalledTimes(3);
    expect(p.onPressed.mock.calls.length).toBeGreaterThan(3);
    p.stop();
  });

  it('never waits more than a second between tries', async () => {
    const p = poll([lost]);
    await vi.advanceTimersByTimeAsync(10_000);
    const before = p.reads();
    await vi.advanceTimersByTimeAsync(1000);
    expect(p.reads()).toBe(before + 1);
    p.stop();
  });

  it('gives up when the firmware does not know the request', async () => {
    const p = poll([unknown]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(p.onUnsupported).toHaveBeenCalledTimes(1);
    expect(p.reads()).toBe(1);
  });

  it('does not switch to browser keys after the matrix has been read once', async () => {
    const p = poll([ok, unknown, ok]);
    await vi.advanceTimersByTimeAsync(500);
    expect(p.onUnsupported).not.toHaveBeenCalled();
    expect(p.reads()).toBeGreaterThan(3);
    p.stop();
  });

  it('reads no more once stopped', async () => {
    const p = poll([ok]);
    await vi.advanceTimersByTimeAsync(200);
    p.stop();
    const before = p.reads();
    await vi.advanceTimersByTimeAsync(1000);
    expect(p.reads()).toBe(before);
  });
});

const key = (type: string, code: string, repeat = false): Event => Object.assign(new Event(type, { cancelable: true }), { code, repeat });

describe('guardKeys', () => {
  it('stops keys from reaching the page and hands them to the test', () => {
    const target = new EventTarget();
    const onKey = vi.fn();
    const page = vi.fn();
    const release = guardKeys(target, { onKey, onHoldEscape: () => undefined });
    for (const type of ['keydown', 'keypress', 'keyup']) target.addEventListener(type, page);

    for (const [type, code] of [['keydown', 'Tab'], ['keypress', 'Enter'], ['keyup', 'Space']] as const) {
      const e = key(type, code);
      target.dispatchEvent(e);
      expect(e.defaultPrevented, type).toBe(true);
    }
    expect(page).not.toHaveBeenCalled();
    expect(onKey).toHaveBeenCalledTimes(3);

    release();
    const after = key('keydown', 'Tab');
    target.dispatchEvent(after);
    expect(after.defaultPrevented).toBe(false);
    expect(page).toHaveBeenCalledTimes(1);
  });

  it('pauses only when Esc is held down', () => {
    const target = new EventTarget();
    const onHoldEscape = vi.fn();
    const release = guardKeys(target, { onHoldEscape });

    target.dispatchEvent(key('keydown', 'Escape'));
    vi.advanceTimersByTime(ESCAPE_HOLD_MS - 100);
    target.dispatchEvent(key('keyup', 'Escape'));
    vi.advanceTimersByTime(ESCAPE_HOLD_MS);
    expect(onHoldEscape).not.toHaveBeenCalled();

    target.dispatchEvent(key('keydown', 'Escape'));
    vi.advanceTimersByTime(ESCAPE_HOLD_MS / 2);
    target.dispatchEvent(key('keydown', 'Escape', true));
    vi.advanceTimersByTime(ESCAPE_HOLD_MS / 2);
    expect(onHoldEscape).toHaveBeenCalledTimes(1);
    release();
  });

  it('forgets a held Esc when the window loses focus or the test ends', () => {
    const target = new EventTarget();
    const onHoldEscape = vi.fn();
    const release = guardKeys(target, { onHoldEscape });

    target.dispatchEvent(key('keydown', 'Escape'));
    target.dispatchEvent(new Event('blur'));
    vi.advanceTimersByTime(ESCAPE_HOLD_MS);

    target.dispatchEvent(key('keydown', 'Escape'));
    release();
    vi.advanceTimersByTime(ESCAPE_HOLD_MS);
    expect(onHoldEscape).not.toHaveBeenCalled();
  });
});
