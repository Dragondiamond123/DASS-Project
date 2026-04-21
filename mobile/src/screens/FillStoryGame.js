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
  Dimensions
} from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL, API_TIMEOUT } from '../config';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const UI_TEXT = {
  hindi: {
    title: 'कहानी भरो!',
    subtitle: 'खाली जगह भरो और मज़ेदार कहानी पढ़ो!',
    play: 'खेलो ▶',
    back: '← वापस',
    loading: 'लोड हो रहा है...',
    noStories: 'कोई कहानी नहीं मिली',
    fillBlanks: 'खाली जगह भरो!',
    chooseWord: 'सही शब्द चुनो:',
    correct: 'सही! 🎉',
    wrong: 'फिर कोशिश करो! 😊',
    storyComplete: 'कहानी पूरी हुई!',
    score: 'अंक',
    hint: '💡 संकेत',
    greatJob: 'शाबाश! 🌟',
    playAgain: 'फिर से खेलो',
    nextStory: 'अगली कहानी →',
    backToHub: '← वापस',
  },
  telugu: {
    title: 'కథ నింపండి!',
    subtitle: 'ఖాళీలు నింపి మజా కథ చదవండి!',
    play: 'ఆడండి ▶',
    back: '← వెనక్కి',
    loading: 'లోడ్ అవుతోంది...',
    noStories: 'కథలు దొరకలేదు',
    fillBlanks: 'ఖాళీలు నింపండి!',
    chooseWord: 'సరైన పదం ఎంచుకోండి:',
    correct: 'సరిగ్గా! 🎉',
    wrong: 'మళ్ళీ ప్రయత్నించండి! 😊',
    storyComplete: 'కథ పూర్తయింది!',
    score: 'స్కోర్',
    hint: '💡 సూచన',
    greatJob: 'భలే! 🌟',
    playAgain: 'మళ్ళీ ఆడండి',
    nextStory: 'తర్వాత కథ →',
    backToHub: '← వెనక్కి',
  }
};

const CARD_COLORS = [
  { bg: '#6d28d9', border: '#8b5cf6' },
  { bg: '#be185d', border: '#f472b6' },
  { bg: '#0369a1', border: '#38bdf8' },
  { bg: '#b45309', border: '#fbbf24' },
  { bg: '#047857', border: '#34d399' },
];

const STORY_EMOJIS = ['🐦', '🐱', '🐒', '🌧️', '🐘'];

const MASCOT_STATES = {
  thinking: '🤔',
  happy: '😄',
  excited: '🤩',
  encouraging: '😊',
  celebrating: '🥳'
};

export default function FillStoryGame({ navigation }) {
  const [language, setLanguage] = useState('hindi');
  const [phase, setPhase] = useState('hub'); // 'hub' | 'game'
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Game state
  const [selectedLevel, setSelectedLevel] = useState(null);
  const [storyData, setStoryData] = useState(null);
  const [storyTitle, setStoryTitle] = useState('');
  const [filledBlanks, setFilledBlanks] = useState({});
  const [activeBlank, setActiveBlank] = useState(null);
  const [score, setScore] = useState(0);
  const [mascotState, setMascotState] = useState('thinking');
  const [feedback, setFeedback] = useState(null);
  const [storyComplete, setStoryComplete] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [wrongShake, setWrongShake] = useState(null);
  const [attempts, setAttempts] = useState({});

  const shakeAnim = useRef(new Animated.Value(0)).current;

  const t = UI_TEXT[language] || UI_TEXT.hindi;

  useEffect(() => {
    const loadLang = async () => {
      const lang = await AsyncStorage.getItem('userLanguage');
      if (lang) setLanguage(lang);
    };
    loadLang();
  }, []);

  useEffect(() => {
    fetchLevels();
  }, [language]);

  const fetchLevels = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(`${API_BASE_URL}/api/fill-story/${language}`, { timeout: API_TIMEOUT });
      if (res.data.success) {
        setLevels(res.data.levels);
      }
    } catch (err) {
      console.error('Error fetching fill-story levels:', err);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleLanguageSwitch = async (lang) => {
    setLanguage(lang);
    await AsyncStorage.setItem('userLanguage', lang);
  };

  const handlePlay = async (level) => {
    setLoading(true);
    setSelectedLevel(level);
    try {
      const res = await axios.get(`${API_BASE_URL}/api/fill-story/${language}/${level}`, { timeout: API_TIMEOUT });
      if (res.data.success) {
        setStoryData(res.data.gameData);
        setStoryTitle(res.data.title);
        setFilledBlanks({});
        setScore(0);
        setStoryComplete(false);
        setFeedback(null);
        setAttempts({});
        setMascotState('thinking');
        const blankIds = Object.keys(res.data.gameData.blanks);
        if (blankIds.length > 0) setActiveBlank(blankIds[0]);
        setPhase('game');
      }
    } catch (err) {
      console.error('Error fetching story:', err);
    } finally {
      setLoading(false);
    }
  };

  const difficultyLabel = (d) => {
    if (language === 'hindi') {
      return d === 'easy' ? 'आसान' : d === 'medium' ? 'मध्यम' : 'कठिन';
    }
    return d === 'easy' ? 'సులభం' : d === 'medium' ? 'మధ్యస్థం' : 'కఠినం';
  };

  // Parse story template
  const parseStory = useCallback(() => {
    if (!storyData) return [];
    const regex = /\{\{(blank_\d+)\}\}/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(storyData.storyTemplate)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: 'text', content: storyData.storyTemplate.slice(lastIndex, match.index) });
      }
      parts.push({ type: 'blank', id: match[1] });
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < storyData.storyTemplate.length) {
      parts.push({ type: 'text', content: storyData.storyTemplate.slice(lastIndex) });
    }
    return parts;
  }, [storyData]);

  const handleBlankClick = (blankId) => {
    if (filledBlanks[blankId]) return;
    setActiveBlank(blankId);
    setShowHint(false);
    setMascotState('thinking');
  };

  const triggerWrongShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const handleOptionClick = (blankId, option) => {
    const blank = storyData.blanks[blankId];
    if (!blank) return;

    if (option === blank.correctAnswer) {
      const isFirstAttempt = !attempts[blankId];
      setAttempts(prev => ({ ...prev, [blankId]: (prev[blankId] || 0) + 1 }));
      setFeedback({ type: 'correct', blankId });
      setMascotState('happy');

      if (isFirstAttempt) setScore(prev => prev + 10);

      setTimeout(() => {
        setFilledBlanks(prev => {
          const updated = { ...prev, [blankId]: option };
          const allBlankIds = Object.keys(storyData.blanks);
          const allFilled = allBlankIds.every(id => updated[id]);

          if (allFilled) {
            setTimeout(() => {
              setStoryComplete(true);
              setMascotState('celebrating');
            }, 600);
          } else {
            const nextBlank = allBlankIds.find(id => !updated[id]);
            if (nextBlank) setTimeout(() => setActiveBlank(nextBlank), 500);
          }
          return updated;
        });
        setFeedback(null);
      }, 700);
    } else {
      setAttempts(prev => ({ ...prev, [blankId]: (prev[blankId] || 0) + 1 }));
      setFeedback({ type: 'wrong', blankId });
      setWrongShake(option);
      setMascotState('encouraging');
      triggerWrongShake();
      setTimeout(() => {
        setFeedback(null);
        setWrongShake(null);
      }, 800);
    }
  };

  const handlePlayAgain = () => {
    setFilledBlanks({});
    setScore(0);
    setStoryComplete(false);
    setFeedback(null);
    setAttempts({});
    setMascotState('thinking');
    if (storyData) {
      const blankIds = Object.keys(storyData.blanks);
      if (blankIds.length > 0) setActiveBlank(blankIds[0]);
    }
  };

  const handleNextStory = () => {
    const nextLevel = selectedLevel + 1;
    handlePlay(nextLevel);
  };

  const storyParts = parseStory();
  const blankIds = storyData ? Object.keys(storyData.blanks) : [];
  const filledCount = Object.keys(filledBlanks).length;
  const totalBlanks = blankIds.length;

  // ========================
  // HUB VIEW
  // ========================
  if (phase === 'hub') {
    return (
      <View style={styles.hubContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#0f0a2a" />

        {/* Topbar */}
        <View style={styles.hubTopbar}>
          <TouchableOpacity style={styles.hubBackBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.hubBackBtnText}>{t.back}</Text>
          </TouchableOpacity>
          <View style={styles.hubLangToggle}>
            <TouchableOpacity
              style={[styles.hubLangBtn, language === 'hindi' && styles.hubLangBtnActive]}
              onPress={() => handleLanguageSwitch('hindi')}
            >
              <Text style={[styles.hubLangBtnText, language === 'hindi' && styles.hubLangBtnTextActive]}>🇮🇳 हिंदी</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.hubLangBtn, language === 'telugu' && styles.hubLangBtnActive]}
              onPress={() => handleLanguageSwitch('telugu')}
            >
              <Text style={[styles.hubLangBtnText, language === 'telugu' && styles.hubLangBtnTextActive]}>🇮🇳 తెలుగు</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Header */}
        <View style={styles.hubHeader}>
          <Text style={styles.hubMascot}>📖</Text>
          <Text style={styles.hubTitle}>{t.title}</Text>
          <Text style={styles.hubSubtitle}>{t.subtitle}</Text>
        </View>

        <ScrollView contentContainerStyle={styles.hubScroll}>
          {loading ? (
            <ActivityIndicator size="large" color="#a855f7" style={{ marginTop: 40 }} />
          ) : error || levels.length === 0 ? (
            <View style={styles.hubEmpty}>
              <Text style={styles.hubEmptyEmoji}>📚</Text>
              <Text style={styles.hubEmptyText}>{t.noStories}</Text>
            </View>
          ) : (
            levels.map((lvl, idx) => {
              const colorScheme = CARD_COLORS[idx % CARD_COLORS.length];
              const emoji = STORY_EMOJIS[idx % STORY_EMOJIS.length];
              return (
                <TouchableOpacity
                  key={lvl.id}
                  style={[styles.hubCard, { backgroundColor: colorScheme.bg, borderColor: colorScheme.border }]}
                  onPress={() => handlePlay(lvl.level)}
                  activeOpacity={0.85}
                >
                  <View style={styles.hubCardTop}>
                    <Text style={styles.hubCardEmoji}>{emoji}</Text>
                    <View style={styles.hubCardLevelBadge}>
                      <Text style={styles.hubCardLevelText}>{lvl.level}</Text>
                    </View>
                  </View>
                  <Text style={styles.hubCardTitle}>{lvl.title}</Text>
                  <Text style={styles.hubCardDesc}>{lvl.description}</Text>
                  <View style={styles.hubCardBottom}>
                    <Text style={[styles.hubCardDiff, lvl.difficulty === 'easy' && { color: '#34d399' }, lvl.difficulty === 'hard' && { color: '#f87171' }]}>
                      {difficultyLabel(lvl.difficulty)}
                    </Text>
                    <Text style={styles.hubCardPlayBtn}>{t.play}</Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      </View>
    );
  }

  // ========================
  // LOADING STATE
  // ========================
  if (loading) {
    return (
      <View style={[styles.hubContainer, { alignItems: 'center', justifyContent: 'center' }]}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color="#a855f7" />
        <Text style={{ color: '#fff', marginTop: 14, fontSize: 16 }}>{t.loading}</Text>
      </View>
    );
  }

  // ========================
  // STORY COMPLETE OVERLAY
  // ========================
  if (storyComplete) {
    return (
      <View style={styles.completeContainer}>
        <StatusBar barStyle="light-content" />
        <Text style={styles.completeStars}>⭐⭐⭐⭐⭐</Text>
        <Text style={styles.completeTitle}>{t.storyComplete}</Text>
        <Text style={styles.completeSubtitle}>{t.greatJob}</Text>
        <View style={styles.completeScoreWrap}>
          <Text style={styles.completeScoreLabel}>{t.score}</Text>
          <Text style={styles.completeScoreValue}>{score}</Text>
        </View>

        {/* Full story preview */}
        <ScrollView style={styles.completeStoryPreview} contentContainerStyle={{ padding: 16 }}>
          <Text style={styles.completeStoryText}>
            {storyParts.map((part, i) => {
              if (part.type === 'text') return <Text key={i}>{part.content}</Text>;
              return (
                <Text key={part.id} style={styles.completeHighlight}>
                  {filledBlanks[part.id]}
                </Text>
              );
            })}
          </Text>
        </ScrollView>

        <View style={styles.completeActions}>
          <TouchableOpacity style={styles.completeReplayBtn} onPress={handlePlayAgain}>
            <Text style={styles.completeReplayBtnText}>{t.playAgain}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.completeNextBtn} onPress={handleNextStory}>
            <Text style={styles.completeNextBtnText}>{t.nextStory}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.completeBackBtn} onPress={() => setPhase('hub')}>
          <Text style={styles.completeBackBtnText}>{t.backToHub}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ========================
  // GAME VIEW
  // ========================
  if (!storyData) {
    return (
      <View style={[styles.hubContainer, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: '#fff', fontSize: 16 }}>Story not found</Text>
        <TouchableOpacity style={styles.hubBackBtn} onPress={() => setPhase('hub')}>
          <Text style={styles.hubBackBtnText}>{t.backToHub}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.gameContainer}>
      <StatusBar barStyle="light-content" />

      {/* Top Bar */}
      <View style={styles.gameTopbar}>
        <TouchableOpacity style={styles.gameBackBtn} onPress={() => setPhase('hub')}>
          <Text style={styles.gameBackBtnText}>{t.backToHub}</Text>
        </TouchableOpacity>
        <Text style={styles.gameStoryTitle} numberOfLines={1}>{storyTitle}</Text>
        <View style={styles.gameScoreBadge}>
          <Text style={styles.gameScoreLabel}>{t.score}</Text>
          <Text style={styles.gameScoreValue}>{score}</Text>
        </View>
      </View>

      {/* Progress */}
      <View style={styles.gameProgressWrap}>
        <View style={styles.gameProgressBar}>
          <View style={[styles.gameProgressFill, { width: totalBlanks > 0 ? `${(filledCount / totalBlanks) * 100}%` : '0%' }]} />
        </View>
        <Text style={styles.gameProgressText}>{filledCount}/{totalBlanks}</Text>
      </View>

      {/* Mascot */}
      <View style={styles.gameMascot}>
        <Text style={styles.gameMascotFace}>{MASCOT_STATES[mascotState]}</Text>
        {storyData.mascot && <Text style={styles.gameMascotChar}>{storyData.mascot}</Text>}
      </View>

      <ScrollView contentContainerStyle={styles.gameScroll}>
        {/* Story Text */}
        <View style={styles.gameStoryArea}>
          <Text style={styles.gameStoryText}>
            {storyParts.map((part, i) => {
              if (part.type === 'text') {
                return <Text key={i} style={styles.gameStoryWord}>{part.content}</Text>;
              }
              const isFilled = !!filledBlanks[part.id];
              const isActive = activeBlank === part.id && !isFilled;
              const isCorrectFlash = feedback?.blankId === part.id && feedback?.type === 'correct';

              return (
                <Text
                  key={part.id}
                  style={[
                    styles.gameBlank,
                    isFilled && styles.gameBlankFilled,
                    isActive && styles.gameBlankActive,
                    isCorrectFlash && styles.gameBlankCorrectFlash,
                  ]}
                  onPress={() => handleBlankClick(part.id)}
                >
                  {isFilled ? (
                    <Text style={styles.gameFilledWord}>{filledBlanks[part.id]} ✨</Text>
                  ) : (
                    <Text style={styles.gameBlankUnderline}>___</Text>
                  )}
                </Text>
              );
            })}
          </Text>
        </View>

        {/* Options */}
        {activeBlank && !filledBlanks[activeBlank] && storyData.blanks[activeBlank] && (
          <Animated.View style={[styles.gameOptionsArea, { transform: [{ translateX: shakeAnim }] }]}>
            <Text style={styles.gameChooseLabel}>{t.chooseWord}</Text>

            <TouchableOpacity style={styles.gameHintBtn} onPress={() => setShowHint(!showHint)}>
              <Text style={styles.gameHintBtnText}>{t.hint}</Text>
            </TouchableOpacity>

            {showHint && (
              <View style={styles.gameHintBox}>
                <Text style={styles.gameHintText}>{storyData.blanks[activeBlank].hint}</Text>
              </View>
            )}

            <View style={styles.gameOptionsGrid}>
              {storyData.blanks[activeBlank].options.map((option, idx) => {
                const decoEmojis = ['🌸', '⭐', '🌈', '🎵'];
                const isCorrectGlow = feedback?.type === 'correct' && option === storyData.blanks[activeBlank].correctAnswer;
                const isWrongShaking = wrongShake === option;

                return (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.gameOptionBtn,
                      isCorrectGlow && styles.gameOptionBtnCorrect,
                      isWrongShaking && styles.gameOptionBtnWrong,
                    ]}
                    onPress={() => handleOptionClick(activeBlank, option)}
                    disabled={feedback?.type === 'correct'}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.gameOptionText}>{option}</Text>
                    <Text style={styles.gameOptionDeco}>{decoEmojis[idx % 4]}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {feedback && (
              <View style={[styles.gameFeedbackToast, feedback.type === 'correct' ? styles.gameFeedbackCorrect : styles.gameFeedbackWrong]}>
                <Text style={styles.gameFeedbackText}>
                  {feedback.type === 'correct' ? t.correct : t.wrong}
                </Text>
              </View>
            )}
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // ===== HUB =====
  hubContainer: {
    flex: 1,
    backgroundColor: '#0f0a2a',
  },
  hubTopbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 44,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  hubBackBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  hubBackBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  hubLangToggle: {
    flexDirection: 'row',
    gap: 6,
  },
  hubLangBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  hubLangBtnActive: {
    backgroundColor: '#a855f7',
  },
  hubLangBtnText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    fontWeight: '600',
  },
  hubLangBtnTextActive: {
    color: '#fff',
  },
  hubHeader: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  hubMascot: {
    fontSize: 40,
  },
  hubTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    marginTop: 4,
  },
  hubSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 4,
  },
  hubScroll: {
    padding: 16,
    paddingBottom: 40,
  },
  hubEmpty: {
    alignItems: 'center',
    marginTop: 40,
  },
  hubEmptyEmoji: {
    fontSize: 50,
  },
  hubEmptyText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
    marginTop: 10,
  },
  hubCard: {
    borderRadius: 20,
    borderWidth: 2,
    padding: 18,
    marginBottom: 14,
  },
  hubCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  hubCardEmoji: {
    fontSize: 32,
  },
  hubCardLevelBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubCardLevelText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 14,
  },
  hubCardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  hubCardDesc: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    lineHeight: 18,
    marginBottom: 10,
  },
  hubCardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hubCardDiff: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fbbf24',
  },
  hubCardPlayBtn: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    overflow: 'hidden',
  },

  // ===== GAME =====
  gameContainer: {
    flex: 1,
    backgroundColor: '#0f0a2a',
  },
  gameTopbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 44,
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 8,
  },
  gameBackBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  gameBackBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
  gameStoryTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
  },
  gameScoreBadge: {
    backgroundColor: 'rgba(168,85,247,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(168,85,247,0.4)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    gap: 4,
  },
  gameScoreLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    fontWeight: '600',
  },
  gameScoreValue: {
    color: '#fbbf24',
    fontSize: 14,
    fontWeight: '800',
  },
  gameProgressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 6,
  },
  gameProgressBar: {
    flex: 1,
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  gameProgressFill: {
    height: '100%',
    backgroundColor: '#a855f7',
    borderRadius: 4,
  },
  gameProgressText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    fontWeight: '600',
  },
  gameMascot: {
    alignItems: 'center',
    marginVertical: 4,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  gameMascotFace: {
    fontSize: 36,
  },
  gameMascotChar: {
    fontSize: 28,
  },
  gameScroll: {
    padding: 16,
    paddingBottom: 40,
  },
  gameStoryArea: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 16,
  },
  gameStoryText: {
    fontSize: 20,
    lineHeight: 36,
    color: '#e2e8f0',
  },
  gameStoryWord: {
    color: '#e2e8f0',
  },
  gameBlank: {
    color: '#a855f7',
    fontWeight: '700',
  },
  gameBlankFilled: {
    color: '#34d399',
  },
  gameBlankActive: {
    backgroundColor: 'rgba(168,85,247,0.15)',
    borderRadius: 6,
    paddingHorizontal: 4,
  },
  gameBlankCorrectFlash: {
    backgroundColor: 'rgba(52,211,153,0.2)',
  },
  gameFilledWord: {
    color: '#34d399',
    fontWeight: '700',
  },
  gameBlankUnderline: {
    color: '#a855f7',
    fontWeight: '700',
    textDecorationLine: 'underline',
    textDecorationStyle: 'dashed',
  },

  // Options
  gameOptionsArea: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  gameChooseLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  gameHintBtn: {
    alignSelf: 'center',
    backgroundColor: 'rgba(251,191,36,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.3)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 10,
  },
  gameHintBtnText: {
    color: '#fbbf24',
    fontWeight: '600',
    fontSize: 13,
  },
  gameHintBox: {
    backgroundColor: 'rgba(251,191,36,0.08)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  gameHintText: {
    color: '#fbbf24',
    fontSize: 14,
    textAlign: 'center',
  },
  gameOptionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  gameOptionBtn: {
    backgroundColor: 'rgba(168,85,247,0.12)',
    borderWidth: 2,
    borderColor: 'rgba(168,85,247,0.3)',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
    minWidth: (SCREEN_WIDTH - 80) / 2,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  gameOptionBtnCorrect: {
    backgroundColor: 'rgba(52,211,153,0.2)',
    borderColor: '#34d399',
  },
  gameOptionBtnWrong: {
    backgroundColor: 'rgba(248,113,113,0.2)',
    borderColor: '#f87171',
  },
  gameOptionText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  gameOptionDeco: {
    fontSize: 14,
  },
  gameFeedbackToast: {
    marginTop: 14,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 18,
    alignSelf: 'center',
  },
  gameFeedbackCorrect: {
    backgroundColor: 'rgba(52,211,153,0.2)',
    borderWidth: 1,
    borderColor: '#34d399',
  },
  gameFeedbackWrong: {
    backgroundColor: 'rgba(248,113,113,0.2)',
    borderWidth: 1,
    borderColor: '#f87171',
  },
  gameFeedbackText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },

  // ===== COMPLETE =====
  completeContainer: {
    flex: 1,
    backgroundColor: '#0f0a2a',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  completeStars: {
    fontSize: 28,
    marginBottom: 10,
  },
  completeTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fbbf24',
    marginBottom: 6,
  },
  completeSubtitle: {
    fontSize: 20,
    color: '#a855f7',
    fontWeight: '700',
    marginBottom: 16,
  },
  completeScoreWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  completeScoreLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
  },
  completeScoreValue: {
    color: '#fbbf24',
    fontSize: 32,
    fontWeight: '800',
  },
  completeStoryPreview: {
    maxHeight: 200,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    width: '100%',
    marginBottom: 20,
  },
  completeStoryText: {
    fontSize: 16,
    lineHeight: 26,
    color: '#e2e8f0',
  },
  completeHighlight: {
    color: '#34d399',
    fontWeight: '700',
  },
  completeActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  completeReplayBtn: {
    backgroundColor: 'rgba(168,85,247,0.2)',
    borderWidth: 1,
    borderColor: '#a855f7',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
  },
  completeReplayBtnText: {
    color: '#a855f7',
    fontWeight: '700',
    fontSize: 14,
  },
  completeNextBtn: {
    backgroundColor: '#a855f7',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
  },
  completeNextBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  completeBackBtn: {
    marginTop: 6,
  },
  completeBackBtnText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 14,
    fontWeight: '600',
  },
});
