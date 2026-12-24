/*
  Page interne de l'équipe. Elle ne parle qu'à /api/equipe, avec le code de
  l'équipe gardé sur l'appareil. Tout texte venu d'un client est posé avec
  textContent : rien n'est interprété comme du HTML.

  Tant que la page est ouverte et visible, elle interroge le service toutes
  les dix secondes. C'est ce signe de vie, avec l'interrupteur « Disponible »,
  qui fait dire au site qu'une personne peut répondre en direct.
*/
(function () {
  'use strict';

  var CLE = 'irizee-equipe-code';
  var $ = function (id) { return document.getElementById(id); };
  var code = '';
  try { code = localStorage.getItem(CLE) || ''; } catch (e) {}

  var etat = { vue: 'demandes', onglet: 'a_repondre', periode: 0, liste: null, suivi: null, ouverte: null, dernier: 0, connus: null };
  var minuteries = { liste: null, conv: null };

  /* ---------- Outils ---------- */
  function el(balise, classe, texte) {
    var e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte !== undefined && texte !== null) e.textContent = texte;
    return e;
  }
  function vider(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function heure(iso) {
    var d = new Date(iso);
    var auj = new Date();
    var h = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ');
    return d.toDateString() === auj.toDateString() ? h : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ', ' + h;
  }
  function depuis(iso) {
    var min = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
    if (min < 1) return "moins d'une minute";
    if (min < 60) return min + ' min';
    var h = Math.round(min / 60);
    return h < 48 ? h + ' h' : Math.round(h / 24) + ' j';
  }
  function signaler(id, message) {
    var e = $(id);
    e.textContent = message || '';
    e.hidden = !message;
  }
  var ERREURS = {
    code: 'Code incorrect.',
    trop_d_essais: "Trop d'essais. Réessayez dans un quart d'heure.",
    code_absent: "Le code de l'équipe n'est pas encore posé dans Vercel (CODE_EQUIPE).",
    base_absente: "La base des conversations n'est pas encore branchée dans Vercel.",
  };

  function appeler(action, donnees) {
    var corps = Object.assign({ action: action }, donnees || {});
    return fetch('/api/equipe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + code },
      body: JSON.stringify(corps),
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.ok) return d;
        var e = new Error(d.erreur || 'indisponible');
        e.statut = r.status;
        throw e;
      });
    });
  }
  function messageDe(e) {
    return ERREURS[e.message] || 'Le service ne répond pas. Nouvel essai dans quelques secondes.';
  }

  /* ---------- Code d'accès ---------- */
  function demanderCode(message) {
    arreter();
    $('appli').hidden = true;
    $('ecran-code').hidden = false;
    signaler('erreur-code', message);
    $('champ-code').value = '';
    $('champ-code').focus();
  }
  $('form-code').addEventListener('submit', function (ev) {
    ev.preventDefault();
    code = $('champ-code').value.trim();
    appeler('liste').then(function (d) {
      try { localStorage.setItem(CLE, code); } catch (e) {}
      $('ecran-code').hidden = true;
      $('appli').hidden = false;
      recevoirListe(d);
      demarrer();
    }).catch(function (e) { signaler('erreur-code', messageDe(e)); });
  });

  /* ---------- Navigation ---------- */
  function montrer(vue) {
    etat.vue = vue;
    $('ecran-demandes').hidden = vue !== 'demandes';
    $('ecran-conversation').hidden = vue !== 'conversation';
    $('ecran-suivi').hidden = vue !== 'suivi';
    document.querySelectorAll('.barre__lien').forEach(function (b) {
      var actif = b.dataset.vue === (vue === 'conversation' ? 'demandes' : vue);
      if (actif) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (vue !== 'conversation') { etat.ouverte = null; clearInterval(minuteries.conv); }
    window.scrollTo(0, 0);
  }
  document.querySelectorAll('.barre__lien').forEach(function (b) {
    b.addEventListener('click', function () {
      montrer(b.dataset.vue);
      if (b.dataset.vue === 'suivi') chargerSuivi(); else chargerListe();
    });
  });
  $('retour').addEventListener('click', function () { montrer('demandes'); chargerListe(); });

  /* ---------- Demandes ---------- */
  function rangDe(c) { return c.etat === 'direct' ? 'en_cours' : c.etat === 'close' ? 'closes' : 'a_repondre'; }

  function carteDemande(c) {
    var b = el('button', 'demande' + (c.equipe_lu ? '' : ' non-lue'));
    b.type = 'button';
    var haut = el('span', 'demande__haut');
    haut.appendChild(el('b', null, c.email || 'Sans e-mail'));
    haut.appendChild(el('span', null, heure(c.demande_le || c.maj_le)));
    b.appendChild(haut);
    b.appendChild(el('span', 'demande__texte', c.demande || c.premiere_question || 'Demande sans précision'));
    var bas = el('span', 'demande__bas');
    if (c.commande) bas.appendChild(el('span', 'badge', 'Commande ' + c.commande));
    if (c.etat === 'close') bas.appendChild(el('span', 'badge', 'Close'));
    else if (c.sur_le_site && c.etat !== 'email') bas.appendChild(el('span', 'badge badge--vert', 'Sur le site, attend depuis ' + depuis(c.demande_le)));
    else if (c.sur_le_site) bas.appendChild(el('span', 'badge badge--vert', 'Encore sur le site'));
    else bas.appendChild(el('span', 'badge badge--orange', 'Parti, réponse par e-mail'));
    b.appendChild(bas);
    b.addEventListener('click', function () { ouvrir(c.id); });
    var li = el('li');
    li.appendChild(b);
    return li;
  }

  function dessinerListe() {
    var d = etat.liste;
    if (!d) return;
    var toutes = d.demandes.concat(d.closes);
    var parRang = { a_repondre: [], en_cours: [], closes: [] };
    toutes.forEach(function (c) { parRang[rangDe(c)].push(c); });
    document.querySelectorAll('[data-onglet]').forEach(function (o) {
      var n = parRang[o.dataset.onglet].length;
      var nom = { a_repondre: 'À répondre', en_cours: 'En cours', closes: 'Closes' }[o.dataset.onglet];
      o.textContent = o.dataset.onglet === 'closes' || !n ? nom : nom + ' · ' + n;
      o.setAttribute('aria-selected', String(o.dataset.onglet === etat.onglet));
    });
    var liste = $('liste');
    vider(liste);
    parRang[etat.onglet].forEach(function (c) { liste.appendChild(carteDemande(c)); });
    var vide = $('vide');
    vide.hidden = parRang[etat.onglet].length > 0;
    vide.textContent = { a_repondre: 'Aucune demande en attente.', en_cours: 'Aucune conversation en cours.', closes: 'Aucune demande close.' }[etat.onglet];

    var dispo = $('dispo');
    dispo.setAttribute('aria-checked', String(d.disponible));
    $('dispo-libelle').textContent = d.disponible ? 'Disponible' : 'Indisponible';
    var bandeau = $('bandeau');
    bandeau.className = 'bandeau' + (d.disponible ? ' est-dispo' : '');
    bandeau.textContent = d.disponible
      ? 'Les clients voient : « Une personne vous répond ici. » Gardez cette page ouverte : fermée plus d\'une minute, ils sont orientés vers l\'e-mail.'
      : 'Les clients voient : « L\'équipe vous répond par e-mail sous 48 heures ouvrées. »';

    var attente = parRang.a_repondre.length;
    var pastille = $('pastille');
    pastille.hidden = !attente;
    pastille.textContent = attente;
    document.title = (attente ? '(' + attente + ') ' : '') + 'Demandes · Irizée';
  }

  /* Une demande jamais vue sur cet appareil déclenche l'alerte. */
  function alerter(nouvelles) {
    try {
      var Audio = window.AudioContext || window.webkitAudioContext;
      var ctx = new Audio();
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.frequency.value = 880; g.gain.value = 0.08;
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.25);
    } catch (e) {}
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        var c = nouvelles[0];
        new Notification('Un client attend une réponse', { body: (c.commande ? 'Commande ' + c.commande + ' : ' : '') + '« ' + (c.demande || 'Demande sans précision') + ' »', tag: 'irizee-demande' });
      }
    } catch (e) {}
  }

  function recevoirListe(d) {
    signaler('erreur-liste', '');
    var ids = d.demandes.filter(function (c) { return c.etat !== 'direct'; }).map(function (c) { return c.id; });
    if (etat.connus) {
      var nouvelles = d.demandes.filter(function (c) { return c.etat !== 'direct' && etat.connus.indexOf(c.id) === -1; });
      if (nouvelles.length) alerter(nouvelles);
    }
    etat.connus = ids;
    etat.liste = d;
    dessinerListe();
    $('alertes').hidden = !('Notification' in window) || Notification.permission !== 'default';
  }

  function chargerListe() {
    return appeler('liste').then(recevoirListe).catch(function (e) {
      if (e.statut === 401 || e.statut === 429) return demanderCode(messageDe(e));
      signaler('erreur-liste', messageDe(e));
    });
  }

  document.querySelectorAll('[data-onglet]').forEach(function (o) {
    o.addEventListener('click', function () { etat.onglet = o.dataset.onglet; dessinerListe(); });
  });
  $('dispo').addEventListener('click', function () {
    var actif = $('dispo').getAttribute('aria-checked') !== 'true';
    appeler('disponible', { actif: actif }).then(function (d) {
      if (etat.liste) { etat.liste.disponible = d.disponible; dessinerListe(); }
    }).catch(function (e) { signaler('erreur-liste', messageDe(e)); });
  });
  $('alertes').addEventListener('click', function () {
    Notification.requestPermission().then(function () { $('alertes').hidden = true; });
  });

  /* ---------- Une conversation ---------- */
  var ETAPES = { recue: 'Commande reçue', preparation: 'En préparation', expediee: 'Expédiée', livree: 'Livrée', annulee: 'Annulée' };

  function bulle(m) {
    /* Les repères et les liens écrits par l'assistant sont rendus en clair. */
    var texte = m.texte.replace(/\[\[[^\]]*\]\]/g, '').replace(/\[([^\]\n]+)\]\(\/[^)\s]*\)/g, '$1').trim();
    var p = el('p', 'msg msg--' + m.role, texte);
    if (m.role !== 'systeme') p.appendChild(el('span', 'msg__heure', (m.role === 'ia' ? 'Assistant · ' : '') + heure(m.cree_le)));
    return p;
  }

  function dessinerConversation(d, premier) {
    var c = d.conversation;
    $('conv-email').textContent = c.email || 'Sans e-mail';
    var presence = $('conv-presence');
    presence.textContent = c.etat === 'close' ? 'Demande close' : c.sur_le_site ? 'Sur le site en ce moment' : 'Parti du site : répondez par e-mail';
    presence.className = 'tete__etat' + (c.sur_le_site && c.etat !== 'close' ? ' est-la' : '');

    if (premier) {
      var commande = $('conv-commande');
      vider(commande);
      commande.hidden = !c.commande;
      if (c.commande) {
        var r = c.commande_resume || {};
        commande.appendChild(el('h2', null, 'Commande ' + c.commande + (r.etape ? ' · ' + (ETAPES[r.etape] || r.etape) : '')));
        commande.appendChild(el('p', null, (r.articles || []).map(function (a) { return a.titre + ' × ' + a.quantite; }).join(', ')));
        commande.appendChild(el('p', null, 'Identité vérifiée par numéro de commande et e-mail.'));
        if (d.admin) {
          var a = el('a', null, 'Ouvrir dans Shopify');
          a.href = d.admin; a.target = '_blank'; a.rel = 'noopener noreferrer';
          commande.appendChild(a);
        }
      }
      var demande = $('conv-demande');
      vider(demande);
      demande.hidden = !c.demande;
      if (c.demande) {
        demande.appendChild(el('h2', null, 'Demande'));
        demande.appendChild(el('p', null, c.demande));
      }
      vider($('conv-avant-fil'));
      vider($('conv-fil'));
      etat.relais = false;
    }

    /* Avant la demande de relais : l'échange avec l'assistant, replié.
       Après : le fil avec l'équipe. */
    d.messages.forEach(function (m) {
      if (!etat.relais && m.role === 'systeme' && /demande une personne/.test(m.texte)) etat.relais = true;
      (etat.relais ? $('conv-fil') : $('conv-avant-fil')).appendChild(bulle(m));
      etat.dernier = Math.max(etat.dernier, m.id);
    });
    $('conv-avant').hidden = !$('conv-avant-fil').firstChild;
    if (!etat.relais && premier) $('conv-avant').open = true;

    var close = c.etat === 'close';
    $('form-reponse').hidden = close || !etat.relais;
    $('conv-clore').hidden = close || !etat.relais;
    var mail = $('conv-mail');
    mail.hidden = !c.email;
    if (c.email) {
      mail.href = 'mailto:' + encodeURIComponent(c.email) +
        '?subject=' + encodeURIComponent('Votre demande à Irizée' + (c.commande ? ' (commande ' + c.commande + ')' : '')) +
        '&body=' + encodeURIComponent('Bonjour,\n\nVous nous avez écrit sur irizee.com' + (c.demande ? ' :\n« ' + c.demande + ' »' : '.') + '\n\n');
    }
    if (d.messages.length) window.scrollTo(0, document.body.scrollHeight);
  }

  function rafraichirConversation(premier) {
    var id = etat.ouverte;
    if (!id) return;
    return appeler('lire', { id: id, apres: premier ? 0 : etat.dernier }).then(function (d) {
      if (etat.ouverte !== id) return;
      signaler('erreur-conv', '');
      dessinerConversation(d, premier);
    }).catch(function (e) {
      if (e.statut === 401 || e.statut === 429) return demanderCode(messageDe(e));
      signaler('erreur-conv', messageDe(e));
    });
  }

  function ouvrir(id) {
    etat.ouverte = id;
    etat.dernier = 0;
    montrer('conversation');
    etat.ouverte = id;
    rafraichirConversation(true);
    clearInterval(minuteries.conv);
    minuteries.conv = setInterval(function () { if (!document.hidden) rafraichirConversation(false); }, 4000);
  }

  $('form-reponse').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var champ = $('champ-reponse');
    var texte = champ.value.trim();
    if (!texte || !etat.ouverte) return;
    var bouton = ev.target.querySelector('button');
    bouton.disabled = true;
    appeler('repondre', { id: etat.ouverte, texte: texte }).then(function (d) {
      champ.value = '';
      if (!d.sur_le_site) signaler('erreur-conv', "Le client n'est plus sur le site : envoyez-lui aussi cette réponse par e-mail.");
      return rafraichirConversation(false);
    }).catch(function (e) { signaler('erreur-conv', messageDe(e)); })
      .then(function () { bouton.disabled = false; });
  });
  $('conv-clore').addEventListener('click', function () {
    if (!etat.ouverte) return;
    appeler('clore', { id: etat.ouverte }).then(function () { montrer('demandes'); etat.onglet = 'a_repondre'; chargerListe(); })
      .catch(function (e) { signaler('erreur-conv', messageDe(e)); });
  });

  /* ---------- Suivi des questions ---------- */
  var CHIFFRES = [
    ['conversations', 'Conversations'], ['questions', 'Questions posées'],
    ['sans_reponse', 'Sans réponse'], ['relais', 'Demandes de relais'],
    ['cartes', 'Cartes de soin affichées'], ['clics', 'Clics sur une carte'],
    ['paniers', 'Ajouts au panier'], ['commandes', 'Suivis de commande'],
  ];
  function dessinerSuivi() {
    var d = etat.suivi;
    if (!d) return;
    document.querySelectorAll('[data-periode]').forEach(function (o) {
      o.setAttribute('aria-selected', String(Number(o.dataset.periode) === etat.periode));
    });
    var p = d.periodes[etat.periode];
    var chiffres = $('chiffres');
    vider(chiffres);
    CHIFFRES.forEach(function (c) {
      var bloc = el('div', 'chiffre');
      bloc.appendChild(el('dt', null, c[1]));
      bloc.appendChild(el('dd', null, String(p[c[0]])));
      chiffres.appendChild(bloc);
    });
    function ligne(texte, sous, id) {
      var b = el('button', 'demande');
      b.type = 'button';
      b.appendChild(el('span', 'demande__texte', texte));
      b.appendChild(el('span', 'demande__haut', sous));
      if (id) b.addEventListener('click', function () { ouvrir(id); }); else b.disabled = true;
      var li = el('li');
      li.appendChild(b);
      return li;
    }
    var sans = $('sans-reponse');
    vider(sans);
    if (!d.sans_reponse.length) sans.appendChild(el('li', 'vide', 'Aucune sur les 30 derniers jours.'));
    d.sans_reponse.forEach(function (e) {
      sans.appendChild(ligne((e.detail && e.detail.question) || 'Question', heure(e.cree_le), e.conversation_id));
    });
    var recentes = $('recentes');
    vider(recentes);
    if (!d.recentes.length) recentes.appendChild(el('li', 'vide', 'Aucune conversation enregistrée pour le moment.'));
    d.recentes.forEach(function (c) {
      var sous = heure(c.cree_le) + ' · ' + c.nb_questions + (c.nb_questions > 1 ? ' questions' : ' question') + (c.page_chemin ? ' · ' + c.page_chemin : '');
      recentes.appendChild(ligne(c.premiere_question || 'Conversation', sous, c.id));
    });
  }
  function chargerSuivi() {
    return appeler('suivi').then(function (d) { signaler('erreur-suivi', ''); etat.suivi = d; dessinerSuivi(); })
      .catch(function (e) {
        if (e.statut === 401 || e.statut === 429) return demanderCode(messageDe(e));
        signaler('erreur-suivi', messageDe(e));
      });
  }
  document.querySelectorAll('[data-periode]').forEach(function (o) {
    o.addEventListener('click', function () { etat.periode = Number(o.dataset.periode); dessinerSuivi(); });
  });

  /* ---------- Cycle de vie ---------- */
  function arreter() { clearInterval(minuteries.liste); clearInterval(minuteries.conv); }
  function demarrer() {
    arreter();
    minuteries.liste = setInterval(function () { if (!document.hidden) chargerListe(); }, 10000);
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && !$('appli').hidden) { chargerListe(); rafraichirConversation(false); }
  });

  if (!code) demanderCode('');
  else {
    appeler('liste').then(function (d) {
      $('appli').hidden = false;
      recevoirListe(d);
      demarrer();
    }).catch(function (e) { demanderCode(e.statut === 401 ? '' : messageDe(e)); });
  }
})();
