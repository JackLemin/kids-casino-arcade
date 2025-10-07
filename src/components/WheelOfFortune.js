import React, { useState } from "react";

const prizes = [
  { label: "+20", value: 20 },
  { label: "+10", value: 10 },
  { label: "Try Again", value: 0 },
  { label: "+5", value: 5 },
  { label: "Lose 5", value: -5 },
  { label: "+15", value: 15 },
  { label: "Try Again", value: 0 },
  { label: "+25", value: 25 },
];

const SEGMENTS = prizes.length;
const SEGMENT_ANGLE = 360 / SEGMENTS;

export default function WheelOfFortune({ tokens, addTokens, spendTokens }) {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [baseRotation, setBaseRotation] = useState(0);
  const [spinDuration, setSpinDuration] = useState(1.7); // seconds
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");
  // --- AI Prize Predictor ---
  const [aiPredictionIdx, setAiPredictionIdx] = useState(null);
  const [aiPredictionResult, setAiPredictionResult] = useState(null); // null = not checked, true/false = after spin
  // Helper to get label
  const aiPredictionLabel = aiPredictionIdx !== null ? prizes[aiPredictionIdx].label : "?";

  const spinWheel = () => {
    if (spinning) return;
    setMessage("");
    setResult(null);
    setAiPredictionResult(null); // reset result
    // --- AI makes a prediction ---
    const aiIdx = Math.floor(Math.random() * prizes.length);
    setAiPredictionIdx(aiIdx);
    if (spinning) return;
    setMessage("");
    setResult(null);
    if (tokens < 8) {
      setMessage("Not enough tokens! (8 needed)");
      return;
    }
    const allowed = spendTokens(8);
    if (allowed === false) {
      setMessage("Time for a healthy break!");
      return;
    }
    setSpinning(true);
    // Randomize spin duration (1.2s to 2.5s)
    const duration = 1.2 + Math.random() * 1.3;
    setSpinDuration(duration);
    // Randomize total spin angle: 4-8 full turns + random 0-360deg
    const minSpins = 4;
    const maxSpins = 8;
    const spins = minSpins + Math.floor(Math.random() * (maxSpins - minSpins + 1));
    const randomOffset = Math.random() * 360;
    const totalRotation = baseRotation + spins * 360 + randomOffset;
    requestAnimationFrame(() => {
      setRotation(totalRotation);
      setTimeout(() => {
        // Calculate winning segment based on where wheel lands
        const newBase = totalRotation % 360;
        setBaseRotation(newBase);
        const landedAngle = (360 - newBase) % 360;
        const idx = Math.floor(landedAngle / SEGMENT_ANGLE) % SEGMENTS;
        // Debug logging
        console.log({ totalRotation, newBase, landedAngle, idx, SEGMENT_ANGLE });
        setResult(idx);
        setSpinning(false);
        setRotation(newBase); // so next spin starts from here
        // --- AI prediction result ---
        if (aiPredictionIdx !== null) {
          setAiPredictionResult(idx === aiPredictionIdx);
        }
        const prize = prizes[idx];
        if (prize.value > 0) {
          addTokens(prize.value);
          setMessage(`You won ${prize.label} tokens!`);
        } else if (prize.value < 0) {
          spendTokens(-prize.value);
          setMessage("Oops! Lose 5 tokens!");
        } else {
          setMessage("Try again!");
        }
      }, duration * 1000);
    });
  };

  return (
    <div>
      <div className="wheel-of-fortune">
        <h2>🎡 Wheel of Fortune</h2>
        <div className="wheel-container">
          <div
            className="wheel"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? `transform ${spinDuration}s cubic-bezier(.17,.67,.83,.67)` : "none",
              position: 'relative',
            }}
          >
            {/* Render the pie slices as before */}
            {prizes.map((p, i) => {
              const angle = i * SEGMENT_ANGLE;
              return (
                <div
                  key={i}
                  className="wheel-segment"
                  style={{
                    transform: `rotate(${angle}deg) skewY(-${90 - SEGMENT_ANGLE}deg)`
                  }}
                />
              );
            })}
            {/* Render the labels at the edge, upright */}
            {prizes.map((p, i) => {
              const angle = i * SEGMENT_ANGLE + SEGMENT_ANGLE / 2;
              const radius = 150; // wheel radius
              const labelRadius = 120; // distance from center
              const rad = (angle - 90) * Math.PI / 180;
              const x = radius + labelRadius * Math.cos(rad);
              const y = radius + labelRadius * Math.sin(rad);
              return (
                <span
                  key={p.label + '-label'}
                  className="wheel-label-text"
                  style={{
                    position: 'absolute',
                    left: `${x}px`,
                    top: `${y}px`,
                    transform: `translate(-50%, -50%) rotate(${angle}deg)`,
                    fontSize: '1.15rem',
                    color: '#fff',
                    textShadow: '2px 2px 8px #222, 0 0 6px #ffd700',
                    fontWeight: 'bold',
                    width: '80px',
                    textAlign: 'center',
                    pointerEvents: 'none',
                    userSelect: 'none',
                    zIndex: 10,
                    background: 'rgba(0,0,0,0.15)',
                    borderRadius: '8px',
                    padding: '2px 0',
                  }}
                >
                  {p.label}
                </span>
              );
            })}
          </div>
          <div className="wheel-pointer">▼</div>
        </div>
        <button className="casino-btn" onClick={spinWheel} disabled={spinning}>
          {spinning ? "Spinning..." : "Spin the Wheel (8 tokens)"}
        </button>
        <div style={{ marginTop: "1rem", fontWeight: "bold", color: "#ffd700" }}>{message}</div>
        {/* --- AI Prediction UI --- */}
        <div style={{ marginTop: "0.5rem", color: "#7fffd4", fontWeight: 500, fontSize: "1.05rem" }}>
          {aiPredictionIdx !== null && (
            <>
              <span>🤖 AI predicts: <span style={{color:'#ffd700', fontWeight:700}}>{aiPredictionLabel}</span></span>
              {aiPredictionResult !== null && (
                <span style={{ marginLeft: '1.2em', color: aiPredictionResult ? '#00ff7f' : '#ff4c4c', fontWeight:700 }}>
                  {aiPredictionResult ? 'AI was correct! 🎉' : 'AI missed this time!'}
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

