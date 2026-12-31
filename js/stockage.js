// Tout ce qui est gardé sur le téléphone : progression, historique, temps, devoirs, cartes personnelles, notes.
const PREFIXE = 'brevet-';
const CLES = ['progression', 'historique', 'temps', 'devoirs', 'cartes', 'lecons', 'vus', 'notes', 'brouillons', 'recompenses', 'reglages'];
const JOUR = 86400000;
const DELAIS = [0, 1, 3, 7, 16, 35]; // jours avant de revoir, selon le niveau

export function lire(cle, defaut) { try { return JSON.parse(localStorage.getItem(PREFIXE + cle)) ?? defaut; } catch { return defaut; } }
export function ecrire(cle, x) { try { localStorage.setItem(PREFIXE + cle, JSON.stringify(x)); return true; } catch { return false; } }

/* ---------- Répétition espacée ---------- */
const progression = lire('progression', {});
export const niveau = (id) => progression[id]?.n;
// Erreur faite un autre jour, pas encore rattrapée.
export const rateeAvant = (id, d = new Date()) => progression[id]?.n === 0 && progression[id].j !== cleJour(d);
// Le niveau ne monte qu'une fois par jour : refaire la série aussitôt ne prouve pas que c'est retenu.
export function noter(id, juste, d = new Date()) {
  const p = progression[id] || { n: 0 };
  const j = cleJour(d);
  if (!juste) p.n = 0; else if (!p.n || p.j !== j) p.n = Math.min(p.n + 1, DELAIS.length - 1);
  p.j = j;
  p.prochain = +d + DELAIS[p.n] * JOUR;
  progression[id] = p;
  ecrire('progression', progression);
}
export const acquis = (ids) => ids.filter((id) => progression[id]?.n >= 1).length;
export const solides = (ids) => ids.filter((id) => progression[id]?.n >= 2).length; // réussies sur deux jours au moins
export const melange = (t) => {
  const c = [...t];
  for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
  return c;
};
// D'abord ce qui est à revoir, puis jamais vu, puis le reste.
export function choisir(items, nombre) {
  const rang = (x) => { const p = progression[x.id]; return !p ? 1 : p.prochain <= Date.now() ? 0 : 2; };
  return melange(melange(items).sort((a, b) => rang(a) - rang(b)).slice(0, nombre));
}

/* ---------- Historique et temps ---------- */
let historique = lire('historique', []);
export const lireHistorique = () => historique;
export function consigner(ligne) {
  historique.push({ t: Date.now(), ...ligne });
  if (historique.length > 6000) historique = historique.slice(-6000);
  ecrire('historique', historique);
}
export function repecherDernier(id) { const x = historique.findLast((y) => y.i === id); if (x) { x.j = 1; ecrire('historique', historique); } }
export const cleJour = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function compterTemps() {
  let dernier = Date.now();
  for (const e of ['pointerdown', 'keydown', 'scroll']) document.addEventListener(e, () => { dernier = Date.now(); }, true);
  setInterval(() => {
    if (document.hidden || Date.now() - dernier > 60000) return;
    const t = lire('temps', {});
    const j = cleJour(new Date());
    t[j] = (t[j] || 0) + 15;
    ecrire('temps', t);
  }, 15000);
}

/* ---------- Sauvegarde ---------- */
export const faireSauvegarde = () => ({ app: 'brevet', version: 1, date: new Date().toISOString(), donnees: Object.fromEntries(CLES.map((c) => [c, lire(c, null)])) });
const objet = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
export function lireSauvegarde(texte) {
  const s = JSON.parse(texte);
  const d = objet(s) && s.app === 'brevet' && s.version === 1 && !Number.isNaN(Date.parse(s.date)) && s.donnees;
  const liste = (c) => d[c] == null || (Array.isArray(d[c]) && d[c].every((x) => typeof x === 'string' || objet(x)));
  const table = (c) => d[c] == null || objet(d[c]);
  const ok = objet(d) && ['historique', 'devoirs', 'cartes', 'lecons', 'vus'].every(liste) && ['progression', 'temps', 'notes', 'brouillons', 'recompenses', 'reglages'].every(table)
    && (d.recompenses == null || (['points', 'cumul', 'objectif'].every((k) => Number.isInteger(d.recompenses[k]) && d.recompenses[k] >= 0) && ['liste', 'demandes', 'actifs', 'semaines', 'ecrits', 'bonus'].every((k) => Array.isArray(d.recompenses[k])) && ['jour', 'badges', 'compteurs'].every((k) => objet(d.recompenses[k])) && Array.isArray(d.recompenses.jour.ids) && Array.isArray(d.recompenses.jour.faits)))
    && Object.values(d.progression || {}).every((p) => objet(p) && Number.isInteger(p.n) && p.n >= 0 && p.n < DELAIS.length && Number.isFinite(p.prochain));
  if (!ok) throw new Error('sauvegarde invalide');
  return s;
}
export function restaurer(s) { for (const c of CLES) if (s.donnees[c] == null) localStorage.removeItem(PREFIXE + c); else localStorage.setItem(PREFIXE + c, JSON.stringify(s.donnees[c])); }
