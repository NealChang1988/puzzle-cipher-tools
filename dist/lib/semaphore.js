/**
 * Flag semaphore from the viewer's point of view, facing the signaler.
 * Directions: down, down-left, left, up-left, up, up-right, right, down-right.
 * Screen left is the signaler's right hand; screen right is the signaler's left hand.
 */

export const DIRECTIONS = ["down", "down-left", "left", "up-left", "up", "up-right", "right", "down-right"];

/** Signaler LH/RH converted to viewer screen-left and screen-right flags. */
export const SEMAPHORE = {
  A: { left: "down-left", right: "down", label: "A or 1" },
  B: { left: "left", right: "down", label: "B or 2" },
  C: { left: "up-left", right: "down", label: "C or 3" },
  D: { left: "up", right: "down", label: "D or 4" },
  E: { left: "down", right: "up-right", label: "E or 5" },
  F: { left: "down", right: "right", label: "F or 6" },
  G: { left: "down", right: "down-right", label: "G or 7" },
  H: { left: "down-left", right: "left", label: "H or 8" },
  I: { left: "down-left", right: "up-left", label: "I or 9" },
  J: { left: "up", right: "right", label: "Letters follow" },
  K: { left: "down-left", right: "up", label: "K or 0" },
  L: { left: "down-left", right: "up-right", label: "L" },
  M: { left: "down-left", right: "right", label: "M" },
  N: { left: "down-left", right: "down-right", label: "N" },
  O: { left: "left", right: "up-left", label: "O" },
  P: { left: "left", right: "up", label: "P" },
  Q: { left: "left", right: "up-right", label: "Q" },
  R: { left: "left", right: "right", label: "R" },
  S: { left: "down-right", right: "left", label: "S" },
  T: { left: "up-left", right: "up", label: "T" },
  U: { left: "up-left", right: "up-right", label: "U" },
  V: { left: "up", right: "down-right", label: "V" },
  W: { left: "right", right: "up-right", label: "W" },
  X: { left: "down-right", right: "up-right", label: "X" },
  Y: { left: "up-left", right: "right", label: "Y" },
  Z: { left: "down-right", right: "right", label: "Z" },
  NUM: { left: "up", right: "up-right", label: "Numbers follow" },
  SPACE: { left: "down", right: "down", label: "Space" },
};

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function poseFor(token) {
  if (token === " " || token === "SPACE") return SEMAPHORE.SPACE;
  if (token === "NUM" || token === "#") return SEMAPHORE.NUM;
  const raw = String(token || "");
  if (raw === "0") return SEMAPHORE.K;
  if (/^[1-9]$/.test(raw)) return SEMAPHORE[LETTERS.charAt(Number(raw) - 1)];
  const up = raw.toUpperCase();
  return SEMAPHORE[up] || null;
}

function pairKey(left, right) {
  return [left, right].slice().sort().join("|");
}

export function letterFromPose(left, right) {
  const keys = Object.keys(SEMAPHORE);
  const wanted = pairKey(left, right);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const pose = SEMAPHORE[key];
    if (pose.left === left && pose.right === right) return key;
  }
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const pose = SEMAPHORE[key];
    if (pairKey(pose.left, pose.right) === wanted) return key;
  }
  return "";
}

export function textToSemaphore(text) {
  const raw = String(text || "");
  if (!raw.trim()) return { ok: false, error: "Type a message with letters, numbers, or spaces." };
  const steps = [];
  const unknown = [];
  let numeric = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charAt(i);
    if (ch === " ") {
      steps.push({ kind: "space", token: "SPACE", source: " " });
      continue;
    }
    if (/[0-9]/.test(ch)) {
      if (!numeric) {
        steps.push({ kind: "signal", token: "NUM", source: "Numbers follow" });
        numeric = true;
      }
      const letter = ch === "0" ? "K" : LETTERS.charAt(Number(ch) - 1);
      steps.push({ kind: "signal", token: letter, source: ch });
      continue;
    }
    if (/[A-Za-z]/.test(ch)) {
      if (numeric) {
        steps.push({ kind: "signal", token: "J", source: "Letters follow" });
        numeric = false;
      }
      steps.push({ kind: "signal", token: ch.toUpperCase(), source: ch.toUpperCase() });
      continue;
    }
    unknown.push({ char: ch, position: i + 1 });
  }
  if (numeric) steps.push({ kind: "signal", token: "J", source: "Letters follow" });
  return {
    ok: unknown.length === 0 && steps.length > 0,
    steps,
    unknown,
    error: unknown.length
      ? unknown.map((item) => `Unsupported character "${item.char}" at position ${item.position}.`).join(" ")
      : steps.length
        ? ""
        : "Type a message with letters, numbers, or spaces.",
  };
}

export function semaphoreToText(tokens) {
  let numeric = false;
  let out = "";
  const unknown = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === "SPACE" || token === " ") {
      numeric = false;
      out += " ";
      continue;
    }
    if (token === "NUM") {
      numeric = true;
      continue;
    }
    if (token === "J" && numeric) {
      numeric = false;
      continue;
    }
    if (numeric) {
      if (token === "K" || token === "0") out += "0";
      else if (token >= "A" && token <= "I") out += String(token.charCodeAt(0) - 64);
      else if (token >= "1" && token <= "9") out += token;
      else unknown.push({ token, position: i + 1 });
      continue;
    }
    if (token >= "A" && token <= "Z") out += token;
    else unknown.push({ token, position: i + 1 });
  }
  return { output: out, unknown };
}

export function chartRows() {
  const rows = [];
  for (let i = 0; i < LETTERS.length; i++) {
    const letter = LETTERS.charAt(i);
    rows.push({ letter, ...SEMAPHORE[letter] });
  }
  for (let n = 1; n <= 9; n++) rows.push({ letter: String(n), ...SEMAPHORE[LETTERS.charAt(n - 1)], digit: true });
  rows.push({ letter: "0", ...SEMAPHORE.K, digit: true });
  rows.push({ letter: "Numbers follow", ...SEMAPHORE.NUM });
  rows.push({ letter: "Letters follow", ...SEMAPHORE.J });
  return rows;
}
