import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Pisahkan pratinjau dari konfigurasi lokal dan produksi sebelum server dimuat.
for (const key of ["SUPABASE_URL", "SUPABASE_SERVICE_KEY", "SUPABASE_SERVICE_ROLE_KEY",
  "VERCEL", "SCHOOL_ADMIN", "ALLOW_REGISTER"]) delete process.env[key];
process.env.DATA_DIR = mkdtempSync(join(tmpdir(), "bkg-preview-"));
process.env.HOST = "127.0.0.1";
await import("../server.js");
