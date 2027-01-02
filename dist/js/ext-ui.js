import { COPY_FAILED, copyText, downloadBlob } from "./ui.js";

export function setDisabled(doc, ids, disabled) {
  for (let i = 0; i < ids.length; i++) {
    const el = doc.getElementById(ids[i]);
    if (el) el.disabled = !!disabled;
  }
}

export async function copyResult(doc, text, status) {
  if (!text) {
    if (status) status.textContent = "There is no result to copy.";
    return;
  }
  const ok = await copyText(text);
  if (status) status.textContent = ok ? "Copied the result." : COPY_FAILED;
}

export function downloadText(doc, filename, text, type) {
  downloadBlob(doc, filename, new Blob([text], { type: type || "text/plain" }));
}

export function downloadPdf(doc, filename, pdf) {
  downloadBlob(doc, filename, new Blob([pdf], { type: "application/pdf" }));
}

export function canvasPng(doc, canvas, filename) {
  if (!canvas || !canvas.toBlob) return;
  canvas.toBlob((blob) => {
    if (blob) downloadBlob(doc, filename, blob);
  });
}

export function intValue(el, min, max) {
  const n = Number(el && el.value);
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
}
