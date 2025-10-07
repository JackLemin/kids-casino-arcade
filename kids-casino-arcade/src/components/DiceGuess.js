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
    spendTokens(3);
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
      <h2>🎲 Dice Guess</h2>
      <div style={{ fontSize: "2rem", margin: "1rem 0" }}>
        <div style={{ fontSize: "0.8rem", color: "#888", marginBottom: "0.5rem", display: 'flex', justifyContent: 'space-between', width: '100%', maxWidth: '300px', margin: '0 auto 0.5rem' }}>
          <span>AI Difficulty: <strong style={{color: difficulty === 1 ? '#4CAF50' : difficulty === 2 ? '#FF9800' : '#f44336'}}>
            {difficulty === 1 ? "Easy" : difficulty === 2 ? "Medium" : "Hard"}
          </strong></span>
          <span>Streak: <strong>{ai.winStreak}</strong></span>
        </div>
        Guess the dice roll (1-6):
        <select
          value={guess}
          onChange={e => setGuess(Number(e.target.value))}
          style={{ marginLeft: "1em", fontSize: "1.2rem" }}
        >
          {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>
      <button className="casino-btn" onClick={rollDice} disabled={rolling}>
        {rolling ? "Rolling..." : "Roll Dice (3 tokens)"}
      </button>
      {rolled && (
        <div style={{ fontSize: "2.5rem", margin: "1rem 0" }}>🎲 {rolled}</div>
      )}
      <div style={{ marginTop: "1rem", fontWeight: "bold", color: "#ffd700" }}>{message}</div>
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
