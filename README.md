# Oumborik Arbre Généalogique

Arbre familial commun, créé par Abdoul Nasser Boubacar Oumborik.

Adresse : https://nasser-cml.github.io/oumborik-arbre/

Ce dépôt contient seulement l'appli. Les fiches de la famille sont dans une base Firebase privée, ouverte aux seules personnes acceptées par l'administrateur.

- `core.js` : personnes, liens et parenté
- `accueil.js`, `logo.js`, `portrait*.jpg` : accueil, barre du bas, logo et portrait
- `noto-*` : police Noto Sans (licence OFL, voir `noto-licence.txt`)
- `ui.js`, `style.css` : écrans
- `enligne.js` : comptes et arbre commun, fabriqué à partir de `source/enligne.src.js` et du SDK Firebase
- `source/firestore.rules` : modèle des règles d'accès (l'adresse de l'administrateur n'y figure pas)
