-- Run once, before `prisma db push`, on a database whose claim ratings are still yes or no.
-- Yes becomes 4 and no becomes 2: the middle of each half, since how strongly people felt was never asked.
ALTER TABLE "ClaimVote"
  ALTER COLUMN "agree" TYPE INTEGER USING (CASE WHEN "agree" THEN 4 ELSE 2 END),
  ALTER COLUMN "wellConstructed" TYPE INTEGER USING (CASE WHEN "wellConstructed" THEN 4 ELSE 2 END);
