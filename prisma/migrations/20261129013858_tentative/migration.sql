-- CreateEnum
CREATE TYPE "Style" AS ENUM ('A_VUE', 'FLASH', 'APRES_TRAVAIL');

-- CreateEnum
CREATE TYPE "Mode" AS ENUM ('TETE', 'MOULINETTE');

-- CreateEnum
CREATE TYPE "Ressenti" AS ENUM ('PLUS_FACILE', 'JUSTE', 'PLUS_DUR');

-- CreateTable
CREATE TABLE "Tentative" (
    "id" UUID NOT NULL,
    "seanceId" UUID NOT NULL,
    "ligneId" UUID NOT NULL,
    "essais" INTEGER NOT NULL,
    "enchainee" BOOLEAN NOT NULL,
    "style" "Style",
    "mode" "Mode",
    "ressenti" "Ressenti",
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "modifieLe" TIMESTAMP(3) NOT NULL,
    "supprimeLe" TIMESTAMP(3),

    CONSTRAINT "Tentative_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Tentative_ligneId_idx" ON "Tentative"("ligneId");

-- CreateIndex
CREATE UNIQUE INDEX "Tentative_seanceId_ligneId_key" ON "Tentative"("seanceId", "ligneId");

-- AddForeignKey
ALTER TABLE "Tentative" ADD CONSTRAINT "Tentative_seanceId_fkey" FOREIGN KEY ("seanceId") REFERENCES "Seance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tentative" ADD CONSTRAINT "Tentative_ligneId_fkey" FOREIGN KEY ("ligneId") REFERENCES "Ligne"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
