/**
 * Scytale: write letters row by row, read them column by column.
 * Spaces and punctuation are removed first. Decode keeps pad letters.
 */

export const MAX_CHARS = 1000;
export const MIN_COLS = 2;
export const MAX_COLS = 20;

export function lettersOnly(text) {
  let out = "";
  const raw = String(text || "");
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charAt(i);
    if (/[A-Za-z]/.test(ch)) out += ch.toUpperCase();
  }
  return out;
}

export function removedNote(text) {
  const raw = String(text || "");
  let removed = 0;
  for (let i = 0; i < raw.length; i++) {
    if (!/[A-Za-z]/.test(raw.charAt(i))) removed += 1;
  }
  if (!removed) return "";
  return "Spaces and punctuation were removed first. Only letters A to Z are wrapped.";
}

function padChar(value) {
  const ch = String(value || "X").trim().toUpperCase();
  if (!/^[A-Z]$/.test(ch)) return null;
  return ch;
}

export function scytaleGrid(letters, cols, pad) {
  const width = cols;
  const fill = pad;
  let body = letters;
  const extra = (width - (body.length % width)) % width;
  if (extra) body += fill.repeat(extra);
  const rows = [];
  for (let i = 0; i < body.length; i += width) rows.push(body.slice(i, i + width));
  return { rows, padded: extra, text: body };
}

export function readColumns(rows) {
  if (!rows.length) return "";
  const width = rows[0].length;
  let out = "";
  for (let c = 0; c < width; c++) {
    for (let r = 0; r < rows.length; r++) out += rows[r].charAt(c);
  }
  return out;
}

export function scytaleEncode(text, cols, padValue) {
  const pad = padChar(padValue);
  if (pad == null) return { ok: false, error: "Use one letter A to Z as the pad character." };
  if (!Number.isInteger(cols) || cols < MIN_COLS || cols > MAX_COLS) {
    return { ok: false, error: "Use 2 to 20 letters per row." };
  }
  const letters = lettersOnly(text);
  if (!letters) return { ok: false, error: "Type at least one letter A to Z." };
  const grid = scytaleGrid(letters, cols, pad);
  const output = readColumns(grid.rows);
  let note = removedNote(text);
  if (grid.padded) {
    const padNote = `${letters.length} letters pad ${grid.padded} ${pad}${grid.padded === 1 ? "" : "s"} to ${grid.text.length}.`;
    note = note ? `${note} ${padNote}` : padNote;
  }
  return { ok: true, output, rows: grid.rows, padded: grid.padded, letters, note, cols };
}

export function scytaleDecode(text, cols) {
  if (!Number.isInteger(cols) || cols < MIN_COLS || cols > MAX_COLS) {
    return { ok: false, error: "Use 2 to 20 letters per row." };
  }
  const letters = lettersOnly(text);
  if (!letters) return { ok: false, error: "Type at least one letter A to Z." };
  if (letters.length % cols !== 0) {
    return {
      ok: false,
      error: `The message length ${letters.length} is not a multiple of ${cols}. Try another size, or use Try all sizes.`,
    };
  }
  const rowsCount = letters.length / cols;
  const rows = [];
  for (let r = 0; r < rowsCount; r++) rows.push("");
  let i = 0;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rowsCount; r++) {
      rows[r] += letters.charAt(i);
      i += 1;
    }
  }
  const output = rows.join("");
  let note = removedNote(text);
  const padNote = "Pad letters stay in the decoded line. Remove a trailing pad letter yourself if the original message did not use it.";
  note = note ? `${note} ${padNote}` : padNote;
  return { ok: true, output, rows, note, cols };
}

export function scytaleTryAll(text) {
  const letters = lettersOnly(text);
  if (!letters) return { ok: false, error: "Type at least one letter A to Z." };
  const rows = [];
  for (let cols = MIN_COLS; cols <= MAX_COLS; cols++) {
    if (letters.length % cols !== 0) {
      rows.push({ cols, ok: false, output: "", error: `Length ${letters.length} is not a multiple of ${cols}.` });
      continue;
    }
    const made = scytaleDecode(letters, cols);
    rows.push({ cols, ok: true, output: made.output, error: "" });
  }
  return { ok: true, rows, note: removedNote(text) };
}
