/* Accueil, barre du bas et page « À propos », communs à toutes les versions. */
(function () {
'use strict';
var L = window.LOGO, P = {
  accueil: 'M12 2.800L1.800 11.800l1.400 1.500L5 11.700V21h5.300v-6h3.400v6H19v-9.300l1.800 1.600 1.400-1.500z',
  gens: 'M8 11.500a4 4 0 100-8 4 4 0 000 8zM8 13c-4 0-7 2.300-7 5.600V20h14v-1.400C15 15.300 12 13 8 13zM16.500 11.500a3.500 3.500 0 10-2.300-6.200 5.600 5.600 0 010 5.300c.6.6 1.400.9 2.300.9zM16.700 13c-.5 0-1 0-1.500.1 1.200 1.300 1.900 3 1.900 5V20H23v-1.300c0-3.300-2.600-5.700-6.300-5.700z',
  trois: 'M12 11a4 4 0 100-8 4 4 0 000 8zM12 12.300c-3.700 0-6.300 2.500-6.300 6V21h12.600v-2.700c0-3.500-2.600-6-6.300-6zM4.700 12a2.900 2.900 0 100-5.800 2.900 2.900 0 000 5.800zM19.300 12a2.900 2.900 0 100-5.800 2.900 2.900 0 000 5.800zM5.700 13.100C2.500 12.700.3 14.700.3 17.600V20h3.900v-1.900c0-1.900.5-3.600 1.500-5zM18.300 13.100c3.200-.4 5.400 1.600 5.400 4.500V20h-3.900v-1.900c0-1.900-.5-3.600-1.500-5z',
  plus: 'M10 11.500a4.500 4.500 0 100-9 4.500 4.500 0 000 9zM10 13c-4.700 0-8 2.600-8 6.300V21h11.500v-6.800c-1-.8-2.200-1.200-3.500-1.200zM18 13h2.400v3h3v2.400h-3v3H18v-3h-3V16h3z',
  infos: 'M5 2h10l5 5v15H5zM14 3.500V8h4.500zM8 11v1.700h8V11zm0 3.500v1.700h8v-1.700zM8 18v1.700h5V18zM8 6v2.500h3.500V6z',
  stats: 'M3 20h18v2H3zM4 14h3.600v5H4zM9 10h3.600v9H9zM14 6h3.600v13H14zM19 2.500h2.600V19H19z',
  apropos: 'M12 2a10 10 0 100 20 10 10 0 000-20zm-1.300 4.500h2.600v2.600h-2.600zM9.600 11h3.700v5h1.200v1.700h-5V16h1.200v-3.300H9.600z',
  porte: 'M5 2h9v2.200H7.200v15.600H14V22H5zM9 4.500l10-2.300v19.600L9 19.500zM11.500 11a1.100 1.100 0 100 2.200 1.100 1.100 0 000-2.200z',
  cloche: 'M12 22a2.200 2.200 0 002.200-2.200H9.800A2.200 2.200 0 0012 22zm7-6.500V11c0-3.300-1.900-6-5.200-6.800V3.500a1.800 1.800 0 00-3.600 0v.7C6.900 5 5 7.700 5 11v4.500L3 17.700v1h18v-1z',
  roue: 'M19.140 12.940c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.030-1.580c.18-.14.23-.41.12-.61l-1.920-3.320c-.12-.22-.37-.29-.59-.22l-2.390.96c-.5-.38-1.030-.7-1.620-.94l-.36-2.540A.48.48 0 0013.920 2h-3.840c-.24 0-.43.17-.47.41l-.36 2.540c-.59.24-1.130.57-1.620.94l-2.390-.96c-.22-.08-.47 0-.59.22L2.740 8.470c-.12.21-.08.47.12.61l2.030 1.580c-.05.3-.09.63-.09.94s.02.64.07.94l-2.030 1.580c-.18.14-.23.41-.12.61l1.920 3.320c.12.22.37.29.59.22l2.390-.96c.5.38 1.030.7 1.620.94l.36 2.540c.05.24.24.41.48.41h3.840c.24 0 .44-.17.47-.41l.36-2.540c.59-.24 1.130-.56 1.620-.94l2.390.96c.22.08.47 0 .59-.22l1.920-3.320c.12-.22.07-.47-.12-.61zM12 15.600a3.600 3.600 0 110-7.200 3.600 3.600 0 010 7.200z'
};
function ic(n) {
  if (n === 'arbre') return '<svg viewBox="4 0 56 56" aria-hidden="true"><path d="' + L.tronc + L.feuilles + '"/></svg>';
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="' + P[n] + '"/></svg>';
}
var LOGO = '<svg class="logo" viewBox="4 0 56 56" aria-hidden="true"><defs><linearGradient id="or" x1="0" x2="0" y1="0" y2="56" gradientUnits="userSpaceOnUse"><stop offset=".72" stop-color="#fff"/><stop offset=".86" stop-color="#F6B21B"/></linearGradient></defs><path fill="url(#or)" d="' + L.tronc + '"/>' + L.couleurs + '</svg>';
function haut(boutons) {
  return '<header class="mat"><svg class="vague" viewBox="0 0 1200 100" preserveAspectRatio="none" aria-hidden="true"><g class="large"><path class="fond" d="M0 0H1200V74C1130 92 1050 66 930 48 780 26 700 60 570 74 420 90 330 66 190 74 110 78 60 92 0 86Z"/><path class="or" d="M0 86C60 92 110 78 190 74 330 66 420 90 570 74 700 60 780 26 930 48 1050 66 1130 92 1200 74"/></g><g class="etroit"><path class="fond" d="M0 0H1200V86C1130 98 1050 92 930 87 780 81 700 88 570 93 420 98 330 90 190 93 110 95 60 99 0 97Z"/><path class="or" d="M0 97C60 99 110 95 190 93 330 90 420 98 570 93 700 88 780 81 930 87 1050 92 1130 98 1200 86"/></g></svg>' +
    LOGO + '<b class="marque">Oumborik <span>Arbre Généalogique</span></b>' + (boutons || '') + '</header>';
}
function image() {
  return '<picture><source media="(min-width:760px) and (min-height:520px) and (min-aspect-ratio:3/2)" srcset="portrait.jpg"><img src="portrait-tel.jpg" alt="Portrait d’un homme en turban touareg bleu, le nez et la bouche voilés, devant des dunes"></picture>';
}
var SIGNE = '<p class="sign">Créée par <b>Abdoul Nasser Boubacar Oumborik</b></p>';

/* Petit écran avec un texte ou un formulaire : connexion, attente d'un accès. */
window.Accueil = function (contenu) {
  return '<div class="mai saisie">' + haut() + '<div class="scene">' + image() + '</div><div class="feuille">' + contenu + SIGNE + '</div></div>';
};
/* o.alertes : nombre affiché sur la cloche. o.deconnexion : vrai si un compte est ouvert. */
window.Accueil.maison = function (o) {
  function carte(cl, a, i, t, s) { return '<button class="carte ' + cl + '" data-a="' + a + '">' + ic(i) + '<b>' + t + '</b><small>' + s + '</small></button>'; }
  return '<div class="mai">' + haut('<button data-a="reglages" aria-label="Réglages et partage">' + ic('roue') + '</button><button data-a="alertes" aria-label="Notifications' + (o.alertes ? ' (' + o.alertes + ')' : '') + '">' + ic('cloche') + (o.alertes ? '<i class="nb">' + (o.alertes > 99 ? '99+' : o.alertes) + '</i>' : '') + '</button>') +
    '<div class="scene">' + image() + '<div class="titre"><h1>Oumborik <span>Arbre Généalogique</span></h1><div class="orne">' + ic('arbre') + '</div>' +
    '<p>Retrouvez toute votre famille, génération après génération. Préservez votre héritage, construisez votre histoire.</p>' +
    '<button class="go" data-a="commencer">' + ic('trois') + '<span>Commencer</span><svg class="fl" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4l8 8-8 8"/></svg></button></div>' +
    '<div class="cartes">' + carte('bleu', 'familles', 'trois', 'Mes Familles', 'Consulter vos arbres') + carte('vert', 'membre', 'plus', 'Ajouter un Membre', 'Enrichir votre arbre') +
    carte('ambre', 'infos', 'infos', 'Mes Informations', 'Gérer vos données') + carte('violet', 'stats', 'stats', 'Statistiques', 'Voir vos statistiques') + '</div></div></div>' + window.Barre('accueil', o);
};
window.Barre = function (v, o) {
  return '<nav>' + [['accueil', 'Accueil'], ['arbre', 'Arbre'], ['gens', 'Famille'], ['rapports', 'Rapports'], ['apropos', 'À propos']].map(function (n) {
    return '<button data-a="onglet" data-v="' + n[0] + '"' + (v === n[0] ? ' class="on" aria-current="page"' : '') + '>' + ic(n[0] === 'rapports' ? 'stats' : n[0]) + '<span>' + n[1] + '</span></button>';
  }).join('') + (o && o.deconnexion ? '<button class="quitter" data-a="sortir">' + ic('porte') + '<span>Déconnexion</span></button>' : '') + '</nav>';
};
/* sorte : 'ligne' (arbre commun), 'web' (essai dans un navigateur) ou 'tel' (téléphone seul). */
window.Accueil.apropos = function (sorte) {
  var ou = sorte === 'ligne' ? 'Les fiches sont gardées en ligne. Seules les personnes acceptées par l’administrateur les voient. Chaque membre inscrit tient sa propre fiche.' :
    sorte === 'web' ? 'Vos fiches restent dans ce navigateur, sur cet appareil. Il peut les effacer : enregistrez une copie de temps en temps.' : 'Tout reste dans ce téléphone. Rien n’est envoyé sans vous.';
  return '<div class="box centre">' + LOGO + '<h2 class="grand">Oumborik <span>Arbre Généalogique</span></h2><p>Une application pour retrouver toute la lignée familiale, sans limite de taille.</p>' + SIGNE + '</div>' +
    '<div class="box"><h2>Comment faire</h2><ol><li>Touchez <b>Commencer</b> et ' + (sorte === 'ligne' ? 'connectez-vous, puis ' : '') + 'créez votre fiche.</li><li>Ajoutez vos parents, vos frères et sœurs, vos enfants.</li><li>' +
    (sorte === 'ligne' ? 'Invitez vos proches : chacun complète sa fiche et sa branche.' : 'Envoyez votre arbre à vos proches et ajoutez le leur.') + '</li></ol><p>Les cousins, les neveux et les oncles se trouvent tout seuls.</p></div>' +
    '<div class="box"><h2>Vos données</h2><p>' + ou + '</p><p>Ajoutez seulement des renseignements que vos proches acceptent de partager.</p></div>';
};
window.Accueil.icone = ic;
})();
