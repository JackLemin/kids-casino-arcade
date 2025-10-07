import React, { useState, useEffect, useRef } from "react";
import './App.css';
import CasinoHome from './components/CasinoHome';
import SlotMachine from './components/SlotMachine';
import SmartSlotMachine from './components/SmartSlotMachine';
import WheelOfFortune from './components/WheelOfFortune';
import DiceGuess from './components/DiceGuess';
import QuizGame from './components/QuizGame';
import { AddictionPreventionAI } from './utils/addictionPrevention';

const GAMES = [
  { name: "Casino Home", component: CasinoHome },
  { name: "Classic Slot", component: SlotMachine },
  { name: "AI Slot Machine", component: SmartSlotMachine },
  { name: "Wheel of Fortune", component: WheelOfFortune },
  { name: "Dice Guess", component: DiceGuess },
  { name: "Quiz Game", component: QuizGame },
];

function App() {
  const [tokens, setTokens] = useState(100);
  const [currentGame, setCurrentGame] = useState(0);
  const [interventionModal, setInterventionModal] = useState(null);
  const [showEducation, setShowEducation] = useState(false);
  const [analytics, setAnalytics] = useState(null);
  const preventionAI = useRef(new AddictionPreventionAI());
  const lastTokens = useRef(100);

  // Update analytics every second
  useEffect(() => {
    const interval = setInterval(() => {
      const stats = preventionAI.current.getAnalytics();
      setAnalytics(stats);
      
      // Auto-close intervention modal when break is over
      if (interventionModal && interventionModal.block && !stats.isInBreak) {
        setInterventionModal(null);
      }
      
      // Show positive reinforcement occasionally
      const positiveMsg = preventionAI.current.getPositiveReinforcement();
      if (positiveMsg && Math.random() < 0.1) {
        setInterventionModal({
          type: 'positive',
          message: positiveMsg,
          block: false
        });
        setTimeout(() => setInterventionModal(null), 6000);
      }
    }, 1000);
    
    return () => clearInterval(interval);
  }, [interventionModal]);

  const addTokens = (amount) => {
    const newTokens = tokens + amount;
    setTokens(newTokens);
    
    // Record win event
    preventionAI.current.recordPlay({
      type: 'win',
      amount: amount,
      tokenBalance: newTokens
    });
    
    lastTokens.current = newTokens;
  };
  
  const spendTokens = (amount) => {
    // Check for intervention before allowing spend
    const intervention = preventionAI.current.shouldIntervene();
    if (intervention && intervention.block) {
      preventionAI.current.applyIntervention(intervention);
      setInterventionModal(intervention);
      return false; // Prevent the action
    }
    
    const newTokens = Math.max(0, tokens - amount);
    const actualSpent = tokens - newTokens;
    setTokens(newTokens);
    
    // Record bet event
    preventionAI.current.recordPlay({
      type: 'bet',
      amount: actualSpent,
      tokenBalance: newTokens
    });
    
    // Check if it resulted in a loss (tokens decreased)
    if (newTokens < lastTokens.current) {
      setTimeout(() => {
        preventionAI.current.recordPlay({
          type: 'loss',
          amount: lastTokens.current - newTokens,
          tokenBalance: newTokens
        });
      }, 100);
    }
    
    lastTokens.current = newTokens;
    
    // Check for warnings
    const postIntervention = preventionAI.current.shouldIntervene();
    if (postIntervention && !postIntervention.block) {
      setInterventionModal(postIntervention);
      setTimeout(() => setInterventionModal(null), 8000);
    }
    
    return true; // Allow the action
  };

  const GameComponent = GAMES[currentGame].component;

  const getRiskColor = () => {
    if (!analytics) return '#4caf50';
    if (analytics.riskScore < 30) return '#4caf50';
    if (analytics.riskScore < 60) return '#ff9800';
    if (analytics.riskScore < 70) return '#ff5722';
    return '#f44336';
  };

  return (
    <div className="casino-app">
      <header className="casino-header">
        <h1>🎰 Kids Casino Arcade 🎲</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div className="casino-tokens">Tokens: {tokens}</div>
          {analytics && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '0.9rem',
              background: 'rgba(0,0,0,0.3)',
              padding: '8px 12px',
              borderRadius: '8px'
            }}>
              <div style={{ 
                width: '12px', 
                height: '12px', 
                borderRadius: '50%',
                background: getRiskColor(),
                boxShadow: `0 0 10px ${getRiskColor()}`
              }} />
              <span style={{ color: '#fff', fontWeight: 600 }}>Healthy Play Score: {100 - analytics.riskScore}%</span>
              <button 
                onClick={() => setShowEducation(!showEducation)}
                style={{
                  background: 'transparent',
                  border: '1px solid #ffd700',
                  color: '#ffd700',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '0.85rem'
                }}
              >
                ℹ️ Learn
              </button>
            </div>
          )}
        </div>
        <nav className="casino-nav">
          {GAMES.map((game, idx) => (
            <button
              key={game.name}
              className={currentGame === idx ? "active" : ""}
              onClick={() => setCurrentGame(idx)}
            >
              {game.name}
            </button>
          ))}
        </nav>
      </header>
      
      {/* Educational Content Panel */}
      {showEducation && (
        <div style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '20px',
          margin: '10px 20px',
          borderRadius: '12px',
          color: '#fff',
          boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
        }}>
          {preventionAI.current.getEducationalContent() && (
            <div>
              <h3 style={{ margin: '0 0 10px 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '1.5rem' }}>
                  {preventionAI.current.getEducationalContent().icon}
                </span>
                {preventionAI.current.getEducationalContent().title}
              </h3>
              <p style={{ margin: 0, fontSize: '1.05rem', lineHeight: 1.5 }}>
                {preventionAI.current.getEducationalContent().message}
              </p>
            </div>
          )}
          <button
            onClick={() => setShowEducation(false)}
            style={{
              marginTop: '15px',
              background: '#fff',
              color: '#667eea',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            Got it!
          </button>
        </div>
      )}
      
      {/* Intervention Modal */}
      {interventionModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          animation: 'fadeIn 0.3s ease-in'
        }}>
          <div style={{
            background: interventionModal.type === 'positive' 
              ? 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)'
              : 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            padding: '30px',
            borderRadius: '20px',
            maxWidth: '500px',
            textAlign: 'center',
            color: '#fff',
            boxShadow: '0 10px 40px rgba(0,0,0,0.4)'
          }}>
            <div style={{ fontSize: '3rem', marginBottom: '15px' }}>
              {interventionModal.type === 'positive' ? '🌟' : '🛑'}
            </div>
            <h2 style={{ margin: '0 0 15px 0', fontSize: '1.8rem' }}>
              {interventionModal.message}
            </h2>
            {interventionModal.recommendation && (
              <p style={{ fontSize: '1.1rem', marginBottom: '20px', opacity: 0.9 }}>
                {interventionModal.recommendation}
              </p>
            )}
            {analytics && analytics.isInBreak && analytics.breakTimeRemaining > 0 && (
              <p style={{ fontSize: '1.3rem', fontWeight: 'bold', marginBottom: '20px' }}>
                ⏱️ Break time: {analytics.breakTimeRemaining} seconds
              </p>
            )}
            {analytics && analytics.isInBreak && (
              <div style={{
                background: 'rgba(255,255,255,0.2)',
                padding: '15px',
                borderRadius: '10px',
                marginBottom: '20px'
              }}>
                <p style={{ margin: 0, fontSize: '0.95rem' }}>🧘 Use this time to:</p>
                <ul style={{ textAlign: 'left', marginTop: '10px' }}>
                  <li>Stretch and move around</li>
                  <li>Drink some water</li>
                  <li>Rest your eyes</li>
                  <li>Think about what you learned</li>
                </ul>
              </div>
            )}
            {!interventionModal.block && (
              <button
                onClick={() => setInterventionModal(null)}
                style={{
                  background: '#fff',
                  color: '#333',
                  border: 'none',
                  padding: '12px 30px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '1.1rem',
                  fontWeight: 'bold',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
                }}
              >
                Continue
              </button>
            )}
            {interventionModal.educational && (
              <button
                onClick={() => {
                  setInterventionModal(null);
                  setShowEducation(true);
                }}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  color: '#fff',
                  border: '2px solid #fff',
                  padding: '10px 20px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  fontWeight: 'bold',
                  marginLeft: '10px'
                }}
              >
                📚 Learn More
              </button>
            )}
          </div>
        </div>
      )}
      
      <main className="casino-main">
        <GameComponent tokens={tokens} addTokens={addTokens} spendTokens={spendTokens} />
      </main>
      
      {/* Session Stats Footer */}
      {analytics && analytics.metrics.totalSpins > 0 && (
        <div style={{
          background: 'rgba(0,0,0,0.3)',
          padding: '15px 20px',
          display: 'flex',
          justifyContent: 'space-around',
          fontSize: '0.9rem',
          color: '#fff'
        }}>
          <div>
            <strong>Session Time:</strong> {Math.round(analytics.metrics.sessionDuration)} min
          </div>
          <div>
            <strong>Total Plays:</strong> {analytics.metrics.totalSpins}
          </div>
          <div>
            <strong>Wins:</strong> {analytics.metrics.totalWins} | <strong>Losses:</strong> {analytics.metrics.totalLosses}
          </div>
          <div style={{ color: getRiskColor(), fontWeight: 'bold' }}>
            Play Status: {analytics.riskLevel.toUpperCase()}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
