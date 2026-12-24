# Assistant du site

Une seule fonction pour l'instant, `api/question.js`. Elle répond aux
questions posées dans le panneau « Une question ? » du thème
(`sections/iz-assistant.liquid`). Elle existe parce que la clé d'API ne peut
pas vivre dans le thème Shopify, qui est public.

C'est un projet Vercel à part, `irizee-assistant`, avec sa propre clé :
sa dépense se lit et se plafonne seule, et une erreur ici ne touche pas
l'analyse photo du diagnostic.

## État

Déployé le 24/12/2026 sur le projet Vercel `irizee-assistant` :
`https://irizee-assistant.vercel.app/api/question`

`ANTHROPIC_API_KEY` et `ORIGINES_AUTORISEES` sont posées. La clé appartient à
l'espace de travail `irizee-assistant` de la console Claude, plafonné à
10 $US par mois.

Ce déploiement vient de la branche `feat/assistant` et a été lancé à la main.
Tant que le projet Vercel n'est pas relié au dépôt, chaque changement du
service demande un nouveau déploiement. Le dossier racine du projet Vercel
est `services/assistant-api` : sans lui, l'adresse répond 404.

Côté thème, l'assistant reste éteint : l'adresse ci-dessus est à coller dans
la section « Assistant », puis « Afficher l'assistant » à cocher.

Le suivi de commande (lot 2) et le relais vers une personne en direct (lot 3)
viendront s'ajouter dans ce dossier.

## Mise en service

1. Dans la console Claude (platform.claude.com) : créer un espace de travail
   `irizee-assistant`, lui poser une limite de dépense mensuelle, puis créer
   une clé dont la portée est cet espace. La limite se pose sur l'espace, pas
   sur la clé.
2. Créer le projet Vercel `irizee-assistant` à partir de ce dépôt, avec
   `services/assistant-api` comme dossier racine.
3. Poser les variables d'environnement **dans Vercel**, jamais dans le dépôt :

   | Nom | Valeur |
   |---|---|
   | `ANTHROPIC_API_KEY` | la clé |
   | `ORIGINES_AUTORISEES` | `https://irizee.com,https://0nz0p1-61.myshopify.com` |
   | `MODELE` | facultatif, `claude-haiku-5-5` par défaut |

4. Dans l'éditeur du thème, section « Assistant » : coller l'adresse de la
   fonction (`https://…/api/question`) dans « Adresse du service », puis
   cocher « Afficher l'assistant ».

La clé se pose par le propriétaire du compte : elle ne se colle ni dans une
conversation ni dans un dépôt. Sans `ORIGINES_AUTORISEES`, la fonction refuse
tout.

Pour couper l'assistant : décocher « Afficher l'assistant ». L'icône disparaît
de tout le site, sans rien redéployer.

## Ce que l'assistant sait

Uniquement le contenu de `lib/faits.js`, tiré du site en ligne par un script :
fiches produit (texte, prix, FAQ, ingrédients), questions fréquentes de
l'accueil, politique de livraison et politique de retours.

```bash
npm run faits
```

À relancer après tout changement de fiche, de prix, de FAQ ou de politique,
puis redéployer. Tant que ce n'est pas fait, l'assistant répond avec l'ancien
contenu. Le script lit sept pages avec une pause entre chacune, et attend de
lui-même quand le site le lui demande : compter une à cinq minutes.

La consigne (`lib/consigne.js`) lui demande de dire qu'il ne sait pas et de
renvoyer vers contact@irizee.com plutôt que d'inventer.

## Ce que la fonction ne fait pas

- Elle n'écrit aucune conversation : ni disque, ni base, ni journal. Les
  journaux ne reçoivent que des nombres de jetons. Côté navigateur, la
  conversation vit dans l'onglet et disparaît quand il se ferme.
- Elle ne lit aucune commande et ne modifie rien dans la boutique.
- Elle ne donne pas d'avis de santé : grossesse, allergies, maladies de peau
  et réactions renvoient au médecin ou au pharmacien.
- Elle ne promet aucun résultat.

## Garde-fous de dépense

- Liste d'origines : seuls les sites listés peuvent appeler la fonction.
- Bornes par demande : 600 caractères par question, dix échanges au plus,
  réponse plafonnée.
- Frein par adresse : 15 questions par tranche de cinq minutes. Il vit dans la
  mémoire d'une instance, donc il arrête un navigateur qui s'emballe, pas une
  attaque répartie sur plusieurs machines.
- Le vrai plafond est la limite de dépense posée sur l'espace de travail à
  l'étape 1.

## Coût

Mesuré le 24/12/2026 après le passage aux réponses développées (effort
moyen) : la consigne et les faits pèsent 12 810 jetons, relus depuis le cache
dès la deuxième question, et une réponse en produit 200 à 1 800, réflexion
comprise. Avec `claude-haiku-5-5`, cela fait environ 0,50 $US pour mille
questions.

Les journaux Vercel donnent pour chaque réponse `entree`, `cache_lu`,
`cache_ecrit` et `sortie`. Si `cache_lu` reste à 0 d'une question à l'autre,
le cache ne joue pas et le coût par question est environ dix fois plus haut.

`MODELE` permet de passer à un modèle plus capable si les réponses ne
tiennent pas : `claude-sonnet-5-6` coûte environ vingt fois plus,
`claude-opus-5-6` environ quarante fois plus.
