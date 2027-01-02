import { buildPdf } from "./pdf.js";

function escapePdf(text) {
  return String(text).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function line(x, y, text, size = 12) {
  return `BT /F1 ${size} Tf ${x} ${y} Td (${escapePdf(text)}) Tj ET`;
}

export function textPdf(title, lines) {
  const stream = [line(48, 760, title, 18)];
  let y = 730;
  for (let i = 0; i < lines.length; i++) {
    stream.push(line(48, y, lines[i], 12));
    y -= 16;
    if (y < 48) break;
  }
  return buildPdf([{ width: 612, height: 792, stream: stream.join("\n") }]);
}

function pdfItems(puzzle) {
  const names = [];
  for (let c = 0; c < puzzle.categories.length; c++) {
    for (let i = 0; i < puzzle.categories[c].items.length; i++) names.push(puzzle.categories[c].items[i]);
  }
  return names;
}

export function zebraPuzzlePdf(puzzle) {
  const clues = [line(48, 760, "Zebra Puzzle", 18), line(48, 736, `Houses: ${puzzle.houses}`, 12), line(48, 718, "Clues:", 12)];
  let y = 702;
  for (let i = 0; i < puzzle.clues.length; i++) {
    clues.push(line(48, y, `${i + 1}. ${puzzle.clues[i].text}`, 11));
    y -= 14;
  }
  y -= 6;
  for (let c = 0; c < puzzle.categories.length; c++) {
    clues.push(line(48, y, `${puzzle.categories[c].name}: ${puzzle.categories[c].items.join(", ")}`, 11));
    y -= 14;
  }
  clues.push(line(48, Math.max(48, y - 8), "Fill the blank logic grid on the next page. This sheet has no answer.", 11));

  const names = pdfItems(puzzle);
  const n = names.length;
  const cell = Math.max(18, Math.min(28, Math.floor(500 / (n + 1))));
  const left = 56;
  const gridTop = 700;
  const grid = [
    line(48, 760, "Zebra Puzzle blank logic grid", 18),
    line(48, 736, "Empty cells only. This sheet has no answer.", 11),
    "0.6 w",
  ];
  for (let i = 0; i <= n; i++) {
    const x = left + i * cell;
    grid.push(`${x} ${gridTop} m ${x} ${gridTop - n * cell} l S`);
    const gy = gridTop - i * cell;
    grid.push(`${left} ${gy} m ${left + n * cell} ${gy} l S`);
  }
  for (let c = 0; c < n; c++) {
    grid.push(line(left + (c + 1) * cell + 2, gridTop + 6, names[c].slice(0, 8), 7));
  }
  for (let r = 0; r < n; r++) {
    grid.push(line(left + 2, gridTop - (r + 1) * cell + Math.max(4, cell / 3), names[r].slice(0, 8), 7));
    for (let c = 0; c < n; c++) {
      if (c <= r) continue;
      const x = left + (c + 1) * cell;
      const cy = gridTop - (r + 1) * cell;
      grid.push(`${x + 1.5} ${cy + 1.5} ${cell - 3} ${cell - 3} re S`);
    }
  }
  return buildPdf([
    { width: 612, height: 792, stream: clues.join("\n") },
    { width: 612, height: 792, stream: grid.join("\n") },
  ]);
}

export function zebraAnswerPdf(puzzle, text) {
  return textPdf("Zebra Puzzle Answer", String(text).split("\n"));
}

export function nonogramPuzzlePdf(rowClues, colClues) {
  const lines = ["Row clues:"];
  for (let i = 0; i < rowClues.length; i++) lines.push(`Row ${i + 1}: ${rowClues[i].length ? rowClues[i].join(" ") : "0"}`);
  lines.push("Column clues:");
  for (let i = 0; i < colClues.length; i++) lines.push(`Column ${i + 1}: ${colClues[i].length ? colClues[i].join(" ") : "0"}`);
  lines.push("");
  lines.push("Blank grid. This sheet has no answer.");
  const width = colClues.length;
  const height = rowClues.length;
  for (let r = 0; r < height; r++) lines.push(".".repeat(width));
  return textPdf("Nonogram", lines);
}

export function nonogramAnswerPdf(rows) {
  return textPdf("Nonogram Answer", rows);
}
