// Le point-virgule, parce qu'un tableur réglé en français lit la virgule comme décimale
export const SEPARATEUR = ';';

// Un tableur exécute une cellule qui commence par l'un de ces signes : l'apostrophe la garde en
// texte. Elle est retirée à la lecture, un fichier exporté revient donc à l'identique.
const DEBUT_DE_FORMULE = /^[=+\-@\t\r]/;

function cellule(valeur: string | number | null) {
  if (valeur === null) return '';
  let texte = String(valeur);
  if (DEBUT_DE_FORMULE.test(texte)) texte = `'${texte}`;
  return /[";\n\r]/.test(texte) ? `"${texte.replaceAll('"', '""')}"` : texte;
}

// Avec l'indicateur d'ordre des octets en tête : sans lui, Excel lit les accents de travers
export function ecrireCsv(lignes: (string | number | null)[][]) {
  return (
    '\uFEFF' + lignes.map((ligne) => ligne.map(cellule).join(SEPARATEUR)).join('\r\n') + '\r\n'
  );
}

// Le séparateur le plus fréquent de la première ligne, hors guillemets : un fichier repassé par
// un tableur anglais arrive avec des virgules
function separateurDe(texte: string) {
  const compte = { ';': 0, ',': 0, '\t': 0 };
  let entreGuillemets = false;
  for (const caractere of texte) {
    if (caractere === '"') entreGuillemets = !entreGuillemets;
    else if (!entreGuillemets && caractere in compte) compte[caractere as keyof typeof compte]++;
    else if (!entreGuillemets && (caractere === '\n' || caractere === '\r')) break;
  }
  return (Object.keys(compte) as (keyof typeof compte)[]).reduce((a, b) =>
    compte[b] > compte[a] ? b : a,
  );
}

// Guillemets doublés, retours à la ligne dans une cellule, fins de ligne Windows : le format
// tel que les tableurs l'écrivent. Les lignes vides sont gardées, pour que la position d'une
// ligne reste celle du tableur.
export function lireCsv(texte: string): string[][] {
  const contenu = texte.replace(/^\uFEFF/, '');
  const separateur = separateurDe(contenu);
  const lignes: string[][] = [];
  let ligne: string[] = [];
  let valeur = '';
  let entreGuillemets = false;

  const finirCellule = () => {
    ligne.push(valeur.replace(/^'(?=[=+\-@\t\r])/, ''));
    valeur = '';
  };
  const finirLigne = () => {
    finirCellule();
    lignes.push(ligne);
    ligne = [];
  };

  for (let i = 0; i < contenu.length; i++) {
    const caractere = contenu[i];
    if (entreGuillemets) {
      if (caractere === '"' && contenu[i + 1] === '"') {
        valeur += '"';
        i++;
      } else if (caractere === '"') {
        entreGuillemets = false;
      } else {
        valeur += caractere;
      }
    } else if (caractere === '"') {
      entreGuillemets = true;
    } else if (caractere === separateur) {
      finirCellule();
    } else if (caractere === '\n' || caractere === '\r') {
      if (caractere === '\r' && contenu[i + 1] === '\n') i++;
      finirLigne();
    } else {
      valeur += caractere;
    }
  }
  if (valeur !== '' || ligne.length > 0) finirLigne();
  return lignes;
}
