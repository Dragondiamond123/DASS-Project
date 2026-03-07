import { getLanguageData } from './gameData';

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

let usedPrompts = new Set();
export function resetUsedPrompts() { usedPrompts = new Set(); }

function pickUnique(pool, keyFn, maxAttempts = 30) {
  for (let i = 0; i < maxAttempts; i++) {
    const item = pick(pool);
    const key = keyFn(item);
    if (!usedPrompts.has(key)) {
      usedPrompts.add(key);
      return item;
    }
  }
  usedPrompts.clear();
  const item = pick(pool);
  usedPrompts.add(keyFn(item));
  return item;
}

function getPoolData(data, level, language) {
  const pool = level.pools?.[language] || { consonants: [], matras: [] };
  const consonants = pool.consonants.length
    ? pool.consonants.map(id => data.consonants.find(c => c.id === id)).filter(Boolean)
    : data.consonants;
  const matras = pool.matras.length
    ? pool.matras.map(id => data.matras.find(m => m.id === id)).filter(Boolean)
    : data.matras;
  return { consonants, matras };
}

export function generateRound(level, language) {
  const data = getLanguageData(language);
  let mode = level.mode;

  if (mode === 'mixed') {
    mode = pick(['forward', 'reverse', 'split']);
  } else if (mode === 'grandmaster') {
    mode = pick(['split', 'meaning', 'meaning', 'split']);
  }

  if (mode === 'wordspot') return generateWordSpotRound(data, level);
  if (mode === 'meaning')  return generateMeaningRound(data, level);
  if (mode === 'word')     return generateWordRound(data, level);
  if (mode === 'split')    return generateSplitRound(data, level, language);
  if (mode === 'reverse')  return generateReverseRound(data, level, language);
  return generateForwardRound(data, level, language);
}

function generateForwardRound(data, level, language) {
  const { consonants, matras } = getPoolData(data, level, language);
  const combos = [];
  consonants.forEach(c => matras.forEach(m => combos.push({ consId: c.id, matraId: m.id })));
  const chosen = pickUnique(combos, c => `combo:${c.consId}+${c.matraId}`);
  const consonant = data.consonants.find(c => c.id === chosen.consId);
  const correctMatra = data.matras.find(m => m.id === chosen.matraId);
  const result = data.syllables[chosen.consId]?.[chosen.matraId] || consonant.symbol + correctMatra.symbol;

  const distractorPool = matras.filter(m => m.id !== chosen.matraId);
  const distractors = shuffle(distractorPool).slice(0, level.optionCount - 1)
    .map(m => ({ id: m.id, label: m.symbol, correct: false }));

  return {
    mode: 'forward',
    prompt: consonant.symbol,
    promptLabel: consonant.name,
    instruction: `Add a vowel sound to "${consonant.symbol}" to make "${result}"`,
    answer: result,
    options: shuffle([{ id: chosen.matraId, label: correctMatra.symbol, correct: true }, ...distractors]),
  };
}

function generateReverseRound(data, level, language) {
  const { consonants, matras } = getPoolData(data, level, language);
  const combos = [];
  consonants.forEach(c => matras.forEach(m => combos.push({ consId: c.id, matraId: m.id })));
  const chosen = pickUnique(combos, c => `combo:${c.consId}+${c.matraId}`);
  const consonant = data.consonants.find(c => c.id === chosen.consId);
  const matra = data.matras.find(m => m.id === chosen.matraId);
  const syllable = data.syllables[chosen.consId]?.[chosen.matraId] || consonant.symbol + matra.symbol;

  const distractors = shuffle(consonants.filter(c => c.id !== chosen.consId))
    .slice(0, level.optionCount - 1)
    .map(c => ({ id: c.id, label: c.symbol, correct: false }));

  return {
    mode: 'reverse',
    prompt: syllable,
    promptLabel: 'syllable',
    instruction: `Which consonant is in "${syllable}"?`,
    answer: consonant.symbol,
    options: shuffle([{ id: chosen.consId, label: consonant.symbol, correct: true }, ...distractors]),
  };
}

function generateSplitRound(data, level, language) {
  const { consonants, matras } = getPoolData(data, level, language);
  const combos = [];
  consonants.forEach(c => matras.forEach(m => combos.push({ consId: c.id, matraId: m.id })));
  const chosen = pickUnique(combos, c => `combo:${c.consId}+${c.matraId}`);
  const consonant = data.consonants.find(c => c.id === chosen.consId);
  const matra = data.matras.find(m => m.id === chosen.matraId);
  const syllable = data.syllables[chosen.consId]?.[chosen.matraId] || consonant.symbol + matra.symbol;

  const distractors = shuffle(matras.filter(m => m.id !== chosen.matraId))
    .slice(0, level.optionCount - 1)
    .map(m => ({ id: m.id, label: m.symbol, correct: false }));

  return {
    mode: 'split',
    prompt: syllable,
    promptLabel: `${consonant.name} + ?`,
    instruction: `"${syllable}" = "${consonant.symbol}" + which vowel sound?`,
    answer: matra.symbol,
    options: shuffle([{ id: chosen.matraId, label: matra.symbol, correct: true }, ...distractors]),
  };
}

function getWordPool(data, level) {
  const key = `wordsL${level.id}`;
  if (data[key] && data[key].length > 0) return data[key];
  return data.vocabWords || data.words || [];
}

function generateWordRound(data, level) {
  const pool = getWordPool(data, level);
  if (!pool || pool.length === 0) return generateForwardRound(data, level, 'hindi');
  const word = pickUnique(pool, w => `vocab:${w.combined}`);
  const otherWords = shuffle(pool.filter(w => w.combined !== word.combined))
    .slice(0, level.optionCount - 1);

  return {
    mode: 'word',
    prompt: word.emoji || '🖼️',
    promptLabel: word.meaning || '',
    instruction: 'Which word matches the picture?',
    answer: word.combined,
    meaning: word.meaning,
    emoji: word.emoji,
    options: shuffle([
      { id: 'correct', label: word.combined, correct: true },
      ...otherWords.map((w, i) => ({ id: `d${i}`, label: w.combined, correct: false })),
    ]),
  };
}

function generateWordSpotRound(data, level) {
  const pool = getWordPool(data, level);
  if (!pool || pool.length === 0) return generateForwardRound(data, level, 'hindi');
  const word = pickUnique(pool, w => `vocab:${w.combined}`);
  const otherWords = shuffle(pool.filter(w => w.combined !== word.combined))
    .slice(0, level.optionCount - 1);

  return {
    mode: 'wordspot',
    prompt: word.emoji || '🖼️',
    promptLabel: '',
    instruction: 'Which word matches the picture?',
    answer: word.combined,
    meaning: word.meaning,
    emoji: word.emoji,
    options: shuffle([
      { id: 'correct', label: word.combined, correct: true },
      ...otherWords.map((w, i) => ({ id: `d${i}`, label: w.combined, correct: false })),
    ]),
  };
}

function generateMeaningRound(data, level) {
  const pool = getWordPool(data, level);
  if (!pool || pool.length === 0) return generateForwardRound(data, level, 'hindi');
  const word = pickUnique(pool, w => `vocab:${w.combined}`);

  const sameCategory = pool.filter(w => w.combined !== word.combined && w.category === word.category);
  const otherWords = sameCategory.length >= level.optionCount - 1
    ? shuffle(sameCategory).slice(0, level.optionCount - 1)
    : shuffle(pool.filter(w => w.combined !== word.combined)).slice(0, level.optionCount - 1);

  return {
    mode: 'meaning',
    prompt: word.meaning,
    promptLabel: '',
    instruction: `Which word means "${word.meaning}"?`,
    answer: word.combined,
    meaning: word.meaning,
    emoji: null,
    fullWord: word.combined,
    options: shuffle([
      { id: 'correct', label: word.combined, correct: true },
      ...otherWords.map((w, i) => ({ id: `d${i}`, label: w.combined, correct: false })),
    ]),
  };
}

export function calcStars(correct, total) {
  const pct = correct / total;
  if (pct >= 0.9) return 3;
  if (pct >= 0.7) return 2;
  if (pct >= 0.4) return 1;
  return 0;
}

export function calcScore(correct, streak, levelId) {
  const base = correct * 10 * levelId;
  const streakBonus = Math.floor(streak * 5);
  return base + streakBonus;
}
