import React, { useState, useRef, useEffect, useMemo } from 'react';
import './StrokeRecorder.css';

export default function StrokeRecorder() {
  const [letter, setLetter] = useState('क');
  const [letterId, setLetterId] = useState('ka');
  const [strokes, setStrokes] = useState([]);
  const [currentPathPoints, setCurrentPathPoints] = useState([]);
  
  const svgRef = useRef(null);
  const isDrawing = useRef(false);

  // Get coords relative to SVG ViewBox
  const getCoords = (e) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX || (e.touches && e.touches[0].clientX);
    pt.y = e.clientY || (e.touches && e.touches[0].clientY);
    if (pt.x === undefined || pt.y === undefined) return null;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    const coords = getCoords(e);
    if (!coords) return;
    isDrawing.current = true;
    setCurrentPathPoints([{ x: Math.round(coords.x), y: Math.round(coords.y) }]);
  };

  const handlePointerMove = (e) => {
    e.preventDefault();
    if (!isDrawing.current) return;
    const coords = getCoords(e);
    if (!coords) return;

    setCurrentPathPoints((prev) => [
      ...prev,
      { x: Math.round(coords.x), y: Math.round(coords.y) },
    ]);
  };

  const handlePointerUp = (e) => {
    e.preventDefault();
    if (!isDrawing.current || currentPathPoints.length === 0) return;
    isDrawing.current = false;

    // Convert points to SVG Path string
    const d = currentPathPoints
      .map((p, i) => (i === 0 ? `M ${p.x},${p.y}` : `L ${p.x},${p.y}`))
      .join(' ');

    const newStroke = {
      id: strokes.length + 1,
      label: `Stroke ${strokes.length + 1}`,
      path: d,
      direction: '↓',
      startPoint: currentPathPoints[0],
    };

    setStrokes((prev) => [...prev, newStroke]);
    setCurrentPathPoints([]);
  };

  const undoLastStroke = () => {
    setStrokes((prev) => prev.slice(0, -1));
  };

  const clearAll = () => {
    setStrokes([]);
  };

  const updateStrokeData = (id, field, value) => {
    setStrokes((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  const generatedJSON = useMemo(() => {
    const obj = {
      id: letterId,
      letter: letter,
      viewBox: '0 0 250 300',
      strokes: strokes.map(s => ({
        id: s.id,
        label: s.label,
        path: s.path,
        direction: s.direction,
        startPoint: s.startPoint
      }))
    };
    return JSON.stringify(obj, null, 2) + ',';
  }, [letter, letterId, strokes]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedJSON);
    alert('Copied to clipboard!');
  };

  return (
    <div className="stroke-recorder">
      <div className="recorder-header">
        <h2>✍️ Letter Stroke Recorder</h2>
        <p>Draw on the canvas to generate exact SVG paths for tracing games.</p>
      </div>

      <div className="recorder-layout">
        <div className="recorder-left">
          <div className="control-group">
            <label>Letter Character</label>
            <input
              type="text"
              value={letter}
              onChange={(e) => setLetter(e.target.value)}
              placeholder="e.g. क"
            />
          </div>
          <div className="control-group">
            <label>Letter ID (English)</label>
            <input
              type="text"
              value={letterId}
              onChange={(e) => setLetterId(e.target.value)}
              placeholder="e.g. ka"
            />
          </div>

          <div className="canvas-container">
            <svg
              ref={svgRef}
              className="drawing-svg"
              viewBox="0 0 250 300"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              onPointerCancel={handlePointerUp}
            >
              {/* Background Guide Character */}
              <text x="125" y="160" className="bg-text">
                {letter}
              </text>

              {/* Already drawn strokes */}
              {strokes.map((s) => (
                <g key={s.id}>
                  <path d={s.path} className="drawn-path" />
                  <circle cx={s.startPoint.x} cy={s.startPoint.y} r="6" fill="#10b981" />
                  <text x={s.startPoint.x + 10} y={s.startPoint.y - 5} fill="#10b981" fontSize="14">
                    {s.id}
                  </text>
                </g>
              ))}

              {/* Currently drawing stroke */}
              {currentPathPoints.length > 0 && (
                <path
                  d={currentPathPoints
                    .map((p, i) => (i === 0 ? `M ${p.x},${p.y}` : `L ${p.x},${p.y}`))
                    .join(' ')}
                  className="active-path"
                />
              )}
            </svg>
          </div>

          <div className="actions">
            <button className="btn undo" onClick={undoLastStroke} disabled={strokes.length === 0}>
              ↩️ Undo 
            </button>
            <button className="btn clear" onClick={clearAll} disabled={strokes.length === 0}>
              🗑️ Clear
            </button>
          </div>
        </div>

        <div className="recorder-right">
          <div className="config-panel">
            <h3>Stroke Configuration ({strokes.length})</h3>
            <div className="stroke-list">
              {strokes.map((s) => (
                <div key={s.id} className="stroke-item">
                  <span className="stroke-id">#{s.id}</span>
                  <input
                    type="text"
                    value={s.label}
                    onChange={(e) => updateStrokeData(s.id, 'label', e.target.value)}
                    placeholder="Stroke label"
                  />
                  <select
                    value={s.direction}
                    onChange={(e) => updateStrokeData(s.id, 'direction', e.target.value)}
                  >
                    <option value="↓">↓ Down</option>
                    <option value="↑">↑ Up</option>
                    <option value="→">→ Right</option>
                    <option value="←">← Left</option>
                    <option value="↘">↘ Down-Right</option>
                    <option value="↙">↙ Down-Left</option>
                    <option value="↗">↗ Up-Right</option>
                    <option value="↖">↖ Up-Left</option>
                    <option value="●">● Dot</option>
                  </select>
                </div>
              ))}
              {strokes.length === 0 && (
                <p style={{ color: '#94a3b8', fontSize: 14 }}>Draw on the canvas to add strokes.</p>
              )}
            </div>
          </div>

          <div className="json-panel">
            <h3>JSON Output</h3>
            <button className="btn copy" onClick={copyToClipboard}>
              📋 Copy to Clipboard
            </button>
            <textarea
              className="json-output"
              value={generatedJSON}
              readOnly
            />
          </div>
        </div>
      </div>
    </div>
  );
}
