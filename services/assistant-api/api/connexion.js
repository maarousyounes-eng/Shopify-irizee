/**
 * Connexion à la page de l'équipe (public/equipe) : entrer avec un e-mail et
 * un mot de passe, recevoir un lien pour choisir ou refaire son mot de passe,
 * renouveler sa session, en sortir.
 *
 * Tout passe par l'authentification de la base (voir lib/session.js). Deux
 * règles tiennent l'ensemble :
 * - seules les adresses de la table `equipe` entrent, et un lien n'est envoyé
 *   qu'à elles ; la réponse est la même que l'adresse y soit ou non, pour ne
 *   pas dire à un inconnu qui fait partie de l'équipe ;
 * - les essais sont limités par adresse d'appel, en plus des limites de la
 *   base elle-même.
 *
 * Rien de ce que saisit la personne n'est écrit dans les journaux.
 */
import { adresseDe, frein, EMAIL } from '../lib/commun.js';
import { baseActive } from '../lib/base.js';
import {
  auth, emailNet, emailAutorise, sessionDe, oublierSession, sessionPourLaPage, memeOrigine, MOT_DE_PASSE_MIN,
} from '../lib/session.js';

const tropDEchecs = frein(15 * 60 * 1000, 8);
const tropDeLiens = frein(15 * 60 * 1000, 3);

const motDePasse = (v) => (typeof v === 'string' && v.length <= 200 ? v : '');

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'methode' });
  if (!memeOrigine(req)) return res.status(403).json({ erreur: 'origine' });
  if (!baseActive()) return res.status(503).json({ erreur: 'base_absente' });

  const corps = req.body || {};
  const adresse = adresseDe(req);

  try {
    if (corps.action === 'entrer') {
      if (tropDEchecs(adresse, { compter: false })) return res.status(429).json({ erreur: 'trop_d_essais' });
      const email = emailNet(corps.email);
      const secret = motDePasse(corps.mot_de_passe);
      const refuser = () => {
        tropDEchecs(adresse);
        return res.status(401).json({ erreur: 'identifiants' });
      };
      if (!EMAIL.test(email) || !secret) return refuser();
      const r = await auth('POST', 'token?grant_type=password', { corps: { email, password: secret } });
      if (!r.ok) {
        if (r.statut === 400 || r.statut === 401 || r.statut === 422) return refuser();
        if (r.statut === 429) return res.status(429).json({ erreur: 'trop_d_essais' });
        throw new Error('entrée ' + r.statut);
      }
      const session = sessionPourLaPage(r.donnees);
      if (!session || !(await emailAutorise(email))) return refuser();
      return res.status(200).json(session);
    }

    if (corps.action === 'lien') {
      const email = emailNet(corps.email);
      if (!EMAIL.test(email)) return res.status(400).json({ erreur: 'email' });
      if (tropDeLiens(adresse)) return res.status(429).json({ erreur: 'trop_de_liens' });
      if (await emailAutorise(email)) {
        // Première connexion : le compte n'existe pas encore. S'il existe,
        // la base le dit (422) et on passe à l'envoi.
        const compte = await auth('POST', 'admin/users', { corps: { email, email_confirm: true } });
        if (!compte.ok && compte.statut !== 422 && compte.statut !== 400) throw new Error('compte ' + compte.statut);
        const retour = (req.headers['x-forwarded-proto'] || 'https') + '://' + req.headers.host + '/equipe';
        const envoi = await auth('POST', 'recover?redirect_to=' + encodeURIComponent(retour), { corps: { email } });
        if (envoi.statut === 429) return res.status(429).json({ erreur: 'trop_de_liens' });
        if (!envoi.ok) throw new Error('lien ' + envoi.statut);
      }
      return res.status(200).json({ envoye: true });
    }

    if (corps.action === 'rafraichir') {
      const relance = typeof corps.relance === 'string' && corps.relance.length < 500 ? corps.relance : '';
      if (!relance) return res.status(401).json({ erreur: 'session' });
      const r = await auth('POST', 'token?grant_type=refresh_token', { corps: { refresh_token: relance } });
      if (!r.ok) {
        if (r.statut >= 400 && r.statut < 500 && r.statut !== 429) return res.status(401).json({ erreur: 'session' });
        throw new Error('relance ' + r.statut);
      }
      const session = sessionPourLaPage(r.donnees);
      const email = emailNet(r.donnees.user && r.donnees.user.email);
      if (!session || !(await emailAutorise(email))) return res.status(401).json({ erreur: 'session' });
      return res.status(200).json(session);
    }

    // Les deux actions suivantes demandent d'être déjà connecté : par le
    // lien reçu par e-mail, ou par une session en cours.
    const session = await sessionDe(req);
    if (!session) return res.status(401).json({ erreur: 'session' });

    if (corps.action === 'mot_de_passe') {
      const nouveau = motDePasse(corps.mot_de_passe);
      if (nouveau.length < MOT_DE_PASSE_MIN) return res.status(400).json({ erreur: 'mot_de_passe_court' });
      const r = await auth('PUT', 'user', { jeton: session.jeton, corps: { password: nouveau } });
      if (!r.ok) {
        if (r.code === 'same_password') return res.status(400).json({ erreur: 'meme_mot_de_passe' });
        if (r.statut === 422 || r.code === 'weak_password') return res.status(400).json({ erreur: 'mot_de_passe_faible' });
        if (r.statut === 401 || r.statut === 403) return res.status(401).json({ erreur: 'session' });
        throw new Error('mot de passe ' + r.statut);
      }
      return res.status(200).json({ enregistre: true });
    }

    if (corps.action === 'sortir') {
      oublierSession(session.jeton);
      await auth('POST', 'logout?scope=local', { jeton: session.jeton }).catch(() => {});
      return res.status(200).json({ sorti: true });
    }

    return res.status(400).json({ erreur: 'action' });
  } catch (e) {
    console.error('Connexion : action en échec', corps.action, e && e.message);
    return res.status(502).json({ erreur: 'indisponible' });
  }
}
