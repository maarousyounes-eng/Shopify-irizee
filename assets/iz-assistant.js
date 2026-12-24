/*
  Conversation de l'assistant. Chargé par sections/iz-assistant.liquid à la
  première ouverture du panneau, jamais avant.

  La conversation reste dans l'onglet (sessionStorage) : elle suit le visiteur
  d'une page à l'autre et disparaît quand il ferme l'onglet. Côté service,
  elle est enregistrée pour le relais vers l'équipe et le suivi des questions.

  Les réponses s'affichent en texte : aucun HTML venu du service n'est
  interprété. Seuls les liens internes écrits [texte](/chemin) deviennent
  cliquables, et une ligne [[carte:identifiant:mode]] devient la carte du
  soin, dont le contenu est rendu par le thème. Les lignes [[suivi]] et
  [[relais]] ouvrent le suivi de commande et la mise en relation avec
  l'équipe.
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
  var CLE_CONV = 'iza-conv';
  var CLE_RELAIS = 'iza-relais';
  var CLE_COMMANDE = 'iza-commande';
  var acces = document.querySelector('[data-iz-assistant-acces]');
  var titre = racine.querySelector('.iza__titre');
  var sousTitre = racine.querySelector('.iza__sous');
  var mention = racine.querySelector('[data-iza-mention]');
  var lienPersonne = racine.querySelector('[data-iza-personne]');
  var BASE = racine.dataset.adresse.replace(/\/question\/?$/, '');
  var T = {};
  try { T = JSON.parse(racine.querySelector('[data-iza-textes]').textContent); } catch (e) {}
  var PAR_DEFAUT = {
    titre: titre.textContent,
    sous: sousTitre.textContent,
    saisie: champ.placeholder,
    mention: mention ? mention.textContent : '',
  };
  var MAX_QUESTION = 600;
  /* Le service accepte 21 messages : au-delà, on n'envoie que les derniers,
     en commençant toujours par une question du visiteur. */
  var MAX_ENVOYES = 21;

  var messages = [];
  var occupe = false;
  /* Identifiant donné par le service à la première question. */
  var conversation = null;
  /* Relais vers l'équipe : { etat, email, heure, dernier, fil: [{ r, t }] }. */
  var relais = null;
  var demandeEnRoute = false;
  var emailConnu = '';
  var commandeGardee = null;
  try {
    commandeGardee = JSON.parse(sessionStorage.getItem(CLE_COMMANDE) || 'null');
    if (!commandeGardee || !commandeGardee.nom || !Array.isArray(commandeGardee.articles)) commandeGardee = null;
  } catch (e) { commandeGardee = null; }
  var minuterie = null;
  var nonLus = 0;
  try {
    conversation = sessionStorage.getItem(CLE_CONV) || null;
    relais = JSON.parse(sessionStorage.getItem(CLE_RELAIS) || 'null');
    if (!relais || typeof relais !== 'object' || !Array.isArray(relais.fil)) relais = null;
  } catch (e) { relais = null; }

  function garderRelais() {
    try {
      if (conversation) sessionStorage.setItem(CLE_CONV, conversation);
      if (relais) sessionStorage.setItem(CLE_RELAIS, JSON.stringify(relais));
      else sessionStorage.removeItem(CLE_RELAIS);
    } catch (e) {}
  }

  function api(chemin, donnees) {
    return fetch(BASE + chemin, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(donnees),
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        return { ok: r.ok, statut: r.status, d: d };
      });
    });
  }

  function suivre(type, produit) {
    api('/relais', { action: 'evenement', conversation: conversation, type: type, produit: produit }).catch(function () {});
  }

  function gabarit(texte, valeurs) {
    return String(texte || '').replace(/\{(\w+)\}/g, function (tout, nom) {
      return valeurs && valeurs[nom] !== undefined ? valeurs[nom] : '';
    });
  }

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
  var CARTE = /\[\[(?:carte:([a-z0-9][a-z0-9-]{0,80}):(decouvrir|acheter)|(suivi|relais|inconnu))\]\]/g;
  var MAX_CARTES = 2;

  function decouper(brut) {
    var cartes = [];
    var blocs = {};
    var m;
    CARTE.lastIndex = 0;
    while ((m = CARTE.exec(brut))) {
      if (m[3]) { blocs[m[3]] = true; continue; }
      var deja = cartes.some(function (c) { return c.id === m[1]; });
      if (!deja && cartes.length < MAX_CARTES) cartes.push({ id: m[1], mode: m[2] });
    }
    var texte = brut.replace(CARTE, '');
    /* Pendant l'arrivée de la réponse, la ligne peut être à moitié écrite. */
    var reste = texte.indexOf('[[');
    if (reste !== -1) texte = texte.slice(0, reste);
    return { texte: texte.replace(/\s+$/, ''), cartes: cartes, blocs: blocs };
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

  function ajouter(carte, btn, produit) {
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
        suivre('panier', produit);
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

  function garnir(carte, mode, mini, produit) {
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
      btn.addEventListener('click', function () { ajouter(carte, btn, produit); });
      carte.appendChild(btn);
      if (!ici) carte.appendChild(lienCarte('iza-carte__lien', racine.dataset.carteFiche, chemin));
    } else if (!ici) {
      carte.appendChild(lienCarte('iza-carte__btn' + (mini ? ' iza-carte__btn--clair' : ''), racine.dataset.carteVoir, chemin));
    }
    carte.addEventListener('click', function (e) {
      if (e.target.closest('a')) suivre('carte_clic', produit);
    });
  }

  /* Les cartes se posent juste après la bulle, dans l'ordre demandé. */
  function poserCartes(apres, cartes) {
    if (!cartes.length) return;
    var mini = cartes.length > 1;
    Promise.all(cartes.map(function (c) { return modele(c.id); })).then(function (elements) {
      var repere = apres;
      elements.forEach(function (el, i) {
        if (!el || !repere.parentNode) return;
        garnir(el, cartes[i].mode, mini, cartes[i].id);
        repere.parentNode.insertBefore(el, repere.nextSibling);
        repere = el;
      });
      descendre();
    });
  }

  /* `blocs` : la réponse peut ouvrir le suivi de commande ou la mise en
     relation. Seule la dernière réponse le fait : on ne rouvre pas les
     formulaires des réponses passées en revenant sur la conversation. */
  function repondre(el, brut, finie, blocs) {
    var d = decouper(brut);
    ecrire(el, d.texte);
    if (!finie) return;
    poserCartes(el, d.cartes);
    if (!blocs) return;
    if (d.blocs.suivi) poserSuivi();
    else if (d.blocs.relais) demanderPersonne();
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
    messages.forEach(function (m, i) {
      if (m.role === 'user') bulle('user', m.content);
      else repondre(bulle('assistant', ''), m.content, true, i === messages.length - 1 && !relais && !commandeGardee);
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
    /* Tant qu'une personne de l'équipe suit la conversation, les messages
       vont à elle, pas à l'assistant. */
    if (relais && (relais.etat === 'attente' || relais.etat === 'direct')) { ecrireEquipe(question); return; }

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
        conversation: conversation,
        messages: aEnvoyer(),
        page: {
          type: racine.dataset.pageType,
          titre: racine.dataset.pageTitre,
          chemin: racine.dataset.pageChemin,
        },
      }),
    })
      .then(function (r) {
        var recue = r.headers.get('X-Conversation');
        if (recue) { conversation = recue; garderRelais(); }
        if (r.status === 429) throw new Error('debit');
        if (r.status === 409) throw new Error('relais');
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
        repondre(reponse, texte, true, true);
        messages.push({ role: 'assistant', content: texte.slice(0, 3000) });
        garder();
        descendre();
      })
      .catch(function (e) {
        /* Le service dit qu'une personne suit déjà cette conversation (onglet
           rouvert, état perdu) : la question lui est remise. */
        if (e.message === 'relais') {
          reponse.remove();
          if (messages.length && messages[messages.length - 1].role === 'user') messages.pop();
          garder();
          fil.lastElementChild && fil.lastElementChild.classList.contains('iza__msg--client') && fil.lastElementChild.remove();
          relais = { etat: 'attente', email: '', heure: '', dernier: 0, fil: [] };
          garderRelais();
          appliquerMode();
          veiller();
          setTimeout(function () { ecrireEquipe(question); }, 0);
          return;
        }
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

  /* ---------- Suivi de commande ---------- */
  function ligne(classe, texte) {
    var p = document.createElement('p');
    p.className = classe;
    p.textContent = texte || '';
    return p;
  }

  function champBloc(libelle, balise, attributs) {
    var label = document.createElement('label');
    label.className = 'iza-bloc__champ';
    var nom = document.createElement('span');
    nom.textContent = libelle;
    var saisie = document.createElement(balise);
    Object.keys(attributs).forEach(function (k) { saisie.setAttribute(k, attributs[k]); });
    label.appendChild(nom);
    label.appendChild(saisie);
    return { label: label, saisie: saisie };
  }

  var ETAPES = ['recue', 'preparation', 'expediee', 'livree'];

  function carteCommande(d) {
    var bloc = document.createElement('div');
    bloc.className = 'iza-bloc iza-commande';
    var tete = ligne('iza-commande__nom', gabarit(T.suivi_titre, { nom: d.nom }) + ' ');
    var badge = document.createElement('span');
    badge.className = 'iza-commande__etat';
    badge.textContent = T['etape_' + d.etape] || '';
    tete.appendChild(badge);
    bloc.appendChild(tete);

    var date = new Date(d.passee_le);
    var detail = [];
    if (!isNaN(date)) detail.push(gabarit(T.suivi_passee, { date: date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) }));
    (d.articles || []).forEach(function (a) { detail.push(a.titre + ' × ' + a.quantite); });
    bloc.appendChild(ligne('iza-commande__detail', detail.join(' · ')));
    if (d.etape === 'recue' && T.suivi_precommande) bloc.appendChild(ligne('iza-commande__mention', T.suivi_precommande));

    if (d.etape !== 'annulee') {
      var rang = ETAPES.indexOf(d.etape);
      var etapes = document.createElement('ol');
      etapes.className = 'iza-etapes';
      ETAPES.forEach(function (e, i) {
        var li = document.createElement('li');
        li.textContent = T['etape_' + e];
        if (i <= rang) li.className = 'is-faite';
        if (i === rang) li.setAttribute('aria-current', 'step');
        etapes.appendChild(li);
      });
      bloc.appendChild(etapes);
    }
    bloc.appendChild(ligne('iza-bloc__intro', T['message_' + d.etape]));

    (d.suivi || []).forEach(function (s) {
      if (!/^https:\/\//i.test(s.url)) return;
      var a = lienCarte('iza-carte__btn iza-carte__btn--clair', T.suivi_lien + (s.transporteur ? ' · ' + s.transporteur : ''), s.url);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      bloc.appendChild(a);
    });

    bloc.appendChild(ligne('iza-bloc__aide', T.suivi_modifier));
    var equipe = boutonCarte('iza-carte__lien iza-bloc__lien', T.suivi_equipe);
    equipe.addEventListener('click', demanderPersonne);
    bloc.appendChild(equipe);
    return bloc;
  }

  function poserSuivi() {
    var ancien = fil.querySelector('[data-iza-suivi]');
    if (ancien) ancien.remove();
    var form = document.createElement('form');
    form.className = 'iza-bloc';
    form.setAttribute('data-iza-suivi', '');
    form.appendChild(ligne('iza-bloc__intro', T.suivi_intro));
    var numero = champBloc(T.suivi_numero, 'input', { type: 'text', inputmode: 'numeric', maxlength: '12', placeholder: '#1042', autocomplete: 'off', required: '' });
    var email = champBloc(T.suivi_email, 'input', { type: 'email', maxlength: '254', autocomplete: 'email', required: '' });
    if (emailConnu) email.saisie.value = emailConnu;
    var btn = boutonCarte('iza-carte__btn', T.suivi_bouton);
    btn.type = 'submit';
    var etat = ligne('iza-bloc__etat', '');
    etat.setAttribute('role', 'status');
    etat.hidden = true;
    form.appendChild(numero.label);
    form.appendChild(email.label);
    form.appendChild(etat);
    form.appendChild(btn);
    form.appendChild(ligne('iza-bloc__aide', T.suivi_aide));

    function dire(texte) { btn.disabled = false; etat.textContent = texte; etat.hidden = false; descendre(); }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      btn.disabled = true;
      etat.hidden = true;
      api('/commande', { conversation: conversation, numero: numero.saisie.value, email: email.saisie.value })
        .then(function (res) {
          if (res.ok) {
            emailConnu = email.saisie.value.trim();
            form.replaceWith(carteCommande(res.d));
            /* Gardée dans l'onglet : la carte suit le visiteur d'une page à
               l'autre, sans redemander son numéro. */
            try { sessionStorage.setItem(CLE_COMMANDE, JSON.stringify(res.d)); } catch (err) {}
            descendre();
            return;
          }
          dire(res.statut === 404 || res.statut === 400 ? T.suivi_introuvable : res.statut === 429 ? T.suivi_trop : T.suivi_panne);
        })
        .catch(function () { dire(T.suivi_panne); });
    });
    fil.appendChild(form);
    descendre();
  }

  /* ---------- Parler à une personne ---------- */
  function noter(texte, aGarder) {
    var p = ligne('iza__note', texte);
    p.setAttribute('role', 'status');
    fil.appendChild(p);
    if (aGarder && relais) relais.fil.push({ r: 'note', t: texte });
  }

  function bulleEquipe(texte) {
    var p = document.createElement('p');
    p.className = 'iza__msg iza__msg--equipe';
    var nom = document.createElement('span');
    nom.className = 'iza__msg-nom';
    nom.textContent = T.equipe_nom;
    p.appendChild(nom);
    p.appendChild(document.createTextNode(texte));
    fil.appendChild(p);
  }

  function relaisOuvert() { return Boolean(relais && relais.etat !== 'close'); }

  /* L'en-tête, le champ et la mention disent toujours à qui l'on parle. */
  function appliquerMode() {
    var direct = Boolean(relais && relais.etat === 'direct');
    var attente = Boolean(relais && relais.etat === 'attente');
    racine.classList.toggle('is-equipe', direct);
    titre.textContent = direct ? T.equipe_titre : PAR_DEFAUT.titre;
    sousTitre.textContent = direct ? T.equipe_sous : PAR_DEFAUT.sous;
    champ.placeholder = direct ? T.saisie_equipe : attente ? T.saisie_attente : PAR_DEFAUT.saisie;
    champ.setAttribute('aria-label', champ.placeholder);
    if (mention) mention.textContent = direct ? T.mention_equipe : attente ? T.mention_attente : PAR_DEFAUT.mention;
    var zone = racine.querySelector('[data-iza-personne-zone]');
    if (zone) zone.hidden = relaisOuvert();
  }

  /* L'icône du site signale une réponse arrivée panneau fermé. */
  function signalerReponse(combien) {
    if (!acces) return;
    nonLus += combien;
    acces.classList.add('a-reponse');
    acces.classList.remove('is-rangee');
    var pastille = acces.querySelector('.iza-pastille');
    if (!pastille) {
      pastille = document.createElement('span');
      pastille.className = 'iza-pastille';
      acces.querySelector('[data-iza-ouvrir]').appendChild(pastille);
    }
    pastille.textContent = String(nonLus);
    var mot = acces.querySelector('[data-iza-mot]');
    if (mot) {
      mot.textContent = T.relais_badge;
      mot.hidden = false;
      setTimeout(function () { mot.hidden = true; }, 6000);
    }
  }
  if (window.MutationObserver) {
    new MutationObserver(function () {
      if (racine.hidden || !acces) return;
      nonLus = 0;
      acces.classList.remove('a-reponse');
      var pastille = acces.querySelector('.iza-pastille');
      if (pastille) pastille.remove();
      descendre();
    }).observe(racine, { attributes: true, attributeFilter: ['hidden'] });
  }

  function interroger() {
    if (document.hidden || !relaisOuvert()) return;
    api('/relais', { action: 'etat', conversation: conversation, apres: relais.dernier })
      .then(function (res) {
        if (!res.ok || !relaisOuvert()) return;
        var avant = relais.etat;
        var etat = res.d.etat === 'ia' ? 'close' : res.d.etat;
        var change = etat !== avant;
        if (res.d.email && !relais.email) { relais.email = res.d.email; emailConnu = res.d.email; garderRelais(); }
        if (change && etat === 'direct') noter(T.relais_rejoint, true);
        var arrives = 0;
        (res.d.messages || []).forEach(function (m) {
          if (m.id <= relais.dernier) return;
          relais.dernier = m.id;
          relais.fil.push({ r: 'equipe', t: m.texte });
          bulleEquipe(m.texte);
          arrives += 1;
        });
        if (change) {
          if (etat === 'email' && avant === 'attente' && relais.email) noter(gabarit(T.relais_bascule, { email: relais.email }), true);
          if (etat === 'close') noter(T.relais_close, true);
          relais.etat = etat;
          appliquerMode();
          veiller();
        }
        /* Sans e-mail connu, le bloc qui le propose suit l'état : discret
           pendant l'attente, mis en avant quand personne n'a pu répondre. */
        if (change || !fil.querySelector('[data-iza-email]')) proposerEmail();
        if (arrives || change) {
          if (arrives && racine.hidden) signalerReponse(arrives);
          descendre();
          garderRelais();
        }
      })
      .catch(function () {});
  }

  /* Toutes les quatre secondes pendant un échange, plus lentement quand la
     réponse est attendue par e-mail : si l'équipe répond pendant que le
     visiteur est encore là, il la voit quand même. */
  function veiller() {
    clearInterval(minuterie);
    if (!relaisOuvert()) return;
    minuterie = setInterval(interroger, relais.etat === 'email' ? 12000 : 4000);
  }

  function ecrireEquipe(texte) {
    champ.value = '';
    accueil.hidden = true;
    fil.querySelectorAll('.iza__erreur').forEach(function (e) { e.remove(); });
    bulle('user', texte);
    relais.fil.push({ r: 'client', t: texte });
    garderRelais();
    descendre();
    api('/relais', { action: 'message', conversation: conversation, texte: texte })
      .then(function (res) {
        if (res.ok) return;
        if (res.statut === 409) interroger();
        else signaler(T.relais_panne);
      })
      .catch(function () { signaler(T.relais_panne); });
  }

  function repliContact(bloc) {
    bloc.appendChild(ligne('iza-bloc__intro', T.relais_indisponible));
    if (racine.dataset.contact) bloc.appendChild(lienCarte('iza-carte__btn iza-carte__btn--clair', T.relais_contact, racine.dataset.contact));
  }

  function heureDite() {
    return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ');
  }

  /* La demande est enregistrée : le panneau passe en attente (équipe en
     ligne) ou annonce la réponse par e-mail (équipe hors ligne). */
  function ouvrirRelais(d, demande) {
    conversation = d.conversation;
    if (d.email) emailConnu = d.email;
    var h = heureDite();
    relais = { etat: d.etat, email: d.email || '', heure: h, dernier: d.dernier || 0, fil: [] };
    if (demande) { bulle('user', demande); relais.fil.push({ r: 'client', t: demande }); }
    if (d.etat !== 'attente') noter(gabarit(T.relais_email_ok, { email: relais.email }), true);
    else noter(gabarit(relais.email ? T.relais_attente : T.relais_attente_seule, { heure: h, email: relais.email }), true);
    garderRelais();
    appliquerMode();
    veiller();
    proposerEmail();
    descendre();
  }

  /* Tant que le visiteur n'a pas laissé d'e-mail : une ligne discrète
     pendant l'attente et l'échange, un vrai bloc quand personne n'a pu
     répondre, puisque c'est alors le seul moyen de lui écrire. */
  function proposerEmail() {
    var ancien = fil.querySelector('[data-iza-email]');
    if (!relaisOuvert() || relais.email) { if (ancien) ancien.remove(); return; }
    var attendu = relais.etat === 'email';
    var mode = attendu ? 'attendu' : 'discret';
    if (ancien && ancien.getAttribute('data-iza-email') === mode) return;
    var garde = ancien ? ancien.querySelector('input').value : '';
    if (ancien) ancien.remove();

    var form = document.createElement('form');
    form.className = 'iza-bloc' + (attendu ? '' : ' iza-bloc--discret');
    form.setAttribute('data-iza-email', mode);
    if (attendu) form.appendChild(ligne('iza-bloc__intro', T.relais_bascule_seule));
    var email = champBloc(attendu ? T.relais_email : T.relais_partir, 'input', { type: 'email', maxlength: '254', autocomplete: 'email', required: '' });
    email.saisie.value = garde;
    var btn = boutonCarte('iza-carte__btn' + (attendu ? '' : ' iza-carte__btn--clair'), attendu ? T.relais_bouton_email : T.relais_bouton_partir);
    btn.type = 'submit';
    var etat = ligne('iza-bloc__etat', '');
    etat.setAttribute('role', 'status');
    etat.hidden = true;
    form.appendChild(email.label);
    form.appendChild(etat);
    form.appendChild(btn);
    if (attendu) form.appendChild(ligne('iza-bloc__aide', T.relais_note));
    fil.appendChild(form);
    descendre();

    function dire(texte) { btn.disabled = false; etat.textContent = texte; etat.hidden = false; descendre(); }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      btn.disabled = true;
      etat.hidden = true;
      api('/relais', { action: 'email', conversation: conversation, email: email.saisie.value })
        .then(function (rep) {
          if (rep.statut === 409) { form.remove(); interroger(); return; }
          if (!rep.ok) { dire(rep.statut === 400 ? T.relais_email_invalide : rep.statut === 429 ? T.suivi_trop : T.relais_panne); return; }
          if (!relaisOuvert()) { form.remove(); return; }
          relais.email = rep.d.email;
          emailConnu = rep.d.email;
          form.remove();
          noter(gabarit(relais.etat === 'email' ? T.relais_email_ok : T.relais_email_note, { email: relais.email }), true);
          garderRelais();
          descendre();
        })
        .catch(function () { dire(T.relais_panne); });
    });
  }

  /* Équipe hors ligne : l'e-mail est demandé d'emblée, c'est le seul moyen
     de répondre. */
  function formulaireHorsLigne(form) {
    form.appendChild(ligne('iza-bloc__intro', T.relais_hors_ligne));
    var email = champBloc(T.relais_email, 'input', { type: 'email', maxlength: '254', autocomplete: 'email', required: '' });
    if (emailConnu) email.saisie.value = emailConnu;
    var precision = champBloc(T.relais_precision, 'textarea', { rows: '2', maxlength: '600' });
    var btn = boutonCarte('iza-carte__btn', T.relais_bouton);
    btn.type = 'submit';
    var etat = ligne('iza-bloc__etat', '');
    etat.setAttribute('role', 'status');
    etat.hidden = true;
    form.appendChild(email.label);
    form.appendChild(precision.label);
    form.appendChild(etat);
    form.appendChild(btn);
    form.appendChild(ligne('iza-bloc__aide', T.relais_note));
    descendre();

    function dire(texte) { btn.disabled = false; etat.textContent = texte; etat.hidden = false; descendre(); }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      btn.disabled = true;
      etat.hidden = true;
      var demande = precision.saisie.value.replace(/\s+/g, ' ').trim();
      api('/relais', { action: 'demander', conversation: conversation, email: email.saisie.value, precision: demande })
        .then(function (rep) {
          if (!rep.ok) { dire(rep.statut === 400 ? T.relais_email_invalide : rep.statut === 429 ? T.suivi_trop : T.relais_panne); return; }
          form.remove();
          ouvrirRelais(rep.d, demande);
        })
        .catch(function () { dire(T.relais_panne); });
    });
  }

  /* Équipe en ligne : la demande part tout de suite, sans formulaire ni
     e-mail. Hors ligne : le formulaire avec e-mail. */
  function demanderPersonne() {
    accueil.hidden = true;
    if (relaisOuvert() || demandeEnRoute) { descendre(); return; }
    var ancien = fil.querySelector('[data-iza-relais]');
    if (ancien) ancien.remove();
    var form = document.createElement('form');
    form.className = 'iza-bloc';
    form.setAttribute('data-iza-relais', '');
    fil.appendChild(form);
    demandeEnRoute = true;

    function echec() { demandeEnRoute = false; repliContact(form); descendre(); }
    api('/relais', { action: 'etat', conversation: conversation })
      .then(function (res) {
        if (!res.ok) { echec(); return; }
        if (!res.d.en_ligne) { demandeEnRoute = false; formulaireHorsLigne(form); return; }
        return api('/relais', { action: 'demander', conversation: conversation, email: emailConnu || '' })
          .then(function (rep) {
            demandeEnRoute = false;
            if (rep.ok) { form.remove(); ouvrirRelais(rep.d, ''); return; }
            /* L'équipe est passée hors ligne entre les deux appels. */
            if (rep.statut === 400 && rep.d.en_ligne === false) { formulaireHorsLigne(form); return; }
            form.appendChild(ligne('iza-bloc__etat', rep.statut === 429 ? T.suivi_trop : T.relais_panne));
            descendre();
          });
      })
      .catch(echec);
  }

  /* ---------- Reprise de la commande retrouvée, puis du relais ---------- */
  if (commandeGardee) {
    accueil.hidden = true;
    fil.appendChild(carteCommande(commandeGardee));
  }

  if (relais) {
    accueil.hidden = true;
    emailConnu = relais.email || '';
    relais.fil.forEach(function (e) {
      if (e.r === 'note') noter(e.t);
      else if (e.r === 'equipe') bulleEquipe(e.t);
      else bulle('user', e.t);
    });
    appliquerMode();
    veiller();
    proposerEmail();
    interroger();
    descendre();
  }

  window.izAssistantFil = { envoyer: envoyer, personne: demanderPersonne };
})();
