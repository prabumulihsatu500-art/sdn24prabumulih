import http from "node:http";
import crypto from "node:crypto";
import { readFile, stat as fsStat } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { createStore } from "./storage.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";
const SESSION_DAYS = 30;
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const MAX_PLANNER_BYTES = 1_500_000;

const missingConfig = process.env.VERCEL && (!process.env.SUPABASE_URL ||
  !(process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY));
if (missingConfig) console.error("Vercel membutuhkan SUPABASE_URL dan SUPABASE_SERVICE_KEY.");
const store = missingConfig ? null : await createStore(DATA_DIR);
if (store) setInterval(() => {
  store.cleanupSessions(Date.now()).catch(() => {});
}, 60 * 60 * 1000).unref();

const scrypt = promisify(crypto.scrypt);
const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `s1$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

async function verifyPassword(password, stored) {
  const [version, saltB64, hashB64] = String(stored).split("$");
  if (version !== "s1" || !saltB64 || !hashB64) return false;
  const salt = Buffer.from(saltB64, "base64url");
  const expected = Buffer.from(hashB64, "base64url");
  const actual = await scrypt(password, salt, 64);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function parseCookies(req) {
  const header = req.headers.cookie;
  if (!header) return {};
  const out = {};
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(value);
    } catch {
      out[key] = value;
    }
  }
  return out;
}

async function createSession(req, res, userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  await store.createSession(sha256(token), userId, expiresAt);
  const secure = req.socket?.encrypted || String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim() === "https" || process.env.SECURE_COOKIES === "1";
  const parts = [
    `bkg_session=${token}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    `Max-Age=${SESSION_DAYS * 24 * 60 * 60}`,
  ];
  if (secure) parts.push("Secure");
  res.setHeader("Set-Cookie", parts.join("; "));
}

function clearSessionCookie(res) {
  res.setHeader("Set-Cookie", "bkg_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0");
}

async function readSession(req) {
  const token = parseCookies(req).bkg_session;
  if (!token) return null;
  return store.getSession(sha256(token));
}

function sendJson(res, status, payload) {
  if (res.writableEnded) return;
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
  });
  res.end(body);
}

async function requireUser(req, res) {
  const session = await readSession(req);
  if (!session) {
    sendJson(res, 401, { error: "Sesi berakhir. Silakan masuk kembali." });
    return null;
  }
  return session;
}

async function readJson(req) {
  // Vercel dapat menyediakan isi permintaan yang sudah dibaca.
  if ("body" in req) {
    let body;
    try {
      body = req.body;
    } catch {
      throw Object.assign(new Error("JSON tidak valid"), { code: "BAD_JSON" });
    }
    if (body !== undefined || req.readableEnded) {
      const raw = typeof body === "string" || Buffer.isBuffer(body);
      if (Number(req.headers["content-length"]) > MAX_BODY_BYTES ||
          Buffer.byteLength(raw ? body : JSON.stringify(body ?? null)) > MAX_BODY_BYTES) {
        throw Object.assign(new Error("terlalu besar"), { code: "TOO_LARGE" });
      }
      if (!raw) return body ?? null;
      try {
        return body.length ? JSON.parse(body.toString()) : null;
      } catch {
        throw Object.assign(new Error("JSON tidak valid"), { code: "BAD_JSON" });
      }
    }
  }
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks = [];
    req.on("data", (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        tooLarge = true;
        reject(Object.assign(new Error("terlalu besar"), { code: "TOO_LARGE" }));
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (tooLarge) return;
      if (!chunks.length) return resolve(null);
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(Object.assign(new Error("JSON tidak valid"), { code: "BAD_JSON" }));
      }
    });
    req.on("error", reject);
  });
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const normalizeEmail = (value) => String(value || "").trim().toLowerCase();

const loginAttempts = new Map();
function isThrottled(key) {
  const entry = loginAttempts.get(key);
  if (!entry) return false;
  if (entry.resetAt < Date.now()) {
    loginAttempts.delete(key);
    return false;
  }
  return entry.count >= 12;
}
function noteFailure(key) {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(key, { count: 1, resetAt: now + 10 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}
if (store) setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of loginAttempts) if (entry.resetAt < now) loginAttempts.delete(key);
}, 10 * 60 * 1000).unref();

async function handleRegister(req, res) {
  if (process.env.ALLOW_REGISTER === "0") {
    return sendJson(res, 403, { error: "Pendaftaran akun baru sedang ditutup." });
  }
  const body = (await readJson(req)) || {};
  const name = String(body.name || "").trim();
  const email = normalizeEmail(body.email);
  const password = String(body.password || "");

  if (name.length < 1 || name.length > 80) {
    return sendJson(res, 400, { error: "Nama harus 1 sampai 80 karakter." });
  }
  if (!emailPattern.test(email) || email.length > 254) {
    return sendJson(res, 400, { error: "Alamat email tidak valid." });
  }
  if (password.length < 8 || password.length > 200) {
    return sendJson(res, 400, { error: "Kata sandi minimal 8 karakter." });
  }

  const existing = await store.findUserByEmail(email);
  if (existing) return sendJson(res, 409, { error: "Email sudah terdaftar. Silakan masuk." });

  const passwordHash = await hashPassword(password);
  let created;
  try {
    created = await store.createUser({ name, email, passwordHash });
  } catch (err) {
    if (err.code === "DUPLICATE_EMAIL") {
      return sendJson(res, 409, { error: "Email sudah terdaftar. Silakan masuk." });
    }
    throw err;
  }

  await createSession(req, res, created.id);
  return sendJson(res, 201, { user: { id: created.id, name: created.name, email: created.email } });
}

async function handleLogin(req, res) {
  const body = (await readJson(req)) || {};
  const email = normalizeEmail(body.email);
  const password = String(body.password || "");
  const loginEmail = email === "admin" ? "admin@sd24prabumulih.invalid" : email;
  const key = `${req.socket?.remoteAddress || "local"}:${loginEmail}`;

  if (isThrottled(key)) {
    return sendJson(res, 429, { error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." });
  }
  if (!email || !password) {
    return sendJson(res, 400, { error: "Isi email dan kata sandi." });
  }

  const user = await store.findUserByEmail(loginEmail);
  const valid = user ? await verifyPassword(password, user.password_hash) : false;
  if (!valid) {
    noteFailure(key);
    return sendJson(res, 401, { error: "Email atau kata sandi salah." });
  }

  loginAttempts.delete(key);
  await createSession(req, res, user.id);
  return sendJson(res, 200, { user: { id: user.id, name: user.name, email: user.email, admin: isAdmin(user) } });
}

async function handleLogout(req, res) {
  const token = parseCookies(req).bkg_session;
  if (token) await store.deleteSession(sha256(token));
  clearSessionCookie(res);
  sendJson(res, 200, { ok: true });
}

async function handleMe(req, res) {
  const session = await readSession(req);
  if (!session) return sendJson(res, 401, { error: "Belum masuk." });
  return sendJson(res, 200, { user: { ...session.user, admin: isAdmin(session.user) } });
}

function isAdmin(user) {
  return !!user && process.env.SCHOOL_ADMIN === sha256(user.id + ":" + user.email);
}

function recoveryKey(user, code) {
  return "reset:" + sha256(JSON.stringify([user.id, user.password_hash, code]));
}

async function handleRecovery(req, res, body) {
  const email = normalizeEmail(body.email);
  if (!emailPattern.test(email) || email.length > 254)
    return sendJson(res, 400, { error: "Periksa email guru." });
  if (body.action === "issue") {
    const session = await requireUser(req, res);
    if (!session) return;
    if (!isAdmin(session.user)) return sendJson(res, 403, { error: "Khusus administrator." });
    const admin = await store.findUserById(session.user.id);
    if (!await verifyPassword(String(body.current || ""), admin.password_hash))
      return sendJson(res, 403, { error: "Sandi administrator salah." });
    const teacher = await store.findUserByEmail(email);
    if (!teacher || isAdmin(teacher))
      return sendJson(res, 400, { error: "Gunakan email akun guru yang terdaftar." });
    const code = crypto.randomBytes(16).toString("hex");
    await store.createSession(recoveryKey(teacher, code), teacher.id, Date.now() + 900000);
    return sendJson(res, 200, { code });
  }
  const code = String(body.code || "").trim().toLowerCase();
  const next = String(body.next || "");
  if (next.length < 8 || next.length > 200)
    return sendJson(res, 400, { error: "Gunakan 8 sampai 200 karakter." });
  const invalid = () => sendJson(res, 400, { error: "Periksa email dan kode atau minta kode baru." });
  if (!/^[a-f0-9]{32}$/.test(code)) return invalid();
  const user = await store.findUserByEmail(email);
  if (!user || isAdmin(user)) return invalid();
  const key = recoveryKey(user, code);
  if (!await store.consumeRecovery(key, user.id)) return invalid();
  const passwordHash = await hashPassword(next);
  if (!await store.replacePassword(user, passwordHash)) return invalid();
  await store.deleteSessionsByUser(user.id);
  return sendJson(res, 200, { ok: true });
}

async function handlePassword(req, res) {
  const body = (await readJson(req)) || {};
  if (body.action === "issue" || body.action === "reset") return handleRecovery(req, res, body);
  const session = await requireUser(req, res);
  if (!session) return;
  const current = String(body.current || "");
  const next = String(body.next || "");
  if (next.length < 8 || next.length > 200) {
    return sendJson(res, 400, { error: "Kata sandi baru minimal 8 karakter." });
  }
  const user = await store.findUserById(session.user.id);
  const valid = user ? await verifyPassword(current, user.password_hash) : false;
  if (!valid) return sendJson(res, 400, { error: "Kata sandi saat ini salah." });

  const passwordHash = await hashPassword(next);
  await store.updatePassword(session.user.id, passwordHash);
  await store.deleteSessionsByUser(session.user.id);
  await createSession(req, res, session.user.id);
  return sendJson(res, 200, { ok: true });
}

async function handleGetPlanner(req, res) {
  const session = await requireUser(req, res);
  if (!session) return;
  const row = await store.getPlanner(session.user.id);
  if (!row) return sendJson(res, 200, { data: null, revision: 0, updated_at: null });
  return sendJson(res, 200, { data: row.data, revision: row.revision, updated_at: row.updated_at });
}

async function handlePutPlanner(req, res) {
  const session = await requireUser(req, res);
  if (!session) return;
  const body = (await readJson(req)) || {};
  const data = body.data;
  const baseRevision = Number(body.baseRevision);
  if (!data || typeof data !== "object" || Array.isArray(data) || !Array.isArray(data.kelas)) {
    return sendJson(res, 400, { error: "Format data tidak valid." });
  }
  if (!Number.isInteger(baseRevision) || baseRevision < 0) {
    return sendJson(res, 400, { error: "Revisi data tidak valid." });
  }

  let text;
  try {
    text = JSON.stringify(data);
  } catch {
    return sendJson(res, 400, { error: "Data tidak bisa disimpan." });
  }
  if (Buffer.byteLength(text, "utf8") > MAX_PLANNER_BYTES) {
    return sendJson(res, 413, { error: "Data terlalu besar untuk disimpan." });
  }

  const result = await store.savePlanner(session.user.id, data, baseRevision);
  if (result.status === "conflict") {
    return sendJson(res, 409, {
      error: "Data di akun sudah berubah dari perangkat lain.",
      revision: result.revision,
      data: result.data ?? null,
    });
  }
  return sendJson(res, 200, { revision: result.revision, updated_at: result.updated_at });
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};

async function serveStatic(req, res, pathname) {
  let rel = pathname;
  if (rel === "/" || rel === "") rel = "/index.html";
  const filePath = path.resolve(PUBLIC_DIR, "." + rel);
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Akses ditolak.");
  }
  try {
    const info = await fsStat(filePath);
    if (!info.isFile()) throw new Error("not a file");
    const data = await readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Content-Length": data.length,
      "Cache-Control": process.env.NODE_ENV === "production" ? "public, max-age=3600" : "no-cache",
    });
    return res.end(req.method === "HEAD" ? undefined : data);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Halaman tidak ditemukan.");
  }
}

export async function handleRequest(req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
  );

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url || "/", "http://localhost").pathname);
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Permintaan tidak valid.");
  }

  const proto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
  const hostHeader = String(req.headers.host || "");
  const localHost = /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(hostHeader);
  if (proto === "http" && hostHeader && !localHost) {
    res.writeHead(301, { Location: `https://${hostHeader}${req.url || "/"}` });
    return res.end();
  }
  if (proto === "https") res.setHeader("Strict-Transport-Security", "max-age=31536000");

  try {
    if (pathname.startsWith("/api/")) {
      if (!store) return sendJson(res, 503, { error: "Database belum dikonfigurasi." });
      const method = req.method || "GET";
      if (pathname === "/api/register" && method === "POST") return await handleRegister(req, res);
      if (pathname === "/api/login" && method === "POST") return await handleLogin(req, res);
      if (pathname === "/api/logout" && method === "POST") return await handleLogout(req, res);
      if (pathname === "/api/me" && method === "GET") return await handleMe(req, res);
      if (pathname === "/api/password" && method === "POST") return await handlePassword(req, res);
      if (pathname === "/api/planner" && method === "GET") return await handleGetPlanner(req, res);
      if (pathname === "/api/planner" && method === "PUT") return await handlePutPlanner(req, res);
      return sendJson(res, 404, { error: "Tidak ditemukan." });
    }

    if (req.method === "GET" || req.method === "HEAD") return await serveStatic(req, res, pathname);
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET, HEAD" });
    return res.end("Metode tidak diizinkan.");
  } catch (err) {
    if (err?.code === "BAD_JSON") return sendJson(res, 400, { error: "Format data tidak valid." });
    if (err?.code === "TOO_LARGE") return sendJson(res, 413, { error: "Data yang dikirim terlalu besar." });
    console.error(err);
    if (!res.headersSent) return sendJson(res, 500, { error: "Terjadi kesalahan di server." });
    return res.end();
  }
}

const server = http.createServer(handleRequest);

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} sudah dipakai. Jalankan dengan port lain, misalnya PORT=3001.`);
  } else {
    console.error(err);
  }
  process.exit(1);
});

if (!process.env.VERCEL) {
  server.listen(PORT, HOST, () => {
    console.log(`Buku Kerja Guru berjalan di http://localhost:${PORT}`);
    if (store.mode === "supabase") console.log(`Data tersimpan di Supabase (${store.url})`);
    else console.log(`Data tersimpan di ${path.join(DATA_DIR, "app.db")}`);
  });
}
export default handleRequest;
