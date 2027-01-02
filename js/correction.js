// Correction des réponses écrites. Aucune dépendance à l'écran : testé par outils/verifier.mjs.
export const sansAccents = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const normaliser = (s) => s.toLowerCase().replace(/[’‘`´]/g, "'").replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[.,;:!?¿¡"«»()…]/g, ' ').replace(/[-–—]/g, ' ').replace(/\s+/g, ' ').trim();
const calcul = (s) => s.toLowerCase().replace(/\s+/g, '').replace(/[−–—]/g, '-').replace(/[×·]/g, '*').replace(/÷|:/g, '/').replace(/\^2/g, '²').replace(/\^3/g, '³').replace(/,/g, '.').replace(/\*/g, '').replace(/^[a-z](\([a-z]\))?=/, '');

// « 3,5 cm », « -7/2 », « 1 200 ». Renvoie la valeur et l'unité, ou null.
export function nombre(s) {
  const m = s.trim().replace(/[−–]/g, '-').replace(/^[a-zA-Z](\([a-z]\))?\s*=\s*/, '').replace(/(\d)[\s\u202f\u00a0](?=\d{3}(\D|$))/g, '$1').match(/^([+-]?\d+(?:[.,]\d+)?)(?:\s*\/\s*(-?\d+(?:[.,]\d+)?))?\s*([^\d\s].*)?$/);
  if (!m) return null;
  const v = (x) => parseFloat(x.replace(',', '.'));
  return { valeur: v(m[1]) / (m[2] ? v(m[2]) : 1), unite: (m[3] || '').replace(/\s/g, '').toLowerCase().replace(/\^2|2$/, '²').replace(/\^3|3$/, '³') };
}
const distance = (a, b) => {
  let l = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const s = [i]; for (let j = 1; j <= b.length; j++) s[j] = Math.min(l[j] + 1, s[j - 1] + 1, l[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); l = s; }
  return l[b.length];
};
const sansArticle = (s) => s.replace(/^(le |la |les |un |une |des |du |l'|to |the |an |a |el |los |las |una |unos |unas )/, '');

// Phrase à trou : recopier le sujet ou la phrase autour de la réponse n'est pas une erreur.
const decouper = (s) => normaliser(s).replace(/(^|\s)(qu|[ljdscnmt])'(?=\S)/g, "$1$2' ").replace(/(\S)'(?=(ve|d|s|ll|re|m)(\s|$))/g, "$1 '").split(' ').filter(Boolean);
const PAREILS = [["'s", 'is'], ["'ve", 'have'], ["'re", 'are'], ["'m", 'am'], ['he', 'she', 'it'], ['el', 'ella', 'usted'], ['ellos', 'ellas', 'ustedes'], ['nosotros', 'nosotras']];
const SUJETS = ['i', 'you', 'he', 'she', 'it', 'we', 'they'];
function memeMot(a, b, strict) {
  const [x, y] = [sansAccents(a), sansAccents(b)];
  return x === y || (!strict && (PAREILS.some((g) => g.includes(x) && g.includes(y)) || (y.length >= 4 && distance(x, y) <= 1)));
}
// Renvoie les débuts et la fin que l'élève a pu recopier, ou null si la question n'est pas une phrase à trou.
function contexte(question) {
  if (/^Prétérit de/.test(question)) return { avant: SUJETS.map((x) => [x]), apres: [] };
  if (/^Participe passé de/.test(question)) return { avant: SUJETS.flatMap((x) => ['have', 'has'].map((v) => [x, v])), apres: [] };
  const trou = question.indexOf('…');
  if (trou < 0) return null;
  const nu = (t) => decouper(t.replace(/\([^)]*\)/g, ' '));
  const debut = question.slice(0, trou);
  const mots = nu(debut.slice(debut.lastIndexOf(':') + 1));
  const sujet = debut.match(/\(([^(),]+),[^()]*\)\s*$/);
  return { avant: sujet ? [[...mots, ...nu(sujet[1])], [...nu(sujet[1]), ...mots], mots] : [mots], apres: nu(question.slice(trou + 1)) };
}
// question : l'énoncé, pour les langues et le français. Chaque découpage possible est jugé avec la même exigence sur la réponse elle-même.
export function corriger(saisie, reponses, { question = '', ...options } = {}) {
  const direct = juger(saisie, reponses, options);
  const c = direct.etat === 'juste' ? null : contexte(question);
  if (!c) return direct;
  const mots = decouper(saisie);
  let mieux = direct;
  const debutOk = (n) => c.avant.some((a) => n <= a.length && mots.slice(0, n).every((m, k) => memeMot(m, a[a.length - n + k], options.strict)));
  const finOk = (n) => n <= c.apres.length && mots.slice(mots.length - n).every((m, k) => memeMot(m, c.apres[k], options.strict));
  for (let i = 0; i < mots.length; i++) {
    if (!debutOk(i)) continue;
    for (let n = 0; i + n < mots.length; n++) {
      if (!finOk(n)) continue;
      const r = juger(mots.slice(i, mots.length - n).join(' '), reponses, options);
      if (r.etat === 'juste') return r;
      if (r.conseil && !mieux.conseil) mieux = r;
    }
  }
  return mieux;
}

// strict : l'orthographe est évaluée (français). Sinon un accent oublié est accepté et signalé.
function juger(saisie, reponses, { strict = false, irreductible = false }) {
  if (!saisie.trim()) return { etat: 'faux' };
  for (const r of reponses) {
    const [a, b] = [nombre(saisie), nombre(r)];
    if (a && b) {
      if (Math.abs(a.valeur - b.valeur) > 1e-9) continue;
      if (a.unite && a.unite !== b.unite) return { etat: 'faux', conseil: b.unite ? 'La valeur est bonne, vérifie l’unité.' : 'La valeur est bonne, mais il ne faut pas d’unité ici.' };
      if (irreductible && saisie.includes('/') && calcul(saisie) !== calcul(r)) return { etat: 'faux', conseil: 'La valeur est bonne, mais la fraction n’est pas simplifiée au maximum.' };
      return { etat: 'juste' };
    }
    if (/[\d=²³√]/.test(r) && calcul(saisie) === calcul(r)) return { etat: 'juste' };
  }
  const s = sansArticle(normaliser(saisie));
  const cles = reponses.map((r) => sansArticle(normaliser(r)));
  if (cles.includes(s)) return { etat: 'juste' };
  if (cles.some((c) => sansAccents(c) === sansAccents(s))) return strict ? { etat: 'faux', conseil: 'Presque : vérifie les accents.' } : { etat: 'juste', conseil: 'Attention à l’accent.' };
  if (cles.some((c) => !/\d/.test(c) && c.length >= 5 && distance(sansAccents(s), sansAccents(c)) <= (c.length >= 9 ? 2 : 1))) return { etat: 'faux', conseil: 'Presque : vérifie l’orthographe.' };
  return { etat: 'faux' };
}

// Dictée : compare mot à mot, accents compris.
export function comparerTexte(attendu, saisi) {
  const mots = (t) => t.replace(/[’]/g, "'").replace(/([a-zà-ÿ]')/gi, '$1 ').split(/[\s.,;:!?«»"()…–—]+/).filter(Boolean);
  const [a, b] = [mots(attendu), mots(saisi)];
  const m = (x) => x.toLowerCase().replace(/œ/g, 'oe');
  const t = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i][j] = m(a[i]) === m(b[j]) ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out = [];
  let i = 0; let j = 0;
  while (i < a.length) {
    if (j < b.length && m(a[i]) === m(b[j])) { out.push({ mot: a[i], ok: true }); i++; j++; }
    else if (j < b.length && t[i][j + 1] >= t[i + 1][j]) j++;
    else { out.push({ mot: a[i], ok: false }); i++; }
  }
  return { mots: out, erreurs: out.filter((x) => !x.ok).length };
}
