/* Écrans de l'appli. Les données et la parenté sont dans core.js. */
(function () {
'use strict';
var APPLI = 'Oumborik Arbre Généalogique', SIGNATURE = '<p class="sign">' + APPLI + '<br>Créée par <b>Abdoul Nasser Boubacar Oumborik</b></p>';
var O = window.ArbreOutils, $ = function (s, e) { return (e || document).querySelector(s); };
var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
var ICO = {
  back: 'M15 5l-7 7 7 7', x: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', edit: 'M4 20h4L19 9l-4-4L4 16z',
  arbre: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4', gens: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-7 7-7s7 3 7 7M16 3.5a4 4 0 010 7M18 14.5c2.500 1 4 3.300 4 6.500',
  part: 'M12 15V3M7 8l5-5 5 5M5 14v7h14v-7', cible: 'M12 19a7 7 0 100-14 7 7 0 000 14zM12 2v5M12 17v5M2 12h5M17 12h5'
};
function ico(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICO[n] + '"/></svg>'; }
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

/* ---- enregistrement : téléphone, ou navigateur pour les essais ---- */
var T = window.Telephone || {
  charger: function () { return localStorage.arbre || ''; },
  enregistrer: function (j) { localStorage.arbre = j; return true; },
  photo: function (i) { return localStorage['photo-' + i] || ''; },
  enregistrerPhoto: function (i, d) { localStorage['photo-' + i] = d; return true; },
  partager: function (j) { window.__partage = j; return true; },
  copie: function (j) { window.__copie = j; window.copieFaite(true); },
  recu: function () { return ''; }
};
/* Version d'essai dans un navigateur (web/) : pas d'envoi direct, on enregistre un fichier. */
var WEB = !!window.VERSION_WEB;
/* Version en ligne (enligne/) : arbre commun, chacun tient sa propre fiche. */
var EL = !!window.EN_LIGNE;
function peut(id) { return !EL || T.peut(A.resolve(id)); }
function admin() { return !EL || T.admin(); }
var A, moi = '', ignores = {}, pile = [], photos = new Map();
var arbre = { mode: 'bas', foc: '', racine: '', z: 1 };

function garder() {
  if (!T.enregistrer(JSON.stringify({ db: A.db, moi: moi, ignores: ignores })))
    toast('Attention : l’enregistrement a échoué. Vérifiez l’espace libre du téléphone.');
}
function photo(id) {
  var p = A.get(id); if (!p || !(p.photo > 0)) return '';
  id = A.resolve(id);
  var k = id + p.photo, d = photos.get(k);
  if (d === undefined) {
    d = T.photo(id);
    if (!/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(d)) d = '';
    photos.set(k, d);
    if (photos.size > 300) photos.delete(photos.keys().next().value);
  }
  return d;
}

/* ---- textes ---- */
function nom(id) { var p = A.get(id); return p ? (p.prenom + ' ' + p.nom).trim() || 'Parent à compléter' : ''; }
function date(d) {
  if (!d) return '';
  var s = d.split('-');
  return (s[2] ? (s[2] === '01' ? '1er' : +s[2]) + ' ' : '') + (s[1] ? MOIS[s[1] - 1] + ' ' : '') + s[0];
}
function ans(p) { var a = p.dn ? p.dn.slice(0, 4) : '', b = p.dc ? p.dc.slice(0, 4) : ''; return p.dd ? (a || '?') + ' – ' + (b || '†') : a; }
function av(id, cl) {
  var p = A.get(id), d = photo(id);
  return '<span class="av ' + (cl || '') + '">' + (d ? '<img alt="" src="' + d + '">' : esc(((p.prenom[0] || '') + (p.nom[0] || '')).toUpperCase() || '?')) + '</span>';
}
function maj(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
var kinCache = { ix: null };
function lien(id) {
  if (!moi || !A.get(moi)) return '';
  var m = A.resolve(moi);
  if (id === m) return 'Vous';
  if (kinCache.ix !== A.ix() || kinCache.m !== m) kinCache = { ix: A.ix(), m: m, k: A.kin(m) };
  var l = kinCache.k.get(id);
  if (!l) return '';
  return l === 'autre parent de vos enfants' ? maj(l) : 'Votre ' + l;
}
function row(id, act, sub, extra) {
  return '<div class="row ' + (A.resolve(moi) === id ? 'me' : '') + '"><button style="display:contents" data-a="' + act + '" data-id="' + id + '">' + av(id) +
    '<span><b>' + esc(nom(id)) + '</b><small>' + esc(sub === undefined ? [lien(id), ans(A.get(id))].filter(Boolean).join(' · ') : sub) + '</small></span></button>' + (extra || '') + '</div>';
}
function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 4500); }
var modalOui = null;
function modal(html) { $('#modal').innerHTML = '<div role="dialog" aria-modal="true">' + html + '</div>'; }
function fermer() { $('#modal').innerHTML = ''; modalOui = null; }
function confirmer(titre, texte, oui, f, danger) {
  modal('<h2>' + esc(titre) + '</h2><p>' + esc(texte) + '</p><button class="btn p" ' + (danger ? 'style="background:var(--bad)" ' : '') + 'data-a="oui">' + esc(oui) + '</button><button class="btn" data-a="fermer">Annuler</button>');
  modalOui = f;
}

/* ---- navigation ---- */
function aller(v) { retenir(); pile.push(v); dessiner(); }
function retenir() { var m = $('main'), c = pile[pile.length - 1]; if (m && c) c.y = m.scrollTop; }
function racine(v) { pile = [{ v: v }]; dessiner(); }
window.retour = function () {
  if ($('#modal').innerHTML) { fermer(); return true; }
  if (pile.length > 1) { pile.pop(); dessiner(); return true; }
  if (pile[0] && pile[0].v !== 'accueil') { racine('accueil'); return true; }
  return false;
};
function tete(t, back, extra) {
  return '<header>' + (back ? '<button data-a="retour" aria-label="Retour">' + ico('back') + '</button>' : '') + '<h1>' + (back || t === APPLI ? '' : '<small>' + APPLI + '</small>') + esc(t) + '</h1>' + (extra || '') + '</header>';
}
function bas(v) { return window.Barre(v, { deconnexion: EL }); }
function connu() { return !!(moi && A.get(moi)); }
var V = {};
function dessiner() {
  while (pile.length > 1 && pile[pile.length - 1].id && !A.get(pile[pile.length - 1].id)) pile.pop();
  var c = pile[pile.length - 1];
  $('#app').innerHTML = V[c.v](c);
  if (c.v === 'arbre') poser();
  var m = $('main'); if (m && c.y) m.scrollTop = c.y;
}

V.accueil = function () { return window.Accueil.maison({ alertes: demandes().length + doublons().length, deconnexion: EL }); };
V.apropos = function () {
  return tete('À propos') + '<main>' + window.Accueil.apropos(EL ? 'ligne' : WEB ? 'web' : 'tel') + '<button class="btn" data-a="reglages" style="margin:0">Réglages et partage</button></main>' + bas('apropos');
};
V.qui = function (c) {
  return tete('Qui êtes-vous ?', pile.length > 1) + '<main><p>Touchez votre nom si vous êtes déjà dans l’arbre.</p>' + chercheur(c, 'cestmoi') +
    '<button class="btn p" data-a="inscrire">Je n’y suis pas : créer ma fiche</button></main>';
};
function chercheur(c, act) {
  return '<input type="search" data-q="' + act + '" placeholder="Chercher un nom" aria-label="Chercher un nom" value="' + esc(c.q || '') + '" style="margin:0 0 12px"><div id="liste">' + liste(c, act) + '</div>';
}
function liste(c, act) {
  var q = O.norm(c.q), l = A.all().filter(function (i) {
    if (act !== 'fiche' && A.isBlank(i)) return false;
    if (EL && act === 'cestmoi' && T.pris(i)) return false;
    if (c.exclu && c.exclu.indexOf(i) >= 0) return false;
    var p = A.get(i);
    return !q || O.norm(p.prenom + p.nom).indexOf(q) >= 0 || O.norm(p.nom + p.prenom).indexOf(q) >= 0;
  }).sort(function (a, b) { a = A.get(a); b = A.get(b); return (a.nom || '\uffff').localeCompare(b.nom || '\uffff', 'fr') || a.prenom.localeCompare(b.prenom, 'fr'); });
  if (!l.length) return '<p class="soft">Personne ne correspond.</p>';
  var max = c.max || 100;
  return l.slice(0, max).map(function (i) { return row(i, act); }).join('') + (l.length > max ? '<button class="btn" data-a="plus" data-act="' + act + '">Afficher la suite (' + (l.length - max) + ')</button>' : '');
}
V.gens = function (c) {
  var n = A.all().filter(function (i) { return !A.isBlank(i); }).length;
  return tete('Famille (' + n + ')') + '<main><div class="add" style="margin-bottom:14px"><button class="btn" data-a="familles">Voir par famille</button><button class="btn p" data-a="membre">Ajouter un membre</button></div>' + chercheur(c, 'fiche') + '</main>' + bas('gens');
};

V.fiche = function (c) {
  var id = c.id = A.resolve(c.id), p = A.get(id), g = A.groups(id), w = A.warning(id), h = '';
  function sect(t, l, type) {
    if (!l.length) return;
    h += '<h3>' + t + (l.length > 1 ? ' (' + l.length + ')' : '') + '</h3>' + l.map(function (i) {
      return row(i, 'fiche', undefined, type ? '<button class="x" data-a="delier" data-t="' + type + '" data-id="' + i + '" aria-label="Retirer ce lien avec ' + esc(nom(i)) + '">' + ico('x') + '</button>' : '');
    }).join('');
  }
  var ps = A.parents(id), sp = A.spouses(id);
  sect('Parents', ps, 'parent');
  sect('Conjoint', sp, 'conjoint');
  sect('Autre parent des enfants', A.partners(id).filter(function (i) { return sp.indexOf(i) < 0; }));
  sect('Frères et sœurs', A.siblings(id));
  sect('Enfants', A.children(id), 'enfant');
  sect('Grands-parents et ancêtres', g.grandsParents); sect('Petits-enfants et descendants', g.petitsEnfants);
  sect('Oncles et tantes', g.oncles); sect('Neveux et nièces', g.neveux); sect('Cousins et cousines', g.cousins);
  var plein = ps.filter(function (i) { return !A.isBlank(i); }).length >= 2;
  var ne = p.dn || p.ln ? 'Naissance : ' + [date(p.dn), p.ln].filter(Boolean).join(', ') : 'Naissance non renseignée';
  return tete('Fiche', true, peut(id) ? '<button data-a="modifier" data-id="' + id + '" aria-label="Modifier la fiche">' + ico('edit') + '</button>' : '') + '<main><div class="hero">' + av(id, 'xl') +
    '<h2>' + esc(nom(id)) + '</h2>' + (lien(id) ? '<span class="tag">' + esc(lien(id)) + '</span>' : '') + '<p style="margin:4px 0 0">' + esc(ne) + '</p>' +
    (p.dd ? '<p style="margin:0">' + esc(g2(p.sexe, 'Décédé', 'Décédée', 'Décès') + (p.dc ? ' : ' + date(p.dc) : '')) + '</p>' : '') + '</div>' +
    (peut(id) ? '' : '<p class="soft" style="text-align:center">Ce membre est inscrit : lui seul, ou l’administrateur, peut modifier sa fiche.</p>') +
    (w ? '<div class="warn">' + esc(w) + '</div>' : '') +
    (A.isBlank(id) ? '<button class="btn p" data-a="modifier" data-id="' + id + '" style="margin:0 0 14px">Compléter cette fiche</button>' : '') +
    '<div class="box"><h2>Ajouter</h2><div class="add">' +
    (plein ? '' : '<button class="btn" data-a="ajouter" data-r="parent">Un parent</button>') +
    '<button class="btn" data-a="ajouter" data-r="fratrie">Un frère, une sœur</button><button class="btn" data-a="ajouter" data-r="enfant">Un enfant</button><button class="btn" data-a="ajouter" data-r="conjoint">Un conjoint</button></div></div>' +
    '<button class="btn" data-a="centrer" style="margin:0">Voir dans l’arbre</button>' + h +
    (!peut(id) ? '' : '<h3>Gérer</h3><button class="btn" data-a="fusion" style="margin-top:0">Fusionner avec un doublon</button>') +
    (id === A.resolve(moi) || !peut(id) ? '' : '<button class="btn bad" data-a="supprimer">Supprimer cette fiche</button>') + '</main>';
};
function g2(s, h, f, n) { return s === 'H' ? h : s === 'F' ? f : n; }

/* ---- formulaire ---- */
function champDate(k, d) {
  var s = (d || '').split('-');
  return '<div class="date"><input type="number" inputmode="numeric" id="' + k + 'j" placeholder="Jour" aria-label="Jour" value="' + (s[2] ? +s[2] : '') + '"><select id="' + k + 'm" aria-label="Mois"><option value="">Mois</option>' +
    MOIS.map(function (m, i) { return '<option value="' + (i + 1) + '"' + (+s[1] === i + 1 ? ' selected' : '') + '>' + m + '</option>'; }).join('') +
    '</select><input type="number" inputmode="numeric" id="' + k + 'a" placeholder="Année" aria-label="Année" value="' + (s[0] || '') + '"></div>';
}
function lireDate(k) {
  var j = $('#' + k + 'j').value.trim(), m = $('#' + k + 'm').value, a = $('#' + k + 'a').value.trim();
  if (!j && !m && !a) return '';
  if (!/^\d{4}$/.test(a) || a < '1000') throw new Error('Écrivez l’année avec 4 chiffres. Si vous l’ignorez, laissez toute la date vide.');
  if (j && !m) throw new Error('Choisissez aussi le mois.');
  if (j && (!/^\d+$/.test(j) || +j < 1 || +j > new Date(+a, +m, 0).getDate())) throw new Error('Ce jour n’existe pas dans ce mois.');
  var z = function (n) { return ('0' + n).slice(-2); }, d = a + (m ? '-' + z(m) : '') + (j ? '-' + z(j) : ''), n = new Date();
  if (d > (n.getFullYear() + '-' + z(n.getMonth() + 1) + '-' + z(n.getDate())).slice(0, d.length)) throw new Error('Cette date est dans le futur.');
  return d;
}
var TITRE = { parent: 'Ajouter un parent', fratrie: 'Ajouter un frère, une sœur', enfant: 'Ajouter un enfant', conjoint: 'Ajouter un conjoint' };
function chips(name, opts, val) {
  return '<div class="chips" role="group">' + opts.map(function (o) { return '<button type="button" class="chip ' + (o[0] === val ? 'on' : '') + '" aria-pressed="' + (o[0] === val) + '" data-a="chip" data-n="' + name + '" data-val="' + o[0] + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
}
function options(c) {
  /* Questions propres au lien ajouté, communes à la création et au choix d'une fiche existante. */
  var h = '';
  if (c.r === 'enfant') {
    var ps = A.partners(c.de).filter(function (i) { return !A.isBlank(i); });
    if (ps.length) h = '<fieldset><legend>Avec quel autre parent ?</legend>' + chips('autre', ps.map(function (i) { return [i, nom(i)]; }).concat([['', 'Autre ou inconnu']]), c.autre) + '</fieldset>';
  }
  if (c.r === 'fratrie') {
    var pa = A.parents(c.de);
    if (pa.length === 2) h = '<fieldset><legend>Quels parents en commun ?</legend>' + chips('via', [['', 'Les deux']].concat(pa.map(function (i) { return [i, 'Seulement ' + nom(i)]; })), c.via) + '</fieldset>';
  }
  if (c.r === 'parent') {
    var f = fratrieSansParent(c.de);
    if (f.length) h = '<label class="check"><input type="checkbox" id="aussi" ' + (c.aussi ? 'checked' : '') + '><span>Aussi parent de ' + esc(f.map(nom).join(', ')) + '</span></label>';
  }
  return h;
}
function parentVide(id) { return A.parents(id).filter(A.isBlank, A)[0]; }
function fratrieSansParent(id) {
  if (parentVide(id)) return [];
  return A.siblings(id).filter(function (s) { return A.parents(s).length === 1 && A.parents(id).length === 1; });
}
V.form = function (c) {
  var p = c.p, t = c.r ? TITRE[c.r] : c.id ? 'Modifier la fiche' : 'Ma fiche';
  var autres = c.r && A.all().some(function (i) { return exclus(c).indexOf(i) < 0 && !A.isBlank(i); });
  return tete(t, true) + '<main>' + (c.r ? '<p>Pour <b>' + esc(nom(c.de)) + '</b></p>' : '') +
    (autres ? '<button class="btn" data-a="existant" style="margin:0 0 16px">Choisir quelqu’un déjà dans l’arbre</button>' : '') +
    '<div class="hero"><button data-a="photo" aria-label="Choisir une photo"><span class="av xl">' + (c.img ? '<img alt="" src="' + c.img + '">' : '<span style="font-size:15px">Photo</span>') + '</span></button>' +
    (c.img ? '<br><button class="chip" style="display:inline-flex;margin-top:8px" data-a="sansphoto">Retirer la photo</button>' : '<p class="soft" style="margin:6px 0 0">Facultatif. Touchez pour choisir.</p>') + '</div>' +
    '<label class="f">Prénom<input type="text" id="prenom" maxlength="80" autocapitalize="words" autocomplete="off" value="' + esc(p.prenom) + '"></label>' +
    '<label class="f">Nom<input type="text" id="nom" maxlength="80" autocapitalize="words" autocomplete="off" value="' + esc(p.nom) + '"></label>' +
    '<fieldset><legend>Sexe</legend>' + chips('sexe', [['H', 'Homme'], ['F', 'Femme'], ['', 'Non précisé']], p.sexe) + '</fieldset>' +
    '<fieldset><legend>Date de naissance</legend>' + champDate('n', p.dn) + (c.moi ? '' : '<p class="soft" style="margin:6px 0 0">L’année seule suffit. Laissez vide si vous l’ignorez.</p>') + '</fieldset>' +
    '<label class="f">Lieu de naissance<input type="text" id="ln" maxlength="120" autocapitalize="words" autocomplete="off" value="' + esc(p.ln) + '"></label>' +
    (c.moi ? '' : '<label class="check"><input type="checkbox" id="dd" ' + (p.dd ? 'checked' : '') + '><span>Personne décédée</span></label><fieldset id="deces" ' + (p.dd ? '' : 'hidden') + '><legend>Date du décès</legend>' + champDate('d', p.dc) + '</fieldset>') +
    options(c) + '<p class="err" id="err" role="alert"></p><button class="btn p" data-a="valider" style="margin:0 0 24px">Enregistrer</button></main>';
};
function lireForm(c, strict) {
  var p = c.p;
  p.prenom = $('#prenom').value.trim(); p.nom = $('#nom').value.trim(); p.ln = $('#ln').value.trim();
  if ($('#aussi')) c.aussi = $('#aussi').checked;
  if ($('#dd')) p.dd = $('#dd').checked ? 1 : 0;
  function d(k) { if (strict) return lireDate(k); try { return lireDate(k); } catch (e) { return p[k === 'n' ? 'dn' : 'dc']; } }
  p.dn = d('n');
  if ($('#dj')) p.dc = p.dd ? d('d') : '';
  if (!strict) return;
  if (!p.prenom || !p.nom) throw new Error('Le prénom et le nom sont nécessaires.');
  if (c.moi && (!p.dn || !p.ln)) throw new Error('Indiquez votre date et votre lieu de naissance.');
  if (p.dc && p.dn && p.dc.slice(0, Math.min(p.dc.length, p.dn.length)) < p.dn.slice(0, Math.min(p.dc.length, p.dn.length))) throw new Error('Le décès est avant la naissance.');
}
function ouvrirForm(o) {
  o.v = 'form';
  var s = o.id ? A.get(o.id) : {};
  o.p = { prenom: s.prenom || '', nom: s.nom || '', sexe: s.sexe || '', dn: s.dn || '', ln: s.ln || '', dd: s.dd || 0, dc: s.dc || '' };
  o.img = o.id ? photo(o.id) : ''; o.img0 = o.img;
  if (o.r) {
    var de = A.get(o.de), pr = A.parents(o.de).filter(function (i) { return !A.isBlank(i); });
    if (o.r === 'fratrie' || (o.r === 'enfant' && de.sexe === 'H')) o.p.nom = de.nom;
    if (o.r === 'parent') { if (pr.length) o.p.sexe = { H: 'F', F: 'H' }[A.get(pr[0]).sexe] || ''; o.aussi = true; }
    var pt = A.partners(o.de).filter(function (i) { return !A.isBlank(i); });
    o.autre = o.r === 'enfant' && pt.length === 1 ? pt[0] : ''; o.via = '';
  }
  aller(o);
}
/* Personnes qui ne peuvent pas recevoir ce lien. */
function exclus(c) {
  var de = c.de, r = [de];
  if (c.r === 'parent') A.all().forEach(function (i) { if (A.isAncestor(de, i)) r.push(i); });
  if (c.r === 'enfant') A.all().forEach(function (i) { if (A.isAncestor(i, de) || A.parents(i).filter(function (x) { return !A.isBlank(x); }).length > 1) r.push(i); });
  if (c.r === 'fratrie') A.all().forEach(function (i) { if (A.isAncestor(i, de) || A.isAncestor(de, i)) r.push(i); });
  return r.concat(c.r === 'parent' ? A.parents(de) : c.r === 'enfant' ? A.children(de) : c.r === 'conjoint' ? A.spouses(de) : A.siblings(de));
}
/* Pose le lien entre c.de et la personne x (nouvelle ou existante). */
function relier(c, x) {
  var de = c.de;
  if (c.r === 'parent') {
    var b = parentVide(de), f = c.aussi ? fratrieSansParent(de) : [];
    if (b) A.fuse(x, b); else { A.addParentLink(x, de); f.forEach(function (s) { if (A.canParent(x, s) && A.parents(s).indexOf(x) < 0) A.addParentLink(x, s); }); }
  } else if (c.r === 'enfant') {
    var bx = parentVide(x);
    if (bx && A.canParent(de, bx) && !A.isAncestor(bx, de) && !A.isAncestor(de, bx)) A.fuse(de, bx); else A.addParentLink(de, x);
    if (c.autre && A.parents(x).length < 2 && A.canParent(c.autre, x) && A.parents(x).indexOf(c.autre) < 0) A.addParentLink(c.autre, x);
  } else if (c.r === 'conjoint') A.addSpouse(de, x);
  else A.addSibling(de, x, c.via ? [c.via] : null);
}
V.choisir = function (c) {
  return tete(c.fusion ? 'Choisir le doublon' : 'Choisir une personne', true) + '<main>' + (c.fusion ? '<p>Quelle fiche désigne la même personne que <b>' + esc(nom(c.fusion)) + '</b> ?</p>' : options(c.f)) + chercheur(c, 'choisi') + '</main>';
};

/* ---- familles, ajout guidé, statistiques, rapports ---- */
function vrais() { return A.all().filter(function (i) { return !A.isBlank(i); }); }
function rien(t, back, v) { return tete(t, back) + '<main><div class="box centre"><h2>L’arbre est encore vide</h2><p>Créez d’abord votre fiche.</p><button class="btn p" data-a="commencer">Commencer</button></div></main>' + bas(v); }
function compter(l, f) {
  var m = {};
  l.forEach(function (i) { var t = f(A.get(i), i), k = O.norm(t || ''); if (!k) return; (m[k] = m[k] || { k: k, t: t, l: [] }).l.push(i); });
  return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.l.length - a.l.length || a.t.localeCompare(b.t, 'fr'); });
}
function pers(n) { return n + (n > 1 ? ' personnes' : ' personne'); }
V.familles = function () {
  var f = compter(vrais(), function (p) { return p.nom; }), a = connu() ? O.norm(A.get(moi).nom) : '';
  if (!f.length) return rien('Mes familles', true, 'gens');
  return tete('Mes familles (' + f.length + ')', true) + '<main><p>Les membres de l’arbre, réunis par nom de famille.</p>' + f.map(function (x) {
    return '<button class="row ' + (x.k === a ? 'me' : '') + '" data-a="famille" data-k="' + esc(x.k) + '"><span class="av">' + esc(x.t[0].toUpperCase()) + '</span><span style="flex:1;min-width:0"><b>' + esc(x.t) + '</b><small>' + pers(x.l.length) + (x.k === a ? ' · votre famille' : '') + '</small></span></button>';
  }).join('') + '</main>' + bas('gens');
};
function naissance(a, b) { a = A.get(a).dn || '9'; b = A.get(b).dn || '9'; return a < b ? -1 : a > b ? 1 : 0; }
V.famille = function (c) {
  var l = vrais().filter(function (i) { return O.norm(A.get(i).nom) === c.k; }).sort(naissance), max = c.max || 100;
  if (!l.length) return rien('Famille', true, 'gens');
  c.aine = aine(l);
  return tete('Famille ' + A.get(l[0]).nom, true) + '<main><p>' + pers(l.length) + ', de la plus âgée à la plus jeune.</p><button class="btn p" data-a="arbrefamille" style="margin:0 0 14px">Voir l’arbre de cette famille</button>' +
    l.slice(0, max).map(function (i) { return row(i, 'fiche'); }).join('') + (l.length > max ? '<button class="btn" data-a="plusfamille">Afficher la suite (' + (l.length - max) + ')</button>' : '') + '</main>' + bas('gens');
};
/* L'ancêtre de la famille qui a le plus de générations sous lui. */
function aine(l) {
  var h = hauteurs(), m = l[0];
  l.forEach(function (i) { if (h.bas(i) > h.bas(m)) m = i; });
  return m;
}
/* Nombre de générations sous une personne, calculé une fois par état de l'arbre. */
var hautCache = {};
function hauteurs() {
  if (hautCache.ix === A.ix()) return hautCache.h;
  var memo = {};
  function bas1(d) {
    var file = [d];
    while (file.length) {
      var i = file[file.length - 1], e = A.children(i), reste = e.filter(function (x) { return memo[x] === undefined; });
      if (memo[i] === undefined && reste.length && file.length < 1000) { file = file.concat(reste); continue; }
      memo[i] = e.reduce(function (n, x) { return Math.max(n, (memo[x] || 0) + 1); }, 0); file.pop();
    }
    return memo[d];
  }
  hautCache = { ix: A.ix(), h: { bas: function (i) { return memo[i] === undefined ? bas1(i) : memo[i]; } } };
  return hautCache.h;
}
V.ajout = function (c) {
  if (!connu()) return rien('Ajouter un membre', true, 'gens');
  if (!c.de || !A.get(c.de)) c.de = moi;
  c.de = A.resolve(c.de);
  if (c.change) return tete('De qui est-il proche ?', true) + '<main><p>Choisissez la personne à qui le nouveau membre est relié.</p>' + chercheur(c, 'proche') + '</main>';
  var m = c.de === A.resolve(moi), plein = A.parents(c.de).filter(function (i) { return !A.isBlank(i); }).length >= 2;
  function b(r, t) { return '<button class="btn p" data-a="ajouterpour" data-r="' + r + '">' + t + '</button>'; }
  return tete('Ajouter un membre', true) + '<main><div class="box"><h2>Le nouveau membre est un proche de</h2>' + row(c.de, 'fiche') + '<button class="btn" data-a="autreproche" style="margin:0">Choisir une autre personne</button></div>' +
    '<div class="box"><h2>' + (m ? 'Qui est-ce pour vous ?' : 'Qui est-ce pour ' + esc(A.get(c.de).prenom || 'cette personne') + ' ?') + '</h2><div class="add">' + (plein ? '' : b('parent', 'Un parent')) + b('fratrie', 'Un frère, une sœur') + b('enfant', 'Un enfant') + b('conjoint', 'Un conjoint') + '</div>' +
    '<p class="soft" style="margin:12px 0 0">Pour un cousin, un oncle ou un neveu, choisissez d’abord son parent, puis ajoutez son enfant ou son frère.</p></div></main>' + bas('gens');
};
function barres(l) {
  var max = l.reduce(function (n, x) { return Math.max(n, x[1]); }, 1);
  return '<div class="barres">' + l.map(function (x) { return '<span>' + esc(x[0]) + '</span><div><i style="width:' + Math.round(x[1] / max * 82) + '%"></i>' + x[1] + '</div>'; }).join('') + '</div>';
}
function boite(t, h) { return h ? '<div class="box"><h2>' + t + '</h2>' + h + '</div>' : ''; }
function generations(l) { var h = hauteurs(); return l.length ? 1 + A.all().reduce(function (n, i) { return Math.max(n, h.bas(i)); }, 0) : 0; }
function age(p) {
  if (!p.dn || p.dn.length < 10) return null;
  var n = new Date(), a = n.getFullYear() - p.dn.slice(0, 4), m = (n.getMonth() + 1) * 100 + n.getDate();
  return m < +(p.dn.slice(5, 7) + p.dn.slice(8, 10)) ? a - 1 : a;
}
V.stats = function () {
  var l = vrais(); if (!l.length) return rien('Statistiques', true, 'rapports');
  var h = 0, f = 0, d = 0, ph = 0, dec = {};
  l.forEach(function (i) { var p = A.get(i); if (p.sexe === 'H') h++; if (p.sexe === 'F') f++; if (p.dd) d++; if (p.photo > 0) ph++; if (p.dn) { var k = Math.floor(p.dn.slice(0, 4) / 10) * 10; dec[k] = (dec[k] || 0) + 1; } });
  function ch(n, t) { return '<div class="chiffre"><b>' + n + '</b><span>' + t + '</span></div>'; }
  function dix(x) { return x.slice(0, 10).map(function (y) { return [y.t, y.l.length]; }); }
  var noms = compter(l, function (p) { return p.nom; }), lieux = compter(l, function (p) { return p.ln; }), ks = Object.keys(dec).sort();
  return tete('Statistiques', true) + '<main><div class="chiffres">' + ch(l.length, l.length > 1 ? 'membres' : 'membre') + ch(generations(l), 'générations') + ch(noms.length, noms.length > 1 ? 'familles' : 'famille') + ch(l.length - d, 'en vie') + ch(d, d > 1 ? 'décédés' : 'décédé') + ch(ph, 'avec une photo') + '</div>' +
    boite('Hommes et femmes', barres([['Hommes', h], ['Femmes', f]].concat(l.length - h - f ? [['Non précisé', l.length - h - f]] : []))) +
    boite('Naissances par période', ks.length ? barres(ks.map(function (k) { return ['Années ' + k, dec[k]]; })) : '') +
    boite('Noms les plus portés', noms.length ? barres(dix(noms)) : '') + boite('Lieux de naissance', lieux.length ? barres(dix(lieux)) : '') + '</main>' + bas('rapports');
};
function manque(i) {
  var p = A.get(i), m = [];
  if (!p.dn) m.push('date de naissance'); if (!p.ln) m.push('lieu de naissance'); if (!A.parents(i).filter(function (x) { return !A.isBlank(x); }).length) m.push('parents');
  return m;
}
function anniversaires(l) {
  var n = new Date(), j0 = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  return l.filter(function (i) { var p = A.get(i); return !p.dd && p.dn && p.dn.length === 10; }).map(function (i) {
    var s = A.get(i).dn.split('-'), d = new Date(n.getFullYear(), s[1] - 1, +s[2]);
    if (d < j0) d = new Date(n.getFullYear() + 1, s[1] - 1, +s[2]);
    return { i: i, j: Math.round((d - j0) / 864e5), a: d.getFullYear() - s[0] };
  }).filter(function (x) { return x.j <= 60 && x.a > 0; }).sort(function (a, b) { return a.j - b.j; });
}
V.rapports = function (c) {
  var l = vrais(); if (!l.length) return rien('Rapports', false, 'rapports');
  var nes = l.filter(function (i) { return A.get(i).dn; }).sort(naissance), v = nes.filter(function (i) { return !A.get(i).dd; }), an = anniversaires(l);
  var inc = l.map(function (i) { return { i: i, m: manque(i) }; }).filter(function (x) { return x.m.length; }).sort(function (a, b) { return b.m.length - a.m.length; }), max = c.max || 10;
  return tete('Rapports') + '<main>' + boite('Rapport de famille', '<p>L’arbre compte <b>' + pers(l.length) + '</b> sur <b>' + generations(l) + ' génération(s)</b>. ' + (l.length - inc.length) + ' fiche(s) complète(s), ' + inc.length + ' à compléter.</p>' +
      '<div class="add"><button class="btn" data-a="stats">Voir les statistiques</button>' + (EL || WEB ? '<button class="btn p" data-a="imprimer">Imprimer ou garder en PDF</button>' : '') + '</div>') +
    boite('Repères', (nes.length ? '<h3 style="margin-top:0">Naissance la plus ancienne</h3>' + row(nes[0], 'fiche', date(A.get(nes[0]).dn)) : '') + (v.length ? '<h3>Doyen ou doyenne</h3>' + row(v[0], 'fiche', date(A.get(v[0]).dn) + (age(A.get(v[0])) === null ? '' : ' · ' + age(A.get(v[0])) + ' ans')) + '<h3>Dernière naissance</h3>' + row(nes[nes.length - 1], 'fiche', date(A.get(nes[nes.length - 1]).dn)) : '')) +
    boite('Anniversaires à venir', an.slice(0, 10).map(function (x) { return row(x.i, 'fiche', (x.j === 0 ? 'Aujourd’hui' : x.j === 1 ? 'Demain' : 'Dans ' + x.j + ' jours') + ' · ' + x.a + ' ans'); }).join('')) +
    boite('Fiches à compléter (' + inc.length + ')', inc.length ? inc.slice(0, max).map(function (x) { return row(x.i, 'fiche', 'Manque : ' + x.m.join(', ')); }).join('') + (inc.length > max ? '<button class="btn" data-a="plusrapport">Afficher la suite (' + (inc.length - max) + ')</button>' : '') : '<p class="soft" style="margin:0">Toutes les fiches sont complètes.</p>') + '</main>' + bas('rapports');
};
function imprimer() {
  var l = vrais().sort(function (a, b) { a = A.get(a); b = A.get(b); return a.nom.localeCompare(b.nom, 'fr') || a.prenom.localeCompare(b.prenom, 'fr'); }), e = $('#papier');
  if (!e) { e = document.createElement('div'); e.id = 'papier'; document.body.appendChild(e); }
  e.innerHTML = '<h1>' + APPLI + '</h1><p>' + pers(l.length) + ', ' + generations(l) + ' génération(s). Le ' + new Date().toLocaleDateString('fr-FR') + '.</p><table><thead><tr><th>Nom</th><th>Naissance</th><th>Décès</th><th>Parents</th><th>Conjoint</th></tr></thead><tbody>' + l.map(function (i) {
    var p = A.get(i), n = function (x) { return esc(x.filter(function (y) { return !A.isBlank(y); }).map(nom).join(', ')); };
    return '<tr><td><b>' + esc(p.nom) + '</b> ' + esc(p.prenom) + '</td><td>' + esc([date(p.dn), p.ln].filter(Boolean).join(', ')) + '</td><td>' + (p.dd ? esc(date(p.dc)) || 'Oui' : '') + '</td><td>' + n(A.parents(i)) + '</td><td>' + n(A.spouses(i)) + '</td></tr>';
  }).join('') + '</tbody></table>';
  window.print();
}

/* ---- partage ---- */
function un(m, b) { return '<div class="row"><span style="flex:1;min-width:0"><b>' + esc(m.nom) + '</b><small style="overflow-wrap:anywhere">' + esc(m.email) + '</small></span></div><div class="add" style="margin-bottom:16px">' + b + '</div>'; }
function bt(m, e, t, c) { return '<button class="btn ' + c + '" data-a="decider" data-id="' + esc(m.uid) + '" data-e="' + e + '">' + t + '</button>'; }
function demandes() { return EL && admin() ? T.membres().filter(function (m) { return m.etat === 'attente'; }) : []; }
var dupCache = {};
function doublons() {
  var k = JSON.stringify(ignores);
  if (dupCache.ix !== A.ix() || dupCache.k !== k) dupCache = { ix: A.ix(), k: k, d: A.duplicates(ignores) };
  return EL ? dupCache.d.filter(function (x) { return peut(x[0]) && peut(x[1]); }) : dupCache.d;
}
V.alertes = function () {
  var at = demandes(), d = doublons();
  return tete('Notifications', pile.length > 1) + '<main>' +
    (at.length ? '<div class="box"><h2>Demandes d’accès (' + at.length + ')</h2><p class="soft">Acceptez seulement les personnes que vous connaissez : elles verront toutes les fiches.</p>' + at.map(function (m) { return un(m, bt(m, 'ok', 'Accepter', 'p') + bt(m, 'refuse', 'Refuser', '')); }).join('') + '</div>' : '') +
    (d.length ? '<div class="box"><h2>Doublons possibles (' + d.length + ')</h2><p class="soft">La même personne a peut-être été inscrite deux fois.</p>' + d.slice(0, 20).map(function (x) {
      return row(x[0], 'fiche', detail(x[0])) + row(x[1], 'fiche', detail(x[1])) + '<div class="add" style="margin-bottom:18px"><button class="btn p" data-a="fusdup" data-x="' + x[0] + '" data-y="' + x[1] + '">Même personne</button><button class="btn" data-a="pasdup" data-x="' + x[0] + '" data-y="' + x[1] + '">Deux personnes</button></div>';
    }).join('') + '</div>' : '') +
    (at.length || d.length ? '' : '<div class="box centre"><h2>Rien de nouveau</h2><p class="soft" style="margin:0">Les ' + (EL && admin() ? 'demandes d’accès et les ' : '') + 'doublons possibles s’afficheront ici.</p></div>') + '</main>' + bas('');
};
function comptes() {
  var l = T.membres(), ok = l.filter(function (m) { return m.etat === 'ok' && !m.moi; }), non = l.filter(function (m) { return m.etat === 'refuse'; });
  return (ok.length ? '<div class="box"><h2>Personnes acceptées (' + ok.length + ')</h2>' + ok.map(function (m) { return un(m, bt(m, 'refuse', 'Retirer l’accès', 'bad')); }).join('') + '</div>' : '') +
    (non.length ? '<div class="box"><h2>Accès refusés (' + non.length + ')</h2>' + non.map(function (m) { return un(m, bt(m, 'ok', 'Accepter', '')); }).join('') + '</div>' : '');
}
function partEnLigne() {
  return tete('Réglages et partage', pile.length > 1) + '<main>' +
    '<div class="box"><h2>Inviter un proche</h2><p>Envoyez-lui le lien. Il crée son compte, puis l’administrateur l’accepte.</p><button class="btn p" data-a="inviter">Envoyer le lien</button></div>' +
    '<div class="box"><h2>Garder une copie</h2><p>Le fichier contient toutes les fiches et les photos déjà affichées sur cet appareil. Ne l’envoyez qu’à des personnes de confiance.</p><button class="btn" data-a="copie">Enregistrer une copie</button>' + (admin() ? '<button class="btn" data-a="importer">Ajouter une copie à l’arbre</button>' : '') + '</div>' + (admin() ? comptes() : '') +
    '<div class="box"><h2>Mon compte</h2><p style="overflow-wrap:anywhere">' + esc(T.compte()) + '</p>' + (moi && A.get(moi) ? row(A.resolve(moi), 'fiche', detail(A.resolve(moi))) : '') + '<button class="btn" data-a="changer">Changer de fiche</button><button class="btn bad" data-a="sortir">Me déconnecter</button></div>' + SIGNATURE + '</main>' + bas('');
}
V.part = function () {
  if (EL) return partEnLigne();
  return tete('Réglages et partage', pile.length > 1) + '<main>' +
    '<div class="box"><h2>Envoyer mon arbre</h2><p>' + (WEB ? 'Enregistrez le fichier, puis joignez-le à un message WhatsApp ou à un e-mail. Votre proche' : 'Envoyez le fichier à un proche, par WhatsApp ou e-mail par exemple. Il') + ' l’ajoute à son arbre avec le bouton «&nbsp;Ajouter un arbre reçu&nbsp;».</p><p class="soft">Le fichier contient toutes les fiches, les dates et les photos. Ne l’envoyez qu’à des personnes de confiance.</p><button class="btn p" data-a="envoyer">' + (WEB ? 'Enregistrer le fichier' : 'Envoyer') + '</button></div>' +
    '<div class="box"><h2>Ajouter un arbre reçu</h2><p>Les nouvelles fiches rejoignent les vôtres. Si une fiche a changé des deux côtés, la modification la plus récente est gardée.</p><button class="btn p" data-a="importer">Choisir le fichier reçu</button></div>' +
    '<div class="box"><h2>Garder une copie</h2><p>' + (WEB ? 'Le navigateur peut effacer les fiches de cette version d’essai. Une copie permet de les retrouver.' : 'Si vous perdez ce téléphone ou désinstallez l’appli, seule une copie permet de retrouver l’arbre.') + '</p><button class="btn" data-a="copie">Enregistrer une copie</button></div>' +
    (connu() ? '<div class="box"><h2>Sur ce téléphone, vous êtes</h2>' + row(A.resolve(moi), 'fiche', detail(A.resolve(moi))) + '<button class="btn" data-a="changer">Changer</button></div>' : '') + SIGNATURE + '</main>' + bas('');
};
function detail(id) { var p = A.get(id), ps = A.parents(id).filter(function (i) { return !A.isBlank(i); }); return [date(p.dn), p.ln, ps.length ? 'enfant de ' + ps.map(nom).join(' et ') : ''].filter(Boolean).join(' · ') || 'Aucun détail'; }
function fusionner(a, b) {
  if (EL) {
    if (!peut(a) || !peut(b)) throw new Error('Une de ces fiches appartient à un autre membre. Seul lui ou l’administrateur peut les fusionner.');
    /* La fiche tenue par un membre est celle qui reste. */
    var ma = T.pris(a) || a === A.resolve(moi), mb = T.pris(b) || b === A.resolve(moi);
    if (ma && mb) throw new Error('Ces deux fiches appartiennent à deux membres différents.');
    if (mb) { var x = a; a = b; b = x; }
  }
  var pa = A.get(a), pb = A.get(b), im = !(pa.photo > 0) && pb.photo > 0 ? photo(b) : '';
  A.fuse(a, b);
  if (im && T.enregistrerPhoto(a, im)) A.save({ id: a, photo: Date.now() });
  if (A.resolve(moi) !== moi) moi = A.resolve(moi);
  garder();
}
function choisirFichier(accept, f) {
  var i = document.createElement('input');
  i.type = 'file'; i.id = 'fichier'; i.hidden = true; if (accept) i.accept = accept;
  i.onchange = function () { var x = i.files[0]; i.remove(); if (x) f(x); };
  var v = $('#fichier'); if (v) v.remove();
  document.body.appendChild(i); i.click();
}
function recevoir(txt) {
  var o;
  try { o = JSON.parse(txt.replace(/^\uFEFF/, '')); if (!o || o.format !== 'arbre-familial') throw 0; } catch (e) { toast('Ce fichier n’est pas un arbre familial, ou il est abîmé.'); return; }
  confirmer('Ajouter cet arbre au vôtre ?', 'Les fiches reçues seront réunies avec les vôtres. Cette réunion ne peut pas être annulée ensuite.', 'Ajouter', function () {
    var r;
    try { r = A.absorb(o); } catch (e) { toast(e.message); return; }
    var rate = 0;
    Object.keys(r.photos).forEach(function (i) { if (!T.enregistrerPhoto(i, r.photos[i])) rate++; });
    garder();
    var d = doublons().length;
    toast(r.added + ' fiche(s) ajoutée(s), ' + r.updated + ' mise(s) à jour.' + (d ? ' ' + d + ' doublon(s) possible(s) à vérifier.' : '') + (rate ? ' ' + rate + ' photo(s) non enregistrée(s).' : ''));
    racine(!connu() ? 'qui' : d ? 'alertes' : 'arbre');
  });
}
window.fichierRecu = function () { var t = T.recu(); if (t) recevoir(t); };
window.copieFaite = function (ok) { toast(ok ? 'Copie enregistrée.' : 'La copie n’a pas pu être enregistrée.'); };
/* Version web : message libre, et écran en cours à remettre après une mise à jour de la page. */
window.avertir = toast;
/* Version en ligne : l'arbre commun a changé, ou une photo vient d'arriver. */
window.arbreRecu = function (db, fiche) {
  var c = pile[pile.length - 1], v = $('#vue'), x = v && v.scrollLeft, y = v && v.scrollTop, n = A.all().length;
  A = new window.Arbre(db); moi = fiche;
  if (c.v === 'form') return;
  if (c.v === 'qui' && pile.length === 1 && moi && A.get(moi)) { racine('arbre'); return; }
  if (document.activeElement && document.activeElement.dataset.q) { $('#liste').innerHTML = liste(c, document.activeElement.dataset.q); return; }
  if (c.v === 'choisir') return;
  retenir(); dessiner();
  if (v && $('#vue') && n) { $('#vue').scrollLeft = x; $('#vue').scrollTop = y; visibles(); }
};
var photoT = 0;
window.photoArrivee = function (id) {
  photos.forEach(function (d, k) { if (!d && k.indexOf(id) === 0) photos.delete(k); });
  clearTimeout(photoT);
  photoT = setTimeout(function () {
    var c = pile[pile.length - 1];
    if (c.v === 'form') return;
    if (c.v === 'arbre') { vus.forEach(function (e) { e.remove(); }); vus.clear(); visibles(); return; }
    if (document.activeElement && document.activeElement.dataset.q) { $('#liste').innerHTML = liste(c, document.activeElement.dataset.q); return; }
    retenir(); dessiner();
  }, 150);
};
window.ecran = function (e) {
  if (e) { if (e.length && e.every(function (c) { return V[c.v]; })) { pile = e; dessiner(); } return; }
  var c = pile[pile.length - 1];
  if (c.v === 'form') lireForm(c); else retenir();
  return pile;
};
function reduire(file, f) {
  var r = new FileReader();
  r.onload = function () {
    var im = new Image();
    im.onload = function () {
      var c = document.createElement('canvas'), n = 480, s = Math.min(im.width, im.height);
      c.width = c.height = n;
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n);
      /* Carré centré, un peu vers le haut sur les portraits. */
      x.drawImage(im, (im.width - s) / 2, (im.height - s) * 0.3, s, s, 0, 0, n, n);
      f(c.toDataURL('image/jpeg', 0.82));
    };
    im.onerror = function () { toast('Cette image ne peut pas être lue. Essayez une autre photo.'); };
    im.src = r.result;
  };
  r.onerror = function () { toast('Cette image ne peut pas être lue.'); };
  r.readAsDataURL(file);
}

/* ---- écran de l'arbre ---- */
var plan = null, vus = new Map();
V.arbre = function () {
  var m = A.resolve(moi);
  if (!A.get(arbre.foc)) arbre.foc = m;
  arbre.foc = A.resolve(arbre.foc);
  var rs = A.roots(arbre.foc);
  arbre.racine = A.get(arbre.racine) ? A.resolve(arbre.racine) : '';
  if (rs.indexOf(arbre.racine) < 0) arbre.racine = rs[0];
  function branche(r) { return 'Branche de ' + (A.isBlank(r) ? nom(enfantConnu(r)) : nom(r)); }
  return tete(arbre.foc === m ? 'Mon arbre' : 'Arbre de ' + nom(arbre.foc), false, arbre.foc === m ? '' : '<button data-a="moncentre">Mon arbre</button>') +
    '<div class="top"><div class="chips"><button class="chip ' + (arbre.mode === 'bas' ? 'on' : '') + '" data-a="mode" data-m="bas">Toute la branche</button><button class="chip ' + (arbre.mode === 'haut' ? 'on' : '') + '" data-a="mode" data-m="haut">Ancêtres</button></div>' +
    (arbre.mode === 'bas' && rs.length > 1 ? '<div class="chips">' + rs.map(function (r) { return '<button class="chip ' + (r === arbre.racine ? 'on' : '') + '" data-a="branche" data-id="' + r + '">' + esc(branche(r)) + '</button>'; }).join('') + '</div>' : '') +
    '</div><div id="arbre"><div id="vue"><div id="taille"><div id="couche"></div></div></div><div class="zoom"><button data-a="centre" aria-label="Revenir au centre">' + ico('cible') + '</button><button data-a="zoom" data-k="1.25" aria-label="Agrandir">' + ico('plus') + '</button><button data-a="zoom" data-k="0.8" aria-label="Réduire">' + ico('minus') + '</button></div></div>' + bas('arbre');
};
function enfantConnu(r) { var c = r; while (A.isBlank(c) && A.children(c).length) c = A.children(c)[0]; return c; }
var M = 260;
function poser() {
  plan = arbre.mode === 'haut' ? A.layoutUp(arbre.foc) : A.layoutDown(arbre.racine);
  vus = new Map();
  $('#couche').innerHTML = '<svg width="1" height="1"><g transform="translate(0,' + plan.dy + ')"><path d="' + plan.path + '"/></g></svg>';
  taille(); centrer();
  var v = $('#vue'), att = false, pin = 0;
  v.addEventListener('scroll', function () { if (!att) { att = true; requestAnimationFrame(function () { att = false; if ($('#vue') === v) visibles(); }); } });
  function ecart(e) { return Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); }
  v.addEventListener('touchstart', function (e) { if (e.touches.length === 2) pin = ecart(e); }, { passive: true });
  v.addEventListener('touchmove', function (e) {
    if (e.touches.length !== 2 || !pin) return;
    e.preventDefault();
    var d = ecart(e), b = v.getBoundingClientRect();
    zoomer(d / pin, (e.touches[0].clientX + e.touches[1].clientX) / 2 - b.left, (e.touches[0].clientY + e.touches[1].clientY) / 2 - b.top); pin = d;
  }, { passive: false });
  v.addEventListener('touchend', function () { pin = 0; });
}
/* Marge autour du plan : on peut amener n'importe quelle fiche au centre. */
function taille() {
  var z = arbre.z, t = $('#taille');
  t.style.cssText = 'position:relative;width:' + (plan.w * z + 2 * M) + 'px;height:' + (plan.h * z + 2 * M) + 'px';
  $('#couche').style.transform = 'translate(' + M + 'px,' + M + 'px) scale(' + z + ')';
}
function centrer() {
  var v = $('#vue'), c = plan.cards.filter(function (c) { return c.id === arbre.foc; }).sort(function (a, b) { return (a.partner ? 1 : 0) - (b.partner ? 1 : 0); })[0] || plan.cards[0];
  v.scrollLeft = M + (c.x + O.W / 2) * arbre.z - v.clientWidth / 2;
  v.scrollTop = M + (c.y + O.H / 2) * arbre.z - v.clientHeight / 2;
  visibles();
}
function zoomer(k, px, py) {
  var v = $('#vue'), z = Math.max(0.15, Math.min(2, arbre.z * k)), r = z / arbre.z;
  if (px === undefined) { px = v.clientWidth / 2; py = v.clientHeight / 2; }
  var x = (v.scrollLeft + px - M) * r + M - px, y = (v.scrollTop + py - M) * r + M - py;
  arbre.z = z; taille(); v.scrollLeft = x; v.scrollTop = y; visibles();
}
/* Seules les fiches à l'écran sont dessinées : la taille de la famille ne ralentit pas l'affichage. */
function visibles() {
  var v = $('#vue'), z = arbre.z, x0 = (v.scrollLeft - M) / z - 200, y0 = (v.scrollTop - M) / z - 120, x1 = x0 + v.clientWidth / z + 400, y1 = y0 + v.clientHeight / z + 240;
  var f = document.createDocumentFragment(), m = A.resolve(moi);
  plan.cards.forEach(function (c, i) {
    var on = c.x + O.W > x0 && c.x < x1 && c.y + O.H > y0 && c.y < y1, e = vus.get(i);
    if (on && !e) {
      var p = A.get(c.id);
      e = document.createElement('button');
      e.className = 'c' + (A.isBlank(c.id) ? ' vide' : '') + (c.id === arbre.foc ? ' foc' : '') + (c.id === m ? ' me' : '');
      e.style.left = c.x + 'px'; e.style.top = c.y + 'px';
      e.dataset.a = 'fiche'; e.dataset.id = c.id;
      e.innerHTML = av(c.id) + '<span><b>' + esc(nom(c.id)) + '</b><small>' + esc(c.id === m ? 'Vous' : ans(p)) + (c.more ? ' · suite ailleurs' : '') + '</small></span>';
      vus.set(i, e); f.appendChild(e);
    } else if (!on && e) { e.remove(); vus.delete(i); }
  });
  $('#couche').appendChild(f);
}

/* ---- actions ---- */
var X = {
  retour: function () { window.retour(); }, fermer: fermer,
  oui: function () { var f = modalOui; fermer(); if (f) f(); },
  onglet: function (d) { if (d.v === 'arbre' && !connu()) X.commencer(); else racine(d.v); },
  commencer: function () { if (connu()) racine('arbre'); else if (vrais().length) aller({ v: 'qui' }); else X.inscrire(); },
  infos: function () { if (connu()) aller({ v: 'fiche', id: A.resolve(moi) }); else X.commencer(); },
  membre: function () { if (connu()) aller({ v: 'ajout' }); else X.commencer(); },
  familles: function () { aller({ v: 'familles' }); }, stats: function () { aller({ v: 'stats' }); },
  reglages: function () { aller({ v: 'part' }); }, alertes: function () { aller({ v: 'alertes' }); },
  famille: function (d) { aller({ v: 'famille', k: d.k }); },
  arbrefamille: function (d, c) { arbre.foc = c.aine; arbre.racine = ''; arbre.mode = 'bas'; racine('arbre'); },
  plusfamille: function (d, c) { retenir(); c.max = (c.max || 100) + 200; dessiner(); },
  plusrapport: function (d, c) { retenir(); c.max = (c.max || 10) + 50; dessiner(); },
  ajouterpour: function (d, c) { ouvrirForm({ r: d.r, de: c.de }); },
  autreproche: function (d, c) { c.y = 0; aller({ v: 'ajout', de: c.de, change: 1 }); },
  proche: function (d) { pile.pop(); pile[pile.length - 1].de = d.id; dessiner(); },
  imprimer: imprimer,
  inscrire: function () { ouvrirForm({ moi: true }); },
  fiche: function (d) { aller({ v: 'fiche', id: d.id }); },
  modifier: function (d) { ouvrirForm({ id: d.id }); },
  ajouter: function (d, c) { ouvrirForm({ r: d.r, de: c.id }); },
  centrer: function (d, c) { arbre.foc = c.id; arbre.racine = ''; racine('arbre'); },
  moncentre: function () { arbre.foc = moi; arbre.racine = ''; dessiner(); },
  centre: centrer, zoom: function (d) { zoomer(+d.k); },
  mode: function (d) { arbre.mode = d.m; dessiner(); },
  branche: function (d) { arbre.racine = d.id; dessiner(); },
  plus: function (d, c) { c.max = (c.max || 100) + 200; $('#liste').innerHTML = liste(c, d.act); },
  chip: function (d, c, e) {
    var f = c.v === 'choisir' ? c.f : c;
    if (d.n === 'sexe') f.p.sexe = d.val; else f[d.n] = d.val;
    e.parentNode.querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === e); x.setAttribute('aria-pressed', x === e); });
  },
  photo: function (d, c) { choisirFichier('image/*', function (f) { reduire(f, function (u) { if (pile[pile.length - 1] !== c) return; lireForm(c); c.img = u; retenir(); dessiner(); }); }); },
  sansphoto: function (d, c) { lireForm(c); c.img = ''; retenir(); dessiner(); },
  existant: function (d, c) { lireForm(c); aller({ v: 'choisir', f: c, exclu: exclus(c) }); },
  valider: function (d, c) {
    try { lireForm(c, true); } catch (e) { $('#err').textContent = e.message; $('#err').scrollIntoView({ block: 'center' }); return; }
    var id = A.save(c.id ? Object.assign({ id: c.id }, c.p) : c.p);
    if (c.img !== c.img0) {
      if (!c.img) A.save({ id: id, photo: -Date.now() });
      else if (T.enregistrerPhoto(id, c.img)) A.save({ id: id, photo: Date.now() });
      else toast('La photo n’a pas pu être enregistrée.');
    }
    if (c.r) try { relier(c, id); } catch (e) { A.remove(id); garder(); $('#err').textContent = e.message; return; }
    if (c.moi) moi = id;
    garder();
    if (c.moi) { arbre.foc = id; pile = [{ v: 'arbre' }, { v: 'fiche', id: id }]; dessiner(); toast('Votre fiche est créée. Ajoutez maintenant vos parents.'); return; }
    pile.pop(); dessiner(); toast(c.r ? nom(id) + ' : fiche ajoutée.' : 'Fiche enregistrée.');
  },
  choisi: function (d, c) {
    if (c.fusion) {
      confirmer('Fusionner ces deux fiches ?', nom(c.fusion) + ' (' + detail(c.fusion) + ') et ' + nom(d.id) + ' (' + detail(d.id) + ') deviendront une seule fiche. C’est définitif.', 'Fusionner', function () {
        try { fusionner(c.fusion, d.id); } catch (e) { toast(e.message); return; }
        pile.pop(); dessiner(); toast('Fiches fusionnées.');
      });
      return;
    }
    if ($('#aussi')) c.f.aussi = $('#aussi').checked;
    try { relier(c.f, d.id); } catch (e) { toast(e.message); return; }
    garder(); pile.pop(); pile.pop(); dessiner(); toast('Lien ajouté avec ' + nom(d.id) + '.');
  },
  delier: function (d, c) {
    confirmer('Retirer ce lien ?', 'Les deux fiches restent dans l’arbre, mais ' + nom(d.id) + ' ne sera plus relié(e) à ' + nom(c.id) + '.', 'Retirer le lien', function () {
      if (d.t === 'parent') A.unlink('P', d.id, c.id); else if (d.t === 'enfant') A.unlink('P', c.id, d.id); else A.unlink('C', c.id, d.id);
      garder(); dessiner();
    }, true);
  },
  supprimer: function (d, c) {
    confirmer('Supprimer ' + nom(c.id) + ' ?', 'La fiche et ses liens disparaissent. ' + (EL ? 'Elle disparaît pour toute la famille.' : 'Elle disparaîtra aussi chez les proches à qui vous enverrez l’arbre.'), 'Supprimer', function () {
      A.remove(c.id); garder(); pile.pop(); if (!pile.length) pile = [{ v: 'accueil' }]; dessiner(); toast('Fiche supprimée.');
    }, true);
  },
  fusion: function (d, c) { aller({ v: 'choisir', fusion: c.id, exclu: [c.id] }); },
  fusdup: function (d) { try { fusionner(d.x, d.y); retenir(); dessiner(); toast('Fiches fusionnées.'); } catch (e) { toast(e.message); } },
  pasdup: function (d) { ignores[[d.x, d.y].sort().join('|')] = 1; garder(); retenir(); dessiner(); },
  envoyer: function () { if (!T.partager(JSON.stringify(A.pack(photo)))) toast('Le fichier n’a pas pu être préparé.'); },
  copie: function () { T.copie(JSON.stringify(A.pack(photo)), 'oumborik-arbre-' + new Date().toISOString().slice(0, 10) + '.json'); },
  importer: function () { choisirFichier('', function (f) { var r = new FileReader(); r.onload = function () { recevoir(r.result); }; r.onerror = function () { toast('Ce fichier ne peut pas être lu.'); }; r.readAsText(f); }); },
  inviter: function () { T.inviter(); },
  sortir: function () { confirmer('Vous déconnecter ?', 'L’arbre reste en ligne. Les changements pas encore envoyés depuis cet appareil seraient perdus.', 'Me déconnecter', function () { T.sortir(); }); },
  decider: function (d) {
    if (d.e === 'ok') { T.decider(d.id, 'ok'); return; }
    confirmer('Refuser cet accès ?', 'Cette personne ne verra pas, ou ne verra plus, l’arbre en ligne. Vous pourrez changer d’avis.', 'Refuser', function () { T.decider(d.id, 'refuse'); }, true);
  },
  changer: function () { aller({ v: 'qui' }); },
  cestmoi: function (d) { moi = d.id; arbre.foc = moi; arbre.racine = ''; garder(); racine('arbre'); }
};
document.addEventListener('click', function (e) {
  if (e.target.id === 'modal') { fermer(); return; }
  var b = e.target.closest('[data-a]');
  if (b && X[b.dataset.a]) X[b.dataset.a](b.dataset, pile[pile.length - 1], b);
});
document.addEventListener('input', function (e) {
  var c = pile[pile.length - 1];
  if (e.target.dataset.q) { c.q = e.target.value; c.max = 0; $('#liste').innerHTML = liste(c, e.target.dataset.q); }
  if (e.target.id === 'dd') $('#deces').hidden = !e.target.checked;
});

/* ---- démarrage ---- */
var brut = T.charger(), s = null;
try { s = brut ? JSON.parse(brut) : {}; } catch (e) { s = null; }
if (!s) {
  /* Ne jamais repartir d'un arbre vide : cela écraserait les données existantes. */
  $('#app').innerHTML = tete(APPLI) + '<main><div class="warn">L’arbre enregistré ne peut pas être lu. Rien n’a été effacé. Fermez puis rouvrez l’appli. Si le problème continue, ne la désinstallez pas et demandez de l’aide.</div></main>';
  return;
}
A = new window.Arbre(s.db || O.vide());
moi = s.moi || ''; ignores = s.ignores || {};
racine('accueil');
window.fichierRecu();
})();
