import {
  S,
  UI,
  SESSION,
  iso,
  esc,
  inisial,
  setState,
  kosong,
  baca,
  adaIsi,
  render,
  PAGES,
  ACTIONS,
  CHANGES,
} from "./state.js";
import { ic, head, toast, ask, dialogPilih, konfirmasi } from "./ui.js";
import { simpan } from "./store.js";
import { api } from "./api.js";
import { buatContoh } from "./sample.js";

PAGES.pengaturan = () => {
  const p = S.profil;
  const user = SESSION.user || {};
  return (
    head("Pengaturan", "Profil, akun, dan cadangan data") +
    `<section class="panel settings-panel">
      <div class="panel-head"><div><h2>Profil</h2><p class="muted">Tampil di jurnal, modul ajar, dan laporan.</p></div></div>
      <div class="form-grid">
        <label for="set-nama">Nama guru</label>
        <input id="set-nama" value="${esc(p.nama)}" data-change="profil" data-key="nama">
        <label for="set-sekolah">Nama sekolah</label>
        <input id="set-sekolah" value="${esc(p.sekolah)}" data-change="profil" data-key="sekolah">
        <label for="set-tahun">Tahun ajaran</label>
        <input id="set-tahun" value="${esc(p.tahun)}" data-change="profil" data-key="tahun">
        <label for="set-kktp">KKTP</label>
        <input id="set-kktp" type="number" min="0" max="100" value="${esc(p.kktp)}" data-change="profil" data-key="kktp">
      </div>
    </section>
    <section class="panel settings-panel">
      <div class="panel-head"><div><h2>Akun</h2><p class="muted">${esc(user.email || "")}</p></div></div>
      <div class="panel-actions">
        ${user.admin ? '<button type="button" class="btn" data-act="kodeGuru">Admin &middot; Buat kode reset guru</button>' : ""}
        <button type="button" class="btn ghost" data-act="ubahSandi">Ubah kata sandi</button>
        <button type="button" class="btn ghost" data-act="keluar">${ic("keluar")}Keluar dari akun</button>
      </div>
    </section>
    <section class="panel settings-panel">
      <div class="panel-head"><div><h2>Cadangan data</h2><p class="muted">Data tersimpan di akun Anda dan tersinkron antar perangkat.</p></div></div>
      <p class="muted">Unduh cadangan berkas JSON untuk berjaga-jaga, atau pulihkan data dari cadangan yang pernah diunduh.</p>
      <div class="panel-actions">
        <button type="button" class="btn" data-act="unduhCadangan">${ic("unduh")}Unduh cadangan</button>
        <button type="button" class="btn ghost" data-act="pilihPulihkan">Pulihkan dari cadangan</button>
        <input type="file" id="imp-file" accept=".json,application/json" hidden data-change="pulihkanFile" aria-label="Berkas cadangan">
      </div>
    </section>
    <section class="panel settings-panel">
      <div class="panel-head"><div><h2>Data</h2><p class="muted">Mulai dari contoh atau kosongkan semuanya.</p></div></div>
      <div class="panel-actions">
        <button type="button" class="btn ghost" data-act="muatContoh">Muat data contoh</button>
        <button type="button" class="btn danger" data-act="hapusSemua">Hapus semua data</button>
      </div>
      <p class="muted version">Buku Kerja Guru versi 1.0</p>
    </section>`
  );
};

CHANGES.profil = (el, data) => {
  const key = data.key;
  if (key === "kktp") S.profil.kktp = Math.max(0, Math.min(100, Number(el.value) || 75));
  else S.profil[key] = el.value.trim();
  if (key === "nama") {
    const nameEl = document.querySelector(".account-name");
    const avatarEl = document.querySelector(".avatar");
    const nama = S.profil.nama || SESSION.user?.name || "Guru";
    if (nameEl) nameEl.textContent = nama;
    if (avatarEl) avatarEl.textContent = inisial(nama);
  }
  simpan();
  toast("Profil tersimpan");
};

ACTIONS.kodeGuru = () => ask("Buat kode reset guru", [
  { k: "email", label: "Email akun guru", type: "email", hint: "Pastikan identitas guru sebelum membuat kode." },
  { k: "current", label: "Kata sandi administrator", type: "password", autocomplete: "current-password" },
], async ({ email, current }) => {
  const res = await api.recovery({ action: "issue", email, current });
  if (!res.ok) throw new Error(res.body?.error || "Kode belum bisa dibuat.");
  setTimeout(async () => {
    await dialogPilih({
      title: "Kode sekali pakai",
      html: `<p>Kirim hanya kepada pemilik akun ${esc(email)}. Berlaku 15 menit.</p>
        <input aria-label="Kode reset" readonly value="${esc(res.body.code)}" style="width:100%;font-family:monospace">
        <p>Guru memilih Lupa kata sandi di halaman masuk.</p>`,
      actions: [{ label: "Selesai", value: true }],
    });
    document.querySelector('#dlg input[aria-label="Kode reset"]')?.remove();
  }, 0);
});

ACTIONS.ubahSandi = () =>
  ask(
    "Ubah kata sandi",
    [
      { k: "current", label: "Kata sandi saat ini", type: "password", autocomplete: "current-password" },
      { k: "next", label: "Kata sandi baru", type: "password", autocomplete: "new-password", hint: "Minimal 8 karakter" },
      { k: "confirm", label: "Ulangi kata sandi baru", type: "password", autocomplete: "new-password" },
    ],
    async (o) => {
      if (!o.current || !o.next) {
        toast("Lengkapi semua kolom");
        return false;
      }
      if (o.next.length < 8) {
        toast("Kata sandi baru minimal 8 karakter");
        return false;
      }
      if (o.next !== o.confirm) {
        toast("Kata sandi baru tidak sama");
        return false;
      }
      const res = await api.changePassword(o.current, o.next);
      if (!res.ok) throw new Error(res.body?.error || "Kata sandi belum bisa diubah.");
      toast("Kata sandi diperbarui");
    }
  );

ACTIONS.unduhCadangan = () => {
  const blob = new Blob([JSON.stringify(S, null, 1)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `buku-kerja-guru-${iso(new Date())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast("Cadangan diunduh");
};

ACTIONS.pilihPulihkan = () => {
  const input = document.getElementById("imp-file");
  if (input) input.click();
};

CHANGES.pulihkanFile = (el) => {
  const file = el.files && el.files[0];
  el.value = "";
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    let restored;
    try {
      restored = baca(reader.result);
    } catch {
      restored = null;
    }
    if (!restored) {
      toast("Berkas cadangan tidak valid");
      return;
    }
    if (adaIsi(S)) {
      const ok = await konfirmasi(
        "Pulihkan data dari cadangan?",
        "Data yang ada di akun saat ini akan diganti dengan isi berkas cadangan.",
        { label: "Pulihkan", danger: false }
      );
      if (!ok) return;
    }
    setState(restored);
    UI.kelas = undefined;
    UI.pilih = null;
    simpan();
    render();
    toast("Data dipulihkan");
  };
  reader.onerror = () => toast("Berkas tidak bisa dibaca");
  reader.readAsText(file);
};

ACTIONS.muatContoh = async () => {
  const punyaData = adaIsi({ ...S, profil: {} });
  if (punyaData) {
    const ok = await konfirmasi(
      "Muat data contoh?",
      "Semua data yang sudah ada akan diganti dengan data contoh. Nama, sekolah, tahun ajaran, dan KKTP tetap dipakai.",
      { label: "Muat data contoh", danger: false }
    );
    if (!ok) return;
  }
  const lama = { ...S.profil };
  const contoh = buatContoh();
  ["nama", "sekolah", "tahun", "kktp"].forEach((k) => {
    if (lama[k]) contoh.profil[k] = lama[k];
  });
  setState(contoh);
  UI.kelas = undefined;
  UI.pilih = null;
  UI.terpilih = "";
  UI.sudah = [];
  UI.kel = [];
  simpan();
  render();
  toast("Data contoh dimuat");
};

ACTIONS.hapusSemua = async () => {
  const ok = await konfirmasi(
    "Hapus semua data?",
    "Semua kelas, siswa, nilai, jurnal, dan catatan akan dihapus. Akun Anda tetap ada.",
    { label: "Hapus semua" }
  );
  if (!ok) return;
  const fresh = kosong();
  fresh.profil.nama = SESSION.user?.name || "";
  setState(fresh);
  UI.kelas = undefined;
  UI.pilih = null;
  UI.terpilih = "";
  UI.sudah = [];
  UI.kel = [];
  simpan();
  render();
  toast("Semua data dihapus");
};
