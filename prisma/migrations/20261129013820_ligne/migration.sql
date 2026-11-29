-- CreateEnum
CREATE TYPE "Discipline" AS ENUM ('BLOC', 'VOIE');

-- CreateTable
CREATE TABLE "Ligne" (
    "id" UUID NOT NULL,
    "secteurId" UUID NOT NULL,
    "discipline" "Discipline" NOT NULL,
    "nom" TEXT NOT NULL,
    "cotation" TEXT,
    "rang" INTEGER,
    "hauteur" INTEGER,
    "departAssis" BOOLEAN NOT NULL DEFAULT false,
    "circuitCouleur" TEXT,
    "circuitNumero" TEXT,
    "degaines" INTEGER,
    "retireeLe" TIMESTAMP(3),
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "modifieLe" TIMESTAMP(3) NOT NULL,
    "supprimeLe" TIMESTAMP(3),

    CONSTRAINT "Ligne_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Ligne_secteurId_idx" ON "Ligne"("secteurId");

-- AddForeignKey
ALTER TABLE "Ligne" ADD CONSTRAINT "Ligne_secteurId_fkey" FOREIGN KEY ("secteurId") REFERENCES "Secteur"("id") ON DELETE CASCADE ON UPDATE CASCADE;
