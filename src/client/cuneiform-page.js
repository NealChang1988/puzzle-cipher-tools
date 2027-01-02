import { signsToSyllables, syllablesToSigns } from "../lib/cuneiform.js";
import { canvasPng, copyResult, setDisabled } from "./ext-ui.js";

export function mount(doc) {
  const input = doc.getElementById("cune-input");
  const output = doc.getElementById("cune-output");
  const status = doc.getElementById("cune-status");
  const search = doc.getElementById("cune-search");
  let mode = "encode";
  let last = "";

  function fail(message) {
    output.value = "";
    last = "";
    status.textContent = message;
    setDisabled(doc, ["btn-copy", "btn-png"], true);
  }

  function render() {
    if ([...input.value].length > 500) return fail("Use 500 characters or fewer.");
    if (!input.value.trim()) return fail(mode === "encode" ? "Type syllables separated by hyphens or spaces." : "Paste cuneiform signs.");
    const made = mode === "encode" ? syllablesToSigns(input.value) : signsToSyllables(input.value);
    output.value = made.output || "";
    last = made.ok ? made.output : "";
    status.textContent = made.error || "";
    setDisabled(doc, ["btn-copy", "btn-png"], !made.ok);
  }

  function setMode(next) {
    mode = next;
    doc.getElementById("mode-encode").setAttribute("aria-pressed", mode === "encode" ? "true" : "false");
    doc.getElementById("mode-decode").setAttribute("aria-pressed", mode === "decode" ? "true" : "false");
    render();
  }

  input.addEventListener("input", render);
  doc.getElementById("mode-encode").addEventListener("click", () => setMode("encode"));
  doc.getElementById("mode-decode").addEventListener("click", () => setMode("decode"));
  search?.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase();
    const items = doc.querySelectorAll("#cune-chart li");
    for (let i = 0; i < items.length; i++) {
      const text = (items[i].textContent || "").toLowerCase();
      items[i].hidden = q ? !text.includes(q) : false;
    }
  });
  doc.getElementById("cune-chart")?.addEventListener("click", (event) => {
    const btn = event.target.closest ? event.target.closest("[data-syllable]") : null;
    if (!btn) return;
    const syllable = btn.getAttribute("data-syllable");
    if (mode === "encode") {
      input.value = input.value ? `${input.value}-${syllable}` : syllable;
    } else {
      const sign = btn.querySelector(".cune-sign")?.textContent || "";
      input.value += sign;
    }
    render();
  });
  doc.getElementById("btn-example")?.addEventListener("click", () => {
    input.value = "a-ba-an";
    setMode("encode");
  });
  doc.getElementById("btn-copy")?.addEventListener("click", () => copyResult(doc, last, status));
  doc.getElementById("btn-png")?.addEventListener("click", () => {
    const canvas = doc.createElement("canvas");
    canvas.width = 640;
    canvas.height = 200;
    const ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#fffaf1";
    ctx.fillRect(0, 0, 640, 200);
    ctx.fillStyle = "#1c1915";
    ctx.font = "48px 'Noto Sans Cuneiform', sans-serif";
    ctx.fillText(output.value, 24, 80);
    ctx.font = "20px sans-serif";
    ctx.fillText(mode === "encode" ? input.value : output.value, 24, 140);
    canvasPng(doc, canvas, "cuneiform.png");
  });
  doc.getElementById("btn-clear")?.addEventListener("click", () => {
    input.value = "";
    fail("Type syllables or paste signs.");
  });
  render();
}

if (typeof document !== "undefined" && document.getElementById("cune-input")) mount(document);
