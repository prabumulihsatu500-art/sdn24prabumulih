import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadSupabaseConfig, SupabaseStore } from "./storage.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DATA_DIR || path.join(__dirname, "data");
const sqlitePath = path.join(dataDir, "app.db");

const cfg = loadSupabaseConfig(dataDir);
if (!cfg) {
  console.error("Konfigurasi Supabase belum ada.");
  console.error("Buat file data/supabase.json berisi { \"url\": \"https://...supabase.co\", \"serviceKey\": \"...\" },");
  console.error("atau set env SUPABASE_URL dan SUPABASE_SERVICE_KEY.");
  process.exit(1);
}
if (!fs.existsSync(sqlitePath)) {
  console.error(`Database SQLite tidak ditemukan: ${sqlitePath}`);
  process.exit(1);
}

const store = new SupabaseStore(cfg);
try {
  await store.ping();
} catch (err) {
  console.error(`Tidak bisa terhubung ke Supabase: ${err.message}`);
  console.error("Pastikan URL/service key benar dan tabel dari supabase-schema.sql sudah dijalankan.");
  process.exit(1);
}

const sqlite = new DatabaseSync(sqlitePath);
const users = sqlite.prepare("SELECT id, name, email, password_hash FROM users ORDER BY id").all();
const planners = sqlite.prepare("SELECT user_id, data FROM planners").all();
sqlite.close();

const userMap = new Map();
let createdUsers = 0;
let existingUsers = 0;

for (const u of users) {
  const existing = await store.findUserByEmail(u.email);
  if (existing) {
    userMap.set(u.id, existing.id);
    existingUsers++;
    console.log(`User sudah ada: ${u.email} (ID lama ${u.id} -> Supabase ${existing.id})`);
    continue;
  }
  try {
    const created = await store.createUser({ name: u.name, email: u.email, passwordHash: u.password_hash });
    userMap.set(u.id, created.id);
    createdUsers++;
    console.log(`User dibuat: ${u.email} (ID lama ${u.id} -> Supabase ${created.id})`);
  } catch (err) {
    console.error(`Gagal membuat user ${u.email}: ${err.message}`);
    process.exit(1);
  }
}

let migratedPlanners = 0;
let skippedPlanners = 0;
for (const p of planners) {
  const newId = userMap.get(p.user_id);
  if (!newId) {
    console.warn(`Planner user lama ${p.user_id} dilewati (user tidak ditemukan).`);
    continue;
  }
  let data;
  try {
    data = JSON.parse(p.data);
  } catch {
    console.warn(`Data planner user lama ${p.user_id} tidak valid, dilewati.`);
    continue;
  }
  const existing = await store.getPlanner(newId);
  if (existing) {
    skippedPlanners++;
    continue;
  }
  try {
    await store.request("POST", "planners", {
      body: { user_id: newId, data, revision: 1, updated_at: new Date().toISOString() },
      prefer: "return=representation",
    });
    migratedPlanners++;
  } catch (err) {
    console.error(`Gagal memindahkan planner user lama ${p.user_id}: ${err.message}`);
    process.exit(1);
  }
}

console.log("");
console.log(`Selesai. User baru: ${createdUsers}, user sudah ada: ${existingUsers}, planner dipindah: ${migratedPlanners}, planner dilewati: ${skippedPlanners}.`);
console.log("Sesi lama tidak dipindahkan; semua pengguna cukup masuk (login) ulang.");
console.log("Restart server (stop lalu jalankan start-web.ps1) agar memakai Supabase.");
