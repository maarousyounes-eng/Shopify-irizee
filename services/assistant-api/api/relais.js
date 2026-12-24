/**
 * Relais vers l'équipe, côté visiteur.
 *
 * Le panneau du site appelle cette fonction pour demander une personne,
 * écrire à l'équipe et lire ses réponses. Le navigateur ne connaît que
 * l'identifiant de sa conversation, tiré au hasard par la base : il ne peut
 * lire que la sienne.
 *
 * Actions (POST, JSON) :
 *   etat       { conversation?, apres? }   état du relais, réponses de l'équipe
 *   demander   { conversation?, email?, precision? }
 *   email      { conversation, email }     e-mail laissé après coup
 *   message    { conversation, texte }
 *   evenement  { conversation?, type, produit? }   clic sur une carte, ajout au panier
 */
import { cors, adresseDe, frein, texteNet, UUID, EMAIL } from '../lib/commun.js';
import { baseActive, lire, ajouter, modifier, f, equipeEnLigne, noterEvenement } from '../lib/base.js';

/* Le panneau interroge toutes les quelques secondes pendant un relais. */
const tropDAppels = frein(5 * 60 * 1000, 240);
const tropDeDemandes = frein(15 * 60 * 1000, 6);
const tropDEmails = frein(15 * 60 * 1000, 6);

/* Sans réponse de l'équipe au bout de ce délai, on cesse de promettre du
   direct : la demande bascule en réponse par e-mail. */
const ATTENTE_MAX_MS = 3 * 60 * 1000;

const EVENEMENTS = new Set(['carte_clic', 'panier']);
const PRODUIT = /^[a-z0-9][a-z0-9-]{0,80}$/;

async function trouver(identifiant) {
  if (typeof identifiant !== 'string' || !UUID.test(identifiant)) return null;
  const [c] = await lire(
    'conversations',
    'id=eq.' + f(identifiant) + '&select=id,etat,email,demande_le,client_vu_le'
  );
  return c || null;
}

export default async function handler(req, res) {
  const autorise = cors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'methode' });
  if (!autorise) return res.status(403).json({ erreur: 'origine' });
  if (!baseActive()) return res.status(503).json({ erreur: 'indisponible' });

  const adresse = adresseDe(req);
  if (tropDAppels(adresse)) return res.status(429).json({ erreur: 'trop_de_demandes' });

  const corps = req.body || {};
  res.setHeader('Cache-Control', 'no-store');

  try {
    if (corps.action === 'evenement') {
      if (!EVENEMENTS.has(corps.type)) return res.status(400).json({ erreur: 'type' });
      const conv = await trouver(corps.conversation);
      const produit = typeof corps.produit === 'string' && PRODUIT.test(corps.produit) ? corps.produit : null;
      await noterEvenement(corps.type, conv && conv.id, produit ? { produit } : null);
      return res.status(200).json({ ok: true });
    }

    if (corps.action === 'etat') {
      const conv = await trouver(corps.conversation);
      const enLigne = await equipeEnLigne();
      if (!conv) return res.status(200).json({ etat: 'ia', en_ligne: enLigne, messages: [] });

      const apres = Number.isInteger(corps.apres) && corps.apres > 0 ? corps.apres : 0;
      const nouveaux = await lire(
        'messages',
        'conversation_id=eq.' + f(conv.id) + '&role=eq.equipe&id=gt.' + apres + '&select=id,texte&order=id.asc&limit=50'
      );

      let etat = conv.etat;
      const maj = {};
      if (etat === 'attente' && Date.now() - Date.parse(conv.demande_le) > ATTENTE_MAX_MS) {
        etat = 'email';
        maj.etat = 'email';
      }
      // Dit à l'équipe que le visiteur est encore sur le site, sans écrire à
      // chaque passage.
      if (etat !== 'ia' && etat !== 'close') {
        const vu = conv.client_vu_le ? Date.parse(conv.client_vu_le) : 0;
        if (Date.now() - vu > 10000) maj.client_vu_le = new Date().toISOString();
      }
      if (Object.keys(maj).length) await modifier('conversations', 'id=eq.' + f(conv.id), maj);
      if (maj.etat) {
        await ajouter('messages', [
          {
            conversation_id: conv.id,
            role: 'systeme',
            texte: conv.email
              ? "Personne n'a répondu à temps : le visiteur a été orienté vers une réponse par e-mail."
              : "Personne n'a répondu à temps : le visiteur a été invité à laisser son e-mail.",
          },
        ]);
      }
      return res.status(200).json({ etat, en_ligne: enLigne, email: conv.email || null, messages: nouveaux });
    }

    if (corps.action === 'demander') {
      if (tropDeDemandes(adresse)) return res.status(429).json({ erreur: 'trop_de_demandes' });
      const saisi = texteNet(corps.email, 254).toLowerCase();
      if (saisi && !EMAIL.test(saisi)) return res.status(400).json({ erreur: 'email' });
      const precision = texteNet(corps.precision, 600);

      // Équipe en ligne : la demande part tout de suite, l'e-mail est
      // facultatif. Hors ligne, c'est le seul moyen de répondre : il est exigé.
      const enLigne = await equipeEnLigne();
      if (!enLigne && !saisi) return res.status(400).json({ erreur: 'email', en_ligne: false });

      let conv = await trouver(corps.conversation);
      if (!conv) {
        const [creee] = await ajouter('conversations', [{}]);
        conv = creee;
      }
      const email = saisi || conv.email || null;
      const etat = enLigne ? 'attente' : 'email';

      // Ce que l'équipe lit en premier : la précision donnée, sinon la
      // dernière question posée à l'assistant.
      let demande = precision;
      if (!demande) {
        const [derniere] = await lire(
          'messages',
          'conversation_id=eq.' + f(conv.id) + '&role=eq.client&select=texte&order=id.desc&limit=1'
        );
        demande = derniere ? derniere.texte.slice(0, 600) : null;
      }
      const maintenant = new Date().toISOString();
      await modifier('conversations', 'id=eq.' + f(conv.id), {
        etat,
        email,
        demande,
        demande_le: maintenant,
        client_vu_le: maintenant,
        equipe_lu: false,
      });
      const lignes = [
        {
          conversation_id: conv.id,
          role: 'systeme',
          texte: enLigne
            ? 'Le visiteur demande une personne. Il attend sur le site.'
            : "Le visiteur demande une personne. L'équipe n'était pas en ligne : réponse attendue par e-mail.",
        },
      ];
      if (precision) lignes.push({ conversation_id: conv.id, role: 'client', texte: precision });
      const inseres = await ajouter('messages', lignes);
      await noterEvenement('relais_demande', conv.id, { en_ligne: enLigne });
      const dernier = inseres.reduce((max, l) => Math.max(max, l.id), 0);
      return res.status(200).json({ conversation: conv.id, etat, en_ligne: enLigne, email, dernier });
    }

    if (corps.action === 'email') {
      if (tropDEmails(adresse)) return res.status(429).json({ erreur: 'trop_de_demandes' });
      const email = texteNet(corps.email, 254).toLowerCase();
      if (!EMAIL.test(email)) return res.status(400).json({ erreur: 'email' });
      const conv = await trouver(corps.conversation);
      if (!conv) return res.status(404).json({ erreur: 'conversation' });
      if (!['attente', 'direct', 'email'].includes(conv.etat)) return res.status(409).json({ erreur: 'etat', etat: conv.etat });
      const maj = { email, client_vu_le: new Date().toISOString() };
      // Une demande qui attendait une adresse redevient à traiter.
      if (conv.etat === 'email') maj.equipe_lu = false;
      await modifier('conversations', 'id=eq.' + f(conv.id), maj);
      await ajouter('messages', [
        { conversation_id: conv.id, role: 'systeme', texte: 'Le visiteur a laissé son e-mail pour recevoir la réponse.' },
      ]);
      return res.status(200).json({ ok: true, etat: conv.etat, email });
    }

    if (corps.action === 'message') {
      const conv = await trouver(corps.conversation);
      if (!conv) return res.status(404).json({ erreur: 'conversation' });
      if (!['attente', 'direct', 'email'].includes(conv.etat)) return res.status(409).json({ erreur: 'etat', etat: conv.etat });
      const texte = texteNet(corps.texte, 600);
      if (!texte) return res.status(400).json({ erreur: 'texte' });
      const [ligne] = await ajouter('messages', [{ conversation_id: conv.id, role: 'client', texte }]);
      await modifier('conversations', 'id=eq.' + f(conv.id), {
        equipe_lu: false,
        client_vu_le: new Date().toISOString(),
      });
      return res.status(200).json({ ok: true, id: ligne.id, etat: conv.etat });
    }

    return res.status(400).json({ erreur: 'action' });
  } catch (e) {
    console.error('Relais en échec', corps.action, e && e.message);
    return res.status(502).json({ erreur: 'indisponible' });
  }
}
