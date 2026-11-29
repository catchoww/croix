export type Theme = 'auto' | 'clair' | 'sombre';

export const CLE_THEME = 'theme';
// prévient le script du <head> qu'un autre thème vient d'être choisi
export const EVENEMENT_THEME = 'croix:theme';

// Lancé dans le <head>, avant le premier affichage : sans lui, un téléphone réglé en sombre verrait
// passer la page claire. En automatique, il suit aussi le téléphone quand celui-ci change de mode.
export const scriptTheme = `(() => {
  const systeme = matchMedia('(prefers-color-scheme: dark)');
  const appliquer = () => {
    let choix = null;
    try { choix = localStorage.getItem('${CLE_THEME}'); } catch {}
    const sombre = choix === 'sombre' || (choix !== 'clair' && systeme.matches);
    document.documentElement.dataset.theme = sombre ? 'sombre' : 'clair';
  };
  appliquer();
  systeme.addEventListener('change', appliquer);
  addEventListener('${EVENEMENT_THEME}', appliquer);
})();`;
