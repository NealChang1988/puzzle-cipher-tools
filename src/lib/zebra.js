/**
 * Small zebra / logic-grid puzzles. Houses are numbered from 1 on the left.
 */

export const DEFAULT_PUZZLE = {
  houses: 3,
  categories: [
    { name: "Name", items: ["Alex", "Blair", "Casey"] },
    { name: "Drink", items: ["Tea", "Coffee", "Juice"] },
    { name: "Pet", items: ["Cat", "Dog", "Fish"] },
  ],
  clues: [
    { type: "at", item: "Blair", pos: 2, text: "Blair lives in house 2." },
    { type: "at", item: "Tea", pos: 1, text: "Tea is in house 1." },
    { type: "same", a: "Coffee", b: "Dog", text: "The coffee drinker owns a dog." },
    { type: "same", a: "Casey", b: "Fish", text: "Casey owns a fish." },
    { type: "at", item: "Cat", pos: 1, text: "House 1 owns a cat." },
  ],
};

export const BUILTIN = {
  3: DEFAULT_PUZZLE,
  4: {
    houses: 4,
    categories: [
      { name: "Name", items: ["Alex", "Blair", "Casey", "Drew"] },
      { name: "Drink", items: ["Tea", "Coffee", "Juice", "Milk"] },
      { name: "Pet", items: ["Cat", "Dog", "Fish", "Bird"] },
    ],
    clues: [
      { type: "at", item: "Tea", pos: 1, text: "Tea is in house 1." },
      { type: "at", item: "Cat", pos: 1, text: "House 1 owns a cat." },
      { type: "same", a: "Alex", b: "Tea", text: "Alex drinks tea." },
      { type: "at", item: "Blair", pos: 2, text: "Blair lives in house 2." },
      { type: "same", a: "Blair", b: "Coffee", text: "Blair drinks coffee." },
      { type: "same", a: "Coffee", b: "Dog", text: "The coffee drinker owns a dog." },
      { type: "same", a: "Casey", b: "Fish", text: "Casey owns a fish." },
      { type: "same", a: "Casey", b: "Juice", text: "Casey drinks juice." },
      { type: "at", item: "Drew", pos: 4, text: "Drew lives in house 4." },
      { type: "same", a: "Drew", b: "Bird", text: "Drew owns a bird." },
      { type: "same", a: "Drew", b: "Milk", text: "Drew drinks milk." },
    ],
  },
  5: {
    houses: 5,
    categories: [
      { name: "Name", items: ["Alex", "Blair", "Casey", "Drew", "Eden"] },
      { name: "Drink", items: ["Tea", "Coffee", "Juice", "Milk", "Water"] },
      { name: "Pet", items: ["Cat", "Dog", "Fish", "Bird", "Frog"] },
    ],
    clues: [
      { type: "at", item: "Tea", pos: 1, text: "Tea is in house 1." },
      { type: "at", item: "Cat", pos: 1, text: "House 1 owns a cat." },
      { type: "same", a: "Alex", b: "Tea", text: "Alex drinks tea." },
      { type: "at", item: "Blair", pos: 2, text: "Blair lives in house 2." },
      { type: "same", a: "Blair", b: "Coffee", text: "Blair drinks coffee." },
      { type: "same", a: "Coffee", b: "Dog", text: "The coffee drinker owns a dog." },
      { type: "same", a: "Casey", b: "Fish", text: "Casey owns a fish." },
      { type: "same", a: "Casey", b: "Juice", text: "Casey drinks juice." },
      { type: "at", item: "Casey", pos: 3, text: "Casey lives in house 3." },
      { type: "same", a: "Drew", b: "Bird", text: "Drew owns a bird." },
      { type: "same", a: "Drew", b: "Milk", text: "Drew drinks milk." },
      { type: "at", item: "Drew", pos: 4, text: "Drew lives in house 4." },
      { type: "at", item: "Eden", pos: 5, text: "Eden lives in house 5." },
      { type: "same", a: "Eden", b: "Frog", text: "Eden owns a frog." },
      { type: "same", a: "Eden", b: "Water", text: "Eden drinks water." },
    ],
  },
};

function permute(items) {
  const out = [];
  const used = new Array(items.length).fill(false);
  const cur = [];
  function rec() {
    if (cur.length === items.length) {
      out.push(cur.slice());
      return;
    }
    for (let i = 0; i < items.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      cur.push(items[i]);
      rec();
      cur.pop();
      used[i] = false;
    }
  }
  rec();
  return out;
}

function locate(assign, item) {
  for (let c = 0; c < assign.length; c++) {
    const row = assign[c];
    for (let h = 0; h < row.length; h++) if (row[h] === item) return h + 1;
  }
  return 0;
}

function clueHolds(assign, clue) {
  if (clue.type === "at") return locate(assign, clue.item) === Number(clue.pos);
  if (clue.type === "same") return locate(assign, clue.a) === locate(assign, clue.b);
  if (clue.type === "diff") return locate(assign, clue.a) !== locate(assign, clue.b);
  if (clue.type === "left") return locate(assign, clue.a) + 1 === locate(assign, clue.b);
  if (clue.type === "next") return Math.abs(locate(assign, clue.a) - locate(assign, clue.b)) === 1;
  return false;
}

export function formatSolution(puzzle, assign) {
  const lines = [];
  for (let h = 0; h < puzzle.houses; h++) {
    const bits = [`House ${h + 1}`];
    for (let c = 0; c < puzzle.categories.length; c++) bits.push(assign[c][h]);
    lines.push(bits.join(" / "));
  }
  return lines.join("\n");
}

export function solveZebra(puzzle, limit = 2) {
  const houses = puzzle.houses;
  const cats = puzzle.categories;
  if (!houses || houses < 3 || houses > 5) return { status: "none", solutions: [], error: "Use 3 to 5 houses." };
  if (!cats.length || cats.length > 5) return { status: "none", solutions: [], error: "Use 1 to 5 categories." };
  for (let i = 0; i < cats.length; i++) {
    if (!cats[i].items || cats[i].items.length !== houses) {
      return { status: "none", solutions: [], error: "Each category needs one item per house." };
    }
  }
  const perms = cats.map((cat) => permute(cat.items));
  const solutions = [];
  const assign = new Array(cats.length);
  function rec(index) {
    if (solutions.length >= limit) return;
    if (index === cats.length) {
      for (let i = 0; i < puzzle.clues.length; i++) {
        if (!clueHolds(assign, puzzle.clues[i])) return;
      }
      solutions.push(assign.map((row) => row.slice()));
      return;
    }
    const list = perms[index];
    for (let i = 0; i < list.length; i++) {
      assign[index] = list[i];
      rec(index + 1);
      if (solutions.length >= limit) return;
    }
  }
  rec(0);
  if (!solutions.length) return { status: "none", solutions: [], text: "No solution" };
  if (solutions.length === 1) {
    return { status: "unique", solutions, text: formatSolution(puzzle, solutions[0]) };
  }
  return {
    status: "multiple",
    solutions,
    text: `Multiple solutions\n\n${formatSolution(puzzle, solutions[0])}\n\n${formatSolution(puzzle, solutions[1])}`,
  };
}

export function checkMarks(puzzle, marks) {
  const solved = solveZebra(puzzle, 1);
  if (solved.status !== "unique") return { ok: false, error: "This puzzle does not have one unique solution to check against." };
  const assign = solved.solutions[0];
  const wrong = [];
  for (let i = 0; i < marks.length; i++) {
    const mark = marks[i];
    const same = locate(assign, mark.a) === locate(assign, mark.b);
    if (mark.value === "yes" && !same) wrong.push(mark);
    if (mark.value === "no" && same) wrong.push(mark);
  }
  return { ok: wrong.length === 0, wrong, error: wrong.length ? "Some marks disagree with the unique solution." : "" };
}

export function answerRows(puzzle, assign) {
  const rows = [];
  for (let h = 0; h < puzzle.houses; h++) {
    const row = { house: h + 1 };
    for (let c = 0; c < puzzle.categories.length; c++) row[puzzle.categories[c].name] = assign[c][h];
    rows.push(row);
  }
  return rows;
}
