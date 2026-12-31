// Points, objectif de la semaine, badges et récompenses. Les points viennent du travail fait, jamais du hasard.
import { lire, ecrire, cleJour, lireHistorique } from './stockage.js';

export const GAINS = { question: 1, corrigee: 1, seance: 10, examen: 10, dictee: 10, ecrit: 15, semaine: 30 };
const VIDE = () => ({ points: 0, cumul: 0, jour: { j: '', n: 0, ids: [], faits: [] }, actifs: [], semaines: [], compteurs: {}, badges: {}, ecrits: [], liste: [], demandes: [], bonus: [], objectif: 4 });

export function etat() {
  const e = lire('recompenses', null);
  if (e) return { ...VIDE(), ...e };
  // Première ouverture : le travail déjà fait compte aussi, une fois par question et par jour.
  const v = VIDE();
  const deja = new Set(lireHistorique().filter((x) => x.j === 1).map((x) => `${x.i} ${cleJour(new Date(x.t))}`));
  v.points = v.cumul = v.compteurs.justes = deja.size;
  ecrire('recompenses', v);
  return v;
}
const garder = (e) => ecrire('recompenses', e);
const crediter = (e, n) => { e.points += n; e.cumul += n; return n; };
const compter = (e, k, n = 1) => { e.compteurs[k] = (e.compteurs[k] || 0) + n; };
const ouvrirJour = (e, d) => { const j = cleJour(d); if (e.jour.j !== j) e.jour = { j, n: 0, ids: [], faits: [] }; };
export const lundi = (d) => cleJour(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)));
export const joursActifs = (e, d = new Date()) => { const l = lundi(d); return e.actifs.filter((j) => { const [a, m, k] = j.split('-').map(Number); return lundi(new Date(a, m - 1, k)) === l; }).length; };
function marquerActif(e, d) {
  const j = cleJour(d);
  if (!e.actifs.includes(j)) e.actifs = [...e.actifs, j].slice(-60);
  const l = lundi(d);
  if (joursActifs(e, d) < e.objectif || e.semaines.includes(l)) return 0;
  e.semaines.push(l);
  return crediter(e, GAINS.semaine);
}

// Chaque fonction renvoie { points, semaine } : ce qui vient d'être gagné.
export function repondre(id, juste, corrigee, d = new Date()) {
  const e = etat();
  ouvrirJour(e, d);
  let points = 0;
  e.jour.n++;
  // Une même question ne rapporte qu'une fois par jour.
  if (juste && !e.jour.ids.includes(id)) {
    e.jour.ids.push(id);
    points += crediter(e, GAINS.question + (corrigee ? GAINS.corrigee : 0));
    compter(e, 'justes');
    if (corrigee) compter(e, 'corrigees');
  }
  const semaine = e.jour.n >= 10 ? marquerActif(e, d) : 0;
  garder(e);
  return { points, semaine };
}
// type : seance, examen, dictee, ecrit. reussi : le travail est assez sérieux pour rapporter des points.
export function terminer(type, id, reussi, { sansFaute = false, bonneNote = false } = {}, d = new Date()) {
  const e = etat();
  ouvrirJour(e, d);
  const cle = `${type} ${id}`;
  const deja = type === 'ecrit' ? e.ecrits.includes(id) : e.jour.faits.includes(cle);
  let [points, semaine] = [0, 0];
  if (reussi && !deja) {
    if (type === 'ecrit') e.ecrits.push(id); else e.jour.faits.push(cle);
    points = crediter(e, GAINS[type]);
    compter(e, type);
    if (sansFaute) compter(e, 'sansFaute');
    if (bonneNote) compter(e, 'bonneNote');
    semaine = marquerActif(e, d);
    garder(e);
  }
  return { points, semaine };
}

/* ---------- Badges ---------- */
// valeur(compteurs, état, { chapitres, matieres }) : les deux derniers sont calculés par l'application.
export const BADGES = [
  ['depart', 'Premier pas', 'Finir une séance du jour', 1, (c) => c.seance],
  ['seances10', 'Bon rythme', 'Finir 10 séances du jour', 10, (c) => c.seance],
  ['seances50', 'Endurance', 'Finir 50 séances du jour', 50, (c) => c.seance],
  ['semaine1', 'Semaine tenue', 'Atteindre l’objectif de la semaine', 1, (c, e) => e.semaines.length],
  ['semaine5', 'Régulier', 'Atteindre 5 fois l’objectif de la semaine', 5, (c, e) => e.semaines.length],
  ['semaine15', 'Jusqu’au bout', 'Atteindre 15 fois l’objectif de la semaine', 15, (c, e) => e.semaines.length],
  ['justes100', 'Cent réponses justes', '100 réponses justes', 100, (c) => c.justes],
  ['justes1000', 'Mille réponses justes', '1 000 réponses justes', 1000, (c) => c.justes],
  ['corrigees20', 'Persévérant', 'Réussir 20 questions ratées auparavant', 20, (c) => c.corrigees],
  ['chapitre1', 'Chapitre maîtrisé', 'Maîtriser un chapitre', 1, (c, e, x) => x.chapitres],
  ['chapitre20', 'Vingt chapitres', 'Maîtriser 20 chapitres', 20, (c, e, x) => x.chapitres],
  ['matiere1', 'Matière complète', 'Maîtriser tous les chapitres d’une matière', 1, (c, e, x) => x.matieres],
  ['dictees5', 'À l’écoute', 'Faire 5 dictées', 5, (c) => c.dictee],
  ['sansfaute', 'Sans faute', 'Réussir une dictée sans aucune faute', 1, (c) => c.sansFaute],
  ['ecrits5', 'Rédacteur', 'Rédiger 5 sujets', 5, (c) => c.ecrit],
  ['examens5', 'Prêt pour l’examen', '5 entraînements chronométrés avec au moins 70 % de réussite', 5, (c) => c.bonneNote],
].map(([id, titre, detail, seuil, valeur]) => ({ id, titre, detail, seuil, valeur }));
export const avancement = (b, e, x) => Math.min(b.seuil, b.valeur(e.compteurs, e, x) || 0);
export function nouveauxBadges(x, d = new Date()) {
  const e = etat();
  const t = BADGES.filter((b) => !e.badges[b.id] && avancement(b, e, x) >= b.seuil);
  if (t.length) { for (const b of t) e.badges[b.id] = cleJour(d); garder(e); }
  return t;
}

/* ---------- Récompenses choisies par les parents ---------- */
const neuf = (p) => `${p}${Date.now()}${Math.floor(Math.random() * 1000)}`;
export function demander(id) {
  const e = etat();
  const r = e.liste.find((x) => x.id === id);
  if (!r || e.points < r.prix) return false;
  e.points -= r.prix;
  e.demandes.push({ id: neuf('d'), nom: r.nom, prix: r.prix, date: cleJour(new Date()), etat: 'attente' });
  return garder(e);
}
export function trancher(id, accord) {
  const e = etat();
  const d = e.demandes.find((x) => x.id === id);
  if (!d || d.etat !== 'attente') return;
  d.etat = accord ? 'donnee' : 'refusee';
  if (!accord) e.points += d.prix; // les points sont rendus
  garder(e);
}
export const entier = (x, max) => { const n = Number(String(x).trim()); return Number.isInteger(n) && n >= 1 && n <= max ? n : null; };
export function ajouterRecompense(nom, prix) { const e = etat(); e.liste.push({ id: neuf('r'), nom, prix }); e.liste.sort((a, b) => a.prix - b.prix); return garder(e); }
export function oterRecompense(id) { const e = etat(); e.liste = e.liste.filter((x) => x.id !== id); garder(e); }
export function offrirBonus(motif, n) { const e = etat(); crediter(e, n); e.bonus = [...e.bonus, { motif, n, date: cleJour(new Date()) }].slice(-20); return garder(e); }
export function fixerObjectif(n) { const e = etat(); e.objectif = n; garder(e); }
