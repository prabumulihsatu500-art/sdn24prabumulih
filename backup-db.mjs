import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadSupabaseConfig, SupabaseStore } from "./storage.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DATA_DIR || path.join(__dirname, "data");
const backupDir = process.env.BACKUP_DIR || path.join(__dirname, "backups");
const keep = Number(process.env.BACKUP_KEEP) || 14;
const now = new Date();
const p = (n, l = 2) => String(n).padStart(l, "0");
const stamp = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}_${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}`;

function uniqueTarget(prefix, ext) {
  let target = path.join(backupDir, `${prefix}-${stamp}.${ext}`);
  let n = 1;
  while (fs.existsSync(target)) target = path.join(backupDir, `${prefix}-${stamp}-${n++}.${ext}`);
  return target;
}

function copyDirResolved() {
  let copyDir = process.env.BACKUP_COPY_DIR || "";
  if (!copyDir) {
    const candidate = process.env.OneDrive || process.env.OneDriveConsumer || "";
    if (candidate && fs.existsSync(candidate)) copyDir = path.join(candidate, "Backup Buku Kerja Guru");
  }
  if (copyDir && !fs.existsSync(copyDir)) {
    try {
      fs.mkdirSync(copyDir, { recursive: true });
    } catch {}
  }
  return copyDir;
}

function copyOffsite(target, pattern) {
  const copyDir = copyDirResolved();
  if (!copyDir || !fs.existsSync(copyDir)) return;
  try {
    fs.copyFileSync(target, path.join(copyDir, path.basename(target)));
    const copies = fs.readdirSync(copyDir).filter((f) => pattern.test(f)).sort();
    while (copies.length > keep) {
      const oldName = copies.shift();
      fs.unlinkSync(path.join(copyDir, oldName));
    }
  } catch (err) {
    console.error(`Salin ke folder cadangan gagal: ${err.message}`);
  }
}

function writeLog(line) {
  fs.mkdirSync(backupDir, { recursive: true });
  fs.appendFileSync(path.join(backupDir, "backup.log"), line + "\n");
  console.log(line);
}

async function backupSupabase(cfg) {
  const store = new SupabaseStore(cfg);
  await store.ping();
  const users = await store.request("GET", "users", {
    query: "?select=id,name,email,password_hash,created_at&order=id.asc",
  });
  const planners = await store.request("GET", "planners", {
    query: "?select=user_id,data,revision,updated_at&order=user_id.asc",
  });
  fs.mkdirSync(backupDir, { recursive: true });
  const target = uniqueTarget("supabase", "json");
  fs.writeFileSync(
    target,
    JSON.stringify(
      { createdAt: new Date().toISOString(), source: cfg.url, users: users || [], planners: planners || [] },
      null,
      2
    )
  );
  const pattern = /^supabase-.*\.json$/;
  const existing = fs.readdirSync(backupDir).filter((f) => pattern.test(f)).sort();
  let excess = existing.length - keep;
  for (const oldName of existing) {
    if (excess <= 0) break;
    const oldPath = path.join(backupDir, oldName);
    if (oldPath !== target) {
      try {
        fs.unlinkSync(oldPath);
        excess--;
      } catch {}
    }
  }
  copyOffsite(target, pattern);
  writeLog(`${new Date().toISOString()} OK ${path.basename(target)} ${fs.statSync(target).size} bytes (Supabase)`);
}

async function backupSqlite() {
  const dbPath = path.join(dataDir, "app.db");
  if (!fs.existsSync(dbPath)) {
    console.error(`Database tidak ditemukan: ${dbPath}`);
    process.exit(1);
  }
  fs.mkdirSync(backupDir, { recursive: true });
  const target = uniqueTarget("app", "db");
  const targetSql = target.replace(/'/g, "''").replace(/\\/g, "/");

  let lastError = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const db = new DatabaseSync(dbPath);
      db.exec("PRAGMA busy_timeout = 5000");
      db.exec(`VACUUM INTO '${targetSql}'`);
      db.close();
      lastError = null;
      break;
    } catch (err) {
      lastError = err;
      try {
        if (fs.existsSync(target)) fs.rmSync(target, { force: true });
      } catch {}
      await new Promise((r) => setTimeout(r, 1200));
    }
  }
  if (lastError) {
    console.error(`Backup gagal: ${lastError.message}`);
    process.exit(1);
  }

  try {
    const check = new DatabaseSync(target);
    const row = check.prepare("PRAGMA integrity_check").get();
    check.close();
    const result = row ? Object.values(row)[0] : "unknown";
    if (String(result).toLowerCase() !== "ok") {
      console.error(`Integritas backup gagal: ${result}`);
      process.exit(1);
    }
  } catch (err) {
    console.error(`Pemeriksaan integritas gagal: ${err.message}`);
    process.exit(1);
  }

  const pattern = /^app-\d{4}-\d{2}-\d{2}_\d{6}(?:-\d+)?\.db$/;
  const existing = fs.readdirSync(backupDir).filter((f) => pattern.test(f)).sort();
  let excess = existing.length - keep;
  for (const oldName of existing) {
    if (excess <= 0) break;
    const oldPath = path.join(backupDir, oldName);
    if (oldPath !== target) {
      try {
        fs.unlinkSync(oldPath);
        excess--;
      } catch {}
    }
  }
  copyOffsite(target, pattern);
  writeLog(`${new Date().toISOString()} OK ${path.basename(target)} ${fs.statSync(target).size} bytes`);
}

const cfg = loadSupabaseConfig(dataDir);
if (cfg) {
  try {
    await backupSupabase(cfg);
  } catch (err) {
    console.error(`Backup Supabase gagal: ${err.message}`);
    process.exit(1);
  }
} else {
  await backupSqlite();
}
