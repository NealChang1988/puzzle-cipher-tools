import { solveNonogram } from "./nonogram.js";

export const DEFAULT_HEART = [".#.#.", "#####", "#####", ".###.", "..#.."];

export function emptyGrid(width, height) {
  const rows = [];
  for (let r = 0; r < height; r++) rows.push(".".repeat(width));
  return rows;
}

export function lineClues(line) {
  const clues = [];
  let run = 0;
  for (let i = 0; i < line.length; i++) {
    if (line.charAt(i) === "#") run += 1;
    else if (run) {
      clues.push(run);
      run = 0;
    }
  }
  if (run) clues.push(run);
  return clues;
}

export function cluesFromGrid(rows) {
  const height = rows.length;
  const width = rows[0] ? rows[0].length : 0;
  const rowClues = rows.map(lineClues);
  const colClues = [];
  for (let c = 0; c < width; c++) {
    let line = "";
    for (let r = 0; r < height; r++) line += rows[r].charAt(c);
    colClues.push(lineClues(line));
  }
  return { rowClues, colClues };
}

export function formatClues(clues) {
  return clues.map((line) => (line.length ? line.join(" ") : "0")).join(" / ");
}

export function formatPuzzleText(rows) {
  const { rowClues, colClues } = cluesFromGrid(rows);
  return `Row clues: ${formatClues(rowClues)}\nColumn clues: ${formatClues(colClues)}`;
}

export function uniquenessOf(rows) {
  const { rowClues, colClues } = cluesFromGrid(rows);
  return solveNonogram(rowClues, colClues);
}

export function paintCell(rows, r, c, fill) {
  const next = rows.slice();
  const line = next[r].split("");
  line[c] = fill ? "#" : ".";
  next[r] = line.join("");
  return next;
}
