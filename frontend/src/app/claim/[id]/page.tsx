import { notFound } from "next/navigation";
import { loadClaim, loadClaims } from "@/lib/data.server";
import { IS_STATIC } from "@/lib/static";
import { ClaimPageClient } from "./ClaimPageClient";

// The static snapshot needs every claim page listed up front. The live app must
// not export this at all: even an empty list makes Next.js treat the route as
// static, and the uncached API fetch then fails in a production build.
export const generateStaticParams = IS_STATIC
  ? async () => {
      const claims = await loadClaims();
      return claims.map((c) => ({ id: c.slug }));
    }
  : undefined;

export default async function ClaimPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const claim = await loadClaim(id);
  if (!claim) notFound();
  return <ClaimPageClient initialClaim={claim} />;
}
