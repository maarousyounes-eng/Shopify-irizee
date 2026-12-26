"""Génère les couvertures typographiques du blog (1600 x 1200).
Usage : python3 docs/blog/couvertures/outil/generer.py
Ajouter une ligne à A pour chaque nouvel article ; les couleurs tournent bleu, ciel, gris,
en décalant d'un cran toutes les trois couvertures : sur la page du blog (trois colonnes),
aucune colonne ne se retrouve ainsi d'une seule couleur. La page affiche le plus récent en
premier : vérifier le décalage dans cet ordre, rangée par rangée."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
ICI = Path(__file__).parent
OUT = ICI.parent
F = str(ICI / "WorkSans.ttf")
def font(size, w):
    f = ImageFont.truetype(F, size); f.set_variation_by_name(w); return f
P = {"bleu": ("#214975", "#FFFFFF", "#AFC3DA", "irizee-logo-white.png"),
     "ciel": ("#EAF0F5", "#214975", "#5B7896", "irizee-logo.png"),
     "gris": ("#F0EFF2", "#1A1A1A", "#6B6B6B", "irizee-logo.png")}
A = [("nila-bleu", "Ingrédient", ["Nila", "bleu"], "bleu"),
     ("masque-nila-recette", "Recette", ["Masque", "au nila"], "ciel"),
     ("masque-argile-visage", "Gestes", ["Masque", "à l’argile"], "gris"),
     ("taches-brunes-visage", "Taches", ["Taches", "brunes"], "bleu"),
     ("hyperpigmentation-visage", "Taches", ["Hyperpig-", "mentation"], "ciel"),
     ("marques-de-boutons", "Taches", ["Marques", "de boutons"], "gris"),
     ("alpha-arbutine", "Ingrédient", ["Alpha-", "arbutine"], "bleu"),
     ("serum-vitamine-c", "Ingrédient", ["Vitamine C"], "ciel"),
     ("teint-terne", "Éclat", ["Teint", "terne"], "gris"),
     ("traitement-taches-brunes-visage", "Taches", ["Laser, azote", "ou soins ?"], "bleu"),
     ("creme-serum-anti-taches-brunes", "Ingrédients", ["Crème", "ou sérum ?"], "ciel"),
     ("taches-de-vieillesse-visage", "Taches", ["Taches de", "vieillesse"], "gris"),
     ("melasma-visage", "Taches", ["Mélasma"], "bleu"),
     ("routine-anti-taches-brunes", "Routine", ["Routine", "anti-taches"], "ciel"),
     ("vitamine-c-et-retinol", "Ingrédients", ["Vitamine C", "et rétinol"], "gris"),
     ("vitamine-c-et-soleil", "Ingrédient", ["Vitamine C", "et soleil"], "ciel"),
     ("serum-vitamine-c-type-de-peau", "Ingrédient", ["Vitamine C :", "quelle peau ?"], "gris"),
     ("serum-vitamine-c-danger", "Ingrédient", ["Vitamine C :", "un danger ?"], "bleu"),
     ("serum-vitamine-c-taches-brunes", "Taches", ["Vitamine C", "et taches"], "gris"),
     ("tache-marron-visage-qui-grossit", "Taches", ["Une tache", "qui change"], "bleu"),
     ("tache-de-soleil-visage", "Taches", ["Taches", "de soleil"], "ciel"),
     ("taches-brunes-visage-homme", "Taches", ["Taches brunes", "chez l’homme"], "bleu"),
     ("tache-marron-front-joue-levre", "Taches", ["Front, joue", "ou lèvre ?"], "ciel"),
     ("camoufler-taches-brunes-maquillage", "Gestes", ["Camoufler", "une tache"], "gris"),
     ("tache-rouge-apres-bouton", "Taches", ["Tache rouge", "après bouton"], "bleu"),
     ("bouton-perce-que-faire", "Gestes", ["Bouton", "percé"], "gris"),
     ("cicatrice-acne-visage", "Acné", ["Cicatrices", "d’acné"], "ciel"),
     ("acide-salicylique-taches-de-boutons", "Ingrédient", ["Acide", "salicylique"], "bleu"),
     ("creme-solaire-teintee-taches", "Soleil", ["Solaire", "teintée"], "ciel"),
     ("gommage-visage-taches-brunes", "Gestes", ["Gommage", "et taches"], "gris"),
     ("acide-tranexamique-taches", "Ingrédient", ["Acide", "tranexamique"], "ciel"),
     ("acide-azelaique-taches", "Ingrédient", ["Acide", "azélaïque"], "gris"),
     ("routine-anti-taches-peau-noire", "Routine", ["Peau noire", "ou mate"], "bleu")]
W, H = 1600, 1200; M = 110
def couverture(h, lab, lines, p):
    bg, fg, sub, logo = P[p]
    im = Image.new("RGB", (W, H), bg); d = ImageDraw.Draw(im)
    fl = font(46, b"SemiBold"); x = M
    for ch in lab.upper():
        d.text((x, M), ch, font=fl, fill=sub); x += d.textlength(ch, font=fl) + 8
    size = 230; fb = font(size, b"ExtraBold")
    while max(d.textlength(l, font=fb) for l in lines) > W - 2 * M:
        size -= 8; fb = font(size, b"ExtraBold")
    lh = int(size * 1.0); y = H - M - lh * len(lines) + int(size * 0.08)
    for l in lines:
        d.text((M - int(size * 0.04), y), l, font=fb, fill=fg); y += lh
    lg = Image.open(ICI / logo).convert("RGBA"); r = 190 / lg.width
    lg = lg.resize((190, int(lg.height * r))); im.paste(lg, (W - M - lg.width, M - 4), lg)
    im.save(OUT / f"couverture-{h}.jpg", quality=88)
for a in A[9:]:  # les neuf premières existent déjà
    couverture(*a)
n = len(A); cols = 3; rows = (n + cols - 1) // cols
sheet = Image.new("RGB", (cols * 410 + 30, rows * 310 + 10), "white")
for i, (h, *_) in enumerate(A):
    t = Image.open(OUT / f"couverture-{h}.jpg").resize((400, 300))
    sheet.paste(t, (10 + (i % cols) * 410, 10 + (i // cols) * 310))
sheet.save(OUT / "_planche.jpg", quality=85)
