import React, { useState } from "react";

const questions = [
  {
    q: "What color is the sun?",
    a: ["Yellow", "Blue", "Green", "Red"],
    correct: 0
  },
  {
    q: "How many legs does a spider have?",
    a: ["6", "8", "4", "10"],
    correct: 1
  },
  {
    q: "Which is the largest planet?",
    a: ["Earth", "Mars", "Jupiter", "Venus"],
    correct: 2
  },
  {
    q: "What do bees make?",
    a: ["Milk", "Honey", "Bread", "Wool"],
    correct: 1
  },
  {
    q: "Which animal barks?",
    a: ["Cat", "Dog", "Cow", "Sheep"],
    correct: 1
  },
];

function getRandomQuestion() {
  return questions[Math.floor(Math.random() * questions.length)];
}

export default function QuizGame({ tokens, addTokens, spendTokens }) {
  const [question, setQuestion] = useState(getRandomQuestion());
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState("");
  const [answered, setAnswered] = useState(false);

  const answer = idx => {
    if (tokens < 2) {
      setMessage("Not enough tokens! (2 needed)");
      return;
    }
    const allowed = spendTokens(2);
    if (allowed === false) {
      setMessage("Time to take a break!");
      return;
    }
    setSelected(idx);
    setAnswered(true);
    if (idx === question.correct) {
      addTokens(8);
      setMessage("Correct! +8 tokens!");
    } else {
      setMessage(`Wrong! The answer was: ${question.a[question.correct]}`);
    }
  };

  const nextQuestion = () => {
    setQuestion(getRandomQuestion());
    setSelected(null);
    setAnswered(false);
    setMessage("");
  };

  return (
    <div className="quiz-game">
      <h2>🧠 Quiz Game</h2>
      <div style={{ fontSize: "1.3rem", margin: "1rem 0" }}>{question.q}</div>
      <div>
        {question.a.map((ans, idx) => (
          <button
            key={idx}
            className="casino-btn"
            style={{
              margin: "0.5em",
              background: selected === idx ? (idx === question.correct ? "#4caf50" : "#ff1744") : "#181818",
              color: selected === idx ? "#fff" : "#ffd700",
              border: selected === idx ? "2px solid #fff" : "2px solid #ffd700",
              fontWeight: selected === idx ? "bold" : "normal"
            }}
            disabled={answered}
            onClick={() => answer(idx)}
          >
            {ans}
          </button>
        ))}
      </div>
      <div style={{ marginTop: "1rem", fontWeight: "bold", color: "#ffd700" }}>{message}</div>
      {answered && (
        <button className="casino-btn" onClick={nextQuestion} style={{ marginTop: "1.5em" }}>
          Next Question
        </button>
      )}
    </div>
  );
}
