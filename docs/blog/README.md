# Le journal d'Irizée : blog et référencement

Le blog vit à l'adresse `/blogs/journal`. Il sert à faire venir sur le site
des personnes qui cherchent une réponse sur Google (taches, éclat, nila,
argile…), puis à les amener vers le diagnostic ou vers un soin.

Chaque article est rédigé ici, dans `docs/blog/articles/<handle>.html`, puis
collé dans l'admin Shopify (Contenu, puis Articles de blog). Le fichier fait foi :
on corrige ici, puis on recolle.

## Les règles de rédaction

### Ce qu'on n'écrit jamais

- **Aucune allégation non étayée.** Pas de pourcentage, pas de délai de
  résultat (« en 4 semaines »), pas de « efface », « élimine », « guérit »,
  « traite ». Un cosmétique « aide à », « contribue à » ; la peau « paraît ».
- **Aucun conseil médical.** Mélasma, acné sévère, grain de beauté qui change :
  on renvoie vers un dermatologue, en une phrase, sans dramatiser.
- **Pas de niacinamide.** Elle n'est pas dans la formule du Sérum (l'INCI fait foi).
- **Pas de dénigrement** d'une marque ou d'un ingrédient concurrent.
- **Pas de livraison, de prix ou de promotion** dans le texte : ces
  informations changent, l'article doit rester juste dans deux ans.
- Pas de chiffre scientifique inventé. Si un fait n'est pas sûr, on ne l'écrit pas.

### Le ton

- Vouvoiement. Phrases courtes, concrètes, sans jargon gratuit.
- Le registre des fiches produit : calme, précis, honnête. On explique le
  pourquoi, comme une amie qui s'y connaît, pas comme une publicité.
- Pas d'émojis, pas de points d'exclamation en série, pas de « Découvrez ».
- Typographie française : espace insécable avant `: ; ? !` (écrire `&nbsp;`),
  guillemets « », apostrophe typographique ’.

### La structure d'un article

1. Une introduction de 2 à 4 phrases qui reprend la question telle qu'on la
   tape dans Google, et y répond tout de suite en une phrase.
2. Des intertitres `<h2>` qui sont eux-mêmes des questions ou des promesses
   claires (Google les lit). `<h3>` au besoin. Jamais de `<h1>` : le titre de
   l'article en est un.
3. 900 à 1 400 mots. Des paragraphes de 2 à 4 phrases. Listes quand c'est une
   vraie liste.
4. Une section « En bref » ou un tableau quand ça aide à comparer.
5. Une FAQ finale de 3 à 4 questions (`<h2>Questions fréquentes</h2>` puis
   `<h3>` question + `<p>` réponse).
6. Les liens internes, **2 à 4 par article**, dans le fil du texte, jamais
   en bloc publicitaire :
   - `/products/masque-rituel-nila` : Masque Rituel Nila
   - `/products/serum-correcteur-eclat` : Sérum Correcteur & Éclat
   - `/products/la-routine` : la Routine Anti-Taches & Éclat (les deux)
   - `/pages/diagnostic` : le diagnostic de peau gratuit (photo + dix questions)
   - les autres articles du journal : `/blogs/journal/<handle>`
7. Pas d'appel à l'action final : le gabarit en ajoute un.

### Le format du fichier

Un commentaire HTML en tête avec les métadonnées, puis le corps HTML de
l'article (seulement `h2`, `h3`, `p`, `ul`, `ol`, `li`, `strong`, `em`, `a`,
`table`, `thead`, `tbody`, `tr`, `th`, `td`) :

```html
<!--
titre: Le titre affiché (H1), 50 à 70 caractères
handle: le-handle-en-minuscules
mot_cle: le mot-clé principal visé
meta_titre: Titre pour Google, 60 caractères max, finit par « | Irizée »
meta_description: 140 à 158 caractères, avec le mot-clé
extrait: 1 à 2 phrases pour la liste des articles (200 caractères max)
etiquettes: deux ou trois parmi Taches, Éclat, Ingrédients, Rituels, Routine
-->
<p>Introduction…</p>
<h2>…</h2>
```

## Les produits, en bref (ce qu'on a le droit d'en dire)

**Masque Rituel Nila** (75 ml). Argile blanche (kaolin) et argile verte
(illite), poudre de nila (*Indigofera tinctoria*, indigo naturel des rituels
de hammam marocains), huile d'argan, beurre de karité, panthénol, eau de rose
de Damas, aloe vera, réglisse. Aide à raviver l'éclat et à unifier
l'apparence du teint, purifie en douceur sans décaper. Le bleu vient de la
plante, aucun colorant ajouté ; la teinte s'estompe au rinçage et ne tache
pas. Pose 10 à 15 minutes, 1 à 2 fois par semaine, sur peau propre, en
évitant le contour des yeux. pH 5,0 à 6,0. Sans parfum ajouté. Fabriqué au Maroc.

**Sérum Correcteur & Éclat** (30 ml). Vitamine C (acide ascorbique),
alpha-arbutine, acide hyaluronique, panthénol, extraits de réglisse et de thé
vert, eau de rose, aloe vera. Aide à unifier le teint, à estomper
l'apparence des taches et des marques, ravive l'éclat. Texture aqueuse,
légère, sans film gras. Matin et soir, quelques gouttes sur visage et cou
propres, avant la crème. Le matin, toujours une protection solaire ensuite.
pH 5,5 à 6,0. Sans parfum ajouté.

**La Routine Anti-Taches & Éclat** : les deux soins ensemble. Le masque
prépare la peau une à deux fois par semaine, le sérum s'applique chaque jour.

**Le diagnostic de peau** (`/pages/diagnostic`) : gratuit, une photo et dix
questions, il propose une routine adaptée.

## Les articles

| Handle | Mot-clé principal | Intention |
|---|---|---|
| `poudre-de-nila-visage` | poudre de nila visage | découvrir l'ingrédient signature |
| `rituel-hammam-marocain-visage` | rituel beauté marocain visage | rituel, culture, masque |
| `argile-blanche-ou-argile-verte` | argile blanche ou verte visage | choisir un masque |
| `vitamine-c-alpha-arbutine` | vitamine c et alpha arbutine | comprendre le sérum |
| `serum-vitamine-c-matin-ou-soir` | sérum vitamine c matin ou soir | bien l'utiliser |
| `taches-brunes-visage-routine` | taches brunes visage routine | problème, la Routine |
