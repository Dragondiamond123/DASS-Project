import React from 'react';
import { motion } from 'framer-motion';
import { LEVELS } from '../data/gameData';

export default function LevelSelectScreen({ onSelectLevel, onBack, completedLevels, levelStars, playerName, language, onChangeLanguage }) {
  const stages = [...new Set(LEVELS.map(l => l.stage))];
  const totalStars = Object.values(levelStars).reduce((a, b) => a + b, 0);
  const maxStars = LEVELS.length * 3;
  const highestCompleted = completedLevels.length;

  const isUnlocked = (level) => highestCompleted >= level.unlockRequirement;

  return (
    <motion.div
      className="level-select-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      {/* Player bar */}
      <div className="ls-player-bar">
        <div className="ls-player-info">
          <span className="ls-avatar">👤</span>
          <span className="ls-player-name">{playerName}</span>
        </div>
        <div className="ls-lang-toggle">
          <button
            className={`ls-lang-btn ${language === 'hindi' ? 'active' : ''}`}
            onClick={() => onChangeLanguage('hindi')}
          >Hindi</button>
          <button
            className={`ls-lang-btn ${language === 'telugu' ? 'active' : ''}`}
            onClick={() => onChangeLanguage('telugu')}
          >Telugu</button>
        </div>
        <button className="ls-logout-btn" onClick={onBack}>Logout</button>
      </div>

      <div className="ls-header">
        <span className="ls-title">Choose Level</span>
        <div className="ls-stats">
          <span className="ls-stat">⭐ {totalStars}/{maxStars}</span>
          <span className="ls-stat">✅ {highestCompleted}/{LEVELS.length}</span>
        </div>
      </div>

      {stages.map(stage => (
        <div key={stage} className="stage-section">
          <div className="stage-label">— {stage} —</div>
          <div className="level-grid">
            {LEVELS.filter(l => l.stage === stage).map((level, i) => {
              const unlocked = isUnlocked(level);
              const completed = completedLevels.includes(level.id);
              const stars = levelStars[level.id] || 0;
              const isCurrent = unlocked && !completed;

              return (
                <motion.div
                  key={level.id}
                  className={`level-card ${!unlocked ? 'locked' : ''} ${completed ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}
                  onClick={() => unlocked && onSelectLevel(level)}
                  whileHover={unlocked ? { scale: 1.03 } : {}}
                  whileTap={unlocked ? { scale: 0.97 } : {}}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                >
                  <div className="lc-header">
                    <span className="lc-num">Level {level.id}</span>
                    {unlocked ? (
                      <span className="lc-emoji">{level.emoji}</span>
                    ) : (
                      <span className="lc-lock">🔒</span>
                    )}
                  </div>
                  <div className="lc-name">{level.name}</div>
                  <div className="lc-desc">{level.description}</div>
                  {completed && (
                    <div className="lc-stars">
                      {[1, 2, 3].map(s => (
                        <span key={s} className={s <= stars ? '' : 'star-empty'}>⭐</span>
                      ))}
                    </div>
                  )}
                  {isCurrent && <span className="lc-badge new-badge">PLAY</span>}
                  {stars === 3 && <span className="lc-badge best-badge">★ MAX</span>}
                </motion.div>
              );
            })}
          </div>
        </div>
      ))}
    </motion.div>
  );
}
