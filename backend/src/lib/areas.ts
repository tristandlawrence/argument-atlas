import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

// Made by scripts/build-areas.py; the format is described in frontend/src/lib/areas.ts.
const FILE = new URL("../../data/areas.json.gz", import.meta.url);

type PostcodeEntry = { areas: string[][]; suburbs: Record<string, Record<string, unknown>> };
let file: { edition: string; postcodes: Record<string, PostcodeEntry> } | null = null;

/** Every street in the postcode with its areas, or none for a postcode with no street addresses. */
export function areasForPostcode(postcode: string): PostcodeEntry & { edition: string } {
  file ??= JSON.parse(gunzipSync(readFileSync(FILE)).toString()) as NonNullable<typeof file>;
  const entry = Object.hasOwn(file.postcodes, postcode) ? file.postcodes[postcode] : { areas: [], suburbs: {} };
  return { edition: file.edition, ...entry };
}
