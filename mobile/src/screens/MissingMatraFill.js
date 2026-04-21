import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Animated,
  Dimensions
} from 'react-native';
import axios from 'axios';
import * as Speech from 'expo-speech';
import { API_BASE_URL, API_TIMEOUT } from '../config';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const MATRA_SYMBOLS = {
  'aa': 'ा', 'i': 'ि', 'ii': 'ी', 'u': 'ु', 'uu': 'ू',
  'e': 'े', 'ai': 'ै', 'o': 'ो', 'au': 'ौ'
};

export default function MissingMatraFill({ navigation, route }) {
  const [levels, setLevels] = useState([]);
  const [selectedLevel, setSelectedLevel] = useState(null);
  const [words, setWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isWrong, setIsWrong] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  // Speech helper
  const playWordSound = (wordStr) => {
    if (!wordStr) return;
    Speech.stop(); // Stop any currently playing speech
    Speech.speak(wordStr, { language: 'hi-IN', rate: 0.8 });
  };

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const correctScale = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    fetchLevels();
  }, []);

  const fetchLevels = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/missing-matra/levels`, { timeout: API_TIMEOUT });
      setLevels(res.data);
    } catch (err) {
      console.error('Error fetching levels', err);
    } finally {
      setLoading(false);
    }
  };

  const startGame = async (level) => {
    setLoading(true);
    setSelectedLevel(level);
    try {
      const matrasQuery = level.matras.join(',');
      const res = await axios.get(
        `${API_BASE_URL}/api/missing-matra/words?matras=${matrasQuery}&limit=${level.wordsPerRound}`,
        { timeout: API_TIMEOUT }
      );
      const shuffledWords = res.data.sort(() => 0.5 - Math.random());
      setWords(shuffledWords);
      setCurrentIndex(0);
      setScore(0);
      setGameOver(false);
      generateOptions(shuffledWords[0], level);
    } catch (err) {
      console.error('Error fetching words', err);
    } finally {
      setLoading(false);
    }
  };

  const generateOptions = (word, level) => {
    if (!word) return;
    const correctMatraKey = word.keyMatra;
    const availableKeys = level.matras.filter(m => m !== correctMatraKey);
    const shuffledWrongs = availableKeys.sort(() => 0.5 - Math.random()).slice(0, level.optionCount - 1);
    const finalOptions = [correctMatraKey, ...shuffledWrongs].sort(() => 0.5 - Math.random());
    setOptions(finalOptions);
  };

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const triggerCorrectPop = () => {
    correctScale.setValue(0.5);
    Animated.spring(correctScale, { toValue: 1, stiffness: 300, damping: 10, useNativeDriver: true }).start();
  };

  const handleOptionSelect = (selectedMatraKey) => {
    if (showAnswer) return;
    const currentWord = words[currentIndex];

    if (selectedMatraKey === currentWord.keyMatra) {
      setScore(prev => prev + selectedLevel.pointsPerCorrect);
      setShowAnswer(true);
      triggerCorrectPop();
      playWordSound(currentWord.combined);

      setTimeout(() => {
        setShowAnswer(false);
        if (currentIndex + 1 < words.length) {
          setCurrentIndex(prev => prev + 1);
          generateOptions(words[currentIndex + 1], selectedLevel);
        } else {
          navigation.navigate('Results', {
            score,
            totalQuestions: words.length,
            language: route.params?.language || 'hindi',
            level: selectedLevel.level,
            gameType: 'missing-matra',
            correctAnswers: score / selectedLevel.pointsPerCorrect
          });
          setGameOver(true);
        }
      }, 1500);
    } else {
      setIsWrong(true);
      triggerShake();
      setTimeout(() => setIsWrong(false), 500);
    }
  };

  // --- LOADING ---
  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color="#ec4899" style={{ marginTop: 100 }} />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  // --- LEVEL SELECT ---
  if (!selectedLevel) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.titleText}>Missing Matra Fill</Text>
          <View style={{ width: 70 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Text style={styles.sectionTitle}>🔤 Choose a Level</Text>
          {levels.map(level => (
            <TouchableOpacity
              key={level.level}
              style={styles.levelCard}
              onPress={() => startGame(level)}
              activeOpacity={0.85}
            >
              <Text style={styles.levelNumber}>Level {level.level}</Text>
              <Text style={styles.levelNameHindi}>{level.nameHindi}</Text>
              <Text style={styles.levelDesc}>{level.description}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  }

  // --- GAME OVER ---
  if (gameOver) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => setSelectedLevel(null)}>
            <Text style={styles.backBtnText}>← Levels</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.celebrationWrap}>
          <Text style={styles.celebrationEmoji}>🎉</Text>
          <Text style={styles.celebrationTitle}>Game Complete!</Text>
          <Text style={styles.celebrationScore}>Your Score: {score}</Text>
          <TouchableOpacity style={styles.playAgainBtn} onPress={() => setSelectedLevel(null)}>
            <Text style={styles.playAgainBtnText}>Play Again</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // --- GAMEPLAY ---
  const currentWord = words[currentIndex];
  if (!currentWord) return null;

  // Build blanked word
  let parts = [currentWord.combined, ''];
  if (currentWord.combined && currentWord.keyMatra) {
    const matraChar = MATRA_SYMBOLS[currentWord.keyMatra];
    if (matraChar) {
      const splitParts = currentWord.combined.split(matraChar);
      if (splitParts.length >= 2) {
        parts = [splitParts[0], splitParts.slice(1).join(matraChar)];
      }
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => setSelectedLevel(null)}>
          <Text style={styles.backBtnText}>← Levels</Text>
        </TouchableOpacity>
        <Text style={styles.headerScore}>Score: {score}</Text>
        <Text style={styles.headerProgress}>{currentIndex + 1} / {words.length}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Word Card */}
        <Animated.View style={[styles.wordCard, { transform: [{ translateX: shakeAnim }] }]}>
          {currentWord.emoji && (
            <Text style={styles.wordEmoji}>{currentWord.emoji}</Text>
          )}

          <View style={styles.wordDisplayContainer}>
            <TouchableOpacity 
              style={styles.soundBtn}
              onPress={() => playWordSound(currentWord.combined)}
            >
              <Text style={styles.soundBtnText}>🔊</Text>
            </TouchableOpacity>
            <View style={styles.wordDisplay}>
              {showAnswer ? (
                <Animated.Text style={[styles.wordFullText, styles.wordCorrect, { transform: [{ scale: correctScale }] }]}>
                  {currentWord.combined}
                </Animated.Text>
              ) : (
                <View style={styles.wordParts}>
                  <Text style={styles.wordPartText}>{parts[0]}</Text>
                  <View style={styles.blankUnderline} />
                  <Text style={styles.wordPartText}>{parts[1]}</Text>
                </View>
              )}
            </View>
          </View>

          <Text style={styles.meaningText}>{currentWord.meaning}</Text>
        </Animated.View>

        {/* Options */}
        <View style={styles.optionsRow}>
          {options.map((optKey) => {
            const isCorrect = showAnswer && optKey === currentWord.keyMatra;
            return (
              <TouchableOpacity
                key={`${currentIndex}-${optKey}`}
                style={[
                  styles.optionBtn,
                  isCorrect && styles.optionBtnCorrect,
                ]}
                onPress={() => handleOptionSelect(optKey)}
                disabled={showAnswer}
                activeOpacity={0.8}
              >
                <Text style={[styles.optionText, isCorrect && styles.optionTextCorrect]}>
                  {MATRA_SYMBOLS[optKey] || '?'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1e1b4b',
  },
  loadingText: {
    color: '#fff',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 16,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 44,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  backBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  titleText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 10,
  },
  headerScore: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fbbf24',
  },
  headerProgress: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.7)',
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },

  // Level Selection
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#ec4899',
    textAlign: 'center',
    marginBottom: 20,
    marginTop: 10,
  },
  levelCard: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 14,
  },
  levelNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ec4899',
    marginBottom: 4,
  },
  levelNameHindi: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  levelDesc: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    lineHeight: 18,
  },

  // Word Card
  wordCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.2,
    shadowRadius: 40,
    elevation: 10,
    marginBottom: 24,
  },
  wordEmoji: {
    fontSize: 70,
    marginBottom: 16,
  },
  wordDisplayContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  soundBtn: {
    padding: 10,
    marginRight: 10,
    backgroundColor: '#f3f4f6',
    borderRadius: 50,
  },
  soundBtnText: {
    fontSize: 24,
  },
  wordDisplay: {
    alignItems: 'center',
  },
  wordParts: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wordPartText: {
    fontSize: 48,
    fontWeight: '700',
    color: '#312e81',
  },
  blankUnderline: {
    width: 50,
    height: 50,
    borderBottomWidth: 4,
    borderBottomColor: '#ec4899',
    borderStyle: 'dashed',
    marginHorizontal: 4,
  },
  wordFullText: {
    fontSize: 48,
    fontWeight: '700',
    color: '#312e81',
  },
  wordCorrect: {
    color: '#22c55e',
  },
  meaningText: {
    fontSize: 16,
    color: '#6b7280',
  },

  // Options
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  optionBtn: {
    width: 76,
    height: 76,
    borderRadius: 16,
    backgroundColor: '#fdf2f8',
    borderWidth: 3,
    borderColor: '#fbcfe8',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  optionBtnCorrect: {
    backgroundColor: '#dcfce7',
    borderColor: '#22c55e',
  },
  optionText: {
    fontSize: 36,
    color: '#ec4899',
    fontWeight: '600',
  },
  optionTextCorrect: {
    color: '#166534',
  },

  // Celebration
  celebrationWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  celebrationEmoji: {
    fontSize: 80,
    marginBottom: 16,
  },
  celebrationTitle: {
    fontSize: 36,
    fontWeight: '800',
    color: '#ec4899',
    marginBottom: 12,
  },
  celebrationScore: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 30,
  },
  playAgainBtn: {
    backgroundColor: '#ec4899',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 999,
  },
  playAgainBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
});
