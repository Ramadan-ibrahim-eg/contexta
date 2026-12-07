// The page (HTML). Served at /. No inline script or style: the CSP forbids them.
//
// Two bodies: the landing page for a visitor with no session (also what search engines and
// AI tools read), and a short app shell for a member who is signed in. The member must never
// see "Sign in with Google" while the page is still loading: that flash looked like a session
// that had dropped, and it is also what a reader without JavaScript sees.
const LANDING = `
    <section class="hero">
      <img src="/logo.jpg" alt="" width="88" height="88" class="hero-logo">
      <h1>One link for your contexts.</h1>
      <p class="lead">Keep your context as short notes in one private place, and hand it to any AI model with a single read-only link.</p>
      <div class="row center">
        <a class="btn primary big" href="/auth/login">Sign in with Google</a>
        <a class="btn big" href="#how">How it works</a>
      </div>
      <p class="muted small">Free beta. No credit card.</p>
    </section>

    <section class="section" id="how">
      <h2>How it works</h2>
      <ol class="steps">
        <li><strong>Write your notes.</strong> A context is a list of name and value notes, such as your language, your role, or how you like answers written.</li>
        <li><strong>Take your link.</strong> Every context gets a private link with your name in it. It is read-only, and only a hash of it is stored.</li>
        <li><strong>Paste it once.</strong> Give the link to any AI model that can open links. It reads your current notes, every time, in every chat.</li>
      </ol>
    </section>

    <section class="section alt">
      <h2>Your name is in the link</h2>
      <p>Links are personal and readable. You pick a name once, and every context link carries it:</p>
      <p class="link-example" dir="ltr">contexta &#47;<b>your-name</b>&#47;txt&#47;<b>your-key</b></p>
      <p>The name tells you whose context it is. The key is the secret part; without it the page opens nothing. Choose the format that suits the reader: plain <b>txt</b>, <b>md</b>, <b>yaml</b> or <b>json</b>.</p>
    </section>

    <section class="section">
      <h2>Made to be trusted</h2>
      <div class="grid">
        <div class="mini"><h3>Read-only</h3><p>A model can read your notes through the link. It cannot change, add or delete anything. Only you can.</p></div>
        <div class="mini"><h3>Private by design</h3><p>Your link is not stored as text. The database holds only a hash, and the service rebuilds the link for you when you open your dashboard. Replace a link at any time and the old one dies.</p></div>
        <div class="mini"><h3>Yours</h3><p>No ads, no analytics, no tracking. Your contexts are deleted 30 days after your last sign-in.</p></div>
        <div class="mini"><h3>Open source</h3><p>The code is public on GitHub under the MIT license. Read it, check it, copy it.</p></div>
      </div>
    </section>

    <section class="section center">
      <h2>Start in a minute</h2>
      <p>Sign in, create a context, add your notes, and copy the link. That is the whole setup.</p>
      <a class="btn primary big" href="/auth/login">Sign in with Google</a>
      <p class="muted small">This is a beta. Your contexts are deleted 30 days after your last sign-in.</p>
    </section>`;

const APP = `
    <section class="hero app-loading">
      <img src="/logo.jpg" alt="" width="88" height="88" class="hero-logo">
      <h1>One link for your contexts.</h1>
      <p class="muted">Loading your contexts…</p>
    </section>`;

// WebApplication structured data for search engines. JSON-LD is data, not a script, so the CSP allows it.
const JSONLD = (site) => `<script type="application/ld+json">${JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "contexta",
  url: site + "/",
  description: "Keep your context as short notes in one private place, and hand it to any AI model with a single read-only link.",
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Any",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
})}</script>`;

export const PAGE = (app) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>contexta (beta): one link for your contexts</title>
  <meta name="description" content="Keep your context as short notes in one private place, and hand it to any AI model with a single read-only link. Your name is in the link; the key is the secret. Free beta.">
  <link rel="canonical" href="{{SITE}}/">
  <meta name="robots" content="index, follow">
  <meta name="theme-color" content="#1f6feb">
  <meta name="color-scheme" content="light dark">
  {{VERIFY}}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="contexta">
  <meta property="og:title" content="contexta (beta): one link for your contexts">
  <meta property="og:description" content="Keep your context as short notes in one private place, and hand it to any AI model with a single read-only link.">
  <meta property="og:url" content="{{SITE}}/">
  <meta property="og:image" content="{{SITE}}/og-image.png">
  <meta property="og:image:secure_url" content="{{SITE}}/og-image.png">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:alt" content="contexta: one link for your contexts">
  <meta property="og:image:width" content="1024">
  <meta property="og:image:height" content="1024">
  <meta property="og:locale" content="en_US">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="contexta (beta): one link for your contexts">
  <meta name="twitter:description" content="Keep your context as short notes in one private place, and hand it to any AI model with a single read-only link.">
  <meta name="twitter:image" content="{{SITE}}/og-image.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt">
  <link rel="stylesheet" href="/app.css">
  <script src="/theme.js"></script>
  ${JSONLD("{{SITE}}")}
</head>
<body>
  <header>
    <a class="brand" href="/"><img src="/logo.jpg" alt="" width="32" height="32"><span>contexta <small>beta</small></span></a>
    <nav><button id="install" class="link" type="button" hidden></button><button id="theme" class="link" type="button" aria-label="Dark mode" title="Dark mode"></button><button id="logout" class="link" type="button" hidden></button></nav>
  </header>
  <main id="app" aria-live="polite">${app ? APP : LANDING}
  </main>
  {{FOOTER}}
  <script src="/common.js" defer></script>
  <script src="/app.js" type="module"></script>
</body>
</html>
`;
