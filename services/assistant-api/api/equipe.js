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
import { baseActive, lire, ajouter, modifier, compter, fonction, f, EQUIPE_EN_LIGNE_MS } from '../lib/base.js';
import { THEMES, THEME_PAR_DEFAUT, themeConnu } from '../lib/themes.js';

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

/* Les lignes de la fonction SQL suivi_themes, rangées dans la liste fixe des
   thèmes et triées de la plus demandée à la moins demandée. Un thème inconnu
   ou absent rejoint « Autre ». */
function rangerThemes(lignes) {
  const par = new Map();
  for (const l of Array.isArray(lignes) ? lignes : []) {
    const id = themeConnu(l.theme) ? l.theme : THEME_PAR_DEFAUT;
    const t = par.get(id) || { questions: 0, sans_reponse: 0, relais: 0, paniers: 0 };
    for (const c of Object.keys(t)) t[c] += Number(l[c]) || 0;
    par.set(id, t);
  }
  return THEMES.filter(([id]) => par.has(id))
    .map(([id, nom]) => ({ id, nom, ...par.get(id) }))
    .sort((a, b) => b.questions - a.questions);
}

const debutDe = (jours) => new Date(Date.now() - jours * 86400000).toISOString();

async function suivi(jours) {
  const debut = debutDe(jours);
  const depuis = f(debut);
  const ev = (type) => compter('evenements', 'type=eq.' + type + '&cree_le=gte.' + depuis);
  const [conversations, questions, relais, cartes, clics, paniers, commandes, sansReponse, parTheme] = await Promise.all([
    compter('conversations', 'cree_le=gte.' + depuis + '&nb_questions=gt.0'),
    // Une question est un message du visiteur à l'assistant : elle porte un
    // thème. Ce qu'il écrit à l'équipe pendant un relais n'en porte pas.
    compter('messages', 'role=eq.client&theme=not.is.null&cree_le=gte.' + depuis),
    ev('relais_demande'),
    ev('carte_vue'),
    ev('carte_clic'),
    ev('panier'),
    ev('suivi_commande'),
    compter('messages', 'role=eq.client&sans_reponse=is.true&cree_le=gte.' + depuis),
    fonction('suivi_themes', { depuis: debut }),
  ]);
  return {
    jours, conversations, questions, relais, cartes, clics, paniers, commandes,
    sans_reponse: sansReponse,
    themes: rangerThemes(parTheme),
  };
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
      const depuis30 = f(debutDe(30));
      const [sept, trente, recentes, paniers] = await Promise.all([
        suivi(7),
        suivi(30),
        lire(
          'conversations',
          'nb_questions=gt.0&select=id,cree_le,etat,nb_questions,page_chemin,premiere_question,theme,demande_le&order=cree_le.desc&limit=40'
        ),
        lire('evenements', 'type=eq.panier&cree_le=gte.' + depuis30 + '&select=conversation_id&limit=500'),
      ]);
      const avecPanier = new Set(paniers.map((p) => p.conversation_id));
      const nomDe = new Map(THEMES);
      return res.status(200).json({
        periodes: [sept, trente],
        recentes: recentes.map((c) => ({
          id: c.id,
          cree_le: c.cree_le,
          nb_questions: c.nb_questions,
          page_chemin: c.page_chemin,
          premiere_question: c.premiere_question,
          theme: nomDe.get(themeConnu(c.theme) ? c.theme : THEME_PAR_DEFAUT),
          relais: Boolean(c.demande_le),
          panier: avecPanier.has(c.id),
        })),
      });
    }

    // Les questions d'un thème sur la période, les plus récentes d'abord.
    if (corps.action === 'theme') {
      if (!themeConnu(corps.theme)) return res.status(400).json({ erreur: 'theme' });
      const jours = corps.jours === 30 ? 30 : 7;
      const lignes = await lire(
        'messages',
        'role=eq.client&theme=eq.' + f(corps.theme) + '&cree_le=gte.' + f(debutDe(jours)) +
          '&select=id,conversation_id,texte,cree_le,sans_reponse,conversations(page_chemin,demande_le)&order=id.desc&limit=200'
      );
      return res.status(200).json({
        theme: corps.theme,
        jours,
        questions: lignes.map((m) => ({
          id: m.id,
          conversation: m.conversation_id,
          texte: m.texte,
          cree_le: m.cree_le,
          sans_reponse: Boolean(m.sans_reponse),
          page_chemin: (m.conversations && m.conversations.page_chemin) || null,
          relais: Boolean(m.conversations && m.conversations.demande_le),
        })),
      });
    }

    return res.status(400).json({ erreur: 'action' });
  } catch (e) {
    console.error('Équipe : action en échec', corps.action, e && e.message);
    return res.status(502).json({ erreur: 'indisponible' });
  }
}
