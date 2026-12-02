import { PIN_UI } from "./config.js";

// The page script (UI, English only, calls /api/*). Served at /app.js.
// Preview redesign (Dec 3 2026): same actions and messages, new order and structure —
// greeting, context tabs, link card, notes, collapsible manage and guide.
export const SCRIPT = `const T = {
  en: {
    tagline: "One link for your contexts.",
    about_title: "How it works",
    about1: "Sign in with Google and create a context: a list of name and value notes, such as your language or your role.",
    about2: "You get a private link with your name in it. Paste it into any AI model that can open links.",
    about3: "The model reads your notes, read-only. You can add a 7-digit PIN, replace the link, or delete a context at any time.",
    about3_nopin: "The model reads your notes, read-only. You can replace the link or delete a context at any time.", use_plain_nopin: "Give the AI model the link as it is.",
    signin: "Sign in with Google", signout: "Sign out", install: "Install app",
    err_signin: "Sign-in did not work. Please try again.", err_suspended: "This account is suspended. You cannot sign in, and your links and data are unavailable until it is restored. Nothing is deleted by the suspension itself. Contact us if you need help.",
    beta: "This is a beta. Your contexts are deleted 30 days after your last sign-in.",
    quota: "Storage", of: "of", contexts: "Your contexts", newctx: "New context", ctxname: "Name (optional)",
    create: "Create", none: "No contexts yet. Create one to start.", entries: "entries", locked: "PIN",
    username: "Your name in your links", username_hint: "3 to 30 lowercase letters, digits or hyphens. Your link looks like …/your-name/txt/your-key. The name is public; the key is the secret part.",
    username_save: "Save name", username_taken: "This name is taken. Try another.", username_saved: "Name saved. Your links now use it.", username_same: "This is already your name.", username_bad: "3 to 30 lowercase letters, digits or hyphens, no leading or trailing hyphen.",
    username_change_warn: "Changing the name breaks the old personal links. Continue?",
    username_banner_title: "First: pick your name",
    username_banner_hint: "Your name is the public part of your links: …/your-name/txt/your-key. The key stays the secret part.",
    ctx_guidance: "This context is yours. You decided to use it as your central data for models, and you are the one with authority over it: models can read it through your link, but only you can change it.",
    link_title: "Your private link", link_once: "Copy it from here at any time.",
    link_badge: "read-only",
    link_legacy: "This link was made before links could be shown again, so it cannot be displayed. Create a new link to get one you can copy here at any time. The old link stops working.",
    link_no_username: "Pick your name above and this link gets your name in it: …/your-name/txt/your-key. The link below works too.",
    style_label: "Text style", format_label: "Format",
    style_standard: "Standard", style_about: "About me", style_preferences: "Preferences", style_work: "Current work", style_link: "Link only",
    note_standard: "This one link holds my context on contexta. Please open it, read it, and use it when you answer me.",
    note_about: "This one link holds my context: who I am and how I work. Please open it, read it, and use it in your answers.",
    note_preferences: "This one link holds my preferences for how I like answers written. Please open them, read them, and use them in your answers.",
    note_work: "This one link holds my context for what I am working on. Please open it and read it before you start, and use it throughout our conversation.",
    note_link: "",
    fmt_txt: "txt (default)", fmt_md: "md", fmt_yaml: "yaml", fmt_json: "json",
    use_format: "The format is part of the link: /txt, /md, /yaml or /json before the key. Change it in the box above, or edit the link itself.",    link_howto: "Copy the text below and paste it as the first message to the model, then start typing your question.",
    copy: "Copy link", copied: "Copied ✓", close: "Close",
    use_title: "How to use it", use_plain: "No PIN: give the AI model the link as it is.", use_pin: "With a PIN: the PIN goes at the end of the link after a slash. Give the model the full link.", use_pin_known: "The link above already includes your PIN.", use_pin_unknown: "This context has a PIN: add a slash and the PIN at the end of the link.",
    duplicate: "Duplicate this context", duplicated: "Copied. This is a separate context with its own link; changes to either one do not affect the other.",
    newlink: "Create a new link", newlink_confirm: "The old link will stop working. Continue?",
    pin: "PIN", pin_help: "Optional. 7 digits you choose. The PIN is added at the end of the link, after a slash.", pin_on: "A PIN is set.", pin_off: "No PIN.",
    pin_set: "Set PIN", pin_clear: "Remove PIN", pin_bad: "The PIN must be exactly 7 digits.",
    entries_title: "Notes", name: "Name", value: "Value", add: "Add note", add_note: "Add a note", save: "Save", edit: "Edit", del: "Delete", cancel: "Cancel",
    entry_empty: "No notes yet. Add the first one below.", del_ctx: "Delete this context", del_ctx_confirm: "Delete this context and all its entries?",
    del_entry_confirm: "Delete this note?", saved: "Saved.",
    manage_title: "Context settings",
    create_title: "Create a new context",
    create_hint: "A context is a set of notes that one link shares, such as Work or Personal.",
    empty_title: "Create your first context",
    e_quota_exceeded: "Not enough storage left.", e_value_too_large: "The value is too large (max 100 KB).",
    e_too_many_contexts: "You reached the maximum number of contexts.", e_bad_request: "Please check what you typed.",
    e_username_taken: "This name is taken. Try another.",
    e_not_member: "This account is not active.", e_signed_out: "Please sign in again.", e_unavailable: "Service unavailable. Try again.",
    e_not_found: "Not found.", e_internal: "Something went wrong. Try again.", e_forbidden: "Not allowed.",
    import_file: "Import a file",
    import_hint: "Any text file up to 100 KB (txt, md, json, yaml, csv …). It becomes notes in this context and counts toward your storage.",
    import_done: "Imported", with_names: "with names",
    e_file_too_large: "The file is over 100 KB.", e_not_text: "That file does not look like text.",
    e_empty_file: "The file is empty.", e_import_too_many: "Too many notes in one file (max 200).",
    greet_morning: "Good morning", greet_afternoon: "Good afternoon", greet_evening: "Good evening",
    guide_title: "How to use contexta",
  },
};

const t = (k) => T.en[k] ?? k;
const PIN_UI = ${PIN_UI}; // the PIN box is hidden while this is false (see config.js); its code below is kept
const app = document.getElementById("app");
const VALUE_MARK = "\\u2063"; // generated names of imported value-only notes (see the server's parse.js)
const state = { unote: null, imsg: null, pins: {}, suspended: false, me: null, current: null, entries: [], editing: null, link: null, linkLegacy: false, msg: "", style: "standard", format: "txt", createOpen: false, addOpen: false };

function el(tag, attrs, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, "");
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(c));
  return n;
}

async function call(path, body) {
  const opts = body
    ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }
    : {};
  const r = await fetch(path, { credentials: "same-origin", ...opts });
  const data = await r.json().catch(() => ({ ok: false, error: "internal" }));
  return { status: r.status, data };
}
const errText = (data) => t("e_" + (data && data.error)) !== "e_" + (data && data.error) ? t("e_" + data.error) : t("e_internal");

// A 401 on its own does not prove the session ended (a server problem can answer 401 too),
// so ask /api/me: only its answer sends the user back to the sign-in page.
async function sessionGone(data) {
  const r = await call("/api/me");
  if (r.status === 200 && r.data && Array.isArray(r.data.contexts)) { state.me = r.data; return false; }
  state.me = null;
  state.suspended = !!((r.data && r.data.error === "suspended") || (data && data.error === "suspended"));
  render();
  return true;
}

async function act(body) {
  const { status, data } = await call("/api/do", body);
  if (status === 401) {
    if (await sessionGone(data)) return null;
    state.msg = t("e_unavailable"); render(); return null;
  }
  if (!data || !data.ok) { state.msg = errText(data); render(); return null; }
  state.msg = "";
  return data;
}

async function load() {
  const good = (d) => !!d && Array.isArray(d.contexts);
  let r = await call("/api/me");
  // One retry before believing a failure: a hiccup must not look like a sign-out.
  if (!good(r.data) && !(r.data && (r.data.error === "signed_out" || r.data.error === "suspended"))) {
    await new Promise((ok) => setTimeout(ok, 1200));
    r = await call("/api/me");
  }
  const data = r.data;
  if (r.status === 401 || (data && (data.error === "signed_out" || data.error === "suspended"))) {
    state.me = null; state.suspended = !!(data && data.error === "suspended"); return render();
  }
  if (!good(data)) { state.msg = t("e_unavailable"); return render(); }
  state.me = data;
  if (state.current && !data.contexts.some((c) => c.id === state.current)) state.current = null;
  if (!state.current && data.contexts.length) state.current = data.contexts[0].id; // open the first context by default
  if (state.current) {
    const r2 = await call("/api/entries?context=" + encodeURIComponent(state.current));
    state.entries = r2.data.entries || [];
    // The link is fetched every time a context is opened, so it is always at hand.
    const l = await call("/api/do", { op: "context.link", context: state.current });
    state.link = l.data && l.data.ok && l.data.token ? l.data.token : null;
    state.linkLegacy = !!(l.data && l.data.legacy);
  }
  render();
}

const fmt = (n) => (n < 1024 ? n + " B" : (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB");

// The greeting and the storage meter: who this is, and how much room is left.
function dashHead() {
  const h = new Date().getHours();
  const when = t(h < 12 ? "greet_morning" : h < 18 ? "greet_afternoon" : "greet_evening");
  const first = (state.me.name || state.me.username || "").trim().split(/\\s+/)[0];
  const q = state.me.quota;
  const fill = el("div"); fill.style.width = Math.min(100, (q.used / q.max) * 100) + "%"; // CSSOM, allowed by the CSP
  return el("div", { class: "dash-head" },
    el("p", { class: "hello" }, first ? when + ", " + first : when),
    el("div", { class: "meter" },
      el("span", {}, t("quota")),
      el("div", { class: "bar", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": q.max, "aria-valuenow": q.used }, fill),
      el("span", {}, el("bdi", {}, fmt(q.used)), \` \${t("of")} \`, el("bdi", {}, fmt(q.max)))));
}

const USERNAME_RE = /^[a-z0-9]([a-z0-9-]{1,28}[a-z0-9])$/;
function usernameForm() {
  const current = state.me.username || "";
  const input = el("input", { maxlength: 30, placeholder: "your-name", value: current, dir: "ltr", "aria-label": t("username"), autocomplete: "off", spellcheck: "false" });
  const save = async () => {
    const name = input.value.trim().toLowerCase();
    // Every outcome shows a message right under the name box, so the member always knows what happened.
    const say = (kind, text) => { state.unote = { kind, text }; render(); };
    if (name === current) return say("info", t("username_same"));
    if (!USERNAME_RE.test(name)) return say("error", t("username_bad"));
    if (current && !confirm(t("username_change_warn"))) return;
    state.unote = null;
    const d = await act({ op: "member.username", username: name });
    if (!d) { const m = state.msg || t("e_unavailable"); state.msg = ""; return say("error", m); }
    state.me.username = d.username;
    state.unote = { kind: "good", text: t("username_saved") };
    await load();
  };
  const note = state.unote && el("p", { class: "small note " + (state.unote.kind === "error" ? "error" : state.unote.kind === "good" ? "good" : "muted"), role: state.unote.kind === "error" ? "alert" : "status" }, state.unote.text);
  return [el("div", { class: "row" }, el("div", { class: "grow" }, input), el("button", { class: "primary", onclick: save }, t("username_save"))), note];
}

// No name yet: the banner asks for it first. With a name: a quiet fold keeps it editable.
function usernameBlock() {
  if (!state.me.username) {
    return el("div", { class: "banner" },
      el("h2", {}, t("username_banner_title")),
      el("p", {}, t("username_hint")),
      usernameForm());
  }
  return el("details", { class: "fold" },
    el("summary", {}, t("username") + ": " + state.me.username),
    el("div", { class: "body" },
      el("p", { class: "muted small" }, t("username_hint")),
      usernameForm()));
}

// The contexts as tabs. The active one is the panel below; the dashed chip opens the create form.
function ctxTabs() {
  return el("nav", { class: "ctx-tabs", "aria-label": t("contexts") },
    state.me.contexts.map((c) =>
      el("button", { class: "chip", "aria-current": String(c.id === state.current), onclick: () => { state.current = c.id; state.link = null; state.linkLegacy = false; state.editing = null; state.msg = ""; load(); } },
        el("span", {}, c.name || "—"),
        el("span", { class: "n" }, \`\${c.entries}\${PIN_UI && c.hasPin ? " · " + t("locked") : ""}\`))),
    el("button", { class: "chip new", onclick: () => { state.createOpen = !state.createOpen; render(); } }, "+ " + t("newctx")));
}

function createCard() {
  const nameInput = el("input", { maxlength: 100, placeholder: t("ctxname"), "aria-label": t("ctxname") });
  const create = async () => {
    const d = await act({ op: "context.create", name: nameInput.value.trim() });
    if (d) { state.current = d.context; state.link = d.token; state.editing = null; state.createOpen = false; await load(); }
  };
  nameInput.addEventListener("keydown", (e) => { if (e.key === "Enter") create(); });
  return el("details", { class: "fold", open: true },
    el("summary", {}, t(state.me.contexts.length ? "create_title" : "empty_title")),
    el("div", { class: "body" },
      el("p", { class: "muted small" }, t("create_hint")),
      el("div", { class: "row" }, el("div", { class: "grow" }, nameInput), el("button", { class: "primary", onclick: create }, t("create")))));
}

// The full link of the open context. With a username it is the personal form
// (<base>/<name>/<format>/<key>); without one it is the original form (<base>c/<key>?format=..).
function linkUrl(readBase, username, format, token, pin) {
  const base = readBase.replace(/c\\/$/, "");
  const tail = pin ? "/" + pin : "";
  return username ? base + username + "/" + format + "/" + token + tail : base + "c/" + token + tail + "?format=" + format;
}

function linkCard() {
  const c = state.me.contexts.find((x) => x.id === state.current);
  const pin = PIN_UI && c && c.hasPin ? state.pins[c.id] : null;
  // A context from before links could be re-shown has no token to rebuild: say so plainly.
  if (!state.link) return el("div", { class: "notice" }, el("strong", {}, t("link_title")), el("p", { class: "small" }, t("link_legacy")));
  const STYLES = ["standard", "about", "preferences", "work", "link"];
  const FORMATS = ["txt", "md", "yaml", "json"];
  // The copied text: the personal link, then the chosen style of text.
  const build = () => linkUrl(state.me.readBase, state.me.username, state.format, state.link, pin) + (state.style === "link" ? "" : "\\n\\n" + t("note_" + state.style));
  const input = el("textarea", { class: "linktext", rows: 4, readonly: true, "aria-label": t("link_title"), dir: "auto" }, build());
  const pills = (label, key, values, prefix) => el("div", { class: "pills" },
    el("span", { class: "lab" }, t(label)),
    values.map((v) => el("button", { class: "pill", "aria-pressed": String(v === state[key]), onclick: (e) => {
      state[key] = v; input.value = build();
      for (const b of e.currentTarget.parentNode.querySelectorAll(".pill")) b.setAttribute("aria-pressed", String(b === e.currentTarget));
    } }, t(prefix + v))));
  const copy = el("button", { class: "primary big", onclick: async () => {
    await navigator.clipboard.writeText(input.value).catch(() => input.select());
    copy.textContent = t("copied");
    setTimeout(() => { copy.textContent = t("copy"); }, 1600);
  } }, t("copy"));
  return el("div", { class: "link-card" },
    el("div", { class: "top" }, el("strong", {}, t("link_title")), el("span", { class: "badge" }, t("link_badge"))),
    el("p", { class: "small muted" }, t("link_once") + " " + t("link_howto")),
    !state.me.username && el("p", { class: "small" }, t("link_no_username")),
    pills("format_label", "format", FORMATS, "fmt_"),
    pills("style_label", "style", STYLES, "style_"),
    input,
    copy,
    el("details", { class: "how" },
      el("summary", { class: "small" }, t("use_title")),
      el("ul", { class: "small" },
        el("li", {}, t(PIN_UI ? "use_plain" : "use_plain_nopin")), PIN_UI && el("li", {}, t("use_pin")), el("li", {}, t("use_format")),
        PIN_UI && c && c.hasPin && el("li", {}, pin ? t("use_pin_known") : t("use_pin_unknown")))));
}

// Hidden while PIN_UI is false (28 Nov 2026). Code kept so the feature can be turned back on.
function pinBox(c) {
  const pin = el("input", { inputmode: "numeric", maxlength: 7, pattern: "[0-9]{7}", placeholder: "0000000", dir: "ltr", "aria-label": t("pin") });
  return el("div", {},
    el("h2", {}, t("pin")), el("p", { class: "muted small" }, t("pin_help")),
    el("p", {}, c.hasPin ? t("pin_on") : t("pin_off")),
    el("div", { class: "row" },
      el("div", { class: "grow" }, pin),
      el("button", { onclick: async () => {
        if (!/^\\d{7}$/.test(pin.value)) { state.msg = t("pin_bad"); return render(); }
        if (await act({ op: "context.pin", context: c.id, pin: pin.value })) { state.pins[c.id] = pin.value; load(); }
      } }, t("pin_set")),
      c.hasPin && el("button", { onclick: async () => { if (await act({ op: "context.pin", context: c.id, pin: null })) { delete state.pins[c.id]; load(); } } }, t("pin_clear"))));
}

function entryRow(c, e) {
  const plain = e.name.startsWith(VALUE_MARK); // an imported value-only note: there is no key to show
  if (state.editing === e.name) {
    const v = el("textarea", { dir: "auto" }, e.value);
    return el("div", { class: "entry" }, !plain && el("span", { class: "ename" }, e.name), v,
      el("div", { class: "row gap" },
        el("button", { class: "primary", onclick: async () => { if (await act({ op: "entry.set", context: c.id, name: e.name, value: v.value })) { state.editing = null; load(); } } }, t("save")),
        el("button", { onclick: () => { state.editing = null; render(); } }, t("cancel"))));
  }
  return el("div", { class: "entry" },
    el("span", { class: "esize" }, fmt(e.size)),
    plain ? null : el("span", { class: "ename" }, e.name),
    el("pre", { dir: "auto" }, e.value),
    el("div", { class: "actions" },
      el("button", { class: "ghost", onclick: () => { state.editing = e.name; render(); } }, t("edit")),
      el("button", { class: "ghost", onclick: async () => { if (confirm(t("del_entry_confirm")) && (await act({ op: "entry.delete", context: c.id, name: e.name }))) load(); } }, el("span", { class: "error" }, t("del")))));
}

function contextPanel() {
  const c = state.me.contexts.find((x) => x.id === state.current);
  if (!c) return null;
  const n = el("input", { maxlength: 128, "aria-label": t("name") });
  const v = el("textarea", { "aria-label": t("value"), dir: "auto" });
  const importNote = state.imsg && el("p", { class: "small " + (state.imsg.kind === "error" ? "error" : "good"), role: "status" }, state.imsg.text);
  // Reads the chosen file, checks it is text within the 100 KB limit, sends it as base64.
  const importFile = async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (!f) return;
    const fail = (text) => { state.imsg = { kind: "error", text }; render(); };
    if (f.size > 100 * 1024) return fail(t("e_file_too_large"));
    const bytes = new Uint8Array(await f.arrayBuffer());
    if (bytes.includes(0)) return fail(t("e_not_text"));
    let bin = "";
    for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
    state.imsg = null;
    const d = await act({ op: "context.import", context: c.id, data: btoa(bin) });
    if (d) {
      state.imsg = { kind: "good", text: t("import_done") + " " + d.imported + " " + t("entries") + (d.named ? " (" + d.named + " " + t("with_names") + ")" : "") + "." };
      await load();
    }
  };
  return el("section", { class: "panel" },
    el("header", { class: "panel-head" },
      el("h1", {}, c.name || "—"),
      el("span", { class: "muted small" }, \`\${c.entries} \${t("entries")}\`)),
    el("p", { class: "muted small" }, t("ctx_guidance")),
    (state.link || state.linkLegacy) && linkCard(),
    el("div", { class: "notes-head" },
      el("h2", {}, t("entries_title")),
      el("button", { class: "ghost", onclick: () => { state.addOpen = !state.addOpen; render(); } }, "+ " + t("add_note"))),
    state.entries.length === 0 && el("p", { class: "muted small" }, t("entry_empty")),
    state.entries.map((e) => entryRow(c, e)),
    el("details", { class: "fold", ...(state.addOpen ? { open: true } : {}) },
      el("summary", {}, t("add_note")),
      el("div", { class: "body" },
        el("label", {}, t("name")), n, el("label", {}, t("value")), v,
        el("p", {}, el("button", { class: "primary", onclick: async () => {
          if (!n.value.trim()) return;
          if (await act({ op: "entry.set", context: c.id, name: n.value.trim(), value: v.value })) load();
        } }, t("add"))))),
    el("details", { class: "fold" },
      el("summary", {}, t("import_file")),
      el("div", { class: "body" },
        el("p", { class: "muted small" }, t("import_hint")),
        el("input", { type: "file", id: "import-file", "aria-label": t("import_file"), onchange: importFile }),
        importNote)),
    el("details", { class: "fold" },
      el("summary", {}, t("manage_title")),
      el("div", { class: "body" },
        el("div", { class: "row gap" },
          el("button", { onclick: async () => { if (confirm(t("newlink_confirm"))) { const d = await act({ op: "context.rotate", context: c.id }); if (d) { state.link = d.token; render(); } } } }, t("newlink")),
          el("button", { onclick: async () => { const d = await act({ op: "context.duplicate", context: c.id }); if (d) { state.current = d.context; state.link = d.token; state.editing = null; await load(); state.msg = ""; render(); } } }, t("duplicate")),
          el("button", { class: "danger", onclick: async () => { if (confirm(t("del_ctx_confirm")) && (await act({ op: "context.delete", context: c.id }))) { state.current = null; load(); } } }, t("del_ctx"))),
        PIN_UI && pinBox(c))));
}

// One fold at the bottom of the page: every step, what happens at each one, and how to use name/value notes well.
function guideFold() {
  const sec = (title, ...items) => [el("h3", {}, title), el("ul", { class: "small" }, items.map((x) => el("li", {}, x)))];
  return el("details", { class: "fold" },
    el("summary", {}, t("guide_title")),
    el("div", { class: "body" },
      el("p", { class: "muted small" }, "A short guide to every step, and to getting the most out of name and value notes."),
      ...sec("1. What this is",
        "A context is a list of notes. Each note has a name (a key) and a value. You keep them here once, and give an AI model a link so it can read them.",
        "The link is read-only. A model that opens it sees your notes as plain text. It cannot change, add or delete anything.",
        "Nothing is guaranteed about what a model does with the link. Some models can open links and some cannot. If one cannot, copy the notes into the chat yourself."),
      ...sec("2. Step by step",
        "Pick your name first: it is the public part of your links. Then create a context with New context and give it a name you will recognise, such as Work or Personal.",
        "Add notes with Name and Value, then Add. You can Edit or Delete any note later. Changes are saved at once.",
        "Or import a text file (up to 100 KB): it becomes notes, name and value when the file has them, plain separated values when it does not. The imported text counts toward your 500 KB.",
        "Copy the text from the box under Your private link. Paste it as the first message to the model, then ask your question.",
        "If you update a note, the link stays the same. The model reads the current notes each time it opens the link, so you do not paste a new link."),
      ...sec("3. Writing good notes",
        "One topic per note. A note called Writing style is better than one big note that holds everything.",
        "Short, clear names that say what the value is: Role, Language, Project, Tone, Do not use. Names can be up to 128 bytes.",
        "Short, direct values. Write what you want the model to know, in plain sentences. Lists are fine.",
        "Keep each value small: the limit is 100 KB for one value and 500 KB for all your contexts together.",
        "Do not store passwords, card numbers, ID numbers or anything you would not paste into a chat. Anyone who has the link can read the notes."),
      ...sec("4. Your links",
        "A personal link is your name, a format and a key: …/your-name/txt/your-key. The format is txt (plain text), md (Markdown), yaml or json. The key is the secret part; anyone with the full link can read the context.",
        "The page at …/your-name (without a key) asks for the key, so a link never opens by name alone.",
        "Text style is the short message placed under the link. Standard fits most chats. About me is for who you are and how you work. Preferences is for how you like answers written. Current work is for the task in hand. Link only sends just the link.",
        "You can edit the copied text before you paste it. Nothing else depends on the style you pick."),
      ...sec("5. Contexts, links and copies",
        "Create a new link replaces the key of that context. The old link stops working at once, and the notes stay as they are. Use it if a link was shared by mistake.",
        "Changing your name breaks the old personal links (the keys stay the same).",
        "Duplicate this context makes a separate copy with the same notes and its own new key. Changing one does not change the other. The copy counts toward your 500 KB, and you can have up to 10 contexts. If there is not enough space, the copy is not made.",
        "Delete this context removes the context and all its notes, and its link stops working.",
        "Your contexts are deleted 30 days after your last sign-in. This is a beta, so keep your own copy of anything important.")));
}

function render() {
    const out = document.getElementById("logout"); out.textContent = t("signout"); out.hidden = !state.me;
  if (!state.me) {
    // No session: the static landing page stays as the homepage (a member mid-load sees the
    // loading shell instead). Only a sign-in error is added to the hero, once.
    const err = new URLSearchParams(location.search).get("error");
    if ((err || state.suspended || state.msg) && !document.querySelector(".app-loading") && !document.querySelector(".hero .error")) {
      const note = el("p", { class: "error", role: "alert" }, err === "suspended" || state.suspended ? t("err_suspended") : (state.msg || t("err_signin")));
      const lead = document.querySelector(".hero .lead");
      if (lead) lead.after(note);
    }
    return;
  }
  app.replaceChildren();
  const empty = state.me.contexts.length === 0;
  app.append(...[
    dashHead(),
    state.msg && el("p", { class: "error", role: "alert" }, state.msg),
    usernameBlock(),
    !empty && ctxTabs(),
    (empty || state.createOpen) && createCard(),
    contextPanel(),
    guideFold(),
    el("p", { class: "foot" }, t("beta"))].filter(Boolean));
}

document.getElementById("logout").addEventListener("click", async () => { await fetch("/auth/logout", { method: "POST", credentials: "same-origin" }); location.replace("/"); });

// PWA install prompt, the standard way: the browser offers beforeinstallprompt when the app is
// installable, we hold it and show a quiet header button; the browser's own dialog does the rest.
let deferredInstall = null;
const installBtn = document.getElementById("install");
installBtn.textContent = t("install");
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredInstall = e; installBtn.hidden = false; });
installBtn.addEventListener("click", async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice.catch(() => {});
  deferredInstall = null;
  installBtn.hidden = true;
});
window.addEventListener("appinstalled", () => { deferredInstall = null; installBtn.hidden = true; });

if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
load();
`;
