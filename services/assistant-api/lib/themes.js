/**
 * Les thèmes dans lesquels l'assistant range chaque question.
 *
 * La liste est fixe : c'est elle qui rend le suivi lisible côté équipe sans
 * relire les conversations. L'identifiant est écrit par le modèle (voir la
 * consigne) et enregistré avec la question ; « autre » reçoit aussi tout ce
 * qui n'a pas été classé.
 */
export const THEMES = [
  ['choix', 'Choix du soin'],
  ['taches', 'Taches et résultats'],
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

/* La première ligne de la réponse du modèle porte le thème. Elle est retirée
   avant que le moindre mot parte vers le navigateur. */
const LIGNE = /^\s*\[\[theme:([^\]\n]{0,40})\]\]\s*/;
const DEBUT = '[[theme:';

/* Rend { theme, reste } quand la ligne est complète, null tant que le début
   reçu peut encore en être une, et { theme: null, reste } quand ce n'en est
   pas une. */
export function lireTheme(tete) {
  const m = tete.match(LIGNE);
  if (m) {
    const lu = m[1].trim().toLowerCase();
    return { theme: themeConnu(lu) ? lu : THEME_PAR_DEFAUT, reste: tete.slice(m[0].length) };
  }
  const t = tete.replace(/^\s+/, '');
  const peutEncore = DEBUT.startsWith(t) || (t.startsWith(DEBUT) && !t.includes(']]'));
  if (peutEncore && t.length < 60) return null;
  return { theme: null, reste: tete };
}
