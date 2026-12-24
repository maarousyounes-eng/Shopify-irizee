/*
  Conversation de l'assistant. Chargé par sections/iz-assistant.liquid à la
  première ouverture du panneau, jamais avant.

  La conversation reste dans l'onglet (sessionStorage) : elle suit le visiteur
  d'une page à l'autre et disparaît quand il ferme l'onglet. Rien n'est gardé
  ailleurs, ni dans le navigateur ni côté service.

  Les réponses s'affichent en texte : aucun HTML venu du service n'est
  interprété. Seuls les liens internes écrits [texte](/chemin) deviennent
  cliquables, et une ligne [[carte:identifiant:mode]] devient la carte du
  soin, dont le contenu est rendu par le thème.
*/
(function () {
  var racine = document.querySelector('[data-iz-assistant]');
  if (!racine || window.izAssistantFil) return;

  var corps = racine.querySelector('[data-iza-corps]');
  var accueil = racine.querySelector('[data-iza-accueil]');
  var fil = racine.querySelector('[data-iza-fil]');
  var champ = racine.querySelector('[data-iza-champ]');
  var bouton = racine.querySelector('[data-iza-envoi]');
  var puces = racine.querySelector('[data-iza-puces]');
  var sur = racine.querySelector('[data-iza-sur]');

  var CLE = 'iza-fil';
  var MAX_QUESTION = 600;
  /* Le service accepte 21 messages : au-delà, on n'envoie que les derniers,
     en commençant toujours par une question du visiteur. */
  var MAX_ENVOYES = 21;

  var messages = [];
  var occupe = false;

  try {
    var garde = JSON.parse(sessionStorage.getItem(CLE) || '[]');
    if (Array.isArray(garde)) {
      messages = garde.filter(function (m) {
        return m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string';
      });
    }
  } catch (e) {}

  function garder() {
    try { sessionStorage.setItem(CLE, JSON.stringify(messages.slice(-40))); } catch (e) {}
  }

  function descendre() { corps.scrollTop = corps.scrollHeight; }

  /* Texte → nœuds. Un lien n'est créé que pour un chemin interne simple. */
  var LIEN = /\[([^\]\n]{1,80})\]\((\/[A-Za-z0-9\-_\/]{0,150})\)/g;
  function ecrire(el, texte) {
    el.textContent = '';
    var dernier = 0;
    var m;
    LIEN.lastIndex = 0;
    while ((m = LIEN.exec(texte))) {
      if (m.index > dernier) el.appendChild(document.createTextNode(texte.slice(dernier, m.index)));
      var a = document.createElement('a');
      a.href = m[2];
      a.textContent = m[1];
      el.appendChild(a);
      dernier = m.index + m[0].length;
    }
    if (dernier < texte.length) el.appendChild(document.createTextNode(texte.slice(dernier)));
  }

  function bulle(role, texte) {
    var p = document.createElement('p');
    p.className = 'iza__msg iza__msg--' + (role === 'user' ? 'client' : 'ia');
    if (texte) ecrire(p, texte);
    fil.appendChild(p);
    return p;
  }

  /* ---------- Cartes produit ---------- */
  /* Quand il conseille un soin, le service termine sa réponse par une ligne
     [[carte:identifiant:mode]]. Elle n'est jamais affichée : elle devient une
     carte dont la photo, le prix et la disponibilité viennent du thème
     (section iz-assistant-carte), pas du texte de la réponse. */
  var CARTE = /\[\[carte:([a-z0-9][a-z0-9-]{0,80}):(decouvrir|acheter)\]\]/g;
  var MAX_CARTES = 2;

  function decouper(brut) {
    var cartes = [];
    var m;
    CARTE.lastIndex = 0;
    while ((m = CARTE.exec(brut))) {
      var deja = cartes.some(function (c) { return c.id === m[1]; });
      if (!deja && cartes.length < MAX_CARTES) cartes.push({ id: m[1], mode: m[2] });
    }
    var texte = brut.replace(CARTE, '');
    /* Pendant l'arrivée de la réponse, la ligne peut être à moitié écrite. */
    var reste = texte.indexOf('[[');
    if (reste !== -1) texte = texte.slice(0, reste);
    return { texte: texte.replace(/\s+$/, ''), cartes: cartes };
  }

  var modeles = {};
  function modele(id) {
    if (!modeles[id]) {
      modeles[id] = fetch('/products/' + id + '?section_id=iz-assistant-carte', { headers: { Accept: 'text/html' } })
        .then(function (r) { return r.ok ? r.text() : ''; })
        .then(function (html) {
          if (!html) return null;
          var doc = new DOMParser().parseFromString(html, 'text/html');
          return doc.querySelector('[data-iza-carte]');
        })
        .catch(function () { return null; });
    }
    return modeles[id].then(function (el) { return el ? document.importNode(el, true) : null; });
  }

  function ouvrirPanier(sections) {
    if (!window.izTiroir) { window.location.href = '/cart'; return; }
    if (window.izAssistant) window.izAssistant.fermer();
    window.izTiroir.ouvrir(sections);
  }

  function boutonCarte(classe, libelle) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = classe;
    b.textContent = libelle;
    return b;
  }

  function lienCarte(classe, libelle, chemin) {
    var a = document.createElement('a');
    a.className = classe;
    a.href = chemin;
    a.textContent = libelle;
    return a;
  }

  function ajoutee(carte) {
    carte.querySelectorAll('.iza-carte__btn, .iza-carte__lien, .iza-carte__etat').forEach(function (e) { e.remove(); });
    var etat = document.createElement('p');
    etat.className = 'iza-carte__etat iza-carte__etat--ok';
    etat.setAttribute('role', 'status');
    etat.textContent = '✓ ' + racine.dataset.carteAjoute;
    carte.appendChild(etat);
    var voir = boutonCarte('iza-carte__btn', racine.dataset.cartePanier);
    voir.addEventListener('click', function () { ouvrirPanier(); });
    carte.appendChild(voir);
  }

  function ajouter(carte, btn) {
    btn.disabled = true;
    carte.querySelectorAll('.iza-carte__etat').forEach(function (e) { e.remove(); });
    fetch('/cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        id: parseInt(carte.dataset.variante, 10),
        quantity: 1,
        sections: 'iz-tiroir-panier',
        sections_url: window.location.pathname,
      }),
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (!res.ok) throw new Error('ajout');
        ajoutee(carte);
        ouvrirPanier(res.d.sections);
      })
      .catch(function () {
        btn.disabled = false;
        var etat = document.createElement('p');
        etat.className = 'iza-carte__etat';
        etat.setAttribute('role', 'status');
        etat.textContent = racine.dataset.carteErreur;
        carte.appendChild(etat);
      });
  }

  function garnir(carte, mode, mini) {
    var chemin = carte.dataset.chemin;
    var ici = window.location.pathname.replace(/\/$/, '') === chemin;
    var disponible = carte.hasAttribute('data-disponible');
    /* Sur la fiche du soin, « En savoir plus » ne mènerait nulle part. */
    if (ici) mode = 'acheter';
    if (!disponible) mode = 'decouvrir';
    if (mini) carte.classList.add('iza-carte--mini');

    if (mode === 'acheter') {
      var libelle = carte.dataset.libelleAchat || racine.dataset.carteAcheter;
      var btn = boutonCarte('iza-carte__btn', libelle + ' · ' + carte.dataset.prix);
      btn.addEventListener('click', function () { ajouter(carte, btn); });
      carte.appendChild(btn);
      if (!ici) carte.appendChild(lienCarte('iza-carte__lien', racine.dataset.carteFiche, chemin));
    } else if (!ici) {
      carte.appendChild(lienCarte('iza-carte__btn' + (mini ? ' iza-carte__btn--clair' : ''), racine.dataset.carteVoir, chemin));
    }
  }

  /* Les cartes se posent juste après la bulle, dans l'ordre demandé. */
  function poserCartes(apres, cartes) {
    if (!cartes.length) return;
    var mini = cartes.length > 1;
    Promise.all(cartes.map(function (c) { return modele(c.id); })).then(function (elements) {
      var repere = apres;
      elements.forEach(function (el, i) {
        if (!el || !repere.parentNode) return;
        garnir(el, cartes[i].mode, mini);
        repere.parentNode.insertBefore(el, repere.nextSibling);
        repere = el;
      });
      descendre();
    });
  }

  function repondre(el, brut, finie) {
    var d = decouper(brut);
    ecrire(el, d.texte);
    if (finie) poserCartes(el, d.cartes);
  }

  function signaler(texte) {
    var p = document.createElement('p');
    p.className = 'iza__erreur';
    p.setAttribute('role', 'status');
    p.textContent = texte;
    fil.appendChild(p);
    descendre();
  }

  /* ---------- Questions de la fiche ---------- */
  /* Sur une fiche produit, on propose les trois premières questions de sa
     FAQ : ce sont celles que les clients posent vraiment sur ce soin. */
  if (racine.dataset.pageType === 'product' && puces) {
    var questions = [];
    document.querySelectorAll('.iz-faq__question').forEach(function (q) {
      var texte = q.textContent.replace(/\s+/g, ' ').trim();
      if (texte && texte.length <= 90 && questions.length < 3) questions.push(texte);
    });
    if (questions.length) {
      puces.textContent = '';
      questions.forEach(function (texte) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'iza__puce';
        b.setAttribute('data-iza-question', '');
        b.textContent = texte;
        puces.appendChild(b);
      });
      if (sur && racine.dataset.pageTitre) {
        sur.textContent = 'Sur ' + racine.dataset.pageTitre;
        sur.hidden = false;
      }
    }
  }

  /* ---------- Reprise de la conversation de l'onglet ---------- */
  if (messages.length) {
    accueil.hidden = true;
    messages.forEach(function (m) {
      if (m.role === 'user') bulle('user', m.content);
      else repondre(bulle('assistant', ''), m.content, true);
    });
    descendre();
  }

  function aEnvoyer() {
    var liste = messages.slice(-MAX_ENVOYES);
    while (liste.length && liste[0].role !== 'user') liste.shift();
    return liste;
  }

  function envoyer(brut) {
    var question = String(brut || '').replace(/\s+/g, ' ').trim().slice(0, MAX_QUESTION);
    if (!question || occupe) return;

    occupe = true;
    bouton.disabled = true;
    champ.value = '';
    accueil.hidden = true;
    fil.querySelectorAll('.iza__erreur').forEach(function (e) { e.remove(); });

    messages.push({ role: 'user', content: question });
    garder();
    bulle('user', question);

    var reponse = bulle('assistant', '');
    reponse.classList.add('is-attente');
    reponse.innerHTML = '<i></i><i></i><i></i>';
    descendre();

    var texte = '';
    function echec(message) {
      reponse.remove();
      /* La question reste affichée mais sort de la conversation envoyée :
         sinon la prochaine demande partirait avec deux questions de suite. */
      if (messages.length && messages[messages.length - 1].role === 'user') messages.pop();
      garder();
      signaler(message);
    }

    fetch(racine.dataset.adresse, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: aEnvoyer(),
        page: {
          type: racine.dataset.pageType,
          titre: racine.dataset.pageTitre,
          chemin: racine.dataset.pageChemin,
        },
      }),
    })
      .then(function (r) {
        if (r.status === 429) throw new Error('debit');
        if (!r.ok || !r.body) throw new Error('service');
        var lecteur = r.body.getReader();
        var decodeur = new TextDecoder();
        function lire() {
          return lecteur.read().then(function (morceau) {
            if (morceau.done) return;
            texte += decodeur.decode(morceau.value, { stream: true });
            if (decouper(texte).texte) {
              reponse.classList.remove('is-attente');
              repondre(reponse, texte, false);
              descendre();
            }
            return lire();
          });
        }
        return lire();
      })
      .then(function () {
        texte = texte.trim();
        if (!decouper(texte).texte) throw new Error('service');
        reponse.classList.remove('is-attente');
        repondre(reponse, texte, true);
        messages.push({ role: 'assistant', content: texte.slice(0, 3000) });
        garder();
        descendre();
      })
      .catch(function (e) {
        /* Une réponse coupée en route est gardée telle quelle à l'écran,
           mais pas dans la conversation renvoyée au service. */
        if (texte.trim() && e.message !== 'debit') {
          reponse.classList.remove('is-attente');
          if (messages.length && messages[messages.length - 1].role === 'user') messages.pop();
          garder();
          signaler(racine.dataset.erreur);
          return;
        }
        echec(e.message === 'debit' ? racine.dataset.erreurDebit : racine.dataset.erreur);
      })
      .then(function () {
        occupe = false;
        bouton.disabled = false;
      });
  }

  window.izAssistantFil = { envoyer: envoyer };
})();
