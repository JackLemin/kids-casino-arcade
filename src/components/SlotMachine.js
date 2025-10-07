import React, { useState } from "react";
const symbols = ["🍒", "🍋", "🔔", "⭐", "7️⃣", "🍀"];

export default function SlotMachine({ tokens, addTokens, spendTokens }) {
  const [reels, setReels] = useState([0, 0, 0]);
  const [message, setMessage] = useState("");
  const [spinning, setSpinning] = useState(false);

  const spin = () => {
    if (tokens < 5) {
      setMessage("Not enough tokens! (5 needed)");
      return;
    }
    const allowed = spendTokens(5);
    if (allowed === false) {
      setMessage("Time for a healthy break!");
      return;
    }
    setSpinning(true);
    setTimeout(() => {
      const newReels = [
        Math.floor(Math.random() * symbols.length),
        Math.floor(Math.random() * symbols.length),
        Math.floor(Math.random() * symbols.length),
      ];
      setReels(newReels);
      let win = 0;
      if (newReels[0] === newReels[1] && newReels[1] === newReels[2]) {
        win = 30;
        setMessage("Jackpot! +30 tokens!");
      } else if (
        newReels[0] === newReels[1] ||
        newReels[1] === newReels[2] ||
        newReels[0] === newReels[2]
      ) {
        win = 10;
        setMessage("Nice! +10 tokens!");
      } else {
        setMessage("Try again!");
      }
      if (win > 0) addTokens(win);
      setSpinning(false);
    }, 900);
  };

  return (
    <div className="slot-machine">
      <h2>🎰 Slot Machine</h2>
      <div style={{ fontSize: "3rem", letterSpacing: "1.5rem", margin: "1rem 0" }}>
        {reels.map((i, idx) => (
          <span key={idx}>{symbols[i]}</span>
        ))}
      </div>
      <button className="casino-btn" onClick={spin} disabled={spinning}>
        {spinning ? "Spinning..." : "Spin (5 tokens)"}
      </button>
      <div style={{ marginTop: "1rem", fontWeight: "bold", color: "#ffd700" }}>{message}</div>
    </div>
  );
}
