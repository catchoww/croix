import sharp from 'sharp';
import { COTE_MINIATURE, COTE_PHOTO } from '@/domaine/photos';

// Réencodée plutôt que copiée : sharp n'écrit aucune métadonnée par défaut, ce qui retire
// la position GPS que le téléphone met dans chaque photo. rotate() applique l'orientation
// EXIF avant qu'elle disparaisse.
export async function preparerPhoto(fichier: Buffer) {
  const { data, info } = await sharp(fichier)
    .rotate()
    .resize({ width: COTE_PHOTO, height: COTE_PHOTO, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });
  const miniature = await sharp(fichier)
    .rotate()
    .resize({ width: COTE_MINIATURE, height: COTE_MINIATURE, fit: 'cover' })
    .jpeg({ quality: 70, mozjpeg: true })
    .toBuffer();

  return {
    image: new Uint8Array(data),
    miniature: new Uint8Array(miniature),
    largeur: info.width,
    hauteur: info.height,
  };
}
