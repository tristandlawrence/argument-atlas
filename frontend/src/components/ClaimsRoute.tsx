"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { HomeBrowser } from "./HomeBrowser";
import { fromParams } from "@/lib/browserState";
import type { CardClaim } from "@/lib/claimCards";

/** Parses the initial filter state from the URL on the client, once, so the page can be statically exported. */
export function ClaimsRoute({ claims }: { claims: CardClaim[] }) {
  const sp = useSearchParams();
  // Only the first render seeds the state; HomeBrowser owns it after that and
  // mirrors it back into the URL itself.
  const [initial] = useState(() => ({ state: fromParams(new URLSearchParams(sp)), from: Number(sp.get("from")) || undefined }));
  return <HomeBrowser claims={claims} initial={initial.state} from={initial.from} />;
}
