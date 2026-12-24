/*
  Conversation de l'assistant. Chargé par sections/iz-assistant.liquid à la
  première ouverture du panneau, jamais avant.

  La conversation reste dans l'onglet (sessionStorage) : elle suit le visiteur
  d'une page à l'autre et disparaît quand il ferme l'onglet. Rien n'est gardé
  ailleurs, ni dans le navigateur ni côté service.

  Les réponses s'affichent en texte : aucun HTML venu du service n'est
  interprété. Seuls les liens internes écrits [texte](/chemin) deviennent
  cliquables.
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
    messages.forEach(function (m) { bulle(m.role, m.content); });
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
            if (texte) {
              reponse.classList.remove('is-attente');
              ecrire(reponse, texte);
              descendre();
            }
            return lire();
          });
        }
        return lire();
      })
      .then(function () {
        texte = texte.trim();
        if (!texte) throw new Error('service');
        ecrire(reponse, texte);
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
