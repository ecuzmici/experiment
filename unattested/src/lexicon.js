// What people talk about, and how one word comes to stand in for another.
// [id, gloss, class, turnover]  class: n noun, b body, v verb, a adjective, q number, t time, k kin
export const CONCEPTS = [
  ['water', 'water', 'n', 0.4], ['fire', 'fire', 'n', 0.5], ['stone', 'stone', 'n', 0.6], ['earth', 'earth', 'n', 0.7],
  ['sun', 'sun', 'n', 0.6], ['moon', 'moon', 'n', 0.8], ['star', 'star', 'n', 0.5], ['sky', 'sky', 'n', 0.9],
  ['cloud', 'cloud', 'n', 1], ['rain', 'rain', 'n', 0.9], ['wind', 'wind', 'n', 0.6], ['snow', 'snow', 'n', 0.6],
  ['river', 'river', 'n', 0.8], ['spring', 'spring', 'n', 1], ['sea', 'sea', 'n', 0.9], ['shore', 'shore', 'n', 1],
  ['mountain', 'mountain', 'n', 0.8], ['hill', 'hill', 'n', 1], ['valley', 'valley', 'n', 1], ['forest', 'forest', 'n', 1],
  ['tree', 'tree', 'n', 0.6], ['leaf', 'leaf', 'n', 0.6], ['root', 'root', 'n', 0.7], ['seed', 'seed', 'n', 0.8],
  ['grass', 'grass', 'n', 0.9], ['field', 'field', 'n', 1], ['road', 'road', 'n', 1], ['ford', 'ford', 'n', 0.8],
  ['town', 'town', 'n', 0.8], ['house', 'house', 'n', 0.9], ['door', 'door', 'n', 0.6], ['window', 'window', 'n', 1.3],
  ['hearth', 'hearth', 'n', 1], ['pot', 'pot', 'n', 1.2], ['knife', 'knife', 'n', 1.1], ['boat', 'boat', 'n', 1.1],
  ['salt', 'salt', 'n', 0.4], ['bread', 'bread', 'n', 0.9], ['honey', 'honey', 'n', 0.6], ['egg', 'egg', 'n', 0.6], ['milk', 'milk', 'n', 0.7],
  ['fish', 'fish', 'n', 0.6], ['bird', 'bird', 'n', 0.9], ['dog', 'dog', 'n', 0.7], ['horse', 'horse', 'n', 0.9], ['cow', 'cow', 'n', 0.7],
  ['sheep', 'sheep', 'n', 0.8], ['bear', 'bear', 'n', 1.2], ['wolf', 'wolf', 'n', 0.6], ['snake', 'snake', 'n', 1], ['worm', 'worm', 'n', 0.7],
  ['butterfly', 'butterfly', 'n', 3.2],
  ['mother', 'mother', 'k', 0.2], ['father', 'father', 'k', 0.3], ['child', 'child', 'k', 1.2], ['friend', 'friend', 'k', 1],
  ['people', 'people', 'k', 0.6], ['name', 'name', 'n', 0.2], ['word', 'word', 'n', 1], ['story', 'story', 'n', 1.1],
  ['tongue', 'tongue', 'b', 0.4], ['speech', 'speech', 'n', 0.9], ['gathering', 'gathering', 'n', 1], ['song', 'song', 'n', 0.9],
  ['head', 'head', 'b', 1.1], ['eye', 'eye', 'b', 0.3], ['ear', 'ear', 'b', 0.5], ['nose', 'nose', 'b', 0.4], ['mouth', 'mouth', 'b', 1.1],
  ['cheek', 'cheek', 'b', 1], ['tooth', 'tooth', 'b', 0.3], ['hair', 'hair', 'b', 1], ['hand', 'hand', 'b', 0.4], ['foot', 'foot', 'b', 0.4],
  ['knee', 'knee', 'b', 0.4], ['heart', 'heart', 'b', 0.4], ['bone', 'bone', 'b', 0.6], ['blood', 'blood', 'b', 0.7], ['tear', 'tear', 'b', 0.8],
  ['one', 'one', 'q', 0.05], ['two', 'two', 'q', 0.02], ['three', 'three', 'q', 0.02], ['four', 'four', 'q', 0.05], ['five', 'five', 'q', 0.12],
  ['old', 'old', 'a', 0.7], ['new', 'new', 'a', 0.3], ['white', 'white', 'a', 0.8], ['black', 'black', 'a', 0.8], ['red', 'red', 'a', 0.7],
  ['brown', 'brown', 'a', 1], ['green', 'green', 'a', 0.8], ['long', 'long', 'a', 0.6], ['small', 'small', 'a', 1.1], ['good', 'good', 'a', 0.9],
  ['sweet', 'sweet', 'a', 0.7], ['cold', 'cold', 'a', 0.7], ['bright', 'bright', 'a', 0.9],
  ['night', 'night', 't', 0.2], ['day', 'day', 't', 0.5], ['winter', 'winter', 't', 0.6], ['summer', 'summer', 't', 0.6], ['year', 'year', 't', 0.6],
  ['eat', 'eat', 'v', 0.8], ['drink', 'drink', 'v', 0.5], ['chew', 'chew', 'v', 1], ['see', 'see', 'v', 0.6], ['hear', 'hear', 'v', 0.5],
  ['speak', 'speak', 'v', 1.1], ['give', 'give', 'v', 0.4], ['remember', 'remember', 'v', 0.9], ['sleep', 'sleep', 'v', 0.5],
  ['die', 'die', 'v', 0.7], ['carry', 'carry', 'v', 0.6], ['grow', 'grow', 'v', 0.7], ['come', 'come', 'v', 0.5],
].map(([id, gloss, cls, turn], i) => ({ id, gloss, cls, turn, i, label: id === 'spring' ? 'spring (water)' : gloss }));
export const CI = Object.fromEntries(CONCEPTS.map((c) => [c.id, c.i]));
export const NC = CONCEPTS.length;

// One word taking over another's meaning. All of these have happened.
export const SHIFTS = [
  ['head', 'pot', 'Latin testa was a clay pot. French tête is a head.'],
  ['fire', 'hearth', 'Latin focus was the hearth. French feu is fire.'],
  ['house', 'hearth', 'Latin aedēs “house” began as the place where the fire burned.'],
  ['bear', 'brown', 'English bear is usually explained as “the brown one”. It was safer not to say the animal’s real name.'],
  ['moon', 'bright', 'Latin lūna means, at bottom, “the shining one”.'],
  ['eat', 'chew', 'Latin mandūcāre was to chew. French manger is to eat.'],
  ['mouth', 'cheek', 'Latin bucca was a cheek. French bouche is a mouth.'],
  ['day', 'sky', 'Latin diēs “day” grew from an older word for the bright sky.'],
  ['sky', 'cloud', 'Old Norse ský was a cloud. English took it and looked further up.'],
  ['year', 'winter', 'Old English counted a person’s age in winters.'],
  ['year', 'summer', 'Russian counts years in summers: pyat’ let, “five summers”.'],
  ['forest', 'mountain', 'Slavic gora is a mountain in Russian and a forest in Bulgarian.'],
  ['speech', 'tongue', 'Latin lingua was both, and so is English mother tongue.'],
  ['word', 'gathering', 'Romanian cuvânt “word” comes from Latin conventum, a coming together.'],
  ['speak', 'story', 'French parler grew out of Latin parabola, a parable.'],
  ['remember', 'heart', 'Latin recordārī “remember” has cor, “heart”, inside it. English still learns by heart.'],
  ['door', 'mouth', 'Latin ōstium “door” is built on ōs, “mouth”.'],
  ['river', 'shore', 'Latin rīpa was the bank. French rivière is the water.'],
  ['sea', 'salt', 'Greek háls is salt, and in Homer also the sea.'],
  ['boat', 'pot', 'English vessel still means both.'],
  ['snake', 'worm', 'An Old English wyrm could be a serpent or a dragon.'],
  ['red', 'worm', 'Ukrainian chervonyi “red” comes from the worm that gave the dye. So does vermilion.'],
  ['blood', 'red', 'Sanskrit rudhira is both “red” and “blood”.'],
  ['winter', 'snow', 'Greek kheimṓn “winter” and khiṓn “snow” share one root.'],
  ['five', 'hand', 'Across the Pacific, lima is “five”, and in many of the same languages “hand”.'],
  ['die', 'sleep', 'English cemetery is Greek for a sleeping place.'],
  ['spring', 'eye', 'Arabic ʿayn is an eye, and a spring in the desert.'],
  ['green', 'grow', 'English green, grow and grass are one family.'],
  ['friend', 'bread', 'A companion is someone you share bread with; Latin pānis is inside the word.'],
];

// Two words worn into one.
export const COMPOUNDS = [
  ['rain', 'sky', 'water', null],
  ['tear', 'eye', 'water', 'Malay air mata “tears” is “water of the eye”.'],
  ['sun', 'eye', 'day', 'Malay matahari “sun” is “eye of the day”.'],
  ['window', 'wind', 'eye', 'English window is Old Norse vindauga, “wind eye”.'],
  ['bear', 'honey', 'eat', 'Russian medved’ “bear” is “honey-eater”.'],
  ['hearth', 'fire', 'stone', null],
  ['shore', 'sea', 'mouth', null],
  ['spring', 'earth', 'eye', null],
  ['snake', 'long', 'worm', null],
  ['butterfly', 'day', 'bird', null],
  ['cloud', 'rain', 'mother', null],
  ['honey', 'sweet', 'water', null],
  ['forest', 'tree', 'people', null],
  ['root', 'tree', 'foot', null],
  ['leaf', 'tree', 'ear', null],
  ['star', 'night', 'eye', null],
  ['pot', 'fire', 'hand', null],
  ['story', 'long', 'word', null],
  ['hair', 'head', 'grass', null],
  ['cheek', 'mouth', 'hill', null],
  ['sheep', 'white', 'cow', null],
  ['child', 'new', 'people', null],
  ['knife', 'stone', 'tooth', null],
  ['bird', 'sky', 'child', null],
];
export const DIM_REAL = 'French did this to soleil “sun” and oreille “ear”: worn-down Latin sōl and auris, rebuilt with “little”.';
export const COIN_REAL = {
  butterfly: 'Hardly any two languages in Europe agree on butterfly: papillon, mariposa, farfalla, Schmetterling, fluture.',
  dog: 'Nobody knows where English dog came from. It turns up late and pushes hound aside.',
};
// things people tend to borrow along with their names
export const CULTURAL = ['salt', 'bread', 'pot', 'knife', 'boat', 'horse', 'window', 'road', 'town', 'song', 'story', 'honey', 'field', 'sheep', 'fish', 'sea', 'shore', 'butterfly', 'green', 'word'];

// words that describe a place, for naming settlements
export const NAME_MODS = ['old', 'new', 'white', 'black', 'red', 'long', 'small', 'good', 'sweet', 'cold', 'bright', 'green', 'three', 'two', 'wolf', 'bear', 'horse', 'bird', 'snake', 'fish', 'salt', 'honey', 'moon', 'sun', 'wind', 'snow', 'mother', 'father', 'butterfly', 'bread'];
