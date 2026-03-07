import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LEVELS } from '../data/gameData';

const STORAGE_KEY = 'akshara_progress';

export default function AksharaLevelSelect({ navigation, route }) {
  const { language } = route.params;
  const [progress, setProgress] = useState({ completed: [], stars: {} });

  useEffect(() => {
    loadProgress();
    const unsub = navigation.addListener('focus', loadProgress);
    return unsub;
  }, [navigation, language]);

  const loadProgress = async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const all = JSON.parse(raw);
        setProgress(all[language] || { completed: [], stars: {} });
      }
    } catch {}
  };

  const highestCompleted = progress.completed.length;
  const totalStars = Object.values(progress.stars).reduce((a, b) => a + b, 0);
  const isUnlocked = (level) => highestCompleted >= level.unlockRequirement;
  const stages = [...new Set(LEVELS.map(l => l.stage))];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🧙‍♂️ Akshara Magic Lab</Text>
        <View style={{ width: 50 }} />
      </View>

      <View style={styles.statsRow}>
        <Text style={styles.stat}>⭐ {totalStars}/{LEVELS.length * 3}</Text>
        <Text style={styles.stat}>✅ {highestCompleted}/{LEVELS.length}</Text>
        <Text style={styles.stat}>{language === 'hindi' ? 'Hindi' : 'Telugu'}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {stages.map(stage => (
          <View key={stage}>
            <Text style={styles.stageLabel}>— {stage} —</Text>
            {LEVELS.filter(l => l.stage === stage).map(level => {
              const unlocked = isUnlocked(level);
              const completed = progress.completed.includes(level.id);
              const stars = progress.stars[level.id] || 0;

              return (
                <TouchableOpacity
                  key={level.id}
                  style={[
                    styles.levelCard,
                    { borderColor: unlocked ? level.color : '#333' },
                    !unlocked && styles.locked,
                  ]}
                  disabled={!unlocked}
                  onPress={() =>
                    navigation.navigate('AksharaGame', { levelId: level.id, language })
                  }
                >
                  <View style={[styles.emojiCircle, { backgroundColor: unlocked ? level.color : '#333' }]}>
                    <Text style={styles.emoji}>{unlocked ? level.emoji : '🔒'}</Text>
                  </View>
                  <View style={styles.levelInfo}>
                    <Text style={[styles.levelName, !unlocked && { color: '#555' }]}>
                      Level {level.id}: {level.name}
                    </Text>
                    <Text style={[styles.levelDesc, !unlocked && { color: '#444' }]}>
                      {level.description}
                    </Text>
                    {completed && (
                      <Text style={styles.starsText}>
                        {[1, 2, 3].map(s => (s <= stars ? '⭐' : '☆')).join('')}
                      </Text>
                    )}
                  </View>
                  {unlocked && !completed && (
                    <Text style={[styles.badge, { backgroundColor: level.color }]}>PLAY</Text>
                  )}
                  {stars === 3 && <Text style={[styles.badge, { backgroundColor: '#eab308' }]}>★ MAX</Text>}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0C2A' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, paddingTop: 50, backgroundColor: '#1a1a40',
  },
  backText: { color: '#4ECDC4', fontSize: 16 },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  statsRow: {
    flexDirection: 'row', justifyContent: 'space-around',
    paddingVertical: 12, backgroundColor: '#131440',
  },
  stat: { color: '#ccc', fontSize: 14 },
  scroll: { padding: 16 },
  stageLabel: {
    color: '#8892b0', fontSize: 14, textAlign: 'center',
    marginTop: 20, marginBottom: 10,
  },
  levelCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#1a1a40', borderRadius: 14,
    borderWidth: 2, padding: 14, marginBottom: 12,
  },
  locked: { opacity: 0.5 },
  emojiCircle: {
    width: 50, height: 50, borderRadius: 25,
    justifyContent: 'center', alignItems: 'center', marginRight: 14,
  },
  emoji: { fontSize: 24 },
  levelInfo: { flex: 1 },
  levelName: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 3 },
  levelDesc: { color: '#8892b0', fontSize: 12 },
  starsText: { marginTop: 4, fontSize: 14 },
  badge: {
    color: '#fff', fontSize: 11, fontWeight: 'bold',
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, overflow: 'hidden',
    marginLeft: 8,
  },
});
