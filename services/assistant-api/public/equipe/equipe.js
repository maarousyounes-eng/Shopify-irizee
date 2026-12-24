/*
  Page interne de l'équipe. Elle ne parle qu'au service : /api/connexion pour
  entrer (e-mail et mot de passe) et /api/equipe pour le reste, avec la
  session gardée sur l'appareil. Le mot de passe, lui, n'est jamais gardé.
  Tout texte venu d'un client est posé avec textContent : rien n'est
  interprété comme du HTML.

  Tant que la page est ouverte, même dans un onglet en arrière-plan, elle
  interroge le service toutes les dix secondes (le navigateur espace ces
  appels quand l'onglet n'est pas affiché). C'est ce signe de vie, avec
  l'interrupteur « Disponible », qui fait dire au site qu'une personne peut
  répondre en direct, et c'est lui qui déclenche le son et la notification
  quand une demande arrive pendant que l'on regarde autre chose.
*/
(function () {
  'use strict';

  var CLE = 'irizee-equipe-session';
  var $ = function (id) { return document.getElementById(id); };
  var session = null;
  try { session = JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (e) {}
  if (!session || typeof session.acces !== 'string') session = null;
  // L'ancien code partagé n'a plus cours.
  try { localStorage.removeItem('irizee-equipe-code'); } catch (e) {}
  function garder(s) {
    session = s && typeof s.acces === 'string' ? s : null;
    try {
      if (session) localStorage.setItem(CLE, JSON.stringify(session));
      else localStorage.removeItem(CLE);
    } catch (e) {}
  }

  var etat = {
    vue: 'demandes', origine: 'demandes', onglet: 'a_repondre', periode: 0, liste: null, suivi: null,
    theme: null, themeNom: '', themeTout: false, questions: null, ouverte: null, dernier: 0, connus: null,
  };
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
    identifiants: 'E-mail ou mot de passe incorrect.',
    session: 'Votre session a pris fin. Reconnectez-vous.',
    email: 'Saisissez votre adresse e-mail.',
    trop_d_essais: "Trop d'essais. Réessayez dans un quart d'heure.",
    trop_de_liens: "Trop d'e-mails demandés. Réessayez dans une heure.",
    mot_de_passe_court: 'Le mot de passe doit faire au moins 8 caractères.',
    mot_de_passe_faible: 'Ce mot de passe est trop simple. Choisissez-en un autre.',
    meme_mot_de_passe: "C'est déjà votre mot de passe. Choisissez-en un autre.",
    lien_expire: 'Ce lien a expiré ou a déjà servi. Demandez-en un nouveau ci-dessous.',
    base_absente: "La base des conversations n'est pas encore branchée dans Vercel.",
  };

  function poster(chemin, corps, jeton) {
    var entetes = { 'Content-Type': 'application/json' };
    if (jeton) entetes.Authorization = 'Bearer ' + jeton;
    return fetch(chemin, { method: 'POST', headers: entetes, body: JSON.stringify(corps) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.ok) return d;
        var e = new Error(d.erreur || 'indisponible');
        e.statut = r.status;
        throw e;
      });
    });
  }

  /* La session dure une heure et se renouvelle seule. Un seul renouvellement
     à la fois : la base n'accepte chaque relance qu'une fois. Seul un refus
     net ferme la session ; une panne de réseau la laisse en place. */
  var relanceEnCours = null;
  function relancer() {
    if (!session || !session.relance) {
      var e = new Error('session');
      e.statut = 401;
      return Promise.reject(e);
    }
    if (!relanceEnCours) {
      relanceEnCours = poster('/api/connexion', { action: 'rafraichir', relance: session.relance })
        .then(garder, function (e) { if (e.statut === 401) garder(null); throw e; })
        .then(function () { relanceEnCours = null; }, function (e) { relanceEnCours = null; throw e; });
    }
    return relanceEnCours;
  }
  function appeler(action, donnees) {
    var corps = Object.assign({ action: action }, donnees || {});
    var bientot = session && session.expire && session.expire - Date.now() < 60000;
    var pret = bientot ? relancer().catch(function () {}) : Promise.resolve();
    return pret.then(function () {
      return poster('/api/equipe', corps, session && session.acces).catch(function (e) {
        if (e.statut !== 401 || !session) throw e;
        return relancer().then(function () { return poster('/api/equipe', corps, session.acces); });
      });
    });
  }
  function messageDe(e) {
    return ERREURS[e.message] || 'Le service ne répond pas. Nouvel essai dans quelques secondes.';
  }

  /* ---------- Connexion ---------- */
  function ouvrirAppli(liste) {
    $('ecran-connexion').hidden = true;
    $('ecran-mdp').hidden = true;
    $('appli').hidden = false;
    // Pose la mise en page de la vue en cours (une ou deux colonnes).
    if (etat.vue !== 'conversation') montrer(etat.vue);
    recevoirListe(liste);
    demarrer();
  }
  function demanderConnexion(message) {
    arreter();
    $('appli').hidden = true;
    $('ecran-mdp').hidden = true;
    $('ecran-connexion').hidden = false;
    signaler('erreur-connexion', message);
    signaler('note-connexion', '');
    $('champ-mdp').value = '';
    ($('champ-email').value ? $('champ-mdp') : $('champ-email')).focus();
  }
  function demanderMotDePasse() {
    arreter();
    $('appli').hidden = true;
    $('ecran-connexion').hidden = true;
    $('ecran-mdp').hidden = false;
    signaler('erreur-mdp', '');
    $('champ-nouveau').value = '';
    $('champ-nouveau').focus();
  }
  function occuper(id, oui) { $(id).disabled = oui; }

  $('form-connexion').addEventListener('submit', function (ev) {
    ev.preventDefault();
    signaler('erreur-connexion', '');
    signaler('note-connexion', '');
    occuper('bouton-connexion', true);
    poster('/api/connexion', { action: 'entrer', email: $('champ-email').value.trim(), mot_de_passe: $('champ-mdp').value })
      .then(function (s) {
        garder(s);
        $('champ-mdp').value = '';
        return appeler('liste').then(ouvrirAppli);
      })
      .catch(function (e) { signaler('erreur-connexion', messageDe(e)); })
      .then(function () { occuper('bouton-connexion', false); });
  });

  $('lien-mdp').addEventListener('click', function () {
    var email = $('champ-email').value.trim();
    signaler('note-connexion', '');
    if (!email) {
      signaler('erreur-connexion', ERREURS.email);
      $('champ-email').focus();
      return;
    }
    signaler('erreur-connexion', '');
    occuper('lien-mdp', true);
    poster('/api/connexion', { action: 'lien', email: email })
      .then(function () {
        signaler('note-connexion', "Si cette adresse est autorisée, un e-mail vient de partir. Ouvrez-le et cliquez sur le lien pour choisir votre mot de passe. Pensez à regarder dans les indésirables.");
      })
      .catch(function (e) { signaler('erreur-connexion', messageDe(e)); })
      .then(function () { occuper('lien-mdp', false); });
  });

  $('form-mdp').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var nouveau = $('champ-nouveau').value;
    if (nouveau.length < 8) return signaler('erreur-mdp', ERREURS.mot_de_passe_court);
    signaler('erreur-mdp', '');
    occuper('bouton-mdp', true);
    poster('/api/connexion', { action: 'mot_de_passe', mot_de_passe: nouveau }, session && session.acces)
      .then(function () {
        $('champ-nouveau').value = '';
        return appeler('liste').then(ouvrirAppli);
      })
      .catch(function (e) {
        if (e.statut === 401) { garder(null); return demanderConnexion(ERREURS.lien_expire); }
        signaler('erreur-mdp', messageDe(e));
      })
      .then(function () { occuper('bouton-mdp', false); });
  });
  $('retour-connexion').addEventListener('click', function () { garder(null); demanderConnexion(''); });

  $('sortir').addEventListener('click', function () {
    var jeton = session && session.acces;
    if (jeton) poster('/api/connexion', { action: 'sortir' }, jeton).catch(function () {});
    garder(null);
    demanderConnexion('');
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-oeil]'), function (bouton) {
    bouton.addEventListener('click', function () {
      var champ = $(bouton.getAttribute('data-oeil'));
      var visible = champ.type === 'password';
      champ.type = visible ? 'text' : 'password';
      bouton.setAttribute('aria-pressed', String(visible));
      bouton.setAttribute('aria-label', visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
    });
  });

  /* ---------- Navigation ---------- */
  /* Sur grand écran, la liste des demandes et la conversation tiennent côte
     à côte, et le menu passe à gauche avec la disponibilité, les alertes et
     la déconnexion. Sur téléphone, rien ne change : un écran à la fois. */
  var large = window.matchMedia('(min-width: 960px)');
  function placer() {
    var demandes = $('ecran-demandes');
    if (large.matches) {
      $('barre-etat').appendChild($('dispo'));
      $('barre-etat').appendChild($('bandeau'));
      $('barre-pied').appendChild($('alertes'));
      $('barre-pied').appendChild($('alertes-etat'));
      $('barre-pied').appendChild($('sortir'));
      $('ecran-conversation').querySelector('.tete').appendChild($('conv-clore'));
    } else {
      demandes.querySelector('.tete').appendChild($('dispo'));
      demandes.insertBefore($('bandeau'), $('erreur-liste'));
      demandes.appendChild($('alertes'));
      demandes.appendChild($('sortir'));
      $('conv-pied').querySelector('.actions').appendChild($('conv-clore'));
    }
  }
  function montrer(vue) {
    etat.vue = vue;
    // Côte à côte : la liste reste visible avec la conversation ouverte
    // depuis elle, et la colonne de droite attend un choix sinon.
    var duo = large.matches && (vue === 'demandes' || (vue === 'conversation' && etat.origine === 'demandes'));
    var sansChoix = duo && vue === 'demandes';
    $('appli').toggleAttribute('data-duo', duo);
    $('ecran-demandes').hidden = !(vue === 'demandes' || duo);
    $('ecran-conversation').hidden = !(vue === 'conversation' || duo);
    $('ecran-conversation').classList.toggle('est-vide', sansChoix);
    $('conv-vide').hidden = !sansChoix;
    $('ecran-suivi').hidden = vue !== 'suivi';
    $('ecran-theme').hidden = vue !== 'theme';
    // Une conversation garde allumée la section d'où elle a été ouverte.
    var section = vue === 'conversation' ? (etat.origine === 'demandes' ? 'demandes' : 'suivi') : vue === 'theme' ? 'suivi' : vue;
    document.querySelectorAll('.barre__lien').forEach(function (b) {
      var actif = b.dataset.vue === section;
      if (actif) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (vue !== 'conversation') { etat.ouverte = null; clearInterval(minuteries.conv); }
    window.scrollTo(0, 0);
    if (vue === 'suivi' || vue === 'theme') $('ecran-' + vue).scrollTop = 0;
    if (duo) dessinerListe();
  }
  placer();
  large.addEventListener('change', function () { placer(); montrer(etat.vue); });
  document.querySelectorAll('.barre__lien').forEach(function (b) {
    b.addEventListener('click', function () {
      montrer(b.dataset.vue);
      if (b.dataset.vue === 'suivi') chargerSuivi(); else chargerListe();
    });
  });
  // Le retour ramène là d'où la conversation a été ouverte : les demandes,
  // le suivi ou un thème.
  $('retour').addEventListener('click', function () {
    var vers = etat.origine || 'demandes';
    montrer(vers);
    if (vers === 'demandes') chargerListe();
  });

  /* ---------- Demandes ---------- */
  function rangDe(c) { return c.etat === 'direct' ? 'en_cours' : c.etat === 'close' ? 'closes' : 'a_repondre'; }

  function carteDemande(c) {
    var b = el('button', 'demande' + (c.equipe_lu ? '' : ' non-lue') + (c.id === etat.ouverte ? ' est-ouverte' : ''));
    b.type = 'button';
    if (c.id === etat.ouverte) b.setAttribute('aria-current', 'true');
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
    else if (c.email) bas.appendChild(el('span', 'badge badge--orange', 'Parti, réponse par e-mail'));
    else bas.appendChild(el('span', 'badge', "Parti sans laisser d'e-mail"));
    b.appendChild(bas);
    b.addEventListener('click', function () { ouvrir(c.id); });
    var li = el('li');
    li.appendChild(b);
    return li;
  }

  // Range la liste sur l'onglet où se trouve la conversation ouverte.
  function suivreOuverte() {
    var d = etat.liste;
    if (!d || !etat.ouverte) return;
    var c = d.demandes.concat(d.closes).filter(function (x) { return x.id === etat.ouverte; })[0];
    if (c && rangDe(c) !== etat.onglet) { etat.onglet = rangDe(c); dessinerListe(); }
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
    $('barre-etat').classList.toggle('est-dispo', Boolean(d.disponible));
    bandeau.textContent = d.disponible
      ? 'Les clients voient : « Une personne vous répond ici. » Gardez cette page ouverte, même dans un autre onglet : fermée plus de deux minutes, ils sont orientés vers l\'e-mail.'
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
    montrerAlertes();
  }
  function montrerAlertes() {
    var droit = 'Notification' in window ? Notification.permission : '';
    $('alertes').hidden = droit !== 'default';
    $('alertes-etat').hidden = droit !== 'granted';
  }

  function chargerListe() {
    return appeler('liste').then(recevoirListe).catch(function (e) {
      if (e.statut === 401) return demanderConnexion(messageDe(e));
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
    Notification.requestPermission().then(montrerAlertes);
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
    presence.textContent = c.etat === 'close' ? 'Demande close' : c.sur_le_site ? 'Sur le site en ce moment' : c.email ? 'Parti du site : répondez par e-mail' : "Parti du site sans laisser d'e-mail";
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
    if (d.messages.length) {
      window.scrollTo(0, document.body.scrollHeight);
      // Sur grand écran, c'est le fil qui défile, pas la page.
      $('conv-corps').scrollTop = $('conv-corps').scrollHeight;
    }
  }

  function rafraichirConversation(premier) {
    var id = etat.ouverte;
    if (!id) return;
    return appeler('lire', { id: id, apres: premier ? 0 : etat.dernier }).then(function (d) {
      if (etat.ouverte !== id) return;
      signaler('erreur-conv', '');
      dessinerConversation(d, premier);
    }).catch(function (e) {
      if (e.statut === 401) return demanderConnexion(messageDe(e));
      signaler('erreur-conv', messageDe(e));
    });
  }

  function ouvrir(id) {
    if (etat.vue !== 'conversation') etat.origine = etat.vue;
    etat.ouverte = id;
    etat.dernier = 0;
    montrer('conversation');
    etat.ouverte = id;
    dessinerListe();
    // Côte à côte, la liste doit montrer tout de suite que la demande est lue.
    var lue = rafraichirConversation(true);
    if (large.matches && lue) lue.then(chargerListe);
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
      // Côte à côte, la liste suit : la demande passe dans « En cours ».
      if (large.matches) chargerListe().then(suivreOuverte);
      return rafraichirConversation(false);
    }).catch(function (e) { signaler('erreur-conv', messageDe(e)); })
      .then(function () { bouton.disabled = false; });
  });
  $('conv-clore').addEventListener('click', function () {
    if (!etat.ouverte) return;
    appeler('clore', { id: etat.ouverte }).then(function () { montrer('demandes'); etat.onglet = 'a_repondre'; chargerListe(); })
      .catch(function (e) { signaler('erreur-conv', messageDe(e)); });
  });

  /* ---------- Suivi des questions, par thème ---------- */
  var CHIFFRES = [
    ['conversations', 'Conversations'], ['questions', 'Questions posées'],
    ['sans_reponse', 'Sans réponse'], ['relais', 'Demandes de relais'],
    ['cartes', 'Cartes de soin affichées'], ['clics', 'Clics sur une carte'],
    ['paniers', 'Ajouts au panier'], ['commandes', 'Suivis de commande'],
  ];
  var CHIFFRES_THEME = [
    ['questions', 'Questions'], ['sans_reponse', 'Sans réponse'],
    ['relais', 'Demandes de relais'], ['paniers', 'Ajouts au panier'],
  ];
  var JOURS = [7, 30];
  var AVEC_REPONSE_VISIBLES = 3;

  function quand(iso) {
    var d = new Date(iso);
    var h = d.toLocaleTimeString('fr-FR', { hour: 'numeric', minute: '2-digit' }).replace(':', ' h ');
    return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + h;
  }
  function lieu(chemin) {
    if (!chemin) return '';
    if (chemin === '/') return 'accueil';
    var m = chemin.match(/^\/(products|pages|blogs)\/(.+)$/);
    if (!m) return chemin;
    return (m[1] === 'products' ? 'fiche ' : m[1] === 'pages' ? 'page ' : 'article ') + m[2].split('/').pop();
  }
  function badge(texte, sorte) { return el('span', 'badge' + (sorte ? ' badge--' + sorte : ''), texte); }
  function poserChiffres(cible, liste, valeurs) {
    vider(cible);
    liste.forEach(function (c) {
      var bloc = el('div', 'chiffre');
      bloc.appendChild(el('dt', null, c[1]));
      bloc.appendChild(el('dd', null, String(valeurs[c[0]] || 0)));
      cible.appendChild(bloc);
    });
  }
  /* Une question ou une conversation : au toucher, la conversation s'ouvre. */
  function ligneQuestion(texte, sous, badges, conversation) {
    var b = el('button', 'demande');
    b.type = 'button';
    b.appendChild(el('span', 'demande__texte', texte));
    b.appendChild(el('span', 'demande__haut', sous));
    var bas = el('span', 'demande__bas');
    badges.forEach(function (x) { bas.appendChild(x); });
    b.appendChild(bas);
    if (conversation) b.addEventListener('click', function () { ouvrir(conversation); }); else b.disabled = true;
    var li = el('li');
    li.appendChild(b);
    return li;
  }

  function dessinerSuivi() {
    var d = etat.suivi;
    if (!d) return;
    document.querySelectorAll('[data-periode]').forEach(function (o) {
      o.setAttribute('aria-selected', String(Number(o.dataset.periode) === etat.periode));
    });
    var p = d.periodes[etat.periode];
    var themes = p.themes || [];

    // D'abord ce qui demande une action : les thèmes où des questions sont
    // restées sans réponse.
    var manques = themes.filter(function (t) { return t.sans_reponse > 0; })
      .sort(function (a, b) { return b.sans_reponse - a.sans_reponse; });
    var lignes = $('a-completer-lignes');
    vider(lignes);
    $('a-completer').hidden = !manques.length;
    manques.forEach(function (t) {
      var b = el('button', 'alerte__ligne');
      b.type = 'button';
      b.appendChild(el('b', null, t.nom));
      b.appendChild(el('span', null, t.sans_reponse + ' sans réponse sur ' + t.questions));
      b.addEventListener('click', function () { ouvrirTheme(t.id); });
      lignes.appendChild(b);
    });

    $('titre-themes').textContent = 'Thèmes des questions · ' + p.questions;
    var liste = $('themes');
    vider(liste);
    if (!themes.length) liste.appendChild(el('li', 'vide', 'Aucune question sur cette période.'));
    var max = themes.reduce(function (m, t) { return Math.max(m, t.questions); }, 1);
    themes.forEach(function (t) {
      var b = el('button', 'theme');
      b.type = 'button';
      var haut = el('span', 'theme__haut');
      haut.appendChild(el('span', 'theme__nom', t.nom));
      haut.appendChild(el('span', 'theme__nb', String(t.questions)));
      b.appendChild(haut);
      var barre = el('span', 'theme__barre');
      var trait = el('i');
      trait.style.width = (t.questions ? Math.max(4, Math.round((t.questions / max) * 100)) : 0) + '%';
      barre.appendChild(trait);
      b.appendChild(barre);
      var bas = el('span', 'theme__bas');
      if (t.sans_reponse) bas.appendChild(badge(t.sans_reponse + ' sans réponse', 'orange'));
      if (t.relais) bas.appendChild(badge(t.relais + ' relais'));
      if (t.paniers) bas.appendChild(badge(t.paniers + (t.paniers > 1 ? ' ajouts au panier' : ' ajout au panier'), 'vert'));
      b.appendChild(bas);
      b.addEventListener('click', function () { ouvrirTheme(t.id); });
      var li = el('li');
      li.appendChild(b);
      liste.appendChild(li);
    });

    poserChiffres($('chiffres'), CHIFFRES, p);

    var recentes = $('recentes');
    vider(recentes);
    if (!d.recentes.length) recentes.appendChild(el('li', 'vide', 'Aucune conversation enregistrée pour le moment.'));
    d.recentes.forEach(function (c) {
      var sous = quand(c.cree_le) + ' · ' + c.nb_questions + (c.nb_questions > 1 ? ' questions' : ' question') +
        (c.page_chemin ? ' · ' + lieu(c.page_chemin) : '');
      var badges = [badge(c.theme)];
      if (c.panier) badges.push(badge('Ajout au panier', 'vert'));
      if (c.relais) badges.push(badge('Relais'));
      recentes.appendChild(ligneQuestion(c.premiere_question || 'Conversation', sous, badges, c.id));
    });
  }
  function chargerSuivi() {
    return appeler('suivi').then(function (d) {
      signaler('erreur-suivi', '');
      etat.suivi = d;
      dessinerSuivi();
      if (etat.vue === 'theme') dessinerTheme();
    }).catch(function (e) {
      if (e.statut === 401) return demanderConnexion(messageDe(e));
      signaler('erreur-suivi', messageDe(e));
    });
  }
  document.querySelectorAll('[data-periode]').forEach(function (o) {
    o.addEventListener('click', function () { etat.periode = Number(o.dataset.periode); dessinerSuivi(); });
  });

  /* Un thème ouvert : ses chiffres, puis ses questions, celles restées sans
     réponse en premier. */
  function dessinerTheme() {
    if (!etat.suivi || !etat.theme) return;
    var p = etat.suivi.periodes[etat.periode];
    var t = (p.themes || []).filter(function (x) { return x.id === etat.theme; })[0] || { nom: etat.themeNom || '' };
    etat.themeNom = t.nom;
    $('theme-nom').textContent = t.nom;
    $('theme-periode').textContent = JOURS[etat.periode] + ' derniers jours';
    poserChiffres($('theme-chiffres'), CHIFFRES_THEME, t);

    var sans = $('theme-sans');
    var avec = $('theme-avec');
    var plus = $('theme-plus');
    vider(sans);
    vider(avec);
    var questions = etat.questions || [];
    var sansReponse = questions.filter(function (q) { return q.sans_reponse; });
    var avecReponse = questions.filter(function (q) { return !q.sans_reponse; });
    function poser(cible, q) {
      var sous = quand(q.cree_le) + (q.page_chemin ? ' · ' + lieu(q.page_chemin) : '');
      cible.appendChild(ligneQuestion(q.texte, sous, q.relais ? [badge('Relais')] : [], q.conversation));
    }
    $('theme-titre-sans').hidden = !sansReponse.length;
    $('theme-titre-sans').textContent = 'Sans réponse · ' + sansReponse.length;
    sansReponse.forEach(function (q) { poser(sans, q); });
    $('theme-titre-avec').hidden = !avecReponse.length;
    $('theme-titre-avec').textContent = 'Avec réponse · ' + avecReponse.length;
    var visibles = etat.themeTout ? avecReponse : avecReponse.slice(0, AVEC_REPONSE_VISIBLES);
    visibles.forEach(function (q) { poser(avec, q); });
    var restent = avecReponse.length - visibles.length;
    plus.hidden = restent <= 0;
    plus.textContent = restent > 1 ? 'Voir les ' + restent + ' autres' : "Voir l'autre";
    if (etat.questions && !questions.length) avec.appendChild(el('li', 'vide', 'Aucune question sur cette période.'));
  }
  function ouvrirTheme(id) {
    etat.theme = id;
    etat.themeNom = '';
    etat.themeTout = false;
    etat.questions = null;
    montrer('theme');
    dessinerTheme();
    appeler('theme', { theme: id, jours: JOURS[etat.periode] }).then(function (d) {
      if (etat.theme !== id) return;
      signaler('erreur-theme', '');
      etat.questions = d.questions;
      dessinerTheme();
    }).catch(function (e) {
      if (e.statut === 401) return demanderConnexion(messageDe(e));
      signaler('erreur-theme', messageDe(e));
    });
  }
  $('theme-plus').addEventListener('click', function () { etat.themeTout = true; dessinerTheme(); });
  $('retour-theme').addEventListener('click', function () { montrer('suivi'); });

  /* ---------- Cycle de vie ---------- */
  function arreter() { clearInterval(minuteries.liste); clearInterval(minuteries.conv); }
  function demarrer() {
    arreter();
    // Sans condition sur l'affichage : un onglet en arrière-plan doit
    // continuer à donner signe de vie et à sonner quand une demande arrive.
    minuteries.liste = setInterval(chargerListe, 10000);
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && !$('appli').hidden) { chargerListe(); rafraichirConversation(false); }
  });

  /* Arrivée par le lien reçu par e-mail : la session est dans l'adresse,
     après le #. On la garde, on nettoie l'adresse, et on fait choisir le
     mot de passe. Un lien expiré arrive avec une erreur à la place. */
  var arrivee = new URLSearchParams(location.hash.replace(/^#/, ''));
  if (arrivee.get('access_token') || arrivee.get('error') || arrivee.get('error_code')) {
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }
  if (arrivee.get('access_token') && arrivee.get('refresh_token')) {
    var fin = Number(arrivee.get('expires_at')) * 1000 || Date.now() + (Number(arrivee.get('expires_in')) || 3600) * 1000;
    garder({ acces: arrivee.get('access_token'), relance: arrivee.get('refresh_token'), expire: fin });
    demanderMotDePasse();
  } else if (arrivee.get('error') || arrivee.get('error_code')) {
    demanderConnexion(ERREURS.lien_expire);
  } else if (!session) {
    demanderConnexion('');
  } else {
    appeler('liste').then(ouvrirAppli).catch(function (e) {
      demanderConnexion(e.statut === 401 ? '' : messageDe(e));
    });
  }
})();
