/** VIA/QMK Raw HID report size. */
export const REPORT_SIZE = 32;

export interface Transport {
  readonly label: string;
  readonly vendorId: number;
  readonly productId: number;
  send(report: Uint8Array): Promise<void>;
  /** Listens for incoming reports; returns a function that stops listening. */
  subscribe(listener: (report: Uint8Array) => void): () => void;
  /** Called when the device is unplugged or the connection drops. */
  onClose(listener: () => void): () => void;
  close(): Promise<void>;
}
