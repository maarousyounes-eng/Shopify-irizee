// Thèmes dans lesquels l'assistant range chaque question. La liste est fixe :
// le suivi de l'équipe compte par thème, et un thème renommé perdrait son
// historique. Leur définition, celle que lit le modèle, est dans consigne.js.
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

// La ligne que le modèle écrit : [[theme:identifiant:oui]] ou
// [[theme:identifiant:non]], « non » quand il n'a pas trouvé la réponse dans
// les fiches. La consigne la demande en première ligne, mais au fil d'une
// conversation il lui arrive de la ranger en fin de réponse avec les autres
// lignes entre crochets : elle est donc lue et retirée où qu'elle se trouve.
const LIGNE = /\[\[theme:([^\]\n]{0,40})\]\]/gi;
const DEBUT = '[[theme:';
// Marque laissée à la place d'une ligne retirée, le temps de retirer aussi le
// saut de ligne qui la suit, même s'il arrive dans le morceau suivant.
const TROU = '\u0000';
const TROU_ET_SAUT = /\u0000[ \t]*\n/g;
const TROU_EN_FIN = /\u0000[ \t]*$/;

/**
 * Filtre posé sur le flux de la réponse. `passer` reçoit chaque morceau et
 * rend ce qui peut partir vers le navigateur ; un début de ligne de thème est
 * retenu jusqu'à ce qu'elle soit complète, pour ne jamais en montrer un bout.
 * `finir` rend ce qui était encore retenu à la fin du flux.
 */
export function filtreTheme() {
  let attente = '';
  let rienEcrit = true;
  const lu = { theme: null, sansReponse: false };

  function retirer() {
    attente = attente.replace(LIGNE, (tout, contenu) => {
      const [id, reponse] = contenu.split(':').map((x) => x.trim().toLowerCase());
      if (!lu.theme) lu.theme = themeConnu(id) ? id : THEME_PAR_DEFAUT;
      if (reponse === 'non') lu.sansReponse = true;
      return TROU;
    });
    attente = attente.replace(TROU_ET_SAUT, '');
  }
  // Longueur de la fin à retenir : un possible début de ligne de thème.
  function aRetenir() {
    const trou = attente.search(TROU_EN_FIN);
    if (trou !== -1) return attente.length - trou;
    const i = attente.lastIndexOf('[[');
    if (i !== -1) {
      const fin = attente.slice(i).toLowerCase();
      const debutPossible = fin.length < DEBUT.length ? DEBUT.startsWith(fin) : fin.startsWith(DEBUT);
      if (debutPossible && !fin.includes(']]') && fin.length < 60) return fin.length;
    }
    return attente.endsWith('[') ? 1 : 0;
  }
  function sortir(n) {
    // Une marque qui sort n'était pas suivie d'un saut de ligne : elle part seule.
    let net = attente.slice(0, n).replace(/\u0000[ \t]*/g, '');
    attente = attente.slice(n);
    // Rien ne part tant que la réponse ne commence pas par un vrai caractère.
    if (rienEcrit) net = net.replace(/^\s+/, '');
    if (net) rienEcrit = false;
    return net;
  }

  return {
    passer(texte) {
      attente += texte.split(TROU).join('');
      retirer();
      return sortir(attente.length - aRetenir());
    },
    finir() {
      retirer();
      // Une ligne de thème restée inachevée ne part pas non plus.
      const i = attente.toLowerCase().lastIndexOf(DEBUT);
      if (i !== -1 && !attente.slice(i).includes(']]')) attente = attente.slice(0, i);
      return sortir(attente.length);
    },
    get theme() { return lu.theme; },
    get sansReponse() { return lu.sansReponse; },
  };
}
