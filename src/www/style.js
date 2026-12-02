// The styles. Served at /app.css.
const DARK = "--bg:#0f1318; --card:#181d24; --text:#e8ebef; --muted:#a8b2be; --line:#2d353f; --brand:#1f6feb; --link:#7ab2ff; --bad:#ff8f86; --ok:#6fcf8e; --field:#10151b; --note-bg:#3a3217; --note-line:#6b5a1f; --shadow:#00000066; --alt:#131922; color-scheme:dark;";

export const STYLE = `:root { --link:#1f6feb; --field:#fff; --note-bg:#fff8e1; --note-line:#f0d98a; --shadow:#0000001a; --alt:#eef1f6; color-scheme:light; --bg:#f6f7f9; --card:#fff; --text:#1c2026; --muted:#5d6672; --line:#dfe3e8; --brand:#1f6feb; --bad:#c62828; --ok:#1b7f3b; }
@media (prefers-color-scheme: dark) { html:not([data-theme="light"]) { ${DARK} } }
html[data-theme="dark"] { ${DARK} }
* { box-sizing: border-box; }
body { margin:0; font:16px/1.5 system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif; background:var(--bg); color:var(--text); }
header { display:flex; justify-content:space-between; align-items:center; padding:12px 20px; background:var(--card); border-bottom:1px solid var(--line); position:sticky; top:0; z-index:5; }
.brand { display:flex; align-items:center; gap:10px; color:inherit; text-decoration:none; font-weight:700; }
.brand small { font-weight:400; color:var(--muted); border:1px solid var(--line); border-radius:6px; padding:0 6px; }
nav { display:flex; gap:14px; align-items:center; }
main { max-width:860px; margin:24px auto; padding:0 16px; }
h1 { font-size:1.5rem; margin:0 0 8px; } h2 { font-size:1.15rem; margin:0 0 8px; }
.card { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:16px; margin-bottom:16px; }
.muted { color:var(--muted); } .small { font-size:.9rem; }
.row { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
.row.center { justify-content:center; }
.grow { flex:1; }
button, .btn { font:inherit; cursor:pointer; border:1px solid var(--line); background:var(--card); color:var(--text); padding:7px 14px; border-radius:8px; text-decoration:none; display:inline-block; }
button.primary, .btn.primary { background:var(--brand); border-color:var(--brand); color:#fff; }
button.danger { color:var(--bad); border-color:var(--bad); }
.btn.big { padding:10px 20px; border-radius:10px; font-weight:600; }
[hidden] { display:none !important; }
button.link { border:0; background:none; color:var(--link); padding:0; }
button:disabled { opacity:.5; cursor:default; }
input, textarea { font:inherit; width:100%; padding:8px 10px; border:1px solid var(--line); border-radius:8px; background:var(--field); color:var(--text); }
textarea { min-height:90px; resize:vertical; font-family: ui-monospace, Menlo, Consolas, monospace; font-size:.92rem; }
label { display:block; font-weight:600; margin:10px 0 4px; }
.bar { height:10px; background:var(--line); border-radius:6px; overflow:hidden; }
.bar > div { height:100%; background:var(--brand); }
.ctx { display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px 12px; border:1px solid var(--line); border-radius:10px; margin-bottom:8px; cursor:pointer; background:var(--field); width:100%; text-align:start; }
.ctx[aria-current="true"] { border-color:var(--brand); box-shadow:0 0 0 2px #1f6feb55; }
.entry { border-top:1px solid var(--line); padding:12px 0; }
.entry pre { margin:6px 0; white-space:pre-wrap; word-break:break-word; font-family: ui-monospace, Menlo, Consolas, monospace; font-size:.9rem; max-height:160px; overflow:auto; background:var(--bg); padding:8px; border-radius:8px; }
.notice { padding:10px 12px; border-radius:8px; background:var(--note-bg); border:1px solid var(--note-line); margin-bottom:12px; }
.error { color:var(--bad); } .good { color:var(--ok); }
a { color:var(--link); }
header a.brand { color:inherit; }
.btn.primary { color:#fff; }
#theme { font-size:1.1rem; line-height:1; }
.gap { margin-top:18px; }
.guide h3 { margin:18px 0 6px; font-size:1rem; }
.guide ul { padding-inline-start:20px; margin:6px 0; }
.guide li { margin-bottom:6px; }

/* landing page */
.hero { text-align:center; padding:56px 16px 40px; }
.hero-logo { border-radius:20px; }
.hero h1 { font-size:2.1rem; line-height:1.2; margin:14px 0 10px; }
.hero .lead { max-width:540px; margin:0 auto 22px; font-size:1.08rem; color:var(--muted); }
.hero .muted.small { margin-top:14px; }
.hero.app-loading { padding:48px 16px; }
.section { padding:36px 0; border-top:1px solid var(--line); }
.section > h2 { font-size:1.4rem; margin-bottom:12px; }
.section.alt { background:var(--alt); border-radius:16px; padding:28px 24px; margin:12px 0; border-top:0; }
.section.center { text-align:center; }
.section.center p { max-width:520px; margin:0 auto 18px; }
.steps { list-style:none; counter-reset:step; padding:0; margin:0; display:grid; gap:12px; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); }
.steps li { counter-increment:step; background:var(--card); border:1px solid var(--line); border-radius:12px; padding:16px; }
.steps li::before { content:counter(step); display:inline-grid; place-items:center; width:28px; height:28px; border-radius:50%; background:var(--brand); color:#fff; font-weight:700; margin-bottom:10px; }
.steps li strong { display:block; margin-bottom:4px; }
.link-example { direction:ltr; text-align:center; background:var(--card); border:1px dashed var(--line); border-radius:10px; padding:14px 10px; font-family:ui-monospace, Menlo, Consolas, monospace; font-size:.92rem; word-break:break-all; }
.grid { display:grid; gap:12px; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); }
.mini { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:16px; }
.mini h3 { margin:0 0 6px; font-size:1rem; }
.mini p { margin:0; color:var(--muted); font-size:.92rem; }

/* footer and information pages */
.site-footer { max-width:860px; margin:32px auto 80px; padding:16px; border-top:1px solid var(--line); }
.site-footer nav { display:flex; flex-wrap:wrap; gap:8px 20px; justify-content:center; }
.site-footer a { color:var(--muted); text-decoration:none; font-size:.9rem; }
.site-footer a:hover { text-decoration:underline; }
.site-footer .built { text-align:center; margin:12px 0 0; }
.doc { max-width:760px; }
.doc article { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:20px 24px; }
.doc h1 { margin-bottom:4px; } .doc h2 { margin-top:22px; }
.doc a { color:var(--link); }
.doc ul, .doc ol { padding-inline-start:22px; }
.doc li { margin-bottom:6px; }
.doc table { width:100%; border-collapse:collapse; font-size:.95rem; }
.doc th, .doc td { text-align:start; vertical-align:top; padding:8px; border-bottom:1px solid var(--line); }
/* cookie notice */
.notice-bar { position:fixed; inset-inline:0; bottom:0; display:flex; gap:12px; align-items:center; justify-content:space-between; flex-wrap:wrap; padding:12px 20px; background:var(--card); border-top:1px solid var(--line); box-shadow:0 -2px 8px var(--shadow); z-index:10; }
.notice-bar p { margin:0; flex:1; min-width:240px; font-size:.92rem; }
.notice-bar a { color:var(--link); }
`;
