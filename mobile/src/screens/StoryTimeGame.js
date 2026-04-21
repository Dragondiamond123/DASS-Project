import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Image,
  Dimensions,
  Animated
} from 'react-native';
import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config';
import { storyTimeData } from '../data/storyTimeData';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function StoryTimeGame({ navigation }) {
  const [language, setLanguage] = useState('hindi');
  const [phase, setPhase] = useState('hub'); // 'hub' | 'player' | 'quiz' | 'results'
  const [selectedStory, setSelectedStory] = useState(null);

  // Player state
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [showMoral, setShowMoral] = useState(false);

  // Quiz state
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);

  const soundRef = useRef(null);
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loadLang = async () => {
      const lang = await AsyncStorage.getItem('userLanguage');
      if (lang) setLanguage(lang);
    };
    loadLang();
    return () => {
      if (soundRef.current) soundRef.current.unloadAsync();
    };
  }, []);

  const handleLanguageChange = async (lang) => {
    setLanguage(lang);
    await AsyncStorage.setItem('userLanguage', lang);
  };

  const filteredStories = storyTimeData.filter(s => s.language === language);

  // --- Play audio for current slide ---
  const playSlideAudio = async (story, slideIdx, isMoral = false) => {
    try {
      if (soundRef.current) await soundRef.current.unloadAsync();
      const audioFile = isMoral
        ? `${API_BASE_URL}/audio/storyTime/${story.id}_moral.mp3`
        : `${API_BASE_URL}/audio/storyTime/${story.id}_slide_${story.slides[slideIdx].slideIndex}.mp3`;
      const { sound } = await Audio.Sound.createAsync(
        { uri: audioFile },
        { shouldPlay: true }
      );
      soundRef.current = sound;
    } catch (e) {
      console.log('Audio play error:', e);
    }
  };

  // --- STORY SELECT ---
  const selectStory = (story) => {
    setSelectedStory(story);
    setCurrentSlideIndex(0);
    setShowMoral(false);
    setPhase('player');
    playSlideAudio(story, 0);
  };

  // --- PLAYER NAVIGATION ---
  const handleNext = () => {
    if (showMoral) {
      // Go to quiz
      setCurrentQIndex(0);
      setQuizScore(0);
      setSelectedOption(null);
      setPhase('quiz');
      return;
    }
    if (currentSlideIndex < selectedStory.slides.length - 1) {
      const nextIdx = currentSlideIndex + 1;
      setCurrentSlideIndex(nextIdx);
      animateSlide();
      playSlideAudio(selectedStory, nextIdx);
    } else {
      setShowMoral(true);
      playSlideAudio(selectedStory, 0, true);
    }
  };

  const handlePrev = () => {
    if (showMoral) {
      setShowMoral(false);
      return;
    }
    if (currentSlideIndex > 0) {
      const prevIdx = currentSlideIndex - 1;
      setCurrentSlideIndex(prevIdx);
      animateSlide();
      playSlideAudio(selectedStory, prevIdx);
    }
  };

  const animateSlide = () => {
    slideAnim.setValue(0);
    Animated.timing(slideAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  };

  // --- QUIZ ---
  const handleQuizOptionSelect = (index) => {
    if (selectedOption !== null) return;
    setSelectedOption(index);
    const currentQ = selectedStory.quiz[currentQIndex];

    if (index === currentQ.correctIndex) {
      setQuizScore(prev => prev + 1);
    }

    setTimeout(() => {
      setSelectedOption(null);
      if (currentQIndex < selectedStory.quiz.length - 1) {
        setCurrentQIndex(prev => prev + 1);
      } else {
        setPhase('results');
      }
    }, 1500);
  };

  // ========================
  // RENDER: HUB
  // ========================
  if (phase === 'hub') {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#e0f7fa" />
        <View style={styles.hubTopbar}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.hubBackBtn}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.hubTitle}>Story Time</Text>
          <View style={styles.hubLangRow}>
            <TouchableOpacity
              style={[styles.hubLangBtn, language === 'hindi' && styles.hubLangBtnActive]}
              onPress={() => handleLanguageChange('hindi')}
            >
              <Text style={[styles.hubLangBtnText, language === 'hindi' && styles.hubLangBtnTextActive]}>Hindi</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.hubLangBtn, language === 'telugu' && styles.hubLangBtnActive]}
              onPress={() => handleLanguageChange('telugu')}
            >
              <Text style={[styles.hubLangBtnText, language === 'telugu' && styles.hubLangBtnTextActive]}>Telugu</Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.hubScroll}>
          <Text style={styles.hubSectionTitle}>📖 कथा और प्रश्न</Text>
          {filteredStories.length === 0 ? (
            <Text style={styles.hubEmpty}>No stories found for this language.</Text>
          ) : (
            filteredStories.map(story => (
              <TouchableOpacity
                key={story.id}
                style={styles.storyCard}
                onPress={() => selectStory(story)}
                activeOpacity={0.85}
              >
                <View style={styles.storyCardImagePlaceholder}>
                  <Text style={styles.storyCardImageEmoji}>📖</Text>
                </View>
                <Text style={styles.storyCardTitle}>{story.title}</Text>
                <View style={styles.levelBadge}>
                  <Text style={styles.levelBadgeText}>Level {story.level}</Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      </View>
    );
  }

  // ========================
  // RENDER: PLAYER
  // ========================
  if (phase === 'player') {
    const slide = selectedStory.slides[currentSlideIndex];
    const progress = ((currentSlideIndex + (showMoral ? 2 : 1)) / (selectedStory.slides.length + 1)) * 100;

    return (
      <View style={styles.playerContainer}>
        <StatusBar barStyle="dark-content" backgroundColor="#e0f7fa" />

        {/* Topbar */}
        <View style={styles.playerTopbar}>
          <TouchableOpacity onPress={() => setPhase('hub')}>
            <Text style={styles.playerBackBtn}>← Back to Stories</Text>
          </TouchableOpacity>
        </View>

        {/* Progress */}
        <View style={styles.progressBarOuter}>
          <View style={[styles.progressBarInner, { width: `${progress}%` }]} />
        </View>

        {/* Content */}
        <View style={styles.playerContent}>
          {showMoral ? (
            <View style={styles.moralSlide}>
              <Text style={styles.moralHeading}>Moral of the Story</Text>
              <Text style={styles.moralText}>{selectedStory.moral}</Text>
              <TouchableOpacity style={styles.startQuizBtn} onPress={handleNext}>
                <Text style={styles.startQuizBtnText}>Start Quiz! 🎯</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.slideContent}>
              <View style={styles.slideImageWrap}>
                <Text style={styles.slideImageEmoji}>📖</Text>
              </View>
              <Text style={styles.slideText}>{slide.sentence}</Text>
            </View>
          )}
        </View>

        {/* Controls */}
        <View style={styles.playerControls}>
          <TouchableOpacity
            style={[styles.controlBtn, (currentSlideIndex === 0 && !showMoral) && styles.controlBtnDisabled]}
            onPress={handlePrev}
            disabled={currentSlideIndex === 0 && !showMoral}
          >
            <Text style={styles.controlBtnText}>Previous</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlBtn} onPress={handleNext}>
            <Text style={styles.controlBtnText}>{showMoral ? 'Go to Quiz' : 'Next'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ========================
  // RENDER: QUIZ
  // ========================
  if (phase === 'quiz') {
    const currentQ = selectedStory.quiz[currentQIndex];

    return (
      <View style={styles.quizContainer}>
        <StatusBar barStyle="dark-content" backgroundColor="#e0f7fa" />
        <ScrollView contentContainerStyle={styles.quizScroll}>
          <View style={styles.quizCard}>
            <Text style={styles.quizProgress}>Question {currentQIndex + 1} of {selectedStory.quiz.length}</Text>
            <Text style={styles.quizQuestion}>{currentQ.question}</Text>

            <View style={styles.quizOptionsGrid}>
              {currentQ.options.map((opt, i) => {
                let optStyle = styles.quizOption;
                if (selectedOption !== null) {
                  if (i === currentQ.correctIndex) {
                    optStyle = [styles.quizOption, styles.quizOptionCorrect];
                  } else if (selectedOption === i) {
                    optStyle = [styles.quizOption, styles.quizOptionWrong];
                  }
                }
                return (
                  <TouchableOpacity
                    key={i}
                    style={optStyle}
                    onPress={() => handleQuizOptionSelect(i)}
                    disabled={selectedOption !== null}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.quizOptionText}>{opt}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // ========================
  // RENDER: RESULTS
  // ========================
  if (phase === 'results') {
    return (
      <View style={styles.resultsContainer}>
        <StatusBar barStyle="dark-content" backgroundColor="#e8f5e9" />
        <Text style={styles.resultsTitle}>Quiz Complete!</Text>
        <Text style={styles.resultsScore}>You scored {quizScore} out of {selectedStory.quiz.length} 🌟</Text>
        <TouchableOpacity style={styles.resultsBtn} onPress={() => setPhase('hub')}>
          <Text style={styles.resultsBtnText}>Back to Story Hub</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  // ===== HUB =====
  container: {
    flex: 1,
    backgroundColor: '#e0f7fa',
  },
  hubTopbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 44,
    paddingHorizontal: 16,
    paddingBottom: 10,
    flexWrap: 'wrap',
    gap: 8,
  },
  hubBackBtn: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    fontSize: 16,
    fontWeight: '600',
    color: '#00838f',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  hubTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#00838f',
  },
  hubLangRow: {
    flexDirection: 'row',
    gap: 8,
  },
  hubLangBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#fff',
  },
  hubLangBtnActive: {
    backgroundColor: '#ff9800',
  },
  hubLangBtnText: {
    fontWeight: '700',
    color: '#00838f',
    fontSize: 13,
  },
  hubLangBtnTextActive: {
    color: '#fff',
  },
  hubScroll: {
    padding: 16,
    paddingBottom: 40,
  },
  hubSectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#00838f',
    textAlign: 'center',
    marginBottom: 16,
  },
  hubEmpty: {
    textAlign: 'center',
    color: '#7f8c8d',
    fontSize: 16,
    marginTop: 40,
  },

  // Story Cards
  storyCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 6,
  },
  storyCardImagePlaceholder: {
    width: '100%',
    height: 120,
    backgroundColor: '#b2ebf2',
    borderRadius: 15,
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyCardImageEmoji: {
    fontSize: 50,
  },
  storyCardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  levelBadge: {
    backgroundColor: '#ffb300',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 15,
  },
  levelBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3e2723',
  },

  // ===== PLAYER =====
  playerContainer: {
    flex: 1,
    backgroundColor: '#e0f7fa',
  },
  playerTopbar: {
    paddingTop: 44,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  playerBackBtn: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    fontSize: 14,
    fontWeight: '600',
    color: '#00838f',
    alignSelf: 'flex-start',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  progressBarOuter: {
    height: 10,
    backgroundColor: '#b2ebf2',
    borderRadius: 5,
    marginHorizontal: 16,
    marginBottom: 16,
    overflow: 'hidden',
  },
  progressBarInner: {
    height: '100%',
    backgroundColor: '#ff9800',
    borderRadius: 5,
  },
  playerContent: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 30,
    marginHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 15 },
    shadowOpacity: 0.15,
    shadowRadius: 30,
    elevation: 8,
  },
  slideContent: {
    alignItems: 'center',
  },
  slideImageWrap: {
    width: SCREEN_WIDTH - 100,
    height: 200,
    backgroundColor: '#e0f7fa',
    borderRadius: 20,
    marginBottom: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideImageEmoji: {
    fontSize: 80,
  },
  slideText: {
    fontSize: 22,
    color: '#2c3e50',
    fontWeight: '700',
    lineHeight: 34,
    textAlign: 'center',
  },
  moralSlide: {
    alignItems: 'center',
  },
  moralHeading: {
    fontSize: 26,
    fontWeight: '800',
    color: '#ff9800',
    marginBottom: 16,
  },
  moralText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#00838f',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 32,
  },
  startQuizBtn: {
    backgroundColor: '#4caf50',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 40,
    shadowColor: '#4caf50',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 6,
  },
  startQuizBtnText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
  },
  playerControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  controlBtn: {
    backgroundColor: '#ff7043',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 30,
    shadowColor: '#ff7043',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 4,
  },
  controlBtnDisabled: {
    backgroundColor: '#ccc',
    shadowOpacity: 0,
    elevation: 0,
  },
  controlBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },

  // ===== QUIZ =====
  quizContainer: {
    flex: 1,
    backgroundColor: '#e0f7fa',
  },
  quizScroll: {
    padding: 20,
    paddingTop: 60,
  },
  quizCard: {
    backgroundColor: '#fff',
    borderRadius: 30,
    padding: 30,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 15 },
    shadowOpacity: 0.1,
    shadowRadius: 30,
    elevation: 8,
  },
  quizProgress: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 8,
  },
  quizQuestion: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 32,
  },
  quizOptionsGrid: {
    width: '100%',
    gap: 14,
  },
  quizOption: {
    padding: 18,
    backgroundColor: '#f1f2f6',
    borderWidth: 3,
    borderColor: 'transparent',
    borderRadius: 20,
    alignItems: 'center',
  },
  quizOptionCorrect: {
    backgroundColor: '#e8f5e9',
    borderColor: '#4caf50',
  },
  quizOptionWrong: {
    backgroundColor: '#ffebee',
    borderColor: '#f44336',
  },
  quizOptionText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2f3542',
    textAlign: 'center',
  },

  // ===== RESULTS =====
  resultsContainer: {
    flex: 1,
    backgroundColor: '#e8f5e9',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  resultsTitle: {
    fontSize: 36,
    fontWeight: '800',
    color: '#2e7d32',
    marginBottom: 16,
  },
  resultsScore: {
    fontSize: 24,
    fontWeight: '700',
    color: '#388e3c',
    marginBottom: 40,
    textAlign: 'center',
  },
  resultsBtn: {
    backgroundColor: '#4caf50',
    paddingHorizontal: 30,
    paddingVertical: 16,
    borderRadius: 30,
  },
  resultsBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
});
