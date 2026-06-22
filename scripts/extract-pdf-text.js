const fs = require("fs");
const zlib = require("zlib");

const file = process.argv[2];

if (!file) {
  console.error("Usage: node scripts/extract-pdf-text.js <file.pdf>");
  process.exit(1);
}

const bytes = fs.readFileSync(file);
const latin = bytes.toString("latin1");

function decodePdfString(value) {
  if (value.startsWith("<") && value.endsWith(">") && !value.startsWith("<<")) {
    const hex = value.slice(1, -1).replace(/\s+/g, "");
    let out = "";
    for (let i = 0; i < hex.length; i += 2) {
      out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16));
    }
    return out;
  }

  let inner = value.slice(1, -1);
  inner = inner.replace(/\\([nrtbf()\\])/g, (_, ch) => {
    const map = { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", "(": "(", ")": ")", "\\": "\\" };
    return map[ch] || ch;
  });
  inner = inner.replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
  inner = inner.replace(/\\\r?\n/g, "");
  return inner;
}

function normalizeText(text) {
  return text
    .replace(/\x00/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractTextFromStream(stream) {
  const chunks = [];
  const textBlocks = stream.match(/BT[\s\S]*?ET/g) || [];

  for (const block of textBlocks) {
    const tokens = block.match(/(\((?:\\.|[^\\)])*\)|<[\da-fA-F\s]+>|\[|\]|-?\d+(?:\.\d+)?|T[Jj]|'|"|Td|TD|T\*)/g) || [];
    const stack = [];

    for (const token of tokens) {
      if (token === "Tj" || token === "'" || token === '"') {
        const found = [...stack].reverse().find((item) => item.startsWith("(") || item.startsWith("<"));
        if (found) chunks.push(decodePdfString(found));
        stack.length = 0;
      } else if (token === "TJ") {
        const parts = stack.filter((item) => item.startsWith("(") || item.startsWith("<"));
        if (parts.length) chunks.push(parts.map(decodePdfString).join(""));
        stack.length = 0;
      } else if (token === "Td" || token === "TD" || token === "T*") {
        chunks.push("\n");
        stack.length = 0;
      } else if (token !== "BT" && token !== "ET" && token !== "[" && token !== "]") {
        stack.push(token);
      }
    }
  }

  return chunks.join(" ");
}

const output = [];
const streamRegex = /<<(.*?)>>\s*stream\r?\n([\s\S]*?)\r?\nendstream/g;
let match;

while ((match = streamRegex.exec(latin))) {
  const dict = match[1];
  let stream = Buffer.from(match[2], "latin1");

  if (/\/FlateDecode/.test(dict)) {
    try {
      stream = zlib.inflateSync(stream);
    } catch {
      continue;
    }
  }

  const text = extractTextFromStream(stream.toString("latin1"));
  if (text.trim()) output.push(text);
}

const plainFallback = extractTextFromStream(latin);
if (plainFallback.trim()) output.push(plainFallback);

console.log(normalizeText(output.join("\n\n")));
