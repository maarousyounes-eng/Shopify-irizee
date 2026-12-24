/**
 * Assistant du site Irizée : répond à une question d'un visiteur.
 *
 * Pourquoi cette fonction existe : la clé d'API ne peut pas vivre dans le
 * thème, qui est public. Le thème envoie la conversation ici, la fonction
 * interroge le modèle et renvoie la réponse au fil de l'eau.
 *
 * Ce qu'elle fait de la conversation : quand la base est branchée
 * (lib/base.js), la question et la réponse y sont enregistrées, pour le
 * relais vers l'équipe et le suivi des questions posées. Les journaux, eux,
 * ne reçoivent que des nombres de jetons. Sans base, rien n'est gardé.
 *
 * Ce qu'elle ne fait pas, volontairement :
 *   - elle ne lit aucune commande et ne modifie rien dans la boutique ;
 *   - elle ne répond qu'aux sites listés dans ORIGINES_AUTORISEES.
 *
 * Variables d'environnement attendues :
 *   ANTHROPIC_API_KEY     la clé, posée dans Vercel, jamais dans le dépôt
 *   ORIGINES_AUTORISEES   domaines séparés par des virgules
 *   MODELE                facultatif, par défaut claude-haiku-5-5
 *   SUPABASE_URL, SUPABASE_SECRET_KEY   facultatives, voir lib/base.js
 */
import Anthropic from '@anthropic-ai/sdk';
import { CONSIGNE } from '../lib/consigne.js';
import { UUID } from '../lib/commun.js';
import { baseActive, lire, ajouter, modifier, f } from '../lib/base.js';
import { waitUntil } from '@vercel/functions';
import { classer } from '../lib/classer.js';
import { THEME_PAR_DEFAUT } from '../lib/themes.js';

const MODELE_PAR_DEFAUT = 'claude-haiku-5-5';

/* Bornes d'une demande. Elles limitent ce qu'un appel peut coûter, quel que
   soit ce que le navigateur envoie. */
const MAX_MESSAGES = 21; // dix échanges, plus la question en cours
const MAX_QUESTION = 600; // caractères
const MAX_REPONSE = 3000; // une réponse passée, renvoyée par le navigateur
const MAX_JETONS = 3000; // réflexion comprise ; la consigne fixe la longueur

/* Frein par adresse. Il vit dans la mémoire d'une instance : il arrête
   l'emballement d'un navigateur, pas une attaque répartie. Le vrai plafond
   est la limite de dépense posée sur la clé, complétée par une règle de
   débit dans le pare-feu Vercel. */
const FENETRE_MS = 5 * 60 * 1000;
const MAX_PAR_FENETRE = 15;
const passages = new Map();

const REPLI =
  "Je ne peux pas répondre à cette question. Vous pouvez écrire à l'équipe à contact@irizee.com, elle répond sous 48 heures ouvrées.";

const TYPES_DE_PAGE = {
  product: 'la fiche produit',
  collection: 'le catalogue',
  cart: 'le panier',
  article: "un article de conseils",
  index: "la page d'accueil",
  page: 'une page du site',
};

function definirCors(req, res, origines) {
  const origine = req.headers.origin;
  if (origine && origines.includes(origine)) {
    res.setHeader('Access-Control-Allow-Origin', origine);
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Expose-Headers', 'X-Conversation');
  res.setHeader('Access-Control-Max-Age', '86400');
  return origine;
}

/* Retrouve la conversation annoncée par le navigateur, ou en ouvre une.
   Une panne de la base ne doit pas empêcher de répondre : on rend alors
   null et la question est traitée sans être enregistrée. */
async function ouvrirConversation(identifiant, page) {
  if (!baseActive()) return null;
  try {
    if (typeof identifiant === 'string' && UUID.test(identifiant)) {
      const [trouvee] = await lire('conversations', 'id=eq.' + f(identifiant) + '&select=id,etat,nb_questions');
      if (trouvee) return trouvee;
    }
    const type = page && typeof page.type === 'string' && TYPES_DE_PAGE[page.type] ? page.type : null;
    const chemin =
      page && typeof page.chemin === 'string' && /^\/[a-z0-9\-_/]{0,150}$/i.test(page.chemin) ? page.chemin : null;
    const [creee] = await ajouter('conversations', [{ page_type: type, page_chemin: chemin }]);
    return creee ? { id: creee.id, etat: creee.etat, nb_questions: 0 } : null;
  } catch (e) {
    console.error('Conversation non ouverte', e && e.message);
    return null;
  }
}

/* Les lignes [[...]] que la consigne fait écrire au modèle (carte d'un soin,
   suivi de commande, relais, question sans réponse) deviennent des
   événements : c'est ce qui alimente le suivi côté équipe. */
const MARQUE = /\[\[(carte:([a-z0-9][a-z0-9-]{0,80}):(decouvrir|acheter)|suivi|relais|inconnu)\]\]/g;

// Fait après l'envoi de la réponse, pour ne pas faire attendre le visiteur :
// la question est classée par thème, puis l'échange est enregistré.
async function classerPuisEnregistrer(conversation, messages, reponse, refus) {
  const classement = await classer(messages, reponse);
  // Un nom de thème seulement, jamais le contenu de l'échange.
  console.log('classement theme=' + (classement ? classement.theme : 'absent'));
  await enregistrer(
    conversation,
    messages[messages.length - 1].content,
    reponse,
    refus,
    classement && classement.theme,
    Boolean(classement && classement.sansReponse)
  );
}

async function enregistrer(conversation, question, reponse, refus, theme, sansReponseDit) {
  try {
    // Le thème et « sans réponse » sont portés par la question elle-même :
    // c'est ce que le suivi par thème compte côté équipe.
    const sansReponse = refus || sansReponseDit || /\[\[inconnu\]\]/.test(reponse);
    const base = { conversation_id: conversation.id, theme: null, sans_reponse: false };
    await ajouter('messages', [
      { ...base, role: 'client', texte: question.slice(0, 4000), theme: theme || THEME_PAR_DEFAUT, sans_reponse: sansReponse },
      { ...base, role: 'ia', texte: (reponse.trim() || REPLI).slice(0, 4000) },
    ]);
    const maj = { nb_questions: (conversation.nb_questions || 0) + 1, theme: theme || THEME_PAR_DEFAUT };
    if (!conversation.nb_questions) maj.premiere_question = question.slice(0, 600);
    const evenements = [];
    let m;
    MARQUE.lastIndex = 0;
    while ((m = MARQUE.exec(reponse))) {
      if (m[2]) evenements.push({ type: 'carte_vue', detail: { produit: m[2], mode: m[3] } });
      else if (m[1] !== 'inconnu') evenements.push({ type: m[1] + '_propose', detail: null });
    }
    // Un seul événement par question restée sans réponse, quel que soit le
    // signal : la ligne de thème en « non », [[inconnu]] ou un refus.
    if (sansReponse) {
      const detail = { question: question.slice(0, 600) };
      if (refus) detail.refus = true;
      evenements.push({ type: 'sans_reponse', detail });
    }
    await Promise.all([
      modifier('conversations', 'id=eq.' + f(conversation.id), maj),
      evenements.length
        ? ajouter('evenements', evenements.map((e) => ({ ...e, conversation_id: conversation.id })))
        : null,
    ]);
  } catch (e) {
    console.error('Échange non enregistré', e && e.message);
  }
}

function tropDeDemandes(adresse) {
  const maintenant = Date.now();
  const recents = (passages.get(adresse) || []).filter((t) => maintenant - t < FENETRE_MS);
  const depasse = recents.length >= MAX_PAR_FENETRE;
  if (!depasse) recents.push(maintenant);
  passages.set(adresse, recents);
  if (passages.size > 5000) {
    for (const [cle, liste] of passages) {
      if (!liste.some((t) => maintenant - t < FENETRE_MS)) passages.delete(cle);
    }
  }
  return depasse;
}

/* La conversation vient du navigateur : on la relit entièrement. Elle doit
   alterner visiteur et assistant, commencer et finir par le visiteur. */
export function lireMessages(brut) {
  if (!Array.isArray(brut) || brut.length === 0 || brut.length > MAX_MESSAGES) return null;
  if (brut.length % 2 === 0) return null;
  const messages = [];
  for (let i = 0; i < brut.length; i += 1) {
    const role = i % 2 === 0 ? 'user' : 'assistant';
    const m = brut[i];
    if (!m || m.role !== role || typeof m.content !== 'string') return null;
    const texte = m.content.trim();
    const max = role === 'user' ? MAX_QUESTION : MAX_REPONSE;
    if (!texte || texte.length > max) return null;
    messages.push({ role, content: texte });
  }
  return messages;
}

/* La page consultée aide à comprendre « ce soin » ou « il ». Elle entre dans
   la consigne : on n'en garde qu'un type connu, un chemin et un titre nets. */
export function lirePage(brut) {
  if (!brut || typeof brut !== 'object') return '';
  const type = TYPES_DE_PAGE[brut.type];
  if (!type) return '';
  const chemin =
    typeof brut.chemin === 'string' && /^\/[a-z0-9\-_/]{0,150}$/i.test(brut.chemin) ? brut.chemin : '';
  const titre =
    typeof brut.titre === 'string' ? brut.titre.replace(/[\r\n<>]/g, ' ').trim().slice(0, 120) : '';
  let phrase = `Le visiteur consulte en ce moment ${type}`;
  if (titre) phrase += ` « ${titre} »`;
  if (chemin) phrase += ` (${chemin})`;
  return phrase + '.';
}

export default async function handler(req, res) {
  const origines = (process.env.ORIGINES_AUTORISEES || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const origine = definirCors(req, res, origines);

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'methode' });

  // Sans liste d'origines, on refuse tout : une fonction ouverte est une
  // fonction que n'importe qui fait payer au propriétaire de la clé.
  if (!origines.length || !origines.includes(origine)) {
    return res.status(403).json({ erreur: 'origine' });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ erreur: 'cle_absente' });
  }

  const adresse =
    req.headers['x-real-ip'] ||
    String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    'inconnue';
  if (tropDeDemandes(adresse)) {
    res.setHeader('Retry-After', String(FENETRE_MS / 1000));
    return res.status(429).json({ erreur: 'trop_de_demandes' });
  }

  const corps = req.body || {};
  const messages = lireMessages(corps.messages);
  if (!messages) return res.status(400).json({ erreur: 'conversation_invalide' });

  // La consigne et les faits ne changent pas d'un appel à l'autre : ils sont
  // mis en cache. La page consultée vient après le repère de cache, sinon
  // chaque page visitée referait payer la consigne entière.
  // Quand une personne de l'équipe a pris la conversation, l'assistant se
  // tait : le panneau passe par api/relais.js.
  const conversation = await ouvrirConversation(corps.conversation, corps.page);
  if (conversation && (conversation.etat === 'attente' || conversation.etat === 'direct')) {
    res.setHeader('X-Conversation', conversation.id);
    return res.status(409).json({ erreur: 'relais', etat: conversation.etat });
  }

  const systeme = [{ type: 'text', text: CONSIGNE, cache_control: { type: 'ephemeral' } }];
  const page = lirePage(corps.page);
  if (page) systeme.push({ type: 'text', text: page });

  // L'en-tête 200 n'est envoyé qu'au premier mot : tant que rien n'est parti,
  // une panne peut encore être signalée par un vrai code d'erreur.
  let commence = false;
  let reponse = '';
  const ecrire = (texte) => {
    if (!commence) {
      commence = true;
      const entetes = {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Accel-Buffering': 'no',
      };
      if (conversation) entetes['X-Conversation'] = conversation.id;
      res.writeHead(200, entetes);
    }
    reponse += texte;
    res.write(texte);
  };

  try {
    // Vercel coupe la fonction à 30 s (vercel.json). Un délai plus court et
    // une seule nouvelle tentative laissent le temps de répondre par une
    // erreur lisible plutôt que d'être coupé sans rien dire.
    const client = new Anthropic({ timeout: 12000, maxRetries: 1 });
    const flux = client.messages.stream({
      model: process.env.MODELE || MODELE_PAR_DEFAUT,
      max_tokens: MAX_JETONS,
      output_config: { effort: 'medium' },
      system: systeme,
      messages,
    });
    // Le panneau n'affiche pas la mise en forme : un gras écrit malgré la
    // consigne arriverait sous forme d'astérisques, on les retire au passage.
    flux.on('text', (texte) => {
      const net = texte.replace(/\*/g, '');
      if (net) ecrire(net);
    });

    const final = await flux.finalMessage();

    // Un refus du modèle arrive avec un code 200 et peu ou pas de texte.
    const refus = final.stop_reason === 'refusal' || !commence;
    if (refus) ecrire(commence ? '\n\n' + REPLI : REPLI);


    // Des nombres seulement, jamais le contenu de l'échange.
    console.log(
      'reponse arret=' + final.stop_reason +
      ' entree=' + final.usage.input_tokens +
      ' cache_lu=' + final.usage.cache_read_input_tokens +
      ' cache_ecrit=' + final.usage.cache_creation_input_tokens +
      ' sortie=' + final.usage.output_tokens
    );
    // La réponse est complète : le panneau l'a dès maintenant. Le classement
    // et l'enregistrement se font ensuite, la fonction restant en vie pour eux.
    res.end();
    if (conversation) {
      const suite = classerPuisEnregistrer(conversation, messages, reponse, refus);
      waitUntil(suite);
      await suite;
    }
    return undefined;
  } catch (e) {
    // Le détail reste dans les journaux : il pourrait parler de la clé ou du
    // compte, et n'a rien à faire dans le navigateur.
    if (e instanceof Anthropic.RateLimitError) {
      console.error('Anthropic : débit dépassé');
    } else if (e instanceof Anthropic.APIError) {
      console.error('Anthropic a répondu', e.status);
    } else {
      console.error('Échec de la réponse', e && e.message);
    }
    if (commence) return res.end();
    const occupe = e instanceof Anthropic.RateLimitError;
    return res.status(occupe ? 503 : 502).json({ erreur: occupe ? 'occupe' : 'indisponible' });
  }
}
