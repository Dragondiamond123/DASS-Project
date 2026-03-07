const hindiMatras = [
  { id: 'aa', symbol: 'ा', name: 'aa matra', vowel: 'आ' },
  { id: 'i',  symbol: 'ि', name: 'chhoti i matra', vowel: 'इ' },
  { id: 'ii', symbol: 'ी', name: 'badi ee matra', vowel: 'ई' },
  { id: 'u',  symbol: 'ु', name: 'chhota u matra', vowel: 'उ' },
  { id: 'uu', symbol: 'ू', name: 'bada oo matra', vowel: 'ऊ' },
  { id: 'e',  symbol: 'े', name: 'e matra', vowel: 'ए' },
  { id: 'ai', symbol: 'ै', name: 'ai matra', vowel: 'ऐ' },
  { id: 'o',  symbol: 'ो', name: 'o matra', vowel: 'ओ' },
  { id: 'au', symbol: 'ौ', name: 'au matra', vowel: 'औ' },
];

const hindiConsonants = [
  { id: 'ka', symbol: 'क', name: 'ka' },
  { id: 'kha', symbol: 'ख', name: 'kha' },
  { id: 'ga', symbol: 'ग', name: 'ga' },
  { id: 'gha', symbol: 'घ', name: 'gha' },
  { id: 'cha', symbol: 'च', name: 'cha' },
  { id: 'ja', symbol: 'ज', name: 'ja' },
  { id: 'ta1', symbol: 'ट', name: 'Ta' },
  { id: 'da1', symbol: 'ड', name: 'Da' },
  { id: 'ta2', symbol: 'त', name: 'ta' },
  { id: 'da2', symbol: 'द', name: 'da' },
  { id: 'na', symbol: 'न', name: 'na' },
  { id: 'pa', symbol: 'प', name: 'pa' },
  { id: 'pha', symbol: 'फ', name: 'pha' },
  { id: 'ba', symbol: 'ब', name: 'ba' },
  { id: 'ma', symbol: 'म', name: 'ma' },
  { id: 'ya', symbol: 'य', name: 'ya' },
  { id: 'ra', symbol: 'र', name: 'ra' },
  { id: 'la', symbol: 'ल', name: 'la' },
  { id: 'va', symbol: 'व', name: 'va' },
  { id: 'sha', symbol: 'श', name: 'sha' },
  { id: 'sa', symbol: 'स', name: 'sa' },
  { id: 'ha', symbol: 'ह', name: 'ha' },
  { id: 'tha', symbol: 'थ', name: 'tha' },
  { id: 'dha', symbol: 'ध', name: 'dha' },
  { id: 'bha', symbol: 'भ', name: 'bha' },
];

const hindiSyllables = {};
hindiConsonants.forEach(c => {
  hindiSyllables[c.id] = {};
  hindiMatras.forEach(m => {
    hindiSyllables[c.id][m.id] = c.symbol + m.symbol;
  });
});

const hindiWords = [
  { parts: ['क', 'ल'],   combined: 'कल',   meaning: 'yesterday', emoji: '📅' },
  { parts: ['म', 'न'],   combined: 'मन',   meaning: 'mind',      emoji: '🧠' },
  { parts: ['प', 'ल'],   combined: 'पल',   meaning: 'moment',    emoji: '⏳' },
  { parts: ['ग', 'म'],   combined: 'गम',   meaning: 'sorrow',    emoji: '😢' },
  { parts: ['न', 'ल'],   combined: 'नल',   meaning: 'tap',       emoji: '🚰' },
  { parts: ['दि', 'न'],  combined: 'दिन',  meaning: 'day',       emoji: '🌤️' },
  { parts: ['क', 'मल'],  combined: 'कमल',  meaning: 'lotus',     emoji: '🪷' },
  { parts: ['ना', 'म'],  combined: 'नाम',  meaning: 'name',      emoji: '📛' },
  { parts: ['जा', 'म'],  combined: 'जाम',  meaning: 'jam',       emoji: '🍓' },
  { parts: ['चा', 'य'],  combined: 'चाय',  meaning: 'tea',       emoji: '🍵' },
  { parts: ['बा', 'ल'],  combined: 'बाल',  meaning: 'hair',      emoji: '💇' },
  { parts: ['गा', 'ना'], combined: 'गाना', meaning: 'song',      emoji: '🎵' },
  { parts: ['मा', 'ला'], combined: 'माला', meaning: 'garland',   emoji: '📿' },
  { parts: ['ना', 'ना'], combined: 'नाना', meaning: 'maternal grandpa', emoji: '👴' },
  { parts: ['दा', 'दा'], combined: 'दादा', meaning: 'paternal grandpa', emoji: '👨‍🦳' },
  { parts: ['का', 'ला'], combined: 'काला', meaning: 'black',     emoji: '⚫' },
  { parts: ['रा', 'म'],  combined: 'राम',  meaning: 'Ram',       emoji: '🙏' },
  { parts: ['ता', 'रा'], combined: 'तारा', meaning: 'star',      emoji: '⭐' },
  { parts: ['मे', 'ला'], combined: 'मेला', meaning: 'fair/fest', emoji: '🎡' },
  { parts: ['खे', 'ल'],  combined: 'खेल',  meaning: 'game',      emoji: '🎮' },
  { parts: ['ज', 'ल'],   combined: 'जल',   meaning: 'water',     emoji: '💦' },
  { parts: ['फ', 'ल'],   combined: 'फल',   meaning: 'fruit',     emoji: '🍑' },
  { parts: ['र', 'थ'],   combined: 'रथ',   meaning: 'chariot',   emoji: '🛕' },
  { parts: ['व', 'न'],   combined: 'वन',   meaning: 'forest',    emoji: '🌲' },
];

const hindiVocabWords = [
  { combined: 'आम',     meaning: 'mango',    emoji: '🥭', category: 'nature' },
  { combined: 'पानी',   meaning: 'water',    emoji: '💧', category: 'nature' },
  { combined: 'फूल',    meaning: 'flower',   emoji: '🌸', category: 'nature' },
  { combined: 'नदी',    meaning: 'river',    emoji: '🏞️', category: 'nature' },
  { combined: 'रात',    meaning: 'night',    emoji: '🌙', category: 'nature' },
  { combined: 'धूप',    meaning: 'sunshine', emoji: '☀️', category: 'nature' },
  { combined: 'बिल्ली', meaning: 'cat',      emoji: '🐱', category: 'animal' },
  { combined: 'कुत्ता', meaning: 'dog',      emoji: '🐶', category: 'animal' },
  { combined: 'मछली',   meaning: 'fish',     emoji: '🐟', category: 'animal' },
  { combined: 'गाय',    meaning: 'cow',      emoji: '🐄', category: 'animal' },
  { combined: 'शेर',    meaning: 'lion',     emoji: '🦁', category: 'animal' },
  { combined: 'हाथी',   meaning: 'elephant', emoji: '🐘', category: 'animal' },
  { combined: 'माँ',    meaning: 'mother',   emoji: '👩', category: 'family' },
  { combined: 'बाबा',   meaning: 'father',   emoji: '👨', category: 'family' },
  { combined: 'भाई',    meaning: 'brother',  emoji: '👦', category: 'family' },
  { combined: 'बहन',    meaning: 'sister',   emoji: '👧', category: 'family' },
  { combined: 'रोटी',   meaning: 'bread',    emoji: '🫓', category: 'food' },
  { combined: 'दूध',    meaning: 'milk',     emoji: '🥛', category: 'food' },
  { combined: 'सेब',    meaning: 'apple',    emoji: '🍎', category: 'food' },
  { combined: 'केला',   meaning: 'banana',   emoji: '🍌', category: 'food' },
  { combined: 'हाथ',    meaning: 'hand',     emoji: '🤚', category: 'body' },
  { combined: 'नाक',    meaning: 'nose',     emoji: '👃', category: 'body' },
  { combined: 'आँख',    meaning: 'eye',      emoji: '👁️', category: 'body' },
  { combined: 'घर',     meaning: 'home',     emoji: '🏠', category: 'object' },
  { combined: 'किताब',  meaning: 'book',     emoji: '📚', category: 'object' },
  { combined: 'कलम',    meaning: 'pen',      emoji: '✏️', category: 'object' },
  { combined: 'थाली',   meaning: 'plate',    emoji: '🍽️', category: 'object' },
];

// Level 5 - Fruits & Animals (simple picture words)
const hindiWordsL5 = [
  { combined: 'सेब',    meaning: 'apple',    emoji: '🍎', category: 'fruit' },
  { combined: 'केला',   meaning: 'banana',   emoji: '🍌', category: 'fruit' },
  { combined: 'आम',     meaning: 'mango',    emoji: '🥭', category: 'fruit' },
  { combined: 'अंगूर',  meaning: 'grapes',   emoji: '🍇', category: 'fruit' },
  { combined: 'संतरा',  meaning: 'orange',   emoji: '🍊', category: 'fruit' },
  { combined: 'कुत्ता', meaning: 'dog',      emoji: '🐶', category: 'animal' },
  { combined: 'बिल्ली', meaning: 'cat',      emoji: '🐱', category: 'animal' },
  { combined: 'गाय',    meaning: 'cow',      emoji: '🐄', category: 'animal' },
  { combined: 'शेर',    meaning: 'lion',     emoji: '🦁', category: 'animal' },
  { combined: 'हाथी',   meaning: 'elephant', emoji: '🐘', category: 'animal' },
];

// Level 6 - Nature & Body (word hunt)
const hindiWordsL6 = [
  { combined: 'फूल',    meaning: 'flower',   emoji: '🌸', category: 'nature' },
  { combined: 'पानी',   meaning: 'water',    emoji: '💧', category: 'nature' },
  { combined: 'नदी',    meaning: 'river',    emoji: '🏞️', category: 'nature' },
  { combined: 'रात',    meaning: 'night',    emoji: '🌙', category: 'nature' },
  { combined: 'धूप',    meaning: 'sunshine', emoji: '☀️', category: 'nature' },
  { combined: 'हाथ',    meaning: 'hand',     emoji: '🤚', category: 'body' },
  { combined: 'नाक',    meaning: 'nose',     emoji: '👃', category: 'body' },
  { combined: 'आँख',    meaning: 'eye',      emoji: '👁️', category: 'body' },
  { combined: 'मछली',   meaning: 'fish',     emoji: '🐟', category: 'nature' },
  { combined: 'तारा',   meaning: 'star',     emoji: '⭐', category: 'nature' },
];

// Level 7 - Family, Food & Objects (meaning match)
const hindiWordsL7 = [
  { combined: 'घर',     meaning: 'home',     emoji: '🏠', category: 'object' },
  { combined: 'किताब',  meaning: 'book',     emoji: '📚', category: 'object' },
  { combined: 'कलम',    meaning: 'pen',      emoji: '✏️', category: 'object' },
  { combined: 'रोटी',   meaning: 'bread',    emoji: '🫓', category: 'food' },
  { combined: 'दूध',    meaning: 'milk',     emoji: '🥛', category: 'food' },
  { combined: 'माँ',    meaning: 'mother',   emoji: '👩', category: 'family' },
  { combined: 'भाई',    meaning: 'brother',  emoji: '👦', category: 'family' },
  { combined: 'बहन',    meaning: 'sister',   emoji: '👧', category: 'family' },
  { combined: 'चाय',    meaning: 'tea',      emoji: '🍵', category: 'food' },
  { combined: 'थाली',   meaning: 'plate',    emoji: '🍽️', category: 'object' },
];

export {
  hindiMatras,
  hindiConsonants,
  hindiSyllables,
  hindiWords,
  hindiVocabWords,
  hindiWordsL5,
  hindiWordsL6,
  hindiWordsL7,
};
