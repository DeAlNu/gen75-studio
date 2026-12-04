import type { DeviceDefinition, LayoutOption, PhysicalKey } from './types';

/** Number of encoders the definition declares (highest index + 1). */
export function encoderCount(def: DeviceDefinition): number {
  return Math.max(-1, ...def.keys.map((k) => k.encoder ?? -1)) + 1;
}

/** Initial choice of every layout option: always choice 0. */
export function defaultChoices(def: DeviceDefinition): number[] {
  return def.layoutOptions.map(() => 0);
}

/** Choices that really have keys. A choice without keys would make keys vanish from the canvas. */
export function selectableChoices(def: DeviceDefinition, group: number): number[] {
  const set = new Set<number>();
  for (const k of def.keys) {
    if (k.option && k.option.group === group) set.add(k.option.choice);
  }
  return [...set].sort((a, b) => a - b);
}

/** Layout options worth showing: more than one choice with keys. */
export function adjustableOptions(def: DeviceDefinition): LayoutOption[] {
  return def.layoutOptions.filter((o) => selectableChoices(def, o.group).length > 1);
}

export function visibleKeys(def: DeviceDefinition, choices: readonly number[]): PhysicalKey[] {
  return def.keys.filter((k) => k.option === null || choices[k.option.group] === k.option.choice);
}
