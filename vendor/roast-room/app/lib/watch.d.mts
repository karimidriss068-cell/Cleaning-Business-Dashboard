export function startWatching(): void;
export function getLive(id: string): { title?: string; mode?: string; status?: string; events?: unknown[] } | undefined;
export function runningId(): string | null;
export function listLive(): { id: string }[];
