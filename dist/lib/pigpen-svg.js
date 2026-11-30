/**
 * Self-drawn pigpen marks. The id names come from ciphers.js.
 * Tic-tac-toe cells are line corners; X marks are the four wedges.
 */

const BOX_SIDES = {
  nw: ["n", "w"],
  n: ["n", "w", "e"],
  ne: ["n", "e"],
  w: ["w", "n", "s"],
  c: ["n", "e", "s", "w"],
  e: ["e", "n", "s"],
  sw: ["s", "w"],
  s: ["s", "w", "e"],
  se: ["s", "e"],
};

const SIDE_PATH = {
  n: "M4 4h16",
  s: "M4 20h16",
  w: "M4 4v16",
  e: "M20 4v16",
};

const X_PATH = {
  n: "M4 4 L12 12 L20 4",
  e: "M20 4 L12 12 L20 20",
  s: "M4 20 L12 12 L20 20",
  w: "M4 4 L12 12 L4 20",
};

const DOT_AT = {
  nw: [8, 8],
  n: [12, 8],
  ne: [16, 8],
  w: [8, 12],
  c: [12, 12],
  e: [16, 12],
  sw: [8, 16],
  s: [12, 16],
  se: [16, 16],
};

export function pigpenSvg(id) {
  const dotted = String(id).endsWith("-dot");
  const core = dotted ? String(id).slice(0, -4) : String(id);
  let paths = "";
  let dir = "";
  if (core.startsWith("box-")) {
    dir = core.slice(4);
    const sides = BOX_SIDES[dir] || [];
    for (let i = 0; i < sides.length; i++) paths += `<path d="${SIDE_PATH[sides[i]]}"></path>`;
  } else if (core.startsWith("x-")) {
    dir = core.slice(2);
    if (X_PATH[dir]) paths += `<path d="${X_PATH[dir]}"></path>`;
  }
  if (dotted) {
    const at = DOT_AT[dir] || [12, 12];
    paths += `<circle cx="${at[0]}" cy="${at[1]}" r="1.7" fill="currentColor" stroke="none"></circle>`;
  }
  return `<svg class="pigpen-svg" viewBox="0 0 24 24" width="32" height="32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}
