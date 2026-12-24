/**
 * Ce que toutes les fonctions du service partagent : la liste des sites
 * autorisés, l'adresse de l'appelant et un frein par adresse.
 */
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const EMAIL = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,180}\.[a-z]{2,24}$/i;

export function originesAutorisees() {
  return (process.env.ORIGINES_AUTORISEES || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

/* Pose les en-têtes CORS et dit si l'appel vient d'un site autorisé. */
export function cors(req, res) {
  const origines = originesAutorisees();
  const origine = req.headers.origin;
  const autorise = Boolean(origine && origines.includes(origine));
  if (autorise) res.setHeader('Access-Control-Allow-Origin', origine);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Expose-Headers', 'X-Conversation');
  res.setHeader('Access-Control-Max-Age', '86400');
  return autorise;
}

export function adresseDe(req) {
  return (
    req.headers['x-real-ip'] ||
    String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    'inconnue'
  );
}

/* Frein par adresse. Il vit dans la mémoire d'une instance : il arrête
   l'emballement d'un navigateur ou une série d'essais, pas une attaque
   répartie. `compter: false` permet de vérifier sans consommer un passage. */
export function frein(fenetreMs, max) {
  const passages = new Map();
  return function depasse(cle, { compter = true } = {}) {
    const maintenant = Date.now();
    const recents = (passages.get(cle) || []).filter((t) => maintenant - t < fenetreMs);
    const trop = recents.length >= max;
    if (!trop && compter) recents.push(maintenant);
    passages.set(cle, recents);
    if (passages.size > 5000) {
      for (const [c, liste] of passages) {
        if (!liste.some((t) => maintenant - t < fenetreMs)) passages.delete(c);
      }
    }
    return trop;
  };
}

export const texteNet = (v, max) =>
  typeof v === 'string' ? v.replace(/\u0000/g, '').trim().slice(0, max) : '';
