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
7. **Les liens internes, 3 à 5 par article**, dans le fil du texte :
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
| `taches-brunes-visage` | taches brunes visage causes | taches brunes visage que faire, comment les enlever, naturellement, remède de grand-mère, dermatologue, taches pigmentaires visage, tache brune soleil | routine |
| `taches-peau-noire-mate` | hyperpigmentation peau noire | taches brunes visage peau noire, tache brune visage peau mate, teint uniforme peau noire, tache pigmentaire visage peau noire | sérum |
| `marques-de-boutons` | marques de boutons que faire | atténuer les marques de boutons, marque de boutons sur le visage, hyperpigmentation post-inflammatoire, durée, traitement naturel | sérum |
| `alpha-arbutine` | alpha arbutine c'est quoi | alpha arbutine bienfaits, danger, grossesse, alpha arbutine et vitamine C, acide tranexamique ou alpha arbutine, alpha arbutine cernes | sérum |
| `serum-vitamine-c` | vitamine c visage bienfaits | sérum vitamine c matin ou soir, acide hyaluronique et vitamine c compatible, ordre, vitamine c visage effet | sérum |
| `teint-terne` | teint terne que faire | teint terne et fatigué, teint terne cause, peau terne sans éclat, teint brouillé | routine |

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

- Une image par article (format 16:9 ou 4:3, 1600 px de large, texte alternatif rempli).
- Soumettre le sitemap dans Google Search Console et Bing Webmaster Tools, puis
  demander l'indexation des articles.
- Faire des liens des fiches produit vers les articles (FAQ, section formule) et un
  lien « Conseils » dans le menu.
- Une page « À propos » : qui est derrière Irizée, pourquoi le nila. C'est la page
  que Google et les IA cherchent pour juger la confiance.
- Publier régulièrement (deux articles par mois) et mettre à jour les anciens.

## Les images des articles

En attendant des photos dédiées, chaque article reprend une photo produit déjà
dans Shopify (Contenu, puis Fichiers), jamais la première photo d'une fiche, et
jamais deux fois la même.

| Article | Fichier Shopify | Texte alternatif |
|---|---|---|
| `nila-bleu` | irizee-masque-rituel-nila-tube-touche-masque-bleu.jpg | Touche de masque bleu au nila à côté de son tube |
| `masque-nila-recette` | irizee-masque-rituel-nila-tube-couche-noisette-masque.jpg | Noisette de masque au nila, texture crémeuse bleue |
| `masque-argile-visage` | irizee-masque-rituel-nila-couche-front-joue.jpg | Masque à l'argile et au nila posé sur le front et la joue |
| `taches-brunes-visage` | irizee-serum-correcteur-eclat-flacon-deux-mains-ciel-bleu.jpg | Femme en lunettes de soleil tenant le Sérum Correcteur & Éclat |
| `taches-peau-noire-mate` | irizee-serum-correcteur-eclat-flacon-joue-fond-bleu.jpg | Femme à la peau mate tenant le sérum contre sa joue |
| `marques-de-boutons` | irizee-serum-correcteur-eclat-application-joue.jpg | Application du sérum à la pipette sur la joue |
| `alpha-arbutine` | irizee-serum-correcteur-eclat-flacon-main-pipette.jpg | Flacon de sérum à l'alpha-arbutine et sa pipette en main |
| `serum-vitamine-c` | irizee-serum-correcteur-eclat-flacon-pipette-flaque.jpg | Sérum à la vitamine C, flacon et goutte de texture transparente |
| `teint-terne` | irizee-masque-rituel-nila-etale-pommette.jpg | Masque au nila étalé sur la pommette pour raviver l'éclat |

### Les photos à prévoir pour remplacer ces images

Une photo par article, au format 16:9 (1600 × 900 px), sans texte incrusté :

- **nila-bleu** : la poudre de nila brute dans un bol, à côté d'un bloc d'indigo.
- **masque-nila-recette** : les ingrédients de la recette (bol, cuillère, yaourt, nila) vus de dessus.
- **masque-argile-visage** : deux petits bols d'argile blanche et d'argile verte, le tube du masque.
- **taches-brunes-visage** : une protection solaire et le sérum, à la lumière du jour.
- **taches-peau-noire-mate** : une modèle à la peau foncée appliquant le sérum. Aucune photo
  actuelle ne montre une peau noire : c'est la plus importante à faire.
- **marques-de-boutons** : un gros plan de peau réelle, sans retouche, avec le sérum.
- **alpha-arbutine** et **serum-vitamine-c** : la texture du sérum en gros plan, lumière naturelle.
- **teint-terne** : un visage au réveil, lumière de fenêtre, la Routine posée à côté.

Pas d'image générée par IA : elles se repèrent, et sur un sujet de peau elles
trompent la lectrice sur le résultat.
