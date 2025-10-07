import React from "react";

export default function CasinoHome() {
  return (
    <div style={{ textAlign: 'center', padding: '2rem' }}>
      <h2 style={{ fontSize: '2rem', color: '#ffd700', textShadow: '2px 2px 8px #ff69b4' }}>
        Welcome to the Kids Casino Arcade!
      </h2>
      <p style={{ fontSize: '1.2rem', color: '#fff' }}>
        Play fun games, win tokens, and enjoy the casino magic. <br />
        No real gambling, just lots of fun and prizes!
      </p>
      <div style={{ marginTop: '2rem' }}>
        <span role="img" aria-label="slot" style={{ fontSize: '3rem', margin: '0 1rem' }}>🎰</span>
        <span role="img" aria-label="dice" style={{ fontSize: '3rem', margin: '0 1rem' }}>🎲</span>
        <span role="img" aria-label="wheel" style={{ fontSize: '3rem', margin: '0 1rem' }}>🎡</span>
        <span role="img" aria-label="quiz" style={{ fontSize: '3rem', margin: '0 1rem' }}>🧠</span>
      </div>
    </div>
  );
}
