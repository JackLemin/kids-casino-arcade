import React, { useState, useEffect } from 'react';
import * as tf from '@tensorflow/tfjs';
import { SlotNN, GeneticOptimizer, RewardPathfinder } from '../utils/ai';

const symbols = ["🍒", "🍋", "🔔", "⭐", "7️⃣", "🍀"];

export default function SmartSlotMachine({ tokens, addTokens, spendTokens }) {
  const [reels, setReels] = useState([0, 0, 0]);
  const [message, setMessage] = useState("");
  const [spinning, setSpinning] = useState(false);
  const [playerStats, setPlayerStats] = useState({
    spinsPerSession: 0,
    averageTokenBalance: tokens,
    winRate: 0.0,
    history: { wins: 0, total: 0 }
  });

  // Initialize AI components
  const [nn] = useState(() => new SlotNN());
  const [geneticOptimizer] = useState(() => new GeneticOptimizer());
  const [pathfinder] = useState(() => new RewardPathfinder());

  // Player state for neural network
  const [playerHistory, setPlayerHistory] = useState({
    inputs: [],  // Array of arrays, each inner array has 6 numbers
    outputs: []  // Array of arrays, each inner array has 3 numbers
  });

  // Initialize TensorFlow
  useEffect(() => {
    const initTF = async () => {
      await tf.ready();
      console.log('TensorFlow initialized');
    };
    initTF();
  }, []);

  useEffect(() => {
    // Update player stats
    setPlayerStats(prev => ({
      ...prev,
      averageTokenBalance: tokens,
      winRate: prev.history.total > 0 
        ? prev.history.wins / prev.history.total 
        : 0
    }));
  }, [tokens]);

  // Train neural network with player history
  useEffect(() => {
    if (playerHistory.inputs.length >= 10) {
      nn.train(playerHistory);
    }
  }, [playerHistory]);

  const updatePlayerHistory = (state, result) => {
    setPlayerHistory(prev => ({
      inputs: [...prev.inputs, state],
      outputs: [...prev.outputs, result]
    }));
  };

  const spin = async () => {
    if (spinning) return;
    if (tokens < 5) {
      setMessage("Not enough tokens! (5 needed)");
      return;
    }

    spendTokens(5);
    setSpinning(true);
    setPlayerStats(prev => ({
      ...prev,
      spinsPerSession: prev.spinsPerSession + 1
    }));

    // Get current state (last 2 spins concatenated)
    const currentState = [...reels, ...reels].slice(-6);
    
    // Get AI predictions
    const nnPrediction = nn.predict(currentState);
    
    // Get genetic optimizer suggestions
    const optimizedWeights = geneticOptimizer.evolve(playerStats);
    
    // Find optimal reward path
    const path = pathfinder.findOptimalPath(
      { x: 0, y: 0 },
      { x: 4, y: 4 }
    );

    // Combine AI predictions with randomness for engaging gameplay
    const aiInfluencedReels = nnPrediction.map(pred => 
      Math.floor(pred * symbols.length)
    );

    // Add some randomness to keep the game exciting
    const randomFactor = 0.3;
    const newReels = aiInfluencedReels.map(reel => 
      Math.random() < randomFactor
        ? Math.floor(Math.random() * symbols.length)
        : reel
    );

    setTimeout(() => {
      setReels(newReels);
      
      // Calculate wins using optimized weights
      let win = 0;
      if (newReels[0] === newReels[1] && newReels[1] === newReels[2]) {
        win = Math.floor(30 * optimizedWeights.weights[newReels[0]]);
        setMessage(`AI Jackpot! +${win} tokens!`);
      } else if (
        newReels[0] === newReels[1] ||
        newReels[1] === newReels[2] ||
        newReels[0] === newReels[2]
      ) {
        win = Math.floor(10 * optimizedWeights.weights[newReels[1]]);
        setMessage(`AI Match! +${win} tokens!`);
      } else {
        setMessage("AI suggests trying again!");
      }

      // Update history and add tokens
      if (win > 0) {
        addTokens(win);
        setPlayerStats(prev => ({
          ...prev,
          history: {
            wins: prev.history.wins + 1,
            total: prev.history.total + 1
          }
        }));
      } else {
        setPlayerStats(prev => ({
          ...prev,
          history: {
            ...prev.history,
            total: prev.history.total + 1
          }
        }));
      }

      // Update player history for neural network
      updatePlayerHistory(currentState, newReels);
      setSpinning(false);
    }, 900);
  };

  return (
    <div className="slot-machine">
      <h2>🤖 AI-Powered Slot Machine</h2>
      <div style={{ fontSize: "3rem", letterSpacing: "1.5rem", margin: "1rem 0" }}>
        {reels.map((i, idx) => (
          <span key={idx}>{symbols[i]}</span>
        ))}
      </div>
      <div style={{ fontSize: "0.9rem", color: "#aaa", marginBottom: "1rem" }}>
        AI Win Rate: {(playerStats.winRate * 100).toFixed(1)}%
      </div>
      <button 
        className="casino-btn" 
        onClick={spin} 
        disabled={spinning}
      >
        {spinning ? "AI Spinning..." : "AI Spin (5 tokens)"}
      </button>
      <div style={{ marginTop: "1rem", fontWeight: "bold", color: "#ffd700" }}>
        {message}
      </div>
    </div>
  );
}
