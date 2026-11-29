-- CreateTable
CREATE TABLE "Secteur" (
    "id" UUID NOT NULL,
    "siteId" UUID NOT NULL,
    "nom" TEXT NOT NULL,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "modifieLe" TIMESTAMP(3) NOT NULL,
    "supprimeLe" TIMESTAMP(3),

    CONSTRAINT "Secteur_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Secteur_siteId_idx" ON "Secteur"("siteId");

-- AddForeignKey
ALTER TABLE "Secteur" ADD CONSTRAINT "Secteur_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;
