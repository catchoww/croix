-- CreateTable
CREATE TABLE "Partage" (
    "jeton" TEXT NOT NULL,
    "seanceId" UUID NOT NULL,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Partage_pkey" PRIMARY KEY ("jeton")
);

-- CreateIndex
CREATE UNIQUE INDEX "Partage_seanceId_key" ON "Partage"("seanceId");

-- AddForeignKey
ALTER TABLE "Partage" ADD CONSTRAINT "Partage_seanceId_fkey" FOREIGN KEY ("seanceId") REFERENCES "Seance"("id") ON DELETE CASCADE ON UPDATE CASCADE;
