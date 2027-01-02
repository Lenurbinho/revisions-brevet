import { corriger, comparerTexte } from './correction.js';
import { GENERATEURS } from './generateurs.js';
import { FIGURES } from './figures.js';
import { lireTexte, silence, saitEcouter, ecouter, voixPresente } from './voix.js';
import { ouvrir } from './coffre.js';
import * as R from './recompenses.js';
import { lire, ecrire, noter, niveau, acquis, solides, rateeAvant, choisir, melange, consigner, repecherDernier, lireHistorique, compterTemps, cleJour, faireSauvegarde, lireSauvegarde, restaurer } from './stockage.js';

const racine = document.getElementById('app');
let matieres = [];
let prenom = '';
let empreinteParent = '';
let parentOuvert = false;
const appel = (avant, apres = '') => h(prenom ? `${avant} ${prenom}${apres}` : `${avant.replace(/,$/, '')}${apres}`);
let nettoyer = () => {};
const LONGUEUR = 10;
const AVEC_TEXTE = ['fr-comprehension']; // chapitres dont les questions portent sur le texte de la fiche
const EPREUVES = [
  { d: '2027-06-24', h: '8 h - 11 h 15', nom: 'Français', id: ['francais'], coef: 2, detail: '3 h, coefficient 2 : questions sur un texte et sur la langue, dictée, rédaction' },
  { d: '2027-06-25', h: '8 h - 10 h', nom: 'Histoire-géographie et EMC', id: ['histoire', 'geographie', 'emc'], coef: 2, detail: '2 h, coefficients 1,5 et 0,5 : documents, développement construit, repères, EMC' },
  { d: '2027-06-28', h: '8 h - 9 h', nom: 'Sciences', id: ['physique', 'svt', 'techno'], coef: 2, detail: '1 h, coefficient 2 : deux matières sur trois, annoncées deux mois avant' },
  { d: '2027-06-28', h: '10 h - 12 h', nom: 'Mathématiques', id: ['maths'], coef: 2, detail: '2 h, coefficient 2 : automatismes sans calculatrice (6 points), puis problèmes (14 points)' },
];

const h = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const riche = (s) => h(s).replace(/\*([^*]+)\*/g, '<b>$1</b>'); // *gras*
const $ = (s) => racine.querySelector(s);
const SON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/></svg>';
const dire = (t, l) => `<button class="dire" data-dire="${h(t)}" data-langue="${l}" aria-label="Écouter : ${h(t)}"><span lang="${l}">${h(t)}</span>${SON}</button>`;
function afficher(html) { nettoyer(); silence(); nettoyer = () => {}; racine.innerHTML = html; window.scrollTo(0, 0); }
const retour = (vers = '#/', texte = 'Accueil') => `<button class="retour" data-aller="${vers}">‹ ${texte}</button>`;
const entree = (vers, titre, detail = '', compte = '', jauge = null) => `<button class="entree" data-aller="${vers}"><span><strong>${titre}</strong>${detail ? `<small>${detail}</small>` : ''}${jauge === null ? '' : `<span class="jauge" style="display:block"><i style="width:${jauge}%"></i></span>`}</span>${compte !== '' ? `<span class="compte">${compte}</span>` : ''}</button>`;
const rubrique = (titre, contenu) => (contenu ? `<h2>${titre}</h2><div class="liste">${contenu}</div>` : '');
const jourFr = (d, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(d).toLocaleDateString('fr-FR', o);
const dateLocale = (j) => { const [a, m, d] = j.split('-').map(Number); return new Date(a, m - 1, d); };
const dansJours = (j) => Math.round((dateLocale(j) - dateLocale(cleJour(new Date()))) / 86400000);
const s = (n) => (n > 1 ? 's' : '');

racine.addEventListener('click', (e) => {
  const b = e.target.closest('[data-dire], [data-aller]');
  if (!b) return;
  if (b.dataset.dire) return lireTexte(b.dataset.dire, b.dataset.langue);
  if (location.hash === b.dataset.aller || (b.dataset.aller === '#/' && !location.hash)) router(); else location.hash = b.dataset.aller;
});

/* ---------- Programme ---------- */
const chapitres = () => matieres.flatMap((m) => m.chapitres);
const trouver = (idM, idC) => { const m = matieres.find((x) => x.id === idM); return [m, m?.chapitres.find((x) => x.id === idC)]; };
const vus = () => new Set(lire('vus', []));
// Les questions portent sur les chapitres cochés « vu en classe ». Tant que rien n'est coché, sur tout le programme.
const actifs = (m) => { const v = vus(); return v.size ? m.chapitres.filter((c) => v.has(c.id)) : m.chapitres; };
const questionsDe = (m, liste = m.chapitres) => liste.flatMap((c) => c.questions.map((q) => ({ ...q, m, c })));
const mesCartes = () => lire('cartes', []);
const pourcent = (ids) => (ids.length ? Math.round((acquis(ids) / ids.length) * 100) : 0);

/* ---------- Accueil ---------- */
function accueil() {
  const j = dansJours(EPREUVES[0].d);
  const devoirs = lire('devoirs', []).filter((d) => !d.fait).sort((a, b) => a.date.localeCompare(b.date));
  const erreurs = aReprendre().length;
  const nVus = vus().size;
  const r = R.etat();
  const nj = R.joursActifs(r);
  const ligne = (m) => { const ids = m.chapitres.flatMap((c) => c.questions.map((q) => q.id)); return entree(`#/m/${m.id}`, h(m.titre), '', `${pourcent(ids)} %`, pourcent(ids)); };
  afficher(`
    <div class="tete"><h1>${prenom ? appel('Bonjour') : 'Brevet'}</h1>${j > 0 ? `<span class="jours">J − ${j}</span>` : ''}<button class="lien" data-aller="#/aide">Aide</button></div>
    ${nouvelleVersion ? '<div class="avis neutre"><p>Une nouvelle version est prête.</p><button class="bouton" id="installer">L’installer</button></div>' : ''}
    <div class="pile espace"><button class="bouton plein" data-aller="#/seance">Séance du jour, 10 minutes environ</button>
      <p class="petit doux" style="margin:0">${nVus ? `Sur les ${nVus} chapitre${s(nVus)} coché${s(nVus)} « vu en classe ».` : 'Sur tout le programme. Coche les chapitres vus en classe, dans chaque matière, pour cibler la séance.'}</p>
      ${erreurs ? `<button class="bouton" data-aller="#/erreurs">Reprendre mes erreurs (${erreurs})</button>` : ''}</div>
    ${rubrique('Conseillé aujourd’hui', conseil())}
    ${rubrique('Mes récompenses', entree('#/recompenses', `${r.points} point${s(r.points)}`, `Cette semaine : ${nj} jour${s(nj)} de travail sur ${r.objectif}`, r.demandes.some((d) => d.etat === 'attente') ? 'Demande en cours' : '', Math.min(100, Math.round((nj / r.objectif) * 100))))}
    ${rubrique('Mon travail', `${devoirs.slice(0, 3).map((d) => entree('#/devoirs', `${h(nomMatiere(d.m))} : ${h(d.texte)}`, quand(d.date))).join('')}${entree('#/devoirs', 'Devoirs et contrôles', devoirs.length ? '' : 'Noter ce qui est à faire et pour quand', devoirs.length || '')}${entree('#/lecons', 'Mes leçons et mes cartes', 'Ajouter ce qui a été vu en classe', lire('lecons', []).length + mesCartes().length || '')}`)}
    ${rubrique('Matières du brevet', matieres.filter((m) => m.epreuve === 'écrit').map(ligne).join(''))}
    ${rubrique('Langues, arts, sport et oral', matieres.filter((m) => m.epreuve !== 'écrit').map(ligne).join(''))}
    ${rubrique('Préparer l’examen', entree('#/epreuves', 'Entraînements chronométrés', 'Automatismes, langue, repères, sciences') + entree('#/ecrits', 'Rédiger', 'Rédactions, développements construits') + entree('#/dictees', 'Dictées') + entree('#/note', 'Estimer ma note'))}
    ${rubrique('Aide', entree('#/aide', 'Comment fonctionne l’application') + entree('#/test', 'Tester mon téléphone', 'Voix, micro, hors connexion'))}
    ${rubrique('Suivi', entree('#/bilan', 'Bilan de la semaine') + entree('#/couleur', 'Ma couleur') + entree('#/sauvegarde', 'Sauvegarder ma progression') + entree('#/apropos', 'Programmes et sources'))}`);
  $('#installer')?.addEventListener('click', installerVersion);
}
const nomMatiere = (id) => matieres.find((m) => m.id === id)?.titre || 'Autre';
const quand = (d) => { const n = dansJours(d); return n < 0 ? `<span class="retard">En retard, prévu ${jourFr(dateLocale(d))}</span>` : n === 0 ? '<span class="retard">Aujourd’hui</span>' : n === 1 ? 'Demain' : `${jourFr(dateLocale(d))}, dans ${n} jours`; };

// Un seul conseil : le contrôle qui approche, sinon le chapitre le moins réussi, sinon un chapitre vu mais pas travaillé.
const controlesProches = () => lire('devoirs', []).filter((d) => !d.fait && d.controle && d.c && dansJours(d.date) >= 0 && dansJours(d.date) <= 7).sort((a, b) => a.date.localeCompare(b.date));
function conseil() {
  const lien = (idC, detail) => { const m = matieres.find((x) => x.chapitres.some((c) => c.id === idC)); return m ? entree(`#/c/${m.id}/${idC}`, h(m.chapitres.find((c) => c.id === idC).titre), `${h(m.titre)}. ${detail}`) : ''; };
  const [controle] = controlesProches();
  if (controle) return lien(controle.c, `Contrôle : ${quand(controle.date)}`);
  const parC = {};
  for (const x of lireHistorique()) if (x.j !== undefined && x.t > Date.now() - 30 * 86400000) (parC[x.c] ??= []).push(x.j);
  const faibles = Object.entries(parC).map(([c, t]) => [c, t.slice(-8)]).filter(([, t]) => t.length >= 4).map(([c, t]) => [c, t.reduce((a, b) => a + b, 0) / t.length]).filter(([c, x]) => x <= 0.6 && chapitres().some((y) => y.id === c)).sort((a, b) => a[1] - b[1]);
  if (faibles.length) return lien(faibles[0][0], 'C’est là que tu te trompes le plus en ce moment.');
  const v = vus();
  const neuf = chapitres().find((c) => v.has(c.id) && !c.questions.some((q) => niveau(q.id) !== undefined));
  return neuf ? lien(neuf.id, 'Vu en classe, pas encore travaillé ici.') : '';
}

/* ---------- Récompenses ---------- */
const maitrise = (c) => solides(c.questions.map((q) => q.id)) / c.questions.length >= 0.8;
const progres = () => ({ chapitres: chapitres().filter(maitrise).length, matieres: matieres.filter((m) => m.chapitres.every(maitrise)).length });
// Ce qui vient d'être gagné, affiché à la fin d'un travail.
function gains(points, semaine) {
  const b = R.nouveauxBadges(progres());
  if (!points && !semaine && !b.length) return '';
  return `<div class="avis juste">${points ? `<p class="gain">+ ${points} point${s(points)}</p>` : ''}${semaine ? `<p><b>Objectif de la semaine atteint : + ${semaine} points.</b></p>` : ''}${b.map((x) => `<p><b>Badge obtenu : ${x.titre}.</b> ${x.detail}.</p>`).join('')}<button class="lien" data-aller="#/recompenses">Voir mes récompenses</button></div>`;
}
const felicitation = (x) => (x >= 0.9 ? appel('Excellent travail,', '.') : x >= 0.6 ? appel('Bien joué,', '.') : appel('Continue,', ' : chaque erreur repérée aujourd’hui reviendra jusqu’à ce que tu la réussisses.'));
const quandCourt = (j) => jourFr(dateLocale(j), { day: 'numeric', month: 'long' });

function recompenses() {
  R.nouveauxBadges(progres());
  const e = R.etat();
  const x = progres();
  const nj = R.joursActifs(e);
  const attente = e.demandes.filter((d) => d.etat === 'attente');
  const passees = e.demandes.filter((d) => d.etat !== 'attente').slice(-5).reverse();
  const obtenus = R.BADGES.filter((b) => e.badges[b.id]);
  afficher(`${retour()}<h1>Mes récompenses</h1><p class="score">${e.points} point${s(e.points)}</p>
    <p>Cette semaine : ${nj} jour${s(nj)} de travail sur ${e.objectif}.</p><div class="semaine" aria-hidden="true">${Array.from({ length: e.objectif }, (_, i) => `<i class="${i < nj ? 'fait' : ''}"></i>`).join('')}</div>
    <h2>À obtenir</h2>${e.liste.map((r) => `<div class="recompense"><div class="haut"><b>${h(r.nom)}</b><span>${r.prix} points</span></div><span class="jauge" style="display:block"><i style="width:${Math.min(100, Math.floor((e.points / r.prix) * 100))}%"></i></span>${e.points >= r.prix ? `<button class="bouton plein" data-demande="${r.id}">Demander</button>` : `<p>Encore ${r.prix - e.points} point${s(r.prix - e.points)}.</p>`}</div>`).join('') || '<p>Rien pour l’instant. Mets-toi d’accord avec tes parents : ils ajoutent les récompenses dans l’espace parent.</p>'}
    ${attente.length ? `<h2>En attente</h2>${attente.map((d) => `<div class="ligne-bilan"><span>${h(d.nom)}</span><span>${d.prix} points</span></div>`).join('')}<p class="petit doux espace">Un parent valide dans l’espace parent.</p>` : ''}
    ${passees.length ? `<h2>Dernières demandes</h2>${passees.map((d) => `<div class="ligne-bilan"><span>${h(d.nom)}<br><small class="doux">${quandCourt(d.date)}</small></span><span>${d.etat === 'donnee' ? 'Obtenue' : 'Refusée, points rendus'}</span></div>`).join('')}` : ''}
    ${e.bonus.length ? `<h2>Points offerts</h2>${e.bonus.slice(-5).reverse().map((b) => `<div class="ligne-bilan"><span>${h(b.motif)}<br><small class="doux">${quandCourt(b.date)}</small></span><span>+ ${b.n}</span></div>`).join('')}` : ''}
    <h2>Badges, ${obtenus.length} sur ${R.BADGES.length}</h2>${[...obtenus, ...R.BADGES.filter((b) => !e.badges[b.id])].map((b) => `<div class="recompense ${e.badges[b.id] ? 'obtenu' : ''}"><div class="haut"><b>${b.titre}</b><span>${e.badges[b.id] ? quandCourt(e.badges[b.id]) : `${R.avancement(b, e, x)} / ${b.seuil}`}</span></div><p>${b.detail}</p></div>`).join('')}
    <p class="petit doux espace">Un chapitre est maîtrisé quand 80 % de ses questions sont réussies sur deux jours différents.</p>
    <h2>Gagner des points</h2><div class="liste">${[['Réponse juste, une fois par jour et par question', '1'], ['Question ratée un autre jour, puis réussie', '2'], ['Séance du jour finie, avec un tiers de réponses justes', '10'], ['Entraînement chronométré, avec 40 % de réponses justes', '10'], ['Dictée écrite en entier', '10'], ['Sujet rédigé, 50 mots au moins', '15'], [`Objectif de la semaine : ${e.objectif} jours de travail`, '30']].map(([a, b]) => `<div class="ligne-bilan"><span>${a}</span><span>+ ${b}</span></div>`).join('')}</div>
    <p class="petit doux espace">Un jour compte à partir de 10 réponses, ou d’une séance, d’une dictée ou d’un sujet terminé. Les cartes ne rapportent pas de points, car tu te corriges toi-même.</p>
    <button class="bouton espace" data-aller="#/parent">Espace parent</button>`);
  racine.querySelectorAll('[data-demande]').forEach((b) => b.addEventListener('click', () => { const r = e.liste.find((y) => y.id === b.dataset.demande); if (confirm(`Demander « ${r.nom} » pour ${r.prix} points ?`)) { R.demander(r.id); recompenses(); } }));
}

const TEINTES = { bleu: ['Bleu', '#2b4c9c', '#1f3877', '#eaf0fb'], vert: ['Vert', '#1c6b4a', '#124a33', '#e7f3ed'], violet: ['Violet', '#5a3a9b', '#412873', '#f0ebfa'], ardoise: ['Ardoise', '#374151', '#1f2733', '#eceff3'] };
function appliquerCouleur() { const t = TEINTES[lire('reglages', {}).couleur] || TEINTES.bleu; ['--bleu', '--bleu-fonce', '--fond-bleu'].forEach((v, i) => document.documentElement.style.setProperty(v, t[i + 1])); }
function couleur() {
  const c = lire('reglages', {}).couleur || 'bleu';
  afficher(`${retour()}<h1>Ma couleur</h1><div class="couleurs espace">${Object.entries(TEINTES).map(([k, t]) => `<button style="background:${t[1]}" data-teinte="${k}" aria-pressed="${k === c}">${t[0]}</button>`).join('')}</div>`);
  racine.querySelectorAll('[data-teinte]').forEach((b) => b.addEventListener('click', () => { ecrire('reglages', { ...lire('reglages', {}), couleur: b.dataset.teinte }); appliquerCouleur(); couleur(); }));
}

/* ---------- Espace parent ---------- */
let essaisParent = 0;
let attenteParent = 0;
function parent() {
  if (!parentOuvert) {
    afficher(`${retour('#/recompenses', 'Récompenses')}<h1>Espace parent</h1><p class="espace">Pour choisir les récompenses et valider les demandes.</p><form class="pile" id="acces-parent"><input class="champ" id="cp" type="password" inputmode="numeric" maxlength="6" autocomplete="off" aria-label="Code parent à 6 chiffres" placeholder="Code parent à 6 chiffres"><button class="bouton plein">Ouvrir</button></form><div id="avis" aria-live="polite"></div>`);
    $('#acces-parent').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const avis = (t) => { $('#avis').innerHTML = `<div class="avis faux"><p>${t}</p></div>`; };
      if (Date.now() < attenteParent) return avis('Trop d’essais. Attends une minute.');
      const o = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`brevet-parent-${$('#cp').value.trim()}`));
      if ([...new Uint8Array(o)].map((y) => y.toString(16).padStart(2, '0')).join('') === empreinteParent) { essaisParent = 0; parentOuvert = true; return parent(); }
      if (++essaisParent % 5 === 0) attenteParent = Date.now() + 60000;
      $('#cp').value = '';
      avis('Ce code ne fonctionne pas.');
    });
    return;
  }
  const e = R.etat();
  const attente = e.demandes.filter((d) => d.etat === 'attente');
  afficher(`${retour('#/recompenses', 'Fermer l’espace parent')}<h1>Espace parent</h1><p class="espace">${e.points} point${s(e.points)} disponible${s(e.points)}, ${e.cumul} gagné${s(e.cumul)} depuis le début.</p>
    <h2>Demandes à valider</h2>${attente.map((d) => `<div class="recompense"><div class="haut"><b>${h(d.nom)}</b><span>${d.prix} points</span></div><div class="rangee"><button class="bouton" data-refus="${d.id}">Refuser</button><button class="bouton plein" data-accord="${d.id}">Accorder</button></div></div>`).join('') || '<p>Aucune demande.</p>'}
    <h2>Récompenses proposées</h2><ul class="notes">${e.liste.map((r) => `<li><span><b>${h(r.nom)}</b><br>${r.prix} points</span><button class="lien" data-otr="${r.id}">Supprimer</button></li>`).join('')}</ul>
    <form class="formulaire espace" id="fr"><label>Récompense<input class="champ" id="rn" required maxlength="80" placeholder="Une sortie au cinéma"></label><label>Prix en points<input class="champ" id="rp" required inputmode="numeric" maxlength="5"></label><p class="petit doux" style="margin:0">Repère : une séance du jour rapporte environ 20 points, une semaine à 4 séances environ 110.</p><button class="bouton">Ajouter la récompense</button></form>
    <h2>Offrir des points</h2><form class="formulaire" id="fb"><label>Pourquoi ?<input class="champ" id="bm" required maxlength="80" placeholder="Bon travail sur une feuille, bonne note…"></label><label>Points<input class="champ" id="bn" required inputmode="numeric" maxlength="3"></label><button class="bouton">Offrir</button></form>
    <h2>Objectif de la semaine</h2><select id="obj" aria-label="Jours de travail par semaine">${[2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${n === e.objectif ? 'selected' : ''}>${n} jours de travail</option>`).join('')}</select><div id="avis" aria-live="polite"></div>`);
  const avis = (t) => { $('#avis').innerHTML = `<div class="avis faux"><p>${t}</p></div>`; $('#avis').scrollIntoView({ block: 'center' }); };
  const brancher = (cle, f) => racine.querySelectorAll(`[data-${cle}]`).forEach((b) => b.addEventListener('click', () => { if (f(b.dataset[cle]) !== false) parent(); }));
  brancher('accord', (id) => R.trancher(id, true));
  brancher('refus', (id) => R.trancher(id, false));
  brancher('otr', (id) => (confirm('Supprimer cette récompense ?') ? R.oterRecompense(id) : false));
  $('#fr').addEventListener('submit', (ev) => { ev.preventDefault(); const [n, p] = [$('#rn').value.trim(), R.entier($('#rp').value, 10000)]; if (!n || !p) return avis('Le prix doit être un nombre entier entre 1 et 10 000.'); R.ajouterRecompense(n, p); parent(); });
  $('#fb').addEventListener('submit', (ev) => { ev.preventDefault(); const [m, n] = [$('#bm').value.trim(), R.entier($('#bn').value, 500)]; if (!m || !n) return avis('Les points offerts doivent être un nombre entier entre 1 et 500.'); R.offrirBonus(m, n); parent(); });
  $('#obj').addEventListener('change', () => { R.fixerObjectif(Number($('#obj').value)); parent(); });
}

/* ---------- Matière et chapitre ---------- */
function matiere(id) {
  const m = matieres.find((x) => x.id === id);
  if (!m) return accueil();
  const v = vus();
  const ecrits = m.chapitres.reduce((n, c) => n + c.ecrits.length, 0);
  afficher(`${retour()}<h1>${h(m.titre)}</h1>
    <div class="pile espace"><button class="bouton plein" data-aller="#/quiz/${m.id}">M’entraîner, ${LONGUEUR} questions</button>
    ${ecrits ? `<button class="bouton" data-aller="#/ecrits/${m.id}">Rédiger (${ecrits} sujet${s(ecrits)})</button>` : ''}</div>
    <h2>Chapitres</h2><p class="petit doux">Coche ce que tu as vu en classe : les séances porteront dessus.</p>
    <div class="liste">${m.chapitres.map((c) => { const ids = c.questions.map((q) => q.id); return `<div class="vu"><input type="checkbox" data-vu="${c.id}" ${v.has(c.id) ? 'checked' : ''} aria-label="Vu en classe : ${h(c.titre)}">${entree(`#/c/${m.id}/${c.id}`, h(c.titre), h(c.detail), `${acquis(ids)} / ${ids.length}`)}</div>`; }).join('')}</div>`);
  racine.querySelectorAll('[data-vu]').forEach((x) => x.addEventListener('change', () => { const t = vus(); if (x.checked) t.add(x.dataset.vu); else t.delete(x.dataset.vu); ecrire('vus', [...t]); }));
}

const BLOCS = {
  titre: (x) => `<h3>${riche(x)}</h3>`,
  texte: (x) => `<p>${riche(x)}</p>`,
  retenir: (x) => `<div class="retenir"><b>À retenir</b>${riche(x)}</div>`,
  liste: (x) => `<ul>${x.map((l) => `<li>${riche(l)}</li>`).join('')}</ul>`,
  tableau: ([tete, ...lignes]) => `<div class="defile"><table><tr>${tete.map((c) => `<th>${riche(c)}</th>`).join('')}</tr>${lignes.map((l) => `<tr>${l.map((c) => `<td>${riche(c)}</td>`).join('')}</tr>`).join('')}</table></div>`,
  frise: (x) => `<ol class="chrono">${x.map(([d, t]) => `<li><b>${h(d)}</b>${riche(t)}</li>`).join('')}</ol>`,
  figure: (x) => `<figure>${FIGURES[x][1]}<figcaption>${h(FIGURES[x][0])}</figcaption></figure>`,
};
function chapitre(idM, idC) {
  const [m, c] = trouver(idM, idC);
  if (!c) return accueil();
  const vocabulaire = c.questions.filter((q) => q.k === 'v');
  const lecons = lire('lecons', []).filter((l) => l.c === c.id);
  consigner({ e: 'fiche', i: c.id, m: m.id });
  const suivant = m.chapitres[m.chapitres.indexOf(c) + 1];
  afficher(`${retour(`#/m/${m.id}`, h(m.titre))}<h1>${h(c.titre)}</h1><div class="fiche espace">${c.fiche.map((b) => BLOCS[b.t](b.x)).join('')}</div>
    ${vocabulaire.length ? `<h2>Vocabulaire</h2>${vocabulaire.map((v) => `<div class="exemple">${dire(v.mot[0], m.langue)}<p class="doux">${h(v.fr)}</p>${v.ex ? dire(v.ex, m.langue).replace('class="dire"', 'class="dire petit"') : ''}</div>`).join('')}` : ''}
    ${lecons.map((l) => `<h2>Ma leçon : ${h(l.titre)}</h2><div class="cours-texte">${h(l.texte)}</div>`).join('')}
    <div class="pile espace"><button class="bouton plein" data-aller="#/quiz/${m.id}/${c.id}">M’entraîner</button>
      ${c.cartes.length ? `<button class="bouton" data-aller="#/cartes/${m.id}/${c.id}">Apprendre avec ${c.cartes.length} cartes</button>` : ''}
      ${c.ecrits.map((x) => `<button class="bouton" data-aller="#/ecrit/${x.id}">Rédiger : ${h(x.titre)}</button>`).join('')}
      ${c.dictees.map((x) => `<button class="bouton" data-aller="#/dictee/${x.id}">Dictée : ${h(x.titre)}</button>`).join('')}
      <button class="bouton" data-aller="#/lecons/${c.id}">Ajouter ma leçon à ce chapitre</button>
      ${suivant ? `<button class="lien" data-aller="#/c/${m.id}/${suivant.id}">Chapitre suivant : ${h(suivant.titre)}</button>` : ''}</div>`);
}

/* ---------- Séries de questions ---------- */
// Une question de générateur garde le même identifiant, mais ses nombres changent.
const preparer = (q) => { if (q.k !== 'g') return q; const g = GENERATEURS[q.g](); return { ...q, tire: g, k: g.choix ? 'q' : 'r', q: g.q, r: g.r, choix: g.choix, p: g.p }; };

function quiz(idM, idC) {
  const [m, c] = trouver(idM, idC);
  if (!m) return accueil();
  const base = questionsDe(m, c ? [c] : actifs(m).length ? actifs(m) : m.chapitres);
  let lot = choisir(base, LONGUEUR);
  // Les chapitres à générateurs peuvent redonner la même question avec d'autres nombres.
  const g = base.filter((q) => q.k === 'g');
  while (g.length && lot.length < LONGUEUR) lot.push(g[Math.floor(Math.random() * g.length)]);
  lancerSerie(c ? c.titre : m.titre, lot, { refaire: () => quiz(idM, idC), origine: c ? `#/c/${m.id}/${c.id}` : `#/m/${m.id}` });
}
function seance() {
  const parts = [[['francais'], 2], [['maths'], 3], [['histoire', 'geographie', 'emc'], 2], [['physique', 'svt', 'techno'], 2], [['anglais'], 1], [['espagnol'], 1], [['arts', 'musique', 'eps', 'oral'], 1]];
  const lot = parts.flatMap(([ids, n]) => choisir(matieres.filter((m) => ids.includes(m.id)).flatMap((m) => questionsDe(m, actifs(m))), n));
  // Un contrôle dans la semaine : deux questions de plus sur son chapitre.
  const pour = new Set(controlesProches().map((d) => d.c));
  const dedans = new Set(lot.map((q) => q.id));
  lot.push(...choisir(matieres.flatMap((m) => questionsDe(m)).filter((q) => pour.has(q.c.id) && !dedans.has(q.id)), 2));
  const perso = choisir(mesCartes(), 2).map(cartePerso);
  if (lot.length < 12) { const pris = new Set(lot.map((q) => q.id)); lot.push(...choisir(matieres.flatMap((m) => questionsDe(m, actifs(m))).filter((q) => !pris.has(q.id)), 12 - lot.length)); }
  lancerSerie('Séance du jour', melange([...lot, ...perso]), { refaire: seance, duJour: true });
}
const cartePerso = (x) => ({ ...x, k: 'c', m: matieres.find((m) => m.id === x.m) || { id: 'autre', titre: 'Mes cartes' }, c: { id: 'perso', titre: 'Mes cartes' } });

// Dernière réponse fausse, la plus récente d'abord.
function aReprendre() {
  const connues = new Map([...matieres.flatMap((m) => questionsDe(m)), ...mesCartes().map(cartePerso)].map((q) => [q.id, q]));
  const faux = new Map();
  for (const x of lireHistorique()) if (x.j !== undefined) { faux.delete(x.i); if (!x.j) faux.set(x.i, x); }
  return [...faux.keys()].reverse().map((i) => connues.get(i)).filter(Boolean);
}
function erreurs() {
  const lot = aReprendre();
  if (lot.length) return lancerSerie('Mes erreurs', lot.slice(0, LONGUEUR), { refaire: erreurs });
  afficher(`${retour()}<h1>Mes erreurs</h1><p class="espace">Rien à reprendre. Une réponse fausse s’ajoute ici, et en sort dès qu’elle est réussie.</p>`);
}

const solution = (q) => (q.k === 'q' ? q.choix[0] : q.k === 'r' ? q.r[0] : q.k === 'o' ? q.o.join(' → ') : q.k === 'v' ? `${q.mot[0]} : ${q.fr}` : q.v);
const enonce = (q) => (q.k === 'v' ? '' : q.k === 'c' ? q.r : q.q);

function lancerSerie(titre, questions, { refaire, origine = '#/', chrono = 0, examen = null, duJour = false }) {
  const file = questions.map((q) => ({ q: preparer(q), reprise: false }));
  if (!file.length) { afficher(`${retour(origine, 'Retour')}<h1>${h(titre)}</h1><p class="espace">Aucune question pour l’instant.</p>`); return; }
  const rates = [];
  const juges = [];
  let i = 0;
  let justes = 0;
  const gagne = { points: 0, semaine: 0 };
  const ajouter = (x) => { gagne.points += x.points; gagne.semaine += x.semaine; };
  let minuterie = null;
  const fin = chrono ? Date.now() + chrono * 60000 : 0;
  const arreter = () => { clearInterval(minuterie); minuterie = null; };
  const heure = () => { const r = Math.max(0, Math.ceil((fin - Date.now()) / 1000)); return `${Math.floor(r / 60)} min ${String(r % 60).padStart(2, '0')}`; };

  const poser = () => {
    const { q, reprise } = file[i];
    const tete = `${retour(origine, 'Quitter')}<div class="avance" role="progressbar" aria-valuemin="0" aria-valuemax="${file.length}" aria-valuenow="${i}" aria-label="Avancement"><i style="width:${(i / file.length) * 100}%"></i></div>
      ${chrono ? `<div class="chronometre" id="temps">${heure()}</div>` : ''}<p class="doux petit">${reprise ? 'On reprend. ' : ''}${h(q.m.titre)}${q.c.titre !== q.m.titre ? `, ${h(q.c.titre)}` : ''}</p>${AVEC_TEXTE.includes(q.c.id) ? `<details class="exemple"><summary><b>Lire le texte</b></summary><div class="fiche">${q.c.fiche.map((b) => BLOCS[b.t](b.x)).join('')}</div></details>` : ''}`;
    let repondu = false;
    // Juge la réponse, l'enregistre, puis montre la correction (sauf pendant un entraînement chronométré).
    const juger = (juste, saisie = '', conseil = '', equivalent = false) => {
      if (repondu) return;
      repondu = true;
      if (!reprise) {
        if (q.k !== 'c') ajouter(R.repondre(q.id, juste, rateeAvant(q.id)));
        noter(q.id, juste);
        consigner({ e: examen ? 'examen-question' : 'question', i: q.id, m: q.m.id, c: q.c.id, j: juste ? 1 : 0 });
        juges.push({ q, juste, saisie });
        if (juste) justes++;
        else { rates.push(q); if (!examen) file.push({ q: q.tire ? preparer({ ...q, k: 'g' }) : q, reprise: true }); }
      }
      if (examen) return suivant();
      const montrer = !juste && q.k !== 'c';
      $('#avis').innerHTML = `<div class="avis ${juste ? 'juste' : 'faux'}"><b class="titre">${juste ? 'Juste' : 'Pas encore'}</b>
        ${conseil ? `<p>${h(conseil)}</p>` : ''}${montrer && q.k !== 'v' && q.k !== 'q' ? `<p>Réponse : <b>${h(solution(q))}</b></p>` : ''}
        ${q.p ? `<p>${riche(q.p)}</p>` : ''}${q.k === 'v' ? `${dire(q.mot[0], q.m.langue)}<p>${h(q.fr)}</p>${q.ex ? dire(q.ex, q.m.langue) : ''}` : ''}
        ${equivalent && !juste && !reprise ? '<button class="lien" id="repecher">Ma réponse voulait dire la même chose</button>' : ''}</div><button class="bouton plein" id="suivant">Continuer</button>`;
      $('#repecher')?.addEventListener('click', (e) => { noter(q.id, true); repecherDernier(q.id); justes++; rates.splice(rates.indexOf(q), 1); file.splice(file.findIndex((f, n) => n > i && f.reprise && f.q.id === q.id), 1); e.target.replaceWith('Compté juste.'); });
      $('#suivant').addEventListener('click', suivant);
      $('#suivant').focus({ preventScroll: true });
      $('#suivant').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    POSER[q.k](q, tete, juger, reprise);
    if (chrono) nettoyer = arreter;
  };
  const suivant = () => { i++; if (i < file.length && !(chrono && Date.now() >= fin)) poser(); else bilan(); };
  const bilan = () => {
    arreter();
    const faits = juges.length;
    if (examen) { consigner({ e: 'examen', i: examen, n: justes, sur: questions.length }); const x = justes / questions.length; ajouter(R.terminer('examen', examen, x >= 0.4, { bonneNote: x >= 0.7 })); }
    if (duJour) ajouter(R.terminer('seance', 'jour', justes / questions.length >= 1 / 3));
    const detail = examen
      ? juges.filter((x) => !x.juste).map(({ q, saisie }) => `<div class="exemple"><p>${riche(enonce(q))}</p>${saisie ? `<p class="rate">${h(saisie)}</p>` : ''}<p class="bonne">${h(solution(q))}</p><p class="doux">${riche(q.p || '')}</p></div>`).join('')
      : rates.map((q) => `<div class="exemple">${enonce(q) ? `<p style="margin-bottom:4px">${riche(enonce(q))}</p>` : ''}<p class="bonne" style="margin:0">${h(solution(q))}</p></div>`).join('');
    afficher(`${retour(origine, 'Retour')}<h1>${h(titre)}</h1><p class="score">${justes} / ${questions.length}</p><p><b>${felicitation(justes / questions.length)}</b></p>${gains(gagne.points, gagne.semaine)}
      <p>${faits < questions.length ? `Temps écoulé : ${faits} question${s(faits)} traitée${s(faits)}. ` : ''}${detail ? 'À revoir :' : 'Tout est juste du premier coup.'}</p>${detail}
      <div class="pile espace"><button class="bouton plein" id="encore">Nouvelle série</button><button class="bouton" data-aller="#/">Accueil</button></div>`);
    $('#encore').addEventListener('click', refaire);
  };
  poser();
  if (chrono) minuterie = setInterval(() => { if ($('#temps')) $('#temps').textContent = heure(); if (Date.now() >= fin) bilan(); }, 1000);
}

const boutons = (t, langue) => `<div class="pile choix">${t.map((o) => `<button class="bouton" data-choix="${h(o)}" ${langue ? `lang="${langue}"` : ''}>${h(o)}</button>`).join('')}</div>`;
function brancherChoix(bonne, juger, conseil) {
  const t = [...racine.querySelectorAll('[data-choix]')];
  t.forEach((b) => b.addEventListener('click', () => {
    const juste = b.dataset.choix === bonne;
    t.forEach((o) => { o.disabled = true; if (o.dataset.choix === bonne) o.classList.add('bon'); });
    if (!juste) b.classList.add('mauvais');
    juger(juste, b.dataset.choix, conseil);
  }));
}
const TOUCHES = { maths: '²³√×÷/()−,π', physique: '²³/×,Ω', espagnol: 'áéíóúüñ¿¡', francais: 'àâçéèêëîïôùûœ' };
function champEcrit(q, tete, consigne, reponses, juger, langue = 'fr') {
  const touches = TOUCHES[q.m.id];
  afficher(`${tete}${consigne}<form id="reponse" class="pile" autocomplete="off">
    <input class="champ" id="saisie" type="text" lang="${langue}" aria-label="Ta réponse" placeholder="Ta réponse" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="done">
    ${touches ? `<div class="touches">${[...touches].map((x) => `<button type="button" data-touche="${x}">${x}</button>`).join('')}</div>` : ''}
    <button class="bouton plein" type="submit">Vérifier</button><button class="lien" type="button" id="passer">Je ne sais pas</button></form><div id="avis" aria-live="polite"></div>`);
  const c = $('#saisie');
  c.focus({ preventScroll: true });
  racine.querySelectorAll('[data-touche]').forEach((b) => { b.addEventListener('pointerdown', (e) => e.preventDefault()); b.addEventListener('click', () => { c.setRangeText(b.dataset.touche, c.selectionStart, c.selectionEnd, 'end'); c.focus(); }); });
  const valider = (texte) => {
    const r = corriger(texte, reponses, { strict: q.m.id === 'francais', irreductible: /simplifie/.test(q.q || ''), question: q.m.langue || q.m.id === 'francais' ? q.q : '' });
    const juste = r.etat === 'juste';
    c.disabled = true;
    c.classList.add(juste ? 'bon' : 'mauvais');
    racine.querySelectorAll('#reponse button, .touches').forEach((b) => b.remove());
    juger(juste, texte, r.conseil, !!texte && !/\d/.test(reponses[0]));
  };
  $('#reponse').addEventListener('submit', (e) => { e.preventDefault(); if (c.value.trim()) valider(c.value); else c.focus(); });
  $('#passer').addEventListener('click', () => valider(''));
}

const POSER = {
  q(q, tete, juger) {
    afficher(`${tete}<p class="question ${q.q.length > 70 ? 'courte' : ''}">${riche(q.q)}</p>${boutons(melange(q.choix))}<div id="avis" aria-live="polite"></div>`);
    brancherChoix(q.choix[0], juger);
  },
  r(q, tete, juger) { champEcrit(q, tete, `<p class="question ${q.q.length > 70 ? 'courte' : ''}">${riche(q.q)}</p>`, q.r, juger, q.m.langue || 'fr'); },
  // Vocabulaire : on commence par reconnaître le mot, puis il faut l'écrire.
  v(q, tete, juger, reprise) {
    const autres = melange(q.c.questions.filter((x) => x.k === 'v' && x.fr !== q.fr)).slice(0, 3).map((x) => x.fr);
    if (niveau(q.id) || reprise) champEcrit(q, tete, `<p class="doux">Écris en ${q.m.titre.toLowerCase().split(' ')[0]} :</p><p class="question">${h(q.fr)}</p>`, q.mot, juger, q.m.langue);
    else { afficher(`${tete}<p class="doux">Que veut dire :</p><div class="question">${dire(q.mot[0], q.m.langue)}</div>${boutons(melange([q.fr, ...autres]))}<div id="avis" aria-live="polite"></div>`); brancherChoix(q.fr, juger); }
  },
  o(q, tete, juger) {
    let ordre; do ordre = melange(q.o.map((_, n) => n)); while (ordre.every((n, k) => n === k));
    const pris = [];
    afficher(`${tete}<p class="question courte">${riche(q.q)}</p><p class="doux petit">Touche les éléments dans l’ordre.</p><ol class="points" id="pris"></ol><div class="pile" id="reste"></div>
      <div class="pile espace" id="actions"><button class="bouton plein" id="verifier" disabled>Vérifier</button><button class="lien" id="effacer">Retirer le dernier</button></div><div id="avis" aria-live="polite"></div>`);
    const maj = () => { $('#pris').innerHTML = pris.map((n) => `<li>${h(q.o[n])}</li>`).join(''); $('#reste').innerHTML = ordre.filter((n) => !pris.includes(n)).map((n) => `<button class="mot-tuile" data-n="${n}">${h(q.o[n])}</button>`).join(''); $('#verifier').disabled = pris.length < q.o.length; };
    $('#reste').addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) { pris.push(Number(b.dataset.n)); maj(); } });
    $('#effacer').addEventListener('click', () => { pris.pop(); maj(); });
    $('#verifier').addEventListener('click', () => { $('#actions').remove(); juger(pris.every((n, k) => n === k), pris.map((n) => q.o[n]).join(' → ')); });
    maj();
  },
  c(q, tete, juger) { carte(q, tete, juger); },
};

/* ---------- Cartes ---------- */
function carte(q, tete, juger) {
  const l = q.l && q.m.langue;
  afficher(`${tete}<button class="carte" id="carte"><span ${l ? `lang="${l}"` : ''}>${riche(q.r)}</span></button><div id="suite"><p class="doux" style="text-align:center">Réponds dans ta tête, puis touche la carte.</p></div><div id="avis" aria-live="polite"></div>`);
  if (l) lireTexte(q.r, l);
  $('#carte').addEventListener('click', () => {
    $('#carte').insertAdjacentHTML('beforeend', `<span class="verso">${riche(q.v)}</span>`);
    $('#suite').innerHTML = `${l ? dire(q.r, l) + (q.ex ? dire(q.ex, l) : '') + (saitEcouter ? '<button class="bouton" id="parler" style="margin:8px 0">À toi : dis-le</button><div id="entendu"></div>' : '') : ''}<div class="rangee"><button class="bouton" id="non">À revoir</button><button class="bouton plein" id="oui">Je savais</button></div>`;
    const fin = (ok) => { $('#suite').remove(); juger(ok); };
    $('#oui').addEventListener('click', () => fin(true));
    $('#non').addEventListener('click', () => fin(false));
    $('#parler')?.addEventListener('click', async (e) => {
      const b = e.target;
      b.disabled = true; b.textContent = 'Je t’écoute…';
      const o = ecouter(l);
      nettoyer = o.arreter;
      let html;
      try {
        const t = await o.resultat;
        const ok = t.some((x) => corriger(x, [q.r]).etat === 'juste');
        html = `<div class="avis ${ok ? 'juste' : 'neutre'}"><p>${ok ? 'Le téléphone a reconnu le mot.' : `Le téléphone a compris : « ${h(t[0])} ». Réécoute le modèle, puis réessaie.`}</p></div>`;
      } catch (x) { html = `<div class="avis neutre"><p>${x.message === 'not-allowed' ? 'Le micro n’est pas autorisé pour cette application.' : x.message === 'network' ? 'Il faut une connexion pour vérifier la parole.' : 'Rien entendu. Réessaie dans un endroit calme.'}</p></div>`; }
      if (!b.isConnected) return;
      nettoyer = () => {};
      b.disabled = false; b.textContent = 'Réessayer'; $('#entendu').innerHTML = html;
    });
  }, { once: true });
}
function cartes(idM, idC) {
  if (idM === 'perso') { const t = mesCartes(); return lancerSerie('Mes cartes', choisir(t, 20).map(cartePerso), { refaire: () => cartes('perso'), origine: '#/lecons' }); }
  const [m, c] = trouver(idM, idC);
  if (!c) return accueil();
  lancerSerie(`Cartes : ${c.titre}`, choisir(c.cartes, 12).map((x) => ({ ...x, k: 'c', m, c })), { refaire: () => cartes(idM, idC), origine: `#/c/${idM}/${idC}` });
}

/* ---------- Rédiger ---------- */
const tousEcrits = () => matieres.flatMap((m) => m.chapitres.flatMap((c) => c.ecrits.map((x) => ({ ...x, m, c }))));
function ecrits(idM) {
  const t = tousEcrits().filter((x) => !idM || x.m.id === idM);
  const brouillons = lire('brouillons', {});
  const groupes = matieres.filter((m) => t.some((x) => x.m === m));
  afficher(`${retour(idM ? `#/m/${idM}` : '#/', idM ? h(nomMatiere(idM)) : 'Accueil')}<h1>Rédiger</h1><p class="espace">Écris, compare avec un exemple, puis vérifie toi-même les points attendus. Ces textes ne sont pas notés par l’application : montre-les à ton professeur.</p>
    ${groupes.map((m) => rubrique(h(m.titre), t.filter((x) => x.m === m).map((x) => entree(`#/ecrit/${x.id}`, h(x.titre), h(x.c.titre), brouillons[x.id] ? 'Commencé' : '')).join(''))).join('')}`);
}
function ecrit(id) {
  const x = tousEcrits().find((y) => y.id === id);
  if (!x) return ecrits();
  const garde = lire('brouillons', {})[id] || '';
  const l = x.m.langue || 'fr';
  afficher(`${retour(`#/ecrits/${x.m.id}`, 'Sujets')}<h1>${h(x.titre)}</h1><div class="consigne">${riche(x.consigne)}</div>
    <textarea class="champ" id="texte" lang="${l}" aria-label="Ton texte" placeholder="Écris ici, ou sur une feuille comme à l’examen.">${h(garde)}</textarea><p class="petit doux" id="compte"></p>
    <button class="bouton plein" id="comparer">Vérifier et voir un exemple</button><div id="corrige"></div>`);
  const compte = () => { const t = $('#texte').value.trim(); const n = t ? t.split(/\s+/).length : 0; $('#compte').textContent = `${n} mot${s(n)}, soit environ ${Math.ceil(n / 10)} ligne${s(Math.ceil(n / 10))} à la main. Brouillon gardé.`; };
  $('#texte').addEventListener('input', () => { const b = lire('brouillons', {}); b[id] = $('#texte').value; ecrire('brouillons', b); compte(); });
  compte();
  $('#comparer').addEventListener('click', (e) => {
    e.target.remove();
    consigner({ e: 'ecrit', i: id, m: x.m.id });
    const g = R.terminer('ecrit', id, $('#texte').value.trim().split(/\s+/).length >= 50);
    $('#corrige').innerHTML = `${gains(g.points, g.semaine)}<h2>Vérifie ton texte</h2><div class="cases">${x.criteres.map((k) => `<label><input type="checkbox"><span>${riche(k)}</span></label>`).join('')}</div><h2>Un exemple possible</h2><blockquote lang="${l}">${x.modele.map((p) => `<p>${h(p)}</p>`).join('')}</blockquote>${x.m.langue ? `<button class="bouton" id="ecouterModele">Écouter l’exemple</button>` : ''}`;
    $('#ecouterModele')?.addEventListener('click', () => lireTexte(x.modele.join(' '), l, 0.85));
  });
}

/* ---------- Dictées ---------- */
const toutesDictees = () => matieres.flatMap((m) => m.chapitres.flatMap((c) => c.dictees.map((x) => ({ ...x, m, c }))));
const listeDictees = () => afficher(`${retour()}<h1>Dictées</h1><p class="espace">Écoute le texte en entier, puis phrase par phrase. Garde cinq minutes pour relire.</p><div class="liste">${toutesDictees().map((x) => entree(`#/dictee/${x.id}`, h(x.titre))).join('')}</div>`);
function dictee(id) {
  const x = toutesDictees().find((y) => y.id === id);
  if (!x) return listeDictees();
  const phrases = x.texte.match(/[^.!?…]+[.!?…]+/g).map((p) => p.trim());
  let n = 0;
  afficher(`${retour('#/dictees', 'Dictées')}<h1>${h(x.titre)}</h1>${voixPresente('fr') ? '' : '<div class="avis neutre"><p>Aucune voix française sur ce téléphone. Demande à quelqu’un de te lire le texte.</p></div>'}
    <div class="pile espace"><button class="bouton" id="tout">Écouter le texte en entier</button><div class="rangee"><button class="bouton" id="avant">Précédente</button><button class="bouton plein" id="phrase">Phrase 1 sur ${phrases.length}</button><button class="bouton" id="apres">Suivante</button></div></div>
    <textarea class="champ espace" id="texte" lang="fr" aria-label="Ta dictée" placeholder="Écris ici, ou sur une feuille." autocapitalize="none" autocorrect="off" spellcheck="false"></textarea>
    <button class="bouton plein" style="margin-top:12px" id="corriger">Corriger</button><div id="avis"></div>`);
  const jouer = () => { $('#phrase').textContent = `Phrase ${n + 1} sur ${phrases.length}`; lireTexte(phrases[n], 'fr', 0.7); };
  $('#tout').addEventListener('click', () => lireTexte(x.texte, 'fr', 0.85));
  $('#phrase').addEventListener('click', jouer);
  $('#avant').addEventListener('click', () => { n = Math.max(0, n - 1); jouer(); });
  $('#apres').addEventListener('click', () => { n = Math.min(phrases.length - 1, n + 1); jouer(); });
  $('#corriger').addEventListener('click', () => {
    silence();
    const saisi = $('#texte').value.trim();
    const r = saisi ? comparerTexte(x.texte, saisi) : null;
    if (r) consigner({ e: 'dictee', i: id, m: x.m.id, n: r.erreurs });
    const g = R.terminer('dictee', id, !!r && r.erreurs <= r.mots.length / 3, { sansFaute: r?.erreurs === 0 });
    $('#avis').innerHTML = `<div class="avis ${r && r.erreurs <= 3 ? 'juste' : 'neutre'}"><b class="titre">${r ? `${r.erreurs} mot${s(r.erreurs)} à revoir` : 'Le texte'}</b>
      <p class="compris" style="font-size:18px">${r ? r.mots.map((m) => `<span class="${m.ok ? '' : 'non'}">${h(m.mot)}</span>`).join(' ').replace(/'<\/span> /g, "'</span>") : h(x.texte)}</p>
      ${r ? `<p>${h(x.texte)}</p><p class="petit">Les mots soulignés sont faux ou manquants. Cherche chaque fois la règle : accord, conjugaison ou orthographe du mot.</p>` : ''}</div>${gains(g.points, g.semaine)}`;
    $('#avis').scrollIntoView({ behavior: 'smooth' });
  });
}

/* ---------- Entraînements chronométrés ---------- */
function epreuves(id) {
  const par = (ids) => matieres.filter((m) => ids.includes(m.id)).flatMap((m) => questionsDe(m));
  const paires = [['physique', 'svt'], ['physique', 'techno'], ['svt', 'techno']];
  const SERIES = {
    automatismes: ['Automatismes de maths', 'Sans calculatrice, 20 minutes, 15 questions', 20, () => { const q = par(['maths']); return melange([...choisir(q.filter((x) => x.k === 'g'), 10), ...choisir(q.filter((x) => x.k !== 'g'), 5)]); }],
    langue: ['Langue française', 'Grammaire, conjugaison, réécriture, 20 minutes, 20 questions', 20, () => choisir(par(['francais']), 20)],
    reperes: ['Histoire, géographie et EMC', 'Repères et notions, 15 minutes, 20 questions', 15, () => melange([...choisir(par(['histoire']), 9), ...choisir(par(['geographie']), 6), ...choisir(par(['emc']), 5)])],
    ...Object.fromEntries(paires.map((p, n) => [`sciences${n}`, [`Sciences : ${p.map(nomMatiere).join(' et ')}`, '20 minutes, 20 questions', 20, () => p.flatMap((x) => choisir(par([x]), 10))]])),
  };
  if (SERIES[id]) { const [t, , mn, lot] = SERIES[id]; return lancerSerie(t, lot(), { refaire: () => epreuves(id), origine: '#/epreuves', chrono: mn, examen: id }); }
  const der = (k) => { const x = lireHistorique().findLast((y) => y.e === 'examen' && y.i === k); return x ? `${x.n} / ${x.sur}` : ''; };
  afficher(`${retour()}<h1>S’entraîner pour l’examen</h1><p class="espace">Questions sur tout le programme, correction à la fin. Ce sont des entraînements de type examen, pas des sujets officiels.</p>
    <div class="liste">${Object.entries(SERIES).map(([k, [t, d]]) => entree(`#/epreuves/${k}`, h(t), d, der(k))).join('')}${entree('#/ecrits', 'Rédactions et développements construits')}${entree('#/dictees', 'Dictées')}</div>
    <h2>Les écrits de juin 2027</h2><div class="liste">${EPREUVES.map((e) => `<div class="ligne-bilan"><span><b>${e.nom}</b><br><small class="doux">${e.detail}</small></span><span style="text-align:right">${jourFr(dateLocale(e.d), { weekday: 'short', day: 'numeric', month: 'long' })}<br>${e.h}</span></div>`).join('')}</div>
    <p class="petit doux espace">L’oral compte aussi (coefficient 2) : 5 minutes d’exposé et 10 minutes d’entretien. Sa date est fixée par le collège. Vérifie les horaires sur ta convocation.</p>`);
}

/* ---------- Devoirs ---------- */
const choixMatiere = (id, choisi) => `<select id="${id}" aria-label="Matière">${matieres.map((m) => `<option value="${m.id}" ${m.id === choisi ? 'selected' : ''}>${h(m.titre)}</option>`).join('')}<option value="autre">Autre</option></select>`;
const choixChapitre = (m, choisi) => `<option value="">Aucun chapitre en particulier</option>${(matieres.find((x) => x.id === m)?.chapitres || []).map((c) => `<option value="${c.id}" ${c.id === choisi ? 'selected' : ''}>${h(c.titre)}</option>`).join('')}`;
function devoirs() {
  const t = lire('devoirs', []).sort((a, b) => a.fait - b.fait || a.date.localeCompare(b.date));
  const demain = new Date(); demain.setDate(demain.getDate() + 1);
  afficher(`${retour()}<h1>Devoirs et contrôles</h1>
    <div class="cases espace">${t.map((d) => { const c = chapitres().find((x) => x.id === d.c); return `<label><input type="checkbox" data-fait="${d.id}" ${d.fait ? 'checked' : ''}><span class="${d.fait ? 'fait-devoir' : ''}" style="flex:1">${d.controle ? '<b>Contrôle.</b> ' : ''}${h(nomMatiere(d.m))} : ${h(d.texte)}<small>${d.fait ? 'Fait' : quand(d.date)}</small>${c && !d.fait ? `<button class="lien" data-aller="#/c/${d.m}/${c.id}">Réviser : ${h(c.titre)}</button>` : ''}</span><button class="lien" data-oter="${d.id}" aria-label="Supprimer">Retirer</button></label>`; }).join('') || '<p>Rien de noté pour l’instant.</p>'}</div>
    <h2>Ajouter</h2><form class="formulaire" id="ajout"><label>Matière${choixMatiere('mat')}</label><label>Quoi ?<input class="champ" id="texte" required maxlength="200" placeholder="Exercices 12 et 13 page 45"></label><label>Pour le<input class="champ" type="date" id="date" required value="${cleJour(demain)}"></label>
    <label>Chapitre à réviser<select id="chap">${choixChapitre(matieres[0].id)}</select></label><div class="cases"><label><input type="checkbox" id="controle"><span>C’est un contrôle</span></label></div><button class="bouton plein">Ajouter</button></form>`);
  $('#mat').addEventListener('change', () => { $('#chap').innerHTML = choixChapitre($('#mat').value); });
  racine.querySelectorAll('[data-fait]').forEach((x) => x.addEventListener('change', () => { ecrire('devoirs', t.map((d) => (d.id === x.dataset.fait ? { ...d, fait: x.checked ? 1 : 0 } : d))); devoirs(); }));
  racine.querySelectorAll('[data-oter]').forEach((x) => x.addEventListener('click', (e) => { e.preventDefault(); ecrire('devoirs', t.filter((d) => d.id !== x.dataset.oter)); devoirs(); }));
  $('#ajout').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!$('#texte').value.trim()) return;
    ecrire('devoirs', [...t, { id: `d${Date.now()}`, m: $('#mat').value, texte: $('#texte').value.trim(), date: $('#date').value, c: $('#chap').value, controle: $('#controle').checked, fait: 0 }]);
    devoirs();
  });
}

/* ---------- Leçons et cartes personnelles ---------- */
function lecons(idC) {
  const t = lire('lecons', []);
  const mc = mesCartes();
  const m0 = matieres.find((m) => m.chapitres.some((c) => c.id === idC));
  const depart = m0?.id || matieres[0].id;
  afficher(`${retour(m0 ? `#/c/${m0.id}/${idC}` : '#/', m0 ? 'Chapitre' : 'Accueil')}<h1>Mes leçons et mes cartes</h1>
    <p class="espace">Ajoute ici ce que ton professeur a donné en classe. Tes cartes reviennent dans la séance du jour.</p>
    ${mc.length ? `<button class="bouton plein" data-aller="#/cartes/perso">Réviser mes ${mc.length} carte${s(mc.length)}</button>` : ''}
    <h2>Nouvelle carte</h2><form class="formulaire" id="fc"><label>Matière${choixMatiere('mc', depart)}</label><label>Question ou mot<input class="champ" id="r" required maxlength="300"></label><label>Réponse<textarea class="champ courte" id="v" required maxlength="600"></textarea></label><button class="bouton">Ajouter la carte</button></form>
    <h2>Nouvelle leçon</h2><form class="formulaire" id="fl"><label>Matière${choixMatiere('ml', depart)}</label><label>Chapitre<select id="cl">${choixChapitre(depart, idC)}</select></label><label>Titre<input class="champ" id="tl" required maxlength="120"></label><label>Contenu<textarea class="champ" id="xl" required></textarea></label><button class="bouton">Ajouter la leçon</button></form>
    ${t.length ? `<h2>Mes leçons</h2>${t.map((l) => `<details class="exemple"><summary><b>${h(l.titre)}</b> (${h(nomMatiere(l.m))})</summary><div class="cours-texte">${h(l.texte)}</div><button class="lien" data-ol="${l.id}">Supprimer</button></details>`).join('')}` : ''}
    ${mc.length ? `<h2>Mes cartes</h2><ul class="notes">${mc.map((x) => `<li><span><b>${h(x.r)}</b><br>${h(x.v)}</span><button class="lien" data-oc="${x.id}">Supprimer</button></li>`).join('')}</ul>` : ''}`);
  const garder = (cle, liste) => { if (ecrire(cle, liste)) lecons(idC); else alert('Le téléphone n’a plus de place pour enregistrer.'); };
  $('#ml').addEventListener('change', () => { $('#cl').innerHTML = choixChapitre($('#ml').value); });
  $('#fc').addEventListener('submit', (e) => { e.preventDefault(); garder('cartes', [...mc, { id: `p${Date.now()}`, m: $('#mc').value, r: $('#r').value.trim(), v: $('#v').value.trim() }]); });
  $('#fl').addEventListener('submit', (e) => { e.preventDefault(); garder('lecons', [...t, { id: `l${Date.now()}`, m: $('#ml').value, c: $('#cl').value, titre: $('#tl').value.trim(), texte: $('#xl').value.trim() }]); });
  racine.querySelectorAll('[data-ol]').forEach((b) => b.addEventListener('click', () => { if (confirm('Supprimer cette leçon ?')) garder('lecons', t.filter((l) => l.id !== b.dataset.ol)); }));
  racine.querySelectorAll('[data-oc]').forEach((b) => b.addEventListener('click', () => { if (confirm('Supprimer cette carte ?')) garder('cartes', mc.filter((l) => l.id !== b.dataset.oc)); }));
}

/* ---------- Estimation de la note ---------- */
const CONTROLE = ['Français', 'Mathématiques', 'Histoire-géographie', 'EMC', 'Physique-chimie', 'SVT', 'Technologie', 'Anglais', 'Espagnol', 'Arts plastiques', 'Éducation musicale', 'EPS'];
const EXAMEN = [['Français', 2], ['Mathématiques', 2], ['Histoire-géographie', 1.5], ['EMC', 0.5], ['Sciences', 2], ['Oral', 2]];
function note() {
  const n = lire('notes', {});
  const champ = (k, nom, coef) => `<label><span>${nom}${coef ? ` <small class="doux">coef. ${String(coef).replace('.', ',')}</small>` : ''}</span><input class="champ" inputmode="decimal" data-note="${k}" value="${h(n[k] ?? '')}" aria-label="${nom}"></label>`;
  afficher(`${retour()}<h1>Estimer ma note</h1><p class="espace">Moyennes de l’année : 40 %. Examen : 60 %. Laisse vide ce que tu ne connais pas.</p><div class="consigne" id="total" aria-live="polite"></div>
    <h2>Moyennes de l’année, sur 20</h2><div class="notes-saisie">${CONTROLE.map((x) => champ(`c${x}`, x)).join('')}</div>
    <h2>Notes visées à l’examen, sur 20</h2><div class="notes-saisie">${EXAMEN.map(([x, c]) => champ(`e${x}`, x, c)).join('')}</div><p class="petit doux espace">C’est une estimation. Une option latin ou grec peut ajouter des points, non comptés ici.</p>`);
  const v = (k) => { const x = parseFloat(String(n[k] ?? '').replace(',', '.')); return x >= 0 && x <= 20 ? x : null; };
  const maj = () => {
    const c = CONTROLE.map((x) => v(`c${x}`)).filter((x) => x !== null);
    const e = EXAMEN.map(([x, k]) => [v(`e${x}`), k]).filter(([x]) => x !== null);
    const mc = c.length ? c.reduce((a, b) => a + b, 0) / c.length : null;
    const me = e.length ? e.reduce((a, [x, k]) => a + x * k, 0) / e.reduce((a, [, k]) => a + k, 0) : null;
    const f = (x) => (Math.floor(x * 100) / 100).toFixed(2).replace('.', ',');
    const t = mc !== null && me !== null ? mc * 0.4 + me * 0.6 : null;
    const besoin = mc === null ? 0 : (10 - 0.4 * mc) / 0.6;
    $('#total').innerHTML = t !== null ? `Estimation : ${f(t)} / 20. ${t >= 18 ? 'Très bien, félicitations du jury' : t >= 16 ? 'Mention très bien' : t >= 14 ? 'Mention bien' : t >= 12 ? 'Mention assez bien' : t >= 10 ? 'Brevet obtenu' : 'Il faut 10 pour l’obtenir'}. Calcul sur ${c.length} moyenne${s(c.length)} et ${e.length} épreuve${s(e.length)}.` : mc !== null ? `Contrôle continu : ${f(mc)} / 20. Il faudrait ${(Math.ceil(Math.max(0, besoin) * 100) / 100).toFixed(2).replace('.', ',')} de moyenne à l’examen pour obtenir le brevet.` : 'Remplis au moins une moyenne.';
  };
  racine.querySelectorAll('[data-note]').forEach((x) => x.addEventListener('input', () => { n[x.dataset.note] = x.value.trim(); ecrire('notes', n); maj(); }));
  maj();
}

/* ---------- Bilan ---------- */
function bilanSemaine(dec = 0) {
  const a = new Date();
  const debut = new Date(a.getFullYear(), a.getMonth(), a.getDate() - ((a.getDay() + 6) % 7) - 7 * dec);
  const fin = new Date(debut.getFullYear(), debut.getMonth(), debut.getDate() + 7);
  const x = lireHistorique().filter((y) => y.t >= +debut && y.t < +fin);
  const rep = x.filter((y) => y.j !== undefined);
  const temps = lire('temps', {});
  let secondes = 0; let jours = 0;
  for (let k = 0; k < 7; k++) { const j = temps[cleJour(new Date(debut.getFullYear(), debut.getMonth(), debut.getDate() + k))] || 0; secondes += j; if (j) jours++; }
  const grouper = (cle) => { const g = {}; for (const y of rep) { const o = (g[y[cle]] ??= { n: 0, j: 0 }); o.n++; o.j += y.j; } return g; };
  const parM = Object.entries(grouper('m')).sort((p, q) => q[1].n - p[1].n);
  const faibles = Object.entries(grouper('c')).filter(([, o]) => o.n >= 4 && o.j / o.n <= 0.6).sort((p, q) => p[1].j / p[1].n - q[1].j / q[1].n).slice(0, 5).map(([c, o]) => { const m = matieres.find((y) => y.chapitres.some((z) => z.id === c)); return m && [m, m.chapitres.find((z) => z.id === c), o]; }).filter(Boolean);
  const titre = `Du ${jourFr(debut, { day: 'numeric', month: 'long' })} au ${jourFr(new Date(+fin - 43200000), { day: 'numeric', month: 'long' })}`;
  const justes = rep.reduce((n, y) => n + y.j, 0);
  const autres = [['ecrit', 'Textes rédigés'], ['dictee', 'Dictées'], ['examen', 'Entraînements chronométrés']].map(([e, nom]) => [nom, x.filter((y) => y.e === e).length]).filter(([, n]) => n);
  afficher(`${retour()}<h1>Bilan de la semaine</h1><p class="espace"><b>${titre}</b></p>
    ${!x.length && !secondes ? '<p>Rien d’enregistré cette semaine-là.</p>' : `<p class="score">${Math.round(secondes / 60)} min</p><p>de travail estimé, sur ${jours} jour${s(jours)}. ${rep.length} question${s(rep.length)}${rep.length >= 5 ? `, ${Math.round((justes / rep.length) * 100)} % justes du premier coup` : ''}.</p>
    ${faibles.length ? rubrique('À revoir', faibles.map(([m, c, o]) => entree(`#/c/${m.id}/${c.id}`, h(c.titre), h(m.titre), `${o.j} / ${o.n}`)).join('')) : ''}
    <h2>Par matière</h2>${parM.map(([m, o]) => `<div class="ligne-bilan"><span>${h(nomMatiere(m))}</span><span>${o.j} / ${o.n}</span></div>`).join('')}${autres.map(([nom, n]) => `<div class="ligne-bilan"><span>${nom}</span><span>${n}</span></div>`).join('')}`}
    <div class="rangee espace"><button class="bouton" id="avant">Semaine d’avant</button><button class="bouton" id="apres" ${dec ? '' : 'disabled'}>Semaine d’après</button></div>`);
  $('#avant').addEventListener('click', () => bilanSemaine(dec + 1));
  $('#apres').addEventListener('click', () => bilanSemaine(dec - 1));
}

/* ---------- Sauvegarde ---------- */
function sauvegarde() {
  afficher(`${retour()}<h1>Sauvegarde</h1><p class="espace">Ta progression, tes devoirs et tes leçons sont gardés sur ce téléphone seulement. Une sauvegarde permet de les retrouver si tu en changes.</p>
    <button class="bouton plein" id="sauver">Sauvegarder dans un fichier</button><h2>Restaurer</h2><p>Le fichier choisi remplacera tout ce qui est sur ce téléphone.</p>
    <input class="hors-ecran" type="file" id="fichier"><label class="bouton" for="fichier">Choisir un fichier</label><div id="avis" aria-live="polite"></div>`);
  const avis = (c, t) => { $('#avis').innerHTML = `<div class="avis ${c}"><p>${t}</p></div>`; };
  $('#sauver').addEventListener('click', async () => {
    const f = new File([JSON.stringify(faireSauvegarde())], `brevet-sauvegarde-${cleJour(new Date())}.json`, { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f); a.download = f.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    avis('juste', 'Le fichier est dans les téléchargements. Envoie-le-toi par e-mail ou range-le dans ton espace en ligne.');
  });
  $('#fichier').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    e.target.value = '';
    let x;
    try { x = lireSauvegarde(await f.text()); } catch { return avis('faux', 'Ce fichier n’est pas une sauvegarde de l’application. Rien n’a été changé.'); }
    avis('neutre', `Sauvegarde du ${jourFr(x.date)}.`);
    $('#avis').insertAdjacentHTML('beforeend', '<button class="bouton plein" id="ok">Remplacer mes données</button>');
    $('#ok').addEventListener('click', () => { try { restaurer(x); } catch { return avis('faux', 'Le téléphone n’a pas pu enregistrer.'); } location.hash = '#/'; location.reload(); });
  });
}

/* ---------- Aide ---------- */
const AIDE = [
  ['Par où commencer ?', ['Dans chaque matière, coche les chapitres vus en classe. Les séances porteront dessus.', 'Fais la *séance du jour* : une dizaine de minutes, avec plusieurs matières.', 'Vise 4 jours par semaine : des séances courtes et régulières marchent mieux qu’une longue.']],
  ['Travailler un chapitre', ['Touche une matière, puis un chapitre.', 'Lis la fiche, puis touche « M’entraîner ». Chaque erreur est expliquée.', 'Dans une phrase à compléter, tu peux écrire le mot seul ou recopier la phrase : c’est la réponse qui compte.', 'Le nombre à droite, par exemple 4 / 6, indique les questions réussies.', 'En maths et en physique, certaines questions changent de nombres à chaque fois.']],
  ['Mes erreurs', ['Une question ratée revient à la fin de la série, puis un autre jour.', '« Reprendre mes erreurs », sur l’accueil, les regroupe. Une question en sort dès qu’elle est réussie.', '« Ma réponse voulait dire la même chose » : à utiliser honnêtement, si ta réponse était juste mais écrite autrement.']],
  ['Devoirs et contrôles', ['Note ce qui est à faire et la date.', 'Pour un contrôle, coche la case et choisis le chapitre : il sera conseillé sur l’accueil pendant les 7 jours d’avant, et la séance du jour ajoutera des questions dessus.', 'L’application n’envoie pas de rappel : ouvre-la pour voir la liste.']],
  ['Mes leçons et mes cartes', ['Ajoute le cours de ton professeur : il s’affichera sous la fiche du chapitre choisi.', 'Crée tes propres cartes, question d’un côté et réponse de l’autre. Elles reviennent dans la séance du jour.']],
  ['Préparer l’examen', ['*Entraînements chronométrés* : la correction arrive à la fin, comme à l’examen.', '*Rédiger* : écris, puis compare avec un exemple et la liste des points attendus. L’application ne note pas ces textes.', '*Dictées* : écoute tout le texte, puis phrase par phrase.', '*Estimer ma note* : entre tes moyennes pour voir où tu en es.']],
  ['Points, badges et récompenses', ['Chaque réponse juste rapporte des points, une fois par jour et par question. Une erreur d’un autre jour, enfin réussie, rapporte double.', 'Tes parents choisissent les récompenses et leur prix. Quand tu as assez de points, touche « Demander ».', 'Le détail des points se trouve en bas de « Mes récompenses ».']],
  ['Langues : écouter et parler', ['Touche le haut-parleur pour entendre un mot ou une phrase.', 'Dans les cartes d’un chapitre de vocabulaire, retourne la carte, puis touche « À toi : dis-le ».', 'Le téléphone indique le mot qu’il a compris. Ce n’est pas une note de prononciation.']],
  ['Sans connexion', ['Tout fonctionne sans Internet, sauf la vérification de la parole. La voix dépend des voix installées sur le téléphone.', 'Quand une nouvelle version est prête, l’accueil propose « L’installer ». Tes données sont gardées.']],
  ['Ne pas perdre ma progression', ['Tout est gardé sur ce téléphone seulement. Effacer les données de Chrome efface aussi ta progression.', 'Une fois par mois, touche « Sauvegarder ma progression » et garde le fichier ailleurs que sur le téléphone.']],
  ['Pour les parents', ['L’espace parent est en bas de « Mes récompenses ». Il demande le code à 6 chiffres.', 'On y ajoute les récompenses, on valide les demandes, on offre des points et on règle l’objectif de la semaine.', 'Le bilan de la semaine montre le temps de travail et les chapitres à revoir.']],
];
function aide() {
  afficher(`${retour()}<h1>Aide</h1><p class="espace">Touche une question pour ouvrir la réponse.</p><div class="liste">${AIDE.map(([t, l], i) => `<details class="aide" ${i ? '' : 'open'}><summary>${t}</summary><div class="fiche"><ul>${l.map((x) => `<li>${riche(x)}</li>`).join('')}</ul></div></details>`).join('')}</div>
    <button class="bouton espace" data-aller="#/test">Tester mon téléphone</button>`);
}

const TESTS_VOIX = [['fr', 'Français', 'Bonjour, voici la voix des dictées.'], ['en', 'Anglais', 'Hello, this is the English voice.'], ['es', 'Espagnol', 'Hola, esta es la voz española.']];
const TESTS_MICRO = [['en', 'Anglais', 'a teacher'], ['es', 'Espagnol', 'la ciudad']];
const ERREURS_MICRO = {
  'not-allowed': 'Le micro n’est pas autorisé. Réglages du téléphone, Applications, Chrome, Autorisations, Micro : choisis « Autoriser ». Puis recommence.',
  'service-not-allowed': 'Le service vocal du téléphone est désactivé ou indisponible. Vérifie que l’application Google est activée.',
  'audio-capture': 'Le téléphone ne trouve pas de micro libre. Ferme les autres applications qui l’utilisent.',
  network: 'Il faut une connexion Internet pour vérifier la parole.',
  'language-not-supported': 'Cette langue n’est pas disponible dans le service vocal du téléphone.',
};
async function testTelephone() {
  afficher(`${retour('#/aide', 'Aide')}<h1>Tester mon téléphone</h1>
    <h2>1. La voix</h2><p>Monte le son, puis touche chaque bouton. Tu dois entendre une phrase dans la bonne langue.</p><div class="pile">${TESTS_VOIX.map(([l, n, t]) => `<button class="bouton" data-voix="${l}" data-texte="${h(t)}">${n}${voixPresente(l) ? '' : ' (voix absente)'}</button>`).join('')}</div>
    <p class="petit doux espace">Aucun son, ou mauvais accent ? Dans les réglages du téléphone, cherche « Synthèse vocale », choisis le moteur Google et installe les voix manquantes.</p>
    <h2>2. Le micro</h2>${saitEcouter ? `<p>Il faut une connexion. Touche un bouton, accepte le micro si le téléphone le demande, puis dis les mots affichés.</p><div class="pile">${TESTS_MICRO.map(([l, n, t]) => `<button class="bouton" data-micro="${l}" data-texte="${t}">${n} : dis « ${t} »</button>`).join('')}</div>` : '<p>Ce navigateur ne sait pas vérifier la parole. Installe l’application avec Chrome.</p>'}<div id="avis" aria-live="polite"></div>
    <h2>3. Sans connexion</h2><div id="hors" aria-live="polite"><p>Vérification…</p></div>`);
  racine.querySelectorAll('[data-voix]').forEach((b) => b.addEventListener('click', () => lireTexte(b.dataset.texte, b.dataset.voix)));
  const micros = [...racine.querySelectorAll('[data-micro]')];
  micros.forEach((b) => b.addEventListener('click', async () => {
    const avis = (c, t) => { $('#avis').innerHTML = `<div class="avis ${c}"><p>${t}</p></div>`; };
    micros.forEach((x) => { x.disabled = true; });
    avis('neutre', `Parle maintenant : « ${b.dataset.texte} ».`);
    try {
      const o = ecouter(b.dataset.micro);
      nettoyer = o.arreter;
      const t = await o.resultat;
      if (!b.isConnected) return;
      avis('juste', t.some((x) => corriger(x, [b.dataset.texte]).etat === 'juste') ? 'Le micro fonctionne, et le téléphone a reconnu les mots.' : `Le micro fonctionne. Le téléphone a compris : « ${h(t[0])} ».`);
    } catch (e) {
      if (!b.isConnected) return;
      avis('faux', ERREURS_MICRO[e.message] || (e.message === 'no-speech' ? 'Rien entendu. Recommence en parlant juste après avoir touché le bouton.' : `Le micro n’a pas fonctionné (${h(e.message)}).`));
    }
    nettoyer = () => {};
    micros.forEach((x) => { x.disabled = false; });
  }));
  let pret = false;
  try { for (const k of await caches.keys()) if (k.startsWith('brevet-app-')) pret ||= !!(await (await caches.open(k)).match('data/programme.json')); } catch { /* copie indisponible */ }
  if (!$('#hors')) return;
  $('#hors').innerHTML = `<div class="avis ${pret ? 'juste' : 'faux'}"><p>${pret ? 'La copie complète est sur ce téléphone.' : 'La copie n’est pas encore sur ce téléphone. Garde la connexion une minute, ferme l’application, puis rouvre-la.'}</p></div><p>Pour le vérifier : ferme l’application, active le mode avion, puis rouvre-la depuis son icône. Une séance doit se lancer normalement. Pense à désactiver le mode avion ensuite.</p>`;
}

function apropos() {
  afficher(`${retour()}<h1>Programmes et sources</h1><div class="fiche espace">
    <p>Les fiches et les questions ont été écrites pour cette application, en suivant les programmes de l’Éducation nationale applicables en 3e pour l’année 2026-2027.</p>
    <ul><li>Français, mathématiques, histoire-géographie, sciences, langues, arts, musique, EPS : programme du cycle 4, Bulletin officiel n° 31 du 30 juillet 2020.</li><li>EMC : programme publié au Bulletin officiel n° 24 du 13 juin 2024, appliqué en 3e depuis la rentrée 2026.</li><li>Technologie : programme publié au Bulletin officiel n° 9 du 29 février 2024, appliqué en 3e depuis la rentrée 2026.</li></ul>
    <p>En cas de différence avec ton cours, c’est ton professeur qui a raison. Dis-le à la maison pour corriger la fiche.</p>
    <p>Rien n’est envoyé sur Internet : tes réponses restent sur ce téléphone. Seule la vérification de la prononciation utilise le service vocal du téléphone.</p></div>`);
}

/* ---------- Navigation et démarrage ---------- */
function router() {
  const [p, a, b] = location.hash.replace(/^#\/?/, '').split('/');
  const PAGES = { m: matiere, c: chapitre, quiz, seance, erreurs, cartes, ecrits, ecrit, dictees: listeDictees, dictee, epreuves, devoirs, lecons, note, bilan: () => bilanSemaine(), recompenses, parent, couleur, aide, test: testTelephone, sauvegarde, apropos };
  if (p !== 'parent') parentOuvert = false;
  (PAGES[p] || accueil)(a, b);
}
let nouvelleVersion = null;
function suivreMiseAJour(r) {
  const prete = () => { if (!r.waiting || !navigator.serviceWorker.controller) return; nouvelleVersion = r.waiting; if (matieres.length && !location.hash.slice(2)) accueil(); };
  prete();
  r.addEventListener('updatefound', () => r.installing?.addEventListener('statechange', prete));
}
function installerVersion() { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload()); nouvelleVersion.postMessage('activer'); }

// Version publiée : le contenu est chiffré. Le code est demandé une fois, puis gardé sur le téléphone, hors de la sauvegarde.
const CLE_CODE = 'brevet-code';
async function deverrouiller(coffre) {
  let code = null;
  try { code = localStorage.getItem(CLE_CODE); } catch { /* demandé à chaque ouverture */ }
  if (code) { try { return await ouvrir(coffre, code); } catch { /* code changé : on le redemande */ } }
  return new Promise((ok) => {
    afficher(`<h1>Brevet</h1><p class="espace">Entre ton code d’accès. Il ne sera demandé qu’une fois.</p>
      <form id="acces" class="pile"><input class="champ" id="code" type="text" aria-label="Code d’accès" placeholder="Code d’accès" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="go"><button class="bouton plein" type="submit">Ouvrir</button></form><div id="avis" aria-live="polite"></div>`);
    $('#acces').addEventListener('submit', async (e) => {
      e.preventDefault();
      const saisi = $('#code').value;
      const b = $('#acces button');
      if (!saisi.trim() || b.disabled) return;
      b.disabled = true; b.textContent = 'Ouverture…';
      try {
        const contenu = await ouvrir(coffre, saisi);
        try { localStorage.setItem(CLE_CODE, saisi); } catch { /* sans importance */ }
        ok(contenu);
      } catch {
        $('#avis').innerHTML = '<div class="avis faux"><p>Ce code ne fonctionne pas. Vérifie chaque caractère, les tirets sont facultatifs.</p></div>';
        b.disabled = false; b.textContent = 'Ouvrir';
      }
    });
  });
}

try {
  // Pas de copie hors connexion sur l'ordinateur de travail : elle montrerait d'anciennes versions.
  if ('serviceWorker' in navigator && !['localhost', '127.0.0.1'].includes(location.hostname)) navigator.serviceWorker.register('sw.js').then(suivreMiseAJour).catch(() => {});
  const r = await fetch('data/programme.json');
  if (!r.ok) throw new Error(r.status);
  const contenu = await r.json();
  ({ matieres, prenom = '', parent: empreinteParent } = contenu.donnees ? await deverrouiller(contenu) : contenu);
  appliquerCouleur();
  compterTemps();
  window.addEventListener('hashchange', router);
  router();
  navigator.storage?.persist?.().catch(() => {});
} catch (e) {
  console.error(e);
  afficher('<h1>Brevet</h1><p class="espace">Le contenu n’a pas pu être chargé. Vérifie la connexion.</p><button class="bouton plein" onclick="location.reload()">Réessayer</button>');
}
