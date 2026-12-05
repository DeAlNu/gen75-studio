import type { MatrixResult } from '../../state/store';

export interface MatrixPollOptions {
  read: () => Promise<MatrixResult>;
  onPressed: (pressed: Set<string>) => void;
  /** The firmware does not know the request, so polling ends. */
  onUnsupported: () => void;
  /** Several reads in a row failed. Polling goes on. */
  onTrouble: (message: string) => void;
  interval?: number;
}

/** One lost reply is normal on USB, so only a run of failures is worth showing. */
export const REPORT_AFTER = 3;
const MAX_WAIT = 1000;

/** Reads the matrix again and again until the returned function is called. */
export function startMatrixPoll({ read, onPressed, onUnsupported, onTrouble, interval = 40 }: MatrixPollOptions): () => void {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let answered = false;
  let failures = 0;

  const next = (wait: number): void => {
    timer = setTimeout(() => void tick(), wait);
  };

  const tick = async (): Promise<void> => {
    const r = await read();
    if (stopped) return;
    if (r.ok) {
      answered = true;
      failures = 0;
      onPressed(r.pressed);
      next(interval);
    } else if (r.unsupported && !answered) {
      onUnsupported();
    } else {
      failures += 1;
      if (failures >= REPORT_AFTER) onTrouble(r.message);
      next(Math.min(interval * 2 ** failures, MAX_WAIT));
    }
  };

  void tick();
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
  };
}
