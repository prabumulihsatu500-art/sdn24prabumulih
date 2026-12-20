import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";

test("Beranda dan data dua akun guru", { timeout: 20000 }, async (t) => {
  const probe = createServer().listen(0, "127.0.0.1");
  await once(probe, "listening");
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  const child = spawn(process.execPath, [fileURLToPath(new URL("./preview.mjs", import.meta.url))], {
    env: { ...process.env, PORT: String(port) }, stdio: ["ignore", "pipe", "inherit"]
  });
  t.after(() => child.kill());
  const lines = createInterface({ input: child.stdout });
  for await (const line of lines) {
    if (line.includes("localhost:" + port)) break;
  }
  const base = "http://127.0.0.1:" + port;
  assert.match(await (await fetch(base)).text(), /Buku Kerja Guru/);
  assert.equal((await fetch(base + "/api/me")).status, 401);
  async function register(name) {
    const res = await fetch(base + "/api/register", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email: name + "@example.org", password: crypto.randomUUID() })
    });
    assert.equal(res.status, 201);
    return { cookie: res.headers.get("set-cookie").split(";")[0], "Content-Type": "application/json" };
  }
  const a = await register("guru1");
  const b = await register("guru2");
  const url = base + "/api/planner";
  const data = { kelas: [{ nama: "Kelas contoh" }] };
  const update = () => fetch(url, { method: "PUT", headers: a, body: JSON.stringify({ data, baseRevision: 0 }) });
  assert.equal((await update()).status, 200);
  assert.equal((await update()).status, 409);
  const read = async headers => (await fetch(url, { headers })).json();
  assert.deepEqual((await read(a)).data, data);
  assert.equal((await read(b)).revision, 0);
});
