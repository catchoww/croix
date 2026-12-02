import { COTE_ENVOI, dimensionsReduites } from '@/domaine/photos';

// Le téléphone réduit la photo avant l'envoi : quelques centaines de Ko au lieu de plusieurs Mo.
// Si le navigateur n'y arrive pas, l'originale part et le serveur s'en charge.
export async function reduirePhoto(fichier: File): Promise<Blob> {
  try {
    const image = await createImageBitmap(fichier, { imageOrientation: 'from-image' });
    const { largeur, hauteur } = dimensionsReduites(image.width, image.height, COTE_ENVOI);
    const toile = document.createElement('canvas');
    toile.width = largeur;
    toile.height = hauteur;
    toile.getContext('2d')?.drawImage(image, 0, 0, largeur, hauteur);
    image.close();
    const reduite = await new Promise<Blob | null>((fin) => toile.toBlob(fin, 'image/jpeg', 0.85));
    return reduite ?? fichier;
  } catch {
    return fichier;
  }
}
