import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Animated,
  Easing,
  Dimensions
} from 'react-native';
import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL, API_TIMEOUT } from '../config';

const OPTION_COLORS = ['#ff6b6b', '#4ecdc4', '#ffd166', '#06d6a0'];
const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function ConsonantQuiz({ navigation }) {
  const [language, setLanguage] = useState('hindi');
  const [questionData, setQuestionData] = useState(null);
  const [mascotState, setMascotState] = useState('idle');
  const [selectedOptionId, setSelectedOptionId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [score, setScore] = useState(0);
  const [error, setError] = useState('');
  const [userId, setUserId] = useState(null);
  const [playingId, setPlayingId] = useState(null);
  const soundRef = useRef(null);

  // Animations
  const mascotBounce = useRef(new Animated.Value(0)).current;
  const mascotShake = useRef(new Animated.Value(0)).current;
  const flashcardScale = useRef(new Animated.Value(0.9)).current;
  const flashcardRotate = useRef(new Animated.Value(-4)).current;
  const loadingScale = useRef(new Animated.Value(1)).current;
  const feedbackOpacity = useRef(new Animated.Value(0)).current;
  const feedbackScale = useRef(new Animated.Value(0.6)).current;

  // Idle mascot bounce loop
  useEffect(() => {
    const bounce = Animated.loop(
      Animated.sequence([
        Animated.timing(mascotBounce, { toValue: -8, duration: 1300, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(mascotBounce, { toValue: 0, duration: 1300, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    if (mascotState === 'idle') bounce.start();
    return () => bounce.stop();
  }, [mascotState]);

  // Loading animation
  useEffect(() => {
    if (!questionData) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(loadingScale, { toValue: 1.15, duration: 800, useNativeDriver: true }),
          Animated.timing(loadingScale, { toValue: 1, duration: 800, useNativeDriver: true }),
        ])
      ).start();
    }
  }, [questionData]);

  // Flashcard entrance
  useEffect(() => {
    if (questionData) {
      flashcardScale.setValue(0.9);
      flashcardRotate.setValue(-4);
      Animated.parallel([
        Animated.spring(flashcardScale, { toValue: 1, stiffness: 200, damping: 18, useNativeDriver: true }),
        Animated.spring(flashcardRotate, { toValue: 0, stiffness: 200, damping: 18, useNativeDriver: true }),
      ]).start();
    }
  }, [questionData]);

  useEffect(() => {
    const loadUser = async () => {
      const isLoggedIn = await AsyncStorage.getItem('isLoggedIn');
      if (!isLoggedIn) {
        navigation.replace('AuthPage');
        return;
      }
      const uid = (await AsyncStorage.getItem('userId')) || (await AsyncStorage.getItem('playerId'));
      const lang = await AsyncStorage.getItem('userLanguage');
      if (lang) setLanguage(lang);
      setUserId(uid);
    };
    loadUser();

    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
    };
  }, []);

  const fetchScore = useCallback(async (uid, lang) => {
    setError('');
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/consonant/score?userId=${uid}&language=${lang}`,
        { signal: AbortSignal.timeout(API_TIMEOUT) }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Score fetch failed');
      setScore(data.score || 0);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message || 'Unable to load score');
    }
  }, []);

  const fetchQuestion = useCallback(async (lang) => {
    setError('');
    setMascotState('idle');
    setSelectedOptionId(null);
    setIsSubmitting(false);
    setQuestionData(null);
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/consonant/question?language=${lang}`,
        { signal: AbortSignal.timeout(API_TIMEOUT) }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Question fetch failed');
      setQuestionData(data);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message || 'Unable to load question');
    }
  }, []);

  useEffect(() => {
    if (!userId) return;
    fetchScore(userId, language);
    fetchQuestion(language);
  }, [userId, language, fetchScore, fetchQuestion]);

  const handleLanguageChange = async (lang) => {
    setLanguage(lang);
    await AsyncStorage.setItem('userLanguage', lang);
  };

  const playAudio = async (audioBase64, optionId) => {
    try {
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
      }
      setPlayingId(optionId);
      setSelectedOptionId(optionId);

      const { sound } = await Audio.Sound.createAsync(
        { uri: audioBase64 },
        { shouldPlay: true }
      );
      soundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.didJustFinish) {
          setPlayingId(null);
        }
      });
    } catch (err) {
      console.error('Error playing audio:', err);
      setPlayingId(null);
    }
  };

  const showFeedbackBubble = () => {
    feedbackOpacity.setValue(0);
    feedbackScale.setValue(0.6);
    Animated.parallel([
      Animated.timing(feedbackOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.spring(feedbackScale, { toValue: 1, stiffness: 200, damping: 15, useNativeDriver: true }),
    ]).start();
  };

  const hideFeedbackBubble = () => {
    Animated.timing(feedbackOpacity, { toValue: 0, duration: 200, useNativeDriver: true }).start();
  };

  const triggerCorrectAnimation = () => {
    setMascotState('correct');
    showFeedbackBubble();
    Animated.sequence([
      Animated.timing(mascotBounce, { toValue: -30, duration: 200, useNativeDriver: true }),
      Animated.spring(mascotBounce, { toValue: 0, stiffness: 100, damping: 8, useNativeDriver: true }),
    ]).start();
  };

  const triggerWrongAnimation = () => {
    setMascotState('wrong');
    showFeedbackBubble();
    Animated.sequence([
      Animated.timing(mascotShake, { toValue: -10, duration: 80, useNativeDriver: true }),
      Animated.timing(mascotShake, { toValue: 10, duration: 80, useNativeDriver: true }),
      Animated.timing(mascotShake, { toValue: -10, duration: 80, useNativeDriver: true }),
      Animated.timing(mascotShake, { toValue: 0, duration: 80, useNativeDriver: true }),
    ]).start();
  };

  const handleSubmit = async () => {
    if (!selectedOptionId || isSubmitting || !questionData) return;
    setIsSubmitting(true);
    setError('');

    try {
      const res = await fetch(`${API_BASE_URL}/api/consonant/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          language,
          questionId: questionData.questionId,
          selectedOptionId
        })
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Submission failed');

      if (result.isCorrect) {
        triggerCorrectAnimation();
        setScore(result.currentScore);
        setTimeout(() => {
          hideFeedbackBubble();
          fetchQuestion(language);
        }, 1800);
      } else {
        triggerWrongAnimation();
        setTimeout(() => {
          hideFeedbackBubble();
          setMascotState('idle');
          setIsSubmitting(false);
        }, 1200);
      }
    } catch (err) {
      setError(err.message || 'Submission failed');
      setIsSubmitting(false);
    }
  };

  const getMascotFace = () => {
    if (mascotState === 'correct') return '🦁';
    if (mascotState === 'wrong') return '🐵';
    return '🐶';
  };

  const renderLoading = () => (
    <View style={styles.loadingWrap}>
      <Animated.Text style={[styles.loadingEmoji, { transform: [{ scale: loadingScale }] }]}>
        🧸
      </Animated.Text>
      <Text style={styles.loadingText}>Loading your next letter...</Text>
    </View>
  );

  const renderMascot = () => (
    <View style={styles.mascotContainer}>
      <Animated.Text
        style={[
          styles.mascotFace,
          {
            transform: [
              { translateY: mascotBounce },
              { translateX: mascotShake },
            ],
          },
        ]}
      >
        {getMascotFace()}
      </Animated.Text>
      <View style={styles.mascotShadow} />

      {/* Speech bubble */}
      <Animated.View
        style={[
          styles.speechBubble,
          mascotState === 'correct' ? styles.speechBubbleSuccess : styles.speechBubbleWarning,
          {
            opacity: feedbackOpacity,
            transform: [{ scale: feedbackScale }],
          },
        ]}
      >
        <Text style={styles.speechBubbleText}>
          {mascotState === 'correct' ? 'Awesome!' : 'Try again!'}
        </Text>
      </Animated.View>
    </View>
  );

  const renderFlashcard = () => (
    <Animated.View
      style={[
        styles.flashcard,
        {
          transform: [
            { scale: flashcardScale },
            {
              rotate: flashcardRotate.interpolate({
                inputRange: [-10, 10],
                outputRange: ['-10deg', '10deg'],
              }),
            },
          ],
        },
      ]}
    >
      <Text style={styles.flashcardLetter}>{questionData.correctLetter}</Text>
    </Animated.View>
  );

  const renderOptions = () => (
    <View style={styles.optionsGrid}>
      {questionData.options.map((option, idx) => {
        const color = OPTION_COLORS[idx % OPTION_COLORS.length];
        const isSelected = selectedOptionId === option._id;
        const isPlaying = playingId === option._id;

        return (
          <TouchableOpacity
            key={option._id}
            style={[
              styles.soundBtn,
              isSelected && [styles.soundBtnSelected, { borderColor: color }],
            ]}
            onPress={() => playAudio(option.audioBase64, option._id)}
            activeOpacity={0.8}
          >
            <Text style={styles.soundIndex}>{idx + 1}</Text>
            <Text style={[styles.soundIcon, isPlaying && styles.soundIconPlaying]}>🔊</Text>
            <Text style={styles.soundText}>Play</Text>
            {isSelected && (
              <View style={[styles.soundCheck, { backgroundColor: color }]}>
                <Text style={styles.soundCheckText}>✓</Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0b1320" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.titleRow}>
          <Text style={styles.titleEmoji}>🧸</Text>
          <Text style={styles.titleText}>Consonant Quiz</Text>
        </View>
        <View style={styles.scoreBadge}>
          <Text style={styles.scoreText}>⭐ Score: {score}</Text>
        </View>
      </View>

      {/* Toolbar */}
      <View style={styles.toolbar}>
        <View style={styles.langToggle}>
          <TouchableOpacity
            style={[styles.langBtn, language === 'hindi' && styles.langBtnActive]}
            onPress={() => handleLanguageChange('hindi')}
          >
            <Text style={[styles.langBtnText, language === 'hindi' && styles.langBtnTextActive]}>
              Hindi
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.langBtn, language === 'telugu' && styles.langBtnActive]}
            onPress={() => handleLanguageChange('telugu')}
          >
            <Text style={[styles.langBtnText, language === 'telugu' && styles.langBtnTextActive]}>
              Telugu
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.helperText}>Tap a sound, pick the match</Text>
      </View>

      {/* Error */}
      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {!questionData ? (
          renderLoading()
        ) : (
          <>
            {/* Stage: Mascot + Flashcard */}
            <View style={styles.stage}>
              {renderMascot()}
              {renderFlashcard()}
            </View>

            {/* Sound Options */}
            {renderOptions()}

            {/* Submit Button */}
            <View style={styles.submitWrap}>
              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  selectedOptionId ? styles.submitBtnReady : styles.submitBtnDisabled,
                ]}
                onPress={handleSubmit}
                disabled={!selectedOptionId || isSubmitting}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.submitBtnText,
                    selectedOptionId ? styles.submitBtnTextReady : styles.submitBtnTextDisabled,
                  ]}
                >
                  {isSubmitting ? 'Checking...' : 'Submit'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>Listen carefully, then match the letter.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1320',
  },

  // Header
  header: {
    paddingTop: 44,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'column',
    gap: 8,
  },
  backBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  backBtnText: {
    color: '#f8f9fa',
    fontWeight: '600',
    fontSize: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  titleEmoji: {
    fontSize: 24,
  },
  titleText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#f8f9fa',
  },
  scoreBadge: {
    backgroundColor: 'rgba(255, 209, 102, 0.18)',
    borderWidth: 2,
    borderColor: 'rgba(255, 209, 102, 0.5)',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  scoreText: {
    color: '#ffd166',
    fontWeight: '600',
    fontSize: 14,
  },

  // Toolbar
  toolbar: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  langToggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    padding: 4,
    borderRadius: 999,
  },
  langBtn: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 999,
  },
  langBtnActive: {
    backgroundColor: '#ffd166',
  },
  langBtnText: {
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 13,
  },
  langBtnTextActive: {
    color: '#0b1320',
  },
  helperText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 13,
  },

  // Error
  errorBox: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: 'rgba(255, 107, 107, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.6)',
    padding: 10,
    borderRadius: 12,
  },
  errorText: {
    color: '#ff6b6b',
    fontSize: 13,
  },

  // Loading
  loadingWrap: {
    marginTop: 80,
    alignItems: 'center',
  },
  loadingEmoji: {
    fontSize: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.7)',
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 20,
  },

  // Stage
  stage: {
    alignItems: 'center',
    gap: 20,
    marginBottom: 20,
  },

  // Mascot
  mascotContainer: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mascotFace: {
    fontSize: 80,
    zIndex: 2,
  },
  mascotShadow: {
    position: 'absolute',
    bottom: 14,
    width: 90,
    height: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderRadius: 50,
  },
  speechBubble: {
    position: 'absolute',
    top: 0,
    right: -60,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
  },
  speechBubbleSuccess: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#06d6a0',
  },
  speechBubbleWarning: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#ff6b6b',
  },
  speechBubbleText: {
    fontWeight: '700',
    color: '#0b1320',
    fontSize: 14,
  },

  // Flashcard
  flashcard: {
    width: 200,
    height: 260,
    borderRadius: 28,
    backgroundColor: '#fff',
    borderWidth: 4,
    borderColor: '#ffd166',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 24 },
    shadowOpacity: 0.25,
    shadowRadius: 40,
    elevation: 12,
  },
  flashcardLetter: {
    fontSize: 80,
    color: '#0b1320',
    fontWeight: '700',
  },

  // Options
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    justifyContent: 'center',
    marginBottom: 20,
  },
  soundBtn: {
    width: (SCREEN_WIDTH - 60) / 2,
    paddingVertical: 18,
    paddingHorizontal: 12,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 6,
  },
  soundBtnSelected: {
    shadowOpacity: 0.3,
    shadowRadius: 26,
    elevation: 8,
  },
  soundIndex: {
    position: 'absolute',
    top: 10,
    left: 14,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 13,
  },
  soundIcon: {
    fontSize: 34,
  },
  soundIconPlaying: {
    opacity: 0.6,
  },
  soundText: {
    fontWeight: '600',
    color: '#fff',
    fontSize: 14,
  },
  soundCheck: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soundCheckText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },

  // Submit
  submitWrap: {
    alignItems: 'center',
    marginBottom: 10,
  },
  submitBtn: {
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 999,
  },
  submitBtnReady: {
    backgroundColor: '#06d6a0',
    shadowColor: '#06d6a0',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.3,
    shadowRadius: 26,
    elevation: 8,
  },
  submitBtnDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderStyle: 'dashed',
  },
  submitBtnText: {
    fontSize: 18,
    fontWeight: '700',
  },
  submitBtnTextReady: {
    color: '#0b1320',
  },
  submitBtnTextDisabled: {
    color: 'rgba(255, 255, 255, 0.6)',
  },

  // Footer
  footer: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  footerText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 13,
  },
});
