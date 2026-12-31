// Questions tirées au hasard (maths, physique-chimie) : les nombres changent à chaque fois.
// Chaque générateur renvoie { q, r: [réponses acceptées], p: explication } ou { q, choix: [bonne, pièges…], p }.
const e = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const un = (t) => t[e(0, t.length - 1)];
const nul = (a, b) => { let x; do x = e(a, b); while (x === 0); return x; };
const pgcd = (a, b) => (b ? pgcd(b, a % b) : Math.abs(a));
const rond = (x) => Math.round(x * 1e9) / 1e9;
export const fr = (x) => { const [i, d] = String(rond(Math.abs(x))).split('.'); return (x < 0 ? '−' : '') + (i.length > 4 ? i.replace(/\B(?=(\d{3})+$)/g, ' ') : i) + (d ? ',' + d : ''); };
const par = (x) => (x < 0 ? `(${fr(x)})` : fr(x));
const frac = (n, d) => { const g = pgcd(n, d); n /= g; d /= g; if (d < 0) { n = -n; d = -d; } return d === 1 ? fr(n) : `${fr(n)}/${d}`; };
const plus = (x, l = '') => (x < 0 ? ` − ${x === -1 && l ? '' : fr(-x)}${l}` : ` + ${x === 1 && l ? '' : fr(x)}${l}`);
const coef = (x, l) => (x === 1 ? l : x === -1 ? `−${l}` : `${fr(x)}${l}`);
const exp = (n) => String(n).replace(/./g, (c) => ({ '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }[c]));
// Garde des propositions toutes différentes.
const choix = (...t) => [...new Set(t)].slice(0, 4);

export const GENERATEURS = {
  relatifs() {
    const [a, b, c] = [nul(-9, 9), nul(-9, 9), nul(-9, 9)];
    return { q: `Calcule : ${fr(a)} + ${par(b)} × ${par(c)}`, r: [fr(a + b * c)], p: `La multiplication d'abord : ${par(b)} × ${par(c)} = ${fr(b * c)}. Puis ${fr(a)} + ${par(b * c)} = ${fr(a + b * c)}.` };
  },
  fractionsSomme() {
    const [b, d] = un([[2, 3], [3, 4], [2, 5], [4, 6], [5, 10], [3, 5], [6, 9], [4, 10]]);
    const [a, c] = [e(1, b - 1), e(1, d - 1)]; const m = (b * d) / pgcd(b, d); const s = un([1, -1]);
    return { q: `Calcule et simplifie : ${a}/${b} ${s > 0 ? '+' : '−'} ${c}/${d}`, r: [frac((a * m) / b + (s * c * m) / d, m)], p: `Même dénominateur (${m}) : ${(a * m) / b}/${m} ${s > 0 ? '+' : '−'} ${(c * m) / d}/${m} = ${frac((a * m) / b + (s * c * m) / d, m)}.` };
  },
  fractionsProduit() {
    const [a, b, c, d] = [e(1, 9), e(2, 9), e(1, 9), e(2, 9)];
    return un([0, 1]) ? { q: `Calcule et simplifie : ${a}/${b} × ${c}/${d}`, r: [frac(a * c, b * d)], p: `On multiplie les numérateurs entre eux et les dénominateurs entre eux : ${a * c}/${b * d} = ${frac(a * c, b * d)}.` }
      : { q: `Calcule et simplifie : ${a}/${b} ÷ ${c}/${d}`, r: [frac(a * d, b * c)], p: `Diviser par ${c}/${d}, c'est multiplier par ${d}/${c} : ${a * d}/${b * c} = ${frac(a * d, b * c)}.` };
  },
  pourcentage() {
    const [t, n] = [un([5, 10, 20, 25, 30, 40, 50, 60, 75]), 20 * e(2, 20)];
    return { q: `Calcule ${t} % de ${n}.`, r: [fr((t * n) / 100)], p: `${t}/100 × ${n} = ${fr((t * n) / 100)}.` };
  },
  evolution() {
    const [t, s, n] = [un([5, 10, 20, 25, 30, 40]), un([1, -1]), 20 * e(2, 15)]; const k = 1 + (s * t) / 100;
    return un([0, 1]) ? { q: `Un prix de ${n} € ${s > 0 ? 'augmente' : 'baisse'} de ${t} %. Quel est le nouveau prix, en euros ?`, r: [`${fr(n * k)} €`], p: `On multiplie par ${fr(k)} : ${n} × ${fr(k)} = ${fr(n * k)} €.` }
      : { q: `Par quel nombre multiplie-t-on pour ${s > 0 ? 'augmenter' : 'diminuer'} de ${t} % ?`, r: [fr(k)], p: `1 ${s > 0 ? '+' : '−'} ${t}/100 = ${fr(k)}.` };
  },
  puissances() {
    const [a, b] = [e(-6, 8), e(-6, 8)]; const m = un([0, 1]); const x = m ? a + b : a - b;
    return { q: `10${exp(a)} ${m ? '×' : '÷'} 10${exp(b)} = 10 puissance combien ?`, r: [fr(x)], p: m ? `On additionne les exposants : ${fr(a)} + ${par(b)} = ${fr(x)}.` : `On soustrait les exposants : ${fr(a)} − ${par(b)} = ${fr(x)}.` };
  },
  scientifique() {
    const [m, n] = [e(11, 99) / 10, un([-4, -3, -2, 3, 4, 5, 6])]; const v = un([m]);
    const ecrit = n > 0 ? fr(rond(v * 10 ** n)) : `0,${'0'.repeat(-n - 1)}${String(Math.round(v * 10)).replace(/0$/, '')}`;
    const bon = `${fr(v)} × 10${exp(n)}`;
    return { q: `Quelle est l'écriture scientifique de ${ecrit} ?`, choix: choix(bon, `${fr(v)} × 10${exp(-n)}`, `${fr(rond(v * 10))} × 10${exp(n - 1)}`, `${fr(v)} × 10${exp(n + 1)}`), p: `Un seul chiffre non nul avant la virgule : ${bon}.` };
  },
  developper() {
    const [k, a, b] = [nul(-6, 7), e(2, 6), nul(-9, 9)];
    return { q: `Développe : ${k === 1 ? 3 : k === -1 ? '−2' : fr(k)}(${a}x${plus(b)})`, ...((kk) => ({ choix: choix(`${coef(kk * a, 'x')}${plus(kk * b)}`, `${coef(kk * a, 'x')}${plus(b)}`, `${coef(kk * a, 'x')}${plus(-kk * b)}`, `${coef(kk + a || 1, 'x')}${plus(kk * b)}`), p: `On distribue ${fr(kk)} aux deux termes : ${fr(kk)} × ${a}x et ${fr(kk)} × ${par(b)}.` }))(k === 1 ? 3 : k === -1 ? -2 : k) };
  },
  doubleDistributivite() {
    const [a, b] = [nul(-7, 7), nul(-7, 7)]; const [s, m] = [a + b, a * b]; const ecrire = (u, v) => `x²${u ? plus(u, 'x') : ''}${plus(v)}`;
    return { q: `Développe et réduis : (x${plus(a)})(x${plus(b)})`, choix: choix(ecrire(s, m), ecrire(m, s || 1), ecrire(-s || 2, m), ecrire(s, -m)), p: `x² ${plus(b, 'x').trim()} ${plus(a, 'x').trim()} ${plus(m).trim()} = ${ecrire(s, m)}.` };
  },
  factoriser() {
    const a = e(2, 10); const k = e(1, 5); const kx = k === 1 ? 'x' : `${k}x`;
    return { q: `Factorise : ${k === 1 ? '' : k * k}x² − ${a * a}`, choix: choix(`(${kx} − ${a})(${kx} + ${a})`, `(${kx} − ${a})²`, `(${kx} + ${a})²`, `${kx}(${kx} − ${a * a})`), p: `C'est a² − b² = (a − b)(a + b), avec a = ${kx} et b = ${a}.` };
  },
  equation() {
    const [a, x, b] = [e(2, 9), nul(-9, 9), nul(-12, 12)];
    if (un([0, 1])) return { q: `Résous : ${a}x${plus(b)} = ${fr(a * x + b)}. x = ?`, r: [fr(x)], p: `${a}x = ${fr(a * x)}, donc x = ${fr(a * x)} ÷ ${a} = ${fr(x)}.` };
    const c = e(1, a - 1);
    return { q: `Résous : ${a}x${plus(b)} = ${coef(c, 'x')}${plus((a - c) * x + b)}. x = ?`.replace(' + 0', ''), r: [fr(x)], p: `On regroupe les x : ${coef(a - c, 'x')} = ${fr((a - c) * x)}, donc x = ${fr(x)}.` };
  },
  equationProduit() {
    const [a, b] = [e(1, 9), e(1, 9)];
    return { q: `Quelles sont les solutions de (x − ${a})(x + ${b}) = 0 ?`, choix: choix(`${a} et −${b}`, `−${a} et ${b}`, a === b ? `${a} seulement` : `${a} et ${b}`, a === b ? `0 et ${a}` : `−${a} et −${b}`), p: `Un produit est nul si un de ses facteurs est nul : x − ${a} = 0 ou x + ${b} = 0.` };
  },
  substitution() {
    const [a, b, x] = [e(1, 4), nul(-6, 6), nul(-5, 5)];
    return { q: `Calcule ${coef(a, 'x²')}${plus(b, 'x')} pour x = ${fr(x)}.`, r: [fr(a * x * x + b * x)], p: `${a} × ${par(x)}² + ${par(b)} × ${par(x)} = ${fr(a * x * x)} + ${par(b * x)} = ${fr(a * x * x + b * x)}.` };
  },
  image() {
    const [a, b, x] = [nul(-6, 6), nul(-9, 9), nul(-6, 6)]; const f = `f(x) = ${coef(a, 'x')}${plus(b)}`;
    return un([0, 1]) ? { q: `${f}. Quelle est l'image de ${fr(x)} ?`, r: [fr(a * x + b)], p: `f(${fr(x)}) = ${fr(a)} × ${par(x)} + ${par(b)} = ${fr(a * x + b)}.` }
      : { q: `${f}. Quel est l'antécédent de ${fr(a * x + b)} ?`, r: [fr(x)], p: `On résout ${coef(a, 'x')}${plus(b)} = ${fr(a * x + b)} : x = ${fr(x)}.` };
  },
  pythagore() {
    const [a, b, c] = un([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25]]);
    return un([0, 1]) ? { q: `ABC est rectangle en A, AB = ${a} cm et AC = ${b} cm. Combien mesure BC, en cm ?`, r: [`${c} cm`], p: `BC² = AB² + AC² = ${a * a} + ${b * b} = ${c * c}, donc BC = ${c} cm.` }
      : { q: `ABC est rectangle en A, AB = ${a} cm et BC = ${c} cm. Combien mesure AC, en cm ?`, r: [`${b} cm`], p: `AC² = BC² − AB² = ${c * c} − ${a * a} = ${b * b}, donc AC = ${b} cm.` };
  },
  thales() {
    const [k, am, mn] = [un([2, 3, 4, 5, 1.5, 2.5]), 2 * e(1, 5), 2 * e(1, 6)];
    return { q: `M est sur [AB], N est sur [AC], et (MN) est parallèle à (BC). AM = ${am} cm, AB = ${fr(am * k)} cm, MN = ${mn} cm. Combien mesure BC, en cm ?`, r: [`${fr(mn * k)} cm`], p: `AM/AB = MN/BC, donc BC = ${mn} × ${fr(am * k)} ÷ ${am} = ${fr(mn * k)} cm.` };
  },
  moyenne() {
    const n = un([4, 5]); const t = Array.from({ length: n - 1 }, () => e(6, 18)); let d; do d = e(5, 19); while ((t.reduce((x, y) => x + y, 0) + d) % n); t.push(d);
    const s = t.reduce((x, y) => x + y, 0);
    return { q: `Calcule la moyenne de : ${t.join(' ; ')}`, r: [fr(s / n)], p: `Somme ${s}, divisée par ${n} valeurs : ${fr(s / n)}.` };
  },
  mediane() {
    const t = Array.from({ length: un([5, 7]) }, () => e(1, 30)); const o = [...t].sort((x, y) => x - y); const m = o[(o.length - 1) / 2];
    return { q: `Quelle est la médiane de : ${t.join(' ; ')} ?`, r: [fr(m)], p: `Dans l'ordre : ${o.join(' ; ')}. La valeur du milieu est ${m}.` };
  },
  proba() {
    const [r, v, b] = [e(1, 8), e(1, 8), e(1, 8)]; const t = r + v + b;
    return un([0, 1]) ? { q: `Un sac contient ${r} boules rouges, ${v} vertes et ${b} bleues. Quelle est la probabilité de tirer une rouge ? (fraction)`, r: [`${r}/${t}`], p: `${r} cas favorables sur ${t} boules : ${frac(r, t) === `${r}/${t}` ? `${r}/${t}` : `${r}/${t} = ${frac(r, t)}`}.` }
      : { q: `Un sac contient ${r} boules rouges, ${v} vertes et ${b} bleues. Quelle est la probabilité de NE PAS tirer une verte ? (fraction)`, r: [`${t - v}/${t}`], p: `Événement contraire : 1 − ${v}/${t} = ${t - v}/${t}.` };
  },
  conversion() {
    const n = e(2, 60);
    return un([
      { q: `Convertis ${fr(n / 10)} L en cm³.`, r: [`${fr(n * 100)} cm³`], p: `1 L = 1 dm³ = 1 000 cm³.` },
      { q: `Convertis ${n} m² en cm².`, r: [`${fr(n * 10000)} cm²`], p: `1 m² = 100 × 100 = 10 000 cm².` },
      { q: `Convertis ${n} m³ en litres.`, r: [`${fr(n * 1000)} L`], p: `1 m³ = 1 000 dm³ = 1 000 L.` },
      { q: `Convertis ${fr(n * 3.6)} km/h en m/s.`, r: [`${n} m/s`], p: `On divise par 3,6 : ${fr(n * 3.6)} ÷ 3,6 = ${n} m/s.` },
      { q: `Convertis ${fr(e(1, 5) + 0.25)} h`.replace(/ h$/, ' h en minutes.'), r: [], p: '' },
    ].map((x) => { if (x.r.length) return x; const h = parseFloat(x.q.match(/[\d,]+/)[0].replace(',', '.')); return { ...x, r: [`${fr(h * 60)} min`], p: `${fr(h)} × 60 = ${fr(h * 60)} min.` }; }));
  },
  vitesse() {
    const [v, t] = [10 * e(2, 12), un([0.5, 1.5, 2, 2.5, 3])];
    return un([0, 1]) ? { q: `Une voiture parcourt ${fr(v * t)} km en ${fr(t)} h. Quelle est sa vitesse moyenne, en km/h ?`, r: [`${v} km/h`], p: `v = d ÷ t = ${fr(v * t)} ÷ ${fr(t)} = ${v} km/h.` }
      : { q: `Un train roule à ${v} km/h pendant ${fr(t)} h. Quelle distance parcourt-il, en km ?`, r: [`${fr(v * t)} km`], p: `d = v × t = ${v} × ${fr(t)} = ${fr(v * t)} km.` };
  },
  volume() {
    const [a, b, c] = [e(2, 9), e(2, 9), e(2, 9)];
    return un([
      { q: `Quel est le volume d'un pavé droit de ${a} cm sur ${b} cm sur ${c} cm, en cm³ ?`, r: [`${a * b * c} cm³`], p: `${a} × ${b} × ${c} = ${a * b * c} cm³.` },
      { q: `Une pyramide a une base d'aire ${3 * a} cm² et une hauteur de ${b} cm. Quel est son volume, en cm³ ?`, r: [`${a * b} cm³`], p: `Aire de la base × hauteur ÷ 3 = ${3 * a} × ${b} ÷ 3 = ${a * b} cm³.` },
      { q: `Un cylindre a un rayon de ${a} cm et une hauteur de ${b} cm. Son volume vaut combien de fois π, en cm³ ?`, r: [fr(a * a * b)], p: `V = π × r² × h = π × ${a}² × ${b} = ${a * a * b}π cm³.` },
    ]);
  },
  agrandissement() {
    const [k, v] = [un([2, 3, 4]), e(2, 12)]; const n = un([2, 3]);
    return { q: `On agrandit une figure avec un rapport ${k}. ${n === 2 ? `Son aire était de ${v} cm². Quelle est la nouvelle aire, en cm² ?` : `Son volume était de ${v} cm³. Quel est le nouveau volume, en cm³ ?`}`, r: [`${v * k ** n} cm${n === 2 ? '²' : '³'}`], p: `${n === 2 ? 'Les aires sont multipliées par k²' : 'Les volumes sont multipliés par k³'} : ${v} × ${k ** n} = ${v * k ** n}.` };
  },
  premiers() {
    const f = [2, un([2, 3]), un([3, 5]), un([3, 5, 7])]; const n = f.reduce((x, y) => x * y); const bon = f.sort((x, y) => x - y).join(' × ');
    const g = [...f]; g.splice(0, 2, f[0] * f[1]); const autre = [...f]; autre[3] = autre[3] === 7 ? 5 : 7;
    return { q: `Quelle est la décomposition en facteurs premiers de ${n} ?`, choix: choix(bon, g.join(' × '), autre.sort((x, y) => x - y).join(' × ')), p: `${bon} = ${n}, et tous les facteurs sont premiers.` };
  },
  simplifier() {
    const [a, b] = un([[2, 3], [3, 4], [3, 5], [4, 7], [5, 6], [5, 8], [2, 9], [7, 9]]); const k = un([4, 6, 8, 9, 12, 14, 15]);
    return { q: `Quelle est la fraction irréductible égale à ${a * k}/${b * k} ?`, choix: choix(`${a}/${b}`, `${a + 1}/${b + 1}`, `${b}/${a}`, `${a}/${b + 1}`), p: `On divise par ${k}, le plus grand diviseur commun : ${a}/${b}.` };
  },
  proportion() {
    const [u, a, b] = [e(2, 9) / 2, e(2, 6), e(7, 12)];
    return { q: `${a} cahiers coûtent ${fr(u * a)} €. Combien coûtent ${b} cahiers, en euros ?`, r: [`${fr(u * b)} €`], p: `Un cahier coûte ${fr(u * a)} ÷ ${a} = ${fr(u)} €. Donc ${b} × ${fr(u)} = ${fr(u * b)} €.` };
  },
  algorithme() {
    const [n, d, p] = [e(3, 8), e(0, 9), e(2, 6)];
    return { q: `Un script met la variable x à ${d}, puis répète ${n} fois « ajouter ${p} à x ». Combien vaut x à la fin ?`, r: [fr(d + n * p)], p: `${d} + ${n} × ${p} = ${d + n * p}.` };
  },
  programmeCalcul() {
    const [x, a, k] = [nul(-6, 9), e(1, 9), e(2, 5)];
    return { q: `Choisir un nombre, ajouter ${a}, multiplier par ${k}. Quel résultat obtient-on avec ${fr(x)} ?`, r: [fr((x + a) * k)], p: `(${fr(x)} + ${a}) × ${k} = ${fr((x + a) * k)}.` };
  },
  poids() {
    const m = e(2, 80);
    return un([0, 1]) ? { q: `Calcule le poids d'un objet de ${m} kg sur Terre, en newtons (prends g = 10 N/kg).`, r: [`${m * 10} N`], p: `P = m × g = ${m} × 10 = ${m * 10} N.` }
      : { q: `Un objet pèse ${m * 10} N sur Terre. Quelle est sa masse, en kg (prends g = 10 N/kg) ?`, r: [`${m} kg`], p: `m = P ÷ g = ${m * 10} ÷ 10 = ${m} kg.` };
  },
  ohm() {
    const [r, i] = [10 * e(1, 20), un([0.1, 0.2, 0.3, 0.5])]; const u = rond(r * i);
    return un([0, 1]) ? { q: `Une résistance de ${r} Ω est traversée par un courant de ${fr(i)} A. Quelle est la tension à ses bornes, en volts ?`, r: [`${fr(u)} V`], p: `U = R × I = ${r} × ${fr(i)} = ${fr(u)} V.` }
      : { q: `La tension aux bornes d'une résistance est ${fr(u)} V et le courant ${fr(i)} A. Que vaut la résistance, en ohms ?`, r: [`${r} Ω`], p: `R = U ÷ I = ${fr(u)} ÷ ${fr(i)} = ${r} Ω.` };
  },
  energieElec() {
    const [p, t] = [100 * e(1, 25), un([0.5, 2, 3, 4])];
    return { q: `Un appareil de ${fr(p)} W fonctionne ${fr(t)} h. Quelle énergie consomme-t-il, en kWh ?`, r: [`${fr((p * t) / 1000)} kWh`], p: `E = P × t = ${fr(p / 1000)} kW × ${fr(t)} h = ${fr((p * t) / 1000)} kWh.` };
  },
  puissanceElec() {
    const [i, u] = [un([0.5, 2, 5, 8, 10]), un([12, 230])];
    return { q: `Un appareil branché sous ${u} V est traversé par ${fr(i)} A. Quelle est sa puissance, en watts ?`, r: [`${fr(u * i)} W`], p: `P = U × I = ${u} × ${fr(i)} = ${fr(u * i)} W.` };
  },
  cinetique() {
    const [m, v] = [2 * e(1, 40), e(2, 10)];
    return { q: `Calcule l'énergie cinétique d'un objet de ${m} kg qui se déplace à ${v} m/s, en joules.`, r: [`${(m * v * v) / 2} J`], p: `Ec = ½ × m × v² = 0,5 × ${m} × ${v * v} = ${(m * v * v) / 2} J.` };
  },
  masseVolumique() {
    const [r, v] = [un([0.8, 0.9, 2.7, 7.8, 8.9]), 10 * e(1, 10)];
    return { q: `Un objet a une masse de ${fr(r * v)} g et un volume de ${v} cm³. Quelle est sa masse volumique, en g/cm³ ?`, r: [`${fr(r)} g/cm³`], p: `ρ = m ÷ V = ${fr(r * v)} ÷ ${v} = ${fr(r)} g/cm³.` };
  },
  son() {
    const t = e(2, 9);
    return { q: `On entend le tonnerre ${t} s après l'éclair. À quelle distance est l'orage, en mètres (son : 340 m/s) ?`, r: [`${340 * t} m`], p: `d = v × t = 340 × ${t} = ${340 * t} m. La lumière arrive presque instantanément.` };
  },
};
