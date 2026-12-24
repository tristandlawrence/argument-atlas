import { Suspense } from "react";
import { toCards } from "@/lib/claimCards";
import { loadClaims, loadGraph } from "@/lib/data.server";
import { ClaimsRoute } from "@/components/ClaimsRoute";

export default async function ClaimsPage() {
  const [claims, graph] = await Promise.all([loadClaims(), loadGraph()]);
  return (
    <Suspense fallback={null}>
      <ClaimsRoute claims={toCards(claims, graph)} />
    </Suspense>
  );
}
