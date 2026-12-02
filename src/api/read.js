// Public, read-only endpoints:
//   GET /<username>                        a small page that asks for the context key
//   GET /<username>?key=<key>[&format=..]  redirects to the full link below
//   GET /<username>/<key>                  the context in the default format (txt)
//   GET /<username>/<format>/<key>         format: txt | md | yaml | json
//   GET /c/<token>[/<7-digit PIN>]         the original link form, kept working
// (The older "x-pin" header and ?pin= are still accepted.)
// Returns the entries of one context. Nothing else is readable.
// What is served is the user's data only: no hint line, no commands to the reader.
import { checkAccess, checkAccessNamed } from "./access.js";

// Output formats: txt (default), md, yaml, json. Anything else falls back to txt.
const FORMATS = ["txt", "md", "yaml", "json"];

// A username as it appears in a link (see ops.js "member.username" for the setting rules).
const USERNAME_RE = /^[a-z0-9]([a-z0-9-]{0,28}[a-z0-9])?$/;

const BASE_HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "x-robots-tag": "noindex, nofollow",
  "referrer-policy": "no-referrer",
  "access-control-allow-origin": "*",
};

const reply = (status, body, type) =>
  new Response(body, { status, headers: { ...BASE_HEADERS, "content-type": type } });

// The link of this request with the PIN as seven X in place of any PIN already given.
function pinLink(url, dropLast) {
  const q = new URLSearchParams(url.search);
  q.delete("pin");
  const rest = q.toString();
  let path = url.pathname.replace(/\/+$/, "");
  if (dropLast) path = path.slice(0, path.lastIndexOf("/")) || "/";
  return `${url.origin}${path}/XXXXXXX${rest ? "?" + rest : ""}`;
}
const MESSAGES = {
  pin_required: (u, drop) => `This context needs a PIN. Ask the user for the 7-digit PIN and add it at the end of the link after a slash:\n${pinLink(u, drop)}`,
  bad_pin: (u, drop) => `The PIN is wrong. Ask the user to check the 7-digit PIN and add it at the end of the link after a slash:\n${pinLink(u, drop)}`,
  too_many_attempts: () => "Too many wrong PINs. This context is locked for up to one hour. Tell the user.",
  suspended: () => "This context is not available. Tell the user it cannot be read right now.",
  not_found: () => "No context found for this link. Ask the user for the current link.",
  method_not_allowed: () => "Read-only link. Use GET.",
};
const err = (status, code, asJson, url, dropLast) => {
  const message = MESSAGES[code](url, dropLast);
  return asJson
    ? reply(status, JSON.stringify({ ok: false, error: code, message }), "application/json; charset=utf-8")
    : reply(status, message + "\n", "text/plain; charset=utf-8");
};


// Link-preview bots (WhatsApp, Facebook, X, Telegram, Slack, Discord, LinkedIn) get a small branded
// page with Open Graph tags instead of the notes: the notes are for the reader the owner chose,
// and a preview must never reveal them. Nothing here depends on whether the link is valid.
const UNFURLER_UA = /WhatsApp|facebookexternalhit|Facebot|Twitterbot|TelegramBot|Slackbot|Discordbot|LinkedInBot|vkShare|Pinterestbot/i;

function previewCard(origin, username, site) {
  const title = username ? `${username} | a private context on contexta` : "A private context on contexta";
  const desc = "Read-only notes the owner shares with an AI model through one link. contexta: one link for your contexts.";
  return reply(
    200,
    `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="robots" content="noindex, nofollow">
  <meta name="description" content="${desc}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="contexta">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${desc}">
  <meta property="og:url" content="${origin}/">
  <meta property="og:image" content="${site}/og-image.png">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1024">
  <meta property="og:image:height" content="1024">
  <meta name="twitter:card" content="summary_large_image">
</head>
<body>
  <p>${title}. ${desc}</p>
</body>
</html>
`,
    "text/html; charset=utf-8"
  );
}

// Generated names of imported value-only notes (see parse.js): shown as bare values, never as keys.
const VALUE_MARK = "\u2063";
const isPlain = (r) => typeof r.name === "string" && r.name.startsWith(VALUE_MARK);

const REASONS = {
  not_found: [404, "not_found"],
  // PIN problems are answered with 200 and an instruction: some model fetchers treat 4xx as "blocked"
  // and never show the body. These replies never contain entries.
  suspended: [200, "suspended"],
  pin_required: [200, "pin_required"],
  bad_pin: [200, "bad_pin"],
  locked: [200, "too_many_attempts"],
};

// The page at /<username>: asks for the key and sends the reader to the full link.
// The same page is shown whether or not the username exists, so the page itself reveals nothing.
function keyPage(origin, username, format, site) {
  const options = FORMATS.map((f) => `<option value="${f}"${f === format ? " selected" : ""}>${f}</option>`).join("");
  return reply(
    200,
    `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${username} | contexta</title>
  <meta name="robots" content="noindex, nofollow">
  <meta name="description" content="A private context page on contexta. It opens with the key of one of its contexts.">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="contexta">
  <meta property="og:title" content="${username} | contexta">
  <meta property="og:description" content="A private context page on contexta. It opens with the key of one of its contexts.">
  <meta property="og:image" content="${site}/og-image.png">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1024">
  <meta property="og:image:height" content="1024">
  <meta name="twitter:card" content="summary_large_image">
  <style>
    * { box-sizing: border-box; margin: 0; }
    body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background: #f6f7f9; color: #16202c;
           min-height: 100vh; display: grid; place-items: center; padding: 1rem; }
    main { background: #fff; border: 1px solid #e2e7ee; border-radius: 12px; padding: 1.5rem; max-width: 26rem; width: 100%; }
    h1 { font-size: 1.15rem; margin-bottom: .35rem; }
    h1 span { color: #1f6feb; }
    p { color: #55627a; font-size: .9rem; line-height: 1.5; margin-bottom: 1rem; }
    form { display: flex; flex-wrap: wrap; gap: .5rem; }
    input[name=key] { flex: 1 1 100%; padding: .55rem .7rem; font: inherit; font-size: .85rem;
                      border: 1px solid #c6d0de; border-radius: 8px; }
    select, button { padding: .55rem .8rem; font: inherit; border-radius: 8px; border: 1px solid #c6d0de; background: #fff; }
    button { background: #1f6feb; border-color: #1f6feb; color: #fff; cursor: pointer; }
    footer { margin-top: 1rem; font-size: .8rem; color: #55627a; }
    footer a { color: #1f6feb; }
    @media (prefers-color-scheme: dark) {
      body { background: #0d1117; color: #e6ebf2; }
      main { background: #151b23; border-color: #2c3644; }
      p, footer { color: #97a5ba; }
      input[name=key], select { background: #0d1117; color: #e6ebf2; border-color: #2c3644; }
    }
  </style>
</head>
<body>
  <main>
    <h1><span>${username}</span> · contexta</h1>
    <p>This is a context page. It opens with the key of one of its contexts. Enter the key, or ask the owner for the full link.</p>
    <form action="/${username}" method="get">
      <input name="key" type="text" required minlength="20" autocomplete="off" spellcheck="false" placeholder="Context key" aria-label="Context key">
      <select name="format" aria-label="Format">${options}</select>
      <button type="submit">Open</button>
    </form>
    <footer>Read-only. Made with <a href="${site}" rel="noopener">contexta</a>.</footer>
  </main>
</body>
</html>
`,
    "text/html; charset=utf-8"
  );
}

function serveEntries(list, format) {
  const text = (body) => reply(200, body, "text/plain; charset=utf-8");
  const named = list.filter((r) => !isPlain(r));
  const plain = list.filter(isPlain);
  if (format === "json") {
    const entries = {};
    for (const r of named) entries[r.name] = r.value;
    // Value-only notes are a separate list, so no made-up keys ever appear.
    const body = plain.length ? { entries, values: plain.map((r) => r.value) } : { entries };
    return reply(200, JSON.stringify(body), "application/json; charset=utf-8");
  }
  if (format === "md") {
    // Markdown: one heading per named entry; value-only notes are plain paragraphs.
    const parts = ["# Context"];
    for (const r of named) parts.push("", "## " + String(r.name).replace(/\s+/g, " "), "", r.value);
    for (const r of plain) parts.push("", r.value);
    return text(parts.join("\n") + "\n");
  }
  if (format === "yaml") {
    // YAML: JSON strings are valid YAML double-quoted scalars, so every name and value is quoted safely.
    const parts = [named.length ? "entries:" : "entries: {}"];
    for (const r of named) parts.push("  " + JSON.stringify(r.name) + ": " + JSON.stringify(r.value));
    if (plain.length) {
      parts.push("values:");
      for (const r of plain) parts.push("  - " + JSON.stringify(r.value));
    }
    return text(parts.join("\n") + "\n");
  }
  // txt: "name: value" for named entries, the bare value for value-only ones.
  const lines = [];
  for (const r of named) lines.push(`${r.name}: ${r.value}`);
  for (const r of plain) lines.push(r.value);
  return text(lines.join("\n") + "\n");
}

async function readEntries(env, context) {
  const rows = await env.DB.prepare("SELECT name, value FROM entries WHERE context_id = ?1 ORDER BY name").bind(context).all();
  return rows.results;
}

export async function handleRead(request, env, url) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return err(405, "method_not_allowed", false, url);
  }
  const site = env.SITE_URL || "https://www.contexta.workers.dev";
  const segs = url.pathname.split("/").filter(Boolean);
  const now = Math.floor(Date.now() / 1000);

  // A link-preview bot never reaches the notes: it gets the branded card and nothing else.
  if (segs.length && UNFURLER_UA.test(request.headers.get("user-agent") || "")) {
    const who = segs[0] !== "c" && USERNAME_RE.test((segs[0] || "").toLowerCase()) ? segs[0].toLowerCase() : null;
    return previewCard(url.origin, who, site);
  }

  // The original form: /c/<token>[/<7-digit PIN>][?format=..]
  if (segs[0] === "c") {
    const [token, pathPin, ...extra] = segs.slice(1);
    const asked = (url.searchParams.get("format") || "").toLowerCase();
    const format = FORMATS.includes(asked) ? asked : "txt";
    if (!token || extra.length || (pathPin && !/^[0-9]{7}$/.test(pathPin))) return err(404, "not_found", format === "json", url);
    const pin = pathPin || request.headers.get("x-pin") || url.searchParams.get("pin") || "";
    const access = await checkAccess(env.DB, token, pin, now);
    if (!access.ok) {
      const [status, code] = REASONS[access.reason] || [404, "not_found"];
      return err(status, code, format === "json", url, !!pathPin);
    }
    return serveEntries(await readEntries(env, access.context), format);
  }

  // The personal form: /<username>... (usernames are lowercase; anything else is not a link).
  const username = (segs[0] || "").toLowerCase();
  if (!USERNAME_RE.test(username)) return err(404, "not_found", false, url);

  // /<username> or /<username>/<format>: the key page. ?key= redirects to the full link.
  const key = url.searchParams.get("key");
  if (segs.length === 1 || (segs.length === 2 && FORMATS.includes(segs[1].toLowerCase()))) {
    const format = segs.length === 2 ? segs[1].toLowerCase() : (url.searchParams.get("format") || "txt").toLowerCase();
    const fmt = FORMATS.includes(format) ? format : "txt";
    if (key) {
      return new Response(null, {
        status: 302,
        headers: { ...BASE_HEADERS, location: `${url.origin}/${username}/${fmt}/${encodeURIComponent(key.trim())}` },
      });
    }
    return keyPage(url.origin, username, fmt, site);
  }

  // /<username>/<key> or /<username>/<format>/<key>[/<7-digit PIN>]
  let format = "txt", token, pathPin;
  if (segs.length === 2) {
    token = segs[1];
  } else if (segs.length === 3 || segs.length === 4) {
    const asked = segs[1].toLowerCase();
    if (!FORMATS.includes(asked)) return err(404, "not_found", false, url);
    format = asked;
    token = segs[2];
    pathPin = segs[3];
    if (pathPin && !/^[0-9]{7}$/.test(pathPin)) return err(404, "not_found", format === "json", url);
  } else {
    return err(404, "not_found", false, url);
  }
  const pin = pathPin || request.headers.get("x-pin") || url.searchParams.get("pin") || "";
  const access = await checkAccessNamed(env.DB, username, token, pin, now);
  if (!access.ok) {
    const [status, code] = REASONS[access.reason] || [404, "not_found"];
    return err(status, code, format === "json", url, !!pathPin);
  }
  return serveEntries(await readEntries(env, access.context), format);
}
