# Journal de développement — Boutique Shopify

Log daté des décisions prises et de ce qui a été fait, au fil du dev.
Objectif : ne pas perdre le "pourquoi" derrière un choix technique une fois
qu'on est trois semaines plus loin.

Une entrée = une date + ce qui a été fait/décidé + pourquoi si c'est un choix
non évident. Pas besoin de détailler chaque ligne de code — l'historique git
s'en charge déjà, ce journal est pour le contexte que le code ne montre pas.

---

## 2026-08-31

- Environnement de dev en place : Shopify CLI installé (via npm, préfixe
  utilisateur `~/.npm-global` pour éviter les soucis de permissions),
  thème scaffoldé depuis Dawn (fork, pas de rebuild from scratch — voir
  [README](../README.md) pour le pourquoi).
- Dépôt git initialisé à la racine de `shopify/` (thème + docs + roadmap
  dans le même repo). Historique de Dawn retiré avant le premier commit.
- Boutique Shopify existante identifiée : `0nz0p1-61.myshopify.com`
  (domaine personnalisé connecté : irizee.com).
- `shopify theme dev --store=0nz0p1-61.myshopify.com` connecté et
  fonctionnel (preview sur `localhost:9292`, confirmé OK).
- Pas encore de décision sur la charte visuelle (couleurs/logo/typo) —
  en attente.

## 2026-08-31 (suite)

- Charte visuelle : le bleu générique utilisé au départ (repris de l'UI
  interne Brand OS/Finance) a été écarté — il ne représente pas vraiment la
  marque. Nouveau choix : **bleu nila `#214975`**, extrait directement d'une
  photo de poudre de nila (indigo naturel, ingrédient traditionnel
  marocain/berbère utilisé dans la formule — éclaircissant, purifiant).
  Ancré dans un vrai actif plutôt que choisi arbitrairement.
- Palette testée dans `theme/config/settings_data.json` (scheme-1) : fond
  crème `#FBFAF8`, texte quasi-noir `#1A1A1A`, bleu nila en bouton/accent.
  Facilement réversible (une entrée JSON).
- Inspiration concurrents passée en revue (Typology, Respire, rhode,
  La Rosée) : aucun n'utilise sa couleur signature en aplat massif — toujours
  posée sur un fond neutre clair. On suit le même principe.
- Ajout d'un module **Conversion** au roadmap (SH-28 à SH-34) : proposition
  de valeur home, bouton panier sticky mobile, réassurance fiche produit,
  capture email, avis clients, wallets de paiement express (Shop Pay/Apple
  Pay/PayPal), stratégie contenu blog SEO. Objectif : penser le parcours
  utilisateur et la conversion dès le dev, pas après coup.

## 2026-10-15

- Corrections de la home : marges verticales réglables sur le menu (le
  réglage existant n'agissait que sur l'horizontal), allègement du bandeau
  de réassurance (filets et numéros retirés, devenus optionnels, marges
  extérieures ajoutées), footer passé en pleine largeur — il était la
  seule section du thème sans la classe `full-width`, d'où les bandes de
  fond sur les côtés. Ajout de la flèche de retour sur le carrousel
  produits, qui n'avait qu'un bouton « suivant ». Suppression de la bulle
  « swipe » des cartes produit : elle était enfermée dans un
  `@media (hover: hover)` et n'apparaissait donc que sur ordinateur, là
  où on ne swipe pas.
- **Incident à retenir** : un `shopify theme push` nu renvoie les copies
  locales des fichiers JSON (`templates/*.json`,
  `config/settings_data.json`, `sections/*-group.json`) et écrase donc ce
  qui a été réglé dans l'éditeur Shopify depuis le dernier pull. C'est
  arrivé en début de session. Des scripts de synchronisation ont d'abord
  été écrits pour l'éviter, puis retirés au profit de la solution de fond.
- **Décision : intégration GitHub de Shopify.** Le thème sera connecté à
  une branche du dépôt, avec synchronisation dans les deux sens — les
  enregistrements de l'éditeur sont commités automatiquement, les push
  déploient automatiquement. Cela supprime la divergence entre le dépôt et
  la boutique au lieu de la gérer à la main.
- **Conséquence sur la structure du dépôt** : l'intégration exige les
  dossiers du thème (`assets/`, `sections/`, `templates/`…) à la racine de
  la branche, sans possibilité d'indiquer un sous-dossier. Le contenu de
  `theme/` a donc été remonté d'un cran. `docs/`, `README.md` et
  `roadmap.html` restent à la racine à côté — Shopify les ignore, c'est la
  structure du thème Dawn officiel.
- Branche `preprod` créée pour porter cette connexion. Elle est permanente :
  la supprimer casserait le lien avec le thème.

## 2026-10-15 (suite)

- **Panne de la journée, et sa leçon.** Un réglage `range` déclaré en 0–999 avec
  un pas de 1 (soit 999 crans, contre 101 autorisés par Shopify) a fait rejeter
  7 fichiers. Shopify ne signale rien : le fichier n'arrive simplement jamais sur
  la boutique. L'absence de `templates/index.json` a mis la page d'accueil en 404.
  `shopify theme check` ne détecte pas cette règle et affichait zéro défaut.
- **Deuxième leçon** : un symptôme visuel se vérifie sur la page rendue, jamais
  sur le constat qu'un fichier est déployé. Le header n'occupait pas toute la
  largeur à cause d'un `max-width: var(--page-width)` dans `.header--overlay` —
  invisible en dessous de 1440 px de large. Trois corrections ont été annoncées
  à tort avant de mesurer la page réelle avec `shopify theme dev`.
- **Mise en place d'une barrière qualité sur les PR** (`.github/workflows/qualite.yml`) :
  `shopify theme check` d'une part, et `scripts/valider-theme.py` d'autre part,
  qui porte les règles que le linter ne couvre pas — les 101 crans des `range`,
  les réglages utilisés sans être déclarés, les valeurs de template hors bornes,
  les identifiants dupliqués. Chaque règle correspond à une erreur réellement
  rencontrée. Reste à cocher ces deux contrôles comme obligatoires dans les
  protections de branche du dépôt.

## 2026-10-20

- Fiche produit construite d'après la maquette : snippet de tokens, section
  d'achat (galerie, bloc d'achat, choix du format, jauge, accordéons), barre
  d'achat fixe sur mobile, puis texture, résultats, vidéos, rituel, formule,
  routine, FAQ et marque. Le bandeau d'engagements réutilise la section de
  réassurance de l'accueil, sans la modifier.
- **Trois règles Shopify non documentées par le linter**, chacune ayant fait
  disparaître un fichier en silence : un `range` limité à 101 crans, un `name`
  de section ou de bloc limité à 25 caractères, et le rejet du fichier entier
  dès qu'une de ces règles est violée. Les deux premières sont désormais
  contrôlées par `scripts/valider-theme.py`.
- **Leçon de méthode** : un symptôme visuel se mesure sur la page rendue. Le
  header plafonné à 1440 px, le bandeau décalé de 64 puis 28 px, la
  compensation de hauteur figée à une valeur périmée — aucun de ces défauts
  n'était visible dans le code, tous l'étaient en deux mesures.
- Les sections 6 à 13 dépendent de metafields et de metaobjets qui n'existent
  pas encore : elles sont en place mais restent masquées, conformément à la
  règle d'état vide. La section d'avis (étape 11) attend l'installation d'une
  app d'avis.

## 2026-10-24

- **Metafields, metaobjets et contenu créés directement dans l'admin** : les
  dix définitions de champ produit, les trois définitions de metaobjets, les
  24 entrées (6 étapes de rituel, 8 actifs, 10 questions) et le remplissage
  complet de la fiche du Masque. Chaque clé a été vérifiée à l'écran avant
  enregistrement — Shopify fabrique la clé à partir du nom affiché, et une
  clé fausse ne renvoie rien et ne signale rien.
- **Le texte enrichi sortait en JSON brut sur la page rendue.** Shopify
  convertit un metafield `rich_text` quand on le sort directement, mais pas
  dans deux cas : quand la valeur passe par un filtre (`iz-texture` utilisait
  `| default:`) et quand elle vient d'un champ de metaobjet (`iz-faq` lisait
  `q.reponse`). Dans le second cas l'arbre n'est même accessible que derrière
  `.value`. D'où `snippets/iz-richtext.liquid`, qui fait la conversion à la
  main et laisse passer intact ce qui est déjà du HTML.
- **La leçon du 20 octobre a resservi le jour même** : les deux défauts
  ci-dessus étaient invisibles dans le code et dans l'admin — l'admin
  affichait un joli texte formaté. Ils n'apparaissent qu'en lisant le HTML de
  la page rendue. Le premier correctif n'a d'ailleurs réparé que la section
  texture ; c'est la mesure suivante qui a montré que la FAQ, elle, tenait à
  une autre cause.
- Le contenu de démonstration du gabarit (vidéos, rituel, actifs, FAQ) a été
  retiré. L'une des accroches annonçait « Avant / après 4 semaines », un
  résultat daté que rien n'étaye.

## 2026-10-26

- **Le plein cadre rendait le texte des cartes d'accueil illisible.** Le
  réglage existait, le voile aussi, mais la page d'accueil n'en portait
  aucun : `overlay_strength` et `text_color_hover` étaient absents de
  `templates/index.json`, donc nuls. Un réglage qu'aucun gabarit ne porte ne
  sert à rien.
- **Le voile était quand même le mauvais outil.** Il réglait le contraste en
  abîmant ce qu'il protégeait : il ternissait la photo lifestyle, et en haut
  de carte il assombrissait toute une bande pour un seul mot. Remplacé par une
  ombre portée sur le texte, qui ne touche pas l'image. Elle s'oppose toujours
  à l'encre choisie, noire sous un texte clair et blanche sous un texte foncé,
  déduite en Liquid de `color_extract: 'lightness'`. Le voile subsiste en
  option, en bas seulement, à zéro par défaut.
- La vraie réponse au contraste était déjà là : les packshots sont clairs,
  donc encre foncée au repos ; la photo lifestyle est bleu profond, donc
  blanc au survol. Les deux réglages de couleur existaient, ils étaient tous
  les deux sur blanc.
- L'accroche et le prix de la carte suivent maintenant la couleur du nom.
  Laisser l'accroche en gris fixe pendant qu'on choisissait du blanc pour le
  titre garantissait qu'une des deux lignes resterait illisible.
- **Le changement d'encre au survol valait aussi au doigt.** La règle vivait
  sous `@media (hover: hover)` : sur mobile, la carte « swipée » montrait la
  photo lifestyle avec l'encre du packshot. Le sélecteur `.product-card--swiped`
  a été ajouté.
- Nouveau champ `custom.carte_accroche`. Sans lui, la vignette affichait les
  soixante premiers caractères de la description, soit « Appliqué une à deux
  fois par semaine, ce masque absorbe l… ». Les deux produits ont leur
  accroche.
- **Les descriptions des deux produits ont été réécrites** : elles ouvraient
  sur le mode d'emploi, elles ouvrent sur le problème. Le Sérum ne nommait
  aucun actif, ce qui le privait de tout référencement sur « vitamine C » et
  « alpha-arbutine ».
- **Le volume du Sérum est réglé** : 30 ml, lu sur le flacon dans le packshot,
  pas sur la fiche technique qui ne le porte toujours pas. La mention
  obligatoire est en ligne.

- **Le texte est passé sous la photo, et c'était ça le vrai correctif.** Le
  nom et le prix ne manquaient pas de contraste : ils tombaient sur le tube,
  au milieu du cadre. Trois tentatives successives ont traité le symptôme
  (encre, voile, ombre portée) avant qu'une maquette comparative ne montre
  que le défaut était géométrique, pas chromatique.
- Le cadre 4:5 est donc descendu de `.product-card` vers
  `.product-card__media`, et le bloc de texte vit sur le fond de la page.
  Trois réglages disparaissent avec le problème : l'encre de survol, l'ombre
  portée et le voile. Seuls le badge et le bandeau d'achat restent sur la
  photo, et ils ont leur propre fond.
- **Le gabarit `templates/index.json` ne redescend pas de GitHub vers
  Shopify** quand l'éditeur de thème tient ce fichier : le Liquid et le CSS
  se synchronisent en secondes, la valeur du réglage non. Contourné en
  renommant l'identifiant (`category_size` → `eyebrow_size`) : la valeur
  stockée devient orpheline et le défaut du schéma s'applique. À retenir pour
  tout changement de réglage par défaut.
- **Le lot s'appelle « La Routine », et le pinceau en sort.** Renommage
  complet : titre, libellé et sous-titre d'offre, promesse, bénéfices, format,
  description, titre et description de référencement, et le handle. Shopify a
  créé la redirection `le-rituel` → `la-routine` tout seul, case cochée par
  défaut. Le troisième bénéfice ne pouvait pas rester vide : il annonce
  maintenant l'économie, vérifiable au centime (49,90 € contre 45,00 €).
- **Les flèches du carrousel ne disparaissaient jamais.** Le script les
  marquait bien `hidden`, mais `.featured-products__arrow` pose
  `display: flex`, et un sélecteur de classe bat le `[hidden] { display: none }`
  du navigateur, qui n'est qu'un sélecteur d'attribut. Le symptôme ressemblait
  à une erreur de logique, c'était une question de spécificité.

## 2026-10-26 (suite) — Diagnostic de peau

- **La section d'accueil était une vitrine sans rien derrière** : elle
  promettait une analyse photo et son bouton pointait sur une ancre vide.
  Remplacée par un vrai questionnaire, `sections/iz-diagnostic.liquid`, servi
  par `templates/page.diagnostic.json` sur `/pages/diagnostic`.
- **Pas d'analyse photo, et c'est un choix.** Avec deux soins au catalogue, ce
  qui décide la recommandation tient en cinq questions. Une photo de visage
  est une donnée personnelle : la collecter demanderait un service externe
  pour la clé d'API, un budget par analyse, un consentement et une durée de
  conservation, pour un gain nul sur un catalogue de deux produits.
- **Le moteur est séparé de la collecte**, exprès. Chaque réponse n'ajoute que
  des points à `score.masque` et `score.serum`, et `choisirCible()` tranche.
  Une analyse photo, plus tard, alimentera le même objet : rien de ce qui est
  écrit ne sera à jeter. À égalité, c'est la routine qui sort, parce que les
  deux besoins sont alors réellement présents.
- **Shopify ne reprend un gabarit JSON de GitHub qu'à sa création.** Les
  trois produits des résultats, ajoutés au JSON après coup, ne sont jamais
  arrivés, et le `templates/index.json` de l'accueil était figé depuis des
  heures. Pire : Shopify a ensuite réécrit `page.diagnostic.json` dans le
  dépôt en vidant les trois valeurs. Sa copie fait foi, point final.
- **Deux parades, selon la nature du réglage.** Pour un réglage technique, un
  identifiant neuf dans le schéma : la clé absente du JSON stocké fait
  s'appliquer la valeur par défaut (`eyebrow_size`, puis `handle_masque`,
  `handle_serum`, `handle_routine`). Pour du contenu, il n'y a pas de
  raccourci : il faut l'écrire dans l'éditeur de thème, qui écrit côté
  Shopify et le renvoie ensuite dans le dépôt.
- **Le sélecteur de gabarit d'une page ne liste que les gabarits du thème
  publié.** `page.diagnostic` n'y apparaîtra donc qu'après la publication de
  preprod. En attendant, le gabarit se teste avec `?view=diagnostic`.
- Le header se posait aussi sur le texte des pages de contenu : la fiche
  produit avait son exception, la condition couvre maintenant les deux.
- **Trois questions d'hygiène de vie** ajoutées au diagnostic : sommeil,
  exposition au soleil, alimentation. Le manque de sommeil et le soleil tirent
  vers le sérum, l'alimentation vers le masque. Huit questions au total.
- **Le contenu du diagnostic vit dans le préréglage de la section**, pas dans
  le gabarit. C'est la conséquence directe de la règle ci-dessus : Shopify ne
  reprend pas un gabarit JSON déjà créé, mais il reprend le Liquid. Pour
  changer les questions, on modifie le préréglage, on retire la section dans
  l'éditeur et on la réinsère : les huit questions arrivent d'un coup.
- **L'analyse photo est branchée.** Le moteur était prévu pour : la photo
  ajoute ses points au même objet `score`, trois au maximum de chaque côté
  contre huit pour les réponses. Elle pèse sans décider à la place du
  questionnaire, et si elle échoue le diagnostic continue sans elle.
- La clé d'API ne peut pas vivre dans un thème public : l'appel passe par
  `services/diagnostic-api`, une fonction Vercel qui ne conserve la photo
  nulle part, borne les notes du modèle et refuse toute origine non déclarée.
  Ce dernier point n'est pas une formalité : une fonction ouverte est une
  fonction que n'importe qui fait payer au propriétaire de la clé.

## 2026-10-27 — L'analyse photo en service

- **Deux symptômes, deux causes sans rapport.** L'étape photo n'apparaissait
  pas parce que son réglage était à non par défaut ; l'email ne « marchait
  pas » parce que rien n'envoyait d'email. Chercher une cause unique aurait
  fait perdre du temps.
- **La réponse du modèle arrivait tronquée.** `max_tokens` à 400 coupait le
  JSON avant l'accolade fermante, et le parseur rendait « reponse_illisible ».
  Le code ne disait rien de ce qui se passait : c'est en journalisant la
  raison d'arrêt, la longueur et la fin du texte qu'on l'a vu en une lecture.
  Porté à 1024. **Leçon : devant un format de sortie, journaliser le texte
  brut avant de spéculer.**
- **Le formulaire inscrit, il n'expédie pas.** `{% form 'customer' %}` crée
  une cliente marquée `diagnostic`, rien de plus. Le texte promettait l'envoi
  de la routine : il a été corrigé. L'étiquette du résultat part désormais
  avec l'inscription (`diagnostic-masque`, `diagnostic-serum`,
  `diagnostic-routine`) pour qu'un outil d'emailing puisse viser la bonne
  routine le jour où il y en aura un.
- Un refus de Shopify (adresse invalide, 400) était avalé : le résultat
  s'affichait comme si l'inscription avait eu lieu. Corrigé.
- **Les réglages d'une section insérée depuis un préréglage sont écrits en
  dur dans le gabarit.** Changer la valeur par défaut du schéma n'a alors plus
  aucun effet : il faut passer par l'éditeur. Seuls les réglages ajoutés
  *après* l'insertion retombent sur leur défaut, ce qui a permis d'activer
  l'étape photo sans toucher à l'éditeur.
- Parcours vérifié de bout en bout avec une vraie photo : analyse, points
  ajoutés au score, phrase d'observation affichée au-dessus du résultat,
  produit et bouton d'achat.
- **`/pages/diagnostic` fonctionne enfin sans paramètre.** Le gabarit
  `page.diagnostic` ne peut pas être attaché à la page avant la publication,
  et obliger à ouvrir `?view=diagnostic` à chaque essai n'était pas une
  réponse tenable pour une page qu'on teste tous les jours. La section est
  donc posée dans le gabarit de page ordinaire, avec un garde-fou sur
  l'identifiant de la page : elle ne se montre que sur `diagnostic` et reste
  muette ailleurs. Vérifié sur `/pages/contact`, qui n'en rend rien.
- À la publication, deux options : attacher `page.diagnostic` à la page et
  retirer la section du gabarit ordinaire, ou ne rien changer. Les deux
  tiennent, la première est plus propre.

## SEO, ordre de l'accueil, précommande (27 octobre 2026)

### Les alternatives d'images étaient toutes vides

`{{ image | image_url: width: 900 | image_tag }}` ne sort **aucun** alt.
`image_url` rend une chaîne de caractères : `image_tag` n'a plus d'objet image
où lire l'alternative, et il n'invente rien. Toutes les cartes produit, le
hero, le collage de la marque, le teaser du diagnostic et les visuels du blog
étaient concernés, c'est-à-dire presque chaque image de l'accueil.

**Leçon : dès qu'on passe par `image_url`, l'alt se passe à la main**
(`image_tag: alt: mon_alt`). Les balises `<img>` écrites à la main, elles,
étaient correctes depuis le début.

Attention au piège de la boucle : patcher trois lignes identiques avec
`str.find` a collé deux alternatives sur la même image et aucune sur la
troisième. Vérifier le résultat ligne par ligne, pas le compte de
remplacements.

### Le texte alternatif vit sur le fichier, pas sur le produit

Les trente médias des trois produits ont reçu leur alternative dans l'admin.
Les fichiers partagés entre produits (La Routine réutilise des photos du
masque et du sérum) portent **une seule** alternative : renseignée une fois,
elle vaut partout. Neuf des médias de La Routine étaient donc déjà couverts.

Dans l'éditeur de fichiers, la flèche « suivant » ne répond pas tant qu'une
modification n'est pas enregistrée, et un clic par coordonnées sur
« Enregistrer » rate si on n'attend pas que React ait pris la saisie. Le
rythme qui marche : saisir, attendre deux secondes, enregistrer, attendre,
passer au suivant.

### La boutique ne s'appelle pas comme son domaine

L'admin répondait « un problème technique lié à Shopify » sur toutes les URL
en `/store/atelier-irizee/`. Ce n'était pas une panne : la boutique s'appelle
`0nz0p1-61`. **Leçon : lire le handle dans l'URL de l'admin avant de conclure
à une panne de Shopify.**

### Un préréglage peut livrer ses blocs déjà remplis

La section FAQ tire ses questions du metafield du produit ; sur l'accueil il
n'y a pas de produit, et son préréglage arrive vide. Plutôt que saisir cinq
questions à l'écran, un second préréglage « FAQ boutique » porte les questions
dans le schéma : Shopify crée les blocs d'un préréglage à l'insertion, donc la
section arrive remplie.

**Leçon : pour poser du contenu répétitif dans l'éditeur, le faire passer par
un préréglage plutôt que par la saisie.**

### Ce qui bloque encore sur la publication

Le thème publié est toujours celui de Shopify par défaut ; `preprod` est un
brouillon. C'est pour cette raison que le sélecteur de modèle d'une page ne
propose que `contact` : il ne liste que les modèles du thème publié. Le
modèle `page.diagnostic` reste donc inattachable jusqu'à la publication.

### Corrections de fond

- **« Vous n'êtes débité qu'aujourd'hui »** : la tournure restrictive disait
  « uniquement aujourd'hui » et transformait une information de paiement en
  énigme. Remplacée par « Le paiement est encaissé à la commande. »
- **Pastille « Best »** sur la photo principale : la boutique n'a pas vendu un
  article, l'argument n'était soutenu par rien, et il était en anglais.
  Devient « Nouveau ».
- **Format monétaire** : les prix sortaient en `€24,90`. Passés en
  `24,90 €` dans les quatre champs (HTML et e-mail, avec et sans devise).
- **Collection « Les soins »** créée (`/collections/les-soins`) avec les trois
  produits : il n'existait qu'une collection « Page d'accueil » à un produit.

## Le pack prend un nom, et l'en-tête rend sa place (27 octobre 2026)

### « Votre panier » était coupé en deux

`is_overlay` ne regardait pas la page : le header passait en
`position: fixed` **partout**. Il sortait donc du flux et chaque page
démarrait derrière lui. L'accueil n'y voyait rien parce que son hero est
justement fait pour passer dessous ; le panier, lui, perdait le haut de son
titre malgré ses 72 px de marge.

**Leçon : un réglage qui change le mode de positionnement doit porter sa
condition de page, pas seulement les styles qui l'accompagnent.** La
correction précédente (`reglages_pdp`) ne gouvernait que les couleurs.

### La typo du menu n'était pas la bonne police

Le menu était réglé sur **Helvetica** quand tout le reste du site est en Work
Sans. L'œil attrape la rupture sans pouvoir la nommer. Repassé en Work Sans.

**Leçon : avant de retoucher taille, graisse et espacement, vérifier que
c'est bien la même famille que le reste.**

### Le pack s'appelle Routine Anti-Taches & Éclat

Le nom est passé du descriptif (« La Routine ») au problème qu'il règle.
L'identifiant d'URL reste `la-routine` : le diagnostic le référence par
`handle_routine`, le changer casserait le résultat « les deux ». Mis à jour :
titre, `offre_libelle`, balise SEO, accroche de carte, hero de l'accueil.

Note : « anti-taches » est une allégation cosmétique. Le choix est assumé
côté marque, mais il demande un dossier qui le justifie, pas seulement la
présence d'alpha-arbutine dans la formule.

### Autres corrections

- **« Fabriqué en France »** retiré du bandeau de réassurance : la production
  n'est pas française. Le bandeau passe de cinq à quatre colonnes, sinon il
  gardait une case vide.
- **« Débit aujourd'hui, expédition en décembre »** menait par le débit, la
  partie la moins engageante. Devient « Commande réservée, expédition en
  décembre » ; le détail du paiement reste sous le bouton d'achat.
- **Le bloc d'achat de la fiche** a son propre fond, blanc, pour se détacher
  du beige du reste du site. Réglage neuf, donc le défaut s'applique sans
  passer par l'éditeur.
- **La date d'expédition** disparaît du catalogue : déjà portée par le bouton
  de chaque carte et par la fiche.
- **La newsletter** promet maintenant du contenu, pas une alerte de
  lancement, et elle existe aussi en bas de la fiche produit.

## Correction d'une leçon fausse, et le pack prend sa place (28 octobre 2026)

### Shopify **accepte** bien les gabarits venus de git

Depuis le début de ce projet, une note disait que Shopify n'ingérait un
fichier `templates/*.json` qu'à sa création et ignorait les modifications
suivantes. **C'est faux.** Testé en changeant un seul chiffre
(`seuil` 49 → 39 dans `templates/product.json`) : la jauge de la fiche
affichait 39 € après synchronisation.

Ce qui est vrai, et qui avait sans doute produit la confusion : **une valeur
déjà stockée dans le gabarit gagne toujours sur le défaut du schéma.** Changer
`"default"` dans le `{% schema %}` d'une section déjà posée ne fait rien. Mais
changer la valeur dans le gabarit lui-même fonctionne.

**Conséquence pratique : tout le travail de copie se fait dans le dépôt**,
pas section par section dans l'éditeur. Il faut seulement `git fetch` avant
chaque modification, parce que Shopify réécrit ces fichiers de son côté.

### Deux régressions de ma main

- **Le défilement du menu avait disparu** hors accueil. Le script qui pose
  `header--scrolled` était enfermé dans `{% if is_overlay %}`, et j'avais
  réservé la superposition à l'accueil la veille. Le script tourne maintenant
  sur toutes les pages et vise `.header`, pas `.header--overlay`.
- **La police du menu** était passée de Helvetica Bold à Work Sans. Le
  diagnostic était juste (le menu ne partageait pas la police du site) mais le
  changement n'avait pas été demandé. Remis en état.

### Attention aux clés homonymes dans un gabarit

`templates/product.json` contient deux `titre_1` : celui du **bloc**
`accordeons`, qui s'affiche, et un réglage de section du même nom qui ne sert
à rien ici. J'ai modifié le mauvais et le titre n'a pas bougé. **Vérifier quel
porteur de la clé est réellement rendu avant de conclure que la synchro a
échoué.**

### Ce qui reste vide sur la fiche du pack

Étapes, FAQ et mode d'emploi sont remplis. Texture, résultats, vidéos, actifs,
INCI et puces ne le sont pas : ces sections ne s'affichent donc pas sur
`/products/la-routine`.

### Le discours ne doit pas compter les produits

Tout le positionnement que j'avais écrit reposait sur un nombre : « Deux
soins, parce que deux suffisent », « Un soin, ou les deux », « Deux formules,
pas trente ». Un compte fige le catalogue : le jour où une gamme s'ajoute,
chaque phrase de l'accueil ment.

Le reproche avait déjà été formulé une fois, à propos de la description du
catalogue. Je l'y ai appliqué et j'ai écrit l'inverse ailleurs dans la même
session. **Quand une remarque porte sur un parti pris de discours, la passer
sur tout le site, pas sur l'endroit cité.**

L'argument porte maintenant sur la méthode : chaque soin naît d'un besoin
précis, chaque actif doit justifier sa place. Les « deux » qui décrivent les
besoins d'une cliente ou les formules existantes restent, ils énoncent un
fait et non une promesse de marque.

### Deux niveaux de discours, à ne pas mélanger

Le site parlait des taches partout, jusque dans le hero et la section marque.
Nommer un problème au niveau de la marque revient à enfermer la gamme dedans :
la prochaine problématique rendrait l'accueil faux.

**La règle, désormais :**

| Niveau | Où | Ce qu'il dit |
|---|---|---|
| Marque | hero, section marque, pied de page, catalogue, SEO de l'accueil | la méthode : un besoin, un soin, et des actifs choisis pour ce besoin-là |
| Produit et vente | fiches, cartes, accroches, pack | le problème précis que ce soin règle, pour quelqu'un qui a ce problème |

Le hero est passé de « Taches et teint terne… » à « On ne traite pas tout avec
le même flacon », et son bouton mène au catalogue plutôt qu'au pack : c'est la
porte d'entrée de la marque, pas la vitrine d'un produit. Le teaser du
diagnostic, lui, énumère volontiers brillances, pores, taches et teint terne —
il parle au visiteur de ses symptômes, c'est son rôle.

## Diagnostic : la caméra et le cul-de-sac de l'email (28 octobre 2026)

### `capture` ne s'ajoute pas au choix, il le remplace

L'étape photo n'avait qu'un champ de fichier portant `capture="user"`. Cet
attribut dit au navigateur « ouvre l'appareil photo **au lieu de** la
galerie ». Là où il s'applique, on ne peut plus reprendre une photo déjà
prise ; là où il est ignoré (ordinateur), on ne peut que choisir un fichier.
Dans les deux cas une moitié de la fonction manque.

**Leçon : pour offrir les deux, il faut deux chemins.** Un bouton ouvre
maintenant la caméra par `getUserMedia`, avec aperçu vidéo en miroir et
déclencheur qui dessine l'image sur un canvas ; un second bouton garde le
champ de fichier, sans `capture`. Les deux produisent la même image réduite
en base64 et passent par la même fonction d'analyse. Si le navigateur n'a
pas de caméra ou la refuse, le choix de fichier s'ouvre : pas de bouton mort.

### Un envoi d'email ne doit jamais retenir le résultat

À l'écran de l'email, un refus de Shopify affichait le message d'erreur puis
faisait `return`. La cliente venait de répondre à huit questions et
n'obtenait rien. **Le résultat du diagnostic ne dépend pas de l'inscription :
il s'affiche dans tous les cas**, et le message dit seulement que l'envoi n'a
pas abouti. Le texte disait « vérifiez et réessayez », ce qui contredisait le
résultat affiché juste après ; il a été réécrit.

Reste à identifier *pourquoi* Shopify refuse. Piste à vérifier : dans
l'aperçu de l'éditeur, la page vit sur un domaine `shopifypreview.com` et le
formulaire client part en requête croisée. L'erreur pourrait n'exister que
dans l'aperçu et pas sur la boutique. À confirmer en testant sur l'URL réelle.

### Pourquoi Shopify refusait l'email : « Missing CAPTCHA token »

Mesuré, pas supposé. En rejouant la requête du formulaire avec un `fetch`
natif pris dans une iframe (pour contourner les enveloppes posées sur
`window.fetch`), Shopify répond **400** et le titre de la page d'erreur dit
`Missing CAPTCHA token`. Même en n'envoyant que l'adresse, sans étiquettes.

La cause : **Préférences → Protection contre le courrier indésirable →
« Activer sur les formulaires de contact et de commentaire » est actif.**
Shopify attend alors un jeton hCaptcha que seul son propre script produit,
au moment d'une soumission native. Un envoi en arrière-plan ne le porte
jamais, donc il est rejeté — toujours, pas seulement de temps en temps.

**Conséquence : tant que ce réglage est actif, aucun `{% form 'customer' %}`
soumis en AJAX ne peut aboutir.** Trois sorties possibles :

1. décocher le réglage (une case, mais la protection tombe aussi sur le
   formulaire de contact) ;
2. laisser le formulaire partir nativement et restaurer le résultat après le
   rechargement, en gardant les réponses en `sessionStorage` ;
3. envoyer l'adresse directement à Klaviyo, qui est de toute façon l'outil
   d'emailing : la clé publique suffit côté navigateur, et le captcha de
   Shopify n'entre plus en jeu.

**Leçon de méthode : lire le corps de la réponse d'erreur avant d'échafauder
des hypothèses.** Le titre HTML donnait la réponse en une ligne, après deux
messages passés à supposer un problème de domaine d'aperçu.

### L'inscription passe par Klaviyo

Suite de la panne ci-dessus. Tant que la protection anti-spam reste active,
aucun `{% form 'customer' %}` soumis en AJAX ne peut aboutir. Plutôt que de
décocher une protection ou d'imposer un rechargement, l'adresse va désormais
là où vivent les envois.

Le formulaire du diagnostic n'est plus un formulaire Shopify mais un
formulaire ordinaire, entièrement traité en JavaScript. Deux conséquences :
le captcha n'entre plus dans l'équation, et **plus aucune soumission native
ne peut faire quitter la page** — ce qui écarte au passage le symptôme que je
n'avais pas su reproduire.

L'appel part sur `POST https://a.klaviyo.com/client/subscriptions/` avec la
clé publique en `company_id`. La cible du diagnostic (`masque`, `serum`,
`routine`) voyage en propriété de profil `Diagnostic`, pour qu'un flux
Klaviyo envoie la bonne routine.

**Deux réglages de section portent la configuration** : clé publique et
identifiant de liste. Tant qu'ils sont vides, le diagnostic fonctionne et
affiche son résultat, simplement rien n'est enregistré — un écran qui
s'arrête vaut moins qu'une adresse perdue.

Parcours vérifié de bout en bout sur `irizee.com` : huit questions, étape
photo passée, adresse saisie, résultat affiché avec le produit et le bouton
de précommande.

### Pas besoin de recopier la clé : l'application la pose déjà

Question juste : pourquoi une clé en réglage si Klaviyo est installé ? Parce
que **l'intégration « Klaviyo Onsite Javascript » était désactivée** sur le
thème (Éditeur → Intégrations d'applications). Une fois activée, son script
est sur chaque page et porte la clé de la boutique dans son adresse
(`klaviyo.js?company_id=…`). Le diagnostic la lit plutôt que de la demander,
et `window.klaviyo` expose `identify` et `track`.

Trois chemins, du plus complet au plus simple :

1. clé **et** liste renseignées → appel direct à `/client/subscriptions/` :
   Klaviyo enregistre le **consentement**, ce qu'un simple profil ne fait pas ;
2. script de l'application présent, pas de liste → `identify` + `track` : le
   profil existe et un flux peut s'accrocher à l'événement ;
3. ni l'un ni l'autre → le résultat s'affiche, rien n'est enregistré.

### `identify` et `track` n'ont pas la même signature

Les deux passaient par un appel générique `appeler(nom, charge)`. Le réseau
l'a dit tout de suite : `/client/profiles/` répondait **202**, et
`/client/events/` **400**. `identify` prend un objet, `track` prend un **nom
puis ses propriétés**. Corrigé, les deux répondent 202.

**Leçon : vérifier au réseau, pas en instrumentant l'objet.** Mon premier
test enveloppait `klaviyo.identify` pour compter les appels ; le script de
Klaviyo réécrit ses méthodes après coup et l'enveloppe avait disparu, ce qui
m'a fait conclure à tort qu'aucun appel ne partait.

## L'analyse de la photo devient une vraie lecture (29 octobre 2026)

### Cinq axes au lieu de trois notes

Le modèle rendait `sebum`, `taches`, `eclat`. Il observe maintenant la
**brillance**, le **grain de peau**, les **taches pigmentaires**, les
**marques** et le **manque d'éclat**, plus la **zone** où cela se concentre
et la **qualité de la photo** elle-même.

Trois conséquences :

- les axes nourrissent séparément le masque (brillance, grain) et le sérum
  (taches, marques, éclat), au lieu d'une moyenne approximative ;
- une photo que le modèle juge faible pèse **moitié moins** : une photo au
  jugé ne vaut pas une photo nette ;
- la lecture **s'affiche** sur le résultat, axe par axe avec une jauge. Une
  analyse qu'on ne voit pas ne vaut pas qu'on la fasse.

### Les taches de rousseur ne sont pas un défaut

Sur la même photo, avant : `taches: 2`. Après : `taches_pigmentaires: 0` et
`taches_rousseur: true`, avec une remarque qui les nomme comme un trait.
La consigne les exclut explicitement des taches pigmentaires. Recommander un
sérum anti-taches à quelqu'un qui a des taches de rousseur, c'était lui
proposer d'effacer ce qui n'est pas à corriger.

### Deux déploiements ratés, production cassée une fois

À consigner parce que c'est évitable :

1. **Premier envoi sans le fichier de la fonction.** J'ai passé `package.json`
   et `vercel.json` mais pas `api/analyse.js`, trop gros pour être recopié à
   la main dans l'appel. Vercel a échoué (`unused_function`) — et un
   déploiement en échec ne prend pas l'alias, donc la production a tenu.
2. **Second envoi sans `rootDirectory`.** Parti de la racine du dépôt, donc
   aucun `api/` : build réussi, alias pris, **endpoint en 404**. Là, la
   production était bien cassée.

**Leçon : ce service se déploie depuis git, jamais par envoi de fichiers**
(`gitSource` + `rootDirectory: services/diagnostic-api`), et on vérifie
l'endpoint après chaque déploiement, pas seulement l'état du build.

### Mesures

Analyse réelle vérifiée sur photo : **200 en 7 à 8 secondes**. C'est long pour
quelqu'un qui attend. Piste si besoin : réduire la photo à 768 px au lieu de
1024.

---

## 29/10/2026 — Le diagnostic en page web, et deux pièges du thème

### Ce qui a changé

Le résultat était une pile de cartes : un panneau bordé, un encadré gris pour
la synthèse, deux vignettes pour la routine, une carte à image de 10 rem pour
le soin conseillé. Sur une page large, quatre boîtes flottant au milieu.

Tout passe en **blocs à filet** : un libellé à gauche, son contenu à droite,
un filet au-dessus. La grammaire d'un article, tenue de la synthèse jusqu'à la
recommandation — qui gagne au passage une vraie image et un résumé.

L'accueil devient un haut de page en deux colonnes : titre, chapeau, bouton et
durée à gauche ; le déroulé du parcours en trois étapes à droite, remplacé par
une image dès qu'on en règle une.

### Piège 1 — `"default": ""` fait disparaître une section

`shopify theme dev` a refusé de monter le thème :

> `sections/iz-catalogue.liquid` — Invalid schema: setting with id="eyebrow"
> default ne peut pas être vide

Un `default` à la chaîne vide rend le schéma invalide, donc Shopify **refuse
le fichier entier** — et ne le dit nulle part côté boutique. Un réglage sans
ligne `default` est parfaitement valide : c'est la bonne façon d'avoir un
champ vide au départ.

`scripts/valider-theme.py` connaît maintenant la règle (665 contrôles de plus).

**Leçon plus large : le serveur local dit ce que la boutique tait.** Quand un
fichier semble ne pas arriver, `shopify theme dev` donne l'erreur de schéma en
clair, là où la synchronisation GitHub échoue en silence.

### Piège 2 — `display: grid` bat `[hidden]`, troisième fois

Après les flèches de l'accueil et les deux cadres photo, je l'ai refait en
posant `display: grid` sur `.izd__hero` : l'écran d'accueil ne se cachait plus
quand les questions démarraient, et se superposait au résultat.

La règle à retenir : **toute classe qui pose `display:` sur un élément
susceptible d'être masqué doit être accompagnée de sa garde `[hidden]`.** La
garde du diagnostic est unique et vit près des cadres ; elle couvre désormais
`.izd__hero`.

### Reste à faire

- `templates/page.json` porte encore la section diagnostic, parce que le thème
  est en brouillon et qu'on ne peut pas attacher `page.diagnostic`. Sans
  dommage : la section ne rend rien hors de sa page (garde `handle_page`).
  À reprendre à la publication.

---

## 29/10/2026 (suite) — L'analyse approfondie, et un piège d'ordre d'envoi

### Ce que le résultat montre désormais

- **Deux constats au lieu d'un.** Ce qu'on observe sur la peau et ce qui
  l'entoure ne se lisent pas pareil : le sommeil ou le soleil expliquent un
  terrain, ils ne se constatent pas sur un visage. Chaque question porte une
  `famille` (`peau` / `vie`) et la synthèse tient deux blocs séparés.
- **Trois champs de l'API enfin utilisés.** `zone`, `qualite` et
  `taches_rousseur` étaient renvoyés depuis le début et jetés. On affiche
  maintenant où ça se concentre, une réserve quand la photo était moyenne, et
  la mention qui dit que des taches de rousseur sont un trait, pas un défaut.
- **Tous les axes, même calmes.** Savoir qu'un axe a été regardé et jugé calme
  fait partie de l'analyse ; les masquer donnait une liste d'alertes.
- **Un conseil par résultat**, éditable, qui ferme l'analyse.

La colonne de gauche — verdict, soin, bouton — est `position: sticky` au-delà
de 990 px : elle reste sous les yeux pendant qu'on déroule la justification.
C'est `align-items: start` sur la grille qui le rend possible ; sans lui la
colonne ferait toute la hauteur et n'aurait pas de quoi glisser.

### Piège — un gabarit JSON envoyé avant le schéma perd ses réglages

J'ai ajouté `famille` au schéma du bloc Question et rempli les huit questions
dans `templates/page.json`. Le gabarit local était juste, la page rendait
`peau` partout.

**Shopify valide les réglages d'un gabarit JSON contre le schéma de la section
au moment de l'envoi, et jette en silence ceux qu'il ne connaît pas encore.**
Si le gabarit monte avant le `.liquid` qui déclare le réglage, le réglage
disparaît. Une seconde écriture du gabarit, le schéma étant en place, l'a fait
passer.

**À retenir : après avoir ajouté un réglage de bloc, vérifier sur la boutique
que les gabarits le portent vraiment — et les renvoyer sinon.** Vaut pour
`theme dev` comme pour la synchronisation GitHub.

---

## 29/10/2026 (fin) — Les animations, et un piège de synchronisation

Quatre mouvements, tous décoratifs : la page dit la même chose sans eux, et
une seule règle `prefers-reduced-motion` les coupe tous.

1. **Le balayage pendant l'analyse.** Sept à huit secondes d'attente ne
   montraient qu'une photo qui changeait d'opacité. Une bande parcourt
   maintenant l'image, et le texte annonce ce qui est regardé — lumière,
   grain, taches, synthèse — dans l'ordre où la consigne le demande au
   modèle. Ce ne sont pas des étapes inventées pour faire patienter.
2. **Les écrans entrent** en fondu montant, et chaque question aussi.
3. **Les constats arrivent en cascade**, 90 ms d'écart.
4. **Les jauges partent de zéro.**

### Piège — `requestAnimationFrame` ne se déclenche pas dans un onglet caché

Première version des jauges : largeur à zéro, puis `requestAnimationFrame`
imbriqué pour poser la largeur finale une image plus tard et déclencher la
transition CSS. C'est la recette habituelle, et elle a échoué au test : les
barres restaient à zéro.

**Un onglet en arrière-plan ne reçoit aucune image, donc aucun rAF.** Le
navigateur de test n'en émettait pas ; un visiteur qui change d'onglet
pendant que le résultat se construit aurait eu le même résultat — des barres
vides, définitivement.

La largeur est maintenant portée par une variable CSS `--izd-largeur`, et
c'est une `@keyframes` qui va de `0` à cette variable. L'animation démarre à
l'insertion de l'élément, sans minutage en JavaScript, et la largeur reste
juste même quand l'animation ne joue pas.

**À retenir : ne jamais faire dépendre un état final de rAF.** L'état final
se déclare en CSS ; l'animation ne fait que le rejoindre.

---

## 29/10/2026 — Le menu, l'accueil, et l'espace client

### Le menu ne revenait que sur l'accueil

`position: sticky` était posé sur `.header`. Or **un élément collant colle à
l'intérieur de son parent**, et le conteneur que Shopify met autour d'une
section de groupe fait exactement la hauteur du menu : aucune course, donc
aucun collage. Le menu partait avec la page et ne revenait jamais — sauf sur
l'accueil, où la superposition le passe en `position: fixed`.

C'est le conteneur `#shopify-section-{{ section.id }}` qui colle désormais, et
seulement hors accueil : sur l'accueil, un conteneur collant réserverait une
hauteur qui décollerait le hero du haut de page.

**À retenir : vérifier la hauteur du parent avant de conclure qu'un sticky
« ne marche pas ».**

### Le navigateur de test ne rend pas d'images

`document.visibilityState` vaut `hidden` dans le panneau, donc
`requestAnimationFrame` ne se déclenche jamais. Toute vérification d'un état
posé dans un rAF y échoue à tort — c'est ce qui m'a fait croire que le script
du menu ne tournait pas. Mesurer la position, pas la classe.

### L'espace client n'existait pas

Aucun `templates/customers/`. Sept gabarits créés : connexion (avec la
récupération de mot de passe sur la même page), inscription, compte,
commande, adresses, nouveau mot de passe, activation. Styles partagés dans
`snippets/compte.liquid` — un gabarit Liquid ne peut pas porter de
`{% stylesheet %}`, réservé aux sections.

Tous les formulaires partent en rechargement natif : la protection anti-spam
de Shopify pose son jeton là, et un envoi AJAX se fait refuser avec
« Missing CAPTCHA token ». Leçon déjà payée sur le diagnostic.

**Bloqué côté boutique :** `/account/login` redirige vers l'accueil, donc les
comptes clients sont désactivés dans les réglages. Ces gabarits ne serviront
qu'une fois les comptes activés **en mode classique** : les « nouveaux
comptes clients » sont hébergés par Shopify et ignorent le thème.

### Divers

- Les cartes produit n'affichaient pas `compare_at_price` : l'économie de la
  routine ne se voyait nulle part.
- L'accordéon livraison annonçait 49 € quand la jauge d'à côté disait 39 €,
  sur la même page. Les défauts du schéma de `reassurance` disaient 49 aussi.
- Un gabarit `product.routine` pour le pack : un pack n'a ni texture ni liste
  d'actifs propres, ces sections restaient vides. **À attacher au produit
  depuis l'admin.**

---

## 29/10/2026 — `{% stylesheet %}` n'est pas interprété par Liquid

J'ai écrit, dans le bloc `{% stylesheet %}` d'une section :

```
border-bottom: 1px solid {{ section.settings.barre_bordure }};
```

Aucun filet. Pas d'erreur, pas d'avertissement : la règle arrivait dans le
navigateur **amputée de sa déclaration**.

**Shopify extrait le contenu de `{% stylesheet %}` tel quel dans un fichier
CSS groupé. Liquid n'y est pas rendu.** La valeur n'était donc jamais
remplacée, `1px solid` sans couleur est invalide, et le navigateur jette la
déclaration en silence.

Le bloc `{% style %}` en tête de fichier, lui, est bien du Liquid : c'est là
que vivent toutes les valeurs réglables de ce thème, sous forme de variables
CSS. Le filet passe maintenant par `--header-barre-bordure`.

**À retenir : dans `{% stylesheet %}`, pas de `{{ }}`. Une valeur réglable
descend par une variable déclarée dans `{% style %}`.**

J'ai perdu deux allers-retours à chercher la cause du côté de la
synchronisation des gabarits, parce que j'avais rencontré ce piège-là juste
avant. Lire les règles réellement appliquées dans le navigateur l'aurait dit
tout de suite — c'est ce qui a fini par le montrer.

### Le menu, enfin

Hors accueil : le fond du site, inchangé, et un filet de séparation. Ni
translucide ni flou — il n'y a pas d'image de une à laisser transparaître.
Mesuré sur le panier, le catalogue et une fiche produit : même fond
(#fbfaf8), même filet (1px #e2e2df), même hauteur (72 px). L'accueil garde
sa superposition.

---

## 30/10/2026 — Le diagnostic donnait le sérum deux fois sur trois

### La mesure

Le barème comparait deux totaux bruts. Il supposait donc que les deux cibles
pouvaient marquer autant de points. Ce n'était pas le cas :

- onze réponses pointaient vers le sérum, sept vers le masque ;
- trois questions entières (marques, sommeil, protection solaire) n'offraient
  **aucune** réponse pointant vers le masque.

Sur les 15 552 parcours possibles : **sérum 66,8 %**, masque 16,9 %,
routine 16,3 %. Le « c'est toujours le même résultat » n'était pas une
impression.

### Le correctif

Chaque score est ramené à ce qu'il pouvait atteindre au maximum, calculé en
JavaScript à l'initialisation en parcourant les réponses de chaque question.
On compare des proportions, plus des totaux.

Une bande d'égalité de 12 points remplace l'égalité stricte : en deçà, les
deux besoins sont réellement présents et c'est la routine.

Nouvelle répartition : **masque 33,2 %, routine 33,7 %, sérum 33,1 %.**

**Leçon : un barème qui additionne des points doit d'abord vérifier que
chaque option peut en marquer autant.** Sinon il mesure la composition du
questionnaire, pas la personne qui y répond.

### Le soin complémentaire

Le résultat ne montrait qu'un produit. Il rappelle maintenant l'autre soin en
une ligne, déduit de la cible : masque → sérum, sérum → masque, et rien pour
la routine qui contient déjà les deux.

---

## 30/10/2026 — Un gabarit de thème en brouillon ne peut pas être attaché

J'avais créé `templates/product.routine.json` pour le pack, en disant qu'il
suffirait de le sélectionner dans l'admin. C'est faux tant que le thème est
en brouillon. La documentation Shopify est explicite :

> The template options that display are based on the available templates
> **only in your current live theme.**

L'option n'apparaît donc pas dans la liste déroulante, et aucun accès
administrateur n'y change quoi que ce soit : il n'y a rien à cliquer.

**Contournement retenu :** la section « Dans cette routine » vit aussi dans
le gabarit produit standard et se limite elle-même aux produits qu'on lui
désigne, par un réglage de poignées séparées par des virgules — même
mécanique que `handle_page` sur le diagnostic. Elle s'affiche donc sur le
pack aujourd'hui, sans la moindre action dans l'admin.

À la publication du thème, le gabarit dédié pourra prendre le relais et ce
réglage sera vidé.

**Vérifié :** visible sur `la-routine`, absente sur `serum-correcteur-eclat`
et sur `masque-rituel-nila`.

**Rappel du piège associé**, rencontré une troisième fois ici : un gabarit
JSON monté avant que le schéma ne déclare un réglage perd ce réglage en
silence. Le filtre ne mordait pas tant que `templates/product.json` n'avait
pas été renvoyé.

---

## 30/10/2026 — Une fiche de pack se dérive de ses soins

La fiche de la Routine était **plus pauvre que celle d'un seul soin**, alors
que c'est le produit le plus cher. Relevé en comparant les deux rendus :

| | Sérum | Routine |
|---|---|---|
| Pastilles bénéfices | 3 | aucune |
| Contenance au surtitre | 30 ml | absente |
| Section Actifs | 527 px | 0 |
| Section Texture | 826 px | 0 |

La cause est la même partout : ces métachamps ne sont remplis que sur les
soins. Plutôt que de les faire ressaisir sur chaque pack, le thème les dérive
des soins contenus. Le bloc « Contenu du pack » est la source unique.

- **Surtitre** : « Routine · Masque 75 ml + Sérum 30 ml », reconstruit depuis
  le `format` de chaque soin.
- **Pastilles** : la première de chaque soin d'abord, pour que les deux soient
  représentés, puis les suivantes sans répéter, quatre au maximum.
  Résultat : « Purifie · Unifie · Apaise · Hydrate ».
- **Actifs** : les huit actifs des deux soins, sans doublon.
- **Texture** : laissée masquée. Un pack n'a pas *une* texture, et en
  afficher deux ajouterait 1 600 px de page pour peu de bénéfice.

### Piège — `concat` ne fonctionne pas sur des listes de métaobjets

Pour fusionner les actifs des deux soins :

```liquid
assign fusion = a1 | concat: a2
```

`a1.size` vaut 4, `a2.size` vaut 4, **`fusion.size` est vide**. Pas d'erreur,
pas d'avertissement. Vérifié par une sonde dans le rendu.

Deux variantes échouent aussi : partir de `'' | split: ''` comme tableau vide,
et passer par une variable intermédiaire.

**Solution : ne pas fusionner.** On retient les poignées des soins source et
on parcourt leurs listes l'une après l'autre au rendu. Deux boucles
imbriquées, aucun tableau à construire.

**À retenir : en Liquid, une liste de métaobjets se parcourt, elle ne se
recompose pas.**

---

## 30/10/2026 — Les comptes clients : sept pages écrites pour rien

J'avais créé `templates/customers/` — connexion, inscription, compte,
commande, adresses, mot de passe, activation — en concluant d'un
`/account/login` qui redirigeait vers l'accueil que les comptes étaient
**désactivés**. C'était faux : la redirection venait de la protection par
mot de passe de la boutique.

La boutique est en réalité sur les **nouveaux comptes clients**, hébergés
par Shopify. Le réglage le montre sans ambiguïté :

> URL — `https://account.irizee.com`

Dans ce système, Shopify n'utilise aucun gabarit du thème pour les pages de
compte. Les sept fichiers étaient du code mort.

Et le thème était déjà correctement câblé : l'en-tête utilise le composant
`<shopify-account>`, prévu pour ce système, avec un lien de repli sur mobile.

**Leçon : avant d'écrire des gabarits de compte, lire le réglage, pas le
comportement d'une URL.** Une boutique protégée par mot de passe redirige
tout vers l'accueil, ce qui ressemble à s'y méprendre à une fonctionnalité
désactivée.

### Ce qui reste à faire, côté admin

- Le menu `customer-account-main-menu` référencé par l'en-tête **n'existe
  pas** : la console le signale à chaque page. Soit on le crée dans
  Navigation, soit on vide le réglage pour laisser Shopify mettre ses
  entrées par défaut.
- L'apparence des pages de compte se règle dans **Paramètres → Comptes
  client → Configurations → Personnaliser**, pas dans le thème.

---

## 30/10/2026 — « 0,00 € » dans le panier : un ordre de filtres

La jauge de livraison offerte affichait **0,00 €** au lieu du montant
restant. Le code :

```liquid
{{ section.settings.texte_restant | replace: '[montant]', restant | money }}
```

Les filtres Liquid s'enchaînent de gauche à droite. `replace` posait donc le
montant **en centimes bruts** dans la phrase, puis `money` s'appliquait à la
phrase entière — une chaîne, pas un nombre — et rendait « 0,00 € ».

```liquid
{%- assign restant_affiche = restant | money -%}
{{ section.settings.texte_restant | replace: '[montant]', restant_affiche }}
```

Vérifié avec un article à 26,90 € dans le panier : « Plus que 12,10 € pour la
livraison offerte ».

**À retenir : mettre en forme avant de substituer.** Un filtre de formatage
placé après un `replace` s'applique au texte entier, pas à la valeur qu'on
vient d'y insérer.

---

## 09/11/2026 — Mentions légales et CGV en ligne

La société est immatriculée (Kbis du 06/11/2026) : Irizée SASU, capital
500 €, siège 47 rue Vivienne 75002 Paris (domiciliation), RCS Paris
132 493 388. Le site n'avait ni CGV ni mentions légales, toutes deux
obligatoires.

- **Mentions légales** publiées dans *Politiques → Mention légale*
  (`/policies/legal-notice`), **CGV** dans *Politiques → Conditions de vente*
  (`/policies/terms-of-sale`). Sources : `docs/legal/`. Les deux sont ajoutées
  au menu « Aide » du pied de page.
- Les CGV reprennent les chiffres des politiques déjà en ligne (7,99 €,
  offerte dès 39 €, Express 10,99 €, précommande décembre 2026, produits
  descellés non repris). **Si l'une change, changer l'autre.**
- Politique de confidentialité : la phrase « l'identification figurera dès
  l'immatriculation » remplacée par l'identité de la société.
- Coordonnées : le renvoi vers la plateforme européenne de règlement des
  litiges est retiré (fermée en juillet 2025), section « Qui sommes-nous »
  ajoutée.
- Adresse de la boutique (Paramètres → Général) passée du domicile du
  président au siège. **Le domicile personnel et la date de naissance qui
  figurent sur le Kbis ne doivent jamais être publiés.**

### Reste à faire

- **Médiateur de la consommation** : obligatoire, affiché « en cours de
  désignation ». Adhérer à un médiateur puis remplacer la mention dans les
  deux pages.
- **Téléphone** : exigé dans les mentions légales, absent pour l'instant.
- **TVA** : `FR75132493388` est calculé depuis le SIREN, à confirmer sur
  impots.gouv.
- **Informations sur l'entreprise** (Paramètres → Général) : toujours au nom
  de Younes Maarous, à l'adresse personnelle. C'est l'entité liée à Shopify
  Payments ; la passer à la SASU demande une vérification d'identité de la
  société, à faire soi-même.

---

## 10/12/2026 — Preuves scientifiques : un bloc par produit, pas un bloc commun

Nouvelle section `iz-preuves` sur les fiches : photo du produit, bienfaits
mesurés par une étude publiée, un actif à la fois, défilement automatique.
Maquette validée : `docs/maquettes/etudes-actifs.html`.

- **La preuve est portée par l'actif**, pas par la section : six champs
  `preuve_*` sur le metaobjet `actif`. Chaque fiche n'affiche que les
  preuves de ses propres actifs, sans rien régler dans le thème. Deux fiches
  ne peuvent pas montrer le même bloc sans partager les mêmes actifs.
- **Une seule définition de « prouvé »** : le snippet `iz-preuve-ligne`
  (au moins un bienfait et une source). `iz-preuves` s'en sert pour
  afficher, `iz-actifs` pour écarter : un actif n'est jamais montré deux
  fois, ni oublié.
- **Le bouton d'achat suit** : dans le bloc quand tous les actifs sont
  prouvés (les cartes « Formule » disparaissent), dans « Formule » sinon.
- **La Routine** reprend les preuves du Masque et du Sérum par les réglages
  « Packs », comme `iz-actifs` le faisait déjà.
- Sans donnée, rien ne s'affiche et « Formule » reste telle quelle : la
  section peut être en ligne avant que les champs soient remplis.
- **Toutes les fiches montrent le même bloc, sans cartes dessous** : les
  huit actifs ont une preuve (nila et argiles compris, voir
  `contenu-fiches-produit.md`). Les cartes « Formule » ne reviennent que si
  un actif n'a pas de preuve saisie.
- **Au-delà de six actifs** (la Routine en a huit), la photo porte six noms
  et une étiquette « +N » qui mène aux suivants.

Vérifié hors boutique, en rendant les sections avec LiquidJS sur six jeux
d'actifs (sérum, masque, routine, un seul actif, sept actifs aux textes très
longs, produit sans photo) de 320 à 1920 px : pas de débordement, hauteur
du bloc identique d'un actif à l'autre, pas de chevauchement.

**Pas encore vérifié sur la boutique** : les champs n'existent pas encore
côté Shopify. À contrôler sur la préprod une fois remplis.

**À retenir : `:has()` pour deux sections qui se suivent.** Une section
Liquid ne sait pas ce qui la précède. Pour supprimer la double marge entre
`iz-preuves` et `iz-actifs`, c'est le CSS qui regarde :
`.shopify-section:has(> .iz-preuves) + .shopify-section > .iz-actifs`.

---

## 10/12/2026 — Preuves : champs créés et remplis, et la Routine oubliée

Les six champs `preuve_*` existent sur le metaobjet `actif`, le champ
produit `custom.preuves_image` aussi, et les huit actifs ont leur preuve.
Photo des preuves posée sur le Sérum et le Masque ; la Routine garde sa
photo par défaut.

**Vérifié en ligne** : `serum-correcteur-eclat` et `masque-rituel-nila`
affichent le bloc, quatre études chacun, sans carte « Formule » dessous,
bouton d'achat dans le bloc.

**Deux écarts trouvés en saisissant :**

- **Le quatrième actif du Masque n'est pas le panthénol.** La boutique porte
  « Aloe vera et eau de rose » (ancre `panthenol`, héritée). La preuve du
  panthénol préparée dans la documentation ne correspondait donc à rien :
  remplacée par une étude sur l'aloe vera (Skin Research and Technology,
  2006), vérifiée sur PubMed avant saisie.
- **La Routine n'affichait pas le bloc.** Les réglages « Packs » avaient été
  posés dans `product.routine.json`, alors que le produit utilise toujours
  le gabarit standard (voir l'entrée du 30/10/2026). Ils sont maintenant
  aussi dans la section `preuves` de `templates/product.json`.

**À retenir : avant de régler un gabarit, regarder lequel la page utilise
vraiment.** L'identifiant des sections dans le HTML le dit
(`template--…__actifs` n'existe que dans le gabarit standard).

---

## 10/12/2026 — Fiche produit : l'ordre suit l'entonnoir

Les preuves étaient à environ 3 650 px du haut, après la marque. Nouvel
ordre, validé sur maquette (`docs/maquettes/fiche-produit-nouvel-ordre.jpg`) :

1. Achat
2. Réassurance
3. Preuves scientifiques (puis `actifs`, `resultats`, `ugc`, vides aujourd'hui)
4. Routine en 3 étapes
5. Texture
6. Questions
7. Marque
8. Newsletter

Ce qui fait acheter en haut, ce qui rassure ensuite, la marque à la fin.

- **Fonds recalés** pour garder l'alternance : Texture en blanc, Questions
  en gris, Marque en blanc.
- **Filet en haut de `iz-texture`**, comme `iz-rituel` et `iz-faq` : Routine
  et Texture se suivent toutes deux en blanc.
- **`actifs` reste collée à `preuves`** : la règle CSS qui supprime la double
  marge entre les deux regarde la section suivante.
- **Photo des preuves du Sérum changée** (main, flacon et pipette) : l'ancienne
  était aussi celle de la Texture, et les deux sections sont maintenant
  voisines. Le Masque n'a pas ce doublon.
- `product.routine.json`, toujours inutilisé, suit le même ordre.

**À retenir : une maquette de réorganisation se fait sur la vraie page.**
Réordonner les sections dans l'onglet puis capturer a montré le doublon de
photo, qu'un schéma n'aurait pas montré.


---

## 14/12/2026 — Repasse complète du site : un bug bloquant, une quinzaine d'importants

Revue de tout le thème (relecture du code, parcours des 50 pages en ligne,
tests en 390 px et 1440 px). Corrigé sur `fix/repasse-bugs` :

- **Menu mobile de l'accueil réduit à 64 px après défilement.** Le flou de la
  barre (`backdrop-filter`) faisait de `.header` le bloc conteneur du tiroir
  et de son voile, tous deux en `position: fixed`. Le flou est maintenant
  porté par `.header::before`.
- **Menu mobile sous la barre d'achat des fiches.** Le `z-index: 60` était
  posé sur `.header`, en `position: static` hors accueil : sans effet. C'est
  le conteneur collant de la section qui remonte (`.iz-menu-ouvert`).
- **Bouton « Faire le diagnostic » du tiroir : texte noir sur fond noir.**
  Jamais vu, parce que la barre d'achat ou la pop-up le recouvrait.
- **FAQPage** : le balisage suit la même source que l'affichage. Le Sérum et
  le Masque déclaraient à Google les questions de la Routine.
- **Descriptions échappées deux fois** (`l&amp;#39;`) : `escape_once`.
  `og:price:amount` sort avec un point.
- **`/collections/all`** : plus aucun lien du thème n'y mène
  (`snippets/iz-url-catalogue.liquid`), et la page est en noindex.
- **Fiche, ordinateur** : la photo collante descend sous le menu quand il
  réapparaît (`--izp-menu`) ; la barre d'achat s'efface sur les derniers
  pixels de la page, où elle couvrait « Gérer mes cookies ».
- **Tiroir panier** : ne reste plus figé si le réseau coupe pendant un
  changement de quantité.
- **Diagnostic** : messages de l'étape photo visibles (caméra refusée, photo
  inexploitable), « Refaire le diagnostic » remet l'étape photo à zéro, une
  analyse qui répond tard ne ramène plus à l'écran e-mail, le résultat
  n'attend plus Klaviyo au-delà de 4 s, message propre à l'adresse mal saisie
  (nouveau réglage `email_saisie`).
- **Catalogue** : disponibilité du JSON-LD calculée (PreOrder / InStock /
  OutOfStock) au lieu de « PreOrder » en dur.

**Laissé de côté, à décider :** photos de la fiche au-delà de la cinquième
inaccessibles sur ordinateur (changement visible, maquette d'abord) ; « Payez
en 4 × » affiché sous 30 € (plancher PayPal à confirmer) ; pop-up Klaviyo
posée sur la barre d'achat mobile (réglage Klaviyo) ; service d'analyse photo
sans limite d'appels ; pixels Meta et GA4 ; mention « ni conservée ni
transmise » de la photo.

**À retenir : sans thème de test, un correctif de script se vérifie sur la
vraie page.** On récupère le HTML en ligne, on y applique les mêmes
remplacements que dans le dépôt, et un navigateur sans fenêtre le sert à la
place de l'original : le panier, les styles et les données sont les vrais.
Les gabarits Liquid, eux, se rendent avec LiquidJS et des données d'essai.

---

## 24/12/2026 — La repasse du 14 n'était pas en ligne, et deux textes de l'accueil

Les corrections du 14/12 étaient restées sur le poste, sans commit : le site
servait toujours l'ancien code (pas de `iz-menu-ouvert`, lien vers
`/collections/all` sur l'accueil). Envoyées et fusionnées ce jour (PR #37).

**Vérifié en ligne après la fusion**, en émulation mobile 375 px : menu de
l'accueil ouvert après défilement sur toute la hauteur (812 px au lieu de
64), bouton « Faire le diagnostic » lisible, « Tout voir » vers
`/collections/les-soins`. Le reste de la repasse n'a pas été revérifié en
ligne.

Accueil, sur `fix/accueil-textes` :

- **Durée du diagnostic** : le titre disait « Deux minutes », la FAQ et la
  page diagnostic « moins d'une minute ». Tranché : « moins d'une minute »
  partout. Seul le titre de l'accueil changeait.
- **FAQ** : ajout de « Quand ma commande sera-t-elle expédiée ? », avec la
  réponse déjà publiée sur les fiches. La date d'expédition n'était visible
  nulle part sur l'accueil.

**À retenir : « corrigé » dans ce journal ne dit pas « en ligne ».** Une
entrée précise désormais où en est l'envoi : sur le poste, en PR, ou
fusionné. Le contrôle le plus court reste de chercher sur le site une chaîne
propre au correctif.

---

## 24/12/2026 (suite) — Bandeau d'annonce et bouton du hero

Fait après une vérification de l'accueil avant les fêtes. Décision : pas
d'habillage de Noël (expédition en janvier, la photo reste), on change le
message. Maquettes validées dans `docs/maquettes/accueil-bandeau-hero-*.jpg`.

- **Bandeau d'annonce** (`sections/announcement-bar.liquid`, posé dans le
  groupe d'en-tête au-dessus du menu, donc sur toutes les pages). Noir,
  texte blanc. Texte retenu après essai en préprod : « Masque + sérum ·
  45 € au lieu de 51,80 € ». Ce prix est saisi à la main dans l'éditeur :
  à changer si le prix de la routine change.
- **Champ Texte vide** : le bandeau annonce la précommande avec la pastille
  et la date des réglages du thème, et disparaît quand la précommande est
  désactivée.
- **Menu de l'accueil** : il est superposé à la photo, en `fixed`. Sous un
  bandeau il le recouvrirait. Tant que le bandeau est à l'écran, le menu
  passe en `absolute` sans `top` et défile avec lui ; le script du menu
  pose `header--bandeau-passe` dès que le bandeau est sorti, et le menu
  redevient fixe. La bascule se fait quand le menu touche le haut de
  l'écran : aucun saut.
- **Hero** : bouton « Précommander la routine » au lieu de « Découvrir ».
  Le surtitre avec le prix, essayé en préprod, a été refusé et retiré.

**Préprod** : la branche avait 66 commits de retard sur prod. Elle a été
remise au niveau de prod avant d'y poser le bandeau. Aperçu du brouillon :
`?preview_theme_id=200082948480`. L'assistant y est aussi, envoyé depuis
une autre branche : il ne fait pas partie de cette mise en ligne.

**État de l'envoi** : fusionné dans `prod` le 24/12 (PR #40), vérifié en
ligne sur six pages à 1440 px et 390 px.

**Bandeau cliquable** (même jour) : le bandeau mène à la fiche de la
Routine. Quand le réglage « Lien » est rempli, les marges passent du
bandeau au lien (`iz-bandeau--lien`) : toute la surface répond au clic, et
non la seule ligne de texte, qui ne faisait que 17 px de haut sur mobile.

---

## 25/12/2026 — Mail de fêtes et code FETES39

Un mail aux inscrits pour les fêtes, avec une remise. Maquettes dans
`docs/maquettes/mail-fetes-*.jpg`, HTML dans `docs/emails/joyeuses-fetes.html`.

- **Marges** (base Finance, HT) : masque 15,16 € (73 %), sérum 15,85 € (71 %),
  Routine 25,34 € (68 %). Livraison offerte et frais de paiement non comptés.
- **Pourquoi pas 10 %** : les inscrits ont déjà un code `BIENVENUE-…` à 10 %,
  créé par Klaviyo, valable un mois, non cumulable. Aucun n'a été utilisé.
  Un second 10 % n'apportait rien.
- **Offre retenue** : la Routine à 39 € au lieu de 45 € (−6 €). C'est la remise
  la plus forte qui garde la livraison offerte (seuil « à partir de 39,00 € »
  dans Marchés → France → Expédition). Marge 20,34 € (63 %).
- **Code `FETES39`** (Shopify) : 6 € sur la Routine, une fois par commande, une
  utilisation par client, aucune combinaison, fin le 31/12/2026 à 23:59.
  Vérifié sur un panier vierge : total 39,00 €.
- **Lien du bouton** : `/discount/FETES39?redirect=/products/la-routine`
  applique le code tout seul. Si un autre code est déjà dans le panier,
  `FETES39` reste inactif : c'est le non-cumul.
- **Klaviyo** : modèle importé et campagne « Joyeuses fêtes — Routine à 39 €
  (FETES39) », vers « Email List » et « Diagnostic de peau —
  inscrits » (80 destinataires estimés). Objet : « Un cadeau pour vous,
  jusqu'au 31 décembre ». **Envoyée le 25/12/2026 à 13:40**, à la demande du
  propriétaire : 80 destinataires, 69 livrés, 0 rebond, 11 ignorés. Les 11 :
  9 par Smart Sending (Klaviyo saute les profils ayant reçu un message dans
  les 16 dernières heures ; 7 des 9 s'étaient inscrits dans les 18 heures
  précédentes et sortaient du mail de bienvenue), 1 adresse invalide,
  1 adresse jugée suspecte. Klaviyo retire le lien Google Fonts à l'import :
  le mail part en Helvetica/Arial, pas en Work Sans.
- **Nouveaux inscrits** (demande du propriétaire : tous doivent recevoir le
  mail de fêtes) : une campagne ne part qu'une fois, donc un flux prend le
  relais jusqu'au 31/12.
  - Segment « Inscrits sans le mail de fêtes (jusqu'au 31/12) » (`U9NWMU`) :
    (dans « Email List » **ou** dans « Diagnostic de peau — inscrits », ajouté
    avant le 01/01/2027) **et** n'a jamais reçu la campagne de fêtes. La date
    limite d'ajout arrête le flux toute seule : un inscrit de janvier n'entre
    pas dans le segment.
  - Flux « Mail de fêtes — nouveaux inscrits (jusqu'au 31/12) » (`Y5LZeN`),
    **actif** : entrée dans le segment → attendre 30 min (le mail de bienvenue
    passe d'abord) → même mail, même objet, même aperçu. **Smart Sending
    décoché** sur ce mail, sinon il serait sauté juste après le mail de
    bienvenue. Aucune réintégration.
  - Les 13 membres du segment à sa création (les 11 ignorés et 2 inscrits
    arrivés après l'envoi) ont été ajoutés au flux à la main (« Ajouter des
    profils antérieurs », au début). Les deux adresses invalide et suspecte
    seront de nouveau écartées par Klaviyo.
  - Cas limite : une inscription le 31/12 après 23:30 reçoit le mail après
    minuit, code expiré. À désactiver après le 31/12 pour faire propre ; le
    segment ne se remplit plus de toute façon.
  - **26/12/2026 — ne pas l'envoyer à qui a déjà commandé la Routine.** La
    commande #1003 (première vraie vente, 40,50 €) : inscription par le
    pop-up à 08:53, commande à 09:02 avec son code `BIENVENUE-…`, mail de
    fêtes reçu à 09:33, donc **après** l'achat, avec une offre 1,50 € moins
    chère. Filtre de profil ajouté sur le déclencheur du flux : « Produit
    Commandé zéro fois depuis toujours, où Name = Routine Anti-Taches &
    Éclat ». Relu après enregistrement ; pas encore vu jouer sur un cas réel.
  - **Statistiques** : au 26/12 à 14:00, flux 16 remis, 4 ouvertures, 0 clic,
    0 commande ; campagne 69 livrés, 16 ouvertures, 3 clics, 0 commande.
    C'est juste : #1003 ne vient pas du mail de fêtes (code de bienvenue,
    arrivée par Google, commande passée avant la réception). Klaviyo a bien
    enregistré la commande sur la fiche de la cliente ; il ne l'attribue pas
    non plus au mail de bienvenue, ouvert à 09:36, après l'achat.
- **Lien de désabonnement** : `<a href="{% unsubscribe %}">` est faux. Cette
  balise rend un lien complet, pas une adresse : le mail affichait
  « Unsubscribe" style=… ». Dans un `href`, il faut `{% unsubscribe_link %}`.
  Corrigé dans `joyeuses-fetes.html` et dans la campagne, vérifié dans
  l'aperçu Klaviyo. Corrigé ensuite partout où l'ancienne écriture restait :
  - dépôt : `panier-abandonne-1/2/3.html`, `generer-panier-abandonne.py` et
    le tableau des balises de `emails-panier-abandonne.md` ;
  - Klaviyo, modèles enregistrés (Contenu → Modèles) : « Joyeuses fêtes »,
    « Ajout au panier — relance », « Bienvenue — code -10 % », « Panier
    abandonné 1, 2 et 3 ». Rechargés après enregistrement : l'aperçu affiche
    « Se désabonner ».
  Les **mails des flux en ligne n'avaient pas le défaut** : les six mails
  HTML (panier 1/2/3, ajout au panier, bienvenue, diagnostic — code) portent
  déjà `{% unsubscribe_link %}`. Un mail de flux garde sa propre copie du
  contenu : corriger un modèle enregistré ne le change pas, et inversement.
  Les trois mails « Résultat » du diagnostic sont montés dans l'éditeur par
  blocs, avec le pied de mail standard de Klaviyo, **en anglais** (« No
  longer want to receive these emails? Unsubscribe. ») : non modifié.

---

## 26/12/2026 — Avis Judge.me et flux Instagram

Maquette validée : `docs/maquettes/avis-instagram.html`. Deux sections,
identiques sur l'accueil et sur les trois fiches produit, aux seules
couleurs du site (pas d'aplat ajouté).

- **Avis** (`iz-avis`) : panneau gris, grande note à gauche, cartes à
  droite. Les cartes sont celles de Judge.me (blocs d'application
  « Cards Carousel » sur l'accueil, « Review Widget » sur les fiches),
  habillées en CSS. Leur en-tête, leurs flèches, les photos et les
  questions annexes sont masqués ; les flèches et le bouton « Écrire un
  avis » sont les nôtres et pilotent Judge.me. La note vient des
  métachamps que Judge.me alimente (`reviews.rating` sur un produit,
  `judgeme.all_reviews_*` pour la boutique).
- **Section masquée sans avis** : rien n'est rendu sous le minimum (1 par
  défaut). La note sous le titre de la fiche garde son seuil de 5 avis.
- **Instagram** (`iz-instagram`) : mosaïque construite par le thème à
  partir du Feed API d'Instafeed, sans script ni bloc de l'appli. La
  demande part quand le visiteur approche de la section, la réponse est
  gardée 30 minutes dans l'onglet. Sans clé, sans réponse ou sans
  publication, la section reste masquée.
- **Clé du flux** : une seule fois, dans Paramètres du thème > Instagram.
  Elle est propre à chaque thème : celle de la préprod ne suit pas en
  prod.
- **Réglage « (Preview only) : Sample data »** du Review Widget : il ne
  joue que dans l'éditeur, où il montre des avis d'exemple en anglais.

**Judge.me, à savoir** : offre gratuite. Les mails de demande d'avis
partent par défaut 14 jours après l'expédition. Un avis de test, publié
pour régler les cartes puis masqué, reste dans la liste de Judge.me avec
le statut « Masqué » : l'appli ne propose pas de suppression.

**Non vérifié** : la pagination du Review Widget au-delà d'une page
d'avis, et la largeur de la pastille du nom de produit sur l'accueil
(élargie après le masquage de l'avis de test).

---

## 29/12/2026 — Les ingrédients expliqués sur la fiche produit

Demande : expliquer sur chaque fiche ce que sont les ingrédients intéressants.
Quatre styles en maquette (`maquettes/ingredients-fiche.html` : cartes, liste,
onglets, accordéon), le style « cartes » retenu.

**Ce qui est codé, sur la branche `feat/ingredients-expliques`, pas en ligne :**

- `sections/iz-actifs.liquid` : quand le produit porte le champ
  `ingredients`, la section rend une rangée de cartes « C'est quoi / À quoi
  ça sert » sous le bloc des preuves, un lien vers la liste INCI, puis le
  bouton d'achat. Sans ce champ, elle se comporte comme avant.
- `snippets/iz-ingredient-carte.liquid` : une carte.
- `sections/iz-main-product.liquid` : un accordéon alimenté par un metafield
  porte l'identifiant `iz-accordeon-<clé>`, pour que le lien puisse l'ouvrir.
- Le bouton du bloc des preuves s'efface par la feuille de style quand la
  rangée le suit. Une première version le décidait en Liquid dans
  `iz-preuves` : la Routine, dont le modèle n'a pas la section formule,
  perdait son seul bouton. Vu au banc d'essai, corrigé avant tout envoi.
- Sur téléphone la rangée se fait défiler de côté : environ 340 px ajoutés à
  la fiche, contre plus de 1 000 px avec les cartes empilées.

**Vérifié hors boutique**, avec LiquidJS et les réglages des deux modèles de
fiche, à 1440, 900 et 390 px, sur six cas : sérum, masque, Routine, sérum
sans ingrédients, quatre cartes, textes très longs avec une carte sans
second texte et une carte vide. Un seul bouton visible à chaque fois, aucun
débordement. `theme check` : aucune erreur ; `valider-theme.py` : rien.

**Données créées dans la boutique le même jour**, à la main dans l'admin
(le connecteur Shopify demandait une reconnexion) : la définition de
métaobjet « Ingredient », le champ produit `custom.ingredients`, dix
entrées actives, cinq rattachées au sérum et cinq au masque, dans l'ordre
de la maquette. Relu dans l'admin : dix entrées, une référence chacune.
Le thème en ligne ne lit pas ce champ, la fiche publique n'a donc pas
changé.

**Préprod, même jour** : branche fusionnée dans `preprod`, remise au
passage au niveau de prod (13 commits de blog et de docs ; un conflit dans
`emails-panier-abandonne.md`, version de prod gardée). Vérifié sur le thème
de préprod (`?preview_theme_id=200082948480`), à 1440 px : cinq cartes sur
le sérum et sur le masque, avec les textes de la boutique, un seul bouton
visible, aucun débordement ; la Routine garde son bouton et n'a pas de
cartes. Le thème en ligne, relu ensuite, n'affiche aucune carte.

**Deux retouches demandées après l'aperçu** : le lien « Voir la liste
complète des ingrédients » est retiré (le réglage de la section n'a plus de
valeur par défaut, il suffit de le remplir pour le remettre), et la carte
du nila dit « d'origine marocaine ». Cette origine est écrite sur demande,
sans fiche fournisseur.

**Pas vérifié sur la boutique :** le téléphone. La fenêtre de Chrome ne
descend pas sous 586 px de large et la boutique refuse d'être affichée
dans un cadre. Le défilement latéral n'a été vu qu'au banc d'essai, à
390 px ; les règles de la feuille de style chargée par la préprod sont
bien celles du banc.

**Mise en ligne** : demandée le 29/12/2026 après l'aperçu en préprod,
fusion dans `prod` par la PR #47.

## 29/12/2026 — Les ingrédients expliqués sur la Routine, en onglets

**Demande** : montrer aussi les ingrédients sur la fiche de la Routine.
Trois variantes en maquette (`docs/maquettes/ingredients-routine.html`) :
cinq cartes choisies, deux rangées, un onglet par soin. Choix : les
onglets.

**Code** (branche `feat/ingredients-routine`, rien en ligne) :
- `sections/iz-actifs.liquid` : sur un pack, les ingrédients viennent des
  soins qui le composent. Quand au moins deux soins en ont, chacun a son
  onglet (le titre du produit) et son panneau de cartes ; un seul soin
  garde la rangée simple, aucun laisse la fiche comme avant. Onglets au
  clic et au clavier (flèches, Début, Fin). Sans script, le premier soin
  reste affiché.
- `templates/product.json` : les réglages de pack ajoutés à la section
  « Fiche — formule », les mêmes que ceux du bloc des preuves. C'est ce
  modèle que la fiche de la Routine utilise, pas `product.routine.json` :
  vu en préprod, où le premier envoi n'affichait aucune carte. L'ordre des
  onglets est celui du réglage « Reprendre les actifs de » : masque, puis
  sérum.
- `templates/product.routine.json` : la même section ajoutée après les
  preuves, pour que ce modèle se comporte pareil s'il sert un jour.
- Aucune donnée à créer : la Routine lit les entrées du sérum et du masque.
- Écart avec la maquette : les onglets font 44 px de haut (42 et 40 sur la
  maquette), la taille minimale d'une zone à toucher dans le thème.

**Vérifié au banc d'essai** (LiquidJS, modèle de la Routine), à 1440, 900,
390, 360 et 320 px : dix cartes rendues, cinq visibles, celles du masque
d'abord ; le clic et les flèches affichent celles du sérum ; un seul
bouton d'achat visible ; aucun débordement de page. À 320 px la ligne
d'onglets se fait défiler, aucun nom n'est coupé. Routine dont un seul
soin a des ingrédients : rangée simple, sans onglet. Routine sans
ingrédient : aucune carte, le bouton du bloc des preuves reste. Sérum,
masque et les autres cas : mesures inchangées. `theme check` : aucune
erreur. `scripts/valider-theme.py` : rien.

Rendu local : `docs/maquettes/ingredients-routine-rendu.jpg` (textes
d'essai, la carte du nila y a son ancien texte).

**Préprod, même jour** : branche fusionnée dans `preprod`. Conflit dans
`templates/product.json` (le modèle de la préprod a ses propres réglages) :
version de la préprod gardée, et les deux réglages de pack posés dessus
par un commit à part. Vérifié sur le thème de préprod, à 1512 px : sur la
Routine, deux onglets de 44 px, dix cartes dont cinq visibles, celles du
masque d'abord avec le texte de la boutique pour le nila ; un vrai clic
affiche celles du sérum, la flèche gauche ramène au masque ; un seul
bouton d'achat, sous les cartes ; aucun débordement. Sérum et masque :
cinq cartes, pas d'onglet, un bouton. Le thème en ligne, relu ensuite :
aucune carte sur la Routine.

**Pas vérifié sur la boutique :** le téléphone, pour la même raison que
plus haut. Les onglets en pleine largeur et leur défilement à 320 px n'ont
été vus qu'au banc d'essai.

**Mise en ligne** : demandée le 29/12/2026 après l'aperçu en préprod,
fusion dans `prod` par la PR #48.


## 30/12/2026 — Boutons d'achat : libellé normal pendant la précommande

**Demande** : remettre les boutons normaux à la place de « Précommander »,
le stock arrivant bientôt. Il n'est pas encore reçu.

**Choix** : ne pas couper la précommande. La couper retirait aussi la date
d'expédition sous le bouton et dans le panier, et annonçait « InStock » à
Google alors que rien n'est en stock. Seul le libellé change.

**Code** (branche `fix/cta-hors-precommande`) : le champ « Bouton » des
réglages Précommande est vidé dans `config/settings_data.json`. Vide, chaque
bouton garde son libellé normal ; la fiche, sa barre fixe, le diagnostic,
les cartes produit et la carte de l'assistant suivent maintenant la règle
que `iz-actifs` et `iz-preuves` appliquaient déjà. Le remplir à nouveau
ramène « Précommander ». Accueil : le bouton du bandeau passe à « Découvrir
la routine ».

**Reste inchangé** : la date d'expédition, « PreOrder » pour Google, les
réponses de la FAQ sur la précommande. Le jour où le stock est saisi, les
mentions disparaissent seules.

**Vérifié** : `theme check`, aucune erreur ; `scripts/valider-theme.py`,
rien. **Pas vérifié** : aucun passage en préprod, aucun rendu avant la
fusion.

**Mise en ligne** : demandée le 30/12/2026, fusion dans `prod` par la
PR #49.


## 01/01/2027 — Livraison en point relais Mondial Relay

**Demande** : proposer le point relais, payant sous le seuil, puis mettre
les textes à jour et vérifier qu'aucun ne se contredit.

**Tarif** : 3,99 € jusqu'à 38,99 € de commande, offert à partir de 39 €,
comme la livraison Standard (7,99 € sous le seuil). Prix publics relevés le
même jour : Mondial Relay en relais 4,15 € jusqu'à 500 g, Colissimo à
domicile 5,79 € (250 g) et 7,99 € (500 g).

**Réglage** : fonction native de Shopify, sans application (Paramètres →
Expédition et livraison → Points de retrait → Irizée), tarif « Point relais
Mondial Relay », seul Mondial Relay coché. L'application Mondial Relay
(14,90 $ par mois, relais choisi après le paiement) a été écartée.

**Au paiement**, le relais reste dans son onglet : Shopify ne le met pas
dans la liste des modes d'expédition. Trois textes le rendent lisible :

- la description du tarif Standard (Marchés → France → Expédition) :
  « Expédition à partir de janvier 2027. En point relais : 3,99 €, offert
  dès 39 €. », avec des espaces insécables avant « € » ;
- les onglets renommés « À domicile » et « Point relais » ;
- le bandeau rouge affiché avant toute recherche, « Aucun point de collecte
  disponible pour votre article », devenu « Saisissez une adresse ou un code
  postal pour voir les points relais proches ».

Les deux derniers sont dans `locales/fr.json` (`shopify.checkout`), écrits
par Shopify sur `prod`. **Si le prix du relais change**, corriger aussi la
description du tarif Standard : elle est saisie à la main.

**Textes publiés** (Paramètres → Politiques) :

- politique d'expédition : ligne « Point relais Mondial Relay — 3,99 € »,
  rubrique « Livraison en point relais », et « ou le point relais choisi »
  dans la rubrique Adresse ;
- CGV, articles 5, 8 et 9, datées du 1er janvier 2027
  (`docs/legal/cgv.html`) ;
- politique de remboursement : « frais de livraison compris (Standard ou
  point relais) » à la place de « frais de livraison standard compris ».

Règles reprises du site de Mondial Relay : 3 à 5 jours ouvrés, colis gardé
5 jours dimanches et jours fériés compris puis renvoyé, retrait avec une
pièce d'identité ou le code reçu. Le délai du relais est en jours ouvrés,
celui du domicile en jours ouvrables.

**Assistant** : base de faits régénérée (`lib/faits.js`), à redéployer après
la fusion.

**Doc interne** : `docs/contenu-fiches-produit.md` annonçait encore 49 € ;
aligné sur la fiche en ligne (39 €).

**Vérifié au paiement** : masque seul, relais à 3,99 € ; Routine avec le
code FETES39 (39,00 €), relais « Gratuit » ; 20 points autour de Lyon 2e ;
le téléphone mobile est demandé en relais. **Pas vérifié** : l'affichage sur
téléphone, et l'achat d'une étiquette.

**Reste à faire avant la première expédition en relais** : saisir le poids
des produits dans Shopify (tous à 0 g) ; une commande en relais ne se traite
qu'avec une étiquette achetée dans Shopify, en carton, 201 g au minimum.
