# contexta

One link for your contexts. Keep your context as short name and value notes in one private place, and hand it to any AI model with a single read-only link.

Live (beta): https://www.contexta.workers.dev — free while it is in beta.

## How it works

1. Sign in with Google.
2. Pick a name once: 3 to 30 lowercase letters, digits or hyphens. It becomes the public part of your links. The key is the secret part.
3. Create a context and add your notes, or import a text file.
4. Copy the private link and paste it into an AI model. The model can read your notes. It cannot change them.

## Links

A personal link looks like this:

```
https://api.contexta.workers.dev/your-name/txt/your-key
```

- `your-name` is the public part, chosen once per account.
- `txt` is the format: `txt` (the default), `md`, `yaml` or `json`. Without it the link returns `txt`.
- `your-key` is the secret part. Without it the link opens nothing.

The older form `https://api.contexta.workers.dev/c/<key>?format=txt` still works.

A context keeps its link while you edit its notes. Creating a new link mints a new key and the old link stops working.

## Storage and limits

- 500 KB of storage per account, shared by all of its contexts.
- 100 KB for one value, and 10 contexts per account.
- Importing a file takes any text file up to 100 KB (txt, md, json, yaml, csv, and so on) and makes up to 200 notes. It counts toward the account's storage.
- Contexts are deleted 30 days after the last sign-in.

The optional PIN exists in the code but is turned off in `src/www/config.js` (`PIN_UI = false`), so the site does not offer it.

## How the link is kept

The link token is derived, never stored as text: `HMAC(TOKEN_KEY, "v1.<context id>.<salt>")`. The database keeps a hash of the token and the salt, so the owner can see the current link again in the dashboard, and the database alone holds nothing that opens a context. Creating a new link replaces the salt and the old link dies.

## Code

Two Cloudflare Workers that share one D1 database. Plain JavaScript modules, no build step, no external libraries.

| Folder | Worker | What it does |
| --- | --- | --- |
| `src/www` | `www` | The site, Google sign-in, sessions, the dashboard, the admin page and the information pages |
| `src/api` | `api` | The write path (secret-protected) and the read-only link endpoints: `/<name>/<format>/<key>` and the older `/c/<key>` |

Entry point of both workers is `worker.js`.

## Settings

Nothing secret is in this repository. Set these on your own Cloudflare account.

`www` worker:

- Secrets: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET`, `API_SECRET`
- Variables: `SITE_URL`, `READ_BASE_URL`, `ADMIN_EMAIL`, `CONTACT_EMAIL`, `REPO_URL`, `GOOGLE_SITE_VERIFICATION` (optional)
- Bindings: D1 database as `DB`, service binding to the `api` worker as `API`

`api` worker:

- Secrets: `API_SECRET` (same value as in `www`), `TOKEN_KEY` (derives link tokens; without it links are random and can be shown only once)
- Bindings: D1 database as `DB`

Create the tables in the D1 database before the first run. The queries in the code show the schema.

## License

MIT. See [LICENSE](LICENSE).

Built by [Ramadan Ibrahim](https://www.ramadan-ibrahim.workers.dev).
