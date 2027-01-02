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

export function zebraPuzzlePdf(puzzle) {
  const lines = [`Houses: ${puzzle.houses}`, "Clues:"];
  for (let i = 0; i < puzzle.clues.length; i++) lines.push(`${i + 1}. ${puzzle.clues[i].text}`);
  lines.push("");
  lines.push("Fill the grid. This sheet has no answer.");
  for (let c = 0; c < puzzle.categories.length; c++) {
    lines.push(`${puzzle.categories[c].name}: ${puzzle.categories[c].items.join(", ")}`);
  }
  return textPdf("Zebra Puzzle", lines);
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
