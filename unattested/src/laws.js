// Sound laws. Every one of these has really happened to real people's speech;
// the "real" line says where. w is how often the simulation reaches for it.
import { rewrite, repair, isV, isC, vi, mkV, reV, isFront, isBack, isObs, isStop, isNas, isLiq, isGli, voice, unvoice, vowelCount, CONS } from './phon.js';

const gem = (s, i) => s[i] === s[i - 1] || s[i] === s[i + 1];
const vv = (s, i) => isV(s[i - 1]) && isV(s[i + 1]) && !gem(s, i);          // between vowels
const vr = (s, i) => isV(s[i - 1]) && !gem(s, i) && (isV(s[i + 1]) || ((isLiq(s[i + 1]) || isGli(s[i + 1])) && isV(s[i + 2])));
const last = (s, i) => i === s.length - 1;
const coda = (s, i) => isC(s[i]) && !isV(s[i + 1]) && isV(s[i - 1]) && !gem(s, i) && !(isObs(s[i]) && (isLiq(s[i + 1]) || isGli(s[i + 1])));
const openSyl = (s, i) => i === s.length - 1 || (isC(s[i + 1]) && isV(s[i + 2])) || (isStop(s[i + 1]) && isLiq(s[i + 2]) && isV(s[i + 3])) || isV(s[i + 1]);
const swap = (map, test) => (w) => rewrite(w, (g, i, s) => (map[g] !== undefined && test(s, i, w) ? map[g] : undefined));
const any = () => true;
const single = (s, i) => !gem(s, i);
const base = (test, fn) => (w) => rewrite(w, (g, i, s) => { const v = vi(g); return v && test(v, i, s, w) ? fn(v, g, i, s, w) : undefined; });
const stressed = (i, w) => i === w.x;

export const LAWS = [
  // ---------------------------------------------------------------- weakening
  { id: 'voice-vv', kind: 'weakening', w: 9, name: 'Stops soften between vowels', rule: 'p t k → b d g / V_V',
    real: 'Latin vīta “life” became Spanish vida.',
    f: swap({ p: 'b', t: 'd', k: 'g', 'kʷ': 'gʷ', s: 'z', f: 'v', 'θ': 'ð' }, vr), after: { 'spir-vv': 3 } },
  { id: 'spir-vv', kind: 'weakening', w: 8, name: 'Voiced stops go breathy between vowels', rule: 'b d g → β ð ɣ / V_V',
    real: 'Spanish does it to this day: the b of haber is not a full b.',
    f: swap({ b: 'β', d: 'ð', g: 'ɣ', 'gʷ': 'w' }, vr), after: { 'drop-vv': 4 } },
  { id: 'drop-vv', kind: 'weakening', w: 6, name: 'Soft consonants vanish between vowels', rule: 'β ð ɣ → ∅ / V_V',
    real: 'Latin crūdēlis became Spanish cruel, and the d is simply gone.',
    f: swap({ 'β': '', 'ð': '', 'ɣ': '' }, vv) },
  { id: 'spir-t-vv', kind: 'weakening', w: 4, name: 'Stops turn to hisses after vowels', rule: 'p t k → f s x / V_',
    real: 'English water is German Wasser; English make is German machen.',
    f: swap({ p: 'f', t: 's', k: 'x' }, (s, i) => isV(s[i - 1]) && !gem(s, i) && !isC(s[i + 1])) },
  { id: 's-h', kind: 'weakening', w: 4, name: 's thins out to h', rule: 's → h / #_, V_V',
    real: 'The word for seven: Latin septem kept its s, Greek heptá did not.',
    f: swap({ s: 'h' }, (s, i) => (i === 0 && isV(s[1])) || vv(s, i)), after: { 'h-drop': 3 } },
  { id: 'h-drop', kind: 'loss', w: 7, name: 'h falls silent', rule: 'h → ∅',
    real: 'Latin homo “man” became Italian uomo. Nobody has said the h for two thousand years.',
    f: swap({ h: '' }, any) },
  { id: 'glottal-coda', kind: 'weakening', w: 3, name: 'Closing stops catch in the throat', rule: 'p t k → ʔ / _.',
    real: 'London does it to the t of cat. Shanghai did it to p, t and k alike.',
    f: swap({ p: 'ʔ', t: 'ʔ', k: 'ʔ' }, (s, i) => coda(s, i)), after: { 'glottal-drop': 4 } },
  { id: 'glottal-drop', kind: 'loss', w: 5, name: 'The catch in the throat is lost', rule: 'ʔ → ∅',
    real: 'Middle Chinese syllables ending in -p, -t, -k now end in a bare vowel in Mandarin.',
    f: swap({ 'ʔ': '' }, any) },
  { id: 'rhotacism', kind: 'weakening', w: 4, name: 's becomes r between vowels', rule: 's z → r / V_V',
    real: 'It is why Latin says flōs “flower” but flōris “of a flower”.',
    f: swap({ s: 'r', z: 'r' }, vv) },
  { id: 'l-r', kind: 'weakening', w: 2.5, name: 'l becomes r between vowels', rule: 'l → r / V_V',
    real: 'Latin sōlem “sun” became Romanian soare.',
    f: swap({ l: 'r' }, vv) },
  { id: 'degem', kind: 'weakening', w: 6, name: 'Double consonants become single', rule: 'CC → C',
    real: 'Latin mittere “send” became Spanish meter. Italian kept its doubles.',
    f: (w) => rewrite(w, (g, i, s) => (isC(g) && g === s[i - 1] ? '' : undefined)) },
  { id: 'f-h', kind: 'weakening', w: 3, name: 'f loosens to h', rule: 'f ɸ → h / _V',
    real: 'Latin facere “do” became Spanish hacer.',
    f: swap({ f: 'h', 'ɸ': 'h' }, (s, i) => isV(s[i + 1]) && !gem(s, i)), after: { 'h-drop': 3 } },
  { id: 'p-phi', kind: 'weakening', w: 3, name: 'p stops closing', rule: 'p → ɸ',
    real: 'The oldest Japanese pana “flower” is now hana, by way of this sound.',
    f: swap({ p: 'ɸ' }, (s, i) => single(s, i) && s[i - 1] !== 's' && s[i - 1] !== 'm'), after: { 'f-h': 5, 'phi-f': 5 } },
  { id: 'phi-f', kind: 'shift', w: 6, name: 'Breathy lip sounds find the teeth', rule: 'ɸ β → f v',
    real: 'Many languages pass through ɸ; few stay there. Germanic moved on to f.',
    f: swap({ 'ɸ': 'f', 'β': 'v' }, any) },
  { id: 'x-h', kind: 'weakening', w: 5, name: 'The scraped kh opens into h', rule: 'x → h / #_, V_V',
    real: 'Germanic *hurną began with a rough x. English horn begins with a breath.',
    f: swap({ x: 'h', 'xʷ': 'w' }, (s, i) => (i === 0 || isV(s[i - 1])) && isV(s[i + 1])), after: { 'h-drop': 3 } },
  { id: 'gh-j', kind: 'weakening', w: 4, name: 'Soft g melts beside front vowels', rule: 'ɣ g → j / next to i e',
    real: 'Old English dæg is now day.',
    f: swap({ 'ɣ': 'j', g: 'j' }, (s, i) => single(s, i) && !isC(s[i + 1]) && ((isV(s[i - 1]) && isFront(s[i - 1])) || (i === 0 && isFront(s[i + 1])))) },
  { id: 'gh-w', kind: 'weakening', w: 4, name: 'Soft g melts beside round vowels', rule: 'ɣ → w / next to u o',
    real: 'Old English boga is now bow.',
    f: swap({ 'ɣ': 'w' }, (s, i) => isBack(s[i - 1]) || isBack(s[i + 1])) },
  { id: 'd-dh', kind: 'weakening', w: 2.5, name: 'd goes soft after a vowel', rule: 'd → ð / V_',
    real: 'Danish gade “street” is written with a d that nobody closes.',
    f: swap({ d: 'ð' }, (s, i) => isV(s[i - 1]) && !gem(s, i) && !isC(s[i + 1])) },

  // ---------------------------------------------------------------- loss at the edges
  { id: 'final-stop', kind: 'loss', w: 6, name: 'Closing stops are dropped', rule: 'p t k b d g → ∅ / _#',
    real: 'French petit ends in a vowel, whatever the spelling says.',
    f: swap({ p: '', t: '', k: '', b: '', d: '', g: '', 'ʔ': '' }, (s, i) => last(s, i)) },
  { id: 'final-s', kind: 'loss', w: 5, name: 'Closing s is dropped', rule: 's h → ∅ / _#',
    real: 'Latin trēs “three” lost it in Italian tre and kept it in Spanish tres.',
    f: swap({ s: '', z: '', h: '', 'ʃ': '', x: '' }, last) },
  { id: 'final-m', kind: 'shift', w: 5, name: 'Closing m becomes n', rule: 'm → n / _#',
    real: 'Latin quem “whom” became Spanish quien.',
    f: swap({ m: 'n' }, last) },
  { id: 'final-n', kind: 'loss', w: 4, name: 'Closing n is dropped', rule: 'n m → ∅ / _#',
    real: 'Latin nōmen “name” became Italian nome.',
    f: swap({ n: '', m: '', 'ŋ': '' }, last) },
  { id: 'nasal-v', kind: 'loss', w: 4.5, name: 'A closing n is swallowed by its vowel', rule: 'Vn → Ṽ / _.',
    real: 'French bon has no n in it, only a vowel said through the nose.',
    f: (w) => rewrite(w, (g, i, s) => {
      if (isV(g) && isNas(s[i + 1]) && !isV(s[i + 2]) && !isGli(s[i + 2]) && s[i + 1] !== s[i + 2]) return mkV(g[0] === 'i' ? 'ɛ' : g[0] === 'u' ? 'ɔ' : g[0], false, true);
      if (isNas(g) && isV(s[i - 1]) && !isV(s[i + 1]) && !isGli(s[i + 1]) && s[i + 1] !== g) return '';
      return undefined;
    }) },
  { id: 'denasal', kind: 'shift', w: 4, name: 'Vowels stop going through the nose', rule: 'Ṽ → V',
    real: 'Old Slavic pętĭ “five” had a nasal vowel. Russian pyat’ has none.',
    f: base((v) => v.nasal, (v) => mkV(v.base, false, false)) },
  { id: 'schwa-final', kind: 'loss', w: 9, name: 'Murmured endings fall off', rule: 'ə → ∅ / _#',
    real: 'The e of English name was once a syllable.',
    f: (w) => (vowelCount(w) < 2 ? w : rewrite(w, (g, i, s) => (last(s, i) && isV(g) && g[0] === 'ə' && i !== w.x ? '' : undefined))) },
  { id: 'apocope', kind: 'loss', w: 6, name: 'Final vowels are clipped, except a', rule: 'e i o u → ∅ / _#',
    real: 'Latin mūrum “wall” became French mur, while lūna kept a trace of its a in lune.',
    f: (w) => (vowelCount(w) < 2 ? w : rewrite(w, (g, i, s) => { const v = vi(g); return last(s, i) && v && i !== w.x && v.base !== 'a' && !v.long && !v.nasal ? '' : undefined; })) },
  { id: 'syncope', kind: 'loss', w: 6, name: 'Unstressed middles are skipped', rule: 'V → ∅ / between consonants, unstressed',
    real: 'Latin oculus “eye” was already oclus in the street.',
    f: (w) => (vowelCount(w) < 3 ? w : (() => {
      let done = false;
      return rewrite(w, (g, i, s) => {
        if (done || !isV(g) || i === w.x || i === 0 || last(s, i) || vi(g).long) return undefined;
        if (isC(s[i - 1]) && isC(s[i + 1]) && isV(s[i - 2]) && isV(s[i + 2])) { done = true; return ''; }
        return undefined;
      });
    })()) },
  { id: 'aphaeresis', kind: 'loss', rare: true, w: 2, name: 'Unstressed opening vowels are skipped', rule: 'V → ∅ / #_, unstressed',
    real: 'Latin apothēca became Italian bottega, minus its first breath.',
    f: (w) => (vowelCount(w) < 2 || w.x === 0 ? w : rewrite(w, (g, i, s) => (i === 0 && isV(g) && isC(s[1]) && isV(s[2]) ? '' : undefined))) },
  { id: 'r-drop', kind: 'loss', w: 3, name: 'r is lost before a consonant', rule: 'Vr → Vː / _.',
    real: 'Half of English says car without it.',
    f: (w) => rewrite(w, (g, i, s) => {
      const r = (q) => q === 'r' || q === 'ʁ';
      if (isV(g) && r(s[i + 1]) && !isV(s[i + 2]) && s[i + 1] !== s[i + 2] && !isGli(s[i + 2])) { const v = vi(g); return mkV(v.base === 'ə' ? 'a' : v.base, true, v.nasal); }
      if (r(g) && isV(s[i - 1]) && !isV(s[i + 1]) && s[i + 1] !== g && !isGli(s[i + 1])) return '';
      return undefined;
    }) },
  { id: 's-drop', kind: 'loss', w: 4, name: 's is lost before a consonant', rule: 'Vs → Vː / _C',
    real: 'French hôpital wears a little hat where the s of hospital used to be.',
    f: (w) => rewrite(w, (g, i, s) => {
      if (isV(g) && s[i + 1] === 's' && isC(s[i + 2]) && s[i + 2] !== 's') { const v = vi(g); return mkV(v.base, true, v.nasal); }
      if (g === 's' && isV(s[i - 1]) && isC(s[i + 1]) && s[i + 1] !== 's') return '';
      return undefined;
    }) },

  // ---------------------------------------------------------------- great shifts
  { id: 'grimm-1', kind: 'shift', w: 3.5, name: 'Hard stops all turn to breath', rule: 'p t k → f θ x',
    real: 'The first half of Grimm’s law. Latin pater, tres, cornu; English father, three, horn.',
    f: swap({ p: 'f', t: 'θ', k: 'x', 'kʷ': 'xʷ' }, (s, i) => single(s, i) && !(isObs(s[i - 1]))), after: { 'grimm-2': 9 } },
  { id: 'grimm-2', kind: 'shift', w: 3, name: 'Voiced stops harden', rule: 'b d g → p t k',
    real: 'The second half of Grimm’s law. Latin duo, genu; English two, knee.',
    f: swap({ b: 'p', d: 't', g: 'k', 'gʷ': 'kʷ' }, any) },
  { id: 'greek-spir', kind: 'shift', w: 3, name: 'Voiced stops all turn to breath', rule: 'b d g → v ð ɣ',
    real: 'Ancient Greek b, d, g are v, dh, gh in Athens now.',
    f: swap({ b: 'v', d: 'ð', g: 'ɣ', 'gʷ': 'w' }, (s, i) => single(s, i) && !isNas(s[i - 1])) },
  { id: 'final-devoice', kind: 'shift', w: 6, name: 'Voices drop at the end of the word', rule: 'b d g z v → p t k s f / _#',
    real: 'German Rad “wheel” ends in a t, until you add an ending.',
    f: swap({ b: 'p', d: 't', g: 'k', z: 's', v: 'f', 'β': 'f', 'ð': 'θ', 'ɣ': 'x', 'ʒ': 'ʃ', 'dʒ': 'tʃ', dz: 'ts' }, last) },
  { id: 'nt-nd', kind: 'shift', w: 4, name: 'Stops soften after n and m', rule: 'p t k → b d g / N_',
    real: 'Ancient Greek pénte “five” is pénde now.',
    f: swap({ p: 'b', t: 'd', k: 'g', ts: 'dz', 'tʃ': 'dʒ' }, (s, i) => isNas(s[i - 1])) },
  { id: 'nd-nn', kind: 'shift', w: 4.5, name: 'n swallows the stop beside it', rule: 'mb nd ŋg → mm nn ŋŋ',
    real: 'The b of English lamb. The nn of Neapolitan munno, from Latin mundus.',
    f: (w) => rewrite(w, (g, i, s) => (isNas(s[i - 1]) && (g === 'b' || g === 'd' || g === 'g') && !isLiq(s[i + 1]) ? (isV(s[i + 1]) ? s[i - 1] : '') : undefined)) },
  { id: 'th-t', kind: 'shift', w: 5, name: 'th hardens to t', rule: 'θ ð → t d',
    real: 'English thing is ting in Danish and Ding in German.',
    f: swap({ 'θ': 't', 'ð': 'd' }, any) },
  { id: 'th-f', kind: 'shift', w: 2.5, name: 'th slips to f', rule: 'θ → f',
    real: 'You can hear free for three in London.',
    f: swap({ 'θ': 'f' }, any) },
  { id: 't-ts', kind: 'shift', w: 3, name: 't gains a hiss', rule: 't → ts / #_, C_',
    real: 'English ten is German zehn, said with a ts.',
    f: swap({ t: 'ts' }, (s, i) => (i === 0 || (isC(s[i - 1]) && !isObs(s[i - 1]))) && isV(s[i + 1])) },
  { id: 'kw-p', kind: 'shift', w: 6, name: 'kw closes into p', rule: 'kʷ gʷ → p b',
    real: 'One ancestral word for four gave Latin quattuor and Welsh pedwar.',
    f: swap({ 'kʷ': 'p', 'gʷ': 'b', 'xʷ': 'f' }, any) },
  { id: 'kw-k', kind: 'shift', w: 6, name: 'kw loses its w', rule: 'kʷ gʷ → k g',
    real: 'Latin qui began with kw. French qui begins with k.',
    f: swap({ 'kʷ': 'k', 'gʷ': 'g', 'xʷ': 'x' }, any) },
  { id: 'w-v', kind: 'shift', w: 6, name: 'w becomes v', rule: 'w → v',
    real: 'Latin vīnum was said with a w. Italian vino is not.',
    f: swap({ w: 'v' }, (s, i) => isV(s[i + 1]) && !isC(s[i - 1])) },
  { id: 'w-gw', kind: 'shift', w: 3, name: 'Opening w grows a g', rule: 'w → gʷ / #_',
    real: 'Latin vīnum “wine” became Welsh gwin.',
    f: swap({ w: 'gʷ' }, (s, i) => i === 0 && isV(s[1])) },
  { id: 'j-dzh', kind: 'shift', w: 4, name: 'Opening y hardens to j', rule: 'j → dʒ / #_',
    real: 'Latin iūdex “judge” became Old French juge, and English judge.',
    f: swap({ j: 'dʒ' }, (s, i) => i === 0 && isV(s[1])) },
  { id: 'n-r', kind: 'shift', w: 1.2, name: 'n becomes r between vowels', rule: 'n → r / V_V',
    real: 'Romanian bine “well” is bire in Istro-Romanian, its small cousin on the Adriatic.',
    f: swap({ n: 'r' }, vv) },
  { id: 'l-hiss', kind: 'shift', w: 1.8, name: 'Opening l goes voiceless', rule: 'l → ɬ / #_',
    real: 'Welsh llaw “hand” is cousin to Old Irish lám.',
    f: swap({ l: 'ɬ' }, (s, i) => i === 0 && isV(s[1])) },
  { id: 'lh-l', kind: 'shift', rare: true, w: 3, name: 'Voiceless l settles down', rule: 'ɬ → l',
    real: 'Old English hlāf had one. English loaf does not.',
    f: swap({ 'ɬ': 'l' }, any) },
  { id: 'r-uvular', kind: 'shift', w: 2.2, name: 'r moves to the back of the throat', rule: 'r → ʁ',
    real: 'It jumped from city to city across western Europe, and is still spreading in Norway.',
    f: swap({ r: 'ʁ' }, any) },
  { id: 'l-w', kind: 'shift', w: 4.5, name: 'l dissolves into u', rule: 'l → w / _C, _#',
    real: 'Latin alter “other” became French autre.',
    f: swap({ l: 'w' }, (s, i) => isV(s[i - 1]) && !isV(s[i + 1]) && s[i + 1] !== 'l' && !isGli(s[i + 1])) },
  { id: 'x-f', kind: 'shift', rare: true, w: 2, name: 'Closing kh slips to f', rule: 'x → f / _#',
    real: 'The gh of English laugh used to be a kh.',
    f: swap({ x: 'f' }, last) },

  // ---------------------------------------------------------------- palatals
  { id: 'k-tsh', kind: 'palatal', w: 7, name: 'k melts before front vowels', rule: 'k g → tʃ dʒ / _i e',
    real: 'Latin centum “hundred” began with a k. Italian cento begins with ch.',
    f: swap({ k: 'tʃ', g: 'dʒ' }, (s, i) => isFront(s[i + 1]) && s[i - 1] !== 's' && single(s, i)) },
  { id: 'k-ts', kind: 'palatal', w: 4, name: 'k turns to ts before front vowels', rule: 'k g → ts dz / _i e',
    real: 'The same Latin centum, by another road, is cent in French.',
    f: swap({ k: 'ts', g: 'dz' }, (s, i) => isFront(s[i + 1]) && s[i - 1] !== 's' && single(s, i)), after: { 'ts-s': 3 } },
  { id: 't-tsh', kind: 'palatal', w: 4.5, name: 't melts before i', rule: 't d → tʃ dʒ / _i j',
    real: 'Japanese has no ti; the syllable is chi.',
    f: swap({ t: 'tʃ', d: 'dʒ' }, (s, i) => single(s, i) && (s[i + 1] === 'j' || (isV(s[i + 1]) && s[i + 1][0] === 'i'))) },
  { id: 't-s-i', kind: 'palatal', w: 3, name: 't hisses before i', rule: 't → s / _i',
    real: 'Older Greek dídōti “gives” is dídōsi in Athens.',
    f: swap({ t: 's' }, (s, i) => single(s, i) && s[i - 1] !== 's' && isV(s[i + 1]) && s[i + 1][0] === 'i') },
  { id: 's-sh-i', kind: 'palatal', w: 4.5, name: 's thickens to sh before i', rule: 's z → ʃ ʒ / _i j',
    real: 'Japanese has no si either; it is shi.',
    f: swap({ s: 'ʃ', z: 'ʒ' }, (s, i) => single(s, i) && (s[i + 1] === 'j' || (isV(s[i + 1]) && s[i + 1][0] === 'i'))) },
  { id: 's-sh-c', kind: 'palatal', w: 3, name: 's thickens to sh before a consonant', rule: 's → ʃ / #_C',
    real: 'German Stein “stone” starts with sh.',
    f: swap({ s: 'ʃ' }, (s, i) => i === 0 && isC(s[1])) },
  { id: 'sk-sh', kind: 'palatal', w: 4, name: 'sk fuses into sh', rule: 'sk → ʃ',
    real: 'Old English scip is ship. Norse kept its sk, and lent us skirt beside shirt.',
    f: (w) => rewrite(w, (g, i, s) => (g === 's' && s[i + 1] === 'k' && !isC(s[i + 2]) ? 'ʃ' : g === 'k' && s[i - 1] === 's' && !isC(s[i + 1]) ? '' : undefined)) },
  { id: 'yod', kind: 'palatal', w: 7, name: 'Consonants soak up a following y', rule: 'nj lj tj sj kj → ɲ ʎ ts ʃ tʃ',
    real: 'Latin vīnea became Spanish viña; Latin pretium, Italian prezzo.',
    f: (w) => {
      const m = { n: 'ɲ', l: 'ʎ', t: 'ts', d: 'dz', s: 'ʃ', z: 'ʒ', k: 'tʃ', g: 'dʒ', p: 'tʃ' };
      return rewrite(w, (g, i, s) => (m[g] && s[i + 1] === 'j' ? m[g] : g === 'j' && m[s[i - 1]] ? '' : undefined));
    } },
  { id: 'ts-s', kind: 'palatal', w: 5, name: 'ts lets go of its t', rule: 'ts dz → s z',
    real: 'Old French cent was said with ts at the front. Modern French uses s.',
    f: swap({ ts: 's', dz: 'z' }, any) },
  { id: 'tsh-sh', kind: 'palatal', w: 4.5, name: 'ch lets go of its t', rule: 'tʃ dʒ → ʃ ʒ',
    real: 'English borrowed chamber while French still said ch. The French now say sh.',
    f: swap({ 'tʃ': 'ʃ', 'dʒ': 'ʒ' }, any) },
  { id: 'sh-x', kind: 'shift', w: 3, name: 'sh slides back to kh', rule: 'ʃ ʒ → x',
    real: 'Don Quixote had a sh in the middle when Cervantes wrote him.',
    f: swap({ 'ʃ': 'x', 'ʒ': 'x' }, any) },
  { id: 'sh-s', kind: 'shift', w: 3, name: 'sh sharpens to s', rule: 'ʃ ʒ → s z',
    real: 'Hebrew shalom is Arabic salaam; one side or the other moved.',
    f: swap({ 'ʃ': 's', 'ʒ': 'z' }, any) },
  { id: 'zh-devoice', kind: 'shift', w: 3, name: 'Buzzes lose their buzz', rule: 'z ʒ v → s ʃ f',
    real: 'Around 1500 Spanish still told z from s and zh from sh. By 1650 it had stopped.',
    f: swap({ z: 's', 'ʒ': 'ʃ', v: 'f', dz: 'ts', 'dʒ': 'tʃ' }, any) },
  { id: 'll-ly', kind: 'palatal', w: 5, name: 'Double l and n soften', rule: 'll nn → ʎ ɲ',
    real: 'Latin caballus, annus; Spanish caballo “horse”, año “year”.',
    f: (w) => rewrite(w, (g, i, s) => ((g === 'l' || g === 'n') && s[i + 1] === g ? (g === 'l' ? 'ʎ' : 'ɲ') : (g === 'l' || g === 'n') && s[i - 1] === g ? '' : undefined)), after: { 'll-y': 8 } },
  { id: 'll-y', kind: 'palatal', rare: true, w: 8, name: 'ly loosens to y', rule: 'ʎ → j',
    real: 'Most of the Spanish-speaking world now says y for ll.',
    f: swap({ 'ʎ': 'j' }, any) },
  { id: 'cl-cj', kind: 'palatal', w: 5, name: 'l turns to y after a stop', rule: 'pl kl → pj kj',
    real: 'Latin plānum, clāvem; Italian piano, chiave.',
    f: swap({ l: 'j' }, (s, i) => isObs(s[i - 1]) && isV(s[i + 1])) },

  // ---------------------------------------------------------------- clusters
  { id: 'kt-jt', kind: 'cluster', rare: true, w: 4, name: 'k before t turns to y', rule: 'kt → jt',
    real: 'Latin octō “eight” became Portuguese oito.',
    f: (w) => rewrite(w, (g, i, s) => ((g === 'k' || g === 'x' || g === 'g' || g === 'ɣ') && isV(s[i - 1]) && (s[i + 1] === 't' || s[i + 1] === 'd') ? 'j' : undefined)) },
  { id: 'kt-tt', kind: 'cluster', w: 5, name: 'Mismatched stops double up', rule: 'kt pt → tt',
    real: 'Latin octō, septem; Italian otto, sette.',
    f: (w) => rewrite(w, (g, i, s) => (isObs(g) && isStop(s[i + 1]) && s[i + 1] !== g && isV(s[i - 1]) && isV(s[i + 2]) && g !== 's' && g !== 'ʃ' ? s[i + 1] : undefined)) },
  { id: 'prothesis', kind: 'cluster', w: 4, name: 'A vowel is put before s-clusters', rule: '∅ → e / #_sC',
    real: 'Latin schola became Spanish escuela.',
    f: (w) => (isC(w.s[0]) && (w.s[0] === 's' || w.s[0] === 'ʃ') && isC(w.s[1]) && !isGli(w.s[1]) ? { s: ['e', ...w.s], x: w.x + 1 } : w) },
  { id: 'metathesis', kind: 'cluster', w: 3, name: 'r swaps places with its vowel', rule: 'CrV → CVr',
    real: 'Old English brid is bird; the r changed seats.',
    f: (w) => {
      const s = w.s;
      if (s.length > 3 && isObs(s[0]) && s[1] === 'r' && isV(s[2]) && isC(s[3]) && s[3] !== s[4] && !isC(s[4]) && !vi(s[2]).long) {
        const o = s.slice(); o[1] = s[2]; o[2] = 'r';
        return { s: o, x: w.x === 2 ? 1 : w.x };
      }
      return w;
    } },
  { id: 'slavic-meta', kind: 'cluster', w: 2.5, name: 'r and l climb over their vowel', rule: 'CVrC → CrVC',
    real: 'An old *gord- “fort” gave Czech hrad and Polish gród.',
    f: (w) => {
      const s = w.s;
      for (let i = 0; i + 3 < s.length; i++) {
        if (isObs(s[i]) && !isC(s[i - 1]) && isV(s[i + 1]) && (s[i + 2] === 'r' || s[i + 2] === 'l') && isC(s[i + 3]) && s[i + 3] !== s[i + 2] && !isGli(s[i + 3]) && !(s[i + 2] === 'l' && (s[i] === 't' || s[i] === 'd'))) {
          const o = s.slice(); o[i + 1] = s[i + 2]; o[i + 2] = s[i + 1];
          return { s: o, x: w.x === i + 1 ? i + 2 : w.x };
        }
      }
      return w;
    } },
  { id: 'epenthesis', kind: 'cluster', rare: true, w: 3, name: 'A murmur slips into final clusters', rule: '∅ → ə / C_C#',
    real: 'Many Dutch speakers say mellək for melk “milk”.',
    f: (w) => {
      const s = w.s, n = s.length;
      if (n > 2 && isLiq(s[n - 2]) && isC(s[n - 1]) && s[n - 1] !== s[n - 2] && !['t', 'd', 's', 'n'].includes(s[n - 1])) {
        const o = s.slice(); o.splice(n - 1, 0, 'ə'); return { s: o, x: w.x };
      }
      return w;
    } },
  { id: 'dissim', kind: 'cluster', w: 2, name: 'Two r’s in a word are one too many', rule: 'r…r → l…r',
    real: 'Latin peregrīnus “stranger” became English pilgrim.',
    f: (w) => { const s = w.s, i = s.indexOf('r'), j = s.lastIndexOf('r'); return i >= 0 && j > i + 1 ? rewrite(w, (g, k) => (k === i ? 'l' : undefined)) : w; } },

  // ---------------------------------------------------------------- vowels
  { id: 'reduce', kind: 'vowel', w: 7, name: 'Unstressed vowels blur', rule: 'a e o → ə / unstressed',
    real: 'Say English sofa, or problem. The weak vowel is the same grey one.',
    f: base((v, i, s, w) => !stressed(i, w) && !v.long && !v.nasal && (v.base === 'a' || v.base === 'e' || v.base === 'o' || v.base === 'ɛ' || v.base === 'ɔ'), () => 'ə'), after: { 'schwa-final': 5 } },
  { id: 'raise-weak', kind: 'vowel', w: 4, name: 'Weak middle vowels rise', rule: 'e o → i u / unstressed',
    real: 'Lisbon writes a final o and says something close to u.',
    f: base((v, i, s, w) => !stressed(i, w) && !v.nasal && (v.base === 'e' || v.base === 'o'), (v) => mkV(v.base === 'e' ? 'i' : 'u', v.long)) },
  { id: 'akanye', kind: 'vowel', w: 3, name: 'Weak o opens to a', rule: 'o → a / unstressed',
    real: 'Moscow has one o in moloko “milk”, and spells three.',
    f: base((v, i, s, w) => !stressed(i, w) && !v.nasal && (v.base === 'o' || v.base === 'ɔ'), (v) => mkV('a', v.long)) },
  { id: 'umlaut', kind: 'vowel', w: 6, name: 'An i ahead pulls the vowel forward', rule: 'a o u → e ø y / _…i',
    real: 'It is why one goose has geese and one mouse has mice.',
    f: (w) => rewrite(w, (g, i, s) => {
      const v = vi(g); if (!v || !(v.base === 'a' || v.base === 'o' || v.base === 'u' || v.base === 'ɔ')) return undefined;
      let k = i + 1; while (k < s.length && !isV(s[k]) && s[k] !== 'j') k++;
      if (k >= s.length || k === i + 1) return undefined;
      if (!(s[k] === 'j' || s[k][0] === 'i')) return undefined;
      return mkV({ a: 'e', o: 'ø', 'ɔ': 'ø', u: 'y' }[v.base], v.long, v.nasal);
    }) },
  { id: 'unround', kind: 'vowel', w: 5, name: 'Front vowels unpurse their lips', rule: 'y ø → i e',
    real: 'Old English mȳs, said with rounded lips, became mice.',
    f: base((v) => v.base === 'y' || v.base === 'ø', (v) => mkV(v.base === 'y' ? 'i' : 'e', v.long, v.nasal)) },
  { id: 'u-y', kind: 'vowel', w: 4, name: 'u moves to the front of the mouth', rule: 'u → y',
    real: 'Latin lūna became French lune, with a vowel English does not have.',
    f: base((v) => v.base === 'u', (v) => mkV('y', v.long, v.nasal)), after: { 'o-u': 5 } },
  { id: 'o-u', kind: 'vowel', w: 3, name: 'o closes to u', rule: 'o → u',
    real: 'Latin amōrem became Sicilian amuri.',
    f: base((v) => v.base === 'o' && !v.nasal, (v) => mkV('u', v.long)) },
  { id: 'e-i', kind: 'vowel', w: 3, name: 'e closes to i', rule: 'e → i',
    real: 'Ancient Greek ē is said i in Athens now, though it is still written η.',
    f: base((v) => v.base === 'e' && !v.nasal, (v) => mkV('i', v.long)) },
  { id: 'great-vowel', kind: 'vowel', w: 7, name: 'Long vowels climb, and the highest break', rule: 'aː eː oː iː uː → eː iː uː aj aw',
    real: 'The Great Vowel Shift. Before it, English time rhymed with today’s team.',
    f: base((v) => v.long, (v) => ({ i: ['a', 'j'], u: ['a', 'w'], e: 'iː', o: 'uː', a: 'eː', y: ['ø', 'j'], 'ø': 'yː', 'ɛ': 'eː', 'ɔ': 'oː', 'æ': 'eː' }[v.base])) },
  { id: 'open-long', kind: 'vowel', w: 5, name: 'Stressed open vowels lengthen', rule: 'V → Vː / stressed, _.',
    real: 'Old English nama became nāme, on its way to name.',
    f: (w) => (vowelCount(w) < 2 ? w : rewrite(w, (g, i, s) => { const v = vi(g); return v && i === w.x && !v.long && !v.nasal && v.base !== 'ə' && !last(s, i) && openSyl(s, i) ? mkV(v.base, true) : undefined; })), after: { 'great-vowel': 3 } },
  { id: 'length-gone', kind: 'vowel', w: 4, name: 'Long and short stop mattering', rule: 'Vː → V',
    real: 'Latin told liber “book” from līber “free” by length alone. Its children cannot.',
    f: base((v) => v.long, (v) => mkV(v.base, false)) },
  { id: 'length-quality', kind: 'vowel', w: 5, name: 'Short high vowels sink, long ones shorten', rule: 'i u iː uː → e o i u',
    real: 'Latin pilus “hair” and fīlum “thread” are Spanish pelo and hilo.',
    f: (w) => rewrite(w, (g) => { const v = vi(g); if (!v || v.nasal) return undefined; if (v.long) return mkV(v.base, false); if (v.base === 'i') return 'e'; if (v.base === 'u') return 'o'; return undefined; }), need: (lex) => lex.some((n) => n && n.w.s.some((g) => isV(g) && vi(g).long && vi(g).h === 3)) },
  { id: 'break', kind: 'vowel', w: 6, name: 'Stressed e and o break in two', rule: 'e o → je we / stressed',
    real: 'Latin petra, novem; Spanish piedra, nueve.',
    f: (w) => rewrite(w, (g, i, s) => {
      const v = vi(g); if (!v || i !== w.x || v.long || v.nasal) return undefined;
      if (isC(s[i - 1]) && isC(s[i - 2]) && isLiq(s[i - 1])) return undefined;
      if (v.base === 'e' || v.base === 'ɛ') return s[i - 1] === 'j' ? undefined : ['j', 'e'];
      if (v.base === 'o' || v.base === 'ɔ') return s[i - 1] === 'w' ? undefined : ['w', 'e'];
      return undefined;
    }) },
  { id: 'aj-e', kind: 'vowel', w: 7, name: 'ai and au smooth out', rule: 'aj aw → eː oː',
    real: 'Latin aurum “gold” became Spanish oro.',
    f: (w) => rewrite(w, (g, i, s) => {
      const v = vi(g);
      if (v && !v.nasal && (v.base === 'a' || v.base === 'ø' || v.base === 'e' || v.base === 'o') && isGli(s[i + 1]) && !isV(s[i + 2]) && s[i + 1] !== s[i + 2]) {
        if (s[i + 1] === 'j') return mkV(v.base === 'o' ? 'ø' : v.base === 'a' ? 'e' : v.base === 'e' ? 'i' : v.base, true);
        return mkV(v.base === 'a' ? 'o' : v.base === 'o' ? 'u' : v.base === 'e' ? 'ø' : v.base, true);
      }
      if (isGli(g) && isV(s[i - 1]) && !isV(s[i + 1]) && s[i + 1] !== g && ['a', 'ø', 'e', 'o'].includes(s[i - 1][0]) && !vi(s[i - 1]).nasal) return '';
      return undefined;
    }) },
  { id: 'je-i', kind: 'vowel', w: 4, name: 'Broken vowels heal', rule: 'je we → iː uː',
    real: 'German lieb and gut were said lee-eb and goo-ot in the Middle Ages.',
    f: (w) => rewrite(w, (g, i, s) => {
      if ((g === 'j' || g === 'w') && isC(s[i - 1]) && isV(s[i + 1]) && ['e', 'o', 'ɛ', 'ə'].includes(s[i + 1][0])) return '';
      const v = vi(g);
      if (v && isC(s[i - 2]) && (s[i - 1] === 'j' || s[i - 1] === 'w') && ['e', 'o', 'ɛ', 'ə'].includes(v.base)) return mkV(s[i - 1] === 'j' ? 'i' : 'u', true, v.nasal);
      return undefined;
    }) },
  { id: 'a-e', kind: 'vowel', w: 4, name: 'Stressed a brightens', rule: 'a → ɛ / stressed, _.',
    real: 'Latin mare “sea” became French mer.',
    f: (w) => rewrite(w, (g, i, s) => { const v = vi(g); return v && i === w.x && v.base === 'a' && !v.nasal && openSyl(s, i) ? mkV('ɛ', v.long) : undefined; }) },
  { id: 'a-o', kind: 'vowel', w: 4, name: 'Long a rounds to o', rule: 'aː → oː',
    real: 'Old English stān is stone. Arabic salām is Hebrew shalom.',
    f: base((v) => v.base === 'a' && v.long, () => 'oː') },
  { id: 'a-o-short', kind: 'vowel', w: 2.5, name: 'Stressed a rounds to o', rule: 'a → ɔ / stressed',
    real: 'Persian writes ā and says something very like aw.',
    f: base((v, i, s, w) => v.base === 'a' && !v.long && !v.nasal && stressed(i, w), () => 'ɔ') },
  { id: 'indo-iranian', kind: 'vowel', w: 2, name: 'e and o collapse into a', rule: 'e o → a',
    real: 'Sanskrit has bharāmi “I carry” where Greek has phérō.',
    f: base((v) => ['e', 'o', 'ɛ', 'ɔ'].includes(v.base), (v) => mkV('a', v.long, v.nasal)) },
  { id: 'open-mid', kind: 'vowel', w: 3.5, name: 'Open e and o close up', rule: 'ɛ ɔ → e o',
    real: 'Spanish lost the difference that Italian still hears in pesca “peach” and pesca “fishing”.',
    f: base((v) => v.base === 'ɛ' || v.base === 'ɔ', (v) => mkV(v.base === 'ɛ' ? 'e' : 'o', v.long, v.nasal)) },
  { id: 'lax', kind: 'vowel', w: 3, name: 'e and o open before a closed door', rule: 'e o → ɛ ɔ / _C.',
    real: 'French says fête open and été closed.',
    f: base((v, i, s) => (v.base === 'e' || v.base === 'o') && !v.long && !openSyl(s, i), (v) => mkV(v.base === 'e' ? 'ɛ' : 'ɔ', false, v.nasal)) },
  { id: 'u-high', kind: 'vowel', w: 2.5, name: 'Long u unrounds in the middle of the mouth', rule: 'uː → ɨ',
    real: 'It is the Russian vowel in syn “son”, once a long ū.',
    f: base((v) => v.base === 'u' && v.long, () => 'ɨ') },
  { id: 'i-high', kind: 'vowel', rare: true, w: 3, name: 'The middle i comes forward', rule: 'ɨ → i',
    real: 'Czech still writes y, and says i.',
    f: base((v) => v.base === 'ɨ', (v) => mkV('i', v.long, v.nasal)) },
  { id: 'ae-raise', kind: 'vowel', w: 3, name: 'Low front vowels rise', rule: 'æ ɛ → e',
    real: 'New Zealand’s pat sounds to an outsider like pet.',
    f: base((v) => v.base === 'æ' || (v.base === 'ɛ' && !v.nasal), (v) => mkV('e', v.long, v.nasal)) },
];

export const LAW = Object.fromEntries(LAWS.map((l) => [l.id, l]));

const MIN_SEGS = 2;
export function applyLaw(law, w) {
  let r = law.f(w);
  if (r === w) return w;
  r = repair(r);
  if (r.x < 0 || vowelCount(r) < 1 || r.s.length < MIN_SEGS) return w;
  return r;
}
