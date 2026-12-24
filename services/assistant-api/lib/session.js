/**
 * Connexion de l'équipe : e-mail et mot de passe, tenus par l'authentification
 * de la base (Supabase Auth, projet irizee-assistant).
 *
 * Le navigateur ne parle jamais à la base : il passe par ce service, qui
 * appelle l'authentification avec la clé secrète. Les mots de passe ne sont
 * ni stockés ni journalisés ici ; la base n'en garde qu'une empreinte.
 *
 * Avoir un compte ne suffit pas : l'adresse doit figurer dans la table
 * `equipe`. C'est cette liste, relue à chaque appel (avec une minute de
 * mémoire), qui ouvre ou ferme l'accès. La retirer de la table ferme la page
 * à cette personne en une minute au plus.
 */
import { createHash } from 'node:crypto';
import { lire, f } from './base.js';

const adresse = () => (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const cle = () => process.env.SUPABASE_SECRET_KEY || '';

const MEMOIRE_MS = 60 * 1000;
export const MOT_DE_PASSE_MIN = 8;

/* Un appel à l'authentification. `jeton` est le laissez-passer d'une
   personne ; sans lui, l'appel est fait au nom du service. */
export async function auth(methode, chemin, { corps, jeton, delai = 6000 } = {}) {
  const entetes = { apikey: cle(), Authorization: 'Bearer ' + (jeton || cle()) };
  if (corps !== undefined) entetes['Content-Type'] = 'application/json';
  const r = await fetch(adresse() + '/auth/v1/' + chemin, {
    method: methode,
    headers: entetes,
    body: corps === undefined ? undefined : JSON.stringify(corps),
    signal: AbortSignal.timeout(delai),
  });
  let donnees = {};
  try { donnees = await r.json(); } catch (e) { /* réponse vide */ }
  return { ok: r.ok, statut: r.status, code: String((donnees && (donnees.error_code || donnees.error)) || ''), donnees: donnees || {} };
}

export const emailNet = (v) => (typeof v === 'string' ? v.trim().toLowerCase().slice(0, 254) : '');

const autorises = new Map();
export async function emailAutorise(email) {
  const e = emailNet(email);
  if (!e) return false;
  const connu = autorises.get(e);
  if (connu && Date.now() - connu.vu < MEMOIRE_MS) return connu.oui;
  const lignes = await lire('equipe', 'email=eq.' + f(e) + '&select=email&limit=1');
  const oui = lignes.length === 1;
  if (autorises.size > 500) autorises.clear();
  autorises.set(e, { oui, vu: Date.now() });
  return oui;
}

const condense = (texte) => createHash('sha256').update(String(texte)).digest('hex');
export const jetonDe = (req) => {
  const recu = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  return recu.length > 20 && recu.length < 4000 ? recu : '';
};

/* La personne connectée derrière un appel, ou null. Une panne de
   l'authentification lève une erreur : elle ne doit pas passer pour un
   mauvais laissez-passer, qui renverrait l'équipe à l'écran de connexion. */
const sessions = new Map();
export async function sessionDe(req) {
  const jeton = jetonDe(req);
  if (!jeton) return null;
  const k = condense(jeton);
  const connue = sessions.get(k);
  if (connue && Date.now() - connue.vu < MEMOIRE_MS) return { email: connue.email, jeton };
  const r = await auth('GET', 'user', { jeton });
  if (!r.ok) {
    if (r.statut === 401 || r.statut === 403) return null;
    throw new Error('authentification ' + r.statut);
  }
  const email = emailNet(r.donnees.email);
  if (!(await emailAutorise(email))) return null;
  if (sessions.size > 500) sessions.clear();
  sessions.set(k, { email, vu: Date.now() });
  return { email, jeton };
}
export const oublierSession = (jeton) => sessions.delete(condense(jeton));

/* Ce que la page garde sur l'appareil : le laissez-passer d'une heure, de
   quoi le renouveler, et l'heure à laquelle il expire. */
export function sessionPourLaPage(d) {
  if (!d || typeof d.access_token !== 'string' || typeof d.refresh_token !== 'string') return null;
  const expire = Number(d.expires_at) > 0 ? Number(d.expires_at) * 1000 : Date.now() + (Number(d.expires_in) || 3600) * 1000;
  return { acces: d.access_token, relance: d.refresh_token, expire };
}

/* La page interne et ses fonctions sont servies par le même domaine : tout
   autre site est refusé. */
export function memeOrigine(req) {
  const origine = req.headers.origin;
  return !origine || origine === 'https://' + req.headers.host || origine === 'http://' + req.headers.host;
}
