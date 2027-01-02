import { DIRECTIONS, chartRows, letterFromPose, poseFor, semaphoreToText, textToSemaphore } from "../lib/semaphore.js";
import { canvasPng, copyResult, setDisabled } from "./ext-ui.js";

const ANGLES = {
  down: 90,
  "down-left": 135,
  left: 180,
  "up-left": 225,
  up: 270,
  "up-right": 315,
  right: 0,
  "down-right": 45,
};

function svgPose(doc, pose, label) {
  const svg = doc.createElementNS ? doc.createElementNS("http://www.w3.org/2000/svg", "svg") : doc.createElement("svg");
  svg.setAttribute("viewBox", "0 0 80 90");
  svg.setAttribute("width", "80");
  svg.setAttribute("height", "90");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", label);
  const body = doc.createElementNS ? doc.createElementNS("http://www.w3.org/2000/svg", "circle") : doc.createElement("circle");
  body.setAttribute("cx", "40");
  body.setAttribute("cy", "22");
  body.setAttribute("r", "8");
  svg.append(body);
  function arm(dir, originX) {
    const rad = ((ANGLES[dir] || 90) * Math.PI) / 180;
    const x2 = originX + Math.cos(rad) * 22;
    const y2 = 40 + Math.sin(rad) * 22;
    const line = doc.createElementNS ? doc.createElementNS("http://www.w3.org/2000/svg", "line") : doc.createElement("line");
    line.setAttribute("x1", String(originX));
    line.setAttribute("y1", "40");
    line.setAttribute("x2", String(x2));
    line.setAttribute("y2", String(y2));
    svg.append(line);
  }
  arm(pose.left, 32);
  arm(pose.right, 48);
  return svg;
}

export function drawSemaphoreFigure(ctx, pose, x, y, scale) {
  const s = scale || 1;
  ctx.save?.();
  ctx.strokeStyle = "#1c1915";
  ctx.fillStyle = "#fffaf1";
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.arc(x, y, 8 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  function arm(dir, originX, flagA, flagB) {
    const rad = ((ANGLES[dir] || 90) * Math.PI) / 180;
    const x2 = originX + Math.cos(rad) * 28 * s;
    const y2 = y + 18 * s + Math.sin(rad) * 28 * s;
    ctx.beginPath();
    ctx.moveTo(originX, y + 18 * s);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.fillStyle = flagA;
    ctx.fillRect(x2 - 7 * s, y2 - 7 * s, 14 * s, 7 * s);
    ctx.fillStyle = flagB;
    ctx.fillRect(x2 - 7 * s, y2, 14 * s, 7 * s);
    ctx.fillStyle = "#fffaf1";
  }
  arm(pose.left, x - 8 * s, "#c1121f", "#f4d35e");
  arm(pose.right, x + 8 * s, "#f4d35e", "#c1121f");
  ctx.restore?.();
}

export function mount(doc) {
  const input = doc.getElementById("sema-input");
  const output = doc.getElementById("sema-output");
  const stage = doc.getElementById("sema-stage");
  const status = doc.getElementById("sema-status");
  const decodeBox = doc.getElementById("sema-decode");
  let mode = "encode";
  let last = "";
  let left = "down";
  let right = "down";
  let tokens = [];
  let steps = [];

  function fail(message) {
    output.value = "";
    last = "";
    steps = [];
    stage.textContent = "";
    status.textContent = message;
    setDisabled(doc, ["btn-copy", "btn-png"], true);
  }

  function paint(next) {
    steps = next;
    stage.textContent = "";
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const wrap = doc.createElement("figure");
      const pose = poseFor(step.token);
      if (pose) wrap.append(svgPose(doc, pose, step.source || step.token));
      const cap = doc.createElement("figcaption");
      cap.textContent = step.source || step.token;
      wrap.append(cap);
      stage.append(wrap);
    }
  }

  function renderEncode() {
    if ([...input.value].length > 200) return fail("Use 200 characters or fewer.");
    const made = textToSemaphore(input.value);
    paint(made.steps || []);
    const text = (made.steps || []).map((step) => step.source).join(" ");
    output.value = text;
    last = made.ok ? text : "";
    status.textContent = made.error || "";
    setDisabled(doc, ["btn-copy", "btn-png"], !made.ok);
  }

  function renderDecode() {
    const made = semaphoreToText(tokens);
    output.value = made.output;
    last = made.output;
    paint(tokens.map((token) => ({ token, source: token })));
    status.textContent = made.unknown.length ? "Some poses are not letters." : "";
    setDisabled(doc, ["btn-copy", "btn-png"], !made.output);
    doc.getElementById("sema-left-label").textContent = left;
    doc.getElementById("sema-right-label").textContent = right;
  }

  function render() {
    if (mode === "encode") renderEncode();
    else renderDecode();
  }

  function setMode(next) {
    mode = next;
    doc.getElementById("mode-encode").setAttribute("aria-pressed", mode === "encode" ? "true" : "false");
    doc.getElementById("mode-decode").setAttribute("aria-pressed", mode === "decode" ? "true" : "false");
    if (decodeBox) {
      decodeBox.hidden = mode !== "decode";
      if (mode === "decode") decodeBox.removeAttribute("hidden");
      else decodeBox.setAttribute("hidden", "");
    }
    render();
  }

  function rotate(which) {
    const cur = which === "left" ? left : right;
    const idx = DIRECTIONS.indexOf(cur);
    const next = DIRECTIONS[(idx + 1) % DIRECTIONS.length];
    if (which === "left") left = next;
    else right = next;
    renderDecode();
  }

  input.addEventListener("input", render);
  doc.getElementById("mode-encode").addEventListener("click", () => setMode("encode"));
  doc.getElementById("mode-decode").addEventListener("click", () => setMode("decode"));
  doc.getElementById("btn-left-rot")?.addEventListener("click", () => rotate("left"));
  doc.getElementById("btn-right-rot")?.addEventListener("click", () => rotate("right"));
  doc.getElementById("btn-append")?.addEventListener("click", () => {
    const letter = letterFromPose(left, right) || "SPACE";
    tokens.push(letter === "SPACE" ? "SPACE" : letter);
    renderDecode();
  });
  doc.getElementById("btn-space")?.addEventListener("click", () => {
    tokens.push("SPACE");
    renderDecode();
  });
  doc.getElementById("btn-undo")?.addEventListener("click", () => {
    tokens.pop();
    renderDecode();
  });
  doc.querySelector(".sema-chart")?.addEventListener("click", (event) => {
    const row = event.target.closest ? event.target.closest("tr") : event.target.parent;
    const cell = row && row.children && row.children[0];
    if (!cell) return;
    const label = cell.textContent;
    const found = chartRows().find((item) => item.letter === label);
    if (!found) return;
    if (mode !== "decode") setMode("decode");
    left = found.left;
    right = found.right;
    const token = label === "Numbers follow" ? "NUM" : label === "Letters follow" ? "J" : label.length === 1 ? label : label;
    if (label.length === 1 || label === "Numbers follow" || label === "Letters follow") tokens.push(token === "0" ? "K" : token);
    renderDecode();
  });
  doc.getElementById("btn-example")?.addEventListener("click", () => {
    input.value = "HELP ME";
    tokens = [];
    setMode("encode");
  });
  doc.getElementById("btn-copy")?.addEventListener("click", () => copyResult(doc, last, status));
  doc.getElementById("btn-png")?.addEventListener("click", () => {
    if (!steps.length) return;
    const cols = Math.min(6, steps.length);
    const rows = Math.ceil(steps.length / cols);
    const canvas = doc.createElement("canvas");
    canvas.width = Math.max(640, cols * 120);
    canvas.height = 70 + rows * 130;
    canvas.dataset.flagCount = String(steps.length);
    canvas.dataset.drewFlags = "1";
    const ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#fffaf1";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#1c1915";
    ctx.font = "20px sans-serif";
    ctx.fillText("Shown as you see the signaler", 16, 28);
    for (let i = 0; i < steps.length; i++) {
      const pose = poseFor(steps[i].token);
      const col = i % cols;
      const row = (i / cols) | 0;
      const x = 60 + col * 120;
      const y = 70 + row * 130;
      if (pose) drawSemaphoreFigure(ctx, pose, x, y, 1.2);
      ctx.fillStyle = "#1c1915";
      ctx.font = "16px sans-serif";
      ctx.fillText(String(steps[i].source || steps[i].token), x - 24, y + 78);
    }
    canvasPng(doc, canvas, "semaphore.png");
  });
  doc.getElementById("btn-clear")?.addEventListener("click", () => {
    input.value = "";
    tokens = [];
    fail("Type a message or add flag poses.");
  });
  setMode("encode");
}

if (typeof document !== "undefined" && document.getElementById("sema-input")) mount(document);
