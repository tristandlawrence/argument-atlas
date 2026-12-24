import type { Metadata } from "next";
import { ValuesPage } from "@/components/ValuesPage";
import { loadClaims } from "@/lib/data.server";

export const metadata: Metadata = { title: "Your values · Argument Atlas" };

export default async function Values() {
  const claims = await loadClaims();
  return <ValuesPage claims={claims.map(({ id, slug, title }) => ({ id, slug, title }))} />;
}
