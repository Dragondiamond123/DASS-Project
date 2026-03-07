import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, StatusBar, Animated, Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LEVELS, WRONG_MESSAGES, CORRECT_MESSAGES } from '../data/gameData';
import { generateRound, calcStars, calcScore, resetUsedPrompts } from '../data/gameHelpers';

const { width } = Dimensions.get('window');
const STORAGE_KEY = 'akshara_progress';

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

export default function AksharaGame({ navigation, route }) {
  const { levelId, language } = route.params;
  const level = LEVELS.find(l => l.id === levelId);

  const [round, setRound] = useState(null);
  const [currentRound, setCurrentRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [lives, setLives] = useState(level.lives);
  const [correctCount, setCorrectCount] = useState(0);
  const [disabled, setDisabled] = useState(false);

  // Overlays
  const [feedback, setFeedback] = useState(null); // { type: 'correct'|'wrong', msg }
  const [gameOver, setGameOver] = useState(false);
  const [levelComplete, setLevelComplete] = useState(false);
  const [stars, setStars] = useState(0);

  const totalRounds = level.rounds;
  const correctRef = useRef(0);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    resetUsedPrompts();
    nextRound(true);
  }, []);

  const nextRound = (isFirst) => {
    const r = generateRound(level, language);
    setRound(r);
    setCurrentRound(prev => isFirst ? 1 : prev + 1);
    setDisabled(false);
    Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
  };

  const saveProgress = async (earnedStars) => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const all = raw ? JSON.parse(raw) : {};
      const langData = all[language] || { completed: [], stars: {} };
      if (!langData.completed.includes(level.id)) langData.completed.push(level.id);
      langData.stars[level.id] = Math.max(langData.stars[level.id] || 0, earnedStars);
      all[language] = langData;
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch {}
  };

  const finishLevel = useCallback((finalCorrect) => {
    const s = calcStars(finalCorrect, totalRounds);
    setStars(s);
    saveProgress(s);
    setLevelComplete(true);
  }, [totalRounds, language, level.id]);

  const handleSelect = useCallback((option) => {
    if (disabled) return;
    setDisabled(true);

    if (option.correct) {
      const newStreak = streak + 1;
      setStreak(newStreak);
      if (newStreak > bestStreak) setBestStreak(newStreak);
      const points = calcScore(1, newStreak, level.id);
      setScore(prev => prev + points);
      const newCorrect = correctRef.current + 1;
      correctRef.current = newCorrect;
      setCorrectCount(newCorrect);

      setFeedback({ type: 'correct', msg: pick(CORRECT_MESSAGES) });
      setTimeout(() => {
        setFeedback(null);
        if (currentRound >= totalRounds) {
          finishLevel(newCorrect);
        } else {
          nextRound(false);
        }
      }, 700);
    } else {
      setStreak(0);
      setFeedback({ type: 'wrong', msg: pick(WRONG_MESSAGES) });

      let newLives = lives;
      if (level.penalty) {
        newLives = lives - 1;
        setLives(newLives);
      }

      setTimeout(() => {
        setFeedback(null);
        if (newLives <= 0 && level.penalty) {
          setGameOver(true);
        } else if (currentRound >= totalRounds) {
          finishLevel(correctRef.current);
        } else {
          nextRound(false);
        }
      }, 800);
    }
  }, [disabled, streak, bestStreak, lives, currentRound, totalRounds, level, finishLevel]);

  // ─── GAME OVER ───
  if (gameOver) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.overlay}>
          <Text style={styles.overlayEmoji}>💀</Text>
          <Text style={styles.overlayTitle}>Game Over</Text>
          <Text style={styles.overlayScore}>Score: {score}</Text>
          <TouchableOpacity style={styles.btn} onPress={() => {
            resetUsedPrompts();
            setScore(0); setStreak(0); setBestStreak(0);
            setLives(level.lives); setCorrectCount(0); correctRef.current = 0;
            setCurrentRound(0); setGameOver(false); setDisabled(false);
            nextRound(true);
          }}>
            <Text style={styles.btnText}>🔄 Retry</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btn, { backgroundColor: '#555' }]} onPress={() => navigation.goBack()}>
            <Text style={styles.btnText}>← Levels</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ─── LEVEL COMPLETE ───
  if (levelComplete) {
    const nextLevelId = levelId + 1;
    const hasNext = LEVELS.some(l => l.id === nextLevelId);
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.overlay}>
          <Text style={styles.overlayEmoji}>🎉</Text>
          <Text style={styles.overlayTitle}>Level Complete!</Text>
          <Text style={styles.overlayStars}>
            {[1, 2, 3].map(s => (s <= stars ? '⭐' : '☆')).join(' ')}
          </Text>
          <Text style={styles.overlayScore}>Score: {score}</Text>
          <Text style={styles.overlayDetail}>
            {correctCount}/{totalRounds} correct  |  Best streak: {bestStreak}
          </Text>
          {hasNext && (
            <TouchableOpacity style={styles.btn} onPress={() => {
              navigation.replace('AksharaGame', { levelId: nextLevelId, language });
            }}>
              <Text style={styles.btnText}>▶ Next Level</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={[styles.btn, { backgroundColor: '#555' }]} onPress={() => navigation.goBack()}>
            <Text style={styles.btnText}>← Levels</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!round) return <View style={styles.container}><Text style={{ color: '#fff' }}>Loading...</Text></View>;

  // Mode label
  const modeLabel = {
    forward: '➕ Combine', reverse: '🔍 Find Consonant', split: '✂️ Split',
    word: '📝 Words', wordspot: '🔍 Word Detective', meaning: '🧠 Meaning Match',
  }[round.mode] || '';

  const isEmojiMode = round.mode === 'wordspot' || round.mode === 'word';
  const isMeaningMode = round.mode === 'meaning';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.gameHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>✕</Text>
        </TouchableOpacity>
        <Text style={[styles.levelLabel, { color: level.color }]}>{level.emoji} L{level.id}</Text>
        <Text style={styles.scoreText}>🔥{streak}  ⭐{score}</Text>
        <Text style={styles.livesText}>{'❤️'.repeat(lives)}{'🖤'.repeat(Math.max(0, level.lives - lives))}</Text>
      </View>

      {/* Progress bar */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${(currentRound / totalRounds) * 100}%`, backgroundColor: level.color }]} />
      </View>

      {/* Mode badge */}
      <Text style={styles.modeBadge}>{modeLabel}</Text>

      {/* Instruction */}
      <Text style={styles.instruction}>{round.instruction}</Text>

      {/* Prompt */}
      <View style={styles.promptArea}>
        {isEmojiMode ? (
          <View style={[styles.pictureCard, { borderColor: level.color }]}>
            <Text style={styles.pictureEmoji}>{round.prompt}</Text>
            {round.promptLabel ? <Text style={styles.pictureLabel}>{round.promptLabel}</Text> : null}
          </View>
        ) : isMeaningMode ? (
          <View style={[styles.meaningCard, { borderColor: level.color }]}>
            <Text style={styles.meaningText}>{round.prompt}</Text>
          </View>
        ) : (
          <View style={styles.letterDisplay}>
            <Text style={styles.letter}>{round.prompt}</Text>
            {round.promptLabel ? <Text style={styles.letterLabel}>{round.promptLabel}</Text> : null}
          </View>
        )}
      </View>

      {/* Options */}
      <View style={styles.optionsGrid}>
        {round.options.map((opt, idx) => (
          <TouchableOpacity
            key={idx}
            style={[styles.optionBtn, { borderColor: level.color }]}
            disabled={disabled}
            onPress={() => handleSelect(opt)}
          >
            <Text style={styles.optionText}>{opt.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Round counter */}
      <Text style={styles.roundCounter}>{currentRound} / {totalRounds}</Text>

      {/* Feedback overlay */}
      {feedback && (
        <View style={[styles.feedbackOverlay, feedback.type === 'correct' ? styles.correctBg : styles.wrongBg]}>
          <Text style={styles.feedbackEmoji}>{feedback.type === 'correct' ? '✅' : '❌'}</Text>
          <Text style={styles.feedbackMsg}>{feedback.msg}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0C2A' },

  // Header
  gameHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 50, paddingBottom: 10, backgroundColor: '#1a1a40',
  },
  backText: { color: '#ff6b6b', fontSize: 22, fontWeight: 'bold' },
  levelLabel: { fontSize: 16, fontWeight: 'bold' },
  scoreText: { color: '#fff', fontSize: 14 },
  livesText: { fontSize: 14 },

  // Progress
  progressBar: { height: 6, backgroundColor: '#222', marginHorizontal: 16, borderRadius: 3, marginTop: 8 },
  progressFill: { height: 6, borderRadius: 3 },

  // Mode badge
  modeBadge: {
    color: '#8892b0', fontSize: 13, textAlign: 'center', marginTop: 14,
  },

  // Instruction
  instruction: {
    color: '#ccd6f6', fontSize: 16, textAlign: 'center',
    marginHorizontal: 20, marginTop: 10,
  },

  // Prompt area
  promptArea: { alignItems: 'center', marginTop: 20 },
  letterDisplay: { alignItems: 'center' },
  letter: { color: '#fff', fontSize: 72, fontWeight: 'bold' },
  letterLabel: { color: '#8892b0', fontSize: 14, marginTop: 4 },

  pictureCard: {
    borderWidth: 3, borderRadius: 20, padding: 20,
    backgroundColor: '#1a1a40', alignItems: 'center',
  },
  pictureEmoji: { fontSize: 64 },
  pictureLabel: { color: '#8892b0', fontSize: 14, marginTop: 6 },

  meaningCard: {
    borderWidth: 3, borderRadius: 20, paddingVertical: 24, paddingHorizontal: 32,
    backgroundColor: '#1a1a40', alignItems: 'center',
  },
  meaningText: { color: '#ccd6f6', fontSize: 22, fontWeight: '600', textTransform: 'capitalize' },

  // Options
  optionsGrid: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center',
    marginTop: 30, paddingHorizontal: 16, gap: 12,
  },
  optionBtn: {
    borderWidth: 2, borderRadius: 14,
    paddingVertical: 14, paddingHorizontal: 20,
    backgroundColor: '#1a1a40', minWidth: (width - 64) / 2 - 6,
    alignItems: 'center',
  },
  optionText: { color: '#fff', fontSize: 22, fontWeight: '600' },

  // Round counter
  roundCounter: { color: '#555', fontSize: 13, textAlign: 'center', marginTop: 20 },

  // Feedback overlay
  feedbackOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center', alignItems: 'center',
  },
  correctBg: { backgroundColor: 'rgba(52, 211, 153, 0.85)' },
  wrongBg: { backgroundColor: 'rgba(239, 68, 68, 0.85)' },
  feedbackEmoji: { fontSize: 60 },
  feedbackMsg: { color: '#fff', fontSize: 24, fontWeight: 'bold', marginTop: 10 },

  // Overlay (game over / level complete)
  overlay: {
    flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30,
  },
  overlayEmoji: { fontSize: 64 },
  overlayTitle: { color: '#fff', fontSize: 32, fontWeight: 'bold', marginTop: 16 },
  overlayStars: { fontSize: 32, marginTop: 14 },
  overlayScore: { color: '#ccd6f6', fontSize: 20, marginTop: 10 },
  overlayDetail: { color: '#8892b0', fontSize: 14, marginTop: 6 },
  btn: {
    backgroundColor: '#4ECDC4', paddingVertical: 14, paddingHorizontal: 32,
    borderRadius: 12, marginTop: 16,
  },
  btnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});
