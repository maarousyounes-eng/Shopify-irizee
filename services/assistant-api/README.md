# Assistant du site

Le service derrière le panneau « Une question ? » du thème
(`sections/iz-assistant.liquid`). Il existe parce que les clés ne peuvent pas
vivre dans le thème Shopify, qui est public.

| Fonction | Rôle |
|---|---|
| `api/question.js` | Répond aux questions à partir des fiches du site, et enregistre la conversation. |
| `api/commande.js` | Retrouve une commande à partir de son numéro et de l'e-mail de l'achat. |
| `api/relais.js` | Côté visiteur : demander une personne, lui écrire, recevoir ses réponses. |
| `api/equipe.js` | Côté équipe : demandes, réponses, interrupteur « Disponible », suivi des questions. |
| `public/equipe/` | La page interne de l'équipe, à l'adresse `/equipe`. |
| `lib/themes.js` | La liste fixe des thèmes des questions. |
| `lib/classer.js` | Range chaque question dans un thème, une fois la réponse partie. |

C'est un projet Vercel à part, `irizee-assistant`, avec sa propre clé :
sa dépense se lit et se plafonne seule, et une erreur ici ne touche pas
l'analyse photo du diagnostic.

## État

Projet Vercel `irizee-assistant` : `https://irizee-assistant.vercel.app`.
Les déploiements viennent de la branche `feat/assistant` et sont lancés à la
main : tant que le projet Vercel n'est pas relié au dépôt, chaque changement
du service demande un nouveau déploiement. Le dossier racine du projet Vercel
est `services/assistant-api` : sans lui, l'adresse répond 404.

- Les réponses de l'assistant sont en service depuis le 24/12/2026.
- La base des conversations est créée (Supabase `irizee-assistant`, Paris).
- Le relais, la page de l'équipe et le suivi des questions attendent
  `SUPABASE_SECRET_KEY` dans Vercel.
- Le suivi de commande attend `SHOPIFY_CLIENT_ID` et `SHOPIFY_CLIENT_SECRET`,
  et l'installation de l'appli sur la boutique. Il n'a été essayé que contre
  un faux Shopify : la première vraie commande est à vérifier.

Tant qu'une variable manque, la partie concernée répond « indisponible » et
le panneau renvoie vers la page de contact ; les réponses de l'assistant
continuent.

Côté thème, l'assistant n'est allumé que sur la branche `preprod`.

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
   | `SUPABASE_URL` | `https://gatpbxzqdcpodfqbwqav.supabase.co` |
   | `SUPABASE_SECRET_KEY` | la clé secrète du projet Supabase (Settings, API Keys) |
   | `SHOPIFY_BOUTIQUE` | `0nz0p1-61.myshopify.com` |
   | `SHOPIFY_CLIENT_ID` | « ID client » de l'appli Irizée Assistant (Dev Dashboard Shopify) |
   | `SHOPIFY_CLIENT_SECRET` | son « Secret client » |

4. Dans l'éditeur du thème, section « Assistant » : coller l'adresse de la
   fonction (`https://…/api/question`) dans « Adresse du service », puis
   cocher « Afficher l'assistant ».

Les clés et le jeton se posent par le propriétaire du compte : ils ne
se collent ni dans une conversation ni dans un dépôt. Sans `ORIGINES_AUTORISEES`, la fonction refuse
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

## Le suivi par thème

Une fois la réponse partie vers le navigateur, `lib/classer.js` fait un petit
appel à part qui range la question dans un thème et dit si l'assistant y a
répondu. La sortie est tenue par un schéma, donc c'est toujours un thème de
la liste. Le thème est enregistré avec la question, ainsi que le fait qu'elle
est restée sans réponse. L'onglet « Suivi » de la page de l'équipe montre les
thèmes du plus demandé au moins demandé, avec pour chacun les questions sans
réponse, les demandes de relais et les ajouts au panier.

- La liste des thèmes est dans `lib/themes.js`, leur définition dans
  `lib/classer.js`. Changer l'une sans l'autre fausse le suivi.
- Le classement se fait après l'envoi (`waitUntil`) : le visiteur n'attend pas.
- S'il échoue, la question est rangée dans « Autre » et la réponse n'est pas
  touchée.
- Les messages que le visiteur écrit à l'équipe pendant un relais ne portent
  pas de thème et ne comptent pas comme des questions.

## Le relais vers l'équipe

La page `/equipe` s'ouvre avec un e-mail et un mot de passe (voir « La
connexion de l'équipe » plus bas). Elle peut être ajoutée à l'écran d'accueil
du téléphone.

- **En direct** : il faut que l'interrupteur soit sur « Disponible » et que la
  page soit ouverte, au premier plan ou dans un autre onglet. Elle donne
  signe de vie toutes les dix secondes (environ une fois par minute quand
  l'onglet est en arrière-plan) ; sans signe depuis deux minutes et demie, le
  site annonce une réponse par e-mail. Un interrupteur oublié ne promet donc
  jamais du direct à vide. Sur téléphone, une page mise en arrière-plan ou un
  écran verrouillé arrêtent ce signe de vie.
- **Demande** : équipe en ligne, la demande part dès que le visiteur veut une
  personne, sans formulaire ni e-mail ; une ligne discrète lui propose de
  laisser son e-mail s'il doit partir. Équipe hors ligne, le panneau demande
  l'e-mail d'emblée : c'est le seul moyen de répondre.
- **Attente** : si personne ne répond dans les trois minutes, le visiteur est
  prévenu que la réponse arrivera par e-mail ; s'il n'en a pas laissé, le
  panneau le lui demande. Une demande sans e-mail dont le visiteur est parti
  s'affiche « Parti sans laisser d'e-mail » : on ne peut plus lui répondre.
- **Alertes** : son et notification du navigateur, seulement tant que la page
  est ouverte. Il n'y a pas de notification quand elle est fermée.
- **Visiteur parti** : « Répondre par e-mail » ouvre la messagerie de
  l'appareil avec son adresse et sa demande déjà remplies. Le service
  n'envoie lui-même aucun e-mail.

## La connexion de l'équipe

L'authentification est celle de la base (Supabase Auth). Le navigateur ne lui
parle pas : il passe par `api/connexion.js`, qui l'appelle avec la clé
secrète.

- **Qui entre** : les adresses de la table `equipe`, et elles seules. Avoir un
  compte dans l'authentification ne suffit pas. Pour ajouter une personne :
  `insert into public.equipe (email) values ('…');` (en minuscules). Pour la
  retirer : supprimer sa ligne, l'accès se ferme en une minute au plus.
- **Première connexion et mot de passe oublié** : le lien « Mot de passe
  oublié ou première connexion » envoie un e-mail. Le lien ramène sur
  `/equipe`, où la personne choisit son mot de passe (8 caractères au moins).
  La réponse est la même que l'adresse soit autorisée ou non.
- **Session** : une heure, renouvelée seule tant que la page sert. Elle est
  gardée sur l'appareil ; le mot de passe ne l'est jamais.
- **Limites** : 8 essais ratés et 3 demandes de lien par quart d'heure et par
  adresse d'appel. La base limite en plus ses propres envois d'e-mails.

Réglage à faire une fois dans Supabase (Authentication, URL Configuration) :
« Site URL » = `https://irizee-assistant.vercel.app/equipe`. Sans lui, le lien
de l'e-mail ne ramène pas sur la page.

Les e-mails partent du service d'envoi intégré à Supabase, prévu pour peu de
messages. Pour une équipe de plusieurs personnes, brancher un envoi dédié
(Authentication, Emails, SMTP).

## Le suivi de commande

L'accès passe par l'appli « Irizée Assistant » du Dev Dashboard Shopify
(`dev.shopify.com`), installée sur la boutique avec la seule portée
`read_orders`. Shopify ne remet plus de jeton fixe : le service échange
l'identifiant et le secret de l'appli contre un jeton de 24 heures. Avec
cette portée, Shopify ne rend que les commandes des 60 derniers jours ; les
plus anciennes demandent `read_all_orders`, que Shopify n'accorde que sur
demande.

Le numéro et l'e-mail doivent correspondre tous les deux, et la réponse est
la même que l'erreur vienne de l'un ou de l'autre. Cinq essais par quart
d'heure et par adresse. Le navigateur ne reçoit que l'état, la date, les
articles et le lien du transporteur : ni adresse, ni e-mail, ni montant.
L'assistant ne modifie rien : changer une adresse ou annuler passe par
l'équipe.

## Ce qui est conservé

Dans la base (`supabase/schema.sql`), lisible par ce service seulement :

- les questions et les réponses de chaque conversation ;
- l'e-mail du visiteur, uniquement s'il demande une personne ou retrouve une
  commande ;
- le numéro de la commande retrouvée et son état ;
- des compteurs : cartes affichées, clics, ajouts au panier, questions sans
  réponse.

Tout est effacé 90 jours après le dernier message, chaque nuit. Côté
navigateur, la conversation vit dans l'onglet et disparaît quand il se ferme.
Ces traitements sont à décrire dans la politique de confidentialité avant la
mise en ligne.

## Ce que le service ne fait pas

- Il ne modifie rien dans la boutique : ni commande, ni client, ni panier.
- Il n'envoie aucun e-mail.
- Il ne donne pas d'avis de santé : grossesse, allergies, maladies de peau
  et réactions renvoient au médecin ou au pharmacien.
- Il ne promet aucun résultat.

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
