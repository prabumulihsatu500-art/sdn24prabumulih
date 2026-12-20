import fs from "node:fs";
import path from "node:path";

export function loadSupabaseConfig(dataDir) {
  const envUrl = process.env.SUPABASE_URL;
  const envKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (envUrl && envKey) return { url: String(envUrl).replace(/\/+$/, ""), key: String(envKey) };
  const file = path.join(dataDir, "supabase.json");
  if (fs.existsSync(file)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(file, "utf8"));
      const url = cfg.url || cfg.SUPABASE_URL;
      const key = cfg.serviceKey || cfg.service_key || cfg.SUPABASE_SERVICE_KEY || cfg.SUPABASE_SERVICE_ROLE_KEY;
      if (url && key) return { url: String(url).replace(/\/+$/, ""), key: String(key) };
    } catch (err) {
      console.warn(`Gagal membaca ${file}: ${err.message}`);
    }
  }
  return null;
}

class SqliteStore {
  constructor(dataDir, DatabaseSync) {
    fs.mkdirSync(dataDir, { recursive: true });
    this.mode = "sqlite";
    this.dbPath = path.join(dataDir, "app.db");
    this.db = new DatabaseSync(this.dbPath);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS planners (
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        data TEXT NOT NULL,
        revision INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    `);
    this.db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  }

  async ping() {
    this.db.prepare("SELECT 1").get();
    return true;
  }

  async findUserByEmail(email) {
    return (
      this.db.prepare("SELECT id, name, email, password_hash FROM users WHERE email = ?").get(email) || null
    );
  }

  async findUserById(id) {
    return (
      this.db.prepare("SELECT id, name, email, password_hash FROM users WHERE id = ?").get(id) || null
    );
  }

  async createUser({ name, email, passwordHash }) {
    try {
      const info = this.db
        .prepare("INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)")
        .run(name, email, passwordHash, new Date().toISOString());
      return { id: Number(info.lastInsertRowid), name, email };
    } catch (err) {
      if (/UNIQUE/i.test(err.message)) {
        const e = new Error("Email sudah terdaftar. Silakan masuk.");
        e.code = "DUPLICATE_EMAIL";
        throw e;
      }
      throw err;
    }
  }

  async consumeRecovery(key, id) {
    return this.db.prepare("DELETE FROM sessions WHERE token_hash=? AND user_id=? AND expires_at>?")
      .run(key, id, Date.now()).changes === 1;
  }

  async replacePassword(user, hash) {
    return this.db.prepare("UPDATE users SET password_hash=? WHERE id=? AND password_hash=?")
      .run(hash, user.id, user.password_hash).changes === 1;
  }

  async updatePassword(userId, passwordHash) {
    this.db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(passwordHash, userId);
  }

  async createSession(tokenHash, userId, expiresAt) {
    this.db
      .prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
      .run(tokenHash, userId, expiresAt, new Date().toISOString());
  }

  async getSession(tokenHash) {
    const row = this.db
      .prepare(
        `SELECT s.token_hash, s.expires_at, s.user_id, u.name, u.email
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ?`
      )
      .get(tokenHash);
    if (!row) return null;
    if (row.expires_at < Date.now()) {
      this.db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
      return null;
    }
    return { tokenHash: row.token_hash, user: { id: row.user_id, name: row.name, email: row.email } };
  }

  async deleteSession(tokenHash) {
    this.db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
  }

  async deleteSessionsByUser(userId) {
    this.db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  }

  async cleanupSessions(now) {
    this.db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(now);
  }

  async getPlanner(userId) {
    const row = this.db
      .prepare("SELECT data, revision, updated_at FROM planners WHERE user_id = ?")
      .get(userId);
    if (!row) return null;
    let data = null;
    try {
      data = JSON.parse(row.data);
    } catch {
      data = null;
    }
    return { data, revision: row.revision, updated_at: row.updated_at };
  }

  async savePlanner(userId, data, baseRevision) {
    const text = JSON.stringify(data);
    const current = this.db
      .prepare("SELECT revision, data FROM planners WHERE user_id = ?")
      .get(userId);
    if (current && baseRevision !== current.revision) {
      let currentData = null;
      try {
        currentData = JSON.parse(current.data);
      } catch {
        currentData = null;
      }
      return { status: "conflict", revision: current.revision, data: currentData };
    }
    const revision = (current?.revision || 0) + 1;
    const now = new Date().toISOString();
    if (current) {
      this.db
        .prepare("UPDATE planners SET data = ?, revision = ?, updated_at = ? WHERE user_id = ?")
        .run(text, revision, now, userId);
    } else {
      this.db
        .prepare("INSERT INTO planners (user_id, data, revision, updated_at) VALUES (?, ?, ?, ?)")
        .run(userId, text, revision, now);
    }
    return { status: "ok", revision, updated_at: now };
  }
}

class SupabaseStore {
  constructor({ url, key }) {
    this.mode = "supabase";
    this.url = url;
    this.key = key;
  }

  async request(method, table, { query = "", body, prefer } = {}) {
    const headers = {
      apikey: this.key,
      Authorization: `Bearer ${this.key}`,
      "Content-Type": "application/json",
    };
    if (prefer) headers.Prefer = prefer;
    let res;
    try {
      res = await fetch(`${this.url}/rest/v1/${table}${query}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
      });
    } catch (err) {
      throw new Error(`Tidak dapat terhubung ke Supabase: ${err.message}`);
    }
    const text = await res.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }
    if (!res.ok) {
      const message = data?.message || data?.error_description || data?.hint || `Supabase HTTP ${res.status}`;
      const e = new Error(message);
      e.status = res.status;
      e.body = data;
      throw e;
    }
    return data;
  }

  async ping() {
    await this.request("GET", "users", { query: "?select=id&limit=1" });
    return true;
  }

  async findUserByEmail(email) {
    const rows = await this.request("GET", "users", {
      query: `?select=id,name,email,password_hash&email=eq.${encodeURIComponent(email)}&limit=1`,
    });
    const row = Array.isArray(rows) ? rows[0] : null;
    return row ? { ...row, id: Number(row.id) } : null;
  }

  async findUserById(id) {
    const rows = await this.request("GET", "users", {
      query: `?select=id,name,email,password_hash&id=eq.${encodeURIComponent(id)}&limit=1`,
    });
    const row = Array.isArray(rows) ? rows[0] : null;
    return row ? { ...row, id: Number(row.id) } : null;
  }

  async createUser({ name, email, passwordHash }) {
    try {
      const rows = await this.request("POST", "users", {
        body: { name, email, password_hash: passwordHash },
        prefer: "return=representation",
      });
      const row = Array.isArray(rows) ? rows[0] : null;
      if (!row) throw new Error("Supabase tidak mengembalikan data pengguna.");
      return { id: Number(row.id), name: row.name, email: row.email };
    } catch (err) {
      if (err.status === 409 || /duplicate key|unique/i.test(err.message)) {
        const e = new Error("Email sudah terdaftar. Silakan masuk.");
        e.code = "DUPLICATE_EMAIL";
        throw e;
      }
      throw err;
    }
  }

  async consumeRecovery(key, id) {
    const rows = await this.request("DELETE", "sessions", {
      query: `?select=user_id&token_hash=eq.${encodeURIComponent(key)}&user_id=eq.${id}&expires_at=gt.${Date.now()}`,
      prefer: "return=representation",
    });
    return rows?.length === 1;
  }

  async replacePassword(user, hash) {
    const rows = await this.request("PATCH", "users", {
      query: `?select=id&id=eq.${user.id}&password_hash=eq.${encodeURIComponent(user.password_hash)}`,
      body: { password_hash: hash }, prefer: "return=representation",
    });
    return rows?.length === 1;
  }

  async updatePassword(userId, passwordHash) {
    await this.request("PATCH", "users", {
      query: `?id=eq.${encodeURIComponent(userId)}`,
      body: { password_hash: passwordHash },
    });
  }

  async createSession(tokenHash, userId, expiresAt) {
    await this.request("POST", "sessions", {
      body: { token_hash: tokenHash, user_id: userId, expires_at: expiresAt },
    });
  }

  async getSession(tokenHash) {
    const rows = await this.request("GET", "sessions", {
      query: `?select=token_hash,expires_at,user_id&token_hash=eq.${encodeURIComponent(tokenHash)}&limit=1`,
    });
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) return null;
    if (Number(row.expires_at) < Date.now()) {
      await this.deleteSession(tokenHash);
      return null;
    }
    const user = await this.findUserById(row.user_id);
    if (!user) return null;
    return { tokenHash: row.token_hash, user: { id: user.id, name: user.name, email: user.email } };
  }

  async deleteSession(tokenHash) {
    await this.request("DELETE", "sessions", { query: `?token_hash=eq.${encodeURIComponent(tokenHash)}` });
  }

  async deleteSessionsByUser(userId) {
    await this.request("DELETE", "sessions", { query: `?user_id=eq.${encodeURIComponent(userId)}` });
  }

  async cleanupSessions(now) {
    await this.request("DELETE", "sessions", { query: `?expires_at=lt.${now}` });
  }

  async getPlanner(userId) {
    const rows = await this.request("GET", "planners", {
      query: `?select=data,revision,updated_at&user_id=eq.${encodeURIComponent(userId)}&limit=1`,
    });
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) return null;
    return { data: row.data, revision: Number(row.revision), updated_at: row.updated_at };
  }

  async savePlanner(userId, data, baseRevision) {
    const current = await this.getPlanner(userId);
    if (current && baseRevision !== current.revision) {
      return { status: "conflict", revision: current.revision, data: current.data };
    }
    const now = new Date().toISOString();
    if (!current) {
      try {
        const rows = await this.request("POST", "planners", {
          body: { user_id: userId, data, revision: 1, updated_at: now },
          prefer: "return=representation",
        });
        const row = Array.isArray(rows) ? rows[0] : null;
        return { status: "ok", revision: Number(row?.revision || 1), updated_at: row?.updated_at || now };
      } catch (err) {
        if (err.status === 409) {
          const latest = await this.getPlanner(userId);
          return { status: "conflict", revision: latest?.revision || 1, data: latest?.data ?? null };
        }
        throw err;
      }
    }
    const next = current.revision + 1;
    const rows = await this.request("PATCH", "planners", {
      query: `?user_id=eq.${encodeURIComponent(userId)}&revision=eq.${encodeURIComponent(baseRevision)}`,
      body: { data, revision: next, updated_at: now },
      prefer: "return=representation",
    });
    if (!Array.isArray(rows) || rows.length === 0) {
      const latest = await this.getPlanner(userId);
      return { status: "conflict", revision: latest?.revision || current.revision, data: latest?.data ?? null };
    }
    return { status: "ok", revision: next, updated_at: now };
  }
}

export async function createStore(dataDir) {
  const cfg = loadSupabaseConfig(dataDir);
  if (cfg) {
    const store = new SupabaseStore(cfg);
    try {
      await store.ping();
      console.log(`Database: Supabase (${cfg.url})`);
    } catch (err) {
      console.warn(`Peringatan Supabase: ${err.message}`);
      console.warn("Pastikan URL/service key benar dan tabel dari supabase-schema.sql sudah dibuat.");
    }
    return store;
  }
  const { DatabaseSync } = await import("node:sqlite");
  const store = new SqliteStore(dataDir, DatabaseSync);
  console.log(`Database: SQLite (${store.dbPath})`);
  return store;
}

export { SupabaseStore };
