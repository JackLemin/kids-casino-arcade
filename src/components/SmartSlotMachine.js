import React, { useState, useEffect, useRef } from 'react';
import * as tf from '@tensorflow/tfjs';
import { SlotNN, GeneticOptimizer } from '../utils/ai';
import './SlotMachine.css';

const symbols = ["🍒", "🍋", "🔔", "⭐", "7️⃣", "🍀"];

export default function SmartSlotMachine({ tokens, addTokens, spendTokens }) {
  const [reels, setReels] = useState([0, 0, 0]);
  const [spinningReels, setSpinningReels] = useState([false, false, false]);
  const [reelPositions, setReelPositions] = useState([0, 0, 0]);
  const spinIntervals = useRef([]);
  const aiModel = useRef(null);
  const aiOptimizer = useRef(null);
  const [spinning, setSpinning] = useState(false);
  const [message, setMessage] = useState("");
  const [showWinLine, setShowWinLine] = useState(false);
  const [nn] = useState(() => new SlotNN());
  const [optimizer] = useState(() => new GeneticOptimizer());
  const [gaSuggestion, setGaSuggestion] = useState(null);
  
  const [playerHistory, setPlayerHistory] = useState({
    inputs: [],  // Array of arrays, each inner array has 6 numbers
    outputs: []  // Array of arrays, each inner array has 3 numbers
  });
  
  const [playerStats, setPlayerStats] = useState({
    winStreak: 0,
    lossStreak: 0,
    history: { wins: 0, total: 0 }
  });

  useEffect(() => {
    // Initialize AI components when component mounts
    const initAI = async () => {
      await tf.ready();
      aiModel.current = new SlotNN();
      aiOptimizer.current = new GeneticOptimizer();
    };
    initAI();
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

  const updatePlayerHistory = (state, finalSymbols) => {
    setPlayerHistory(prev => {
      const newHistory = {
        inputs: [...prev.inputs, state],
        outputs: [...prev.outputs, finalSymbols]
      };
      
      // Train model if we have enough data
      if (newHistory.inputs.length >= 10) {
        const trainAI = async () => {
          const inputTensor = tf.tensor2d(newHistory.inputs);
          const outputTensor = tf.tensor2d(newHistory.outputs);
          await nn.train(inputTensor, outputTensor);
          inputTensor.dispose();
          outputTensor.dispose();
        };
        trainAI();
      }
      
      return newHistory;
    });
  };

  const spin = async () => {
    if (spinning || tokens < 5) {
      setMessage("Not enough tokens! (5 needed)");
      return;
    }

    setShowWinLine(false);
    const allowed = spendTokens(5);
    if (allowed === false) {
      setMessage("Time for a break! The game is paused.");
      return;
    }
    setSpinning(true);
    setPlayerStats(prev => ({
      ...prev,
      spinsPerSession: prev.spinsPerSession + 1
    }));

    // --- GA: Evolve population and get suggestion ---
    let gaBestChromosome = optimizer.evolve(playerStats);
    if (gaBestChromosome && gaBestChromosome.weights) {
      // Suggest the symbol with the highest weight
      const bestSymbolIdx = gaBestChromosome.weights.indexOf(Math.max(...gaBestChromosome.weights));
      setGaSuggestion(symbols[bestSymbolIdx]);
    } else {
      setGaSuggestion(null);
    }
    // --- END GA ---

    setSpinningReels([true, true, true]);
    const spinDurations = [2000, 2500, 3000];
    
    // Calculate final positions first
    const finalPositions = reels.map(() => Math.floor(Math.random() * symbols.length));
    setReels(finalPositions);
    
    // Start spinning animation from current positions
    setReelPositions(reels);
    spinIntervals.current = spinDurations.map((_, index) => {
      return setInterval(() => {
        setReelPositions(prev => {
          const newPositions = [...prev];
          newPositions[index] = (newPositions[index] + 1) % symbols.length;
          return newPositions;
        });
      }, 50);
    });

    // Calculate win probability using AI
    const currentState = [...reels, ...reels].slice(-6);
    const prediction = aiModel.current.predict(currentState);
    
    // Optimize final positions based on prediction
    const bestChromosome = aiOptimizer.current.evolve(playerStats);
    const finalSymbols = bestChromosome.weights.slice(0, 3).map(w => 
      Math.random() < 0.7 ? Math.floor(Math.random() * symbols.length) : Math.floor(w * symbols.length)
    );

    // Stop each reel at different times
    spinDurations.forEach((duration, reelIndex) => {
      setTimeout(() => {
        clearInterval(spinIntervals.current[reelIndex]);
        setSpinningReels(prev => {
          const newSpinning = [...prev];
          newSpinning[reelIndex] = false;
          return newSpinning;
        });
        // Stop at the final position
        setReelPositions(prev => {
          const newPositions = [...prev];
          newPositions[reelIndex] = finalSymbols[reelIndex];
          return newPositions;
        });
      }, duration);
    });

    // Animated spin sequence
    setTimeout(() => {
      setReels(finalSymbols);
      
      // Calculate rewards
      let win = 0;
      let baseReward = 0;
      
      // Check for matches
      if (finalSymbols[0] === finalSymbols[1] && finalSymbols[1] === finalSymbols[2]) {
        baseReward = finalSymbols[0] === 4 ? 100 : 50; // 100 for 777, 50 for other triples
      } else if (finalSymbols[0] === finalSymbols[1] || finalSymbols[1] === finalSymbols[2] || finalSymbols[0] === finalSymbols[2]) {
        baseReward = 15; // Two matching symbols
      }
      // (No newReels should remain, but if so, replace with finalSymbols)
      
      // Calculate final win amount
      if (baseReward > 0) {
        const aiMultiplier = 1 + (bestChromosome.weights[finalSymbols[1]] || 0.5);
        win = Math.floor(baseReward * aiMultiplier);
        
        // Show win message
        if (baseReward === 100) {
          setMessage(`🎰 MEGA JACKPOT! +${win} tokens! 🎰`);
        } else if (baseReward === 50) {
          setMessage(`🌟 AI JACKPOT! +${win} tokens! 🌟`);
        } else {
          setMessage(`✨ AI Match! +${win} tokens! ✨`);
        }
        setShowWinLine(true);
        addTokens(win);

        // Update stats
        setPlayerStats(prev => ({
          ...prev,
          history: {
            wins: prev.history.wins + 1,
            total: prev.history.total + 1
          }
        }));
      } else {
        const nextBestSymbol = symbols[Math.floor(bestChromosome.weights[0] * symbols.length)];
        setMessage(`AI suggests trying again! Look for ${nextBestSymbol}`);
        
        setPlayerStats(prev => ({
          ...prev,
          history: {
            ...prev.history,
            total: prev.history.total + 1
          }
        }));
      }

      updatePlayerHistory(currentState, finalSymbols);
      setSpinning(false);
    }, 3000);
  };

  return (
    <div className="slot-machine">
      <h2>🤖 AI-Powered Slot Machine</h2>
      
      <div className="slot-display">
        <div className="slot-machine">
        <div className="reels">
          {reels.slice(0, 3).map((_, i) => (
            <div key={i} className={`reel ${spinningReels[i] ? 'spinning' : ''}`}>
              <div className="symbol">
                {symbols[spinningReels[i] ? reelPositions[i] : reels[i]]}
              </div>
            </div>
          ))}
        </div>
          <div className={`win-line ${showWinLine ? 'visible' : ''}`} />
        </div>
        
        <div 
          className="slot-lever" 
          onClick={() => !spinning && spin()}
          style={{
            transform: `translateY(-50%) ${spinning ? 'rotate(20deg)' : ''}`
          }}
        />
      </div>

      <button 
        className="casino-btn" 
        onClick={spin} 
        disabled={spinning}
        style={{ marginTop: '20px' }}
      >
        {spinning ? "AI Spinning..." : "AI Spin (5 tokens)"}
      </button>

      <div className="stats">
        <div className="stat-item">
          <div className="stat-label">AI Win Rate</div>
          <div className="stat-value">{(playerStats.winRate * 100).toFixed(1)}%</div>
        </div>
        <div className="stat-item">
          <div className="stat-label">Spins</div>
          <div className="stat-value">{playerStats.spinsPerSession}</div>
        </div>
      </div>

      <div style={{ marginTop: "1rem", fontWeight: "bold", color: "#ffd700" }}>
        {message}
        {gaSuggestion && (
          <div style={{ color: '#4caf50', fontWeight: 'bold', marginTop: 8 }}>
            GA suggests: Try <span style={{fontSize:'1.3em'}}>{gaSuggestion}</span> next!
          </div>
        )}
      </div>
    </div>
  );
}
