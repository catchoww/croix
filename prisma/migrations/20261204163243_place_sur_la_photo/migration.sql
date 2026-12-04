-- AlterTable
ALTER TABLE "Ligne" ADD COLUMN     "photoX" DOUBLE PRECISION,
ADD COLUMN     "photoY" DOUBLE PRECISION;

-- Une ligne est placée sur la photo en entier ou pas du tout, et jamais en dehors
ALTER TABLE "Ligne" ADD CONSTRAINT "Ligne_place_sur_la_photo" CHECK (
  ("photoX" IS NULL) = ("photoY" IS NULL)
  AND ("photoX" IS NULL OR ("photoX" BETWEEN 0 AND 1 AND "photoY" BETWEEN 0 AND 1))
);
