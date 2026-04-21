import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { View, Animated, Dimensions } from 'react-native';
import Svg, { Path, Circle, Text, G, Defs, LinearGradient, Stop } from 'react-native-svg';
import {
  samplePath,
  getClosestPointOnPath,
  isNearStartPoint,
  isStrokeComplete
} from '../akshara-utils/tracingHelpers';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const HIT_TOLERANCE = 35; 
const START_RADIUS = 40;  
const COMPLETION_THRESHOLD = 0.80;

const ORIG_VIEWBOX_W = 250;
const ORIG_VIEWBOX_H = 300;

export default function TracingCanvas({ vowelData, onComplete, showHint, resetKey }) {
  const [activeStrokeIndex, setActiveStrokeIndex] = useState(0);
  const [completedStrokes, setCompletedStrokes] = useState(new Set());
  const [tracedLengths, setTracedLengths] = useState({});
  const [totalLengths, setTotalLengths] = useState({});
  const [offPath, setOffPath] = useState(false);
  const [sparkles, setSparkles] = useState([]);

  const sampledPaths = useRef({});
  const isDrawing = useRef(false);
  const tracedLengthRef = useRef({});
  const accuracySum = useRef({});
  const accuracyCount = useRef({});

  // Layout scale calculation
  const [layoutScale, setLayoutScale] = useState(1);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const strokes = useMemo(() => vowelData?.strokes || [], [vowelData?.strokes]);

  useEffect(() => {
    setActiveStrokeIndex(0);
    setCompletedStrokes(new Set());
    setTracedLengths({});
    setOffPath(false);
    setSparkles([]);
    tracedLengthRef.current = {};
    accuracySum.current = {};
    accuracyCount.current = {};
    isDrawing.current = false;

    const lengths = {};
    sampledPaths.current = {};

    strokes.forEach((s) => {
      const { points, totalLength } = samplePath(s.path, 300);
      lengths[s.id] = totalLength;
      sampledPaths.current[s.id] = points;
      tracedLengthRef.current[s.id] = 0;
      accuracySum.current[s.id] = 0;
      accuracyCount.current[s.id] = 0;
    });
    setTotalLengths(lengths);

  }, [vowelData, resetKey]);

  const getActiveStroke = useCallback(() => {
    if (activeStrokeIndex >= strokes.length) return null;
    return strokes[activeStrokeIndex];
  }, [activeStrokeIndex, strokes]);

  const handlePointerDown = useCallback((e) => {
    const stroke = getActiveStroke();
    if (!stroke) return;
    
    // Scale real touch coordinates back to SVG coordinates
    const x = e.nativeEvent.locationX / layoutScale;
    const y = e.nativeEvent.locationY / layoutScale;

    const nearStart = isNearStartPoint(x, y, stroke.startPoint, START_RADIUS);
    const sampled = sampledPaths.current[stroke.id];
    const closest = sampled ? getClosestPointOnPath(sampled, x, y) : null;
    const onPath = closest && closest.distance <= HIT_TOLERANCE;

    if (nearStart || (onPath && tracedLengthRef.current[stroke.id] > 0)) {
      isDrawing.current = true;
      setOffPath(false);
    }
  }, [getActiveStroke, layoutScale]);

  const handlePointerMove = useCallback((e) => {
    if (!isDrawing.current) return;
    const stroke = getActiveStroke();
    if (!stroke) return;

    const x = e.nativeEvent.locationX / layoutScale;
    const y = e.nativeEvent.locationY / layoutScale;
    const sampled = sampledPaths.current[stroke.id];
    if (!sampled) return;

    const closest = getClosestPointOnPath(sampled, x, y);
    if (!closest) return;

    if (closest.distance > HIT_TOLERANCE) {
      setOffPath(true);
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true })
      ]).start();
      return;
    }

    setOffPath(false);
    const currentTraced = tracedLengthRef.current[stroke.id] || 0;
    const totalLen = totalLengths[stroke.id] || 1;

    if (closest.t >= currentTraced - totalLen * 0.05) {
      const newTraced = Math.max(currentTraced, closest.t);
      tracedLengthRef.current[stroke.id] = newTraced;

      accuracySum.current[stroke.id] += closest.distance;
      accuracyCount.current[stroke.id] += 1;

      setTracedLengths((prev) => ({ ...prev, [stroke.id]: newTraced }));

      if (isStrokeComplete(newTraced, totalLen, COMPLETION_THRESHOLD)) {
        completeStroke(stroke.id);
      }
    }
  }, [getActiveStroke, totalLengths, layoutScale]);

  const handlePointerUp = useCallback(() => {
    isDrawing.current = false;
    setOffPath(false);
  }, []);

  const completeStroke = useCallback((strokeId) => {
    isDrawing.current = false;
    setCompletedStrokes((prev) => new Set([...prev, strokeId]));

    const total = totalLengths[strokeId] || 0;
    tracedLengthRef.current[strokeId] = total;
    setTracedLengths((prev) => ({ ...prev, [strokeId]: total }));

    const nextIndex = activeStrokeIndex + 1;
    if (nextIndex >= strokes.length) {
      setTimeout(() => {
        const accuracies = {};
        strokes.forEach((s) => {
          const count = accuracyCount.current[s.id] || 1;
          accuracies[s.id] = (accuracySum.current[s.id] || 0) / count;
        });
        onComplete?.({ accuracies });
      }, 500);
    } else {
      setActiveStrokeIndex(nextIndex);
    }
  }, [activeStrokeIndex, strokes, totalLengths, onComplete]);

  if (!vowelData) return null;

  return (
    <Animated.View 
      style={{
        width: '100%',
        aspectRatio: ORIG_VIEWBOX_W / ORIG_VIEWBOX_H,
        backgroundColor: '#ffffff',
        borderRadius: 20,
        overflow: 'hidden',
        borderWidth: 2,
        borderColor: offPath ? '#ef4444' : '#e2e8f0',
        transform: [{ translateX: shakeAnim }]
      }}
      onLayout={(e) => {
        const { width } = e.nativeEvent.layout;
        setLayoutScale(width / ORIG_VIEWBOX_W);
      }}
      onTouchStart={handlePointerDown}
      onTouchMove={handlePointerMove}
      onTouchEnd={handlePointerUp}
      onTouchCancel={handlePointerUp}
    >
      <Svg viewBox={vowelData.viewBox} width="100%" height="100%">
        <Defs>
          <LinearGradient id="tracedGradient" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#22c55e" />
            <Stop offset="1" stopColor="#f59e0b" />
          </LinearGradient>
        </Defs>

        {/* Background Guide Character */}
        <Text
          x="125"
          y="180"
          fontSize="140"
          fontWeight="bold"
          fill="#f1f5f9"
          textAnchor="middle"
        >
          {vowelData.letter}
        </Text>

        {/* Ghost Outlines */}
        {strokes.map((s) => (
          <Path
            key={`ghost-${s.id}`}
            d={s.path}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="20"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        {strokes.map((s, i) => {
          const isCompleted = completedStrokes.has(s.id);
          const isActive = i === activeStrokeIndex && !isCompleted;
          const traced = tracedLengths[s.id] || 0;
          const total = totalLengths[s.id] || 1;

          return (
            <G key={`stroke-${s.id}`}>
              {/* Active Guide */}
              {isActive && (
                <Path
                  d={s.path}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="20"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.3}
                />
              )}

              {/* Progress */}
              {(isActive || isCompleted) && (
                <Path
                  d={s.path}
                  fill="none"
                  stroke={isCompleted ? 'url(#tracedGradient)' : '#3b82f6'}
                  strokeWidth="20"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={total}
                  strokeDashoffset={isCompleted ? 0 : total - traced}
                />
              )}

              {/* Pulse Dot */}
              {isActive && traced < total * 0.1 && (
                <Circle
                  cx={s.startPoint.x}
                  cy={s.startPoint.y}
                  r="14"
                  fill="#7c3aed"
                  opacity={0.8}
                />
              )}

              {/* Number Badge */}
              <G>
                <Circle
                  cx={s.startPoint.x + (s.direction === '→' ? -22 : 22)}
                  cy={s.startPoint.y - 20}
                  r="12"
                  fill={isCompleted ? '#22c55e' : '#7c3aed'}
                />
                <Text
                  x={s.startPoint.x + (s.direction === '→' ? -22 : 22)}
                  y={s.startPoint.y - 15}
                  fill="#ffffff"
                  fontSize="14"
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  {isCompleted ? '✓' : s.id}
                </Text>
              </G>

              {/* Direction Arrow */}
              {isActive && (
                <Text
                  x={s.startPoint.x + (s.direction === '→' ? 22 : -22)}
                  y={s.startPoint.y + 6}
                  fontSize="20"
                  fill="#7c3aed"
                  opacity="0.8"
                  textAnchor="middle"
                >
                  {s.direction}
                </Text>
              )}
            </G>
          );
        })}
      </Svg>
    </Animated.View>
  );
}
