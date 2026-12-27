/* Écran d'accueil commun à toutes les versions : l'ancêtre dessiné, et l'arbre qui descend de lui. */
window.Accueil = function (contenu) {
  function rond(x, cl, d, t) { return '<span class="ne ' + cl + '" style="left:' + x + '%"><i><svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg></i>' + t + '</span>'; }
  var tete = '<circle cx="12" cy="8.500" r="4"/><path d="M4 21c0-5 3.500-7.500 8-7.500s8 2.500 8 7.500z"/>';
  return '<div class="acc' + (/<form/.test(contenu) ? ' saisie' : '') + '"><div class="affiche"><img src="ancetre.jpg" alt="Dessin d’un homme en turban touareg bleu, le nez et la bouche voilés, devant des dunes">' +
    '<svg class="lignes" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path class="h" d="M50 0V16M18 40V16H82V40M50 16V40"/><path d="M50 0V16M18 40V16H82V40M50 16V40"/></svg>' +
    rond(18, '', tete, 'Parents') + rond(50, 'vous', tete, 'Vous') + rond(82, '', tete, 'Cousins') +
    '</div><div class="feuille">' + contenu + '<p class="sign">Créée par <b>Abdoul Nasser Boubacar Oumborik</b></p></div></div>';
};
