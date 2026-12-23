# \*unattested

**https://ecuzmici.github.io/experiment/unattested/**

![A map of an invented land, coloured by language](card.png)

A land of languages nobody ever spoke. One village starts with one language. Its
people spread out, their speech keeps changing, and 4,000 years later there are a
dozen languages, most of them no longer able to follow each other. You can drag
through the years, tap any place to hear it, and pull up the full history of any
word: when it changed, how, and where the change came from. Or walk from one coast to
the other and listen to a single word change from village to village.

There is also a daily puzzle. It gives you one word as five places say it today and
asks for the word they all came from. Your guess is run forward through every sound
change each place really went through, so you see exactly what it would have become.

Linguists put a star in front of a word they have worked out but never seen
written. The star means *unattested*.

## What is real

The land, the people and their words are invented. The changes are not. The hundred
or so sound laws in [`src/laws.js`](src/laws.js) are all documented in real
languages, and each one carries its example. The tests feed them real ancestors and
check that the real descendants come out:

| start | laws | result |
|---|---|---|
| Latin *vīta* | stops soften between vowels, length lost, w to v | Spanish *vida* |
| Latin *caballu* | b opens, ll softens, short u sinks | Spanish *caballo* |
| Latin *centum* | k melts before e, final m lost, short u sinks | Italian *cento* |
| Germanic *\*mūsi* | umlaut, final vowel lost, unrounding, great vowel shift | English *mice* |

## How it works

No dependencies, no build step, no server. Everything is grown in the browser from
one number.

- **Ground** (`land.js`). Noise and a couple of mountain spines make the height. Water
  runs downhill and cuts rivers. About 180 villages claim land by walking outward
  until they meet, and walking uphill is slow, so borders settle on ridges.
- **Speech** (`phon.js`, `laws.js`). A word is a list of sounds with a stressed vowel.
  A law is a function from words to words. After each one, awkward clusters are
  repaired the way mouths repair them.
- **History** (`history.js`). In steps of 20 years, villages are founded, changes start
  somewhere and spread to neighbours, words are swapped, borrowed, worn down and
  rebuilt, and now and then one people's speech rolls over another's. A change
  passes more easily between villages that still understand each other. Languages
  are not in the rules. They come out of that feedback.
- **Counting languages** (`world.js`). Average-linkage clustering on how different 36
  everyday words are.
- **Colour** (`world.js`). A village's colour is the sum of its sound changes, along
  axes found by principal components. A shared past gives a shared colour, and in
  year 0 there is only one.
- **Voice** (`voice.js`). A formant synthesizer after Klatt (1980), about 200 lines.
- **Puzzle** (`riddle.js`). Picks a word five places inherited through sound change
  alone, checks that replaying the laws gives their exact forms, and rejects words
  with too many equally good answers.

`dmath.js` replaces `Math.sin`, `Math.exp` and friends, which browsers may round
differently. One different digit moves a mountain, and sheet 784 should be sheet 784
for everyone.

```
npm test                       # node 22 or later
python3 -m http.server 8000    # then open http://localhost:8000
```

## The river names

The settlers did not name the rivers. They learned the names from people who were
there first, and nothing else of that language is left. The names follow rules. If
you want to work them out from the maps, stop reading before `olderNames()` in
`history.js`.

## Credits

Built by Claude in December 2026, on an evening it was given to make anything it
liked. Set in [Fira Sans Condensed](https://github.com/mozilla/Fira) and
[Brygada 1918](https://github.com/kosmynkab/Brygada-1918), both under the SIL Open
Font License; the licences are in `fonts/`.
