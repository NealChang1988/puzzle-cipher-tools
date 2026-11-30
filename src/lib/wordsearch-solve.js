/**
 * Find words in a letter grid. Eight directions: the four straight
 * ways and the four diagonals, including backward.
 */

export const MAX_SIDE = 40;
export const MAX_WORDS = 80;

const DIRS = [
  { dr: 0, dc: 1, label: "right" },
  { dr: 0, dc: -1, label: "left" },
  { dr: 1, dc: 0, label: "down" },
  { dr: -1, dc: 0, label: "up" },
  { dr: 1, dc: 1, label: "down and right" },
  { dr: 1, dc: -1, label: "down and left" },
  { dr: -1, dc: 1, label: "up and right" },
  { dr: -1, dc: -1, label: "up and left" },
];

export function parseGrid(raw) {
  const text = String(raw || "").replace(/[\u00A0\u3000]/g, " ").normalize("NFKC");
  const lines = text.split(/\n/);
  const rows = [];
  for (let i = 0; i < lines.length; i++) {
    let row = "";
    const line = lines[i];
    for (let c = 0; c < line.length; c++) {
      const ch = line.charAt(c).toUpperCase();
      if (ch >= "A" && ch <= "Z") row += ch;
    }
    if (row) rows.push(row);
  }
  if (!rows.length) return { ok: false, error: "Paste a letter grid, one row per line." };
  if (rows.length > MAX_SIDE || rows[0].length > MAX_SIDE) {
    return { ok: false, error: `Use ${MAX_SIDE} rows and ${MAX_SIDE} columns or fewer. Split a larger puzzle and try again.` };
  }
  const width = rows[0].length;
  if (width < 1) return { ok: false, error: "Paste a letter grid, one row per line." };
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].length !== width) {
      return { ok: false, error: "Each row needs the same number of letters. Check the grid and try again." };
    }
  }
  return { ok: true, rows };
}

export function parseWords(raw) {
  const text = String(raw || "").replace(/[\u00A0\u3000]/g, " ").normalize("NFKC");
  const lines = text.split(/\n/);
  const words = [];
  for (let i = 0; i < lines.length; i++) {
    let word = "";
    const line = lines[i];
    for (let c = 0; c < line.length; c++) {
      const ch = line.charAt(c).toUpperCase();
      if (ch >= "A" && ch <= "Z") word += ch;
    }
    if (word) words.push(word);
  }
  if (!words.length) return { ok: false, error: "Add the words to find, one word per line." };
  if (words.length > MAX_WORDS) {
    return { ok: false, error: `Use ${MAX_WORDS} words or fewer. Split the list and try again.` };
  }
  return { ok: true, words };
}

export function findWord(rows, word) {
  const target = String(word || "").toUpperCase();
  if (!target || !rows || !rows.length) return [];
  const height = rows.length;
  const width = rows[0].length;
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      for (let d = 0; d < DIRS.length; d++) {
        const dir = DIRS[d];
        const path = [];
        let ok = true;
        for (let i = 0; i < target.length; i++) {
          const rr = r + dir.dr * i;
          const cc = c + dir.dc * i;
          if (rr < 0 || cc < 0 || rr >= height || cc >= width || rows[rr].charAt(cc) !== target.charAt(i)) {
            ok = false;
            break;
          }
          path.push([rr, cc]);
        }
        if (ok) return path;
      }
    }
  }
  return [];
}

export function solveWordSearch(gridRaw, wordsRaw) {
  const grid = parseGrid(gridRaw);
  if (!grid.ok) return grid;
  const list = parseWords(wordsRaw);
  if (!list.ok) return list;
  const found = [];
  const missing = [];
  for (let i = 0; i < list.words.length; i++) {
    const word = list.words[i];
    const path = findWord(grid.rows, word);
    if (!path.length) missing.push(word);
    else found.push({ word, path, direction: directionOf(path) });
  }
  return { ok: true, rows: grid.rows, found, missing };
}

function directionOf(path) {
  if (path.length < 2) return "single cell";
  const dr = Math.sign(path[1][0] - path[0][0]);
  const dc = Math.sign(path[1][1] - path[0][1]);
  for (let i = 0; i < DIRS.length; i++) {
    if (DIRS[i].dr === dr && DIRS[i].dc === dc) return DIRS[i].label;
  }
  return "";
}
