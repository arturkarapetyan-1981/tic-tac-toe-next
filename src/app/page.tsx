"use client";
import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";

type Mark = "X" | "O" | null;
type Board = Mark[];
type Screen = "menu" | "rules" | "difficulty" | "game";
type Difficulty = "easy" | "normal" | "hard";
type Result = "X" | "O" | "draw" | null;

function calculateWinner(b: Board): Mark {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];
  for (const [a, c, d] of lines) {
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  }
  return null;
}

const emptyBoard: Board = Array(9).fill(null);
const availableMoves = (b: Board) => b.map((v, i) => (v ? -1 : i)).filter((i) => i !== -1);
const isFull = (b: Board) => availableMoves(b).length === 0;

function getRandomMove(b: Board): number | null {
  const moves = availableMoves(b);
  return moves.length ? moves[Math.floor(Math.random() * moves.length)] : null;
}
function findWinningMove(b: Board, player: Exclude<Mark, null>): number | null {
  for (const i of availableMoves(b)) {
    const copy = b.slice();
    copy[i] = player;
    if (calculateWinner(copy) === player) return i;
  }
  return null;
}
function getNormalMove(b: Board): number | null {
  const win = findWinningMove(b, "O");
  if (win !== null) return win;
  const block = findWinningMove(b, "X");
  if (block !== null) return block;
  if (b[4] === null) return 4;
  const corners = [0, 2, 6, 8].filter((i) => b[i] === null);
  if (corners.length) return corners[Math.floor(Math.random() * corners.length)];
  const edges = [1, 3, 5, 7].filter((i) => b[i] === null);
  if (edges.length) return edges[Math.floor(Math.random() * edges.length)];
  return null;
}
function minimax(b: Board, isMax: boolean, depth: number): { score: number; index: number | null } {
  const winner = calculateWinner(b);
  if (winner === "O") return { score: 10 - depth, index: null };
  if (winner === "X") return { score: depth - 10, index: null };
  if (isFull(b)) return { score: 0, index: null };
  let bestIndex: number | null = null;
  if (isMax) {
    let bestScore = -Infinity;
    for (const i of availableMoves(b)) {
      const copy = b.slice();
      copy[i] = "O";
      const result = minimax(copy, false, depth + 1);
      if (result.score > bestScore) {
        bestScore = result.score;
        bestIndex = i;
      }
    }
    return { score: bestScore, index: bestIndex };
  } else {
    let bestScore = Infinity;
    for (const i of availableMoves(b)) {
      const copy = b.slice();
      copy[i] = "X";
      const result = minimax(copy, true, depth + 1);
      if (result.score < bestScore) {
        bestScore = result.score;
        bestIndex = i;
      }
    }
    return { score: bestScore, index: bestIndex };
  }
}
function getHardMove(b: Board): number | null {
  return minimax(b, true, 0).index;
}

export default function TicTacToeApp() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [board, setBoard] = useState<Board>(emptyBoard);
  const [turn, setTurn] = useState<"X" | "O">("X");
  const [result, setResult] = useState<Result>(null);
  const [isThinking, setIsThinking] = useState(false);

  const statusText = useMemo(() => {
    if (result === "draw") return "It's a draw!";
    if (result === "X") return "You won!";
    if (result === "O") return "Computer won.";
    return turn === "X" ? "Your move" : "Computer is thinking…";
  }, [result, turn]);

  const startNewGame = (level?: Difficulty) => {
    if (level) setDifficulty(level);
    setBoard(emptyBoard);
    setTurn("X");
    setResult(null);
    setScreen("game");
  };

  useEffect(() => {
    if (screen !== "game") return;
    const winner = calculateWinner(board);
    if (winner) { setResult(winner as Result); return; }
    if (isFull(board)) { setResult("draw"); return; }

    if (turn === "O" && result === null) {
      setIsThinking(true);
      const timer = setTimeout(() => {
        let aiMove: number | null = null;
        if (difficulty === "easy") aiMove = getRandomMove(board);
        else if (difficulty === "normal") aiMove = getNormalMove(board);
        else aiMove = getHardMove(board);
        if (aiMove !== null) {
          setBoard((b) => { const copy = b.slice(); copy[aiMove!] = "O"; return copy; });
          setTurn("X");
        }
        setIsThinking(false);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [board, turn, result, difficulty, screen]);

  const handleCellClick = (i: number) => {
    if (screen !== "game" || result || isThinking) return;
    if (board[i] !== null || turn !== "X") return;
    const next = board.slice();
    next[i] = "X";
    setBoard(next);
    setTurn("O");
  };

  const Cell: React.FC<{ i: number }> = ({ i }) => (
    <motion.button
      whileTap={{ scale: 0.9 }}
      onClick={() => handleCellClick(i)}
      className={`aspect-square w-24 sm:w-28 md:w-32 grid place-content-center rounded-2xl border text-5xl font-bold shadow neon-cell ${board[i] === "X" ? "text-red-500" : "text-blue-400"}`}
      disabled={!!board[i] || !!result || isThinking || turn !== "X"}
    >
      {board[i]}
    </motion.button>
  );

  const BoardGrid = () => (
    <div className="grid grid-cols-3 gap-3 p-4 bg-black/70 rounded-3xl border border-blue-400 neon-board">
      {Array.from({ length: 9 }).map((_, i) => (<Cell key={i} i={i} />))}
    </div>
  );

  const Panel: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="w-full max-w-xl mx-auto bg-black/60 text-white backdrop-blur rounded-3xl shadow-2xl border border-blue-400 p-6 sm:p-8">
      <h1 className="text-3xl font-extrabold text-center mb-4 neon-text">{title}</h1>
      {children}
    </div>
  );

  const Fireworks = () => (
    <div className="absolute inset-0 pointer-events-none">
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 1, scale: 0 }}
          animate={{ opacity: 0, scale: 2, x: Math.random() * 600 - 300, y: Math.random() * 600 - 300 }}
          transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 2 }}
          className="w-2 h-2 rounded-full bg-pink-400 absolute top-1/2 left-1/2"
        />
      ))}
    </div>
  );

  // --- Screens ---
  const MenuScreen = (
    <>
      <video autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-cover -z-10">
        <source src="tik.mp4" type="video/mp4" />
      </video>
      <Panel title="Krestiki–Nolik">
        <div className="space-y-4">
          <button onClick={() => setScreen("difficulty")} className="w-full py-3 rounded-2xl border border-pink-400 neon-btn font-semibold">Start Game</button>
          <button onClick={() => setScreen("rules")} className="w-full py-3 rounded-2xl border border-pink-400 neon-btn font-semibold">Game Rules</button>
          <a href="https://www.google.com" target="_blank" rel="noreferrer" className="block w-full text-center py-3 rounded-2xl border border-pink-400 neon-btn font-semibold">Exit Game</a>
        </div>
      </Panel>
    </>
  );

  const RulesScreen = (
    <>
      <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-gray-900 to-black -z-10" />
      <Panel title="How to Play">
        <p className="mb-4">Get three in a row (horizontal, vertical, diagonal) before the computer does!</p>
        <ul className="list-disc pl-6 text-sm">
          <li><b>Easy</b>: random computer moves</li>
          <li><b>Normal</b>: smart blocking & center play</li>
          <li><b>Hard</b>: unbeatable minimax</li>
        </ul>
        <div className="mt-6 text-center">
          <button onClick={() => setScreen("menu")} className="px-5 py-2 rounded-2xl border border-pink-400 neon-btn font-semibold">Back to Menu</button>
        </div>
      </Panel>
    </>
  );

  const DifficultyScreen = (
    <>
      <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-blue-900 to-black -z-10" />
      <Panel title="Choose Difficulty">
        <div className="grid sm:grid-cols-3 gap-4">
          <button onClick={() => startNewGame("easy")} className="py-3 rounded-2xl border border-pink-400 neon-btn font-semibold">Easy</button>
          <button onClick={() => startNewGame("normal")} className="py-3 rounded-2xl border border-pink-400 neon-btn font-semibold">Normal</button>
          <button onClick={() => startNewGame("hard")} className="py-3 rounded-2xl border border-pink-400 neon-btn font-semibold">Hard</button>
        </div>
        <div className="mt-6 text-center">
          <button onClick={() => setScreen("menu")} className="px-5 py-2 rounded-2xl border border-pink-400 neon-btn font-semibold">Back</button>
        </div>
      </Panel>
    </>
  );

  const GameScreen = (
    <>
      <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-purple-900 to-black -z-10" />
      <div className="w-full max-w-3xl mx-auto relative">
        <div className="flex items-center justify-between mb-4 text-white">
          <button onClick={() => setScreen("menu")} className="px-4 py-2 rounded-2xl border border-pink-400 neon-btn font-semibold">Main Menu</button>
          <div className="text-sm">Difficulty: {difficulty}</div>
        </div>

        <Panel title={statusText}>
          <div className="flex flex-col items-center gap-6">
            <BoardGrid />
            <div className="flex gap-3">
              <button onClick={() => startNewGame(difficulty)} className="px-5 py-2 rounded-2xl border border-pink-400 neon-btn font-semibold">Restart</button>
              <button onClick={() => setScreen("difficulty")} className="px-5 py-2 rounded-2xl border border-pink-400 neon-btn font-semibold">Change Difficulty</button>
            </div>
          </div>
        </Panel>

        {result === "X" && <Fireworks />}

        {result && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-black/80 border border-pink-400 rounded-3xl p-6 text-center text-white">
              <h2 className="text-2xl font-extrabold mb-2">{result === "draw" ? "Draw" : result === "X" ? "You Win!" : "You Lose"}</h2>
              <p className="mb-6">{result === "draw" ? "No one wins this round." : result === "X" ? "Fireworks for your victory!" : "Try again!"}</p>
              <div className="flex gap-3">
                <button onClick={() => startNewGame(difficulty)} className="flex-1 py-3 rounded-2xl border border-pink-400 neon-btn font-semibold">Play Again</button>
                <button onClick={() => setScreen("menu")} className="flex-1 py-3 rounded-2xl border border-pink-400 neon-btn font-semibold">Main Menu</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );

  return (
    <main className="relative min-h-screen w-full overflow-hidden">
      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        {screen === "menu" && MenuScreen}
        {screen === "rules" && RulesScreen}
        {screen === "difficulty" && DifficultyScreen}
        {screen === "game" && GameScreen}
      </div>
    </main>
  );
}




