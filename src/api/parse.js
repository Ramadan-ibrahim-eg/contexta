// Turning an uploaded text file into entries (name/value notes). Pure functions, no I/O.
// The order of attempts: JSON, key/value lines, Markdown sections, then plain text.
// Plain text becomes separated values without names.
import { LIMITS } from "./limits.js";
import { byteLen } from "./util.js";

// Generated names of value-only notes start with this mark (invisible separator).
// A member never types it, it sorts after ordinary names, and it is stripped everywhere
// entries are shown (the site and every link format). It is never part of the data itself.
export const VALUE_MARK = "\u2063";

// Characters plain text never needs (tab, LF, FF and CR are allowed). Their presence
// means the file is not really text. U+FFFD would mean the UTF-8 was broken.
const BINARY_RE = /[\u0000-\u0008\u000e-\u001f\ufffd]/;

const note = (name, value) => ({ name, value });

const scalar = (v) =>
  typeof v === "string" ? v : typeof v === "number" || typeof v === "boolean" ? String(v) : null;

// A name as members write them: no control characters, single spaces, at most NAME_MAX_BYTES.
export function cleanName(s) {
  let n = String(s).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  while (n && byteLen(n) > LIMITS.NAME_MAX_BYTES) n = [...n].slice(0, -1).join("");
  return n;
}

// JSON object -> entries, nested objects flattened into dotted names ("address.city"),
// arrays of scalars joined, arrays of objects flattened with [i] in the name.
function flatten(obj, prefix, out) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v === null || v === undefined) continue;
    if (Array.isArray(v)) {
      const parts = v.map(scalar);
      if (v.length && parts.every((s) => s !== null)) {
        out.push(note(key, parts.join(", ")));
      } else {
        v.forEach((item, i) => {
          if (item && typeof item === "object") flatten(item, `${key}[${i}]`, out);
          else {
            const s = scalar(item);
            if (s !== null) out.push(note(`${key}[${i}]`, s));
          }
        });
      }
    } else if (typeof v === "object") {
      flatten(v, key, out);
    } else {
      out.push(note(key, String(v)));
    }
  }
}

// A "key: value" or "key = value" line. The key starts with a letter, digit or underscore,
// so a line that is only a URL never counts; the colon form needs a space after it.
const KV_RE = /^\s*(?:[-*+•]\s+)?([\p{L}\p{N}_][^:=]{0,400}?)\s*(?::[ \t]+|=[ \t]*)(.+)$/u;

// Markdown: a heading names each section and the section body is its value.
const HEADING_RE = /^#{1,6}\s+(.+?)\s*$/;

function finish(out) {
  const entries = [];
  for (const e of out) {
    const value = (e.value || "").trim();
    if (!value) continue;
    let name = e.name === null ? null : cleanName(e.name);
    if (name === "") name = null;
    if (byteLen(value) > LIMITS.VALUE_MAX_BYTES) return { error: "value_too_large" };
    entries.push(note(name, value));
  }
  if (!entries.length) return { error: "empty_file" };
  if (entries.length > LIMITS.IMPORT_MAX_ENTRIES) return { error: "import_too_many" };
  return { entries };
}

// Parses file text into notes. Returns { entries: [{ name: string|null, value }] } or { error: code }.
export function parseImport(text) {
  const t = text.replace(/^\uFEFF/, "");
  if (!t.trim()) return { error: "empty_file" };
  if (BINARY_RE.test(t)) return { error: "not_text" };

  const trimmed = t.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const data = JSON.parse(trimmed);
      const out = [];
      if (Array.isArray(data)) {
        for (const item of data) {
          const s = scalar(item);
          out.push(note(null, s !== null ? s : JSON.stringify(item, null, 2)));
        }
      } else if (data && typeof data === "object") {
        flatten(data, "", out);
      } else {
        out.push(note(null, String(data)));
      }
      return finish(out);
    } catch {
      // Not JSON after all: keep trying the other forms.
    }
  }

  const lines = t.split(/\r?\n/);
  // Comment lines (yaml/ini style) neither count nor import.
  const meaningful = lines.filter((l) => l.trim() && !l.trim().startsWith("#"));
  const matched = lines.map((l) => l.match(KV_RE));
  const hits = matched.filter(Boolean).length;
  if (hits > 0 && hits / Math.max(1, meaningful.length) >= 0.8) {
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (!l.trim() || l.trim().startsWith("#")) continue;
      const m = matched[i];
      if (!m) {
        out.push(note(null, l.trim()));
        continue;
      }
      out.push(note(m[1], m[2]));
    }
    return finish(out);
  }

  if (lines.some((l) => HEADING_RE.test(l))) {
    const chunks = [];
    let current = null;
    for (const l of lines) {
      const h = l.match(HEADING_RE);
      if (h) {
        if (current) chunks.push(current);
        current = { name: h[1], body: [] };
      } else if (current) {
        current.body.push(l);
      } else if (l.trim()) {
        chunks.push({ name: null, body: [l] });
      }
    }
    if (current) chunks.push(current);
    const out = [];
    for (const c of chunks) {
      if (c.name === null) {
        for (const b of c.body.join("\n").split(/\n[ \t]*\n+/)) if (b.trim()) out.push(note(null, b));
      } else {
        out.push(note(c.name, c.body.join("\n")));
      }
    }
    return finish(out);
  }

  // Plain text: paragraphs; a single block of many lines becomes one value per line,
  // with simple list bullets stripped.
  let blocks = t.split(/\n[ \t]*\n+/).map((b) => b.trim()).filter(Boolean);
  if (blocks.length === 1) {
    blocks = t
      .split(/\r?\n/)
      .map((b) => b.trim().replace(/^(?:[-*+•]|\d+[.)])\s+/, "").trim())
      .filter(Boolean);
  }
  return finish(blocks.map((b) => note(null, b)));
}
