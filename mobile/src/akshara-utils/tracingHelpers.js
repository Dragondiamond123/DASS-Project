import { svgPathProperties } from 'svg-path-properties';

export function samplePath(pathString, numSamples = 200) {
  const properties = new svgPathProperties(pathString);
  const totalLength = properties.getTotalLength();
  const points = [];
  for (let i = 0; i <= numSamples; i++) {
    const t = (i / numSamples) * totalLength;
    const pt = properties.getPointAtLength(t);
    points.push({ x: pt.x, y: pt.y, t });
  }
  return { points, totalLength };
}

export function getClosestPointOnPath(sampledPoints, cursorX, cursorY) {
  let best = null;
  let bestDist = Infinity;

  for (const p of sampledPoints) {
    const dx = p.x - cursorX;
    const dy = p.y - cursorY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < bestDist) {
      bestDist = dist;
      best = p;
    }
  }

  return best ? { x: best.x, y: best.y, t: best.t, distance: bestDist } : null;
}

export function isNearStartPoint(cursorX, cursorY, startPoint, radius = 35) {
  const dx = cursorX - startPoint.x;
  const dy = cursorY - startPoint.y;
  return Math.sqrt(dx * dx + dy * dy) <= radius;
}

export function isStrokeComplete(tracedLength, totalLength, threshold = 0.80) {
  if (totalLength <= 0) return 0;
  const completion = Math.min(1, Math.max(0, tracedLength / totalLength));
  return completion >= threshold;
}

export function calculateStarRating(avgAccuracy, totalTimeMs, strokeCount) {
  const timePerStroke = totalTimeMs / (strokeCount || 1) / 1000;
  let stars = 3;
  if (avgAccuracy > 20) stars--;
  if (avgAccuracy > 35) stars--;
  if (timePerStroke > 15) stars--;
  return Math.max(1, Math.min(3, stars));
}
