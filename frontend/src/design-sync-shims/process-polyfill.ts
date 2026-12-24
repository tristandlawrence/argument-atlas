// Shim used only by the design-sync entry (frontend/.design-sync-entry.ts).
// Never imported by the live app. Zero dependencies of its own, so ESM
// evaluation order guarantees this runs before any component module below
// it in the entry's import list — several components read
// process.env.NEXT_PUBLIC_API_URL at module top level (Next.js inlines this
// at build time; a plain esbuild bundle has no Node `process` global at all,
// which throws "process is not defined" on load otherwise).
if (typeof (globalThis as unknown as { process?: unknown }).process === "undefined") {
  (globalThis as unknown as { process: { env: Record<string, string> } }).process = {
    env: { NEXT_PUBLIC_API_URL: "http://localhost:4000/api" },
  };
}

export {};
