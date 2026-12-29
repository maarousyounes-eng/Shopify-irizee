# Les conseils d'Irizée : blog, référencement et moteurs IA

Le blog vit à l'adresse `/blogs/conseils`. Il sert à faire venir des personnes
qui posent une question à Google ou à une IA (ChatGPT, Perplexity, les
réponses IA de Google), à leur donner la meilleure réponse du web sur ce
sujet, puis à les amener vers le diagnostic ou vers un soin.

Chaque article est rédigé ici, dans `docs/blog/articles/<handle>.html`, puis
collé dans l'admin Shopify (Contenu, puis Articles de blog, en mode HTML). Le
fichier fait foi : on corrige ici, puis on recolle.

## Ce que Google et les IA récompensent

Google ne pénalise pas un texte parce qu'il a été rédigé avec de l'aide. Il
pénalise le contenu générique, écrit pour remplir une page, qui ressemble aux
dix autres résultats. Ce qui fait la différence (E-E-A-T, pour expérience,
expertise, autorité, confiance) :

1. **Répondre à la vraie question, tout de suite.** Chaque article part de
   requêtes réellement tapées (relevées dans les suggestions Google, voir le
   tableau en bas). La réponse courte vient dans les deux premières phrases.
2. **Apporter ce que les autres n'ont pas** : le point de vue d'une marque qui
   formule ces soins (pourquoi on a choisi le nila, pourquoi on n'annonce pas
   de délai, ce qu'on a écarté de la formule et pourquoi), des précisions
   concrètes (nom INCI, pH, temps de pose), des nuances honnêtes (« ça ne
   marche pas pour… », « là, voyez un dermatologue »).
3. **Être vérifiable.** Les faits techniques s'appuient sur des sources
   sérieuses, citées en fin d'article avec un lien (voir « Sources »).
4. **Être signé et daté.** Le gabarit affiche l'auteur, la date de
   publication et la date de mise à jour.

Les moteurs IA (GEO) reprennent les passages qui se suffisent à eux-mêmes.
D'où ces règles :

- Sous chaque `<h2>` formulé comme une question, la **première phrase répond
  seule**, sans « comme on l'a vu ». Une IA doit pouvoir la citer telle quelle.
- **Définir les termes** la première fois (« L'alpha-arbutine est une
  molécule… »), avec le nom exact des ingrédients.
- Des **listes et tableaux** dès qu'il y a une comparaison ou des étapes.
- Un bloc **« L'essentiel »** en tête d'article : un `<blockquote>` de 2 à 3
  phrases qui résume la réponse.
- Une **FAQ** finale qui reprend les questions secondaires réelles.

## Écrire comme une personne, pas comme un modèle

Les textes générés se reconnaissent à des tics. On les bannit :

- Les ouvertures creuses : « Dans le monde de la beauté », « Vous êtes
  nombreuses à », « C'est la question que tout le monde se pose », « Voici
  tout ce qu'il faut savoir », « Plongeons dans… », « Découvrez ».
- Les fins de paragraphe qui résument ce qui vient d'être dit, et les
  conclusions « En conclusion », « En somme », « Au final ».
- Les séries de trois adjectifs, les phrases toutes de même longueur, les
  listes à puces où chaque point commence par un mot en gras suivi de deux
  points, partout. Varier : certaines listes sans gras, certains passages en
  prose.
- Les mots fourre-tout : « véritable », « incontournable », « allié »,
  « booster », « sublimer », « essentiel » à toutes les sauces, « holistique »,
  « en profondeur » répété, « n'hésitez pas ».
- Les tirets cadratins en série, les points d'exclamation, les émojis.

À la place :

- Des phrases de longueurs variées, parfois très courtes. Une opinion assumée
  quand on en a une (« Nous déconseillons le citron, et voici pourquoi. »).
- Le « nous » de la marque, avec parcimonie et sur du concret : nos choix de
  formule, ce qu'on a testé, ce qu'on refuse d'écrire.
- Des exemples précis plutôt que des généralités (« une tache laissée par un
  bouton sur la joue », pas « les imperfections »).
- Vouvoiement. Typographie française : espace insécable avant `: ; ? !`
  (écrire `&nbsp;`), guillemets « », apostrophe ’.

## Ce qu'on n'écrit jamais (règles légales)

- **Aucune allégation non étayée.** Pas de pourcentage d'efficacité, pas de
  délai de résultat (« en 4 semaines »), pas de « efface », « élimine »,
  « guérit », « traite », « fait disparaître ». Un cosmétique « aide à »,
  « contribue à » ; la peau « paraît ». On peut en revanche expliquer ce
  qu'une source scientifique dit d'un ingrédient en général, en la citant,
  sans le transposer en promesse pour nos produits.
- **Aucun conseil médical.** Mélasma, grossesse, acné sévère, tache qui change
  d'aspect, peau qui réagit : on renvoie vers un médecin, un dermatologue ou
  un pharmacien, en une phrase, sans dramatiser.
- **Pas de niacinamide** dans nos produits (l'INCI fait foi : elle n'y est pas).
- **Pas de dénigrement** d'une marque, et aucune marque concurrente citée.
- **Pas de prix, de livraison ni de promotion** : l'article doit rester juste
  dans deux ans.
- **Aucun fait, chiffre ou étude inventé.** Un fait non vérifié ne s'écrit pas.
  Une source citée doit avoir été ouverte et lue.

## La structure d'un article

1. `<blockquote>` « L'essentiel » : 2 à 3 phrases, la réponse.
2. Une introduction de 2 à 4 phrases, qui reprend la question telle qu'on la
   tape et dit ce que l'article va apporter de plus.
3. Des `<h2>` qui sont les vraies questions (ou des promesses claires). `<h3>`
   au besoin. Jamais de `<h1>`.
4. 1 200 à 1 800 mots. Paragraphes de 1 à 4 phrases.
5. `<h2>Questions fréquentes</h2>` puis `<h3>` question et `<p>` réponse,
   3 à 5 questions.
6. `<h2>Sources</h2>` puis une `<ul>` de 2 à 4 sources sérieuses (organismes
   publics, comité scientifique européen SCCS, base CosIng, sociétés savantes
   de dermatologie, études publiées), chacune avec un lien vérifié.
7. **Les liens internes, 3 à 5 par article, 6 si besoin**, dans le fil du texte.
   Le référencement passe d'abord : on ne retire jamais un lien vers un autre
   article pour rester sous la limite. Liens possibles :
   - `/products/masque-rituel-nila` : Masque Rituel Nila
   - `/products/serum-correcteur-eclat` : Sérum Correcteur & Éclat
   - `/products/la-routine` : la Routine Anti-Taches & Éclat (les deux)
   - `/pages/diagnostic` : le diagnostic de peau gratuit (photo + dix questions)
   - les autres articles : `/blogs/conseils/<handle>` (tableau en bas)

**Les appels à l'action sont posés par le gabarit, pas par le texte** : il
lit les liens `/products/…` de l'article et affiche la fiche du premier soin
cité au milieu de l'article, puis tous les soins cités et l'encart du
diagnostic à la fin. Il suffit donc de citer le bon soin dans le texte, au bon
endroit, avec un lien. Le soin le plus pertinent est lié en premier.

## Le format du fichier

```html
<!--
titre: Le titre affiché (H1), 50 à 70 caractères, contient la requête
handle: le-handle
requetes: requête principale ; requêtes secondaires séparées par des ;
meta_titre: 60 caractères max, finit par « | Irizée »
meta_description: 140 à 158 caractères, avec la requête principale
extrait: 1 à 2 phrases pour la liste des articles (200 caractères max)
etiquettes: deux ou trois parmi Taches, Éclat, Ingrédients, Rituels, Routine
-->
<blockquote><p><strong>L’essentiel&nbsp;:</strong> …</p></blockquote>
<p>Introduction…</p>
<h2>…</h2>
```

Balises permises : `blockquote`, `h2`, `h3`, `p`, `ul`, `ol`, `li`, `strong`,
`em`, `a`, `table`, `thead`, `tbody`, `tr`, `th`, `td`.

## Les produits, en bref (ce qu'on a le droit d'en dire)

**Masque Rituel Nila** (75 ml). Argile blanche (kaolin) et argile verte
(illite), poudre de nila (*Indigofera tinctoria*, feuille), huile d'argan,
huile d'amande douce, beurre de karité, panthénol, allantoïne, eau de rose de
Damas, aloe vera, extrait de réglisse, extrait d'algue verte (*Enteromorpha
compressa*). Aide à raviver l'éclat et à unifier l'apparence du teint,
purifie en douceur sans décaper. Le bleu vient de la plante, aucun colorant
ajouté ; la teinte s'estompe au rinçage et ne marque ni la peau ni les
textiles. Pose 10 à 15 minutes, 1 à 2 fois par semaine, sur peau propre, en
évitant le contour des yeux ; le masque reste souple, il ne tire pas en
séchant. pH 5,0 à 6,0. Sans parfum ajouté. Fabriqué au Maroc. Se conserve
24 mois fermé, 12 mois après ouverture.

**Sérum Correcteur & Éclat** (30 ml). Vitamine C (acide ascorbique),
alpha-arbutine, acide hyaluronique, panthénol, allantoïne, extraits de
réglisse et de thé vert, eau de rose, aloe vera, vitamine E (tocophérol).
Aide à unifier le teint et à estomper l'apparence des taches et des marques,
ravive l'éclat. Texture aqueuse, transparente, sans film gras. Matin et soir,
quelques gouttes sur visage et cou propres, avant la crème. Le matin, toujours
une protection solaire ensuite. pH 5,5 à 6,0. Sans parfum ajouté. Se conserve
24 mois fermé, 12 mois après ouverture, flacon bien refermé, à l'abri de la
lumière.

**La Routine Anti-Taches & Éclat** : les deux soins ensemble. Le masque
prépare la peau une à deux fois par semaine, le sérum s'applique chaque jour.

**Le diagnostic de peau** (`/pages/diagnostic`) : gratuit, une photo et dix
questions, il propose une routine adaptée.

**Nos partis pris, utilisables comme preuves d'honnêteté** : aucun délai ni
pourcentage annoncé tant qu'aucune étude ne le permet ; pas de colorant, le
bleu vient de la plante ; pas de parfum ajouté ; formules fabriquées au Maroc,
d'où vient le nila.

## Les articles et les requêtes réelles visées

Requêtes relevées dans les suggestions Google (France, décembre 2026).

| Handle | Requête principale | Requêtes secondaires réelles | Soin lié en premier |
|---|---|---|---|
| `nila-bleu` | nila bleu c'est quoi | poudre de nila, nila bleu danger, nila bleu vrai ou faux, poudre de nila bienfaits, utilisation, nila bleu origine, poudre de nila cernes | masque |
| `masque-nila-recette` | masque nila visage recette | masque nila bleu recette yaourt, masque nila sans yaourt, masque nila maison, nila visage avant après, masque nila bienfaits | masque |
| `masque-argile-visage` | masque argile visage combien de temps | combien de fois par semaine, temps de pose, argile verte visage, argile blanche bienfaits, argile blanche ou verte, masque argile point noir | masque |
| `taches-brunes-visage` | taches brunes visage causes | taches brunes visage que faire, comment les enlever, naturellement, remède de grand-mère, dermatologue, tache brune soleil | routine |
| `hyperpigmentation-visage` | hyperpigmentation visage | hyperpigmentation que faire, tache pigmentaire visage, peau qui marque facilement, hyperpigmentation post-inflammatoire, teint uniforme | sérum |
| `marques-de-boutons` | marques de boutons que faire | atténuer les marques de boutons, marque de boutons sur le visage, hyperpigmentation post-inflammatoire, durée, traitement naturel | sérum |
| `alpha-arbutine` | alpha arbutine c'est quoi | alpha arbutine bienfaits, danger, grossesse, alpha arbutine et vitamine C, acide tranexamique ou alpha arbutine, alpha arbutine cernes | sérum |
| `serum-vitamine-c` | vitamine c visage bienfaits | sérum vitamine c matin ou soir, acide hyaluronique et vitamine c compatible, ordre, vitamine c visage effet | sérum |
| `teint-terne` | teint terne que faire | teint terne et fatigué, teint terne cause, peau terne sans éclat, teint brouillé | routine |
| `traitement-taches-brunes-visage` | traitement taches brunes visage | laser, azote, peeling, dermatologue, laser ou azote, crème dépigmentante sur ordonnance | routine |
| `creme-serum-anti-taches-brunes` | crème taches brunes visage | sérum taches brunes visage, anti taches brunes efficace, meilleure crème anti taches brunes, crème ou sérum | sérum |
| `taches-de-vieillesse-visage` | taches de vieillesse visage | traitement, lentigo solaire visage, lentigo solaire traitement, laser, crème, tache de vieillesse ou mélanome | sérum |
| `melasma-visage` | mélasma | mélasma traitement, crème, traitement naturel, pharmacie, masque de grossesse, mélasma soleil, mélasma homme | sérum |
| `routine-anti-taches-brunes` | routine anti taches brunes | routine anti taches visage, matin et soir, ordre des soins, crème solaire taches brunes, peau sensible | routine |
| `vitamine-c-et-retinol` | vitamine c et rétinol | ensemble, compatible, mélanger, routine, rétinol soir vitamine c matin, vitamine c ou rétinol, vitamine c et niacinamide, et acide glycolique, sérum avant ou après crème hydratante | sérum |
| `vitamine-c-et-soleil` | vitamine c et soleil | sérum vitamine c et soleil, photosensibilisant, et crème solaire, sans crème solaire, avant soleil, après soleil, coup de soleil, exposition, bronzage | sérum |
| `serum-vitamine-c-type-de-peau` | sérum vitamine c pour quel type de peau | peau sensible, peau grasse, peau mixte, peau acnéique, peau sèche, peau mature, peau noire | sérum |
| `serum-vitamine-c-danger` | sérum vitamine c danger | effets secondaires, donne des boutons, boutons, allergie, oxydé, contour des yeux, grossesse, allaitement | sérum |
| `serum-vitamine-c-taches-brunes` | sérum vitamine c taches brunes | anti taches, pour les taches, la vitamine c enlève les taches brunes, taches acné, taches de rousseur, cernes, avant après, combien de temps | sérum |
| `tache-marron-visage-qui-grossit` | tache marron visage qui grossit | qui gratte, cancer, relief, qui pèle, qui devient rouge, quand s'inquiéter | aucun (article « consultez d'abord ») |
| `tache-de-soleil-visage` | tache de soleil visage | tache marron visage soleil, que faire, après soleil, tache de soleil ou tache de rousseur, ou mélasma, crème, remède naturel, sans soleil | routine |
| `taches-brunes-visage-homme` | tache brune visage homme | tache marron visage homme, cause, homme jeune, anti tache, crème, traitement, après rasage, poil incarné, joue, crâne chauve | sérum |
| `tache-marron-front-joue-levre` | tache brune au dessus de la lèvre | lèvre supérieure, moustache, après épilation, tache marron front, tache brune front, front musulman, tache marron joue, pommette | sérum |
| `camoufler-taches-brunes-maquillage` | camoufler taches brunes visage maquillage | cacher tache brune visage, quelle couleur, correcteur orange, fond de teint couvrant, quel fond de teint, maquillage pour cacher mélasma, anticerne | routine |
| `tache-rouge-apres-bouton` | tache rouge après bouton visage | que faire, marque rouge bouton visage, tache rouge après acné, après avoir percé un bouton | sérum |
| `bouton-perce-que-faire` | bouton percé que faire | comment faire cicatriser un bouton percé, croûte bouton visage, bouton percé infecté, qui saigne | sérum |
| `cicatrice-acne-visage` | cicatrice acné visage | solution, trou acné visage, atrophique, laser | sérum |
| `acide-salicylique-taches-de-boutons` | acide salicylique tache acné | taches brunes, tache visage, tache rouge | sérum |
| `routine-anti-taches-peau-noire` | routine anti tache peau noire | hyperpigmentation peau noire visage, anti tache peau noire efficace, taches brunes peau mate, serum tache brune peau noire, dépigmentant puissant peau noire | sérum |
| `acide-azelaique-taches` | acide azélaïque | taches brunes, avant après, pharmacie, 10, 20, tache rouge, tache acné, tache pigmentaire | sérum |
| `acide-tranexamique-taches` | acide tranexamique taches | sérum, mélasma, peau, peau noire, ou vitamine c, ou acide azélaïque, crème | sérum |
| `gommage-visage-taches-brunes` | gommage visage taches brunes | peeling maison taches brunes, peeling visage taches brunes, gommage anti taches, acide glycolique taches brunes, peeling taches pigmentaires | masque |
| `creme-solaire-teintee-taches` | crème solaire teintée taches | crème solaire teintée mélasma, écran solaire oxyde de fer, crème solaire taches brunes, spf anti taches | sérum |

## Ce que fait le thème pour le référencement

- Titre, description et adresse propres à chaque article (champs « Référencement » de l'admin).
- Un seul `<h1>` (le titre), fil d'Ariane, temps de lecture, date de mise à jour.
- Données structurées : `BlogPosting` (auteur « L'équipe Irizée », éditeur, dates, image),
  `BreadcrumbList`, et `FAQPage` lue dans la section « Questions fréquentes ». Pour
  que la FAQ soit reconnue, garder le format `<h2>Questions fréquentes</h2>` puis
  `<h3>` question / `<p>` réponse, et la faire suivre du `<h2>Sources</h2>`.
- Les listes filtrées par étiquette (`/tagged/…`) sont en `noindex, follow`.
- Le blog vide reste hors index tant qu'il n'a aucun article.

## À faire en dehors du code

- Importer les images de `docs/blog/images/` avec leur texte alternatif (voir plus bas).
- Soumettre le sitemap dans Google Search Console et Bing Webmaster Tools, puis
  demander l'indexation des articles.
- Faire des liens des fiches produit vers les articles (FAQ, section formule) et un
  lien « Conseils » dans le menu.
- Une page « À propos » : qui est derrière Irizée, pourquoi le nila. C'est la page
  que Google et les IA cherchent pour juger la confiance.
- Publier régulièrement (deux articles par mois) et mettre à jour les anciens.
- `routine-anti-taches-brunes` est la page centrale des taches : elle renvoie vers les articles
  qui la prolongent (peau noire, crème solaire teintée, gommage, acides), d'où ses 10
  liens internes. Ailleurs, on reste à 6 au plus.

## Les images des articles

Photos libres de droit, dans `docs/blog/images/` (1600 × 900, déjà recadrées).
Licences Unsplash et Pexels : usage commercial gratuit, sans mention obligatoire.
Aucun visage ni aucune marque visible. À importer comme image de l'article dans
l'admin, avec le texte alternatif ci-dessous.

| Article | Fichier | Source | Texte alternatif |
|---|---|---|---|
| `nila-bleu` | nila-bleu.jpg | [Pexels 15278967](https://www.pexels.com/fr-fr/photo/bleu-poudre-nature-morte-sac-15278967/) | Poudre de pigment bleu indigo, proche du nila brut |
| `masque-nila-recette` | masque-nila-recette.jpg | [Pexels 5927760](https://www.pexels.com/fr-fr/photo/personne-tenant-une-tasse-en-plastique-blanc-avec-de-la-creme-glacee-rose-5927760/) | Mains prélevant un masque maison dans un petit bol en céramique |
| `masque-argile-visage` | masque-argile-visage.jpg | [Pexels 6739219](https://www.pexels.com/fr-fr/photo/forme-atelier-collection-ceramique-6739219/) | Bols d'argile délayée vus du dessus sur une table en bois |
| `taches-brunes-visage` | taches-brunes-visage.jpg | [Pexels 5186958](https://www.pexels.com/fr-fr/photo/sable-texture-sableux-sablonneux-5186958/) | Chapeau de paille posé sur le sable au soleil |
| `hyperpigmentation-visage` | hyperpigmentation-visage.jpg | [Unsplash hjNVMbblw5Q](https://unsplash.com/photos/hjNVMbblw5Q) | Flacon de sérum ambré et pipettes vus du dessus |
| `marques-de-boutons` | marques-de-boutons.jpg | [Pexels 6689397](https://www.pexels.com/fr-fr/photo/texture-blanc-creme-nature-morte-6689397/) | Texture de crème blanche étalée en gros plan |
| `alpha-arbutine` | alpha-arbutine.jpg | [Pexels 35899861](https://www.pexels.com/fr-fr/photo/flacon-compte-gouttes-brun-sur-une-surface-en-verre-35899861/) | Flacon compte-gouttes en verre ambré sur fond clair |
| `serum-vitamine-c` | serum-vitamine-c.jpg | [Unsplash 8ZGgg6rhzxs](https://unsplash.com/photos/8ZGgg6rhzxs) | Deux moitiés d'orange sur fond turquoise, source de vitamine C |
| `teint-terne` | teint-terne.jpg | [Pexels 2104068](https://www.pexels.com/fr-fr/photo/evier-en-ceramique-blanche-2104068/) | Lavabo baigné de la lumière du matin devant une fenêtre |

Les couvertures typographiques (1600 × 1200, police Work Sans, logo, trois fonds
bleu / ciel / gris en alternance, décalés d'un cran toutes les trois couvertures
pour qu'aucune colonne de la page du blog ne soit d'une seule couleur ; la page
affiche le plus récent en premier, c'est dans cet ordre qu'on vérifie le décalage) sont dans
`docs/blog/couvertures/`. Pour en
ajouter une : une ligne dans `couvertures/outil/generer.py`, puis
`python3 docs/blog/couvertures/outil/generer.py` (régénère aussi `_planche.jpg`).

Des photos maison (produit en situation, textures du sérum et du masque) pourront
les remplacer plus tard ; garder alors le même texte alternatif ou l'adapter.
