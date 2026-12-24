import type { Metadata } from "next";
import { Suspense } from "react";
import { NewsPage } from "@/components/NewsPage";
import { loadNews } from "@/lib/data.server";

export const metadata: Metadata = { title: "News · Argument Atlas" };

export default async function News() {
  const items = await loadNews();
  return (
    <Suspense fallback={null}>
      <NewsPage items={items} />
    </Suspense>
  );
}
