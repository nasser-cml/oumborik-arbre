/* Version en ligne : comptes, arbre commun dans Firestore, copie locale dans le navigateur.
   Remplace les fonctions du téléphone (MainActivity.java) attendues par ui.js. */
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, updateProfile, sendEmailVerification, sendPasswordResetEmail, signOut } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, collection, doc, query, where, onSnapshot, getDoc, setDoc, deleteDoc,
  writeBatch, serverTimestamp, Timestamp } from 'firebase/firestore';

const $ = s => document.querySelector(s), O = window.ArbreOutils, APPLI = 'Oumborik Arbre Généalogique';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const fb = initializeApp(window.CONFIG_FIREBASE), auth = getAuth(fb), bd = getFirestore(fb);
auth.languageCode = 'fr';
if (window.EMULATEURS) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(bd, '127.0.0.1', 8080); }

/* ---- copie locale ---- */
let base = null;
const ouvert = new Promise(ok => {
  try {
    const r = indexedDB.open('oumborik-en-ligne', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('s');
    r.onsuccess = () => { base = r.result; ok(); };
    r.onerror = r.onblocked = () => ok();
    setTimeout(ok, 5000);
  } catch (e) { ok(); }
});
function local(mode, f) {
  return new Promise(ok => {
    if (!base) return ok();
    try {
      const t = base.transaction('s', mode), r = f(t.objectStore('s'));
      t.oncomplete = () => ok(r && r.result); t.onabort = t.onerror = () => ok();
    } catch (e) { ok(); }
  });
}
const lire = k => local('readonly', s => s.get(k)), mettre = (k, v) => local('readwrite', s => s.put(v, k)), vider = () => local('readwrite', s => s.clear());

/* ---- état ----
   db : arbre affiché. srv : dernière version connue du serveur. Ce qui diffère reste à envoyer,
   même après une fermeture de la page. */
let E = null, moi = null, util = null, lancee = false, arrets = [];
const neuf = uid => ({ uid, db: O.vide(), srv: { persons: {}, links: {} }, par: {}, cur: { persons: 0, links: 0 }, pret: false, membre: null, fiche: '', photos: {} });
let gardeT = 0;
function garderLocal() { clearTimeout(gardeT); gardeT = setTimeout(() => { if (E) mettre('etat', JSON.stringify(E)); }, 50); }

const CH = ['nom', 'prenom', 'sexe', 'dn', 'ln', 'dd', 'dc', 'photo'];
/* Une fiche supprimée ne garde aucun renseignement personnel. */
function forme(p) {
  const r = {};
  CH.forEach(k => { r[k] = p.del ? (k === 'dd' || k === 'photo' ? 0 : '') : p[k] === undefined ? (k === 'dd' || k === 'photo' ? 0 : '') : p[k]; });
  if (p.del) r.del = 1;
  if (p.into) r.into = p.into;
  r.t = p.t;
  return r;
}
const formeLien = l => l.del ? { t: l.t, del: 1 } : { t: l.t };
const pareil = (a, b) => { if (!a || !b) return false; const x = { ...a, t: 0 }, y = { ...b, t: 0 }; return JSON.stringify(x) === JSON.stringify(y); };
const F = { persons: forme, links: formeLien }, COL = { persons: 'personnes', links: 'liens' };

/* ---- réception ---- */
function recevoir(sorte, snap) {
  let change = false;
  snap.docChanges().forEach(c => {
    if (c.type === 'removed' || c.doc.metadata.hasPendingWrites) return;
    const id = c.doc.id, d = c.doc.data();
    const o = { format: 'arbre-familial', v: 1, persons: {}, links: {} };
    o[sorte][id] = d;
    let n = O.clean(o).db[sorte][id];
    if (!n) return;
    if (sorte === 'persons') { n.photo = Number.isInteger(d.photo) ? d.photo : 0; }
    n = F[sorte](n);
    if (d.m) E.cur[sorte] = Math.max(E.cur[sorte], d.m.toMillis());
    if (sorte === 'persons' && E.par[id] !== (d.par || '')) { E.par[id] = String(d.par || ''); change = true; }
    const l = E.db[sorte][id], s = E.srv[sorte][id];
    const modifie = l && !(s && pareil(F[sorte](l), s));
    if (!modifie || n.t >= l.t) { if (!l || !pareil(F[sorte](l), n)) change = true; E.db[sorte][id] = { ...n }; }
    E.srv[sorte][id] = n;
  });
  garderLocal();
  if (change) montrer();
}
let montreT = 0;
function montrer() { clearTimeout(montreT); montreT = setTimeout(() => { if (lancee && E && window.arbreRecu) window.arbreRecu(JSON.parse(JSON.stringify(E.db)), E.fiche); }, 120); }
function ecouter() {
  const attente = { persons: true, links: true };
  ['persons', 'links'].forEach(s => {
    /* Seulement ce qui a changé depuis la dernière visite, avec deux minutes de marge. */
    const q = query(collection(bd, COL[s]), where('m', '>', Timestamp.fromMillis(Math.max(0, E.cur[s] - 120000))));
    arrets.push(onSnapshot(q, { includeMetadataChanges: true }, snap => {
      if (!E) return;
      recevoir(s, snap);
      if (!snap.metadata.fromCache && attente[s]) {
        attente[s] = false;
        if (!attente.persons && !attente.links) { E.pret = true; garderLocal(); lancer(); envoyer(); }
      }
    }, erreur));
  });
}
function erreur(e) {
  if (e.code === 'permission-denied') { getDoc(doc(bd, 'membres', util.uid)).then(d => { if (!d.exists() || d.data().etat !== 'ok') partir(); }, () => {}); return; }
  const m = e.code === 'resource-exhausted' ? 'La limite gratuite du jour est atteinte. L’arbre se remettra à jour demain.' : 'L’arbre commun ne répond pas. Rouvrez la page dans un moment.';
  if (lancee) window.avertir(m); else ecran('<div class="warn">' + m + '</div>' + boutonSortir);
}

/* ---- envoi ---- */
let enCours = false, encore = false;
function differences() {
  const l = [];
  ['persons', 'links'].forEach(s => Object.keys(E.db[s]).forEach(id => {
    const f = F[s](E.db[s][id]);
    if (!pareil(f, E.srv[s][id])) l.push({ s, id, f, avant: E.srv[s][id] });
  }));
  return l;
}
async function envoyer() {
  if (enCours) { encore = true; return; }
  if (!E || !E.pret) return;
  enCours = true;
  const lent = setTimeout(() => window.avertir && window.avertir('Pas de connexion. Vos changements partiront dès qu’elle revient.'), 8000);
  const e0 = E;
  try {
    do {
      encore = false;
      for (const id of Object.keys(E.photos)) {
        const d = await lire('photo-' + id);
        try {
          if (d && d.d) { await setDoc(doc(bd, 'photos', id), { d: d.d }); mettre('photo-' + id, { d: d.d, s: (e0.db.persons[id] || {}).photo || 0 }); }
        } catch (e) {
          if (e.code !== 'permission-denied') throw e;
          vues.delete(id); mettre('photo-' + id, null);
        }
        if (E !== e0) return;
        delete E.photos[id];
      }
      let l = differences();
      const uid = util.uid, ancienne = E.membre.fiche || '', nouvelle = E.fiche;
      const prise = nouvelle !== ancienne;
      if (prise) {
        /* Prendre sa fiche et rendre l'ancienne se font avec le compte, en une seule fois. */
        [nouvelle, ancienne].forEach(id => {
          if (!id || !E.db.persons[id]) return;
          const i = l.findIndex(x => x.s === 'persons' && x.id === id), x = i >= 0 ? l.splice(i, 1)[0] : { s: 'persons', id, f: forme(E.db.persons[id]), avant: E.srv.persons[id] };
          if (id === nouvelle) x.par = uid; else if (E.par[id] === uid) x.par = '';
          l.unshift(x);
        });
      }
      let premier = prise;
      while (l.length || premier) {
        const lot = l.splice(0, 400), b = writeBatch(bd);
        lot.forEach(x => {
          const v = { ...x.f, m: serverTimestamp() };
          if (x.s === 'persons') v.par = x.par !== undefined ? x.par : E.par[x.id] || '';
          b.set(doc(bd, COL[x.s], x.id), v);
        });
        if (premier) b.update(doc(bd, 'membres', uid), { fiche: nouvelle });
        try {
          await b.commit();
          if (E !== e0) return;
          for (const x of lot) {
            if (E.srv[x.s][x.id] === x.avant) E.srv[x.s][x.id] = x.f;
            if (x.par !== undefined) E.par[x.id] = x.par;
            if (x.s === 'persons' && x.avant && x.avant.photo > 0 && !(x.f.photo > 0)) deleteDoc(doc(bd, 'photos', x.id)).catch(() => {});
          }
          if (premier) E.membre.fiche = nouvelle;
        } catch (e) {
          if (e.code !== 'permission-denied' && e.code !== 'invalid-argument') throw e;
          if (E !== e0) return;
          lot.forEach(x => { if (E.srv[x.s][x.id]) E.db[x.s][x.id] = { ...E.srv[x.s][x.id] }; else delete E.db[x.s][x.id]; });
          if (premier) E.fiche = ancienne;
          window.avertir && window.avertir('Ce changement a été refusé : cette fiche appartient à un autre membre.');
          montrer();
        }
        premier = false;
        garderLocal();
      }
    } while (encore);
  } catch (e) { erreur(e); } finally { clearTimeout(lent); enCours = false; }
}

/* ---- photos : demandées seulement quand elles sont affichées ---- */
const vues = new Map(), demandes = new Set();
function photo(id) {
  const p = E.db.persons[id], s = p ? p.photo : 0, v = vues.get(id);
  if (v && !v.s) v.s = s;
  if (v && v.s === s) return v.d;
  const k = id + '|' + s;
  if (!(s > 0) || demandes.has(k)) return '';
  demandes.add(k);
  (async () => {
    let r = await lire('photo-' + id);
    if (r && !r.s) r.s = s;
    if (!r || r.s !== s) {
      const d = await getDoc(doc(bd, 'photos', id));
      if (!d.exists()) return;
      r = { d: String(d.data().d), s };
      mettre('photo-' + id, r);
    }
    vues.set(id, r);
    window.photoArrivee(id);
  })().catch(() => demandes.delete(k));
  return '';
}

/* ---- fonctions attendues par ui.js ---- */
function fichier(json, nom) {
  const f = new File([json], nom, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).then(() => window.copieFaite(true), e => { if (e.name !== 'AbortError') window.copieFaite(false); }); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(f); a.download = nom; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  window.copieFaite(true);
}
let demandesAcces = [];
window.EN_LIGNE = true;
window.Telephone = {
  charger: () => JSON.stringify({ db: E.db, moi: E.fiche, ignores: E.ignores || {} }),
  enregistrer: j => { const o = JSON.parse(j); E.db = o.db; E.fiche = o.moi || ''; E.ignores = o.ignores; garderLocal(); envoyer(); return true; },
  photo,
  enregistrerPhoto: (id, d) => { const r = { d, s: 0 }; vues.set(id, r); mettre('photo-' + id, r); E.photos[id] = 1; return true; },
  partager: () => true, copie: fichier, recu: () => '',
  /* Propre à la version en ligne */
  admin: () => !!(E.membre && E.membre.admin),
  peut: id => { const p = E.par[id] || ''; return !p || p === util.uid || !!(E.membre && E.membre.admin) || !!(E.db.persons[id] && E.db.persons[id].dd); },
  pris: id => !!E.par[id] && E.par[id] !== util.uid,
  compte: () => util.email,
  membres: () => demandesAcces,
  decider: (uid, etat) => {
    const m = demandesAcces.find(x => x.uid === uid), b = writeBatch(bd);
    if (etat === 'ok') b.update(doc(bd, 'membres', uid), { etat });
    else {
      b.update(doc(bd, 'membres', uid), { etat, fiche: '' });
      if (m && m.fiche && E.par[m.fiche] === uid && E.srv.persons[m.fiche]) b.set(doc(bd, 'personnes', m.fiche), { ...E.srv.persons[m.fiche], par: '', m: serverTimestamp() });
    }
    b.commit().catch(() => window.avertir('Ce choix n’a pas pu être enregistré. Réessayez.'));
  },
  inviter: () => {
    const url = location.origin + location.pathname;
    if (navigator.share) navigator.share({ title: APPLI, text: 'Rejoignez notre arbre familial. Ouvrez ce lien dans Safari ou Chrome :', url }).catch(() => {});
    else navigator.clipboard.writeText(url).then(() => window.avertir('Lien copié.'), () => window.avertir(url));
  },
  sortir: async () => { await quitter(); await signOut(auth); location.reload(); }
};
async function quitter() { arrets.forEach(f => f()); arrets = []; clearTimeout(gardeT); E = null; await vider(); }
async function partir() { await quitter(); location.reload(); }
function lancer() {
  if (lancee) return;
  lancee = true;
  const s = document.createElement('script');
  s.src = 'ui.js' + (document.currentVersion || ''); s.onload = montrer;
  document.body.appendChild(s);
}

/* ---- comptes ---- */
const boutonSortir = '<button class="btn" data-c="sortir">Changer de compte</button>';
function ecran(h) {
  $('#app').innerHTML = window.Accueil(h);
}
const champ = (id, t, type, ac) => '<label class="f">' + t + '<input type="' + type + '" id="' + id + '" autocomplete="' + ac + '" maxlength="120"' + (type === 'email' ? ' autocapitalize="none"' : '') + '></label>';
const maison = () => { $('#app').innerHTML = window.Accueil.maison({}); };
function connexion(mode) {
  const n = mode === 'creer';
  ecran((mode ? '<h2>' + (n ? 'Créer mon compte' : 'Me connecter') + '</h2><form id="compte">' + (n ? champ('cnom', 'Prénom et nom', 'text', 'name') : '') + champ('cmail', 'Adresse e-mail', 'email', 'email') +
    champ('cpass', n ? 'Mot de passe (8 caractères au moins)' : 'Mot de passe', 'password', n ? 'new-password' : 'current-password') + '<p class="err" id="cerr" role="alert"></p><button class="btn p" type="submit">' + (n ? 'Créer mon compte' : 'Me connecter') + '</button></form>' +
    (n ? '' : '<button class="btn" data-c="oubli">Mot de passe oublié</button>') + '<button class="btn" data-c="debut">Retour</button>'
    : '<h2>Connectez-vous pour ouvrir l’arbre</h2><p>Seules les personnes acceptées par l’administrateur voient les fiches.</p><p class="err" id="cerr" role="alert"></p>' +
    '<button class="btn p" data-c="google">Continuer avec Google</button><div class="add"><button class="btn" data-c="entrer">Me connecter avec un e‑mail</button><button class="btn" data-c="creer">Créer un compte avec un e‑mail</button></div><button class="btn" data-c="maison">Retour à l’accueil</button>'));
}
/* Sans compte ouvert, l'accueil et « À propos » se lisent ; tout le reste demande la connexion. */
document.addEventListener('click', e => {
  const b = !lancee && e.target.closest('[data-a]');
  if (!b) return;
  if (b.dataset.v === 'accueil') maison();
  else if (b.dataset.v === 'apropos') $('#app').innerHTML = '<header><h1>À propos</h1></header><main>' + window.Accueil.apropos('ligne') + '</main>' + window.Barre('apropos');
  else connexion();
});
const MSG = {
  'auth/invalid-credential': 'L’adresse ou le mot de passe est incorrect.', 'auth/user-not-found': 'L’adresse ou le mot de passe est incorrect.', 'auth/wrong-password': 'L’adresse ou le mot de passe est incorrect.',
  'auth/email-already-in-use': 'Cette adresse a déjà un compte. Touchez Retour, puis « Me connecter ».', 'auth/invalid-email': 'Cette adresse e-mail n’est pas valide.', 'auth/missing-email': 'Écrivez votre adresse e-mail.',
  'auth/weak-password': 'Choisissez un mot de passe plus long.', 'auth/network-request-failed': 'Pas de connexion. Réessayez.', 'auth/too-many-requests': 'Trop d’essais. Attendez quelques minutes.',
  'auth/popup-blocked': 'La fenêtre Google a été bloquée. Ouvrez ce lien dans Safari ou Chrome, puis réessayez.', 'auth/unauthorized-domain': 'Cette adresse de site n’est pas encore autorisée dans Firebase.', 'auth/operation-not-allowed': 'Cette façon de se connecter n’est pas encore activée dans Firebase.'
};
function souci(e) {
  if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return;
  const z = $('#cerr'); if (z) z.textContent = MSG[e.code] || 'La connexion a échoué. Ouvrez ce lien dans Safari ou Chrome, puis réessayez.';
}
const C = {
  maison, debut: () => connexion(), entrer: () => connexion('entrer'), creer: () => connexion('creer'),
  google: () => signInWithPopup(auth, new GoogleAuthProvider()).catch(souci),
  oubli: () => sendPasswordResetEmail(auth, $('#cmail').value.trim()).then(() => { $('#cerr').textContent = 'Un message pour changer le mot de passe est parti, s’il existe un compte à cette adresse. Regardez aussi les indésirables.'; }, souci),
  sortir: () => window.Telephone.sortir(),
  confirme: async () => { await util.reload(); if (auth.currentUser.emailVerified) { await auth.currentUser.getIdToken(true); entrer(auth.currentUser); } else $('#cerr').textContent = 'L’adresse n’est pas encore confirmée.'; },
  renvoyer: () => sendEmailVerification(util).then(() => { $('#cerr').textContent = 'Message renvoyé.'; }, souci)
};
document.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) Promise.resolve(C[b.dataset.c]()).catch(souci); });
let nomCree = '';
document.addEventListener('submit', async e => {
  if (e.target.id !== 'compte') return;
  e.preventDefault();
  const m = $('#cmail').value.trim(), p = $('#cpass').value, n = $('#cnom');
  try {
    if (!n) { await signInWithEmailAndPassword(auth, m, p); return; }
    nomCree = n.value.trim();
    if (!nomCree) { $('#cerr').textContent = 'Écrivez votre prénom et votre nom.'; return; }
    if (p.length < 8) { $('#cerr').textContent = 'Choisissez un mot de passe d’au moins 8 caractères.'; return; }
    const r = await createUserWithEmailAndPassword(auth, m, p);
    await updateProfile(r.user, { displayName: nomCree });
    await sendEmailVerification(r.user);
  } catch (x) { souci(x); }
});

async function entrer(u) {
  util = u;
  if (!u.emailVerified) {
    ecran('<h2>Confirmez votre adresse</h2><p>Un message est parti à <b>' + esc(u.email) + '</b>. Ouvrez le lien qu’il contient, puis revenez ici. Regardez aussi dans les indésirables.</p><p class="err" id="cerr" role="alert"></p><button class="btn p" data-c="confirme">C’est fait</button><button class="btn" data-c="renvoyer">Renvoyer le message</button>' + boutonSortir);
    return;
  }
  await ouvert;
  let c = null;
  try { c = JSON.parse(await lire('etat') || 'null'); } catch (e) {}
  if (c && c.uid !== u.uid) { await vider(); c = null; }
  E = c || neuf(u.uid);
  let suivi = false, cree = false;
  if (!E.pret) ecran('<h2>Ouverture de l’arbre…</h2>' + boutonSortir);
  else lancer();
  const ref = doc(bd, 'membres', u.uid);
  arrets.push(onSnapshot(ref, { includeMetadataChanges: true }, d => {
    if (!E || d.metadata.fromCache || d.metadata.hasPendingWrites) return;
    if (!d.exists()) {
      if (lancee) { partir(); return; }
      if (cree) return;
      cree = true;
      const f = { nom: (u.displayName || nomCree || u.email).slice(0, 120), email: u.email, fiche: '', t: serverTimestamp() };
      /* Seul l'administrateur, reconnu par les règles, peut s'accepter lui-même. */
      setDoc(ref, { ...f, etat: 'ok', admin: true }).catch(() => setDoc(ref, { ...f, etat: 'attente' })).catch(erreur);
      return;
    }
    const m = d.data();
    if (m.etat !== 'ok') {
      if (lancee) { partir(); return; }
      ecran(m.etat === 'attente' ? '<h2>Demande envoyée</h2><p>L’administrateur doit accepter votre compte <b>' + esc(u.email) + '</b>. L’arbre s’ouvrira ici dès que ce sera fait.</p>' + boutonSortir
        : '<h2>Accès refusé</h2><p>L’administrateur n’a pas donné accès à l’arbre au compte <b>' + esc(u.email) + '</b>.</p>' + boutonSortir);
      return;
    }
    const avant = E.membre;
    if (!avant || E.fiche === (avant.fiche || '')) { if (E.fiche !== m.fiche) { E.fiche = m.fiche; montrer(); } }
    E.membre = { etat: m.etat, fiche: m.fiche, admin: m.admin === true };
    garderLocal();
    if (suivi) return;
    suivi = true;
    if (!lancee) ecran('<h2>Ouverture de l’arbre…</h2>');
    ecouter();
    if (E.membre.admin) arrets.push(onSnapshot(collection(bd, 'membres'), s => {
      demandesAcces = s.docs.map(x => ({ uid: x.id, moi: x.id === u.uid, nom: String(x.data().nom || ''), email: String(x.data().email || ''), etat: x.data().etat, fiche: x.data().fiche || '' }));
      montrer();
    }, () => {}));
  }, erreur));
}
connexionInitiale();
function connexionInitiale() {
  ecran('<h2>Ouverture…</h2>');
  let vu = null;
  onAuthStateChanged(auth, u => {
    if (u) { if (vu !== u.uid) { vu = u.uid; entrer(u); } }
    else if (vu) location.reload();
    else maison();
  });
}
