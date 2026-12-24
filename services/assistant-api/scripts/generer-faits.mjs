#!/usr/bin/env node
/**
 * Construit lib/faits.js à partir du site en ligne.
 *
 * L'assistant ne répond qu'avec ce que contient ce fichier. On le tire du
 * site lui-même plutôt que de le rédiger à la main : ce que le visiteur lit
 * sur une fiche et ce que l'assistant lui répond ne peuvent alors pas se
 * contredire. À relancer après tout changement de fiche, de prix, de FAQ ou
 * de politique, puis redéployer.
 *
 *   npm run faits                      → lit https://irizee.com
 *   npm run faits -- https://autre     → lit un autre domaine
 *
 * Le site refuse les rafales de requêtes : une pause sépare chaque page, et
 * le script attend de lui-même quand le site le demande.
 */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const SITE = (process.argv[2] || 'https://irizee.com').replace(/\/$/, '');
const ICI = path.dirname(fileURLToPath(import.meta.url));
const SORTIE = path.join(ICI, '..', 'lib', 'faits.js');
const PAUSE_MS = 4000;

/* Sections d'une fiche qui ne disent rien du produit. */
const SECTIONS_ECARTEES = /newsletter|ugc|engagements/i;

const POLITIQUES = [
  ['Livraison et précommande', '/policies/shipping-policy'],
  ['Retours et remboursements', '/policies/refund-policy'],
];

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function lire(chemin, essai = 1) {
  const reponse = await fetch(SITE + chemin, {
    headers: { 'User-Agent': 'irizee-assistant-faits/1.0' },
  });
  // 429 : le site demande d'attendre. On obéit, quatre fois au plus.
  if (reponse.status === 429 && essai < 5) {
    const attente = Number(reponse.headers.get('retry-after')) || 30 * essai;
    console.log(`${chemin} : le site demande d'attendre ${attente} s`);
    await pause(attente * 1000);
    return lire(chemin, essai + 1);
  }
  if (!reponse.ok) throw new Error(`${chemin} a répondu ${reponse.status}`);
  await pause(PAUSE_MS);
  return reponse.text();
}

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decoder(texte) {
  return texte
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (tout, nom) => ENTITES[nom.toLowerCase()] ?? tout);
}

/* Du HTML au texte : une ligne par bloc, sans doublons consécutifs. */
function enTexte(html) {
  const brut = html
    .replace(/<(script|style|svg|template|noscript|select|form)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<\/(p|div|li|h[1-6]|section|summary|details|tr|ul|ol|header|footer|article|button|a)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  const lignes = [];
  for (const ligne of decoder(brut).split('\n')) {
    const propre = ligne.replace(/[ \t\u00a0]+/g, ' ').trim();
    if (propre && lignes[lignes.length - 1] !== propre) lignes.push(propre);
  }
  return lignes.join('\n');
}

/* Shopify enveloppe chaque section dans un bloc `shopify-section-…`. */
function sections(html) {
  const reperes = [...html.matchAll(/<(?:div|section)[^>]*\bid="shopify-section-([^"]+)"/g)];
  return reperes.map((r, i) => ({
    id: r[1],
    nom: r[1].split('__').pop(),
    html: html.slice(r.index, reperes[i + 1]?.index ?? html.length),
  }));
}

function contenuDuGabarit(html, garder = () => true) {
  return sections(html)
    .filter((s) => s.id.startsWith('template--') && !SECTIONS_ECARTEES.test(s.nom) && garder(s))
    .map((s) => enTexte(s.html))
    .filter(Boolean)
    .join('\n');
}

function politique(html) {
  const debut = html.indexOf('shopify-policy__body');
  if (debut === -1) throw new Error('Politique introuvable dans la page');
  const suite = html.slice(debut);
  const fin = suite.search(/<(?:div|section)[^>]*\bid="shopify-section-/);
  return enTexte('<div class="' + (fin === -1 ? suite : suite.slice(0, fin)));
}

const euros = (prix) => Number(prix).toFixed(2).replace('.', ',') + ' €';

async function main() {
  const blocs = [];

  const { products: produits } = JSON.parse(await lire('/products.json'));
  if (!produits?.length) throw new Error('Aucun produit dans /products.json');

  for (const p of produits) {
    const v = p.variants[0];
    const page = await lire('/products/' + p.handle);
    const lignes = [
      `## Produit : ${p.title}`,
      `Page : /products/${p.handle}`,
      `Prix : ${euros(v.price)}` +
        (v.compare_at_price && Number(v.compare_at_price) > Number(v.price)
          ? ` (au lieu de ${euros(v.compare_at_price)})`
          : ''),
      `Peut être commandé : ${p.variants.some((x) => x.available) ? 'oui' : 'non'}`,
      '',
      'Texte de la fiche :',
      contenuDuGabarit(page),
    ];
    blocs.push(lignes.join('\n'));
  }

  const accueil = await lire('/');
  const faqBoutique = contenuDuGabarit(accueil, (s) => /faq/i.test(s.nom));
  if (faqBoutique) blocs.push('## Questions fréquentes de la boutique\n' + faqBoutique);

  for (const [titre, chemin] of POLITIQUES) {
    blocs.push(`## ${titre}\nPage : ${chemin}\n` + politique(await lire(chemin)));
  }

  const faits = blocs.join('\n\n');
  const fichier =
    '// Fichier généré par scripts/generer-faits.mjs. Ne pas le modifier à la main :\n' +
    '// relancer `npm run faits`.\n' +
    `export const SOURCE = ${JSON.stringify(SITE)};\n` +
    `export const GENERE_LE = ${JSON.stringify(new Date().toISOString().slice(0, 10))};\n` +
    `export const FAITS = ${JSON.stringify(faits)};\n`;
  await writeFile(SORTIE, fichier);
  console.log(`${produits.length} produits, ${faits.length} caractères → ${path.relative(process.cwd(), SORTIE)}`);
}

main().catch((e) => {
  console.error('Échec :', e.message);
  process.exit(1);
});
