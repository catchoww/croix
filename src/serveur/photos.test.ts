import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { preparerPhoto } from './photos';

// Une photo de téléphone en portrait : enregistrée couchée, avec l'orientation et une
// position GPS dans ses métadonnées
function photoDeTelephone() {
  return sharp({
    create: { width: 3000, height: 2000, channels: 3, background: { r: 120, g: 110, b: 100 } },
  })
    .jpeg()
    .withMetadata({ orientation: 6 })
    .withExif({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '48/1 26/1 47/1' } })
    .toBuffer();
}

describe('preparerPhoto', () => {
  it('retire toutes les métadonnées, position comprise', async () => {
    const source = await photoDeTelephone();
    expect((await sharp(source).metadata()).exif).toBeDefined();

    const { image, miniature } = await preparerPhoto(source);
    for (const fichier of [image, miniature]) {
      const metadonnees = await sharp(fichier).metadata();
      expect(metadonnees.exif).toBeUndefined();
      expect(metadonnees.orientation).toBeUndefined();
    }
  });

  it('redresse la photo et la réduit à 1600 pixels', async () => {
    const { image, largeur, hauteur } = await preparerPhoto(await photoDeTelephone());
    expect({ largeur, hauteur }).toEqual({ largeur: 1067, hauteur: 1600 });
    expect(await sharp(image).metadata()).toMatchObject({ width: 1067, height: 1600 });
  });

  it('fait une miniature carrée', async () => {
    const { miniature } = await preparerPhoto(await photoDeTelephone());
    expect(await sharp(miniature).metadata()).toMatchObject({ width: 400, height: 400 });
  });

  it('refuse un fichier qui n’est pas une image', async () => {
    await expect(preparerPhoto(Buffer.from('pas une photo'))).rejects.toThrow();
  });
});
