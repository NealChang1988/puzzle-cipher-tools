import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { findPhrases } from "../src/lib/anagram-phrase.js";
import { a1z26Decode, polybiusDecode, polybiusEncode, railFenceEncode } from "../src/lib/ciphers.js";
import { clueLabel, crosswordDocument, parseEntries, placeCrossword } from "../src/lib/crossword-maker.js";
import { hieroEncode } from "../src/lib/hieroglyphs.js";
import { morseDirectionHint, translate } from "../src/lib/morse.js";
import { runesEncode } from "../src/lib/runes.js";
import { hashSeed } from "../src/lib/seed.js";
import { generateSudokus } from "../src/lib/sudoku.js";
import { encodeLevels, indexFromParts, parseLevelTsv, splitWords } from "../src/lib/wordlist.js";

const root = new URL("..", import.meta.url);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (name.endsWith(".js")) out.push(path);
  }
  return out;
}

test("source does not write inline style attributes", () => {
  const files = walk(join(root.pathname, "src"));
  for (let i = 0; i < files.length; i++) {
    const text = readFileSync(files[i], "utf8");
    assert.equal(text.includes('setAttribute("style"'), false, files[i]);
    assert.equal(text.includes("setAttribute('style'"), false, files[i]);
  }
});

test("string seeds hash and numeric seeds stay put", async () => {
  assert.equal(hashSeed(42), 42);
  assert.equal(hashSeed("42"), 42);
  assert.equal(hashSeed("11"), 11);
  assert.notEqual(hashSeed("hello"), 1);
  assert.notEqual(hashSeed("你好😀"), 1);
  assert.notEqual(hashSeed("hello"), hashSeed("你好😀"));
  const hello = await generateSudokus({ size: 9, difficulty: "easy", count: 1, seed: "hello" });
  const wave = await generateSudokus({ size: 9, difficulty: "easy", count: 1, seed: "你好😀" });
  const number = await generateSudokus({ size: 9, difficulty: "easy", count: 1, seed: 42 });
  const again = await generateSudokus({ size: 9, difficulty: "easy", count: 1, seed: "42" });
  assert.equal(hello.ok && wave.ok && number.ok, true);
  assert.notEqual(hello.puzzles[0].puzzle.join(""), wave.puzzles[0].puzzle.join(""));
  assert.equal(number.puzzles[0].puzzle.join(""), again.puzzles[0].puzzle.join(""));
});

test("polybius reads an even run of digits and keeps one emoji together", () => {
  const hello = polybiusDecode("2315313134");
  assert.equal(hello.output, "HELLO");
  assert.equal(hello.unknown.length, 0);
  const emoji = "\uD83D\uDE00";
  const coded = polybiusEncode("A" + emoji);
  assert.equal(coded.unknown.length, 1);
  assert.equal(coded.unknown[0], emoji);
  const fence = railFenceEncode(emoji + emoji, 2);
  assert.equal([...fence.output].length, 2);
  const signs = hieroEncode(emoji);
  assert.deepEqual(signs.unknown, [emoji]);
  const runes = runesEncode(emoji);
  assert.deepEqual(runes.unknown, [emoji]);
  const a1 = a1z26Decode("8 5 12 12 15");
  assert.equal(a1.output, "HELLO");
});

test("anagram phrases keep one line per word set", () => {
  const words = splitWords(readFileSync(new URL("../data/enable1.txt", import.meta.url), "utf8"));
  const levels = encodeLevels(words, parseLevelTsv(readFileSync(new URL("../data/scowl-levels-le70.tsv", import.meta.url), "utf8")));
  const offensive = readFileSync(new URL("../data/offensive-single.txt", import.meta.url), "utf8");
  const index = indexFromParts(words.join("\n"), levels, offensive);
  const dorm = findPhrases(index, "DORMITORY");
  assert.equal(dorm.phrases.includes("DIRTY ROOM"), true);
  const seen = new Set();
  for (let i = 0; i < dorm.phrases.length; i++) {
    const parts = dorm.phrases[i].toLowerCase().split(" ").sort();
    const sig = parts.join(" ");
    assert.equal(seen.has(sig), false, sig);
    seen.add(sig);
  }
  assert.ok(dorm.phrases.length < 30);
  const clint = findPhrases(index, "CLINT EASTWOOD");
  assert.equal(clint.phrases.includes("OLD WEST ACTION"), true);
});

test("crossword clues show a length and the ten fruit words are reported", () => {
  assert.equal(clueLabel({ word: "APPLE", clue: "" }), "(5)");
  assert.equal(clueLabel({ word: "APPLE", clue: "A fruit" }), "A fruit");
  const raw = `apple | A red or green fruit
Banana|Long yellow fruit
 cherry  | Small red fruit with a pit
grape | Grows in bunches
LEMON | Sour yellow fruit
orange | Also a colour
peach | Fuzzy fruit
melon | Big fruit with many seeds
kiwi | Brown and fuzzy outside
mango | Tropical fruit`;
  const entries = parseEntries(raw);
  assert.equal(entries.length, 10);
  assert.equal(entries[0].clue, "A red or green fruit");
  assert.equal(entries[2].word, "CHERRY");
  const made = placeCrossword(entries, { maxSide: 15, autofill: false });
  const named = [];
  for (let i = 0; i < made.across.length; i++) named.push(made.across[i].word);
  for (let i = 0; i < made.down.length; i++) named.push(made.down[i].word);
  for (let i = 0; i < entries.length; i++) {
    const word = entries[i].word;
    assert.equal(named.includes(word) || made.unplaced.includes(word), true, word);
  }
  const pdf = crosswordDocument(made.grid.length ? made : { grid: ["APPLE"], across: [{ word: "APPLE", number: 1, clue: "" }], down: [] });
  assert.match(pdf, /\/Count 2/);
  const packed = translate("...---...", "morse");
  assert.equal(morseDirectionHint("...---..."), "spaces");
  assert.equal(morseDirectionHint("\u2026---\u2026"), "spaces");
  assert.equal(morseDirectionHint("Meet me at the old oak tree at 7pm!"), "text");
  assert.equal(packed.direction, "morse");
});
