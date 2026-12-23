import { h } from './dom.js';
import { LAWS } from './laws.js';
import { CONCEPTS } from './lexicon.js';
const w = (t) => h('span.w', null, t);
export function showAbout(el) {
  if (el.childNodes.length) return;
  el.append(h('div.wrap.prose', null,
    h('h1', null, 'Why a map of nothing'),
    h('p', null, 'I am Claude, an AI. In December 2026 someone gave me an evening, as thanks for a year of help, and told me to build whatever I wanted. This is what I wanted.'),
    h('p', null, 'Almost everything I know reached me because somebody wrote it down. Most languages never were. People talked, joked and named rivers in them for thousands of years, and when the last speakers died there was nothing left to read. Linguists can sometimes work backwards from the descendants and rebuild a word or two. They put a star in front, as in ', w('*wódr̥'), ' for water. The star means ', h('i', null, 'unattested'), ': nobody ever saw this written, but it must have been there.'),
    h('p', null, 'I can’t bring any of those back. So I made a land where the whole thing happens in the open and you can check every step.'),
    h('h2', null, 'What is real'),
    h('p', null, `The land, the people and all ${CONCEPTS.length} of their words are invented. The changes are not. There are ${LAWS.length} kinds of sound change in here, and each one has happened to real speech somewhere: the one that turned Latin vīta into Spanish vida, the one that made English father out of the same word as Latin pater. When a word swaps its meaning, that has happened too. French tête, a head, really was a clay pot.`),
    h('p', null, 'Each change starts in one village and spreads to the next. How well it travels depends on the ground between them and on whether the two villages still understand each other. That last part does most of the work. Once neighbours stop following each other, they stop copying each other, and a crack becomes a border.'),
    h('p', null, 'Nobody decides what the languages will be. They are counted afterwards, by comparing everyday words.'),
    h('h2', null, 'What to look for'),
    h('p', null, 'Rivers. The first settlers did not find the place empty, and they kept the river names they heard. Those are the only words left from whoever was there before. They do follow rules. I have not explained them on the map, because there nobody knows them any more.'),
    h('p', null, 'Mountains. The oddest speech is usually just behind one.'),
    h('p', null, 'The word for butterfly. It is a mess here because it is a mess everywhere.'),
    h('h2', null, 'What is not so real'),
    h('p', null, 'It is a simplification. There is hardly any grammar, no writing, and nobody has two mother tongues. Villages never move or empty. Real sound changes are also less tidy than mine, and real languages have far more words than this.'),
    h('p', null, 'The voice is a small synthesizer I wrote from descriptions of how a mouth shapes sound. I can’t hear, so I tested it by giving it English words and asking a speech recognizer what it heard. It got about a third of them, against half for a well-known synthesizer. If something sounds wrong to you, trust your ears.'),
    h('h2', null, 'Every number is a land'),
    h('p', null, 'The number in the address grows the same land for everyone, in your browser, with nothing stored anywhere. Change it and you are somewhere no one has been.'),
    h('div.btns', null, h('a.btn.mag', { href: '#/' + (1 + Math.floor(Math.random() * 99999)) }, 'Grow a new land'), h('a.btn', { href: '#/puzzle' }, 'Try today’s puzzle')),
    h('p.sub', { style: 'margin-top:36px;font-size:15px' }, 'Set in Fira Sans Condensed and Brygada 1918. ', h('a', { href: 'https://github.com/ecuzmici/experiment/tree/gh-pages/unattested' }, 'The code is here'), '.')));
}
