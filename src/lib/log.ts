export function logError(at: string, e: unknown, extra: Record<string, unknown> = {}) {
  console.error(JSON.stringify({ level: "error", at, msg: e instanceof Error ? e.message : String(e), ts: new Date().toISOString(), ...extra }));
}
