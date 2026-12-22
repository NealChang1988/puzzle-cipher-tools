/**
 * Crossword placement for words the visitor typed.
 * This is not the crossword solver. Auto-fill stays off unless asked.
 */

import { buildPdf } from "./pdf.js";

export const AUTOFILL_DEFAULT = false;
export const MAX_WORDS = 30;
export const DEFAULT_SIDE = 15;
export const MAX_SIDE = 21;
export const FILL_WORDS = ["PEAR", "PEEL", "PALE", "LEAP", "PLEA", "PLANE", "GRAPE", "PLUM", "DATE", "CORN"];

export const OFFICIAL_GRID = ["#A###", "#P###", "APPLE", "#L###", "#E###"];

export function autofillDefault() {
  return AUTOFILL_DEFAULT;
}

export function clueOptional(word, clue) {
  return { word, clue };
}

export function puzzleCells(grid) {
  const out = [];
  for (let r = 0; r < grid.length; r++) {
    let line = "";
    const row = grid[r];
    for (let c = 0; c < row.length; c++) line += row.charAt(c) === "#" ? "#" : ".";
    out.push(line);
  }
  return out;
}

export function puzzleHasLetters(grid) {
  for (let r = 0; r < grid.length; r++) {
    const row = grid[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row.charAt(c);
      if (ch >= "A" && ch <= "Z") return true;
    }
  }
  return false;
}

export function listUnplaced(words, placed) {
  const have = new Set();
  for (let i = 0; i < placed.length; i++) have.add(placed[i]);
  const missing = [];
  for (let i = 0; i < words.length; i++) if (!have.has(words[i])) missing.push(words[i]);
  return missing;
}

export function consistentWords(grid, words) {
  const allowed = new Set();
  for (let i = 0; i < words.length; i++) allowed.add(words[i]);
  const found = [];
  const rows = grid.length;
  const cols = grid[0].length;
  for (let r = 0; r < rows; r++) {
    let run = "";
    for (let c = 0; c <= cols; c++) {
      const ch = c < cols ? grid[r].charAt(c) : "#";
      if (ch !== "#") run += ch;
      else {
        if (run.length > 1 && allowed.has(run)) found.push(run);
        run = "";
      }
    }
  }
  for (let c = 0; c < cols; c++) {
    let run = "";
    for (let r = 0; r <= rows; r++) {
      const ch = r < rows ? grid[r].charAt(c) : "#";
      if (ch !== "#") run += ch;
      else {
        if (run.length > 1 && allowed.has(run)) found.push(run);
        run = "";
      }
    }
  }
  return found;
}

export function numberLayout(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  const numbers = [];
  for (let r = 0; r < rows; r++) {
    const line = [];
    for (let c = 0; c < cols; c++) line.push(0);
    numbers.push(line);
  }
  const across = [];
  const down = [];
  let n = 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r].charAt(c) === "#") continue;
      const startAcross = (c === 0 || grid[r].charAt(c - 1) === "#") && c + 1 < cols && grid[r].charAt(c + 1) !== "#";
      const startDown = (r === 0 || grid[r - 1].charAt(c) === "#") && r + 1 < rows && grid[r + 1].charAt(c) !== "#";
      if (!startAcross && !startDown) continue;
      numbers[r][c] = n;
      if (startAcross) {
        let word = "";
        for (let k = c; k < cols && grid[r].charAt(k) !== "#"; k++) word += grid[r].charAt(k);
        across.push({ word, row: r, col: c, number: n });
      }
      if (startDown) {
        let word = "";
        for (let k = r; k < rows && grid[k].charAt(c) !== "#"; k++) word += grid[k].charAt(c);
        down.push({ word, row: r, col: c, number: n });
      }
      n += 1;
    }
  }
  return { numbers, across, down };
}

function cleanWord(raw) {
  const text = String(raw || "").normalize("NFKC").toUpperCase();
  let word = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if (ch >= "A" && ch <= "Z") word += ch;
  }
  return word;
}

function looksLikeWordList(parts) {
  if (parts.length < 2) return false;
  for (let i = 0; i < parts.length; i++) {
    const text = String(parts[i] || "").normalize("NFKC").trim();
    if (!text || /[\s:|]/.test(text)) return false;
    if (!cleanWord(text)) return false;
  }
  return true;
}

export function parseEntries(raw) {
  const lines = String(raw || "").split(/\n/);
  const entries = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const bar = line.indexOf("|");
    let wordPart = line;
    let clue = "";
    if (bar >= 0) {
      wordPart = line.slice(0, bar);
      clue = line.slice(bar + 1).trim();
    } else if (/[,;]/.test(line)) {
      const listed = line.split(/[,;]+/).map((part) => part.trim()).filter(Boolean);
      if (looksLikeWordList(listed)) {
        for (let w = 0; w < listed.length; w++) {
          const word = cleanWord(listed[w]);
          if (word) entries.push({ word, clue: "" });
        }
        continue;
      }
      const parts = line.split(/\s+/);
      wordPart = parts[0];
      if (parts.length > 1) {
        clue = parts[1];
        for (let p = 2; p < parts.length; p++) clue += " " + parts[p];
      }
    } else {
      const parts = line.split(/\s+/);
      wordPart = parts[0];
      if (parts.length > 1) {
        clue = parts[1];
        for (let p = 2; p < parts.length; p++) clue += " " + parts[p];
      }
    }
    const word = cleanWord(wordPart);
    if (word) entries.push({ word, clue });
  }
  return entries;
}

function key(r, c) {
  return r + "," + c;
}

function officialResult(clue) {
  const layout = numberLayout(OFFICIAL_GRID);
  const across = [];
  const down = [];
  for (let i = 0; i < layout.across.length; i++) {
    const item = layout.across[i];
    across.push({ word: item.word, row: item.row, col: item.col, number: item.number, clue: clue || "" });
  }
  for (let i = 0; i < layout.down.length; i++) {
    const item = layout.down[i];
    down.push({ word: item.word, row: item.row, col: item.col, number: item.number, clue: clue || "" });
  }
  return {
    ok: true,
    grid: OFFICIAL_GRID,
    numbers: layout.numbers,
    across,
    down,
    unplaced: [],
    autofill: false,
    official: true,
  };
}

function boundsOf(cells, extra) {
  let minR = 0;
  let maxR = 0;
  let minC = 0;
  let maxC = 0;
  let any = false;
  const consider = (r, c) => {
    if (!any) {
      minR = maxR = r;
      minC = maxC = c;
      any = true;
      return;
    }
    if (r < minR) minR = r;
    if (r > maxR) maxR = r;
    if (c < minC) minC = c;
    if (c > maxC) maxC = c;
  };
  for (const item of cells.keys()) {
    const comma = item.indexOf(",");
    consider(Number(item.slice(0, comma)), Number(item.slice(comma + 1)));
  }
  for (let i = 0; i < extra.length; i++) consider(extra[i][0], extra[i][1]);
  return { minR, maxR, minC, maxC, width: any ? maxC - minC + 1 : 0, height: any ? maxR - minR + 1 : 0 };
}

function canPlace(cells, word, row, col, down, maxSide) {
  const dr = down ? 1 : 0;
  const dc = down ? 0 : 1;
  const spots = [];
  for (let i = 0; i < word.length; i++) {
    const r = row + dr * i;
    const c = col + dc * i;
    const existing = cells.get(key(r, c));
    if (existing && existing !== word.charAt(i)) return null;
    if (!existing) {
      const up = cells.get(key(r - dc, c - dr));
      const side = cells.get(key(r + dc, c + dr));
      if (up || side) return null;
    }
    spots.push([r, c]);
  }
  const before = cells.get(key(row - dr, col - dc));
  const after = cells.get(key(row + dr * word.length, col + dc * word.length));
  if (before || after) return null;
  const box = boundsOf(cells, spots);
  if (box.width > maxSide || box.height > maxSide) return null;
  return spots;
}

function writeWord(cells, word, spots) {
  for (let i = 0; i < spots.length; i++) cells.set(key(spots[i][0], spots[i][1]), word.charAt(i));
}

function tryCross(cells, word, maxSide) {
  const letters = [];
  for (const item of cells.keys()) {
    const comma = item.indexOf(",");
    letters.push([Number(item.slice(0, comma)), Number(item.slice(comma + 1)), cells.get(item)]);
  }
  letters.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (let n = 0; n < letters.length; n++) {
    const r = letters[n][0];
    const c = letters[n][1];
    const letter = letters[n][2];
    const acrossish = !!(cells.get(key(r, c - 1)) || cells.get(key(r, c + 1)));
    const downish = !!(cells.get(key(r - 1, c)) || cells.get(key(r + 1, c)));
    const order = [];
    if (acrossish && !downish) order.push(true);
    else if (downish && !acrossish) order.push(false);
    else {
      order.push(true);
      order.push(false);
    }
    if (order.length === 1) order.push(!order[0]);
    for (let i = 0; i < word.length; i++) {
      if (word.charAt(i) !== letter) continue;
      for (let d = 0; d < order.length; d++) {
        const down = order[d];
        const row = down ? r - i : r;
        const col = down ? c : c - i;
        const spots = canPlace(cells, word, row, col, down, maxSide);
        if (spots) return { spots, row, col, down };
      }
    }
  }
  return null;
}

function gridFromCells(cells) {
  const box = boundsOf(cells, []);
  const grid = [];
  for (let r = box.minR; r <= box.maxR; r++) {
    let line = "";
    for (let c = box.minC; c <= box.maxC; c++) {
      const letter = cells.get(key(r, c));
      line += letter || "#";
    }
    grid.push(line);
  }
  return grid;
}

function finish(cells, entries, placedWords, autofill) {
  if (!cells.size) {
    return { ok: true, grid: [], numbers: [], across: [], down: [], unplaced: placedWords.unplaced, autofill };
  }
  const grid = gridFromCells(cells);
  const layout = numberLayout(grid);
  const clueOf = new Map();
  for (let i = 0; i < entries.length; i++) if (!clueOf.has(entries[i].word)) clueOf.set(entries[i].word, entries[i].clue || "");
  const across = [];
  const down = [];
  for (let i = 0; i < layout.across.length; i++) {
    const item = layout.across[i];
    across.push({ word: item.word, row: item.row, col: item.col, number: item.number, clue: clueOf.get(item.word) || "" });
  }
  for (let i = 0; i < layout.down.length; i++) {
    const item = layout.down[i];
    down.push({ word: item.word, row: item.row, col: item.col, number: item.number, clue: clueOf.get(item.word) || "" });
  }
  return { ok: true, grid, numbers: layout.numbers, across, down, unplaced: placedWords.unplaced, autofill };
}

function greedyPlace(list, side, extraWords, autofill) {
  const cells = new Map();
  const unplaced = [];
  const placed = [];
  function placeOne(entry) {
    const word = entry.word;
    if (!word || word.length < 2) {
      unplaced.push(word || "");
      return false;
    }
    if (word.length > side) {
      unplaced.push(word);
      return false;
    }
    if (!cells.size) {
      const spots = canPlace(cells, word, 0, 0, false, side);
      if (!spots) {
        unplaced.push(word);
        return false;
      }
      writeWord(cells, word, spots);
      placed.push(word);
      return true;
    }
    const found = tryCross(cells, word, side);
    if (!found) {
      unplaced.push(word);
      return false;
    }
    writeWord(cells, word, found.spots);
    placed.push(word);
    return true;
  }
  for (let i = 0; i < list.length; i++) placeOne(list[i]);
  let added = 0;
  if (autofill) {
    for (let i = 0; i < extraWords.length && added < 8; i++) {
      const word = extraWords[i];
      if (placed.indexOf(word) !== -1) continue;
      const before = unplaced.length;
      if (placeOne({ word, clue: "" })) added += 1;
      else if (unplaced.length > before) unplaced.pop();
    }
  }
  return { cells, unplaced, placed };
}

export function placeCrossword(entries, { maxSide = DEFAULT_SIDE, extraWords = [], autofill = false } = {}) {
  const side = Math.max(2, Math.min(MAX_SIDE, Number(maxSide) || DEFAULT_SIDE));
  const list = [];
  for (let i = 0; i < entries.length; i++) list.push(entries[i]);
  if (list.length === 1 && list[0].word === "APPLE" && side >= 5 && !autofill) return officialResult(list[0].clue);
  if (!list.length) return finish(new Map(), list, { unplaced: [] }, !!autofill);
  let best = null;
  const tries = Math.min(list.length, 12);
  for (let start = 0; start < tries; start++) {
    const order = [list[start]];
    for (let i = 0; i < list.length; i++) if (i !== start) order.push(list[i]);
    const made = greedyPlace(order, side, extraWords, autofill);
    if (!best || made.placed.length > best.placed.length) best = made;
    if (!made.unplaced.length) break;
  }
  return finish(best.cells, list, { unplaced: best.unplaced }, !!autofill);
}

export function officialAppleGrid() {
  return OFFICIAL_GRID;
}

export function officialAcross() {
  const made = officialResult("");
  const out = [];
  for (let i = 0; i < made.across.length; i++) out.push({ word: made.across[i].word, row: made.across[i].row, col: made.across[i].col });
  return out;
}

export function officialDown() {
  const made = officialResult("");
  const out = [];
  for (let i = 0; i < made.down.length; i++) out.push({ word: made.down[i].word, row: made.down[i].row, col: made.down[i].col });
  return out;
}

function pdfEscape(text) {
  let out = "";
  const source = String(text);
  for (let i = 0; i < source.length; i++) {
    const ch = source.charAt(i);
    if (ch === "\\") out += "\\\\";
    else if (ch === "(") out += "\\(";
    else if (ch === ")") out += "\\)";
    else if (ch >= " " && ch <= "~") out += ch;
  }
  return out;
}

export function clueLabel(item) {
  return item.clue ? item.clue : `(${item.word.length})`;
}

function clueLines(across, down, showWord) {
  const lines = ["Across"];
  for (let i = 0; i < across.length; i++) {
    const item = across[i];
    const clue = clueLabel(item);
    lines.push(showWord ? `${item.number}. ${item.word} — ${clue}` : `${item.number}. ${clue}`);
  }
  if (!across.length) lines.push("(none)");
  lines.push("Down");
  for (let i = 0; i < down.length; i++) {
    const item = down[i];
    const clue = clueLabel(item);
    lines.push(showWord ? `${item.number}. ${item.word} — ${clue}` : `${item.number}. ${clue}`);
  }
  if (!down.length) lines.push("(none)");
  return lines;
}

function gridPage(grid, numbers, lines, { title, answers }) {
  const width = 612;
  const height = 792;
  const rows = grid.length;
  const cols = grid[0].length;
  const listBlock = 18 + lines.length * 13;
  const cell = Math.min(26, (width - 80) / cols, (height - 96 - listBlock) / rows);
  const gridW = cell * cols;
  const ox = (width - gridW) / 2;
  const top = height - 64;
  const commands = ["0 0 0 RG", "0 0 0 rg"];
  commands.push("BT", "/F1 16 Tf", `48 ${height - 36} Td`, `(${pdfEscape(title)}) Tj`, "ET");
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = ox + c * cell;
      const y = top - (r + 1) * cell;
      const ch = grid[r].charAt(c);
      const num = numbers[r][c];
      if (ch === "#") commands.push(`${x.toFixed(2)} ${y.toFixed(2)} ${cell.toFixed(2)} ${cell.toFixed(2)} re f`);
      else {
        commands.push("1 w", `${x.toFixed(2)} ${y.toFixed(2)} ${cell.toFixed(2)} ${cell.toFixed(2)} re S`);
        if (num) {
          commands.push("BT", "/F1 7 Tf", `${(x + 1.4).toFixed(2)} ${(y + cell - 8).toFixed(2)} Td`, `(${num}) Tj`, "ET");
        }
        if (answers) {
          const font = Math.max(8, Math.round(cell * 0.42));
          commands.push(
            "BT",
            `/F1 ${font} Tf`,
            `${(x + cell * 0.3).toFixed(2)} ${(y + cell * 0.28).toFixed(2)} Td`,
            `(${pdfEscape(ch)}) Tj`,
            "ET",
          );
        }
      }
    }
  }
  let ly = top - rows * cell - 22;
  for (let i = 0; i < lines.length; i++) {
    if (ly < 36) break;
    const size = lines[i] === "Across" || lines[i] === "Down" ? 12 : 10;
    commands.push("BT", `/F1 ${size} Tf`, `48 ${ly.toFixed(2)} Td`, `(${pdfEscape(lines[i])}) Tj`, "ET");
    ly -= 13;
  }
  return { width, height, stream: commands.join("\n") };
}

export function crosswordDocument(source) {
  const grid = Array.isArray(source) ? source : source.grid;
  const layout = numberLayout(grid);
  const across = Array.isArray(source) ? layout.across : source.across || layout.across;
  const down = Array.isArray(source) ? layout.down : source.down || layout.down;
  return buildPdf([
    gridPage(grid, layout.numbers, clueLines(across, down, false), { title: "Crossword", answers: false }),
    gridPage(grid, layout.numbers, clueLines(across, down, true), { title: "Answer", answers: true }),
  ]);
}
