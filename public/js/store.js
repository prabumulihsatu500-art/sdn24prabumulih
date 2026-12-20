import { api } from "./api.js";
import { S, setState, SESSION, kosong, baca, adaIsi, render } from "./state.js";
import { toast, dialogPilih } from "./ui.js";

let revision = 0;
let dirty = false;
let changeSeq = 0;
let timer = null;
let retryTimer = null;
let saving = false;
let again = false;
let loadFailed = false;
let lastStatus = "tersimpan";
let onUnauthorized = () => {};

export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

const cacheKey = (userId) => `bkg_cache_${userId || "anon"}`;

function readCache() {
  if (!SESSION.user) return null;
  try {
    const raw = localStorage.getItem(cacheKey(SESSION.user.id));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return parsed;
  } catch {}
  return null;
}

function writeCache() {
  if (!SESSION.user) return;
  try {
    localStorage.setItem(
      cacheKey(SESSION.user.id),
      JSON.stringify({ data: S, revision, pending: dirty, savedAt: Date.now() })
    );
  } catch {}
}

export function clearCache() {
  if (!SESSION.user) return;
  try {
    localStorage.removeItem(cacheKey(SESSION.user.id));
  } catch {}
}

export function setStatus(status) {
  lastStatus = status;
  updateStatusUI();
}

export function updateStatusUI() {
  const els = document.querySelectorAll("[data-sync-status]");
  if (!els.length) return;
  const map = {
    tersimpan: ["Tersimpan", false],
    menyimpan: ["Menyimpan…", false],
    gagal: ["Belum tersimpan · Coba lagi", true],
    offline: ["Offline · Coba lagi", true],
  };
  const [text, clickable] = map[lastStatus] || map.tersimpan;
  els.forEach((el) => {
    el.classList.remove("sync-tersimpan", "sync-menyimpan", "sync-gagal", "sync-offline");
    el.classList.add(`sync-${lastStatus}`);
    el.textContent = text;
    el.disabled = !clickable;
    el.title = clickable ? "Muat ulang atau coba simpan lagi" : "";
  });
}

export function mulaiSesi(user) {
  SESSION.user = user;
  revision = 0;
  dirty = false;
  changeSeq = 0;
  loadFailed = false;
  lastStatus = "tersimpan";
  clearTimeout(timer);
  clearTimeout(retryTimer);
  saving = false;
  again = false;
}

export function akhiriSesi() {
  clearCache();
  clearTimeout(timer);
  clearTimeout(retryTimer);
  dirty = false;
  saving = false;
  again = false;
  revision = 0;
  SESSION.user = null;
}

export function simpan() {
  if (!SESSION.user) return;
  dirty = true;
  changeSeq++;
  writeCache();
  setStatus("menyimpan");
  clearTimeout(timer);
  timer = setTimeout(kirim, 800);
}

export async function kirim() {
  clearTimeout(timer);
  clearTimeout(retryTimer);
  if (!SESSION.user || !dirty) return;
  if (saving) {
    again = true;
    return;
  }
  saving = true;
  setStatus("menyimpan");
  const seq = changeSeq;
  try {
    const res = await api.savePlanner(S, revision);
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    if (res.status === 409) {
      const choice = await dialogPilih({
        title: "Data berubah di perangkat lain",
        html: '<p class="dlg-text">Data di akun ini sudah diperbarui dari perangkat lain. Pilih data yang ingin dipakai.</p>',
        actions: [
          { label: "Pakai data akun", value: "server", kind: "ghost" },
          { label: "Simpan data perangkat ini", value: "local", kind: "primary" },
        ],
      });
      if (choice === "server") {
        const serverData = baca(res.body?.data);
        if (serverData) {
          setState(serverData);
          revision = res.body.revision || 0;
          dirty = false;
          writeCache();
          setStatus("tersimpan");
          render();
          toast("Data akun dimuat");
        } else {
          setStatus("gagal");
        }
      } else if (choice === "local") {
        revision = res.body?.revision || 0;
        dirty = true;
        again = true;
      } else {
        setStatus("gagal");
      }
      return;
    }
    if (!res.ok) throw new Error(res.body?.error || "Gagal menyimpan data.");
    revision = res.body.revision;
    if (changeSeq === seq) dirty = false;
    writeCache();
    setStatus(dirty ? "menyimpan" : "tersimpan");
  } catch {
    setStatus(navigator.onLine === false ? "offline" : "gagal");
    retryTimer = setTimeout(() => {
      if (dirty) kirim();
    }, 20000);
  } finally {
    saving = false;
    if (again || (dirty && changeSeq !== seq)) {
      again = false;
      kirim();
    }
  }
}

export async function muatData() {
  if (!SESSION.user) return;
  const cache = readCache();
  const cachedData = cache?.data ? baca(cache.data) : null;
  if (cachedData) {
    setState(cachedData);
    revision = Number(cache.revision) || 0;
    dirty = !!cache.pending;
  }

  try {
    const res = await api.getPlanner();
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    if (!res.ok) throw new Error(res.body?.error || "Gagal memuat data.");
    const body = res.body;
    const serverData = body.data ? baca(body.data) : null;
    loadFailed = false;

    if (serverData) {
      if (cache?.pending && cachedData && adaIsi(cachedData)) {
        const choice = await dialogPilih({
          title: "Ada perubahan yang belum tersimpan",
          html: '<p class="dlg-text">Perubahan di perangkat ini belum terkirim ke akun. Data di akun juga sudah ada. Pilih data yang ingin dipakai.</p>',
          actions: [
            { label: "Pakai data akun", value: "server", kind: "ghost" },
            { label: "Simpan data perangkat ini", value: "local", kind: "primary" },
          ],
        });
        if (choice === "local") {
          setState(cachedData);
          revision = body.revision || 0;
          dirty = true;
          changeSeq++;
          writeCache();
          setStatus("menyimpan");
          await kirim();
        } else if (choice === "server") {
          setState(serverData);
          revision = body.revision || 0;
          dirty = false;
          writeCache();
          setStatus("tersimpan");
        } else {
          revision = body.revision || 0;
          setStatus("gagal");
        }
      } else {
        setState(serverData);
        revision = body.revision || 0;
        dirty = false;
        writeCache();
        setStatus("tersimpan");
      }
      return;
    }

    revision = 0;
    if (cachedData && adaIsi(cachedData)) {
      setState(cachedData);
      if (!S.profil.nama) S.profil.nama = SESSION.user.name;
      dirty = true;
      changeSeq++;
      writeCache();
      setStatus("menyimpan");
      await kirim();
    } else {
      const fresh = kosong();
      fresh.profil.nama = SESSION.user.name;
      setState(fresh);
      dirty = false;
      writeCache();
      setStatus("tersimpan");
    }
  } catch {
    if (cachedData) {
      setState(cachedData);
      revision = Number(cache.revision) || 0;
      dirty = !!cache.pending;
      writeCache();
    } else {
      const fresh = kosong();
      fresh.profil.nama = SESSION.user.name;
      setState(fresh);
      dirty = false;
    }
    loadFailed = true;
    setStatus("offline");
  }
}

export async function cobaSimpan() {
  if (!SESSION.user) return;
  if (dirty) {
    await kirim();
  } else if (loadFailed || lastStatus === "offline" || lastStatus === "gagal") {
    await muatData();
    render();
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    if (!SESSION.user) return;
    if (dirty) {
      kirim();
    } else if (loadFailed || lastStatus === "offline") {
      muatData().then(render);
    }
  });
  window.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && dirty) kirim();
  });
}
