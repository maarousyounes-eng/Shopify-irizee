/**
 * Accès à la base des conversations (Supabase, projet irizee-assistant).
 *
 * Le service parle à l'API REST de la base avec la clé secrète, qui ne quitte
 * jamais Vercel. Le navigateur d'un visiteur ne parle jamais à la base.
 * Sans SUPABASE_URL ou SUPABASE_SECRET_KEY, la base est dite inactive :
 * l'assistant répond quand même, mais rien n'est enregistré et le relais
 * vers l'équipe n'est pas proposé.
 */
const adresse = () => (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const cle = () => process.env.SUPABASE_SECRET_KEY || '';

export const baseActive = () => Boolean(adresse() && cle());

async function appel(methode, chemin, { corps, prefer, delai = 4000 } = {}) {
  const entetes = { apikey: cle(), Authorization: 'Bearer ' + cle() };
  if (corps !== undefined) entetes['Content-Type'] = 'application/json';
  if (prefer) entetes.Prefer = prefer;
  const r = await fetch(adresse() + '/rest/v1/' + chemin, {
    method: methode,
    headers: entetes,
    body: corps === undefined ? undefined : JSON.stringify(corps),
    signal: AbortSignal.timeout(delai),
  });
  if (!r.ok) throw new Error('base ' + methode + ' ' + chemin.split('?')[0] + ' ' + r.status);
  return r;
}

/* `requete` est une chaîne de filtres PostgREST déjà construite par le code,
   jamais par un visiteur : les valeurs venues du navigateur passent par
   `f()` avant d'y entrer. */
export const f = (valeur) => encodeURIComponent(String(valeur));

export async function lire(table, requete) {
  return (await appel('GET', table + '?' + requete)).json();
}

export async function ajouter(table, lignes) {
  return (await appel('POST', table, { corps: lignes, prefer: 'return=representation' })).json();
}

export async function modifier(table, filtre, valeurs) {
  return (await appel('PATCH', table + '?' + filtre, { corps: valeurs, prefer: 'return=representation' })).json();
}

export async function compter(table, filtre) {
  const r = await appel('HEAD', table + '?' + filtre, { prefer: 'count=exact' });
  const total = (r.headers.get('content-range') || '').split('/')[1];
  return Number(total) || 0;
}

/* Appelle une fonction SQL de la base (voir supabase/schema.sql). */
export async function fonction(nom, parametres) {
  return (await appel('POST', 'rpc/' + nom, { corps: parametres || {} })).json();
}

/* Un événement de suivi ne doit jamais faire échouer la demande en cours. */
export async function noterEvenement(type, conversation, detail) {
  if (!baseActive()) return;
  try {
    await ajouter('evenements', [{ type, conversation_id: conversation || null, detail: detail || null }]);
  } catch (e) {
    console.error('Événement non enregistré', type, e && e.message);
  }
}

/* L'équipe est dite en ligne quand l'interrupteur « Disponible » est allumé
   et que sa page interne a donné signe de vie depuis moins de deux minutes
   et demie. Sans ce second test, un interrupteur oublié promettrait du
   direct à vide. Le délai couvre un onglet laissé en arrière-plan : le
   navigateur n'y laisse passer qu'un appel par minute environ. */
export const EQUIPE_EN_LIGNE_MS = 150 * 1000;

export async function equipeEnLigne() {
  const [ligne] = await lire('reglages', 'cle=eq.equipe&select=valeur');
  const v = (ligne && ligne.valeur) || {};
  const vu = v.vu_le ? Date.parse(v.vu_le) : 0;
  return Boolean(v.disponible) && Date.now() - vu < EQUIPE_EN_LIGNE_MS;
}
