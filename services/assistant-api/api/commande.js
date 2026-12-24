/**
 * Suivi de commande : retrouve une commande par son numéro ET l'e-mail
 * utilisé à l'achat.
 *
 * Les deux doivent correspondre. La réponse est la même que le numéro soit
 * inconnu ou que l'e-mail ne colle pas : on ne dit jamais lequel des deux est
 * faux, sinon la fonction servirait à deviner des numéros de commande. Les
 * essais sont limités par adresse.
 *
 * Ce qui revient au navigateur : l'état, la date, les articles et le lien de
 * suivi du transporteur. Jamais l'adresse, le nom ni le paiement. Aucune
 * action sur la commande : modifier ou annuler passe par une personne.
 *
 * Variables d'environnement :
 *   SHOPIFY_BOUTIQUE        domaine myshopify de la boutique
 *   SHOPIFY_CLIENT_ID       identifiant de l'appli « Irizée Assistant »
 *   SHOPIFY_CLIENT_SECRET   son secret, posé dans Vercel par le propriétaire
 *
 * L'appli vit dans le Dev Dashboard de Shopify, limitée à la lecture des
 * commandes. Shopify ne lui donne pas de jeton fixe : le service échange
 * l'identifiant et le secret contre un jeton valable 24 heures, qu'il garde
 * en mémoire et redemande avant l'échéance.
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import { cors, adresseDe, frein, texteNet, UUID, EMAIL } from '../lib/commun.js';
import { baseActive, lire, modifier, f, noterEvenement } from '../lib/base.js';

const VERSION_API = '2026-10';
const tropDEssais = frein(15 * 60 * 1000, 5);

const REQUETE = `query Suivi($q: String!) {
  orders(first: 1, query: $q) {
    nodes {
      legacyResourceId
      name
      email
      createdAt
      cancelledAt
      displayFulfillmentStatus
      lineItems(first: 5) { nodes { title quantity } }
      fulfillments(first: 5) {
        displayStatus
        trackingInfo(first: 2) { company number url }
      }
    }
  }
}`;

/* Jeton de l'appli, gardé en mémoire de l'instance jusqu'à cinq minutes
   avant son échéance. */
let jetonGarde = { valeur: '', echeance: 0 };

async function jetonShopify(boutique, { neuf = false } = {}) {
  if (!neuf && jetonGarde.valeur && Date.now() < jetonGarde.echeance) return jetonGarde.valeur;
  const r = await fetch('https://' + boutique + '/admin/oauth/access_token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: process.env.SHOPIFY_CLIENT_ID,
      client_secret: process.env.SHOPIFY_CLIENT_SECRET,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error('Shopify jeton ' + r.status);
  const d = await r.json();
  if (!d.access_token) throw new Error('Shopify jeton absent');
  jetonGarde = { valeur: d.access_token, echeance: Date.now() + (Number(d.expires_in) || 3600) * 1000 - 300000 };
  return jetonGarde.valeur;
}

async function demander(boutique, numero, neuf) {
  return fetch('https://' + boutique + '/admin/api/' + VERSION_API + '/graphql.json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': await jetonShopify(boutique, { neuf }) },
    body: JSON.stringify({ query: REQUETE, variables: { q: 'name:#' + numero } }),
    signal: AbortSignal.timeout(8000),
  });
}

const memeTexte = (a, b) =>
  timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

/* Quatre étapes, comme sur la carte du panneau. */
function etapeDe(commande) {
  if (commande.cancelledAt) return 'annulee';
  const envois = commande.fulfillments || [];
  if (envois.some((e) => e.displayStatus === 'DELIVERED')) return 'livree';
  if (envois.length || commande.displayFulfillmentStatus === 'FULFILLED') return 'expediee';
  if (['IN_PROGRESS', 'PARTIALLY_FULFILLED'].includes(commande.displayFulfillmentStatus)) return 'preparation';
  return 'recue';
}

function liensDeSuivi(commande) {
  const liens = [];
  for (const envoi of commande.fulfillments || []) {
    for (const s of envoi.trackingInfo || []) {
      if (s.url && /^https:\/\//i.test(s.url)) {
        liens.push({ transporteur: texteNet(s.company, 60), numero: texteNet(s.number, 60), url: s.url.slice(0, 500) });
      }
    }
  }
  return liens.slice(0, 3);
}

export default async function handler(req, res) {
  const autorise = cors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'methode' });
  if (!autorise) return res.status(403).json({ erreur: 'origine' });
  res.setHeader('Cache-Control', 'no-store');

  const boutique = process.env.SHOPIFY_BOUTIQUE || '';
  if (
    !/^[a-z0-9-]+\.myshopify\.com$/.test(boutique) ||
    !process.env.SHOPIFY_CLIENT_ID ||
    !process.env.SHOPIFY_CLIENT_SECRET
  ) {
    return res.status(503).json({ erreur: 'indisponible' });
  }

  const corps = req.body || {};
  const numero = texteNet(corps.numero, 20).replace(/[^0-9]/g, '');
  const email = texteNet(corps.email, 254).toLowerCase();
  if (!numero || numero.length > 10 || !EMAIL.test(email)) return res.status(400).json({ erreur: 'saisie' });

  if (tropDEssais(adresseDe(req))) {
    res.setHeader('Retry-After', '900');
    return res.status(429).json({ erreur: 'trop_de_demandes' });
  }

  const conversation = typeof corps.conversation === 'string' && UUID.test(corps.conversation) ? corps.conversation : null;

  try {
    let r = await demander(boutique, numero, false);
    // Jeton révoqué ou périmé avant l'heure : on en redemande un, une fois.
    if (r.status === 401) r = await demander(boutique, numero, true);
    if (!r.ok) throw new Error('Shopify ' + r.status);
    const donnees = await r.json();
    if (donnees.errors) {
      // Le message de Shopify dit quel champ ou quel droit manque : il va
      // dans les journaux, jamais au navigateur.
      throw new Error('Shopify : requête refusée, ' + JSON.stringify(donnees.errors).slice(0, 400));
    }
    const commande = (donnees.data && donnees.data.orders && donnees.data.orders.nodes[0]) || null;

    // Le filtre de Shopify est une recherche : on revérifie le numéro exact,
    // puis l'e-mail, à durée constante.
    const trouve =
      commande &&
      commande.name.replace(/[^0-9]/g, '') === numero &&
      typeof commande.email === 'string' &&
      memeTexte(commande.email.trim().toLowerCase(), email);

    // Numéro exact mais e-mail absent de la réponse : Shopify ne laisse pas
    // l'appli lire les données client, et aucun suivi ne peut aboutir.
    if (commande && commande.name.replace(/[^0-9]/g, '') === numero && typeof commande.email !== 'string') {
      console.warn('Suivi de commande : e-mail absent de la réponse Shopify pour un numéro existant');
    }

    if (!trouve) {
      await noterEvenement('suivi_commande', conversation, { trouve: false });
      return res.status(404).json({ erreur: 'introuvable' });
    }

    const articles = commande.lineItems.nodes.map((l) => ({ titre: texteNet(l.title, 120), quantite: l.quantity }));
    const resultat = {
      nom: commande.name,
      etape: etapeDe(commande),
      passee_le: commande.createdAt,
      articles,
      suivi: liensDeSuivi(commande),
    };

    // L'équipe retrouve la commande vérifiée sur la conversation, sans avoir
    // à la redemander au client.
    if (conversation && baseActive()) {
      try {
        const [conv] = await lire('conversations', 'id=eq.' + f(conversation) + '&select=id');
        if (conv) {
          await modifier('conversations', 'id=eq.' + f(conversation), {
            commande: commande.name,
            email,
            commande_resume: { ...resultat, shopify: commande.legacyResourceId },
          });
        }
      } catch (e) {
        console.error('Commande non rattachée', e && e.message);
      }
    }
    await noterEvenement('suivi_commande', conversation, { trouve: true, etape: resultat.etape });
    return res.status(200).json(resultat);
  } catch (e) {
    console.error('Suivi de commande en échec', e && e.message);
    return res.status(502).json({ erreur: 'indisponible' });
  }
}
