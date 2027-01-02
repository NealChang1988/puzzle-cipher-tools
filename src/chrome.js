import { button } from "./icons.js";
import { menuGroups, tools } from "./registry.js";

const FEATURED = ["cryptogram", "anagram", "cipher-decoder", "sudoku", "wordsearch", "caesar"];

export function toolById(id) {
  for (let i = 0; i < tools.length; i++) if (tools[i].id === id) return tools[i];
  return null;
}

export function groupOf(id) {
  for (let i = 0; i < menuGroups.length; i++) {
    if (menuGroups[i].ids.includes(id)) return menuGroups[i];
  }
  return null;
}

function keywords(tool) {
  const bits = (tool.name + " " + tool.id + " " + tool.path)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/);
  const extra = {
    morse: ["dots", "dashes", "sound"],
    cryptogram: ["cryptoquote", "cryptoquip", "substitution"],
    "anagram-gen": ["maker", "phrase", "name"],
    anagram: ["letters", "rearrange"],
    unscramble: ["letters", "rack"],
    caesar: ["shift", "rot"],
    rot13: ["shift", "caesar"],
    sudoku: ["grid", "hint"],
    generator: ["sudoku", "seed"],
    printable: ["sudoku", "print"],
    wordsearch: ["wordsearch", "printable"],
    "ws-solver": ["grid"],
    "xw-maker": ["crossword", "print"],
    crossword: ["pattern", "letters"],
    missing: ["blank", "pattern"],
    hiero: ["hieroglyph", "egyptian"],
    sos: ["distress", "morse"],
  };
  return [...new Set(bits.concat(extra[tool.id] || []))];
}

export function toolIndex() {
  return tools.map((tool) => ({
    id: tool.id,
    name: tool.name,
    path: tool.path,
    keys: keywords(tool),
  }));
}

const RELATED = {
  scytale: ["rail", "wheel", "book", "cipher-identifier"],
  zebra: ["sudoku", "math-cage", "nonogram-maker", "crypto-puzzles"],
  semaphore: ["morse-chart", "pigpen", "runes", "hiero"],
  book: ["cryptogram", "scytale", "wheel", "a1z26"],
  wheel: ["caesar", "atbash", "rot13", "scytale", "cryptogram"],
  cuneiform: ["hiero", "runes", "semaphore", "morse-chart"],
  "math-cage": ["killer", "sudoku", "printable", "nonogram-maker"],
  "nonogram-maker": ["nonogram", "math-cage", "wordsearch", "xw-maker"],
};

const NEW_SHARE = new Set(["scytale", "zebra", "semaphore", "book", "wheel", "cuneiform", "math-cage", "nonogram-maker"]);

const ORIGINAL_GROUPS = [
  { ids: ["morse", "morse-chart", "morse-decoder", "morse-audio", "morse-practice", "sos"] },
  { ids: ["cryptogram", "crypto-puzzles", "cipher-decoder", "cipher-identifier", "rot13", "caesar", "pigpen", "atbash", "rail", "bacon", "polybius", "a1z26"] },
  { ids: ["anagram", "anagram-gen", "unscramble", "wordsearch", "scramble", "xw-maker", "ws-solver", "crossword", "hangman", "missing", "ladder"] },
  { ids: ["sudoku", "printable", "generator", "killer", "maze", "nonogram"] },
  { ids: ["wingdings", "runes", "hiero"] },
];

function originalGroup(id) {
  for (let i = 0; i < ORIGINAL_GROUPS.length; i++) {
    if (ORIGINAL_GROUPS[i].ids.includes(id)) return ORIGINAL_GROUPS[i];
  }
  return null;
}

export function relatedIds(tool) {
  if (RELATED[tool.id]) return RELATED[tool.id].slice();
  const group = originalGroup(tool.id) || groupOf(tool.id);
  const ids = [];
  if (group) {
    for (let i = 0; i < group.ids.length; i++) {
      if (group.ids[i] !== tool.id) ids.push(group.ids[i]);
    }
  }
  if (ids.length < 3) {
    for (let g = 0; g < ORIGINAL_GROUPS.length && ids.length < 4; g++) {
      for (let i = 0; i < ORIGINAL_GROUPS[g].ids.length && ids.length < 4; i++) {
        const id = ORIGINAL_GROUPS[g].ids[i];
        if (id !== tool.id && !ids.includes(id)) ids.push(id);
      }
    }
  }
  return ids.slice(0, 5);
}

function card(tool) {
  return `<li class="card"><a href="${tool.path}">${esc(tool.name)}</a><p>${esc(tool.blurb)}</p></li>`;
}

export function catalogHtml() {
  const featured = FEATURED.map((id) => toolById(id)).filter(Boolean);
  let groups = "";
  for (let g = 0; g < menuGroups.length; g++) {
    const group = menuGroups[g];
    let items = "";
    for (let i = 0; i < group.ids.length; i++) items += card(toolById(group.ids[i]));
    groups += `<section class="catalog-group"><h3>${esc(group.label)}</h3><ul class="cards">${items}</ul></section>`;
  }
  const popular = featured.map(card).join("");
  return `<section class="catalog" id="all-tools">
<h2>Popular tools</h2>
<ul class="cards popular-tools">${popular}</ul>
<h2>All tools</h2>
${groups}
</section>`;
}

export function relatedHtml(tool) {
  const ids = relatedIds(tool);
  const items = ids
    .map((id) => {
      const other = toolById(id);
      return `<li><a href="${other.path}">${esc(other.name)}</a></li>`;
    })
    .join("");
  return `<section class="related"><h2>Related tools</h2><ul class="related-list">${items}</ul></section>`;
}

function recommendHtml(origin, tool, fresh = false) {
  const page = origin.replace(/\/$/, "") + tool.path;
  const wa = "https://wa.me/?text=" + encodeURIComponent(page + " " + tool.name);
  const x = "https://twitter.com/intent/tweet?url=" + encodeURIComponent(page) + "&text=" + encodeURIComponent(tool.name);
  const heading = fresh ? "Share this tool" : "Recommend this tool";
  const copyLabel = fresh ? "Copy tool URL" : "Copy tool link";
  return `<section class="recommend"><h2>${heading}</h2><div class="actions">
<a class="btn" id="share-whatsapp" href="${esc(wa)}">WhatsApp</a>
<button type="button" class="btn" id="share-discord"><span class="btn-label">Discord</span></button>
<a class="btn" id="share-x" href="${esc(x)}">X</a>
<button type="button" class="btn" id="share-copy-tool"><span class="btn-label">${copyLabel}</span></button>
<button type="button" class="btn" id="share-native" hidden><span class="btn-label">Share</span></button>
</div><p id="recommend-status" class="status" role="status"></p></section>`;
}

export function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function decorateMain(html, tool, origin) {
  let out = html.replace(/<section class="more">[\s\S]*?<\/section>/g, "");
  const howAt = out.indexOf('<section class="how">');
  const head = howAt === -1 ? out : out.slice(0, howAt);
  const re = /<div class="actions[^"]*">[\s\S]*?<\/div>/g;
  let match;
  let last = null;
  while ((match = re.exec(head))) last = match;
  let share = "native";
  if (last) {
    let block = last[0];
    if (!block.includes('id="btn-share"') && !block.includes('id="btn-link"')) {
      block = block.replace("</div>", `${button("btn-share", "Copy puzzle link", "link")}</div>`);
      share = "generic";
    }
    if (!block.includes('id="btn-clear"')) {
      block = block.replace("</div>", `${button("btn-clear", "Clear &amp; start over", "clear")}</div>`);
    }
    block = block.replace(">Share link</span>", ">Copy puzzle link</span>");
    block = block.replace(">Copy link</span>", ">Copy puzzle link</span>");
    block = block.replace(">Clear</span>", ">Clear &amp; start over</span>");
    const takeTitle = NEW_SHARE.has(tool.id) ? "Take it with you" : "Take this puzzle";
    const saveNote = NEW_SHARE.has(tool.id)
      ? tool.id === "book"
        ? "Mode and options are saved on this device. The shared text and the message stay on this page only."
        : "Your settings are saved on this device."
      : "Saved on this device automatically, so you don't have to retype next time.";
    const wrapped = `<section class="take-puzzle"><h2>${takeTitle}</h2>${block}<p class="save-note">${saveNote} <button type="button" class="btn" id="btn-reset"><span class="btn-label">Reset defaults</span></button></p></section>${recommendHtml(origin, tool, NEW_SHARE.has(tool.id))}`;
    out = out.slice(0, last.index) + wrapped + out.slice(last.index + last[0].length);
  }
  if (tool.path === "/") out = out.replace('<section class="how">', `${catalogHtml()}<section class="how">`);
  out += relatedHtml(tool);
  return { html: out, share };
}

export function menuPanel(current) {
  let panel = "";
  for (let g = 0; g < menuGroups.length; g++) {
    const group = menuGroups[g];
    let links = "";
    for (let i = 0; i < group.ids.length; i++) {
      const tool = toolById(group.ids[i]);
      const currentAttr = tool.path === current ? ' aria-current="page"' : "";
      links += `<a href="${tool.path}"${currentAttr}>${esc(tool.name)}</a>`;
    }
    panel += `<section class="menu-group"><p class="menu-label">${esc(group.label)}</p><nav aria-label="${esc(group.label)}">${links}</nav></section>`;
  }
  return panel;
}

export function jsonLd(config, page) {
  if (!page.path || page.path === "/404.html") return "";
  const origin = config.canonicalOrigin.replace(/\/$/, "");
  const url = origin + page.path;
  const crumbs =
    page.path === "/"
      ? [
          { "@type": "ListItem", position: 1, name: "Home", item: origin + "/" },
          { "@type": "ListItem", position: 2, name: "Morse Code Translator", item: origin + "/" },
        ]
      : [
          { "@type": "ListItem", position: 1, name: "Home", item: origin + "/" },
          { "@type": "ListItem", position: 2, name: page.h1, item: url },
        ];
  const graph = [
    page.script
      ? {
          "@type": "WebApplication",
          name: page.h1,
          url,
          description: page.description,
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Any",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }
      : {
          "@type": "WebPage",
          name: page.h1,
          url,
          description: page.description,
        },
    {
      "@type": "BreadcrumbList",
      itemListElement: crumbs,
    },
  ];
  if (page.path === "/credits/") {
    const webpage = graph.find((node) => node["@type"] === "WebPage");
    if (webpage) webpage.about = { "@id": origin + "/#app" };
    graph.push({
      "@type": "WebApplication",
      "@id": origin + "/#app",
      name: "Puzzle & Cipher Tools",
      url: origin + "/",
      applicationCategory: "GameApplication",
      operatingSystem: "Any",
    });
  }
  const data = { "@context": "https://schema.org", "@graph": graph };
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}
