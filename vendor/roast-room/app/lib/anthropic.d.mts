export const usage: { input: number; output: number; cacheRead: number; cacheWrite: number; calls: number };
export const actorContext: { run<T>(store: { userId: string }, fn: () => T): T };
