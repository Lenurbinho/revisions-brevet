// Lecture à voix haute et reconnaissance, avec les voix du téléphone.
const s = window.speechSynthesis;
s?.getVoices();
const LANGUES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES' };
export const voixPresente = (l) => !s || !s.getVoices().length || s.getVoices().some((v) => v.lang.toLowerCase().startsWith(l));
export const silence = () => s?.cancel();
export function lireTexte(texte, langue = 'fr', vitesse = 0.95) {
  if (!s) return;
  s.cancel();
  const e = new SpeechSynthesisUtterance(texte);
  const code = LANGUES[langue];
  const voix = s.getVoices().map((v) => ({ v, l: v.lang.replace('_', '-') }));
  e.voice = (voix.find((x) => x.l === code) || voix.find((x) => x.l.startsWith(langue)))?.v || null;
  e.lang = code;
  e.rate = vitesse;
  s.speak(e);
}
const R = window.SpeechRecognition || window.webkitSpeechRecognition;
export const saitEcouter = !!R;
export function ecouter(langue) {
  silence();
  const r = new R();
  r.lang = LANGUES[langue];
  r.maxAlternatives = 3;
  const resultat = new Promise((ok, non) => {
    let recu = false;
    r.onresult = (e) => { recu = true; ok([...e.results[0]].map((a) => a.transcript)); };
    r.onerror = (e) => non(new Error(e.error));
    r.onend = () => { if (!recu) non(new Error('no-speech')); };
  });
  r.start();
  return { resultat, arreter: () => r.abort() };
}
