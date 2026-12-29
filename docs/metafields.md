# Metafields et metaobjets — marche à suivre

Les clés ci-dessous sont lues telles quelles par les sections `iz-*`.
**Une clé mal orthographiée = un champ qui ne s'affichera jamais**, sans message
d'erreur. Recopie-les exactement, en minuscules et sans accent.

Espace de noms partout : `custom`

---

## Étape 1 — Les champs simples

> **Déjà créé dans l'admin le 24/10/2026.** Les sept définitions existent,
> clés vérifiées une à une. Les noms affichés sont sans accent (« Benefices »,
> « Inci ») parce que Shopify fabrique la clé à partir du nom : tu peux les
> renommer, la clé ne bougera plus.


Les plus rentables : ils remplissent le haut de la fiche, là où se joue la
décision d'achat. Commence par eux.

**Où** : Paramètres → Données personnalisées → **Produits** → Ajouter une
définition.

| Nom à afficher | Clé | Type |
|---|---|---|
| Format | `format` | Texte · Une ligne |
| Promesse | `promesse` | Texte · Une ligne |
| Bénéfices | `benefices` | Texte · Une ligne · **cocher « Liste de valeurs »** |
| Liste INCI | `inci` | Texte · Multiligne |
| Titre de la texture | `texture_titre` | Texte · Une ligne |
| Texte de la texture | `texture_texte` | **Texte enrichi** |
| Image de la texture | `texture_image` | Fichier · Image |

> **Attention à `benefices`** : c'est un texte *une ligne* avec l'option
> « liste » activée, pas un multiligne. Sans la liste, la section n'affichera
> rien.
>
> **Et à `texture_texte`** : en texte enrichi, tes paragraphes s'afficheront
> correctement. En multiligne, tout sera collé en un bloc.

Une fois créés, va dans chaque produit → section **Metafields** en bas de page,
et remplis-les avec le contenu de `contenu-fiches-produit.md`.

**À ce stade, la fiche est déjà vendeuse** : sur-titre, promesse, bénéfices,
composition et section texture s'affichent.

---

## Étape 2 — Les metaobjets

> **Déjà créé dans l'admin le 24/10/2026** : les trois définitions de
> metaobjets (`etape_rituel`, `actif`, `question_faq`) et les trois champs
> produit qui les référencent (`etapes`, `actifs`, `faq`), tous en liste.
> Il ne reste qu'à créer les entrées et à les rattacher aux produits.


Trois types à créer, pour le rituel, les actifs et la FAQ.

**Où** : Paramètres → Données personnalisées → **Metaobjets** → Ajouter une
définition.

### `etape_rituel`

| Champ | Clé | Type |
|---|---|---|
| Titre | `titre` | Texte · Une ligne |
| Description | `description` | Texte · Multiligne |
| Image | `image` | Fichier · Image |

### `actif`

| Champ | Clé | Type |
|---|---|---|
| Nom | `nom` | Texte · Une ligne |
| Description | `description` | Texte · Multiligne |

### `question_faq`

| Champ | Clé | Type |
|---|---|---|
| Question | `question` | Texte · Une ligne |
| Réponse | `reponse` | **Texte enrichi** |

Puis, de retour dans **Produits**, trois définitions de plus :

| Nom à afficher | Clé | Type |
|---|---|---|
| Étapes du rituel | `etapes` | Référence à un metaobjet · `etape_rituel` · **liste** |
| Actifs | `actifs` | Référence à un metaobjet · `actif` · **liste** |
| FAQ | `faq` | Référence à un metaobjet · `question_faq` · **liste** |

> Crée d'abord les **définitions de metaobjets**, puis les champs produit qui
> les référencent — l'inverse n'est pas possible.

---

## Étape 3 — Plus tard

Rien ne presse : ces sections resteront simplement masquées.

### Le choix du format

> **Les quatre champs ci-dessous sont créés** (24/10/2026) et remplis
> (26/10/2026). Le Masque et le Sérum pointent tous les deux vers
> « La Routine », qui porte son propre libellé et son sous-titre. Tant que
> `offres` est vide sur une fiche, le bloc ne rend rien.


Sur **Produits** :

| Nom à afficher | Clé | Type |
|---|---|---|
| Offres | `offres` | Référence à un produit · **liste** |
| Libellé d'offre | `offre_libelle` | Texte · Une ligne |
| Sous-titre d'offre | `offre_sous_titre` | Texte · Une ligne |
| Badge d'offre | `offre_badge` | Texte · Une ligne |

`offres` se remplit sur **chaque** produit : sur le Masque comme sur le Sérum,
tu listes La Routine. Les trois autres se remplissent sur le produit **cible**,
c'est lui qui porte son propre libellé.

### Produits complémentaires

| Nom à afficher | Clé | Type |
|---|---|---|
| Produits complémentaires | `complementaires` | Référence à un produit · **liste** |

### Vidéos créateurs

Metaobjet `video_ugc` :

| Champ | Clé | Type |
|---|---|---|
| Vidéo | `video` | Fichier · Vidéo |
| Pseudo | `pseudo` | Texte · Une ligne |
| Accroche | `accroche` | Texte · Une ligne |

Puis sur Produits : `videos_ugc`, référence metaobjet `video_ugc`, **liste**.

### Résultats chiffrés — seulement avec une vraie étude

Metaobjet `resultat` :

| Champ | Clé | Type |
|---|---|---|
| Chiffre | `chiffre` | Texte · Une ligne |
| Libellé | `libelle` | Texte · Une ligne |

Puis sur Produits :

| Nom à afficher | Clé | Type |
|---|---|---|
| Résultats | `resultats` | Référence metaobjet · `resultat` · **liste** |
| Source des résultats | `resultats_source` | Texte · Multiligne |

> **Sans `resultats_source`, la section ne s'affichera pas**, même avec des
> chiffres. C'est délibéré : un pourcentage sans source est une allégation non
> étayée.

---

## Étape 4 — Preuves scientifiques

La section « Preuves scientifiques » d'une fiche ne montre que les actifs
**de ce produit** qui portent une preuve. Les champs se remplissent donc sur
chaque actif, une seule fois : un actif partagé par deux produits apporte sa
preuve aux deux fiches.

### Sur le metaobjet `actif` — six champs à ajouter

**Où** : Paramètres → Données personnalisées → Metaobjets → `actif` → Ajouter
un champ.

| Champ | Clé | Type | Rôle |
|---|---|---|---|
| Preuve — bienfaits | `preuve_bienfaits` | Texte · Une ligne · **liste** | Ce que l'étude mesure, en gros dans le bloc. Deux lignes, trois au plus. |
| Preuve — source | `preuve_source` | Texte · Une ligne | La revue et l'année. |
| Preuve — lien | `preuve_lien` | URL | La page de l'étude. Facultatif. |
| Preuve — type | `preuve_type` | Texte · Une ligne | « Essai clinique » ou « En laboratoire ». Facultatif. |
| Preuve — conditions | `preuve_conditions` | Texte · Multiligne | Une phrase : avec quoi, combien de temps, sur qui. Facultatif. |
| Preuve — nom court | `preuve_nom` | Texte · Une ligne | Seulement si la preuve ne couvre qu'une partie de l'actif (« Huile d'argan » pour « Huile d'argan et beurre de karité »). |

> **Un actif n'apparaît dans le bloc que s'il a au moins un bienfait ET une
> source.** Sans source, rien ne sort : même règle que les résultats
> chiffrés.

Pour retirer une preuve, il suffit de vider `preuve_bienfaits` : l'actif
retourne dans les cartes « Formule ».

### Sur Produits — un champ

| Nom à afficher | Clé | Type |
|---|---|---|
| Photo des preuves | `preuves_image` | Fichier · Image |

Sans ce champ, le bloc prend la photo principale du produit. Mieux vaut une
photo du produit seul sur fond clair : les noms des actifs sont posés dessus.

### Ce que chaque fiche affiche

- Tous les actifs du produit ont une preuve : le bloc seul, avec le bouton
  d'achat. Les cartes « Formule » disparaissent.
- Une partie seulement : le bloc, puis les cartes « Formule » pour les
  actifs restants, avec le bouton.
- Aucune preuve : rien ne change, la fiche garde ses cartes « Formule ».
- La Routine n'a pas d'actifs à elle : elle reprend les preuves du Masque
  et du Sérum (réglages « Packs » de la section).

Les textes à saisir sont dans `contenu-fiches-produit.md`, section « Preuves
scientifiques ».

---

## Étape 5 — Ingrédients expliqués

Sous le bloc des preuves, une rangée de cartes : le nom d'un ingrédient,
« C'est quoi », « À quoi ça sert ». Les ingrédients sont un champ à part des
actifs : un actif porte une preuve et regroupe parfois deux ingrédients
(« Argile blanche et argile verte »), une carte n'en explique qu'un.

### Un metaobjet `ingredient`

Créé dans la boutique le 29/12/2026, sous le nom « Ingredient » (type
`ingredient`), accès Storefront activé. Pour le retrouver : Paramètres →
Champs méta et métaobjets → Ingredient ; les entrées sont dans Contenu →
Métaobjets.

| Champ dans l'admin | Clé | Type | Sur la fiche |
|---|---|---|---|
| Nom | `nom` | Texte · Une ligne | Le titre de la carte |
| Definition | `definition` | Texte · Multiligne | « C'est quoi » |
| Role | `role` | Texte · Multiligne | « À quoi ça sert » |

Une entrée au statut « Brouillon » n'arrive pas jusqu'au thème : sa carte
manque sans message d'erreur.

### Sur les produits — un champ

| Nom dans l'admin | Clé | Type |
|---|---|---|
| Ingredients | `custom.ingredients` | Métaobjet · Ingredient · **liste** |

Créé et épinglé le 29/12/2026. L'ordre des entrées dans le champ est
l'ordre des cartes.

### Ce que chaque fiche affiche

- Le champ est rempli : les cartes, dans l'ordre de la liste, puis le
  bouton d'achat. Le bouton du bloc des preuves s'efface. Cinq cartes
  tiennent sur une rangée ; au-delà, une seconde rangée.
- Le champ est vide : rien ne change, la fiche garde le bloc des preuves et
  son bouton.
- Une carte sans aucun des deux textes ne s'affiche pas.
- Pas de lien vers la liste complète par défaut (retiré le 29/12/2026 à la
  demande). Le réglage « Lien vers la liste complète » de la section le
  remet : rempli, il ouvre l'accordéon
  alimenté par `inci`. Sans `inci` sur le produit, pas de lien.
- La Routine n'a pas d'ingrédients à elle : elle reprend ceux du masque et
  du sérum, avec un onglet par soin (le titre du produit) et cinq cartes à
  la fois. Rien à saisir sur la Routine. L'ordre des onglets est celui du
  réglage « Reprendre les actifs de » de la section « Fiche — formule » de
  son modèle. Si un seul des deux soins a des ingrédients, pas d'onglet,
  une rangée simple ; si aucun n'en a, pas de cartes.

Les textes à saisir sont dans `contenu-fiches-produit.md`, section
« Ingrédients expliqués ».

---

## Vérifier que ça marche

Après l'étape 1, ouvre la fiche du Masque sur la préprod. Tu dois voir
apparaître le sur-titre, la promesse, les bénéfices cochés, l'accordéon
composition et la section texture.

Si un élément manque, c'est presque toujours la clé : un accent, une
majuscule, un `s` oublié. Shopify ne signale rien, il renvoie simplement du
vide.

Dis-le-moi et je vérifie — je peux lire ce que le thème reçoit réellement.
