/**
 * Real Chrome check for the grouped Tools menu.
 * At 1024, 1280, and 1440, opening Tools shows every tool name inside the viewport.
 * At 375 the menu starts closed, then opens to the same names.
 * A click on Cipher Decoder opens /cipher-decoder/.
 *
 * Run: node scripts/check-nav.mjs
 * npm test runs this after the unit tests. Needs google-chrome on PATH.
 */
import { spawn } from "node:child_process";
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { generateMaze } from "../src/lib/maze.js";
import { build } from "./build.js";

const dist = build({ distDir: fileURLToPath(new URL("../dist", import.meta.url)) });
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain",
  ".xml": "application/xml",
  ".woff2": "font/woff2",
};

const server = createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  let path = normalize(join(dist, decodeURIComponent(url.pathname)));
  if (!path.startsWith(dist)) {
    res.writeHead(403);
    res.end();
    return;
  }
  try {
    if (statSync(path).isDirectory()) path = join(path, "index.html");
    res.writeHead(200, { "content-type": types[extname(path)] || "application/octet-stream" });
    createReadStream(path).pipe(res);
  } catch {
    res.writeHead(404);
    res.end("missing");
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();

const chrome = spawn(
  process.env.CHROME_PATH || "google-chrome",
  [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--remote-debugging-port=9333",
    `--user-data-dir=/tmp/pct-nav-${process.pid}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

async function waitForChrome() {
  for (let i = 0; i < 40; i++) {
    try {
      return await fetch("http://127.0.0.1:9333/json/version").then((res) => res.json());
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  }
  throw new Error("Chrome did not start");
}

const version = await waitForChrome();
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve) => ws.addEventListener("open", resolve));
let seq = 0;
const pending = new Map();
ws.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
  }
});
function send(method, params = {}, sessionId) {
  const id = ++seq;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
}

const problems = [];
const lines = [];
try {
  const target = await send("Target.createTarget", { url: "about:blank" });
  const attached = await send("Target.attachToTarget", { targetId: target.result.targetId, flatten: true });
  const sessionId = attached.result.sessionId;
  await send("Page.enable", {}, sessionId);
  await send("Runtime.enable", {}, sessionId);
  await send("Input.enable", {}, sessionId);

  const toolNames = [
    "Morse Code Translator",
    "Morse Code Alphabet Chart",
    "Morse Code Decoder",
    "Morse Code Audio Translator",
    "Cryptogram Solver",
    "Cryptogram Puzzles",
    "Cipher Decoder",
    "Cipher Identifier",
    "ROT13 Decoder",
    "Caesar Cipher",
    "Pigpen Cipher",
    "Atbash Cipher",
    "Rail Fence Cipher",
    "Bacon Cipher",
    "Polybius Square",
    "A1Z26 Cipher",
    "Morse Code Practice",
    "SOS Morse Code",
    "Anagram Solver",
    "Anagram Generator",
    "Unscramble Words",
    "Word Search Generator",
    "Word Scramble Maker",
    "Crossword Maker",
    "Word Search Solver",
    "Crossword Solver",
    "Hangman Solver",
    "Missing Letter Word Finder",
    "Word Ladder Solver",
    "Sudoku Solver",
    "Printable Sudoku",
    "Sudoku Generator",
    "Killer Sudoku Solver",
    "Maze Generator",
    "Nonogram Solver",
    "Wingdings Translator",
    "Runes Translator",
    "Hieroglyphics Translator",
    "Scytale Cipher",
    "Book Cipher",
    "Cipher Wheel",
    "Semaphore Flag",
    "Cuneiform Translator",
    "Math Cage Solver",
    "Nonogram Maker",
    "Zebra Puzzle",
  ];
  async function openTools() {
    await send(
      "Runtime.evaluate",
      {
        expression: `(() => {
          const menu = document.querySelector(".tool-menu");
          menu.open = true;
          const groups = document.querySelectorAll(".tool-menu details");
          for (let i = 0; i < groups.length; i++) groups[i].open = true;
          return menu.open === true;
        })()`,
        returnByValue: true,
      },
      sessionId,
    );
    await new Promise((resolve) => setTimeout(resolve, 80));
  }
  async function menuReport() {
    return (
      await send(
        "Runtime.evaluate",
        {
          expression: `(() => {
            const nodes = document.querySelectorAll(".tool-menu a");
            const links = [];
            for (let i = 0; i < nodes.length; i++) {
              const box = nodes[i].getBoundingClientRect();
              links.push({ name: nodes[i].textContent.trim(), left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height });
            }
            return {
              open: document.querySelector(".tool-menu").open,
              scrollW: document.documentElement.scrollWidth,
              clientW: document.documentElement.clientWidth,
              viewW: innerWidth,
              viewH: innerHeight,
              links,
            };
          })()`,
          returnByValue: true,
        },
        sessionId,
      )
    ).result.result.value;
  }
  function missingNames(links) {
    const found = [];
    for (let i = 0; i < links.length; i++) found.push(links[i].name);
    const missing = [];
    for (let i = 0; i < toolNames.length; i++) if (found.indexOf(toolNames[i]) === -1) missing.push(toolNames[i]);
    return missing;
  }

  for (const width of [1024, 1280, 1440]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height: 800, deviceScaleFactor: 1, mobile: false }, sessionId);
    await send("Page.navigate", { url: `http://127.0.0.1:${port}/` }, sessionId);
    await new Promise((resolve) => setTimeout(resolve, 400));
    const closed = await menuReport();
    if (closed.scrollW > closed.clientW + 1) problems.push({ width, scroll: "closed", scrollW: closed.scrollW, clientW: closed.clientW });
    await openTools();
    const value = await menuReport();
    const clipped = value.links.filter(
      (link) => link.width < 2 || link.height < 2 || link.left < -1 || link.right > value.viewW + 1 || link.top < -1 || link.bottom > value.viewH + 1,
    );
    const missing = missingNames(value.links);
    const scroll = value.scrollW > value.clientW + 1;
    const row = `${width}: ${value.links.length} menu links, clipped ${clipped.length}, scroll ${scroll}`;
    lines.push(row);
    console.log(row);
    if (value.links.length !== toolNames.length || missing.length || clipped.length || scroll || !value.open) {
      problems.push({ width, names: value.links.map((link) => link.name), missing, clipped, scrollW: value.scrollW, clientW: value.clientW });
    }
  }

  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 667, deviceScaleFactor: 1, mobile: true }, sessionId);
  await send("Page.navigate", { url: `http://127.0.0.1:${port}/` }, sessionId);
  await new Promise((resolve) => setTimeout(resolve, 400));
  const closedPhone = await menuReport();
  if (closedPhone.open) problems.push({ width: 375, startedOpen: true });
  if (closedPhone.scrollW > closedPhone.clientW + 1) problems.push({ width: 375, scroll: "closed" });
  await openTools();
  const phone = await menuReport();
  const phoneClipped = phone.links.filter((link) => link.width < 2 || link.height < 2 || link.left < -1 || link.right > phone.viewW + 1);
  const phoneMissing = missingNames(phone.links);
  const phoneRow = `375 menu open: ${phone.links.length} links, clipped ${phoneClipped.length}`;
  lines.push(phoneRow);
  console.log(phoneRow);
  if (phone.links.length !== toolNames.length || phoneMissing.length || phoneClipped.length || phone.scrollW > phone.clientW + 1) {
    problems.push({ width: 375, clipped: phoneClipped, names: phone.links.map((link) => link.name), missing: phoneMissing, scrollW: phone.scrollW });
  }
  const decoder = phone.links.find((link) => link.name === "Cipher Decoder");
  if (!decoder) problems.push({ click: "missing Cipher Decoder" });
  else {
    const x = Math.round((decoder.left + decoder.right) / 2);
    const y = Math.round((decoder.top + decoder.bottom) / 2);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }, sessionId);
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 }, sessionId);
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 }, sessionId);
    await new Promise((resolve) => setTimeout(resolve, 500));
    const landed = (await send("Runtime.evaluate", { expression: "location.pathname", returnByValue: true }, sessionId)).result.result.value;
    const clickRow = `click Cipher Decoder ${landed}`;
    lines.push(clickRow);
    console.log(clickRow);
    if (landed !== "/cipher-decoder/") problems.push({ landed, x, y });
  }

  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 667, deviceScaleFactor: 1, mobile: true }, sessionId);
  await send("Page.navigate", { url: `http://127.0.0.1:${port}/` }, sessionId);
  await new Promise((resolve) => setTimeout(resolve, 400));
  await openTools();
  const nonogramBox = (
    await send(
      "Runtime.evaluate",
      {
        expression: `(() => {
          const nodes = document.querySelectorAll(".tool-menu a");
          let link = null;
          for (let i = 0; i < nodes.length; i++) {
            if (nodes[i].textContent.trim() === "Nonogram Solver") link = nodes[i];
          }
          if (!link) return null;
          link.scrollIntoView({ block: "center" });
          const box = link.getBoundingClientRect();
          return { x: box.left + box.width / 2, y: box.top + box.height / 2, width: box.width, height: box.height };
        })()`,
        returnByValue: true,
      },
      sessionId,
    )
  ).result.result.value;
  if (!nonogramBox || nonogramBox.width < 2) problems.push({ click: "missing Nonogram Solver" });
  else {
    const x = Math.round(nonogramBox.x);
    const y = Math.round(nonogramBox.y);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }, sessionId);
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 }, sessionId);
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 }, sessionId);
    await new Promise((resolve) => setTimeout(resolve, 500));
    const landed = (await send("Runtime.evaluate", { expression: "location.pathname", returnByValue: true }, sessionId)).result.result.value;
    const clickRow = `click Nonogram Solver ${landed}`;
    lines.push(clickRow);
    console.log(clickRow);
    if (landed !== "/nonogram-solver/") problems.push({ nonogram: landed, x, y });
  }

  const newTools = [
    ["Morse Code Alphabet Chart", "/morse-code-alphabet-chart/"],
    ["ROT13 Decoder", "/rot13/"],
    ["Morse Code Decoder", "/morse-code-decoder/"],
    ["Morse Code Audio Translator", "/morse-code-audio-translator/"],
    ["Pigpen Cipher", "/pigpen-cipher/"],
    ["Atbash Cipher", "/atbash-cipher/"],
    ["Rail Fence Cipher", "/rail-fence-cipher/"],
    ["Morse Code Practice", "/morse-code-practice/"],
    ["Printable Sudoku", "/printable-sudoku/"],
    ["Sudoku Generator", "/sudoku-generator/"],
    ["Cryptogram Puzzles", "/cryptogram-puzzles/"],
    ["Runes Translator", "/runes-translator/"],
    ["Hangman Solver", "/hangman-solver/"],
    ["Word Ladder Solver", "/word-ladder-solver/"],
    ["Polybius Square", "/polybius-square/"],
    ["A1Z26 Cipher", "/a1z26/"],
    ["Word Search Solver", "/word-search-solver/"],
    ["Hieroglyphics Translator", "/hieroglyphics-translator/"],
    ["Anagram Generator", "/anagram-generator/"],
    ["SOS Morse Code", "/sos-morse-code/"],
    ["Word Scramble Maker", "/word-scramble-maker/"],
    ["Killer Sudoku Solver", "/killer-sudoku-solver/"],
    ["Caesar Cipher", "/caesar-cipher/"],
    ["Bacon Cipher", "/bacon-cipher/"],
    ["Crossword Maker", "/crossword-maker/"],
  ];
  for (let t = 0; t < newTools.length; t++) {
    const name = newTools[t][0];
    const expectedPath = newTools[t][1];
    await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 667, deviceScaleFactor: 1, mobile: true }, sessionId);
    await send("Page.navigate", { url: `http://127.0.0.1:${port}/` }, sessionId);
    await new Promise((resolve) => setTimeout(resolve, 350));
    await openTools();
    const box = (
      await send(
        "Runtime.evaluate",
        {
          expression: `(() => {
            const nodes = document.querySelectorAll(".tool-menu a");
            let link = null;
            for (let i = 0; i < nodes.length; i++) {
              if (nodes[i].textContent.trim() === ${JSON.stringify(name)}) link = nodes[i];
            }
            if (!link) return null;
            link.scrollIntoView({ block: "center" });
            const rect = link.getBoundingClientRect();
            return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, width: rect.width, height: rect.height };
          })()`,
          returnByValue: true,
        },
        sessionId,
      )
    ).result.result.value;
    if (!box || box.width < 2) problems.push({ click: "missing " + name });
    else {
      const x = Math.round(box.x);
      const y = Math.round(box.y);
      await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }, sessionId);
      await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 }, sessionId);
      await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 }, sessionId);
      await new Promise((resolve) => setTimeout(resolve, 400));
      const landed = (await send("Runtime.evaluate", { expression: "location.pathname", returnByValue: true }, sessionId)).result.result.value;
      const clickRow = `click ${name} ${landed}`;
      lines.push(clickRow);
      console.log(clickRow);
      if (landed !== expectedPath) problems.push({ name, landed, x, y });
    }
  }

  for (const width of [320, 375]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height: 667, deviceScaleFactor: 1, mobile: true }, sessionId);
    for (const path of ["/", "/cipher-decoder/", "/cipher-identifier/", "/nonogram-solver/", "/rot13/", "/morse-code-alphabet-chart/", "/morse-code-decoder/", "/morse-code-audio-translator/", "/pigpen-cipher/", "/atbash-cipher/", "/rail-fence-cipher/", "/morse-code-practice/", "/printable-sudoku/", "/sudoku-generator/", "/cryptogram-puzzles/", "/runes-translator/", "/hangman-solver/", "/word-ladder-solver/", "/polybius-square/", "/a1z26/", "/word-search-solver/", "/hieroglyphics-translator/", "/anagram-generator/", "/sos-morse-code/", "/word-scramble-maker/", "/killer-sudoku-solver/", "/caesar-cipher/", "/bacon-cipher/", "/crossword-maker/", "/missing-letter-word-finder/"]) {
      await send("Page.navigate", { url: `http://127.0.0.1:${port}${path}` }, sessionId);
      await new Promise((resolve) => setTimeout(resolve, 300));
      const before = await menuReport();
      if (before.open) problems.push({ width, path, startedOpen: true });
      if (before.scrollW > before.clientW + 1) problems.push({ width, path, scroll: "closed", scrollW: before.scrollW, clientW: before.clientW });
      const inputId =
        path === "/"
          ? "morse-input"
          : path === "/nonogram-solver/"
            ? "row-clues"
            : path === "/rot13/"
              ? "rot13-input"
              : path === "/morse-code-alphabet-chart/"
                ? "chart-input"
                : path === "/morse-code-decoder/"
                  ? "morse-decode-input"
                  : path === "/morse-code-audio-translator/"
                    ? "audio-file"
                    : path === "/pigpen-cipher/"
                      ? "pigpen-input"
                      : path === "/atbash-cipher/"
                        ? "atbash-input"
                        : path === "/rail-fence-cipher/"
                          ? "rail-input"
                          : path === "/morse-code-practice/"
                            ? "practice-answer"
                            : path === "/printable-sudoku/" || path === "/sudoku-generator/"
                              ? "btn-example"
                              : path === "/cryptogram-puzzles/"
                                ? "crypto-puzzle-input"
                                : path === "/runes-translator/"
                                  ? "runes-input"
                                  : path === "/hangman-solver/"
                                    ? "hangman-pattern"
                                    : path === "/word-ladder-solver/"
                                      ? "ladder-start"
                                      : path === "/polybius-square/"
                                        ? "poly-input"
                                        : path === "/a1z26/"
                                          ? "a1z26-input"
                                          : path === "/word-search-solver/"
                                            ? "ws-solve-grid"
                                            : path === "/hieroglyphics-translator/"
                                              ? "hiero-input"
                                              : path === "/anagram-generator/"
                                                ? "anagram-input"
                                                : path === "/sos-morse-code/"
                                                  ? "sos-input"
                                                  : path === "/word-scramble-maker/"
                                                    ? "scramble-words"
                                                    : path === "/killer-sudoku-solver/"
                                                      ? "killer-cages"
                                                      : path === "/caesar-cipher/"
                                                        ? "caesar-input"
                                                        : path === "/bacon-cipher/"
                                                          ? "bacon-input"
                                                          : path === "/crossword-maker/"
                                                            ? "crossword-words"
                                                            : path === "/missing-letter-word-finder/"
                                                              ? "ml-pattern"
                                                              : "cipher-input";
      const first = (
        await send(
          "Runtime.evaluate",
          {
            expression: `(() => {
              const h1 = document.querySelector("h1").getBoundingClientRect();
              const input = document.getElementById(${JSON.stringify(inputId)}).getBoundingClientRect();
              const cols = document.getElementById("col-clues");
              const col = cols ? cols.getBoundingClientRect() : null;
              return { h1: h1.top, h1b: h1.bottom, input: input.top, ih: input.height, col: col ? col.top : null, ch: col ? col.height : null };
            })()`,
            returnByValue: true,
          },
          sessionId,
        )
      ).result.result.value;
      const cluesOk = path !== "/nonogram-solver/" || (first.col < 667 && first.ch > 20);
      if (!(first.h1 >= 0 && first.h1 < 667 && first.h1b > 0 && first.input < 667 && first.ih > 20 && cluesOk)) {
        problems.push({ width, path, first });
      }
      await openTools();
      const after = await menuReport();
      if (after.scrollW > after.clientW + 1) problems.push({ width, path, scroll: "open", scrollW: after.scrollW, clientW: after.clientW });
    }
  }

  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }, sessionId);
  await send("Page.navigate", { url: `http://127.0.0.1:${port}/missing-letter-word-finder/` }, sessionId);
  await new Promise((resolve) => setTimeout(resolve, 300));
  const wide = (
    await send(
      "Runtime.evaluate",
      {
        expression: `(() => {
          const h1 = document.querySelector("h1").getBoundingClientRect();
          const input = document.getElementById("ml-pattern").getBoundingClientRect();
          return {
            name: document.querySelector("h1").textContent,
            h1: h1.top,
            h1b: h1.bottom,
            input: input.top,
            ih: input.height,
            scrollW: document.documentElement.scrollWidth,
            clientW: document.documentElement.clientWidth,
          };
        })()`,
        returnByValue: true,
      },
      sessionId,
    )
  ).result.result.value;
  const wideOk =
    wide.name === "Missing Letter Word Finder" &&
    wide.h1 >= 0 &&
    wide.h1 < 800 &&
    wide.h1b > 0 &&
    wide.input < 800 &&
    wide.ih > 20 &&
    wide.scrollW <= wide.clientW + 1;
  const wideRow = `missing-letter 1280 ${wideOk} input ${Math.round(wide.input)} scroll ${wide.scrollW}/${wide.clientW}`;
  lines.push(wideRow);
  console.log(wideRow);
  if (!wideOk) problems.push({ width: 1280, path: "/missing-letter-word-finder/", wide });

  async function pdfPages(paperWidth, paperHeight) {
    const printed = await send(
      "Page.printToPDF",
      {
        paperWidth,
        paperHeight,
        printBackground: true,
        preferCSSPageSize: false,
      },
      sessionId,
    );
    const text = Buffer.from(printed.result.data, "base64").toString("latin1");
    return (text.match(/\/Type\s*\/Page(?!s)/g) || []).length;
  }
  async function settle(expression) {
    const ready = await send(
      "Runtime.evaluate",
      { expression, awaitPromise: true, returnByValue: true },
      sessionId,
    );
    return ready.result.result.value;
  }

  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
  await send("Page.navigate", { url: `http://127.0.0.1:${port}/maze-generator/` }, sessionId);
  const mazeReady = await settle(`new Promise((resolve) => {
    const start = Date.now();
    const tick = () => {
      const status = document.querySelector("#maze-status");
      if (status && status.textContent.includes("seed")) resolve(true);
      else if (Date.now() - start > 5000) resolve(false);
      else setTimeout(tick, 50);
    };
    tick();
  })`);
  await send("Runtime.evaluate", { expression: "document.getElementById('btn-show').click()", returnByValue: true }, sessionId);
  const mazeShown = await settle(`document.getElementById("maze-answer").classList.contains("answer-only") === false && document.getElementById("maze-answer").classList.contains("print-answer")`);
  const mazeLetter = await pdfPages(8.5, 11);
  const mazeA4 = await pdfPages(8.27, 11.69);
  const mazeRow = `maze print with solution: letter ${mazeLetter}, A4 ${mazeA4}, ready ${mazeReady}, shown ${mazeShown}`;
  lines.push(mazeRow);
  console.log(mazeRow);
  if (!mazeReady || !mazeShown || mazeLetter !== 2 || mazeA4 !== 2) problems.push({ print: "maze", mazeLetter, mazeA4, mazeReady, mazeShown });

  await send("Page.navigate", { url: `http://127.0.0.1:${port}/word-search-generator/` }, sessionId);
  const wordReady = await settle(`new Promise((resolve) => {
    const start = Date.now();
    const words = document.getElementById("ws-words");
    if (words) words.value = "cat, dog, lion";
    const tick = () => {
      document.getElementById("btn-new").click();
      const status = document.getElementById("ws-status").textContent;
      if (status.includes("seed")) resolve(true);
      else if (Date.now() - start > 5000) resolve(false);
      else setTimeout(tick, 150);
    };
    tick();
  })`);
  await send("Runtime.evaluate", { expression: "document.getElementById('btn-show').click()", returnByValue: true }, sessionId);
  const wordShown = await settle(`(() => {
    const answer = document.getElementById("ws-answer");
    return answer.classList.contains("answer-only") === false && answer.classList.contains("print-answer") && /[A-Z]/.test(answer.textContent);
  })()`);
  const wordA4 = await pdfPages(8.27, 11.69);
  const wordRow = `word search print with answer: A4 ${wordA4}, ready ${wordReady}, shown ${wordShown}`;
  lines.push(wordRow);
  console.log(wordRow);
  if (!wordReady || !wordShown || wordA4 !== 2) problems.push({ print: "word-search", wordA4, wordReady, wordShown });

  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 1, mobile: true }, sessionId);
  await send("Page.navigate", { url: `http://127.0.0.1:${port}/sudoku-solver/` }, sessionId);
  await new Promise((resolve) => setTimeout(resolve, 500));
  const sudoku = await settle(`(() => {
    const ids = ["btn-n1", "btn-n2", "btn-n3", "btn-n4", "btn-n5", "btn-n6", "btn-n7", "btn-n8", "btn-n9", "btn-solve"];
    const bottoms = {};
    for (const id of ids) {
      const box = document.getElementById(id).getBoundingClientRect();
      bottoms[id] = Math.round(box.bottom);
    }
    const max = Math.max(...Object.values(bottoms));
    return { bottoms, max, scroll: window.scrollY };
  })()`);
  const sudokuRow = `sudoku 375x812: number keys and Solve bottom ${sudoku.max}`;
  lines.push(sudokuRow);
  console.log(sudokuRow);
  if (!sudoku || sudoku.scroll !== 0 || sudoku.max > 812) problems.push({ sudoku });

  async function go(url) {
    await send("Page.navigate", { url: `http://127.0.0.1:${port}${url}` }, sessionId);
    await new Promise((resolve) => setTimeout(resolve, 350));
  }
  async function value(expression) {
    const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId);
    if (result.result.exceptionDetails) throw new Error(result.result.exceptionDetails.text || "evaluate failed");
    return result.result.result.value;
  }
  async function mouseDrag(points) {
    const first = points[0];
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: first.x, y: first.y, button: "left", clickCount: 1 }, sessionId);
    for (const point of points.slice(1)) {
      await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: point.x, y: point.y, button: "left", buttons: 1 }, sessionId);
    }
    const last = points[points.length - 1];
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: last.x, y: last.y, button: "left", clickCount: 1 }, sessionId);
  }
  async function touchDrag(points) {
    await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: points[0].x, y: points[0].y, id: 1 }] }, sessionId);
    for (const point of points.slice(1)) {
      await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: point.x, y: point.y, id: 1 }] }, sessionId);
    }
    await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }, sessionId);
  }
  const wordCenters = `(() => {
    const want = word;
    const spans = [...document.querySelectorAll("#ws-puzzle [data-x]")];
    const side = Math.round(Math.sqrt(spans.length));
    const grid = Array.from({ length: side }, () => Array(side).fill(""));
    for (const span of spans) grid[span.dataset.y][span.dataset.x] = span.textContent;
    const dirs = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]];
    let found = null;
    for (let y = 0; y < side && !found; y++) {
      for (let x = 0; x < side && !found; x++) {
        for (const [dx, dy] of dirs) {
          const pts = [];
          let ok = true;
          for (let i = 0; i < want.length; i++) {
            const cx = x + dx * i;
            const cy = y + dy * i;
            if (cy < 0 || cx < 0 || cy >= side || cx >= side || grid[cy][cx] !== want[i]) {
              ok = false;
              break;
            }
            pts.push([cx, cy]);
          }
          if (ok) found = pts;
        }
      }
    }
    if (!found) return null;
    document.querySelector("#ws-puzzle").scrollIntoView({ block: "center" });
    return found.map(([x, y]) => {
      const span = document.querySelector('#ws-puzzle [data-x="' + x + '"][data-y="' + y + '"]');
      const box = span.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    });
  })()`;

  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 1, mobile: true }, sessionId);
  const examples = [
    ["/sudoku-solver/", "document.getElementById('paste-input').value.startsWith('530070000') && document.getElementById('cell-0').textContent === '5'"],
    ["/cryptogram-solver/", "document.getElementById('crypto-text').value.startsWith('YGXK')"],
    ["/crossword-solver/", "document.getElementById('cross-pattern').value === 'C?T'"],
    ["/anagram-solver/", "document.getElementById('letters-input').value === 'LISTEN'"],
    ["/unscramble-words/", "document.getElementById('letters-input').value === 'P, L, O, E'"],
    ["/word-search-generator/", "document.getElementById('ws-words').value.includes('ice cream') && !document.getElementById('ws-puzzle').textContent.includes('will show up here')"],
  ];
  for (const [url, check] of examples) {
    await go(url);
    const filled = await value(`new Promise((resolve) => {
      const start = Date.now();
      const tick = () => {
        document.getElementById("btn-example").click();
        const button = document.getElementById("btn-example").getBoundingClientRect();
        const ok = button.width > 20 && button.height > 20 && (${check});
        if (ok) resolve(true);
        else if (Date.now() - start > 5000) resolve(false);
        else setTimeout(tick, 120);
      };
      tick();
    })`);
    const row = `try example ${url} ${filled}`;
    lines.push(row);
    console.log(row);
    if (!filled) problems.push({ example: url });
  }

  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
  await go("/word-search-generator/");
  const playReady = await value(`new Promise((resolve) => {
    const start = Date.now();
    const tick = () => {
      document.getElementById("ws-words").value = "CAT, DOG";
      document.getElementById("ws-size").value = "12";
      const seed = document.getElementById("ws-seed");
      seed.value = "1";
      seed.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      const status = document.getElementById("ws-status").textContent;
      if (status.includes("seed 1")) resolve(true);
      else if (Date.now() - start > 5000) resolve(false);
      else setTimeout(tick, 120);
    };
    tick();
  })`);
  const cat = await value(wordCenters.replace("word", JSON.stringify("CAT")));
  if (cat) await mouseDrag(cat);
  const catFound = await value(`document.querySelector('#ws-list [data-letters="CAT"]')?.classList.contains("found-word") === true`);
  const foundMsg = await value(`document.getElementById("ws-status").textContent`);
  await send("Emulation.setEmulatedMedia", { media: "print" }, sessionId);
  const printClean = await value(`(() => {
    const word = document.querySelector("#ws-list .found-word");
    const cell = document.querySelector("#ws-puzzle .circled");
    return {
      strike: word ? getComputedStyle(word).textDecorationLine : "",
      shadow: cell ? getComputedStyle(cell).boxShadow : "missing",
    };
  })()`);
  await send("Emulation.setEmulatedMedia", { media: "screen" }, sessionId);
  if (!/Found CAT/.test(foundMsg) || printClean.strike === "line-through" || printClean.shadow.includes("rgb")) {
    problems.push({ foundMsg, printClean });
  }
  lines.push(`word feedback ${/Found CAT/.test(foundMsg)} print clean ${printClean.strike !== "line-through"}`);
  console.log(`word feedback ${foundMsg} print ${printClean.strike} ${printClean.shadow}`);
  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 1, mobile: true }, sessionId);
  await new Promise((resolve) => setTimeout(resolve, 200));
  const dog = await value(wordCenters.replace("word", JSON.stringify("DOG")));
  if (dog) await touchDrag(dog);
  const dogFound = await value(`document.querySelector('#ws-list [data-letters="DOG"]')?.classList.contains("found-word") === true`);
  const wordPlay = `word search drag mouse ${catFound} touch ${dogFound} ready ${playReady}`;
  lines.push(wordPlay);
  console.log(wordPlay);
  if (!playReady || !catFound || !dogFound) problems.push({ wordPlay, cat: !!cat, dog: !!dog });

  async function zebraCorners() {
    return value(`(() => {
      document.querySelector("#ws-puzzle").scrollIntoView({ block: "center" });
      const box = (x, y) => document.querySelector('#ws-puzzle [data-x="' + x + '"][data-y="' + y + '"]').getBoundingClientRect();
      const start = box(2, 8);
      const end = box(6, 4);
      const off = box(3, 8);
      const off2 = box(4, 7);
      return [
        { x: start.left + start.width / 2, y: start.top + start.height / 2 },
        { x: off.left + off.width / 2, y: off.top + 1 },
        { x: off2.left + 1, y: off2.top + off2.height / 2 },
        { x: end.left + end.width / 2, y: end.top + end.height / 2 },
      ];
    })()`);
  }
  async function loadZebra() {
    await go("/word-search-generator/");
    return value(`new Promise((resolve) => {
      const start = Date.now();
      const tick = () => {
        document.getElementById("btn-example").click();
        const z = document.querySelector('#ws-puzzle [data-x="2"][data-y="8"]');
        if (z && z.textContent === "Z") resolve(true);
        else if (Date.now() - start > 5000) resolve(false);
        else setTimeout(tick, 120);
      };
      tick();
    })`);
  }
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
  const zebraReady = await loadZebra();
  const zebraMouse = zebraReady ? await zebraCorners() : null;
  if (zebraMouse) await mouseDrag(zebraMouse);
  const zebraMouseFound = await value(`document.querySelector('#ws-list [data-letters="ZEBRA"]')?.classList.contains("found-word") === true`);
  const zebraTouchReady = await loadZebra();
  const zebraTouch = zebraTouchReady ? await zebraCorners() : null;
  if (zebraTouch) await touchDrag(zebraTouch);
  const zebraTouchFound = await value(`document.querySelector('#ws-list [data-letters="ZEBRA"]')?.classList.contains("found-word") === true`);
  const zebraRow = `word search diagonal mouse ${zebraMouseFound} touch ${zebraTouchFound}`;
  lines.push(zebraRow);
  console.log(zebraRow);
  if (!zebraMouseFound || !zebraTouchFound) problems.push({ zebraRow, zebraReady, zebraTouchReady });

  await go("/cryptogram-solver/");
  const cryptoClear = await value(`new Promise((resolve) => {
    const start = Date.now();
    let started = false;
    const tick = () => {
      const text = document.getElementById("crypto-text");
      const button = document.getElementById("btn-solve");
      const results = document.getElementById("crypto-results");
      if (!text || !button || !results) {
        if (Date.now() - start > 8000) resolve(false);
        else setTimeout(tick, 80);
        return;
      }
      if (results.textContent.includes("THIS IS A TEST")) {
        document.getElementById("btn-example").click();
        const after = document.getElementById("crypto-results").textContent;
        resolve(document.getElementById("crypto-text").value.startsWith("YGXK") && !after.includes("THIS IS A TEST"));
        return;
      }
      if (!started) {
        text.value = "GSRH RH Z GVHG";
        button.click();
        started = true;
      }
      if (Date.now() - start > 8000) resolve(false);
      else setTimeout(tick, 200);
    };
    tick();
  })`);
  const cryptoRow = `cryptogram try example clears ${cryptoClear}`;
  lines.push(cryptoRow);
  console.log(cryptoRow);
  if (!cryptoClear) problems.push({ cryptoClear });

  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
  await go("/maze-generator/");
  await value(`new Promise((resolve) => {
    const start = Date.now();
    const tick = () => {
      if (document.getElementById("maze-status").textContent.includes("seed")) resolve(true);
      else if (Date.now() - start > 5000) resolve(false);
      else setTimeout(tick, 50);
    };
    tick();
  })`);
  await value(`(() => {
    document.getElementById("maze-width").value = "5";
    document.getElementById("maze-height").value = "5";
    document.getElementById("maze-seed").value = "1";
    document.getElementById("maze-seed").dispatchEvent(new Event("change", { bubbles: true }));
    document.getElementById("maze-view").scrollIntoView({ block: "center" });
    return true;
  })()`);
  const mazeBox = await value(`(() => {
    const canvas = document.getElementById("maze-view");
    const box = canvas.getBoundingClientRect();
    return { left: box.left, top: box.top, width: box.width, height: box.height, bw: canvas.width, bh: canvas.height };
  })()`);
  const solution = generateMaze(5, 5, 1).solution;
  const pad = 10;
  const cell = 18;
  const mazePoints = solution.map(([x, y]) => ({
    x: mazeBox.left + (pad + (x + 0.5) * cell) * (mazeBox.width / mazeBox.bw),
    y: mazeBox.top + (pad + (y + 0.5) * cell) * (mazeBox.height / mazeBox.bh),
  }));
  await mouseDrag(mazePoints);
  const mazeExit = await value(`document.getElementById("maze-status").textContent.includes("You reached the exit.")`);
  const cleanPrint = await value(`(() => {
    window.dispatchEvent(new Event("beforeprint"));
    const canvas = document.getElementById("maze-view");
    const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    let green = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] < 40 && data[i + 1] > 70 && data[i + 1] < 130 && data[i + 2] > 50 && data[i + 2] < 120) green += 1;
    }
    window.dispatchEvent(new Event("afterprint"));
    return green;
  })()`);
  if (cleanPrint !== 0) problems.push({ cleanPrint });
  lines.push(`maze print clean ${cleanPrint === 0}`);
  console.log(`maze print clean ${cleanPrint === 0}`);
  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 1, mobile: true }, sessionId);
  await new Promise((resolve) => setTimeout(resolve, 200));
  await value(`document.getElementById("maze-view").scrollIntoView({ block: "center" })`);
  const mazePhone = await value(`(() => {
    const canvas = document.getElementById("maze-view");
    const box = canvas.getBoundingClientRect();
    return { left: box.left, top: box.top, width: box.width, height: box.height, bw: canvas.width, bh: canvas.height };
  })()`);
  const phonePoints = solution.map(([x, y]) => ({
    x: mazePhone.left + (pad + (x + 0.5) * cell) * (mazePhone.width / mazePhone.bw),
    y: mazePhone.top + (pad + (y + 0.5) * cell) * (mazePhone.height / mazePhone.bh),
  }));
  await value(`(() => {
    document.getElementById("maze-width").value = "5";
    document.getElementById("maze-height").value = "5";
    document.getElementById("maze-seed").value = "1";
    document.getElementById("maze-seed").dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  })()`);
  const mazePhone2 = await value(`(() => {
    const canvas = document.getElementById("maze-view");
    canvas.scrollIntoView({ block: "center" });
    const box = canvas.getBoundingClientRect();
    return { left: box.left, top: box.top, width: box.width, height: box.height, bw: canvas.width, bh: canvas.height };
  })()`);
  const touchPoints = solution.map(([x, y]) => ({
    x: mazePhone2.left + (pad + (x + 0.5) * cell) * (mazePhone2.width / mazePhone2.bw),
    y: mazePhone2.top + (pad + (y + 0.5) * cell) * (mazePhone2.height / mazePhone2.bh),
  }));
  await touchDrag(touchPoints);
  const mazeTouch = await value(`document.getElementById("maze-status").textContent.includes("You reached the exit.")`);
  const mazePlay = `maze path mouse ${mazeExit} touch ${mazeTouch}`;
  lines.push(mazePlay);
  console.log(mazePlay);
  if (!mazeExit || !mazeTouch) problems.push({ mazeExit, mazeTouch, points: mazePoints.length });

  await go("/maze-generator/");
  const seeds = await value(`new Promise((resolve) => {
    const start = Date.now();
    const tick = () => {
      const status = document.getElementById("maze-status").textContent;
      if (!status.includes("seed")) {
        if (Date.now() - start > 5000) resolve(null);
        else setTimeout(tick, 50);
        return;
      }
      const before = document.getElementById("maze-seed").value;
      document.getElementById("preset-easy").click();
      const after = document.getElementById("maze-seed").value;
      const seed = document.getElementById("maze-seed");
      seed.value = "4242";
      seed.dispatchEvent(new Event("input", { bubbles: true }));
      document.getElementById("preset-hard").click();
      resolve({ before, after, kept: seed.value, status: document.getElementById("maze-status").textContent });
    };
    tick();
  })`);
  const fresh = await value(`new Promise((resolve) => {
    const seed = document.getElementById("maze-seed");
    const stuck = seed.value;
    document.getElementById("btn-new").click();
    const start = Date.now();
    const tick = () => {
      if (seed.value !== stuck) {
        const afterNew = seed.value;
        document.getElementById("preset-easy").click();
        resolve(seed.value !== afterNew);
      } else if (Date.now() - start > 3000) resolve(false);
      else setTimeout(tick, 40);
    };
    tick();
  })`);
  const seedOk = seeds && seeds.after !== seeds.before && seeds.kept === "4242" && seeds.status.includes("40 by 40") && seeds.status.includes("4242") && fresh;
  const seedRow = `maze seeds ${seedOk}`;
  lines.push(seedRow);
  console.log(seedRow);
  if (!seedOk) problems.push({ seeds, fresh });
  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 1, mobile: true }, sessionId);
  const phoneMaze = await value(`(() => {
    document.getElementById("preset-hard").click();
    const canvas = document.getElementById("maze-view");
    const box = canvas.getBoundingClientRect();
    return { width: Math.round(box.width), page: document.documentElement.scrollHeight > 0 };
  })()`);
  lines.push(`maze phone width ${phoneMaze.width}`);
  console.log(`maze phone width ${phoneMaze.width}`);
  if (!phoneMaze || phoneMaze.width < 1000) problems.push({ phoneMaze });

  await go("/word-search-generator/");
  const wsSeed = await value(`new Promise((resolve) => {
    const start = Date.now();
    const tick = () => {
      const words = document.getElementById("ws-words");
      const seed = document.getElementById("ws-seed");
      const status = document.getElementById("ws-status").textContent;
      words.value = "CAT";
      if (!(status.includes("seed") && seed.value !== "3")) {
        seed.value = "3";
        document.getElementById("btn-new").click();
        if (Date.now() - start > 5000) resolve({ seed: seed.value, status });
        else setTimeout(tick, 80);
        return;
      }
      seed.value = "4";
      seed.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      resolve({ seed: seed.value, status: document.getElementById("ws-status").textContent });
    };
    tick();
  })`);
  const wsSeedOk = wsSeed.seed === "4" && wsSeed.status.includes("seed 4");
  const wsSeedRow = `word search seeds ${wsSeedOk}`;
  lines.push(wsSeedRow);
  console.log(wsSeedRow);
  if (!wsSeedOk) problems.push({ wsSeed });

  async function printTitle(url, setTitle, expected) {
    await go(url);
    await value(`new Promise((resolve) => {
      const start = Date.now();
      const tick = () => {
        ${setTitle}
        const title = document.getElementById("print-title");
        if (title && title.textContent === ${JSON.stringify(expected)}) resolve(true);
        else if (Date.now() - start > 5000) resolve(false);
        else setTimeout(tick, 80);
      };
      tick();
    })`);
    await send("Emulation.setEmulatedMedia", { media: "print" }, sessionId);
    await new Promise((resolve) => setTimeout(resolve, 100));
    const printed = await value(`(() => {
      const title = document.getElementById("print-title");
      const h1 = document.querySelector("h1");
      return { text: title ? title.textContent : "", title: title ? getComputedStyle(title).display : "", h1: getComputedStyle(h1).display };
    })()`);
    await send("Emulation.setEmulatedMedia", { media: "screen" }, sessionId);
    return printed;
  }
  const wsPrint = await printTitle(
    "/word-search-generator/",
    `const input = document.getElementById("ws-title"); input.value = "Science Week"; input.dispatchEvent(new Event("input", { bubbles: true }));`,
    "Science Week",
  );
  const mazePrint = await printTitle(
    "/maze-generator/",
    `const input = document.getElementById("maze-title"); input.value = "Class 4"; input.dispatchEvent(new Event("input", { bubbles: true }));`,
    "Class 4",
  );
  const printOk = wsPrint.text === "Science Week" && wsPrint.title !== "none" && wsPrint.h1 === "none" && mazePrint.text === "Class 4" && mazePrint.h1 === "none";
  const printRow = `print titles ${printOk} word ${wsPrint.h1} maze ${mazePrint.h1}`;
  lines.push(printRow);
  console.log(printRow);
  if (!printOk) problems.push({ wsPrint, mazePrint });

  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 1, mobile: true }, sessionId);
  await go("/maze-generator/");
  await value(`new Promise((resolve) => {
    const start = Date.now();
    const tick = () => {
      if (!document.getElementById("maze-status").textContent.includes("seed")) {
        if (Date.now() - start > 5000) resolve(false);
        else setTimeout(tick, 50);
        return;
      }
      document.getElementById("maze-width").value = "40";
      document.getElementById("maze-height").value = "40";
      document.getElementById("maze-seed").value = "403481";
      document.getElementById("maze-seed").dispatchEvent(new Event("change", { bubbles: true }));
      resolve(true);
    };
    tick();
  })`);
  const big = generateMaze(40, 40, 403481).solution;
  async function cellPoint(x, y) {
    return value(`(() => {
      const canvas = document.getElementById("maze-view");
      const board = document.getElementById("maze-board");
      board.scrollIntoView({ block: "start" });
      const pad = 10;
      const cell = 18;
      const scale = canvas.getBoundingClientRect().width / canvas.width;
      const px = (pad + (${x} + 0.5) * cell) * scale;
      const py = (pad + (${y} + 0.5) * cell) * scale;
      board.scrollLeft = Math.max(0, px - 40);
      board.scrollTop = Math.max(0, py - 40);
      const box = canvas.getBoundingClientRect();
      return {
        x: box.left + (pad + (${x} + 0.5) * cell) * (box.width / canvas.width),
        y: box.top + (pad + (${y} + 0.5) * cell) * (box.height / canvas.height),
      };
    })()`);
  }
  async function swipe(from, to) {
    const start = await cellPoint(from[0], from[1]);
    await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: start.x, y: start.y, id: 1 }] }, sessionId);
    const end = await cellPoint(to[0], to[1]);
    await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: end.x, y: end.y, id: 1 }] }, sessionId);
    await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }, sessionId);
  }
  async function panOn(cell) {
    const finger = await cellPoint(cell[0], cell[1]);
    const second = { x: finger.x + 28, y: finger.y + 18 };
    await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: finger.x, y: finger.y, id: 1 }] }, sessionId);
    await send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [
        { x: finger.x, y: finger.y, id: 1 },
        { x: second.x, y: second.y, id: 2 },
      ],
    }, sessionId);
    await send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        { x: finger.x - 24, y: finger.y - 12, id: 1 },
        { x: second.x - 24, y: second.y - 12, id: 2 },
      ],
    }, sessionId);
    await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }, sessionId);
  }
  await swipe(big[0], big[9]);
  const swiped = Number(await value(`document.getElementById("maze-view").dataset.steps`));
  const beforePan = await value(`document.getElementById("maze-status").textContent`);
  await panOn(big[4]);
  const afterPan = Number(await value(`document.getElementById("maze-view").dataset.steps`));
  const panStatus = await value(`document.getElementById("maze-status").textContent`);
  let cursor = 9;
  let pans = 1;
  let panKept = true;
  while (cursor < big.length - 1) {
    const next = Math.min(cursor + 12, big.length - 1);
    await swipe(big[cursor], big[next]);
    cursor = next;
    if (pans < 4) {
      const before = Number(await value(`document.getElementById("maze-view").dataset.steps`));
      await panOn(big[4]);
      const after = Number(await value(`document.getElementById("maze-view").dataset.steps`));
      if (after !== before) panKept = false;
      pans += 1;
    }
  }
  const ended = await value(`document.getElementById("maze-status").textContent.includes("You reached the exit.")`);
  const full = Number(await value(`document.getElementById("maze-view").dataset.steps`));
  const panOk = swiped === 10 && afterPan === 10 && panKept && panStatus === beforePan && !panStatus.includes("blocked") && ended && full === big.length && pans === 4;
  const panRow = `maze pan ${panOk} swipe ${swiped} kept ${afterPan} end ${full}/${big.length} pans ${pans}`;
  lines.push(panRow);
  console.log(panRow);
  if (!panOk) problems.push({ panRow, beforePan, panStatus, ended });

  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
  const turnSeeds = [586791, 912292, 431932, 868627, 747330];
  for (const seed of turnSeeds) {
    await go("/maze-generator/");
    await value(`new Promise((resolve) => {
      const start = Date.now();
      const tick = () => {
        if (!document.getElementById("maze-status").textContent.includes("seed")) {
          if (Date.now() - start > 5000) resolve(false);
          else setTimeout(tick, 50);
          return;
        }
        document.getElementById("maze-width").value = "10";
        document.getElementById("maze-height").value = "10";
        document.getElementById("maze-seed").value = "${seed}";
        document.getElementById("maze-seed").dispatchEvent(new Event("change", { bubbles: true }));
        resolve(true);
      };
      tick();
    })`);
    const route = generateMaze(10, 10, seed).solution;
    const points = [];
    for (let i = 0; i < route.length; i += 3) points.push(await cellPoint(route[i][0], route[i][1]));
    const last = route[route.length - 1];
    points.push(await cellPoint(last[0], last[1]));
    await mouseDrag(points);
    const turn = await value(`(() => {
      const status = document.getElementById("maze-status").textContent;
      return { steps: Number(document.getElementById("maze-view").dataset.steps), status };
    })()`);
    const turnOk = turn.steps === route.length && turn.status.includes("You reached the exit.") && !turn.status.includes("blocked");
    const turnRow = `maze u-turn ${seed} ${turnOk} ${turn.steps}/${route.length}`;
    lines.push(turnRow);
    console.log(turnRow);
    if (!turnOk) problems.push({ seed, turn });
  }

  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }, sessionId);
  await go("/");
  const header = await value(`(() => {
    const brand = document.querySelector(".brand").getBoundingClientRect();
    const summary = document.querySelector(".tool-menu summary").getBoundingClientRect();
    const search = document.getElementById("header-search").getBoundingClientRect();
    const input = document.getElementById("header-search");
    return {
      brandTop: Math.round(brand.top),
      toolsTop: Math.round(summary.top),
      searchTop: Math.round(search.top),
      searchW: Math.round(search.width),
      placeholder: input.getAttribute("placeholder"),
      font: parseFloat(getComputedStyle(input).fontSize),
      wrap: document.querySelector(".top").getBoundingClientRect().height,
    };
  })()`);
  const headerOk =
    Math.abs(header.brandTop - header.toolsTop) < 16 &&
    Math.abs(header.toolsTop - header.searchTop) < 16 &&
    header.searchW >= 160 &&
    header.placeholder === "Search tools" &&
    header.font >= 16 &&
    header.wrap < 80;
  lines.push(`header 1280 ${headerOk} h${header.wrap}`);
  console.log(lines.at(-1));
  if (!headerOk) problems.push({ header });
  await value(`(() => {
    const input = document.getElementById("header-search");
    input.value = "caesar";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
  const searchHit = await value(`document.querySelector("#header-search-results a")?.textContent || ""`);
  lines.push(`search caesar ${searchHit}`);
  console.log(lines.at(-1));
  if (searchHit !== "Caesar Cipher") problems.push({ searchHit });

  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 700, deviceScaleFactor: 1, mobile: true }, sessionId);
  const paths = await value(`JSON.parse(document.getElementById("tool-index").textContent).map((tool) => tool.path)`);
  for (const path of paths) {
    await go(path);
    const report = await value(`(() => {
      const brand = document.querySelector(".brand").getBoundingClientRect();
      const summary = document.querySelector(".tool-menu summary").getBoundingClientRect();
      const h1 = document.querySelector("h1").getBoundingClientRect();
      const field = document.querySelector("textarea, input:not([type=search]):not(.sudoku-key), .tool");
      const fieldTop = field ? field.getBoundingClientRect().top : 9999;
      const short = [];
      for (const el of document.querySelectorAll("button.btn, a.btn, .tool-menu summary")) {
        const box = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        if (style.display === "none" || el.hidden || box.height === 0) continue;
        if (el.closest && el.closest(".grid, .killer-grid, .zebra-board, .cage-board, .maker-board")) continue;
        if (box.height < 44) short.push((el.id || el.className || el.tagName) + ":" + Math.round(box.height));
      }
      const small = [];
      for (const el of document.querySelectorAll("p, label, button, a, input, textarea, h1, h2")) {
        const style = getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden") continue;
        const size = parseFloat(style.fontSize);
        if (size < 16) small.push((el.id || el.tagName) + ":" + size);
        if (small.length > 6) break;
      }
      return {
        scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        sameRow: summary.top < brand.bottom && brand.top < summary.bottom && summary.bottom < 90,
        h1Top: Math.round(h1.top),
        fieldTop: Math.round(fieldTop),
        short: short.slice(0, 6),
        small: small.slice(0, 6),
        take: !!document.querySelector(".take-puzzle h2"),
        recommend: !!document.querySelector(".recommend h2"),
      };
    })()`);
    const ok = report.scroll <= 1 && report.sameRow && report.h1Top < 220 && report.fieldTop < 700 && !report.short.length && !report.small.length && report.take && report.recommend;
    if (!ok) {
      problems.push({ path, report });
      lines.push(`375 ${path} FAIL ${JSON.stringify(report)}`);
      console.log(lines.at(-1));
    }
  }
  lines.push(`375 layout ${paths.length} pages`);
  console.log(lines.at(-1));

  await go("/morse-code-alphabet-chart/");
  const chart = await value(`Math.round(document.getElementById("chart-input").getBoundingClientRect().top)`);
  lines.push(`chart input top ${chart}`);
  console.log(lines.at(-1));
  if (chart > 700) problems.push({ chart });

  await go("/");
  await new Promise((resolve) => setTimeout(resolve, 200));
  const morse = await value(`(() => ({ input: document.getElementById("morse-input").value, output: document.getElementById("morse-output").value }))()`);
  lines.push(`morse prefill ${morse.input} ${morse.output}`);
  console.log(lines.at(-1));
  if (morse.input !== "SOS" || !morse.output.includes("...")) problems.push({ morse });

  async function clickButton(id) {
    const box = await value(`(() => {
      const el = document.getElementById(${JSON.stringify(id)});
      el.scrollIntoView({ block: "center" });
      const rect = el.getBoundingClientRect();
      return { x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.top + rect.height / 2) };
    })()`);
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: box.x, y: box.y, button: "left", clickCount: 1 }, sessionId);
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box.x, y: box.y, button: "left", clickCount: 1 }, sessionId);
  }
  await go("/crossword-maker/");
  await new Promise((resolve) => setTimeout(resolve, 250));
  await clickButton("btn-make");
  await new Promise((resolve) => setTimeout(resolve, 300));
  const made = await value(`(() => {
    const box = document.getElementById("crossword-puzzle").getBoundingClientRect();
    return { top: Math.round(box.top), text: document.getElementById("crossword-puzzle").textContent.slice(0, 40) };
  })()`);
  lines.push(`crossword make top ${made.top}`);
  console.log(lines.at(-1));
  if (made.top < 0 || made.top > 700) problems.push({ made });

  await go("/sudoku-generator/");
  await new Promise((resolve) => setTimeout(resolve, 250));
  await clickButton("btn-generate");
  await new Promise((resolve) => setTimeout(resolve, 500));
  const generated = await value(`(() => {
    const box = document.getElementById("puzzles").getBoundingClientRect();
    return { top: Math.round(box.top), text: document.getElementById("gen-status").textContent };
  })()`);
  lines.push(`sudoku generate top ${generated.top} ${generated.text}`);
  console.log(lines.at(-1));
  if (generated.top < 0 || generated.top > 700) problems.push({ generated });

  await go("/sudoku-solver/");
  await new Promise((resolve) => setTimeout(resolve, 400));
  await clickButton("btn-check");
  await new Promise((resolve) => setTimeout(resolve, 400));
  const checked = await value(`(() => {
    const box = document.getElementById("sudoku-status").getBoundingClientRect();
    return { top: Math.round(box.top), text: document.getElementById("sudoku-status").textContent };
  })()`);
  lines.push(`sudoku check top ${checked.top} ${checked.text}`);
  console.log(lines.at(-1));
  if (checked.top < 0 || checked.top > 700) problems.push({ checked });
} finally {
  ws.close();
  chrome.kill();
  server.close();
}

if (problems.length) {
  console.error(JSON.stringify(problems, null, 2));
  process.exit(1);
}
console.log("nav check passed");
console.log(lines.join("\n"));
