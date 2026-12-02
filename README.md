# contexta

One link for your contexts. Keep your context as short name and value notes in one private place, and hand it to any AI model with a single read-only link.

Live (beta): https://www.contexta.workers.dev

## How it works

1. Sign in with Google.
2. Pick a name once. It becomes the public part of your links. The key is the secret part.
3. Create a context and add your notes.
4. Copy the private link and paste it into an AI model. The model can read your notes. It cannot change them.

Links look like `contexta/your-name/txt/your-key`. Formats: `txt`, `md`, `yaml`, `json`. Only a hash of each link is stored.

## Code

Two Cloudflare Workers that share one D1 database. Plain JavaScript modules, no build step, no external libraries.

| Folder | Worker | What it does |
| --- | --- | --- |
| `src/www` | `www` | The site, Google sign-in, sessions, admin page, information pages |
| `src/api` | `api` | The write path (secret-protected) and the read-only `/c/` link endpoint |

Entry point of both workers is `worker.js`.

## Settings

Nothing secret is in this repository. Set these on your own Cloudflare account.

`www` worker:

- Secrets: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET`, `API_SECRET`
- Variables: `SITE_URL`, `READ_BASE_URL`, `ADMIN_EMAIL`, `CONTACT_EMAIL`, `REPO_URL`, `GOOGLE_SITE_VERIFICATION` (optional)
- Bindings: D1 database as `DB`, service binding to the `api` worker as `API`

`api` worker:

- Secrets: `API_SECRET` (same value as in `www`), `TOKEN_KEY`
- Bindings: D1 database as `DB`

Create the tables in the D1 database before the first run. The queries in the code show the schema.

## Limits in the beta

- 500 KB of storage per account, 100 KB per value, up to 10 contexts per account.
- Contexts are deleted 30 days after the last sign-in.

## License

MIT. See [LICENSE](LICENSE).

Built by [Ramadan Ibrahim](https://www.ramadan-ibrahim.workers.dev).
