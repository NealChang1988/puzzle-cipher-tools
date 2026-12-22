/**
 * Small PDF writer for one or more black-and-white pages.
 * Output is a normal PDF 1.4 file that opens in common viewers.
 */

export function buildPdf(pages) {
  const objects = [];
  const add = (body) => {
    objects.push(body);
    return objects.length;
  };
  const fontId = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const pageIds = [];
  for (const page of pages) {
    const stream = page.stream;
    const contentId = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pageId = add(
      `<< /Type /Page /Parent PAGES /MediaBox [0 0 ${page.width} ${page.height}] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    pageIds.push(pageId);
  }
  const pagesId = add(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`);
  const catalogId = add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    const body = objects[i].replaceAll("PAGES", `${pagesId} 0 R`);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return pdf;
}

function winAnsiByte(ch) {
  const code = ch.codePointAt(0);
  if (code <= 0x7e) return code;
  if (code >= 0xa0 && code <= 0xff) return code;
  return null;
}

export function needsTitleImage(text) {
  return [...String(text)].some((ch) => ch !== "\n" && winAnsiByte(ch) == null);
}

function escapePdf(text) {
  let out = "";
  for (const ch of String(text)) {
    if (ch === "\\") {
      out += "\\\\";
      continue;
    }
    if (ch === "(") {
      out += "\\(";
      continue;
    }
    if (ch === ")") {
      out += "\\)";
      continue;
    }
    const byte = winAnsiByte(ch);
    if (byte == null) continue;
    out += byte > 0x7e ? `\\${byte.toString(8).padStart(3, "0")}` : ch;
  }
  return out;
}

export function titleImage(text) {
  if (!needsTitleImage(text) || typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const font = "24px 'WenQuanYi Micro Hei', 'Droid Sans Fallback', sans-serif";
  ctx.font = font;
  const width = Math.min(520, Math.ceil(ctx.measureText(text).width) + 8);
  const height = 32;
  canvas.width = width;
  canvas.height = height;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#111111";
  ctx.font = font;
  ctx.textBaseline = "middle";
  ctx.fillText(text, 4, height / 2);
  const data = ctx.getImageData(0, 0, width, height).data;
  let hex = "";
  for (let i = 0; i < data.length; i += 4) {
    hex += data[i].toString(16).padStart(2, "0");
    hex += data[i + 1].toString(16).padStart(2, "0");
    hex += data[i + 2].toString(16).padStart(2, "0");
  }
  return { width, height, hex: `${hex}>` };
}

function drawTitle(commands, title, image, x, baseline) {
  if (image?.hex) {
    const maxW = 380;
    const scale = Math.min(1, maxW / image.width);
    const w = (image.width * scale).toFixed(2);
    const h = (image.height * scale).toFixed(2);
    const y = baseline - image.height * scale;
    commands.push(
      "q",
      `${w} 0 0 ${h} ${x} ${y.toFixed(2)} cm`,
      "BI",
      `/W ${image.width} /H ${image.height} /CS /RGB /BPC 8 /F /AHx`,
      "ID",
      image.hex,
      "EI",
      "Q",
    );
    return;
  }
  commands.push("BT", "/F1 16 Tf", `${x} ${baseline - 4} Td`, `(${escapePdf(title)}) Tj`, "ET");
}

export function textPage({ title, lines, width = 612, height = 792 }) {
  const commands = ["0.05 w", "0 0 0 RG", "0 0 0 rg"];
  let y = height - 54;
  commands.push("BT", "/F1 16 Tf", `48 ${y} Td`, `(${escapePdf(title)}) Tj`, "ET");
  y -= 28;
  for (const line of lines) {
    if (y < 48) break;
    commands.push("BT", "/F1 11 Tf", `48 ${y} Td`, `(${escapePdf(line)}) Tj`, "ET");
    y -= 14;
  }
  return { width, height, stream: commands.join("\n") };
}

export function mazePdf(maze, { title = "Maze", size = "", showSolution = false, image = null } = {}) {
  const width = 612;
  const height = 792;
  const margin = 48;
  const cell = Math.min((width - margin * 2) / maze.width, (height - margin * 2 - 36) / maze.height);
  const ox = margin;
  const oy = margin;
  const commands = ["1 w", "0 0 0 RG"];
  drawTitle(commands, title, image, 48, height - 32);
  if (size) commands.push("BT", "/F1 16 Tf", `${width - 148} ${height - 36} Td`, `(${escapePdf(size)}) Tj`, "ET");
  const top = oy + maze.height * cell;
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      const bits = maze.open[y][x];
      const x0 = ox + x * cell;
      const y0 = top - (y + 1) * cell;
      if (!(bits & 1)) commands.push(`${x0} ${y0 + cell} m ${x0 + cell} ${y0 + cell} l S`);
      if (!(bits & 2)) commands.push(`${x0 + cell} ${y0} m ${x0 + cell} ${y0 + cell} l S`);
      if (!(bits & 4)) commands.push(`${x0} ${y0} m ${x0 + cell} ${y0} l S`);
      if (!(bits & 8)) commands.push(`${x0} ${y0} m ${x0} ${y0 + cell} l S`);
    }
  }
  if (showSolution && maze.solution?.length) {
    commands.push("1.5 w", "0.6 0.15 0.05 RG");
    const start = `${ox + 0.5 * cell} ${top + 0.45 * cell}`;
    const points = maze.solution.map(([x, y]) => `${ox + (x + 0.5) * cell} ${top - (y + 0.5) * cell}`);
    const end = `${ox + (maze.width - 0.5) * cell} ${oy - 0.45 * cell}`;
    commands.push(`${start} m`);
    for (const point of points) commands.push(`${point} l`);
    commands.push(`${end} l`, "S");
  }
  return { width, height, stream: commands.join("\n") };
}

export function mazeDocument(maze, title = "", image = null) {
  const name = String(title || "").trim() || "Maze";
  const size = `${maze.width} \u00d7 ${maze.height}`;
  return buildPdf([
    mazePdf(maze, { title: name, size, showSolution: false, image: image || titleImage(name) }),
    mazePdf(maze, { title: "Answer", showSolution: true }),
  ]);
}

export function wordSearchPdf(puzzle, { title = "Word search", answer = false, image = null } = {}) {
  const width = 612;
  const height = 792;
  const side = puzzle.grid.length;
  const list = (puzzle.placed || []).map((item) => String(item.original || item.letters || "").normalize("NFKC"));
  const listRows = Math.ceil(list.length / 3) || 1;
  const listBlock = 18 + listRows * 16;
  const cell = Math.min((width - 56) / side, (height - 96 - listBlock) / side);
  const ox = (width - side * cell) / 2;
  const gridTop = height - 64;
  const fontSize = Math.max(12, Math.round(cell * 0.55));
  const heading = answer ? `${title || "Word search"} answer` : title || "Word search";
  const commands = ["0 0 0 RG", "0 0 0 rg"];
  drawTitle(commands, heading, image, 48, height - 28);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const x0 = ox + x * cell;
      const y0 = gridTop - (y + 1) * cell;
      commands.push(
        "BT",
        `/F1 ${fontSize} Tf`,
        `${(x0 + cell * 0.28).toFixed(2)} ${(y0 + cell * 0.3).toFixed(2)} Td`,
        `(${escapePdf(puzzle.grid[y][x])}) Tj`,
        "ET",
      );
    }
  }
  if (answer) {
    commands.push("1.4 w");
    for (const item of puzzle.placed || []) {
      for (let i = 0; i < item.letters.length; i++) {
        const x = item.x + item.dx * i;
        const y = item.y + item.dy * i;
        const x0 = ox + x * cell + 1.2;
        const y0 = gridTop - (y + 1) * cell + 1.2;
        commands.push(`${x0.toFixed(2)} ${y0.toFixed(2)} ${(cell - 2.4).toFixed(2)} ${(cell - 2.4).toFixed(2)} re S`);
      }
    }
  }
  const colW = (width - 64) / 3;
  let ly = gridTop - side * cell - 28;
  list.forEach((label, index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    commands.push(
      "BT",
      "/F1 12 Tf",
      `${(32 + col * colW).toFixed(2)} ${(ly - row * 16).toFixed(2)} Td`,
      `(${escapePdf(label)}) Tj`,
      "ET",
    );
  });
  return { width, height, stream: commands.join("\n") };
}

export function sudokuPdf(item, { answer = false } = {}) {
  const size = item.size === 16 ? 16 : 9;
  const box = size === 16 ? 4 : 3;
  const values = answer ? item.solution : item.puzzle;
  const width = 612;
  const height = 792;
  const margin = 48;
  const cell = Math.min((width - margin * 2) / size, (height - 120) / size);
  const ox = (width - cell * size) / 2;
  const top = height - 72;
  const heading = answer ? "Answer" : "Sudoku";
  const commands = ["0 0 0 RG", "0 0 0 rg"];
  commands.push("BT", "/F1 16 Tf", `48 ${height - 40} Td`, `(${heading}) Tj`, "ET");
  const font = Math.max(7, Math.round(cell * 0.42));
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const value = values[r * size + c] | 0;
      if (!value) continue;
      const symbol = size === 16 ? "123456789ABCDEFG".charAt(value - 1) : String(value);
      const x = ox + c * cell + cell * 0.28;
      const y = top - (r + 1) * cell + cell * 0.32;
      commands.push("BT", `/F1 ${font} Tf`, `${x.toFixed(2)} ${y.toFixed(2)} Td`, `(${symbol}) Tj`, "ET");
    }
  }
  for (let i = 0; i <= size; i++) {
    commands.push(i % box === 0 ? "1.6 w" : "0.4 w");
    const x = (ox + i * cell).toFixed(2);
    const y = (top - i * cell).toFixed(2);
    commands.push(`${ox.toFixed(2)} ${y} m ${(ox + size * cell).toFixed(2)} ${y} l S`);
    commands.push(`${x} ${(top - size * cell).toFixed(2)} m ${x} ${top.toFixed(2)} l S`);
  }
  return { width, height, stream: commands.join("\n") };
}

export function sudokuDocument(puzzles) {
  const pages = [];
  for (let i = 0; i < puzzles.length; i++) pages.push(sudokuPdf(puzzles[i], { answer: false }));
  for (let i = 0; i < puzzles.length; i++) pages.push(sudokuPdf(puzzles[i], { answer: true }));
  return buildPdf(pages);
}

export function wordSearchDocument(puzzle, title) {
  const image = titleImage(title || "");
  return buildPdf([
    wordSearchPdf(puzzle, { title, answer: false, image }),
    wordSearchPdf(puzzle, { title, answer: true, image }),
  ]);
}
