import {
  S,
  UI,
  SESSION,
  PAGES,
  ACTIONS,
  CHANGES,
  setRender,
  setState,
  kosong,
  inisial,
  esc,
  kelasNama,
} from "./state.js";
import { api } from "./api.js";
import { ic, icFill, mascotMark } from "./ui.js";
import {
  mulaiSesi,
  akhiriSesi,
  muatData,
  updateStatusUI,
  cobaSimpan,
  setUnauthorizedHandler,
} from "./store.js";

import "./pages-home.js";
import "./pages-kelas.js";
import "./pages-ajar.js";
import "./pages-siswa.js";
import "./pages-sekolah.js";
import "./pages-pengaturan.js";

const NAV = [
  [
    "Hari ini",
    [
      ["beranda", "Beranda"],
      ["jadwal", "Jadwal"],
      ["kalender", "Kalender"],
      ["tugas", "Tugas"],
    ],
  ],
  [
    "Kelas saya",
    [
      ["kelas", "Kelas"],
      ["siswa", "Siswa"],
      ["presensi", "Presensi"],
      ["nilai", "Nilai"],
      ["leger", "Leger"],
      ["penugasan", "Penugasan"],
      ["denah", "Denah kursi"],
    ],
  ],
  [
    "Perangkat ajar",
    [
      ["modul", "Modul ajar"],
      ["peta", "Peta kurikulum"],
      ["jurnal", "Jurnal mengajar"],
    ],
  ],
  [
    "Pendampingan siswa",
    [
      ["perilaku", "Perilaku dan karakter"],
      ["bantuan", "Pendampingan"],
      ["ultah", "Ulang tahun"],
    ],
  ],
  [
    "Wali murid dan sekolah",
    [
      ["wali", "Komunikasi wali"],
      ["perlengkapan", "Perlengkapan"],
      ["daftar", "Daftar periksa"],
    ],
  ],
  [
    "Lainnya",
    [
      ["toolkit", "Kotak alat guru"],
      ["laporan", "Laporan"],
      ["catatan", "Catatan"],
      ["pengaturan", "Pengaturan"],
    ],
  ],
];

const TITLES = Object.fromEntries(NAV.flatMap(([, items]) => items));
const GROUP_OF = {};
NAV.forEach(([, items], gi) => items.forEach(([id]) => (GROUP_OF[id] = gi)));

const GROUP_THEMES = [
  { accent: "#0369a1", hover: "#025985", soft: "#dceffb", ink: "#075985" },
  { accent: "#2563eb", hover: "#1d4ed8", soft: "#dfe9fd", ink: "#1e40af" },
  { accent: "#097292", hover: "#075e78", soft: "#d7edf5", ink: "#075a76" },
  { accent: "#4f46e5", hover: "#4338ca", soft: "#e3e3fd", ink: "#3730a3" },
  { accent: "#2a6f97", hover: "#225c7e", soft: "#ddecf5", ink: "#1f4e6b" },
  { accent: "#0f5e9c", hover: "#0c4b7e", soft: "#dae9f7", ink: "#0d4a7c" },
];

function pageFromHash() {
  const p = (location.hash || "#beranda").slice(1);
  return PAGES[p] ? p : "beranda";
}

function displayName() {
  return SESSION.user ? SESSION.user.name || "Guru" : "Guru";
}

function namaProfil() {
  return (S.profil && S.profil.nama) || displayName();
}

function sidebarHtml() {
  const nama = namaProfil();
  const sekolah = S.profil.sekolah || "Ruang kerja guru";
  return `<div class="brand">
      <a class="logo" href="#beranda" aria-label="Buku Kerja Guru, ke Beranda">
        <span class="logo-mascot">${mascotMark()}</span>
        <span class="logo-text"><b>Buku Kerja Guru</b><small>${esc(sekolah)}</small></span>
      </a>
    </div>
    <nav aria-label="Menu utama">${NAV.map(
      ([group, items], gi) =>
        `<div class="nav-group g${gi}"><div class="nav-label">${group}</div>${items
          .map(
            ([id, label]) =>
              `<a href="#${id}" class="nav-link" data-page="${id}">${ic(id)}<span>${label}</span></a>`
          )
          .join("")}</div>`
    ).join("")}</nav>
    <div class="side-foot">
      <a class="side-promo" href="#toolkit">
        <span class="promo-icon">${ic("toolkit")}</span>
        <b>Kotak alat guru</b>
        <span>Timer, siswa acak, pembagi kelompok</span>
        <em>Buka ${ic("lanjut")}</em>
      </a>
      <button class="sync" type="button" data-act="cobaSimpan" data-sync-status aria-live="polite"></button>
      <div class="account">
        <span class="avatar" aria-hidden="true">${esc(inisial(nama))}</span>
        <div class="account-info"><b class="account-name">${esc(nama)}</b><small class="account-sub">${esc(sekolah)}</small></div>
        <a class="icon-btn account-gear" href="#pengaturan" aria-label="Pengaturan" title="Pengaturan">${ic("gear")}</a>
      </div>
    </div>`;
}

function topbarHtml() {
  return `<button type="button" class="icon-btn menu-btn" data-act="bukaMenu" aria-label="Buka menu" aria-controls="side">${ic(
    "menu"
  )}</button>
    <a class="topbar-logo" href="#beranda" aria-label="Buku Kerja Guru"><span class="logo-mascot">${mascotMark()}</span><b>Buku Kerja Guru</b></a>
    <div class="search-box">
      <span class="search-ic">${ic("cari")}</span>
      <input id="global-search" class="search-input" type="search" placeholder="Cari menu, siswa, atau kelas..." autocomplete="off" aria-label="Cari menu, siswa, atau kelas">
      <div id="search-results" class="search-results" hidden></div>
    </div>
    <div class="top-pills">
      <a class="top-pill pill-flame" href="#tugas" title="Tugas menunggu" aria-label="Tugas menunggu"><span class="pill-ic">${icFill(
        "api"
      )}</span><b data-top="tugas">0</b></a>
      <a class="top-pill pill-gem" href="#jurnal" title="Jurnal bulan ini" aria-label="Jurnal bulan ini"><span class="pill-ic">${icFill(
        "permata"
      )}</span><b data-top="jurnal">0</b></a>
    </div>`;
}

function updateAccountSummary() {
  const nameEl = document.querySelector(".account-name");
  const avatarEl = document.querySelector(".avatar");
  const schoolLabels = document.querySelectorAll(".account-sub, #side .logo-text small");
  const nama = namaProfil();
  if (nameEl) nameEl.textContent = nama;
  if (avatarEl) avatarEl.textContent = inisial(nama);
  for (const label of schoolLabels) label.textContent = S.profil.sekolah || "Ruang kerja guru";
}

function updateTopbar() {
  const d = new Date();
  const bln = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const tunda = S.tugas.filter((t) => !t.selesai).length;
  const jurnal = S.jurnal.filter((j) => String(j.tanggal).startsWith(bln)).length;
  const a = document.querySelector('[data-top="tugas"]');
  const b = document.querySelector('[data-top="jurnal"]');
  if (a) a.textContent = tunda;
  if (b) b.textContent = jurnal;
}

function closeSearch(clear = false) {
  const box = document.getElementById("search-results");
  const input = document.getElementById("global-search");
  if (box) {
    box.hidden = true;
    box.innerHTML = "";
  }
  if (clear && input) input.value = "";
}

function searchHtml(raw) {
  const q = String(raw || "").trim().toLowerCase();
  if (!q) return "";
  const menu = [];
  NAV.forEach(([group, items]) =>
    items.forEach(([id, label]) => {
      if (label.toLowerCase().includes(q) || group.toLowerCase().includes(q)) menu.push({ id, label, group });
    })
  );
  const kelas = S.kelas.filter((k) => `${k.nama} ${k.daftarMapel?.join(" ") || k.mapel || ""}`.toLowerCase().includes(q)).slice(0, 4);
  const siswa = S.siswa
    .filter((s) => `${s.nama} ${s.nisn || ""} ${kelasNama(s.kelasId)}`.toLowerCase().includes(q))
    .slice(0, 5);
  let html = "";
  if (menu.length) {
    html += `<div class="search-section"><span class="search-title">Menu</span>${menu
      .slice(0, 5)
      .map(
        (m) =>
          `<button type="button" class="search-item" data-act="bukaHasil" data-kind="menu" data-id="${m.id}"><span class="search-badge">${ic(
            m.id
          )}</span><span class="search-text"><b>${esc(m.label)}</b><small>${esc(m.group)}</small></span></button>`
      )
      .join("")}</div>`;
  }
  if (kelas.length) {
    html += `<div class="search-section"><span class="search-title">Kelas</span>${kelas
      .map(
        (k) =>
          `<button type="button" class="search-item" data-act="bukaHasil" data-kind="kelas" data-id="${
            k.id
          }"><span class="search-badge">${ic("kelas")}</span><span class="search-text"><b>${esc(
            k.nama
          )}</b><small>${esc(k.daftarMapel?.join(", ") || k.mapel || "Kelas")}</small></span></button>`
      )
      .join("")}</div>`;
  }
  if (siswa.length) {
    html += `<div class="search-section"><span class="search-title">Siswa</span>${siswa
      .map(
        (s) =>
          `<button type="button" class="search-item" data-act="bukaHasil" data-kind="siswa" data-id="${
            s.id
          }"><span class="search-badge">${ic("siswa")}</span><span class="search-text"><b>${esc(
            s.nama
          )}</b><small>${esc(kelasNama(s.kelasId))}</small></span></button>`
      )
      .join("")}</div>`;
  }
  if (!html) html = `<div class="search-empty">Tidak ada hasil untuk “${esc(raw.trim())}”.</div>`;
  return html;
}

function bindSearch() {
  const input = document.getElementById("global-search");
  const box = document.getElementById("search-results");
  if (!input || !box) return;
  input.addEventListener("input", () => {
    const html = searchHtml(input.value);
    if (!html) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    box.innerHTML = html;
    box.hidden = false;
  });
  input.addEventListener("focus", () => {
    if (input.value.trim()) input.dispatchEvent(new Event("input"));
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeSearch();
      input.blur();
    }
    if (e.key === "Enter") {
      const first = box.querySelector("[data-act]");
      if (first) {
        e.preventDefault();
        first.click();
      }
    }
  });
}

function animateCounters() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const format = new Intl.NumberFormat("id-ID");
  document.querySelectorAll("[data-count]").forEach((el) => {
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target) || target <= 0) return;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 520);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = format.format(Math.round(target * eased));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

function animateRings() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      document.querySelectorAll("[data-ring]").forEach((el) => {
        el.style.strokeDashoffset = el.dataset.ring;
      });
    })
  );
}

function renderApp() {
  const page = pageFromHash();
  const main = document.getElementById("main");
  if (!main) return;
  const same = UI.lastPage === page;
  const y = window.scrollY;
  const gi = GROUP_OF[page] ?? 0;
  UI.entering = !same;
  let html;
  try {
    html = (PAGES[page] || PAGES.beranda)();
  } catch (err) {
    console.error(err);
    html = '<div class="panel"><h2>Halaman belum bisa ditampilkan</h2><p class="muted">Muat ulang halaman untuk mencoba lagi.</p></div>';
  }
  main.innerHTML = `<div class="page g${gi}${same ? "" : " page-enter"}">${html}</div>`;
  const dlg = document.getElementById("dlg");
  if (dlg) {
    const theme = GROUP_THEMES[gi] || GROUP_THEMES[0];
    dlg.style.setProperty("--accent", theme.accent);
    dlg.style.setProperty("--accent-hover", theme.hover);
    dlg.style.setProperty("--accent-soft", theme.soft);
    dlg.style.setProperty("--accent-ink", theme.ink);
    dlg.style.setProperty("--accent-wash", theme.soft);
  }
  if (!same) {
    animateCounters();
    animateRings();
  }
  document.querySelectorAll("#side .nav-link").forEach((a) => {
    const on = a.dataset.page === page;
    a.classList.toggle("on", on);
    if (on) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  document.body.classList.remove("nav-open");
  document.title = `${TITLES[page] || "Beranda"} · Buku Kerja Guru`;
  updateAccountSummary();
  updateTopbar();
  closeSearch(false);
  if (same) window.scrollTo(0, y);
  else window.scrollTo(0, 0);
  UI.lastPage = page;
  updateStatusUI();
}

/* ---------- Autentikasi ---------- */

const authView = document.getElementById("auth-view");
const appView = document.getElementById("app-view");
const authForm = document.getElementById("auth-form");
const authError = document.getElementById("auth-error");
const authSubmit = document.getElementById("auth-submit");
const authNameField = document.getElementById("auth-name-field");
const authName = document.getElementById("auth-name");
const authEmail = document.getElementById("auth-email");
const authPassword = document.getElementById("auth-password");
const authTabs = Array.from(document.querySelectorAll(".auth-tab"));
const forgot = document.getElementById("forgot");
const resetCode = document.getElementById("reset-code");
const resetConfirm = document.getElementById("reset-confirm");
const resetSuccess = document.getElementById("reset-success");
forgot.onclick = () => {
  if (!authBusy) setAuthMode(authMode === "reset" ? "masuk" : "reset");
};
let authMode = "masuk";
let authBusy = false;

function setAuthMode(mode) {
  const reset = mode === "reset";
  authMode = mode;
  resetSuccess.hidden = true;
  resetCode.value = resetConfirm.value = authPassword.value = "";
  document.getElementById("recovery-fields").hidden = !reset;
  forgot.hidden = mode === "daftar";
  forgot.textContent = reset ? "Kembali ke Masuk" : "Lupa kata sandi?";
  document.querySelector('label[for="auth-password"]').textContent = reset ? "Kata sandi baru" : "Kata sandi";
  authTabs.forEach((tab) => {
    const on = tab.dataset.authMode === mode;
    tab.classList.toggle("on", on);
    tab.setAttribute("aria-selected", String(on));
  });
  authNameField.hidden = mode !== "daftar";
  authName.required = mode === "daftar";
  authPassword.autocomplete = mode !== "masuk" ? "new-password" : "current-password";
  authPassword.placeholder = mode !== "masuk" ? "Minimal 8 karakter" : "Kata sandi";
  const login = mode === "masuk";
  authEmail.type = login ? "text" : "email";
  authEmail.autocomplete = login ? "username" : "email";
  authEmail.placeholder = login ? "Email atau nama pengguna" : "nama@sekolah.sch.id";
  document.querySelector('label[for="auth-email"]').textContent = login ? "Email atau nama pengguna" : "Email";
  authSubmit.textContent = reset ? "Atur ulang kata sandi" : mode === "daftar" ? "Daftar" : "Masuk";
  showAuthError("");
}

function showAuthError(message) {
  if (!authError) return;
  authError.textContent = message || "";
  authError.hidden = !message;
}

function setAuthBusy(busy) {
  authBusy = busy;
  authSubmit.disabled = busy;
  authSubmit.textContent = busy ? "Memproses…" : authMode === "reset" ? "Atur ulang kata sandi" : authMode === "daftar" ? "Daftar" : "Masuk";
}

function showAuth(message = "") {
  if (appView) appView.hidden = true;
  if (authView) authView.hidden = false;
  document.title = "Masuk · Buku Kerja Guru";
  document.body.classList.remove("nav-open");
  setAuthMode("masuk");
  showAuthError(message);
  if (authEmail) authEmail.focus();
}

function hideAuth() {
  if (authView) authView.hidden = true;
  if (appView) appView.hidden = false;
}

function buildShell() {
  document.getElementById("topbar").innerHTML = topbarHtml();
  document.getElementById("side").innerHTML = sidebarHtml();
  bindSearch();
}

async function startApp(user) {
  mulaiSesi(user);
  buildShell();
  hideAuth();
  await muatData();
  renderApp();
}

function handleUnauthorized(message = "Sesi berakhir. Silakan masuk kembali.") {
  akhiriSesi();
  setState(kosong());
  UI.lastPage = null;
  showAuth(message);
}

setUnauthorizedHandler(handleUnauthorized);

if (authTabs.length) {
  authTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      if (authBusy) return;
      setAuthMode(tab.dataset.authMode);
      (authMode === "daftar" ? authName : authEmail).focus();
    });
  });
}

if (authForm) {
  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (authBusy) return;
    const name = authName.value.trim();
    const email = authEmail.value.trim();
    const password = authPassword.value;

    if (authMode === "daftar" && !name) {
      showAuthError("Isi nama Anda.");
      authName.focus();
      return;
    }
    if (!email || !password) {
      showAuthError("Isi email dan kata sandi.");
      (email ? authPassword : authEmail).focus();
      return;
    }
    if (authMode === "daftar" && password.length < 8) {
      showAuthError("Kata sandi minimal 8 karakter.");
      authPassword.focus();
      return;
    }

    setAuthBusy(true);
    showAuthError("");
    try {
      if (authMode === "reset") {
        if (!resetCode.value.trim()) return showAuthError("Masukkan kode dari administrator.");
        if (password !== resetConfirm.value) return showAuthError("Kata sandi tidak sama.");
        const result = await api.recovery({ action: "reset", email, code: resetCode.value, next: password });
        if (!result.ok) return showAuthError(result.body?.error || "Gagal mengatur ulang sandi.");
        setAuthMode("masuk");
        resetSuccess.hidden = false;
        authPassword.focus();
        return;
      }
      const res =
        authMode === "daftar"
          ? await api.register(name, email, password)
          : await api.login(email, password);
      if (!res.ok) {
        showAuthError(res.body?.error || "Belum berhasil. Coba lagi.");
        return;
      }
      authPassword.value = "";
      const user = res.body?.user;
      if (!user) {
        showAuthError("Server tidak mengembalikan data akun.");
        return;
      }
      await startApp(user);
    } catch (err) {
      showAuthError(err?.message || "Tidak dapat terhubung ke server.");
    } finally {
      setAuthBusy(false);
    }
  });
}

/* ---------- Aksi global ---------- */

function goTo(hash) {
  closeSearch(true);
  if (location.hash === hash) renderApp();
  else location.hash = hash;
}

ACTIONS.bukaHasil = (el, data) => {
  if (data.kind === "menu") {
    goTo("#" + data.id);
  } else if (data.kind === "kelas") {
    UI.kelas = data.id;
    goTo("#siswa");
  } else if (data.kind === "siswa") {
    const s = S.siswa.find((x) => x.id === data.id);
    if (s) {
      UI.kelas = s.kelasId;
      UI.siswaHighlight = s.id;
    }
    goTo("#siswa");
    setTimeout(() => {
      UI.siswaHighlight = null;
      document.querySelectorAll(".row-flash").forEach((r) => r.classList.remove("row-flash"));
    }, 2600);
  }
};

ACTIONS.cobaSimpan = () => {
  cobaSimpan();
};

ACTIONS.keluar = async () => {
  try {
    await api.logout();
  } catch {}
  akhiriSesi();
  setState(kosong());
  UI.lastPage = null;
  UI.kelas = undefined;
  UI.pilih = null;
  UI.terpilih = "";
  UI.sudah = [];
  UI.kel = [];
  closeSearch(true);
  showAuth("");
};

ACTIONS.bukaMenu = () => {
  document.body.classList.add("nav-open");
};

ACTIONS.tutupMenu = () => {
  document.body.classList.remove("nav-open");
};

CHANGES.pilihKelas = (el) => {
  UI.kelas = el.value;
  renderApp();
};

/* ---------- Delegasi event ---------- */

document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-box")) closeSearch();

  const navLink = e.target.closest(".nav-link, .logo, .topbar-logo");
  if (navLink) {
    document.body.classList.remove("nav-open");
    closeSearch(true);
  }

  const el = e.target.closest("[data-act]");
  if (!el) return;
  const fn = ACTIONS[el.dataset.act];
  if (!fn) return;
  if (el.tagName === "A") e.preventDefault();
  fn(el, el.dataset, e);
});

document.addEventListener("change", (e) => {
  const el = e.target.closest("[data-change]");
  if (!el) return;
  const fn = CHANGES[el.dataset.change];
  if (fn) fn(el, el.dataset, e);
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.body.classList.remove("nav-open");
    closeSearch();
  }
});

window.addEventListener("hashchange", () => {
  document.body.classList.remove("nav-open");
  if (appView && !appView.hidden) renderApp();
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 900) document.body.classList.remove("nav-open");
});

/* ---------- Mulai ---------- */

setRender(renderApp);

async function boot() {
  try {
    const res = await api.me();
    if (res.ok && res.body?.user) {
      await startApp(res.body.user);
      return;
    }
    if (res.status !== 401) {
      showAuth(res.body?.error || "");
      return;
    }
  } catch (err) {
    showAuth(err?.message || "");
    return;
  }
  showAuth("");
}

boot();

if ("serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
