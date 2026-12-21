-- CreateEnum
CREATE TYPE "CouleurPrises" AS ENUM ('JAUNE', 'ORANGE', 'ROUGE', 'ROSE', 'VIOLET', 'BLEU', 'VERT', 'MARRON', 'GRIS', 'NOIR', 'BLANC');

-- AlterTable
ALTER TABLE "Ligne" ADD COLUMN     "couleurPrises" "CouleurPrises";
