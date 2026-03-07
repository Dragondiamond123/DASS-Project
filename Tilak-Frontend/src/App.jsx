import React, { useState, useCallback, useRef, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import BackgroundShapes from './components/BackgroundShapes';
import WelcomeScreen from './components/WelcomeScreen';
import LevelSelectScreen from './components/LevelSelectScreen';
import GameBoard from './components/GameBoard';
import LevelComplete from './components/LevelComplete';
import GameOverOverlay from './components/GameOverOverlay';
import SettingsPanel from './components/SettingsPanel';
import { LEVELS, WRONG_MESSAGES, CORRECT_MESSAGES } from './data/gameData';
import { generateRound, calcStars, calcScore, resetUsedPrompts } from './utils/gameHelpers';
import { playCorrect, playWrong, playLevelUp, playCombo, playGameOver } from './utils/sounds';
import { completeLevel as apiCompleteLevel, updateLanguage as apiUpdateLanguage } from './utils/api';

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// Per-language progress helper
const emptyProgress = () => ({ completed: [], stars: {} });

export default function App() {
  // Screens: 'welcome' | 'levels' | 'playing' | 'levelComplete' | 'gameOver'
  const [screen, setScreen] = useState('welcome');
  const [language, setLanguage] = useState('hindi');
  const [playerName, setPlayerName] = useState('Player');
  const [playerId, setPlayerId] = useState(null);

  // Per-language level progress: { hindi: { completed: [], stars: {} }, telugu: { completed: [], stars: {} } }
  const [langProgress, setLangProgress] = useState({ hindi: emptyProgress(), telugu: emptyProgress() });

  // Current game state
  const [currentLevel, setCurrentLevel] = useState(null);
  const [round, setRound] = useState(null);
  const [currentRound, setCurrentRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [lives, setLives] = useState(5);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [disabled, setDisabled] = useState(false);

  // Feedback
  const [showWrong, setShowWrong] = useState(false);
  const [wrongMsg, setWrongMsg] = useState('');
  const [showCorrect, setShowCorrect] = useState(false);
  const [correctMsg, setCorrectMsg] = useState('');
  const [sparkleKey, setSparkleKey] = useState(0);

  // Settings
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState({ sound: true, music: false, animations: true });

  // Refs
  const totalRoundsRef = useRef(0);

  // Convenience: current language's progress
  const completedLevels = langProgress[language]?.completed || [];
  const levelStars = langProgress[language]?.stars || {};

  // ─── Restore session from localStorage ───
  useEffect(() => {
    const saved = localStorage.getItem('akshara_session');
    if (saved) {
      try {
        const session = JSON.parse(saved);
        if (session.playerId) {
          setPlayerId(session.playerId);
          setPlayerName(session.playerName);
          setLanguage(session.language || 'hindi');
          setLangProgress(session.langProgress || { hindi: emptyProgress(), telugu: emptyProgress() });
          setScreen('levels');
        }
      } catch { }
    }
  }, []);

  const saveSession = useCallback((player) => {
    // Build per-language progress from flat levelsCompleted (legacy) or per-language structure
    let progress = { hindi: emptyProgress(), telugu: emptyProgress() };

    if (player.langProgress) {
      // New per-language structure from backend
      progress = {
        hindi: {
          completed: (player.langProgress.hindi || []).map(l => l.levelId),
          stars: Object.fromEntries((player.langProgress.hindi || []).map(l => [l.levelId, l.stars])),
        },
        telugu: {
          completed: (player.langProgress.telugu || []).map(l => l.levelId),
          stars: Object.fromEntries((player.langProgress.telugu || []).map(l => [l.levelId, l.stars])),
        },
      };
    } else if (player.levelsCompleted?.length) {
      // Legacy flat structure: assign to current language
      const lang = player.language || 'hindi';
      progress[lang] = {
        completed: player.levelsCompleted.map(l => l.levelId),
        stars: Object.fromEntries(player.levelsCompleted.map(l => [l.levelId, l.stars])),
      };
    }

    setPlayerId(player._id);
    setPlayerName(player.playerName);
    const lang = player.language || 'hindi';
    setLanguage(lang);
    setLangProgress(progress);

    localStorage.setItem('akshara_session', JSON.stringify({
      playerId: player._id,
      playerName: player.playerName,
      language: lang,
      langProgress: progress,
    }));
  }, []);

  // ─── AUTH callback from WelcomeScreen ───
  const handleAuth = useCallback((player) => {
    saveSession(player);
    setScreen('levels');
  }, [saveSession]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('akshara_session');
    setPlayerId(null);
    setPlayerName('Player');
    setLangProgress({ hindi: emptyProgress(), telugu: emptyProgress() });
    setScreen('welcome');
  }, []);

  // ─── START LEVEL ───
  const startLevel = useCallback((level) => {
    resetUsedPrompts();
    setCurrentLevel(level);
    setCurrentRound(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setLives(level.lives);
    setCorrectCount(0);
    setTotalAttempts(0);
    totalRoundsRef.current = level.rounds;
    setDisabled(false);

    const newRound = generateRound(level, language);
    setRound(newRound);
    setCurrentRound(1);
    setScreen('playing');
  }, [language]);

  // ─── ADVANCE TO NEXT ROUND ───
  const advanceRound = useCallback((wasCorrect) => {
    const updatedCorrect = wasCorrect ? correctCount + 1 : correctCount;

    if (currentRound >= totalRoundsRef.current) {
      // Level complete!
      playLevelUp();
      const stars = calcStars(updatedCorrect, totalRoundsRef.current);
      const lvlId = currentLevel.id;
      const lang = language;

      setLangProgress(prev => {
        const langData = prev[lang] || emptyProgress();
        const newCompleted = langData.completed.includes(lvlId)
          ? langData.completed
          : [...langData.completed, lvlId];
        const newStars = { ...langData.stars, [lvlId]: Math.max(langData.stars[lvlId] || 0, stars) };
        const updated = { ...prev, [lang]: { completed: newCompleted, stars: newStars } };

        // Persist to localStorage
        const session = JSON.parse(localStorage.getItem('akshara_session') || '{}');
        localStorage.setItem('akshara_session', JSON.stringify({ ...session, langProgress: updated }));
        return updated;
      });

      // API call
      if (playerId) {
        apiCompleteLevel(playerId, {
          levelId: lvlId,
          language: lang,
          score,
          stars,
          accuracy: Math.round((updatedCorrect / totalRoundsRef.current) * 100),
          bestStreak: Math.max(bestStreak, streak),
          roundsPlayed: totalRoundsRef.current,
          correct: updatedCorrect,
          wrong: totalRoundsRef.current - updatedCorrect,
        }).catch(() => { });
      }

      setScreen('levelComplete');
      return;
    }

    setDisabled(false);
    const newRound = generateRound(currentLevel, language);
    setRound(newRound);
    setCurrentRound(prev => prev + 1);
  }, [currentRound, currentLevel, language, correctCount, score, bestStreak, streak, playerId]);

  // ─── HANDLE OPTION SELECTION ───
  const handleSelect = useCallback((option) => {
    if (disabled) return;
    setDisabled(true);
    setTotalAttempts(prev => prev + 1);

    if (option.correct) {
      playCorrect();
      const newStreak = streak + 1;
      setStreak(newStreak);
      if (newStreak > bestStreak) setBestStreak(newStreak);
      if (newStreak >= 3) playCombo();

      const points = calcScore(1, newStreak, currentLevel.id);
      setScore(prev => prev + points);
      setCorrectCount(prev => prev + 1);

      setCorrectMsg(pick(CORRECT_MESSAGES));
      setShowCorrect(true);
      setSparkleKey(prev => prev + 1);

      setTimeout(() => {
        setShowCorrect(false);
        advanceRound(true);
      }, 800);
    } else {
      // ─── WRONG → show feedback then ADVANCE to next question ───
      playWrong();
      setStreak(0);
      setWrongMsg(pick(WRONG_MESSAGES));
      setShowWrong(true);

      if (currentLevel.penalty) {
        setLives(prev => {
          const newLives = prev - 1;
          if (newLives <= 0) {
            setTimeout(() => {
              playGameOver();
              setShowWrong(false);
              setScreen('gameOver');
            }, 900);
          }
          return newLives;
        });
      }

      setTimeout(() => {
        setShowWrong(false);
        setLives(currentLives => {
          if (currentLives > 0 || !currentLevel.penalty) {
            advanceRound(false);
          }
          return currentLives; // read-only — don't change the value
        });
      }, 900);
    }
  }, [disabled, streak, bestStreak, currentLevel, lives, advanceRound]);

  const handleNextLevel = useCallback(() => {
    const nextIdx = LEVELS.findIndex(l => l.id === currentLevel.id) + 1;
    if (nextIdx < LEVELS.length) {
      startLevel(LEVELS[nextIdx]);
    } else {
      setScreen('levels');
    }
  }, [currentLevel, startLevel]);

  const handleChangeLanguage = useCallback(async (lang) => {
    setLanguage(lang);
    if (playerId) {
      apiUpdateLanguage(playerId, lang).catch(() => { });
    }
    const session = JSON.parse(localStorage.getItem('akshara_session') || '{}');
    localStorage.setItem('akshara_session', JSON.stringify({ ...session, language: lang }));
  }, [playerId]);

  return (
    <div className="app-container">
      <BackgroundShapes />

      <AnimatePresence mode="wait">
        {screen === 'welcome' && (
          <WelcomeScreen key="welcome" onAuth={handleAuth} />
        )}

        {screen === 'levels' && (
          <LevelSelectScreen
            key="levels"
            onSelectLevel={startLevel}
            onBack={handleLogout}
            completedLevels={completedLevels}
            levelStars={levelStars}
            playerName={playerName}
            language={language}
            onChangeLanguage={handleChangeLanguage}
          />
        )}

        {screen === 'playing' && currentLevel && round && (
          <GameBoard
            key="playing"
            level={currentLevel}
            round={round}
            currentRound={currentRound}
            totalRounds={totalRoundsRef.current}
            score={score}
            streak={streak}
            lives={lives}
            maxLives={currentLevel.lives}
            wrongMsg={wrongMsg}
            correctMsg={correctMsg}
            showWrong={showWrong}
            showCorrect={showCorrect}
            sparkleKey={sparkleKey}
            disabled={disabled}
            onSelect={handleSelect}
            onBack={() => setScreen('levels')}
            onSettings={() => setShowSettings(true)}
          />
        )}
      </AnimatePresence>

      <LevelComplete
        show={screen === 'levelComplete'}
        level={currentLevel || LEVELS[0]}
        stars={calcStars(correctCount, totalRoundsRef.current)}
        score={score}
        correct={correctCount}
        total={totalRoundsRef.current}
        bestStreak={bestStreak}
        onNext={handleNextLevel}
        onLevels={() => setScreen('levels')}
      />

      <GameOverOverlay
        show={screen === 'gameOver'}
        score={score}
        onRetry={() => currentLevel && startLevel(currentLevel)}
        onQuit={() => setScreen('levels')}
      />

      <SettingsPanel
        show={showSettings}
        onClose={() => setShowSettings(false)}
        settings={settings}
        onUpdateSettings={setSettings}
      />
    </div>
  );
}
