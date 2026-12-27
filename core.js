/* Données de l'arbre : personnes, liens, parenté, fusion. Aucun accès à l'écran ici. */
(function (root) {
'use strict';
var ID = /^[a-z0-9]{8,40}$/;
var DATE = /^\d{4}(-\d{2}(-\d{2})?)?$/;

function vide() { return { v: 1, persons: {}, links: {} }; }
function newId() {
  var a = new Uint8Array(10), s = '';
  root.crypto.getRandomValues(a);
  for (var i = 0; i < a.length; i++) s += ('0' + a[i].toString(16)).slice(-2);
  return s;
}
function norm(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
}

function Arbre(db) {
  this.db = db || vide();
  this._ix = null;
}
var A = Arbre.prototype;

A._t = function (old) { return Math.max(Date.now(), (old || 0) + 1); };
A._dirty = function () { this._ix = null; };

/* Une fiche fusionnée pointe vers la fiche gardée (into). Deux téléphones peuvent
   fusionner en sens inverse : dans ce cas le plus petit identifiant l'emporte. */
A.resolve = function (id) {
  var P = this.db.persons, seen = [], cur = id;
  while (P[cur] && P[cur].into && P[P[cur].into]) {
    var i = seen.indexOf(cur);
    if (i >= 0) return seen.slice(i).sort()[0];
    seen.push(cur);
    cur = P[cur].into;
  }
  return cur;
};
A.get = function (id) {
  var r = this.resolve(id), p = this.db.persons[r];
  return p && !p.del ? p : null;
};

A.ix = function () {
  if (this._ix) return this._ix;
  var self = this, db = this.db, ids = [], par = new Map(), chi = new Map(), sp = new Map(), raw = new Map();
  Object.keys(db.persons).forEach(function (id) {
    if (!db.persons[id].del && self.resolve(id) === id) {
      ids.push(id); par.set(id, []); chi.set(id, []); sp.set(id, []);
    }
  });
  var plinks = [];
  Object.keys(db.links).forEach(function (k) {
    if (db.links[k].del) return;
    var s = k.split('|'), a = self.resolve(s[1]), b = self.resolve(s[2]);
    if (a === b || !par.has(a) || !par.has(b)) return;
    if (s[0] === 'C' && b < a) { var x = a; a = b; b = x; }
    var nk = s[0] + '|' + a + '|' + b;
    if (raw.has(nk)) { raw.get(nk).push(k); return; }
    raw.set(nk, [k]);
    if (s[0] === 'C') { sp.get(a).push(b); sp.get(b).push(a); }
    else plinks.push([a, b, db.links[k].t, nk]);
  });
  function fill(list) { list.forEach(function (l) { chi.get(l[0]).push(l[1]); par.get(l[1]).push(l[0]); }); }
  fill(plinks);
  /* Une réunion de deux arbres peut créer une boucle (être son propre ancêtre). */
  var deg = new Map(), q = [], n = 0;
  ids.forEach(function (i) { deg.set(i, par.get(i).length); if (!par.get(i).length) q.push(i); });
  while (q.length) { var c = q.pop(); n++; chi.get(c).forEach(function (k) { deg.set(k, deg.get(k) - 1); if (!deg.get(k)) q.push(k); }); }
  if (n < ids.length) {
    ids.forEach(function (i) { par.set(i, []); chi.set(i, []); });
    plinks.sort(function (x, y) { return x[2] - y[2] || (x[3] < y[3] ? -1 : 1); });
    plinks.forEach(function (l) { if (!reach(chi, l[1], l[0])) fill([l]); });
  }
  function cmp(x, y) {
    var a = db.persons[x].dn || '9999', b = db.persons[y].dn || '9999';
    return a < b ? -1 : a > b ? 1 : x < y ? -1 : 1;
  }
  chi.forEach(function (l) { l.sort(cmp); });
  par.forEach(function (l) {
    l.sort(function (x, y) {
      var r = { H: 0, F: 2 }, a = r[db.persons[x].sexe], b = r[db.persons[y].sexe];
      return (a === undefined ? 1 : a) - (b === undefined ? 1 : b) || cmp(x, y);
    });
  });
  return (this._ix = { ids: ids, par: par, chi: chi, sp: sp, raw: raw });
};
function reach(map, from, to) {
  var st = [from], seen = new Set();
  while (st.length) {
    var c = st.pop();
    if (c === to) return true;
    if (seen.has(c)) continue;
    seen.add(c);
    (map.get(c) || []).forEach(function (x) { st.push(x); });
  }
  return false;
}

A.all = function () { return this.ix().ids; };
A.parents = function (id) { return this.ix().par.get(id) || []; };
A.children = function (id) { return this.ix().chi.get(id) || []; };
A.spouses = function (id) { return this.ix().sp.get(id) || []; };
/* Conjoints déclarés, puis autres parents des enfants. */
A.partners = function (id) {
  var self = this, r = this.spouses(id).slice();
  this.children(id).forEach(function (c) {
    self.parents(c).forEach(function (p) { if (p !== id && r.indexOf(p) < 0) r.push(p); });
  });
  return r;
};
A.siblings = function (id) {
  var self = this, r = [];
  this.parents(id).forEach(function (p) {
    self.children(p).forEach(function (c) { if (c !== id && r.indexOf(c) < 0) r.push(c); });
  });
  return r;
};
A.isHalf = function (a, b) {
  var x = this.parents(a), y = this.parents(b);
  return x.length > 1 && y.length > 1 && x.filter(function (p) { return y.indexOf(p) >= 0; }).length === 1;
};
A.isAncestor = function (a, b) { return a !== b && reach(this.ix().chi, a, b); };
A.isBlank = function (id) { var p = this.get(id); return !!p && !p.nom && !p.prenom; };

/* ---- modifications ---- */
A.save = function (p) {
  var id = p.id || newId(), old = this.db.persons[id];
  var r = { nom: '', prenom: '', sexe: '', dn: '', ln: '', dd: 0, dc: '', photo: 0 };
  Object.keys(r).forEach(function (k) {
    if (p[k] !== undefined) r[k] = p[k]; else if (old && old[k] !== undefined) r[k] = old[k];
  });
  if (old && old.into) r.into = old.into;
  r.t = this._t(old && old.t);
  this.db.persons[id] = r;
  this._dirty();
  return id;
};
A.remove = function (id) {
  var p = this.db.persons[id];
  p.del = 1; p.t = this._t(p.t); this._dirty();
};
A._link = function (k) { var o = this.db.links[k]; this.db.links[k] = { t: this._t(o && o.t) }; this._dirty(); };
A.canParent = function (parent, child) { return parent !== child && !this.isAncestor(child, parent); };
A.addParentLink = function (parent, child) {
  if (!this.canParent(parent, child)) throw new Error('Ce lien est impossible : une personne ne peut pas être son propre ancêtre.');
  this._link('P|' + parent + '|' + child);
};
A.addSpouse = function (a, b) { if (a !== b) this._link('C|' + (a < b ? a + '|' + b : b + '|' + a)); };
A.unlink = function (type, a, b) {
  var self = this, k = type + '|' + (type === 'C' && b < a ? b + '|' + a : a + '|' + b);
  (this.ix().raw.get(k) || []).forEach(function (r) {
    self.db.links[r] = { t: self._t(self.db.links[r].t), del: 1 };
  });
  this._dirty();
};
/* Frères et sœurs passent par un parent commun ; s'il est inconnu, on crée une fiche à compléter. */
A.addSibling = function (id, sib, via) {
  var self = this, ps = via && via.length ? via : this.parents(id);
  if (!ps.length) {
    var theirs = this.parents(sib).filter(function (p) { return self.canParent(p, id); });
    if (theirs.length) { theirs.slice(0, 2).forEach(function (p) { self.addParentLink(p, id); }); return; }
    var b = this.save({}); this.addParentLink(b, id); ps = [b];
  }
  ps.forEach(function (p) { if (self.parents(sib).indexOf(p) < 0) self.addParentLink(p, sib); });
};
A.fuse = function (keep, drop) {
  if (keep === drop) return;
  if (this.isAncestor(keep, drop) || this.isAncestor(drop, keep)) throw new Error('Ces deux fiches sont parent et descendant : elles ne peuvent pas être fusionnées.');
  var k = this.db.persons[keep], d = this.db.persons[drop];
  ['nom', 'prenom', 'sexe', 'ln', 'dc', 'dd'].forEach(function (f) { if (!k[f] && d[f]) k[f] = d[f]; });
  if ((d.dn || '').length > (k.dn || '').length) k.dn = d.dn;
  k.t = this._t(k.t);
  d.into = keep; d.t = this._t(d.t);
  delete k.into;
  this._dirty();
};

/* ---- parenté ---- */
/* Pour chaque parent de sang : u générations à monter depuis « id », puis d à descendre. */
A.blood = function (id) {
  var self = this, res = new Map(), up = new Map([[id, 0]]), q = [id], i, b = [];
  for (i = 0; i < q.length; i++) this.parents(q[i]).forEach(function (p) {
    if (!up.has(p)) { up.set(p, up.get(q[i]) + 1); q.push(p); }
  });
  function push(s, x) { (b[s] = b[s] || []).push(x); }
  up.forEach(function (u, p) { push(u, [p, u, 0]); });
  for (var s = 0; s < b.length; s++) for (i = 0; b[s] && i < b[s].length; i++) {
    var x = b[s][i];
    if (res.has(x[0])) continue;
    res.set(x[0], { u: x[1], d: x[2] });
    self.children(x[0]).forEach(function (c) { if (!res.has(c)) push(s + 1, [c, x[1], x[2] + 1]); });
  }
  return res;
};
function g(sexe, h, f, n) { return sexe === 'H' ? h : sexe === 'F' ? f : n; }
function rep(n) { return n > 0 ? new Array(n + 1).join('arrière-') : ''; }
function bloodLabel(u, d, s) {
  if (!u && !d) return 'soi-même';
  if (!d) return u === 1 ? g(s, 'père', 'mère', 'parent') : rep(u - 2) + g(s, 'grand-père', 'grand-mère', 'grand-parent');
  if (!u) return d === 1 ? g(s, 'fils', 'fille', 'enfant') : rep(d - 2) + g(s, 'petit-fils', 'petite-fille', 'petit-enfant');
  if (u === 1 && d === 1) return g(s, 'frère', 'sœur', 'frère ou sœur');
  if (u === 1) return d === 2 ? g(s, 'neveu', 'nièce', 'neveu ou nièce') : rep(d - 3) + g(s, 'petit-neveu', 'petite-nièce', 'petit-neveu ou petite-nièce');
  if (d === 1) return u === 2 ? g(s, 'oncle', 'tante', 'oncle ou tante') : rep(u - 3) + g(s, 'grand-oncle', 'grand-tante', 'grand-oncle ou grand-tante');
  var c = g(s, 'cousin', 'cousine', 'cousin ou cousine');
  if (u === 2 && d === 2) return c + g(s, ' germain', ' germaine', ' germain(e)');
  if (u === 3 && d === 3) return g(s, 'cousin issu', 'cousine issue', 'cousin(e) issu(e)') + ' de germain';
  if (u === 2 && d === 3) return g(s, 'fils', 'fille', 'enfant') + ' de cousin germain';
  if (u === 3 && d === 2) return g(s, 'cousin germain', 'cousine germaine', 'cousin(e) germain(e)') + ' d’un parent';
  return g(s, 'cousin éloigné', 'cousine éloignée', 'cousin(e) éloigné(e)');
}
/* Libellé de parenté de tout le monde par rapport à « id ». */
A.kin = function (id) {
  var self = this, out = new Map(), bl = this.blood(id);
  function sx(x) { return self.db.persons[x].sexe; }
  bl.forEach(function (r, x) {
    var l = bloodLabel(r.u, r.d, sx(x));
    if (r.u === 1 && r.d === 1 && self.isHalf(id, x)) l = g(sx(x), 'demi-frère', 'demi-sœur', 'demi-frère ou demi-sœur');
    out.set(x, l);
  });
  var mine = this.partners(id), sps = this.spouses(id);
  mine.forEach(function (x) {
    if (!out.has(x)) out.set(x, sps.indexOf(x) >= 0 ? g(sx(x), 'conjoint', 'conjointe', 'conjoint(e)') : 'autre parent de vos enfants');
  });
  bl.forEach(function (r, x) {
    if (x === id) return;
    self.partners(x).forEach(function (y) {
      if (out.has(y)) return;
      var s = sx(y), l;
      if (r.d === 0 && r.u === 1) l = g(s, 'beau-père', 'belle-mère', 'beau-parent');
      else if (r.u === 0 && r.d === 1) l = g(s, 'gendre', 'belle-fille', 'gendre ou belle-fille');
      else if (r.u === 1 && r.d === 1) l = g(s, 'beau-frère', 'belle-sœur', 'beau-frère ou belle-sœur');
      else l = bloodLabel(r.u, r.d, s) + ' par alliance';
      out.set(y, l);
    });
  });
  sps.forEach(function (c) {
    self.blood(c).forEach(function (r, y) {
      if (out.has(y)) return;
      var s = sx(y), l;
      if (r.u === 1 && !r.d) l = g(s, 'beau-père', 'belle-mère', 'beau-parent');
      else if (!r.u && r.d === 1) l = g(s, 'beau-fils', 'belle-fille', 'enfant du conjoint');
      else if (r.u === 1 && r.d === 1) l = g(s, 'beau-frère', 'belle-sœur', 'beau-frère ou belle-sœur');
      else l = bloodLabel(r.u, r.d, s) + ' par alliance';
      out.set(y, l);
    });
  });
  return out;
};
/* Proches déduits, pour la fiche. */
A.groups = function (id) {
  var r = { oncles: [], neveux: [], cousins: [], grandsParents: [], petitsEnfants: [] };
  this.blood(id).forEach(function (k, x) {
    if (k.d === 0 && k.u >= 2) r.grandsParents.push(x);
    else if (k.u === 0 && k.d >= 2) r.petitsEnfants.push(x);
    else if (k.d === 1 && k.u >= 2) r.oncles.push(x);
    else if (k.u === 1 && k.d >= 2) r.neveux.push(x);
    else if (k.u >= 2 && k.d >= 2) r.cousins.push(x);
  });
  return r;
};
A.warning = function (id) {
  var self = this, p = this.get(id), y = function (q) { return q.dn ? +q.dn.slice(0, 4) : 0; }, w = '';
  if (this.parents(id).length > 2) w = 'Plus de deux parents sont enregistrés : il y a peut-être un doublon à fusionner.';
  this.parents(id).forEach(function (q) {
    q = self.get(q);
    if (y(q) && y(p) && y(q) >= y(p)) w = 'Date à vérifier : un parent est né la même année ou après cette personne.';
  });
  return w;
};

/* ---- plan de l'arbre ---- */
var W = 150, H = 66, GX = 22, GY = 62, PX = 26;
A.roots = function (id) {
  var self = this, seen = new Set(), st = [id], tops = [];
  while (st.length) {
    var c = st.pop();
    if (seen.has(c)) continue;
    seen.add(c);
    var ps = this.parents(c);
    if (ps.length) ps.forEach(function (p) { st.push(p); }); else tops.push(c);
  }
  var used = new Set(), out = [];
  tops.forEach(function (t) {
    if (used.has(t)) return;
    used.add(t);
    self.partners(t).forEach(function (q) { if (tops.indexOf(q) >= 0) used.add(q); });
    out.push(t);
  });
  function size(t) { var s = new Set(), k = [t]; while (k.length) { var c = k.pop(); if (!s.has(c)) { s.add(c); self.children(c).forEach(function (x) { k.push(x); }); } } return s.size; }
  return out.map(function (t) { return [t, size(t)]; }).sort(function (a, b) { return b[1] - a[1]; }).map(function (x) { return x[0]; });
};
A.layoutDown = function (rootId) {
  var self = this, seen = new Set(), cards = [], lines = [];
  function build(id) {
    seen.add(id);
    var n = { id: id, ps: self.partners(id), ch: [], more: false }, used = [];
    n.ps.concat([null]).forEach(function (q) {
      self.children(id).forEach(function (c) {
        if (used.indexOf(c) >= 0) return;
        if (q !== null && self.parents(c).indexOf(q) < 0) return;
        used.push(c);
        if (seen.has(c)) { n.more = true; return; }
        n.ch.push({ via: q, n: build(c) });
      });
    });
    n.uw = W + n.ps.length * (W + PX);
    var cw = n.ch.reduce(function (s, c) { return s + c.n.w; }, 0) + Math.max(0, n.ch.length - 1) * GX;
    n.cw = cw; n.w = Math.max(n.uw, cw);
    return n;
  }
  function place(n, x, y) {
    var ux = x + (n.w - n.uw) / 2, cx = x + (n.w - n.cw) / 2, my = y + H / 2;
    cards.push({ id: n.id, x: ux, y: y, more: n.more });
    n.ps.forEach(function (q, i) {
      var qx = ux + (i + 1) * (W + PX);
      cards.push({ id: q, x: qx, y: y, partner: true });
      lines.push('M' + (qx - PX) + ' ' + my + 'H' + qx);
    });
    n.ch.forEach(function (c) {
      place(c.n, cx, y + H + GY);
      var tx = cx + (c.n.w - c.n.uw) / 2 + W / 2, i = c.via === null ? -1 : n.ps.indexOf(c.via);
      var sx = i < 0 ? ux + W / 2 : ux + (i + 1) * (W + PX) - PX / 2, sy = i < 0 ? y + H : my;
      var by = y + H + GY / 2 + (i > 0 ? -Math.min(i, 3) * 7 : 0);
      lines.push('M' + sx + ' ' + sy + 'V' + by + 'H' + tx + 'V' + (y + H + GY));
      cx += c.n.w + GX;
    });
  }
  place(build(rootId), 0, 0);
  return finish(cards, lines);
};
A.layoutUp = function (id) {
  var self = this, seen = new Set(), cards = [], lines = [];
  function build(p) {
    seen.add(p);
    var n = { id: p, up: [], more: false };
    self.parents(p).forEach(function (q) { if (seen.has(q)) n.more = true; else n.up.push(build(q)); });
    n.w = Math.max(W, n.up.reduce(function (s, u) { return s + u.w; }, 0) + Math.max(0, n.up.length - 1) * GX);
    return n;
  }
  function place(n, x, y) {
    var tw = n.up.reduce(function (s, u) { return s + u.w; }, 0) + Math.max(0, n.up.length - 1) * GX;
    var cx = x + (n.w - tw) / 2, mid = x + n.w / 2;
    cards.push({ id: n.id, x: mid - W / 2, y: y, more: n.more });
    n.up.forEach(function (u) {
      place(u, cx, y - H - GY);
      lines.push('M' + mid + ' ' + y + 'V' + (y - GY / 2) + 'H' + (cx + u.w / 2) + 'V' + (y - GY));
      cx += u.w + GX;
    });
  }
  place(build(id), 0, 0);
  var min = cards.reduce(function (m, c) { return Math.min(m, c.y); }, 0);
  cards.forEach(function (c) { c.y -= min; });
  var r = finish(cards, lines); r.dy = -min;
  return r;
};
function finish(cards, lines) {
  var w = 0, h = 0;
  cards.forEach(function (c) { w = Math.max(w, c.x + W); h = Math.max(h, c.y + H); });
  return { cards: cards, path: lines.join(''), w: w, h: h, dy: 0 };
}

/* ---- échange entre téléphones ---- */
function str(x, n) { return typeof x === 'string' ? x.slice(0, n) : ''; }
/* Ne garde d'un fichier reçu que ce qui a la forme attendue. */
function clean(o) {
  if (!o || o.format !== 'arbre-familial' || typeof o.persons !== 'object' || !o.persons || typeof o.links !== 'object' || !o.links)
    throw new Error('Ce fichier n’est pas un arbre familial.');
  if (o.v > 1) throw new Error('Ce fichier vient d’une version plus récente de l’appli. Mettez l’appli à jour.');
  var db = vide(), max = Date.now() + 864e5, photos = {};
  function time(t) { return typeof t === 'number' && t > 0 ? Math.min(Math.floor(t), max) : 1; }
  Object.keys(o.persons).forEach(function (id) {
    var p = o.persons[id];
    if (!ID.test(id) || !p || typeof p !== 'object') return;
    var r = { nom: str(p.nom, 80), prenom: str(p.prenom, 80), sexe: p.sexe === 'H' || p.sexe === 'F' ? p.sexe : '',
      dn: DATE.test(p.dn) ? p.dn : '', ln: str(p.ln, 120), dd: p.dd ? 1 : 0, dc: DATE.test(p.dc) ? p.dc : '', photo: 0, t: time(p.t) };
    if (p.del) r.del = 1;
    if (typeof p.into === 'string' && ID.test(p.into) && p.into !== id) r.into = p.into;
    var ph = o.photos && o.photos[id];
    if (p.photo > 0 && typeof ph === 'string' && ph.length < 3e6 && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(ph)) { r.photo = time(p.photo); photos[id] = ph; }
    else if (p.photo < 0) r.photo = -time(-p.photo);
    db.persons[id] = r;
  });
  Object.keys(o.links).forEach(function (k) {
    var s = k.split('|'), l = o.links[k];
    if (s.length !== 3 || (s[0] !== 'P' && s[0] !== 'C') || !ID.test(s[1]) || !ID.test(s[2]) || s[1] === s[2] || !l) return;
    db.links[k] = { t: time(l.t) };
    if (l.del) db.links[k].del = 1;
  });
  return { db: db, photos: photos };
}
/* La modification la plus récente l'emporte, fiche par fiche et lien par lien. */
A.absorb = function (o) {
  var self = this, c = clean(o), P = this.db.persons, L = this.db.links, take = {}, before = new Set(this.all()), upd = 0;
  Object.keys(c.db.persons).forEach(function (id) {
    var a = P[id], b = c.db.persons[id], into;
    if (a) into = a.into && b.into ? (a.t >= b.t ? a.into : b.into) : a.into || b.into;
    /* La photo la plus récente gagne, à part du reste de la fiche (négatif : photo retirée). */
    var pa = a ? a.photo || 0 : 0, pb = b.photo, photo = Math.abs(pb) > Math.abs(pa) ? pb : pa, was = a && a.t;
    if (!a || b.t > a.t) P[id] = b;
    P[id].photo = photo;
    if (photo !== pa && photo > 0) take[id] = c.photos[id];
    if (a && (b.t > was || photo !== pa)) upd++;
    if (into) P[id].into = into;
  });
  Object.keys(c.db.links).forEach(function (k) { if (!L[k] || c.db.links[k].t > L[k].t) L[k] = c.db.links[k]; });
  this._dirty();
  var added = this.all().filter(function (i) { return !before.has(i); }).length;
  return { added: added, updated: upd, photos: take };
};
A.pack = function (photoOf) {
  var self = this, photos = {};
  Object.keys(this.db.persons).forEach(function (id) {
    var p = self.db.persons[id], d = !p.del && p.photo > 0 ? photoOf(id) : '';
    if (d) photos[id] = d;
  });
  return { format: 'arbre-familial', v: 1, persons: this.db.persons, links: this.db.links, photos: photos };
};
A.duplicates = function (ignored) {
  var self = this, by = new Map(), out = [];
  this.all().forEach(function (id) {
    var p = self.get(id);
    if (!p.nom || !p.prenom) return;
    var k = norm(p.nom) + ' ' + norm(p.prenom);
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(id);
  });
  by.forEach(function (l) {
    for (var i = 0; i < l.length; i++) for (var j = i + 1; j < l.length; j++) {
      var a = self.get(l[i]).dn || '', b = self.get(l[j]).dn || '', key = [l[i], l[j]].sort().join('|');
      if (a.indexOf(b) !== 0 && b.indexOf(a) !== 0) continue;
      if (ignored && ignored[key]) continue;
      if (self.isAncestor(l[i], l[j]) || self.isAncestor(l[j], l[i])) continue;
      out.push([l[i], l[j]]);
    }
  });
  return out;
};

root.Arbre = Arbre;
root.ArbreOutils = { vide: vide, norm: norm, clean: clean, W: W, H: H };
if (typeof module !== 'undefined') module.exports = { Arbre: Arbre, vide: vide, norm: norm };
})(typeof window !== 'undefined' ? window : globalThis);
