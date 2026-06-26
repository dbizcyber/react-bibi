import React from "react";
import "./style.css";

export default function App() {
  return (
    <div>
      <h1>Hello StackBlitz!</h1>
      <p>Start editing to see some magic happen :)</p>
    </div>
  );
}
import React, { useState, useEffect, useCallback } from "react";

// ---------- Logique Sudoku ----------

const DIFFICULTIES = {
  facile: { label: "Facile", remove: 40 },
  moyen: { label: "Moyen", remove: 49 },
  difficile: { label: "Difficile", remove: 54 },
  expert: { label: "Expert", remove: 58 },
};

function emptyGrid() {
  return Array.from({ length: 9 }, () => Array(9).fill(0));
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function isValid(grid, row, col, num) {
  for (let i = 0; i < 9; i++) {
    if (grid[row][i] === num || grid[i][col] === num) return false;
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let r = br; r < br + 3; r++) {
    for (let c = bc; c < bc + 3; c++) {
      if (grid[r][c] === num) return false;
    }
  }
  return true;
}

function fillGrid(grid) {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (grid[row][col] === 0) {
        for (const num of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
          if (isValid(grid, row, col, num)) {
            grid[row][col] = num;
            if (fillGrid(grid)) return true;
            grid[row][col] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

// Compte les solutions (s'arrête à 2 pour vérifier l'unicité)
function countSolutions(grid, limit = 2) {
  let count = 0;
  function solve(g) {
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        if (g[row][col] === 0) {
          for (let num = 1; num <= 9; num++) {
            if (isValid(g, row, col, num)) {
              g[row][col] = num;
              solve(g);
              g[row][col] = 0;
              if (count >= limit) return;
            }
          }
          return;
        }
      }
    }
    count++;
  }
  solve(grid.map((r) => [...r]));
  return count;
}

function generatePuzzle(removeCount) {
  const solution = emptyGrid();
  fillGrid(solution);

  const puzzle = solution.map((r) => [...r]);
  const cells = shuffle(
    Array.from({ length: 81 }, (_, i) => [Math.floor(i / 9), i % 9])
  );

  let removed = 0;
  for (const [r, c] of cells) {
    if (removed >= removeCount) break;
    const backup = puzzle[r][c];
    puzzle[r][c] = 0;
    if (countSolutions(puzzle) !== 1) {
      puzzle[r][c] = backup; // retire seulement si la solution reste unique
    } else {
      removed++;
    }
  }
  return { puzzle, solution };
}

// ---------- Composant ----------

export default function App() {
  const [difficulty, setDifficulty] = useState("moyen");
  const [given, setGiven] = useState(emptyGrid());
  const [solution, setSolution] = useState(emptyGrid());
  const [grid, setGrid] = useState(emptyGrid());
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [won, setWon] = useState(false);

  const newGame = useCallback((diff) => {
    setLoading(true);
    setWon(false);
    setSelected(null);
    // léger délai pour laisser l'UI afficher l'état de chargement
    setTimeout(() => {
      const { puzzle, solution } = generatePuzzle(DIFFICULTIES[diff].remove);
      setGiven(puzzle.map((r) => [...r]));
      setGrid(puzzle.map((r) => [...r]));
      setSolution(solution);
      setLoading(false);
    }, 20);
  }, []);

  useEffect(() => {
    newGame(difficulty);
  }, []);

  function changeDifficulty(diff) {
    setDifficulty(diff);
    newGame(diff);
  }

  function setValue(num) {
    if (!selected || won) return;
    const [r, c] = selected;
    if (given[r][c] !== 0) return;
    const next = grid.map((row) => [...row]);
    next[r][c] = num;
    setGrid(next);
    checkWin(next);
  }

  function checkWin(g) {
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < 9; c++)
        if (g[r][c] !== solution[r][c]) return;
    setWon(true);
    setSelected(null);
  }

  function handleKey(e) {
    if (!selected) return;
    if (e.key >= "1" && e.key <= "9") setValue(parseInt(e.key));
    else if (e.key === "Backspace" || e.key === "0" || e.key === "Delete")
      setValue(0);
    else {
      const [r, c] = selected;
      if (e.key === "ArrowUp") setSelected([Math.max(0, r - 1), c]);
      else if (e.key === "ArrowDown") setSelected([Math.min(8, r + 1), c]);
      else if (e.key === "ArrowLeft") setSelected([r, Math.max(0, c - 1)]);
      else if (e.key === "ArrowRight") setSelected([r, Math.min(8, c + 1)]);
    }
  }

  const selVal = selected ? grid[selected[0]][selected[1]] : 0;

  // Compte les chiffres restants
  const counts = {};
  for (let n = 1; n <= 9; n++) counts[n] = 0;
  grid.forEach((row) => row.forEach((v) => v && counts[v]++));

  return (
    <div
      style={styles.page}
      tabIndex={0}
      onKeyDown={handleKey}
    >
      <div style={styles.shell}>
        <header style={styles.header}>
          <div>
            <div style={styles.eyebrow}>9 × 9 · solution unique</div>
            <h1 style={styles.title}>Sudoku</h1>
          </div>
          <button style={styles.regen} onClick={() => newGame(difficulty)}>
            ↻ Régénérer
          </button>
        </header>

        <div style={styles.diffRow}>
          {Object.entries(DIFFICULTIES).map(([key, { label }]) => (
            <button
              key={key}
              onClick={() => changeDifficulty(key)}
              style={{
                ...styles.diffBtn,
                ...(difficulty === key ? styles.diffBtnActive : {}),
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={styles.boardWrap}>
          <div style={{ ...styles.board, opacity: loading ? 0.35 : 1 }}>
            {grid.map((row, r) =>
              row.map((val, c) => {
                const isGiven = given[r][c] !== 0;
                const isSel = selected && selected[0] === r && selected[1] === c;
                const inLine =
                  selected && (selected[0] === r || selected[1] === c);
                const inBox =
                  selected &&
                  Math.floor(selected[0] / 3) === Math.floor(r / 3) &&
                  Math.floor(selected[1] / 3) === Math.floor(c / 3);
                const sameVal =
                  selVal !== 0 && val === selVal && !isSel;
                const wrong =
                  !isGiven && val !== 0 && val !== solution[r][c];

                return (
                  <div
                    key={`${r}-${c}`}
                    onClick={() => !loading && setSelected([r, c])}
                    style={{
                      ...styles.cell,
                      borderRight: c % 3 === 2 && c !== 8 ? "2px solid #2a2622" : "1px solid #d9d2c5",
                      borderBottom: r % 3 === 2 && r !== 8 ? "2px solid #2a2622" : "1px solid #d9d2c5",
                      background: isSel
                        ? "#e8b04b"
                        : sameVal
                        ? "#f5e3c0"
                        : inLine || inBox
                        ? "#f3efe6"
                        : "#fbf9f4",
                      color: wrong
                        ? "#c0392b"
                        : isGiven
                        ? "#2a2622"
                        : "#3b6ea5",
                      fontWeight: isGiven ? 700 : 500,
                      cursor: loading || isGiven ? "default" : "pointer",
                    }}
                  >
                    {val !== 0 ? val : ""}
                  </div>
                );
              })
            )}
          </div>

          {won && (
            <div style={styles.overlay}>
              <div style={styles.overlayCard}>
                <div style={styles.overlayMark}>✓</div>
                <div style={styles.overlayText}>Grille résolue</div>
                <button
                  style={styles.overlayBtn}
                  onClick={() => newGame(difficulty)}
                >
                  Nouvelle grille
                </button>
              </div>
            </div>
          )}
        </div>

        <div style={styles.pad}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
            const done = counts[n] >= 9;
            return (
              <button
                key={n}
                onClick={() => setValue(n)}
                disabled={done}
                style={{
                  ...styles.padBtn,
                  ...(done ? styles.padBtnDone : {}),
                }}
              >
                {n}
              </button>
            );
          })}
          <button
            onClick={() => setValue(0)}
            style={{ ...styles.padBtn, ...styles.erase }}
          >
            ✕
          </button>
        </div>

        <p style={styles.hint}>
          Sélectionne une case puis tape un chiffre — ou utilise le pavé.
          Les chiffres faux apparaissent en rouge.
        </p>
      </div>
    </div>
  );
}

// ---------- Styles ----------

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-start",
    background: "#ece6d8",
    padding: "32px 16px",
    fontFamily: "'Inter', system-ui, sans-serif",
    outline: "none",
  },
  shell: { width: "100%", maxWidth: 460 },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 20,
  },
  eyebrow: {
    fontSize: 11,
    letterSpacing: 2,
    textTransform: "uppercase",
    color: "#9a8f7d",
    marginBottom: 4,
  },
  title: {
    fontSize: 40,
    margin: 0,
    fontWeight: 800,
    color: "#2a2622",
    letterSpacing: -1,
  },
  regen: {
    border: "none",
    background: "#2a2622",
    color: "#f5e3c0",
    padding: "10px 16px",
    borderRadius: 10,
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
  },
  diffRow: { display: "flex", gap: 8, marginBottom: 18 },
  diffBtn: {
    flex: 1,
    padding: "9px 0",
    border: "1.5px solid #d9d2c5",
    background: "transparent",
    borderRadius: 9,
    fontSize: 13,
    fontWeight: 600,
    color: "#7a705f",
    cursor: "pointer",
  },
  diffBtnActive: {
    background: "#2a2622",
    borderColor: "#2a2622",
    color: "#f5e3c0",
  },
  boardWrap: { position: "relative" },
  board: {
    display: "grid",
    gridTemplateColumns: "repeat(9, 1fr)",
    border: "2.5px solid #2a2622",
    borderRadius: 6,
    overflow: "hidden",
    aspectRatio: "1 / 1",
    transition: "opacity .15s",
  },
  cell: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "clamp(18px, 5vw, 24px)",
    userSelect: "none",
    aspectRatio: "1 / 1",
  },
  overlay: {
    position: "absolute",
    inset: 0,
    background: "rgba(42,38,34,0.78)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
  },
  overlayCard: { textAlign: "center" },
  overlayMark: {
    fontSize: 48,
    color: "#e8b04b",
    fontWeight: 800,
    lineHeight: 1,
  },
  overlayText: {
    color: "#f5e3c0",
    fontSize: 22,
    fontWeight: 700,
    margin: "8px 0 18px",
  },
  overlayBtn: {
    border: "none",
    background: "#e8b04b",
    color: "#2a2622",
    padding: "11px 22px",
    borderRadius: 10,
    fontSize: 15,
    fontWeight: 700,
    cursor: "pointer",
  },
  pad: {
    display: "grid",
    gridTemplateColumns: "repeat(5, 1fr)",
    gap: 8,
    marginTop: 18,
  },
  padBtn: {
    padding: "14px 0",
    border: "1.5px solid #d9d2c5",
    background: "#fbf9f4",
    borderRadius: 10,
    fontSize: 20,
    fontWeight: 700,
    color: "#2a2622",
    cursor: "pointer",
  },
  padBtnDone: { opacity: 0.3, cursor: "default" },
  erase: { color: "#c0392b", fontSize: 16 },
  hint: {
    fontSize: 12.5,
    color: "#9a8f7d",
    marginTop: 16,
    lineHeight: 1.5,
    textAlign: "center",
  },
};
