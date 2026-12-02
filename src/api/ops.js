import { LIMITS } from "./limits.js";
import { parseImport, VALUE_MARK } from "./parse.js";
import { byteLen, hmacB64u, randomHex, randomToken, sha256Hex } from "./util.js";

const MEMBER_RE = /^[A-Za-z0-9_-]{1,64}$/;
const ID_RE = /^[0-9a-f-]{36}$/;
const PIN_RE = /^\d{7}$/;
const CONTROL_RE = /[\u0000-\u001f\u007f]/;

// A member's username: 3-30 chars, lowercase letters, digits and hyphens, no leading or trailing hyphen.
// It names the member's page (/<username>) and the first part of every personal link. It is not a
// secret; the key is the secret part. Names the service itself uses can never be taken.
const USERNAME_RE = /^[a-z0-9]([a-z0-9-]{1,28}[a-z0-9])$/;
const RESERVED_USERNAMES = new Set([
  "api", "www", "c", "admin", "about", "privacy", "terms", "cookies", "contact", "support", "help",
  "docs", "doc", "blog", "app", "auth", "login", "logout", "signin", "signup", "static", "assets",
  "favicon", "icon", "icons", "logo", "robots", "sitemap", "manifest", "sw", "llms", "contexta", "contextatk",
  "root", "official", "security", "abuse", "billing", "dashboard", "dash", "settings", "me",
  "new", "edit", "delete", "null", "undefined", "status", "mail", "email", "dev", "test", "demo",
  "store", "shop", "pay", "billing", "account", "accounts", "member", "members", "user", "users",
]);

class Fail extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}
const bad = () => new Fail(400, "bad_request");

const str = (v) => {
  if (typeof v !== "string") throw bad();
  return v;
};
const memberId = (v) => (MEMBER_RE.test(str(v)) ? v : (() => { throw bad(); })());
const contextId = (v) => (ID_RE.test(str(v)) ? v : (() => { throw bad(); })());
function entryName(v) {
  const n = str(v);
  const len = byteLen(n);
  if (len < 1 || len > LIMITS.NAME_MAX_BYTES || CONTROL_RE.test(n)) throw bad();
  return n;
}

async function requireActiveMember(db, member) {
  const row = await db.prepare("SELECT status FROM members WHERE id = ?1").bind(member).first();
  if (!row || row.status !== "active") throw new Fail(403, "not_member");
}

async function owns(db, member, context) {
  const r = await db.prepare("SELECT 1 AS x FROM contexts WHERE id = ?1 AND member_id = ?2").bind(context, member).first();
  return !!r;
}

// The link token is derived, never stored in the clear: HMAC(TOKEN_KEY, "v1.<context id>.<salt>").
// The salt is random and is replaced on every rotate, so a new link is minted (and the old one dies)
// while the owner can still see the current link at any time from the page.
// Without TOKEN_KEY the old behaviour is kept: a random token, shown once, hash only.
async function mintToken(env, context, salt) {
  if (!env.TOKEN_KEY) return null;
  return hmacB64u(env.TOKEN_KEY, `v1.${context}.${salt}`);
}

const OPS = {
  // Sets (or changes) the member's username. Uniqueness is enforced by the members_username index;
  // a name that is taken answers 409. Changing the name stops the old personal links from working
  // (the /c/ form of a link is not affected).
  async "member.username"(env, b) {
    const db = env.DB;
    const member = memberId(b.member);
    const username = str(b.username).toLowerCase();
    if (!USERNAME_RE.test(username) || RESERVED_USERNAMES.has(username)) throw bad();
    await requireActiveMember(db, member);
    try {
      await db.prepare("UPDATE members SET username = ?2 WHERE id = ?1").bind(member, username).run();
    } catch (e) {
      if (e && /UNIQUE/i.test(String(e.message))) throw new Fail(409, "username_taken");
      throw e;
    }
    return { username };
  },

  async "context.create"(env, b, now) {
    const db = env.DB;
    const member = memberId(b.member);
    const name = b.name === undefined ? "" : str(b.name);
    if ([...name].length > LIMITS.CONTEXT_NAME_MAX_CHARS || CONTROL_RE.test(name)) throw bad();
    await requireActiveMember(db, member);
    const id = crypto.randomUUID();
    const salt = randomHex(16);
    const token = (await mintToken(env, id, salt)) || randomToken();
    const r = await db
      .prepare(
        `INSERT INTO contexts (id, member_id, name, token_hash, token_salt, created_at)
         SELECT ?1, ?2, ?3, ?4, ?5, ?6
         WHERE (SELECT COUNT(*) FROM contexts WHERE member_id = ?2) < ?7`
      )
      .bind(id, member, name, await sha256Hex(token), salt, now, LIMITS.CONTEXTS_PER_MEMBER)
      .run();
    if (r.meta.changes !== 1) throw new Fail(409, "too_many_contexts");
    // The new context id and its link token (the token itself is not stored in the clear).
    return { context: id, token };
  },

  // The current link of one of the member's own contexts, so the page can show it again.
  // A context made before links were re-viewable has no salt: answer "legacy" and show
  // the honest explanation instead of a link that cannot be rebuilt.
  async "context.link"(env, b) {
    const db = env.DB;
    const member = memberId(b.member);
    const context = contextId(b.context);
    await requireActiveMember(db, member);
    const row = await db.prepare("SELECT token_salt FROM contexts WHERE id = ?1 AND member_id = ?2").bind(context, member).first();
    if (!row) throw new Fail(404, "not_found");
    const token = row.token_salt ? await mintToken(env, context, row.token_salt) : null;
    return token ? { token } : { legacy: true };
  },

  async "context.rotate"(env, b) {
    const db = env.DB;
    const member = memberId(b.member);
    const context = contextId(b.context);
    await requireActiveMember(db, member);
    const salt = randomHex(16);
    const token = (await mintToken(env, context, salt)) || randomToken();
    const [r] = await db.batch([
      db
        .prepare("UPDATE contexts SET token_hash = ?1, token_salt = ?2 WHERE id = ?3 AND member_id = ?4")
        .bind(await sha256Hex(token), salt, context, member),
      db.prepare("DELETE FROM attempts WHERE context_id = ?1").bind(context),
    ]);
    if (r.meta.changes !== 1) throw new Fail(404, "not_found");
    return { token };
  },

  // An independent in-site copy of one of the member's contexts: same entries, a new context id and a new link.
  // The copy counts against the member's quota and the contexts limit; both are checked in the same statement
  // that creates it, so nothing is copied (and nothing is left half-made) when either limit would be passed.
  async "context.duplicate"(env, b, now) {
    const db = env.DB;
    const member = memberId(b.member);
    const source = contextId(b.context);
    await requireActiveMember(db, member);
    const row = await db.prepare("SELECT name FROM contexts WHERE id = ?1 AND member_id = ?2").bind(source, member).first();
    if (!row) throw new Fail(404, "not_found");
    const base = [...(row.name || "")].slice(0, LIMITS.CONTEXT_NAME_MAX_CHARS - 7).join("");
    const name = base ? base + " (copy)" : "Copy";
    const id = crypto.randomUUID();
    const salt = randomHex(16);
    const token = (await mintToken(env, id, salt)) || randomToken();
    const [made] = await db.batch([
      db
        .prepare(
          `INSERT INTO contexts (id, member_id, name, token_hash, token_salt, created_at)
           SELECT ?1, ?2, ?3, ?4, ?5, ?6
           WHERE (SELECT COUNT(*) FROM contexts WHERE member_id = ?2) < ?7
             AND (SELECT COALESCE(SUM(e.size), 0) FROM entries e JOIN contexts c ON c.id = e.context_id WHERE c.member_id = ?2)
               + (SELECT COALESCE(SUM(size), 0) FROM entries WHERE context_id = ?8) <= ?9`
        )
        .bind(id, member, name, await sha256Hex(token), salt, now, LIMITS.CONTEXTS_PER_MEMBER, source, LIMITS.QUOTA_BYTES),
      db
        .prepare(
          `INSERT INTO entries (context_id, name, value, size, updated_at)
           SELECT ?1, name, value, size, ?3 FROM entries
            WHERE context_id = ?2 AND EXISTS (SELECT 1 FROM contexts WHERE id = ?1)`
        )
        .bind(id, source, now),
    ]);
    if (made.meta.changes !== 1) {
      const n = await db.prepare("SELECT COUNT(*) AS n FROM contexts WHERE member_id = ?1").bind(member).first();
      throw new Fail(409, n.n >= LIMITS.CONTEXTS_PER_MEMBER ? "too_many_contexts" : "quota_exceeded");
    }
    return { context: id, token };
  },

  async "context.pin"(env, b) {
    const db = env.DB;
    const member = memberId(b.member);
    const context = contextId(b.context);
    let pin = b.pin;
    if (pin !== null) {
      if (!PIN_RE.test(str(pin))) throw bad();
    }
    await requireActiveMember(db, member);
    const [r] = await db.batch([
      db.prepare("UPDATE contexts SET pin = ?1 WHERE id = ?2 AND member_id = ?3").bind(pin, context, member),
      db.prepare("DELETE FROM attempts WHERE context_id = ?1").bind(context),
    ]);
    if (r.meta.changes !== 1) throw new Fail(404, "not_found");
    return {};
  },

  async "context.delete"(env, b) {
    const db = env.DB;
    const member = memberId(b.member);
    const context = contextId(b.context);
    await requireActiveMember(db, member);
    if (!(await owns(db, member, context))) throw new Fail(404, "not_found");
    await db.batch([
      db.prepare("DELETE FROM entries WHERE context_id = ?1").bind(context),
      db.prepare("DELETE FROM attempts WHERE context_id = ?1").bind(context),
      db.prepare("DELETE FROM contexts WHERE id = ?1 AND member_id = ?2").bind(context, member),
    ]);
    return {};
  },

  async "entry.set"(env, b, now) {
    const db = env.DB;
    const member = memberId(b.member);
    const context = contextId(b.context);
    const name = entryName(b.name);
    if (name.startsWith(VALUE_MARK)) throw bad(); // the mark is reserved for imported value-only notes
    const value = str(b.value);
    const valueBytes = byteLen(value);
    if (valueBytes > LIMITS.VALUE_MAX_BYTES) throw new Fail(413, "value_too_large");
    const size = byteLen(name) + valueBytes;
    await requireActiveMember(db, member);
    // One atomic statement: checks ownership and the member's total quota, then writes.
    const r = await db
      .prepare(
        `INSERT INTO entries (context_id, name, value, size, updated_at)
         SELECT ?1, ?2, ?3, ?4, ?5
         WHERE EXISTS (SELECT 1 FROM contexts WHERE id = ?1 AND member_id = ?6)
           AND (SELECT COALESCE(SUM(e.size), 0) FROM entries e
                  JOIN contexts c ON c.id = e.context_id
                 WHERE c.member_id = ?6 AND NOT (e.context_id = ?1 AND e.name = ?2)) + ?4 <= ?7
         ON CONFLICT (context_id, name) DO UPDATE
           SET value = excluded.value, size = excluded.size, updated_at = excluded.updated_at`
      )
      .bind(context, name, value, size, now, member, LIMITS.QUOTA_BYTES)
      .run();
    if (r.meta.changes !== 1) {
      throw (await owns(db, member, context)) ? new Fail(409, "quota_exceeded") : new Fail(404, "not_found");
    }
    return {};
  },

  // Turns an uploaded text file into entries of one of the member's contexts. The file arrives as
  // base64 ("data"), is parsed into name/value notes as far as its shape allows, and anything that
  // is not name/value becomes separated values without names (see parse.js). Every byte of it
  // counts toward the member's quota, checked inside the same guarded statements that write it.
  async "context.import"(env, b, now) {
    const db = env.DB;
    const member = memberId(b.member);
    const context = contextId(b.context);
    const data = str(b.data);
    if (data.length > LIMITS.IMPORT_B64_MAX) throw new Fail(413, "file_too_large");
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(data)) throw bad();
    let bytes;
    try {
      bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    } catch {
      throw bad();
    }
    if (bytes.length === 0) throw new Fail(400, "empty_file");
    if (bytes.length > LIMITS.IMPORT_MAX_BYTES) throw new Fail(413, "file_too_large");
    let text;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      throw new Fail(400, "not_text");
    }
    const parsed = parseImport(text);
    if (parsed.error) throw new Fail(parsed.error === "value_too_large" ? 413 : 400, parsed.error);
    await requireActiveMember(db, member);
    // Value-only notes get generated invisible names: unique per import, sortable in file order.
    const batch = now.toString(36) + randomHex(2);
    let plain = 0;
    const rows = parsed.entries.map((e) => {
      const name = e.name === null ? `${VALUE_MARK}${batch}.${String(++plain).padStart(4, "0")}` : e.name;
      return [context, name, e.value, byteLen(name) + byteLen(e.value), now];
    });
    const named = rows.length - plain;
    const total = rows.reduce((sum, r) => sum + r[3], 0);
    // Chunks of 18 keep every statement under D1's 100 bound parameters (5 per row plus the
    // guard's 7); one batch makes the import all-or-nothing. The guard counts the member's other
    // entries plus the whole import. Rows this import already wrote share its updated_at and are
    // excluded; an entry it overwrites is counted twice (old and new), which can only reject at
    // the very margin, never overrun.
    const CHUNK = 18;
    const stmts = [];
    for (let i = 0; i < rows.length; i += CHUNK) {
      const chunk = rows.slice(i, i + CHUNK);
      const values = chunk.map(() => "(?,?,?,?,?)").join(",");
      stmts.push(
        db
          .prepare(
            `INSERT INTO entries (context_id, name, value, size, updated_at)
             SELECT column1, column2, column3, column4, column5 FROM (VALUES ${values})
             WHERE EXISTS (SELECT 1 FROM contexts WHERE id = ? AND member_id = ?)
               AND (SELECT COALESCE(SUM(e.size), 0) FROM entries e JOIN contexts c ON c.id = e.context_id
                    WHERE c.member_id = ? AND NOT (e.context_id = ? AND e.updated_at = ?)) + ? <= ?
             ON CONFLICT (context_id, name) DO UPDATE
               SET value = excluded.value, size = excluded.size, updated_at = excluded.updated_at`
          )
          .bind(...chunk.flat(), context, member, member, context, now, total, LIMITS.QUOTA_BYTES)
      );
    }
    const results = await db.batch(stmts);
    const written = results.reduce((sum, r) => sum + (r.meta.changes || 0), 0);
    if (written !== rows.length) {
      throw (await owns(db, member, context)) ? new Fail(409, "quota_exceeded") : new Fail(404, "not_found");
    }
    return { imported: rows.length, named };
  },

  async "entry.delete"(env, b) {
    const db = env.DB;
    const member = memberId(b.member);
    const context = contextId(b.context);
    const name = entryName(b.name);
    await requireActiveMember(db, member);
    if (!(await owns(db, member, context))) throw new Fail(404, "not_found");
    await db.prepare("DELETE FROM entries WHERE context_id = ?1 AND name = ?2").bind(context, name).run();
    return {};
  },
};

export async function runOp(env, body, now) {
  try {
    if (!body || typeof body !== "object" || Array.isArray(body)) throw bad();
    const op = OPS[Object.hasOwn(OPS, body.op) ? body.op : ""];
    if (!op) throw bad();
    return { status: 200, body: { ok: true, ...(await op(env, body, now)) } };
  } catch (e) {
    if (e instanceof Fail) return { status: e.status, body: { ok: false, error: e.code } };
    console.error("internal error", e && e.message);
    return { status: 500, body: { ok: false, error: "internal" } };
  }
}
