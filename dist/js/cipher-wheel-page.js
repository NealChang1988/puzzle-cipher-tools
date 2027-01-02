import { innerAlphabet, wheelTransform } from "../lib/cipher-wheel.js";
import { canvasPng, copyResult, intValue, setDisabled } from "./ext-ui.js";

export function paintCipherWheel(canvas, ctx, shift, keyword) {
  const inner = innerAlphabet(shift, keyword);
  canvas.width = 520;
  canvas.height = 560;
  canvas.dataset.wheelShift = String(shift);
  canvas.dataset.wheelInner = inner;
  ctx.fillStyle = "#fffaf1";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#1c1915";
  ctx.font = "18px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("Cipher wheel shift " + shift, 24, 32);
  const cx = 260;
  const cy = 310;
  const outer = 200;
  const mid = 148;
  const innerR = 96;
  ctx.strokeStyle = "#1c1915";
  ctx.lineWidth = 2;
  for (const radius of [outer, mid, innerR]) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.font = "16px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < 26; i++) {
    const edge = ((i - 0.5) / 26) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(edge) * innerR, cy + Math.sin(edge) * innerR);
    ctx.lineTo(cx + Math.cos(edge) * outer, cy + Math.sin(edge) * outer);
    ctx.stroke();
    const angle = (i / 26) * Math.PI * 2 - Math.PI / 2;
    ctx.fillStyle = "#1c1915";
    ctx.fillText("ABCDEFGHIJKLMNOPQRSTUVWXYZ".charAt(i), cx + Math.cos(angle) * 174, cy + Math.sin(angle) * 174);
    ctx.fillText(inner.charAt(i), cx + Math.cos(angle) * 122, cy + Math.sin(angle) * 122);
  }
  canvas.dataset.wheelRings = "3";
  canvas.dataset.wheelLetters = "52";
}

export function mount(doc) {
  const input = doc.getElementById("wheel-input");
  const output = doc.getElementById("wheel-output");
  const shiftEl = doc.getElementById("wheel-shift");
  const keyEl = doc.getElementById("wheel-keyword");
  const table = doc.getElementById("wheel-table");
  const stage = doc.getElementById("wheel-stage");
  const arrow = doc.getElementById("wheel-arrow");
  const status = doc.getElementById("wheel-status");
  let mode = "encode";
  let last = "";

  function fail(message) {
    output.value = "";
    last = "";
    status.textContent = message;
    setDisabled(doc, ["btn-copy", "btn-png"], true);
  }

  function paintWheel(shift, keyword) {
    const inner = innerAlphabet(shift, keyword);
    stage.textContent = "";
    const svg = doc.createElementNS ? doc.createElementNS("http://www.w3.org/2000/svg", "svg") : doc.createElement("svg");
    svg.setAttribute("viewBox", "0 0 240 240");
    svg.setAttribute("width", "240");
    svg.setAttribute("height", "240");
    svg.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 26; i++) {
      const angle = (i / 26) * Math.PI * 2 - Math.PI / 2;
      const ox = 120 + Math.cos(angle) * 100;
      const oy = 120 + Math.sin(angle) * 100;
      const ix = 120 + Math.cos(angle) * 68;
      const iy = 120 + Math.sin(angle) * 68;
      const outer = doc.createElementNS ? doc.createElementNS("http://www.w3.org/2000/svg", "text") : doc.createElement("text");
      outer.setAttribute("x", String(ox));
      outer.setAttribute("y", String(oy));
      outer.textContent = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".charAt(i);
      const inn = doc.createElementNS ? doc.createElementNS("http://www.w3.org/2000/svg", "text") : doc.createElement("text");
      inn.setAttribute("x", String(ix));
      inn.setAttribute("y", String(iy));
      inn.textContent = inner.charAt(i);
      svg.append(outer);
      svg.append(inn);
    }
    stage.append(svg);
    table.textContent = "";
    const grid = doc.createElement("table");
    const head = doc.createElement("tr");
    head.innerHTML = "";
    const h1 = doc.createElement("th");
    h1.textContent = "Outer";
    const h2 = doc.createElement("th");
    h2.textContent = "Inner";
    head.append(h1);
    head.append(h2);
    grid.append(head);
    for (let i = 0; i < 26; i++) {
      const tr = doc.createElement("tr");
      const a = doc.createElement("td");
      a.textContent = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".charAt(i);
      const b = doc.createElement("td");
      b.textContent = inner.charAt(i);
      tr.append(a);
      tr.append(b);
      grid.append(tr);
    }
    table.append(grid);
  }

  function render() {
    if (!String(shiftEl.value || "").trim()) return fail("Enter a shift from 0 to 25.");
    const shift = intValue(shiftEl, 0, 25);
    if (shift == null) return fail("Use a shift from 0 to 25.");
    if ([...input.value].length > 2000) return fail("Use 2,000 characters or fewer.");
    if (!input.value) return fail("Type a message.");
    const made = wheelTransform(input.value, shift, keyEl.value, mode);
    output.value = made.output;
    last = made.output;
    paintWheel(shift, keyEl.value);
    arrow.textContent =
      mode === "encode"
        ? `Encode: outer letter to inner letter. Shift ${shift} lines inner ${made.inner.charAt(0)} up with outer A.`
        : `Decode: inner letter to outer letter. Shift ${shift}.`;
    status.textContent = "";
    setDisabled(doc, ["btn-copy", "btn-png"], false);
  }

  function setMode(next) {
    mode = next;
    doc.getElementById("mode-encode").setAttribute("aria-pressed", mode === "encode" ? "true" : "false");
    doc.getElementById("mode-decode").setAttribute("aria-pressed", mode === "decode" ? "true" : "false");
    render();
  }

  function bump(delta) {
    const shift = intValue(shiftEl, 0, 25);
    const next = (((shift == null ? 3 : shift) + delta) % 26 + 26) % 26;
    shiftEl.value = String(next);
    render();
  }

  input.addEventListener("input", render);
  shiftEl.addEventListener("input", render);
  keyEl.addEventListener("input", render);
  doc.getElementById("mode-encode").addEventListener("click", () => setMode("encode"));
  doc.getElementById("mode-decode").addEventListener("click", () => setMode("decode"));
  doc.getElementById("btn-left")?.addEventListener("click", () => bump(-1));
  doc.getElementById("btn-right")?.addEventListener("click", () => bump(1));
  doc.getElementById("btn-example")?.addEventListener("click", () => {
    input.value = "HELLO WORLD";
    shiftEl.value = "3";
    keyEl.value = "";
    setMode("encode");
  });
  doc.getElementById("btn-copy")?.addEventListener("click", () => copyResult(doc, last, status));
  doc.getElementById("btn-png")?.addEventListener("click", () => {
    const canvas = doc.createElement("canvas");
    const ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return;
    const shift = intValue(shiftEl, 0, 25);
    paintCipherWheel(canvas, ctx, shift == null ? 0 : shift, keyEl.value);
    canvasPng(doc, canvas, "cipher-wheel.png");
  });
  doc.getElementById("btn-clear")?.addEventListener("click", () => {
    input.value = "";
    fail("Type a message.");
  });
  render();
}

if (typeof document !== "undefined" && document.getElementById("wheel-input")) mount(document);
