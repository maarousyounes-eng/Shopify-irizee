/**
 * Côté équipe : ce que la page interne (public/equipe) appelle pour voir les
 * demandes, répondre, clore, se dire disponible et suivre les questions.
 *
 * Accès : un code choisi par le propriétaire et posé dans Vercel sous
 * CODE_EQUIPE (12 caractères au moins). Il est envoyé dans l'en-tête
 * Authorization et comparé à durée constante ; les essais ratés sont limités
 * par adresse. La page et cette fonction sont servies par le même domaine :
 * aucun autre site ne peut l'appeler depuis un navigateur.
 *
 * Chaque appel à `liste` vaut signe de vie : c'est lui qui, avec
 * l'interrupteur « Disponible », décide si le visiteur se voit proposer une
 * réponse en direct (voir equipeEnLigne dans lib/base.js).
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import { adresseDe, frein, texteNet, UUID } from '../lib/commun.js';
import { baseActive, lire, ajouter, modifier, compter, f, EQUIPE_EN_LIGNE_MS } from '../lib/base.js';

const tropDEchecs = frein(15 * 60 * 1000, 8);
const CLIENT_SUR_SITE_MS = 30 * 1000;

const condense = (texte) => createHash('sha256').update(String(texte)).digest();

function autorise(req) {
  const code = process.env.CODE_EQUIPE || '';
  const recu = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  return code.length >= 12 && recu.length > 0 && timingSafeEqual(condense(recu), condense(code));
}

const CHAMPS =
  'id,cree_le,maj_le,etat,email,demande,demande_le,commande,client_vu_le,equipe_lu,nb_questions,page_chemin,premiere_question';

function presenter(c) {
  const vu = c.client_vu_le ? Date.parse(c.client_vu_le) : 0;
  return { ...c, sur_le_site: Date.now() - vu < CLIENT_SUR_SITE_MS };
}

async function reglageEquipe() {
  const [ligne] = await lire('reglages', 'cle=eq.equipe&select=valeur');
  return (ligne && ligne.valeur) || { disponible: false, vu_le: null };
}

async function suivi(jours) {
  const depuis = f(new Date(Date.now() - jours * 86400000).toISOString());
  const ev = (type) => compter('evenements', 'type=eq.' + type + '&cree_le=gte.' + depuis);
  const [conversations, questions, relais, cartes, clics, paniers, commandes, sansReponse] = await Promise.all([
    compter('conversations', 'cree_le=gte.' + depuis + '&nb_questions=gt.0'),
    compter('messages', 'role=eq.client&cree_le=gte.' + depuis),
    ev('relais_demande'),
    ev('carte_vue'),
    ev('carte_clic'),
    ev('panier'),
    ev('suivi_commande'),
    ev('sans_reponse'),
  ]);
  return { jours, conversations, questions, relais, cartes, clics, paniers, commandes, sans_reponse: sansReponse };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'methode' });
  // Un navigateur n'envoie pas d'en-tête Origin différent pour la page
  // interne elle-même : tout autre site est refusé.
  const origine = req.headers.origin;
  if (origine && origine !== 'https://' + req.headers.host && origine !== 'http://' + req.headers.host) {
    return res.status(403).json({ erreur: 'origine' });
  }
  if (!process.env.CODE_EQUIPE || process.env.CODE_EQUIPE.length < 12) {
    return res.status(503).json({ erreur: 'code_absent' });
  }

  const adresse = adresseDe(req);
  if (tropDEchecs(adresse, { compter: false })) return res.status(429).json({ erreur: 'trop_d_essais' });
  if (!autorise(req)) {
    tropDEchecs(adresse);
    return res.status(401).json({ erreur: 'code' });
  }
  if (!baseActive()) return res.status(503).json({ erreur: 'base_absente' });

  const corps = req.body || {};
  const id = typeof corps.id === 'string' && UUID.test(corps.id) ? corps.id : null;

  try {
    if (corps.action === 'liste') {
      const reglage = await reglageEquipe();
      const maintenant = new Date().toISOString();
      const [, demandes, closes] = await Promise.all([
        modifier('reglages', 'cle=eq.equipe', { valeur: { ...reglage, vu_le: maintenant }, maj_le: maintenant }),
        lire('conversations', 'etat=in.(attente,direct,email)&select=' + CHAMPS + '&order=demande_le.desc&limit=60'),
        lire('conversations', 'etat=eq.close&select=' + CHAMPS + '&order=maj_le.desc&limit=20'),
      ]);
      return res.status(200).json({
        disponible: Boolean(reglage.disponible),
        signe_de_vie_s: EQUIPE_EN_LIGNE_MS / 1000,
        demandes: demandes.map(presenter),
        closes: closes.map(presenter),
      });
    }

    if (corps.action === 'disponible') {
      const reglage = await reglageEquipe();
      const maintenant = new Date().toISOString();
      const valeur = { ...reglage, disponible: corps.actif === true, vu_le: maintenant };
      await modifier('reglages', 'cle=eq.equipe', { valeur, maj_le: maintenant });
      return res.status(200).json({ disponible: valeur.disponible });
    }

    if (corps.action === 'lire') {
      if (!id) return res.status(400).json({ erreur: 'id' });
      const [conv] = await lire('conversations', 'id=eq.' + f(id) + '&select=' + CHAMPS + ',commande_resume');
      if (!conv) return res.status(404).json({ erreur: 'conversation' });
      const apres = Number.isInteger(corps.apres) && corps.apres > 0 ? corps.apres : 0;
      const messages = await lire(
        'messages',
        'conversation_id=eq.' + f(id) + '&id=gt.' + apres + '&select=id,role,texte,cree_le&order=id.asc&limit=300'
      );
      if (!conv.equipe_lu) await modifier('conversations', 'id=eq.' + f(id), { equipe_lu: true });
      // Lien vers la commande dans l'admin Shopify, pour l'équipe seulement.
      const boutique = (process.env.SHOPIFY_BOUTIQUE || '').replace(/\.myshopify\.com$/, '');
      const numero = conv.commande_resume && String(conv.commande_resume.shopify || '');
      const admin =
        /^[a-z0-9-]+$/.test(boutique) && /^[0-9]+$/.test(numero)
          ? 'https://admin.shopify.com/store/' + boutique + '/orders/' + numero
          : null;
      return res.status(200).json({ conversation: presenter(conv), messages, admin });
    }

    if (corps.action === 'repondre') {
      if (!id) return res.status(400).json({ erreur: 'id' });
      const texte = texteNet(corps.texte, 2000);
      if (!texte) return res.status(400).json({ erreur: 'texte' });
      const [conv] = await lire('conversations', 'id=eq.' + f(id) + '&select=id,etat,client_vu_le');
      if (!conv) return res.status(404).json({ erreur: 'conversation' });
      const [ligne] = await ajouter('messages', [{ conversation_id: id, role: 'equipe', texte }]);
      // La conversation passe en direct si le visiteur est encore là pour
      // lire la réponse ; sinon elle reste une demande à traiter par e-mail.
      const surLeSite = presenter(conv).sur_le_site;
      const maj = { equipe_lu: true };
      if (conv.etat === 'attente' || (conv.etat === 'email' && surLeSite)) maj.etat = 'direct';
      await modifier('conversations', 'id=eq.' + f(id), maj);
      return res.status(200).json({ id: ligne.id, etat: maj.etat || conv.etat, sur_le_site: surLeSite });
    }

    if (corps.action === 'clore') {
      if (!id) return res.status(400).json({ erreur: 'id' });
      await modifier('conversations', 'id=eq.' + f(id), { etat: 'close', equipe_lu: true });
      await ajouter('messages', [{ conversation_id: id, role: 'systeme', texte: "Demande close par l'équipe." }]);
      return res.status(200).json({ etat: 'close' });
    }

    if (corps.action === 'suivi') {
      const depuis30 = f(new Date(Date.now() - 30 * 86400000).toISOString());
      const [sept, trente, recentes, sansReponse] = await Promise.all([
        suivi(7),
        suivi(30),
        lire(
          'conversations',
          'nb_questions=gt.0&select=id,cree_le,etat,nb_questions,page_chemin,premiere_question&order=cree_le.desc&limit=40'
        ),
        lire(
          'evenements',
          'type=eq.sans_reponse&cree_le=gte.' + depuis30 + '&select=conversation_id,detail,cree_le&order=cree_le.desc&limit=40'
        ),
      ]);
      return res.status(200).json({ periodes: [sept, trente], recentes, sans_reponse: sansReponse });
    }

    return res.status(400).json({ erreur: 'action' });
  } catch (e) {
    console.error('Équipe : action en échec', corps.action, e && e.message);
    return res.status(502).json({ erreur: 'indisponible' });
  }
}
