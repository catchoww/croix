-- CreateTable
CREATE TABLE "Seance" (
    "id" UUID NOT NULL,
    "utilisateurId" TEXT NOT NULL,
    "siteId" UUID NOT NULL,
    "date" DATE NOT NULL,
    "notes" TEXT,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "modifieLe" TIMESTAMP(3) NOT NULL,
    "supprimeLe" TIMESTAMP(3),

    CONSTRAINT "Seance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Seance_utilisateurId_date_idx" ON "Seance"("utilisateurId", "date");

-- AddForeignKey
ALTER TABLE "Seance" ADD CONSTRAINT "Seance_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "Utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Seance" ADD CONSTRAINT "Seance_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
