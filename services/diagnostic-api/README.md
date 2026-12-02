# Analyse photo du diagnostic

Une seule fonction, `api/analyse.js`. Elle existe parce que la clé d'API ne
peut pas vivre dans le thème Shopify, qui est public.

## État

Déployé le 26/10/2026 sur le projet Vercel `irizee-diagnostic` :
`https://irizee-diagnostic.vercel.app/api/analyse`

`ORIGINES_AUTORISEES` et `MODELE` sont posées. Il manque `ANTHROPIC_API_KEY`,
que le propriétaire du compte pose lui-même : une clé ne se colle pas dans une
conversation ni dans un dépôt.

## Mise en service

1. Créer une clé sur console.anthropic.com.
2. Déployer ce dossier sur Vercel comme un projet à part.
3. Poser trois variables d'environnement **dans Vercel**, jamais dans le dépôt :

   | Nom | Valeur |
   |---|---|
   | `ANTHROPIC_API_KEY` | la clé |
   | `ORIGINES_AUTORISEES` | `https://irizee.com,https://0nz0p1-61.myshopify.com` |
   | `MODELE` | facultatif, `claude-sonnet-5-5` par défaut |

4. Reporter l'URL de la fonction dans le réglage « Adresse de l'analyse » de
   la section Diagnostic, et cocher « Proposer la photo ».

`ORIGINES_AUTORISEES` n'est pas une formalité : sans elle la fonction refuse
tout. Une fonction ouverte est une fonction que n'importe qui fait payer au
propriétaire de la clé.

## Ce que la fonction ne fait pas

La photo n'est écrite nulle part : ni disque, ni base, ni journal. Elle
traverse la mémoire du temps de l'appel, et c'est tout. La réponse ne contient
que trois notes de 0 à 3 et une phrase d'observation.

Le modèle a pour consigne de ne poser aucun diagnostic médical et de ne nommer
aucune pathologie. Les notes sont bornées côté serveur : même si le modèle
renvoie n'importe quoi, rien ne sort de l'intervalle 0 à 3.

## Coût

Un appel, c'est une image et quelques centaines de jetons. L'ordre de grandeur
est le centime par analyse, donc quelques euros par mois pour un millier de
diagnostics. À surveiller quand même : c'est un point de dépense ouvert sur
Internet, d'où la liste d'origines.

## Limite d'appels

L'en-tête `Origin` se falsifie avec un simple `curl` : la liste d'origines
bloque les autres sites, pas un script. La fonction plafonne donc aussi :

- 6 analyses par IP sur 10 minutes (`LIMITE_PAR_IP`) ;
- 200 analyses par heure et par instance, toutes IP confondues
  (`LIMITE_PAR_HEURE`).

Au-delà, elle répond 429 et le diagnostic affiche son message d'erreur habituel.

Ces compteurs vivent en mémoire, instance par instance : c'est un frein, pas un
mur. Le vrai plafond se pose à deux endroits, hors du code :

1. **Console Anthropic** : une limite de dépense mensuelle sur l'espace de
   travail de la clé utilisée ici (idéalement un espace réservé au diagnostic).
2. **Pare-feu Vercel** du projet `irizee-diagnostic` : une règle de limite de
   débit sur `/api/analyse`.
