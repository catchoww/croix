-- AlterTable
ALTER TABLE "Photo" ADD COLUMN     "secteurId" UUID,
ALTER COLUMN "ligneId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Photo_secteurId_idx" ON "Photo"("secteurId");

-- AddForeignKey
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_secteurId_fkey" FOREIGN KEY ("secteurId") REFERENCES "Secteur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Une photo appartient à une ligne ou à un secteur, jamais aux deux ni à aucun
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_ligne_ou_secteur" CHECK (("ligneId" IS NULL) <> ("secteurId" IS NULL));
