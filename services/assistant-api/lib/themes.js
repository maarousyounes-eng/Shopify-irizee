// Thèmes dans lesquels chaque question est rangée (voir lib/classer.js). La
// liste est fixe : le suivi de l'équipe compte par thème, et un thème renommé
// perdrait son historique.
export const THEMES = [
  ['choix', 'Choix du soin'],
  ['taches', 'Taches et résultats'],
  ['imperfections', 'Boutons et imperfections'],
  ['utilisation', 'Utilisation des soins'],
  ['ingredients', 'Ingrédients et tolérance'],
  ['livraison', 'Livraison et précommande'],
  ['commande', 'Commande en cours'],
  ['retours', 'Retours et remboursement'],
  ['prix', 'Prix et offres'],
  ['autre', 'Autre'],
];
export const THEME_PAR_DEFAUT = 'autre';

const CONNUS = new Set(THEMES.map((t) => t[0]));
export const themeConnu = (v) => typeof v === 'string' && CONNUS.has(v);
