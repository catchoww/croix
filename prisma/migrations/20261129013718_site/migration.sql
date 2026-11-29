-- CreateEnum
CREATE TYPE "TypeSite" AS ENUM ('FALAISE', 'BLOC', 'SALLE');

-- CreateEnum
CREATE TYPE "Visibilite" AS ENUM ('PRIVE', 'PUBLIC');

-- CreateTable
CREATE TABLE "Site" (
    "id" UUID NOT NULL,
    "utilisateurId" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "type" "TypeSite" NOT NULL,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "visibilite" "Visibilite" NOT NULL DEFAULT 'PRIVE',
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "modifieLe" TIMESTAMP(3) NOT NULL,
    "supprimeLe" TIMESTAMP(3),

    CONSTRAINT "Site_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Site_utilisateurId_idx" ON "Site"("utilisateurId");

-- AddForeignKey
ALTER TABLE "Site" ADD CONSTRAINT "Site_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "Utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;
