export type Seat = { key: string; name: string; short?: string; color?: string; initials?: string; [k: string]: unknown };
export const BOARD: { mode: string; default: string[] };
export function loadRoster(): Seat[];
