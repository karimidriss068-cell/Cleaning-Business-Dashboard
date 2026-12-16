export type SseSink = { write(chunk: string): void; on(event: "close", fn: () => void): void };
export type CouncilSession = { id: string; status: string; events: unknown[]; subs: Set<SseSink> };
export const MODELS: { seat: string; chair: string };
export function startCouncil(prompt: string, mode?: "full" | "quick"): CouncilSession;
export function getSession(id: string): CouncilSession | undefined;
export function subscribe(s: unknown, res: SseSink): void;
export function listSaved(): { id: string }[];
export function loadSaved(id: string): unknown;
