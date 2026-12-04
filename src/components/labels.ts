/** Renames Win and Alt to Cmd and Opt for the Mac view. */
export function macLabel(label: string, on: boolean): string {
  return on ? label.replace(/Win/g, 'Cmd').replace(/Alt/g, 'Opt') : label;
}
