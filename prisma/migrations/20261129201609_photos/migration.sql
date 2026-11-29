-- CreateTable
CREATE TABLE "Photo" (
    "id" UUID NOT NULL,
    "ligneId" UUID NOT NULL,
    "image" BYTEA NOT NULL,
    "miniature" BYTEA NOT NULL,
    "largeur" INTEGER NOT NULL,
    "hauteur" INTEGER NOT NULL,
    "trace" JSONB,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Photo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Photo_ligneId_idx" ON "Photo"("ligneId");

-- AddForeignKey
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_ligneId_fkey" FOREIGN KEY ("ligneId") REFERENCES "Ligne"("id") ON DELETE CASCADE ON UPDATE CASCADE;
