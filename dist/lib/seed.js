/**
 * Turn a seed box into a stable 32-bit number.
 * A whole number stays that number. Any other text is hashed so
 * "hello" and "你好😀" do not both collapse to 1.
 */
export function hashSeed(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value >>> 0;
  const text = String(value ?? "").trim();
  if (!text) return 1;
  if (/^\d+$/.test(text)) return Number(text) >>> 0;
  let hash = 2166136261;
  for (const ch of text) {
    hash ^= ch.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  const out = hash >>> 0;
  return out === 0 ? 1 : out;
}
