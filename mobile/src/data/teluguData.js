const teluguMatras = [
  { id: 'aa', symbol: 'ా',  name: 'aa gunintam', vowel: 'ఆ' },
  { id: 'i',  symbol: 'ి',  name: 'i gunintam',  vowel: 'ఇ' },
  { id: 'ii', symbol: 'ీ',  name: 'ee gunintam', vowel: 'ఈ' },
  { id: 'u',  symbol: 'ు',  name: 'u gunintam',  vowel: 'ఉ' },
  { id: 'uu', symbol: 'ూ',  name: 'oo gunintam', vowel: 'ఊ' },
  { id: 'e',  symbol: 'ె',  name: 'e gunintam',  vowel: 'ఎ' },
  { id: 'ee', symbol: 'ే',  name: 'ee gunintam', vowel: 'ఏ' },
  { id: 'ai', symbol: 'ై',  name: 'ai gunintam', vowel: 'ఐ' },
  { id: 'o',  symbol: 'ొ',  name: 'o gunintam',  vowel: 'ఒ' },
  { id: 'oo', symbol: 'ో',  name: 'oo gunintam', vowel: 'ఓ' },
  { id: 'au', symbol: 'ౌ',  name: 'au gunintam', vowel: 'ఔ' },
];

const teluguConsonants = [
  { id: 'ka',  symbol: 'క', name: 'ka' },
  { id: 'kha', symbol: 'ఖ', name: 'kha' },
  { id: 'ga',  symbol: 'గ', name: 'ga' },
  { id: 'gha', symbol: 'ఘ', name: 'gha' },
  { id: 'cha', symbol: 'చ', name: 'cha' },
  { id: 'ja',  symbol: 'జ', name: 'ja' },
  { id: 'ta1', symbol: 'ట', name: 'Ta' },
  { id: 'da1', symbol: 'డ', name: 'Da' },
  { id: 'ta2', symbol: 'త', name: 'ta' },
  { id: 'da2', symbol: 'ద', name: 'da' },
  { id: 'na',  symbol: 'న', name: 'na' },
  { id: 'pa',  symbol: 'ప', name: 'pa' },
  { id: 'pha', symbol: 'ఫ', name: 'pha' },
  { id: 'ba',  symbol: 'బ', name: 'ba' },
  { id: 'ma',  symbol: 'మ', name: 'ma' },
  { id: 'ya',  symbol: 'య', name: 'ya' },
  { id: 'ra',  symbol: 'ర', name: 'ra' },
  { id: 'la',  symbol: 'ల', name: 'la' },
  { id: 'va',  symbol: 'వ', name: 'va' },
  { id: 'sha', symbol: 'శ', name: 'sha' },
  { id: 'sa',  symbol: 'స', name: 'sa' },
  { id: 'ha',  symbol: 'హ', name: 'ha' },
];

const teluguSyllables = {};
teluguConsonants.forEach(c => {
  teluguSyllables[c.id] = {};
  teluguMatras.forEach(m => {
    teluguSyllables[c.id][m.id] = c.symbol + m.symbol;
  });
});

const teluguWords = [
  { parts: ['అమ్మ'],    combined: 'అమ్మ',    meaning: 'mother',   emoji: '👩' },
  { parts: ['నాన్న'],   combined: 'నాన్న',   meaning: 'father',   emoji: '👨' },
  { parts: ['అన్న'],    combined: 'అన్న',    meaning: 'brother',  emoji: '👦' },
  { parts: ['అక్క'],    combined: 'అక్క',    meaning: 'sister',   emoji: '👧' },
  { parts: ['పాల'],     combined: 'పాల',     meaning: 'milk',     emoji: '🥛' },
  { parts: ['నీళ్ళు'],  combined: 'నీళ్ళు',  meaning: 'water',    emoji: '💧' },
  { parts: ['అరటి'],    combined: 'అరటి',    meaning: 'banana',   emoji: '🍌' },
  { parts: ['మామిడి'],  combined: 'మామిడి',  meaning: 'mango',    emoji: '🥭' },
  { parts: ['ఇల్లు'],   combined: 'ఇల్లు',   meaning: 'house',    emoji: '🏠' },
  { parts: ['కుక్క'],   combined: 'కుక్క',   meaning: 'dog',      emoji: '🐶' },
  { parts: ['పిల్లి'],  combined: 'పిల్లి',  meaning: 'cat',      emoji: '🐱' },
  { parts: ['ఆవు'],     combined: 'ఆవు',     meaning: 'cow',      emoji: '🐄' },
  { parts: ['చేప'],     combined: 'చేప',     meaning: 'fish',     emoji: '🐟' },
  { parts: ['పాట'],     combined: 'పాట',     meaning: 'song',     emoji: '🎵' },
  { parts: ['పువ్వు'],  combined: 'పువ్వు',  meaning: 'flower',   emoji: '🌸' },
  { parts: ['చెట్టు'],  combined: 'చెట్టు',  meaning: 'tree',     emoji: '🌳' },
  { parts: ['నది'],     combined: 'నది',     meaning: 'river',    emoji: '🏞️' },
  { parts: ['రాత'],     combined: 'రాత',     meaning: 'night',    emoji: '🌙' },
  { parts: ['పొద్దు'],  combined: 'పొద్దు',  meaning: 'sun/day',  emoji: '☀️' },
  { parts: ['చేయి'],    combined: 'చేయి',    meaning: 'hand',     emoji: '🤚' },
  { parts: ['కన్ను'],   combined: 'కన్ను',   meaning: 'eye',      emoji: '👁️' },
  { parts: ['నోరు'],    combined: 'నోరు',    meaning: 'mouth',    emoji: '👄' },
  { parts: ['పుస్తకం'], combined: 'పుస్తకం', meaning: 'book',     emoji: '📚' },
  { parts: ['బంతి'],    combined: 'బంతి',    meaning: 'ball',     emoji: '⚽' },
];

const teluguVocabWords = [
  { combined: 'సింహం',    meaning: 'lion',        emoji: '🦁', category: 'animal' },
  { combined: 'ఏనుగు',    meaning: 'elephant',    emoji: '🐘', category: 'animal' },
  { combined: 'పులి',      meaning: 'tiger',       emoji: '🐯', category: 'animal' },
  { combined: 'కోతి',      meaning: 'monkey',      emoji: '🐒', category: 'animal' },
  { combined: 'గుర్రం',    meaning: 'horse',       emoji: '🐴', category: 'animal' },
  { combined: 'పక్షి',     meaning: 'bird',        emoji: '🐦', category: 'animal' },
  { combined: 'అన్నం',     meaning: 'rice',        emoji: '🍚', category: 'food' },
  { combined: 'రొట్టె',    meaning: 'bread',       emoji: '🫓', category: 'food' },
  { combined: 'పప్పు',     meaning: 'lentils',     emoji: '🫘', category: 'food' },
  { combined: 'మిఠాయి',    meaning: 'sweet',       emoji: '🍬', category: 'food' },
  { combined: 'ఆపిల్',     meaning: 'apple',       emoji: '🍎', category: 'food' },
  { combined: 'నారింజ',    meaning: 'orange',      emoji: '🍊', category: 'food' },
  { combined: 'మబ్బు',     meaning: 'cloud',       emoji: '☁️', category: 'nature' },
  { combined: 'వర్షం',     meaning: 'rain',        emoji: '🌧️', category: 'nature' },
  { combined: 'నక్షత్రం',   meaning: 'star',        emoji: '⭐', category: 'nature' },
  { combined: 'సముద్రం',    meaning: 'ocean',       emoji: '🌊', category: 'nature' },
  { combined: 'తాత',       meaning: 'grandfather', emoji: '👴', category: 'family' },
  { combined: 'నానమ్మ',    meaning: 'grandmother', emoji: '👵', category: 'family' },
  { combined: 'బిడ్డ',      meaning: 'child/baby',  emoji: '👶', category: 'family' },
  { combined: 'ముక్కు',     meaning: 'nose',        emoji: '👃', category: 'body' },
  { combined: 'చెవి',      meaning: 'ear',         emoji: '👂', category: 'body' },
  { combined: 'పళ్ళు',     meaning: 'teeth',       emoji: '🦷', category: 'body' },
  { combined: 'కత్తెర',     meaning: 'scissors',    emoji: '✂️', category: 'object' },
  { combined: 'గడియారం',    meaning: 'clock',       emoji: '🕐', category: 'object' },
  { combined: 'బల్ల',      meaning: 'table',       emoji: '🪑', category: 'object' },
  { combined: 'కిటికీ',     meaning: 'window',      emoji: '🪟', category: 'object' },
  { combined: 'తలుపు',     meaning: 'door',        emoji: '🚪', category: 'object' },
];

// Level 5 - Fruits & Animals (simple picture words)
const teluguWordsL5 = [
  { combined: 'ఆపిల్',   meaning: 'apple',    emoji: '🍎', category: 'fruit' },
  { combined: 'అరటి',    meaning: 'banana',   emoji: '🍌', category: 'fruit' },
  { combined: 'మామిడి',  meaning: 'mango',    emoji: '🥭', category: 'fruit' },
  { combined: 'ద్రాక్ష',  meaning: 'grapes',   emoji: '🍇', category: 'fruit' },
  { combined: 'నారింజ',  meaning: 'orange',   emoji: '🍊', category: 'fruit' },
  { combined: 'కుక్క',   meaning: 'dog',      emoji: '🐶', category: 'animal' },
  { combined: 'పిల్లి',  meaning: 'cat',      emoji: '🐱', category: 'animal' },
  { combined: 'ఆవు',     meaning: 'cow',      emoji: '🐄', category: 'animal' },
  { combined: 'సింహం',   meaning: 'lion',     emoji: '🦁', category: 'animal' },
  { combined: 'ఏనుగు',   meaning: 'elephant', emoji: '🐘', category: 'animal' },
];

// Level 6 - Nature & Body (word hunt)
const teluguWordsL6 = [
  { combined: 'పువ్వు',  meaning: 'flower',   emoji: '🌸', category: 'nature' },
  { combined: 'నీళ్ళు',  meaning: 'water',    emoji: '💧', category: 'nature' },
  { combined: 'నది',     meaning: 'river',    emoji: '🏞️', category: 'nature' },
  { combined: 'చెట్టు',  meaning: 'tree',     emoji: '🌳', category: 'nature' },
  { combined: 'పొద్దు',  meaning: 'sun',      emoji: '☀️', category: 'nature' },
  { combined: 'చేయి',    meaning: 'hand',     emoji: '🤚', category: 'body' },
  { combined: 'ముక్కు',  meaning: 'nose',     emoji: '👃', category: 'body' },
  { combined: 'కన్ను',   meaning: 'eye',      emoji: '👁️', category: 'body' },
  { combined: 'చేప',     meaning: 'fish',     emoji: '🐟', category: 'nature' },
  { combined: 'చెవి',    meaning: 'ear',      emoji: '👂', category: 'body' },
];

// Level 7 - Family, Food & Objects (meaning match)
const teluguWordsL7 = [
  { combined: 'ఇల్లు',   meaning: 'house',    emoji: '🏠', category: 'object' },
  { combined: 'పుస్తకం', meaning: 'book',     emoji: '📚', category: 'object' },
  { combined: 'అన్నం',   meaning: 'rice',     emoji: '🍚', category: 'food' },
  { combined: 'పాలు',    meaning: 'milk',     emoji: '🥛', category: 'food' },
  { combined: 'అమ్మ',    meaning: 'mother',   emoji: '👩', category: 'family' },
  { combined: 'అన్న',    meaning: 'brother',  emoji: '👦', category: 'family' },
  { combined: 'అక్క',    meaning: 'sister',   emoji: '👧', category: 'family' },
  { combined: 'బల్ల',    meaning: 'table',    emoji: '🪑', category: 'object' },
  { combined: 'రొట్టె',  meaning: 'bread',    emoji: '🫓', category: 'food' },
  { combined: 'నాన్న',   meaning: 'father',   emoji: '👨', category: 'family' },
];

export {
  teluguMatras,
  teluguConsonants,
  teluguSyllables,
  teluguWords,
  teluguVocabWords,
  teluguWordsL5,
  teluguWordsL6,
  teluguWordsL7,
};
