import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  StatusBar
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Audio } from 'expo-av';
import TracingCanvas from '../components/TracingCanvas';
import vowelStrokes from '../akshara-data/vowelStrokes';
import { calculateStarRating } from '../akshara-utils/tracingHelpers';
import axios from 'axios';
import { API_BASE_URL } from '../config';

export default function TraceVowelGame({ navigation, route }) {
  const language = route?.params?.language || 'hindi';
  const [gameState, setGameState] = useState('select'); // select, trace, result
  const [selectedLetter, setSelectedLetter] = useState(null);
  const [starsMap, setStarsMap] = useState({});
  const [currentStars, setCurrentStars] = useState(0);
  const [startTime, setStartTime] = useState(0);
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    loadProgress();
  }, []);

  const loadProgress = async () => {
    try {
      const saved = await AsyncStorage.getItem(`trace_vowel_progress_${language}`);
      if (saved) setStarsMap(JSON.parse(saved));
    } catch (e) {
      console.log('Failed to load progress', e);
    }
  };

  const saveProgress = async (newStarsMap) => {
    try {
      await AsyncStorage.setItem(`trace_vowel_progress_${language}`, JSON.stringify(newStarsMap));
    } catch (e) {}
  };

  const playVowelSound = async (letterId) => {
    try {
      // In a real implementation we would have specific audio files for each letter
      // For now, let's just use generic success sound or mock it.
    } catch (e) {
      console.log('Audio error:', e);
    }
  };

  const handleStartTrace = (letter) => {
    setSelectedLetter(letter);
    setGameState('trace');
    setStartTime(Date.now());
    playVowelSound(letter.id);
  };

  const handleStrokeComplete = ({ accuracies }) => {
    const totalTime = Date.now() - startTime;
    
    // Average accuracy across all strokes
    let totalAcc = 0;
    let strokes = Object.keys(accuracies);
    strokes.forEach(k => totalAcc += accuracies[k]);
    const avgAccuracy = strokes.length > 0 ? (totalAcc / strokes.length) : 0;

    const newStars = calculateStarRating(avgAccuracy, totalTime, strokes.length);
    setCurrentStars(newStars);
    
    const newStarsMap = {
      ...starsMap,
      [selectedLetter.id]: Math.max(newStars, starsMap[selectedLetter.id] || 0)
    };
    
    setStarsMap(newStarsMap);
    saveProgress(newStarsMap);
    
    // Save points to backend (10 pts per star)
    try {
      AsyncStorage.getItem('userId').then(userId => {
        if (userId) {
          axios.post(`${API_BASE_URL}/api/scores`, {
            userId,
            gameType: 'trace-vowel',
            language,
            level: 1,
            score: newStars * 10,
            stars: newStars,
            correctAnswers: 1,
            totalQuestions: 1
          }).catch(e => console.log('Score track fail:', e));
        }
      });
    } catch(e){}

    setGameState('result');
  };

  if (gameState === 'select') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Trace the Swara</Text>
          <View style={{ width: 60 }} />
        </View>

        <ScrollView contentContainerStyle={styles.grid}>
          {vowelStrokes.map(v => (
            <TouchableOpacity 
              key={v.id} 
              style={[styles.letterCard, starsMap[v.id] && styles.letterCardCompleted]}
              onPress={() => handleStartTrace(v)}
            >
              <Text style={styles.letterText}>{v.letter}</Text>
              <View style={styles.starsRow}>
                {[...Array(3)].map((_, i) => (
                  <Text key={i} style={{ opacity: i < (starsMap[v.id] || 0) ? 1 : 0.2, fontSize: 16 }}>
                    ⭐
                  </Text>
                ))}
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (gameState === 'trace' && selectedLetter) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.traceHeader}>
          <TouchableOpacity onPress={() => setGameState('select')} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.traceTitle}>Trace beautifully!</Text>
        </View>
        
        <View style={styles.canvasWrapper}>
          <TracingCanvas 
            vowelData={selectedLetter}
            onComplete={handleStrokeComplete}
            resetKey={resetKey}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (gameState === 'result' && selectedLetter) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.resultContent}>
          <Text style={styles.hugeLetter}>{selectedLetter.letter}</Text>
          
          <View style={styles.resultStarsRow}>
            {[...Array(3)].map((_, i) => (
              <Text key={i} style={[styles.resultStar, { opacity: i < currentStars ? 1 : 0.2 }]}>
                ⭐
              </Text>
            ))}
          </View>
          
          <Text style={styles.resultMessage}>
            {currentStars === 3 ? "Perfect Tracing!" : currentStars === 2 ? "Great Job!" : "Good Try!"}
          </Text>

          <View style={styles.actionButtons}>
            <TouchableOpacity 
              style={styles.retryBtn}
              onPress={() => {
                setResetKey(k => k + 1);
                setStartTime(Date.now());
                setGameState('trace');
              }}
            >
              <Text style={styles.btnText}>Retry</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.nextBtn}
              onPress={() => {
                const idx = vowelStrokes.findIndex(v => v.id === selectedLetter.id);
                if (idx < vowelStrokes.length - 1) {
                  handleStartTrace(vowelStrokes[idx + 1]);
                } else {
                  setGameState('select');
                }
              }}
            >
              <Text style={styles.btnText}>Next→</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.menuBtn} onPress={() => setGameState('select')}>
            <Text style={styles.menuText}>Return to Swaras</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0C2A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    marginTop: 30,
  },
  backButton: {
    padding: 10,
    width: 60,
  },
  backText: {
    color: '#4ECDC4',
    fontSize: 16,
    fontWeight: 'bold',
  },
  title: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    padding: 20,
    paddingBottom: 50,
  },
  letterCard: {
    width: '30%',
    aspectRatio: 0.8,
    backgroundColor: '#1a1a40',
    margin: '1.5%',
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#303060',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterCardCompleted: {
    borderColor: '#4ECDC4',
    backgroundColor: 'rgba(78,205,196,0.1)',
  },
  letterText: {
    fontSize: 48,
    color: 'white',
    fontWeight: 'bold',
  },
  starsRow: {
    flexDirection: 'row',
    marginTop: 10,
  },
  traceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    marginTop: 30,
  },
  cancelBtn: {
    padding: 10,
  },
  cancelText: {
    color: '#FF6B6B',
    fontSize: 18,
  },
  traceTitle: {
    color: 'white',
    fontSize: 22,
    fontWeight: 'bold',
    marginLeft: 30,
  },
  canvasWrapper: {
    flex: 1,
    margin: 20,
    justifyContent: 'center',
  },
  resultContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  hugeLetter: {
    fontSize: 120,
    color: '#4ECDC4',
    fontWeight: 'bold',
  },
  resultStarsRow: {
    flexDirection: 'row',
    marginVertical: 30,
  },
  resultStar: {
    fontSize: 60,
    marginHorizontal: 10,
  },
  resultMessage: {
    fontSize: 32,
    color: 'white',
    fontWeight: 'bold',
    marginBottom: 40,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 20,
  },
  retryBtn: {
    backgroundColor: '#FFB142',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 30,
  },
  nextBtn: {
    backgroundColor: '#4ECDC4',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 30,
  },
  btnText: {
    color: '#0B0C2A',
    fontSize: 20,
    fontWeight: 'bold',
  },
  menuBtn: {
    marginTop: 30,
  },
  menuText: {
    color: '#8892b0',
    fontSize: 18,
    textDecorationLine: 'underline',
  }
});
