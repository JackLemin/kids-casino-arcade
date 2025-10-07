import React, { useState, useEffect } from "react";
import { DiceAI } from "../utils/ai";

export default function DiceGuess({ tokens, addTokens, spendTokens }) {
  const [guess, setGuess] = useState(1);
  const [rolled, setRolled] = useState(null);
  const [message, setMessage] = useState("");
  const [rolling, setRolling] = useState(false);
  const [ai] = useState(() => new DiceAI());
  const [difficulty, setDifficulty] = useState(1);
  const [suggestion, setSuggestion] = useState(null);
  const [animDice, setAnimDice] = useState(1);

  // Dice animation effect
  useEffect(() => {
    let interval;
    if (rolling) {
      interval = setInterval(() => {
        setAnimDice(Math.floor(Math.random() * 6) + 1);
      }, 80);
    } else {
      setAnimDice(1);
    }
    return () => clearInterval(interval);
  }, [rolling]);


  useEffect(() => {
    // Train AI periodically
    const trainInterval = setInterval(() => {
      ai.train();
    }, 30000); // Train every 30 seconds if there's new data
    
    return () => clearInterval(trainInterval);
  }, [ai]);

  const rollDice = async () => {
    if (tokens < 3) {
      setMessage("Not enough tokens! (3 needed)");
      return;
    }
    const allowed = spendTokens(3);
    if (allowed === false) {
      setMessage("Time to take a break!");
      return;
    }
    setRolling(true);
    setTimeout(async () => {
      const dice = await ai.getNextRoll(guess);
      setRolled(dice);
      const isCorrect = dice === guess;
      const isClose = Math.abs(dice - guess) === 1;
      
      if (isCorrect) {
        addTokens(18);
        setMessage("Amazing! +18 tokens!");
      } else if (isClose) {
        addTokens(6);
        setMessage("So close! +6 tokens!");
      } else {
        setMessage("Try again!");
      }
      
      // Update AI
      ai.addToHistory(guess, dice, isCorrect);
      ai.updateDifficulty();
      setDifficulty(ai.difficultyLevel);
      
      // Get AI suggestion for next round
      const nextGuess = ai.getSuggestion();
      setSuggestion(nextGuess);
      setRolling(false);
    }, 800);
  };

  return (
    <div className="dice-guess">
      <h2>🎲 Dice Guesser</h2>
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '16px',
        marginBottom: '0.5rem',
        fontSize: '1rem'
      }}>
        <span style={{ background: '#222', color: '#ffd700', borderRadius: 6, padding: '4px 10px', fontWeight: 600 }}>
          AI Difficulty: {difficulty} / 3
        </span>
        <span
          style={{ background: '#222', color: '#00ff99', borderRadius: 6, padding: '4px 10px', fontWeight: 600 }}
          title="AI adapts based on your win rate and near-misses. Higher skill = higher difficulty!"
        >
          Skill: {(ai.playerSkill ? (ai.playerSkill * 100).toFixed(0) : 'N/A')}%
        </span>
      </div>
      <div style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>
        Guess the dice roll (1-6):
      </div>
      <div style={{ display: "flex", justifyContent: "center", gap: "12px", marginBottom: "1rem" }}>
        {[1, 2, 3, 4, 5, 6].map(num => (
          <button
            key={num}
            className={`casino-btn${guess === num ? " active selected-dice" : ""}`}
            onClick={() => setGuess(num)}
            disabled={rolling}
            style={guess === num ? {
              background: '#ffd700',
              color: '#222',
              fontWeight: 'bold',
              border: '2px solid #ffd700',
              boxShadow: '0 0 10px #ffd700',
              transform: 'scale(1.12)'
            } : {}}
          >
            {num}
          </button>
        ))}
      </div>
      <button className="casino-btn" onClick={rollDice} disabled={rolling}>
        {rolling ? "Rolling..." : "Roll (3 tokens)"}
      </button>
      <div style={{ marginTop: "1rem", fontWeight: "bold", color: "#ffd700" }}>{message}</div>
      <div style={{ marginTop: "1.2rem", minHeight: 60, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        {rolling ? (
          <div style={{ fontSize: '3.2rem', color: '#fff', transition: 'all 0.2s', filter: 'drop-shadow(0 0 8px #2196F3)' }}>
            🎲 <strong>{animDice}</strong>
          </div>
        ) : (
          rolled !== null && (
            <div style={{ fontSize: '2.8rem', color: '#fff', transition: 'all 0.2s', filter: 'drop-shadow(0 0 8px #ffd700)' }}>
              🎲 <strong>{rolled}</strong>
            </div>
          )
        )}
      </div>
      {suggestion && !rolling && (
        <div style={{ 
          marginTop: "0.5rem", 
          color: "#2196F3", 
          fontSize: "0.9rem",
          background: 'rgba(33, 150, 243, 0.1)',
          padding: '8px',
          borderRadius: '4px',
          border: '1px solid rgba(33, 150, 243, 0.2)'
        }}>
          🤖 AI Suggests: Try <strong>{suggestion}</strong>!
          <div style={{ fontSize: '0.8rem', color: '#666', marginTop: '4px' }}>
            (Based on pattern analysis of {ai.history.length} previous rolls)
          </div>
        </div>
      )}
    </div>
  );
}
