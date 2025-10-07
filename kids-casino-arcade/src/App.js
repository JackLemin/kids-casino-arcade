import React, { useState } from "react";
import './App.css';
import CasinoHome from './components/CasinoHome';
import SlotMachine from './components/SlotMachine';
import SmartSlotMachine from './components/SmartSlotMachine';
import WheelOfFortune from './components/WheelOfFortune';
import DiceGuess from './components/DiceGuess';
import QuizGame from './components/QuizGame';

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

  const addTokens = (amount) => setTokens(tokens + amount);
  const spendTokens = (amount) => setTokens(Math.max(0, tokens - amount));

  const GameComponent = GAMES[currentGame].component;

  return (
    <div className="casino-app">
      <header className="casino-header">
        <h1>🎰 Kids Casino Arcade 🎲</h1>
        <div className="casino-tokens">Tokens: {tokens}</div>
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
      <main className="casino-main">
        <GameComponent tokens={tokens} addTokens={addTokens} spendTokens={spendTokens} />
      </main>
    </div>
  );
}

export default App;
