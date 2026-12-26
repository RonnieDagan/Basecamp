-- Two separate task lists replace the divider bars.
CREATE TYPE "TaskList" AS ENUM ('Wandern', 'NonWandern');
ALTER TABLE "Task" ADD COLUMN "list" "TaskList" NOT NULL DEFAULT 'Wandern';

-- Tasks that sat under a "Non-Wandern" bar go to that list; everything else stays in Wandern.
-- Tasks without a saved position were shown after the last positioned one, newest first.
WITH "positioned" AS (
  SELECT "id",
    COALESCE("order",
      (SELECT COALESCE(MAX("order"), 0) FROM "Task")
        + ROW_NUMBER() OVER (PARTITION BY "order" IS NULL ORDER BY "createdAt" DESC)) AS "position"
  FROM "Task"
)
UPDATE "Task" t SET "list" = 'NonWandern'
FROM "positioned" p
WHERE p."id" = t."id"
  AND (
    SELECT d."label" FROM "TaskDivider" d
    WHERE d."label" ILIKE '%wandern%' AND d."order" <= p."position"
    ORDER BY d."order" DESC, d."createdAt" DESC LIMIT 1
  ) ~* 'no[nt][^a-z]*wandern';
