import { create } from 'zustand';
import type { MacroEntry } from '../core/macros';

export type Tab = 'keymap' | 'lighting' | 'functions' | 'macros' | 'tester' | 'profiles' | 'compare' | 'backup' | 'settings';

/** Comparison source: 'device', 'profile:<id>' or 'snapshot:<id>'. Empty means not picked yet. */
export type CompareSource = string;

export interface PendingAssign {
  code: number;
  label: string;
}

export interface EncoderTarget {
  index: number;
  clockwise: boolean;
}

interface Ui {
  tab: Tab;
  /** Keycode waiting for a click on a key of the keymap canvas. */
  pending: PendingAssign | null;
  /** Knob rotation selected as the target for a keycode from the palette. */
  encoderTarget: EncoderTarget | null;
  /** Macro changes not yet saved to the keyboard, by slot number. */
  macroDrafts: Record<number, MacroEntry>;
  compareA: CompareSource;
  compareB: CompareSource;
  setTab(tab: Tab): void;
  setCompare(a: CompareSource, b: CompareSource): void;
  setPending(p: PendingAssign | null): void;
  setEncoderTarget(t: EncoderTarget | null): void;
  setMacroDraft(index: number, entry: MacroEntry): void;
  clearMacroDrafts(): void;
  resetDeviceState(): void;
}

export const useUi = create<Ui>((set) => ({
  tab: 'keymap',
  pending: null,
  encoderTarget: null,
  macroDrafts: {},
  compareA: 'device',
  compareB: '',
  setTab: (tab) => set({ tab }),
  setCompare: (compareA, compareB) => set({ compareA, compareB }),
  setPending: (pending) => set({ pending }),
  setEncoderTarget: (encoderTarget) => set({ encoderTarget }),
  setMacroDraft: (index, entry) => set((s) => ({ macroDrafts: { ...s.macroDrafts, [index]: entry } })),
  clearMacroDrafts: () => set({ macroDrafts: {} }),
  resetDeviceState: () => set({ pending: null, encoderTarget: null, macroDrafts: {} }),
}));
