import {
  S,
  UI,
  iso,
  fmt,
  angka,
  pad,
  esc,
  uid,
  render,
  PAGES,
  ACTIONS,
  CHANGES,
  kelasNama,
  kid,
  selKelas,
  butuhKelas,
  tautanAman,
  putar,
} from "./state.js";
import { ic, head, emptyView, tag, tagButton, progress, toast, ask, konfirmasi } from "./ui.js";
import { simpan } from "./store.js";

/* ---------- Perlengkapan ---------- */

PAGES.perlengkapan = () => {
  const tombol = `<button type="button" class="btn" data-act="tambahAlat">${ic("tambah")}Tambah barang</button>`;
  const h = head("Perlengkapan", "Stok alat tulis dan bahan ajar kelas", tombol);
  if (!S.perlengkapan.length)
    return (
      h +
      emptyView(
        "perlengkapan",
        "Belum ada barang",
        "Catat spidol, kapur, kertas, atau alat peraga, lalu tandai jika stoknya menipis.",
        tombol
      )
    );
  const perlu = S.perlengkapan.filter((x) => x.status !== "Cukup");
  const kind = (s) => (s === "Cukup" ? "good" : s === "Menipis" ? "warn" : "bad");
  const rows = S.perlengkapan
    .map(
      (x) => `<tr>
        <td>${esc(x.nama)}</td>
        <td>${esc(x.jumlah || "–")}</td>
        <td>${esc(x.lokasi || "–")}</td>
        <td>${tagButton(x.status, kind(x.status), "putarAlat", `data-id="${x.id}"`, "Ubah status")}</td>
        <td class="row-actions"><button type="button" class="icon-btn icon-danger" data-act="hapusAlat" data-id="${
          x.id
        }" aria-label="Hapus ${esc(x.nama)}" title="Hapus">${ic("hapus")}</button></td>
      </tr>`
    )
    .join("");
  return (
    h +
    (perlu.length ? `<p class="note">Perlu dibeli: <b>${perlu.map((x) => esc(x.nama)).join(", ")}</b></p>` : "") +
    `<div class="table-wrap"><table><thead><tr><th>Barang</th><th>Jumlah</th><th>Tempat simpan</th><th>Status</th><th class="actions-col"><span class="sr-only">Aksi</span></th></tr></thead><tbody>${rows}</tbody></table></div>`
  );
};

ACTIONS.tambahAlat = () =>
  ask("Tambah barang", [
    { k: "nama", label: "Nama barang", ph: "Contoh: Spidol papan tulis" },
    { k: "jumlah", label: "Jumlah", ph: "Contoh: 12 buah" },
    { k: "lokasi", label: "Tempat simpan (opsional)" },
    {
      k: "status",
      label: "Status stok",
      type: "select",
      options: ["Cukup", "Menipis", "Habis"].map((x) => [x, x]),
    },
  ], (o) => {
    if (!o.nama) {
      toast("Isi nama barang");
      return false;
    }
    S.perlengkapan.push({
      id: uid(),
      nama: o.nama,
      jumlah: o.jumlah,
      lokasi: o.lokasi,
      status: o.status,
    });
    simpan();
    render();
  });

ACTIONS.putarAlat = (el, data) => {
  const x = S.perlengkapan.find((y) => y.id === data.id);
  if (!x) return;
  x.status = putar(["Cukup", "Menipis", "Habis"], x.status);
  simpan();
  render();
};

ACTIONS.hapusAlat = async (el, data) => {
  const ok = await konfirmasi("Hapus barang ini?");
  if (!ok) return;
  S.perlengkapan = S.perlengkapan.filter((x) => x.id !== data.id);
  simpan();
  render();
};

/* ---------- Daftar periksa ---------- */

PAGES.daftar = () => {
  const tombol = `<button type="button" class="btn" data-act="tambahDaftar">${ic("tambah")}Buat daftar</button>`;
  const h = head("Daftar periksa", "Daftar langkah yang dicentang satu per satu", tombol);
  if (!S.daftar.length)
    return (
      h +
      emptyView(
        "daftar",
        "Belum ada daftar periksa",
        "Buat daftar untuk rutinitas, misalnya persiapan ujian, akhir pekan, atau rencana saat guru berhalangan hadir.",
        tombol
      )
    );
  return (
    h +
    `<div class="card-grid">${S.daftar
      .map((d) => {
        const selesai = d.item.filter((i) => i.selesai).length;
        const pct = d.item.length ? Math.round((selesai / d.item.length) * 100) : 0;
        return `<article class="panel checklist-card">
          <div class="module-main">
            <h2>${esc(d.judul)}</h2>
            <p class="muted">${selesai} dari ${d.item.length} selesai</p>
            <div class="card-progress">${progress(pct)}</div>
            <div class="checklist">${
              d.item.length
                ? d.item
                    .map(
                      (i) => `<label class="check-row${i.selesai ? " done" : ""}"><input type="checkbox" data-change="cekItemDaftar" data-did="${
                        d.id
                      }" data-iid="${i.id}" ${i.selesai ? "checked" : ""}><span>${esc(i.teks)}</span></label>`
                    )
                    .join("")
                : '<p class="muted">Belum ada butir.</p>'
            }</div>
          </div>
          <div class="card-actions">
            <button type="button" class="btn ghost sm" data-act="tambahItem" data-id="${d.id}">Tambah butir</button>
            <span class="spacer"></span>
            <button type="button" class="icon-btn icon-danger" data-act="hapusDaftar" data-id="${
              d.id
            }" aria-label="Hapus daftar ${esc(d.judul)}" title="Hapus">${ic("hapus")}</button>
          </div>
        </article>`;
      })
      .join("")}</div>`
  );
};

ACTIONS.tambahDaftar = () =>
  ask("Buat daftar periksa", [
    { k: "judul", label: "Judul daftar", ph: "Contoh: Persiapan penilaian akhir semester" },
    { k: "item", label: "Butir (satu per baris)", type: "textarea", rows: 5 },
  ], (o) => {
    if (!o.judul) {
      toast("Isi judul daftar");
      return false;
    }
    S.daftar.push({
      id: uid(),
      judul: o.judul,
      item: o.item
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean)
        .map((teks) => ({ id: uid(), teks, selesai: false })),
    });
    simpan();
    render();
  });

CHANGES.cekItemDaftar = (el, data) => {
  const d = S.daftar.find((x) => x.id === data.did);
  const i = d && d.item.find((x) => x.id === data.iid);
  if (!i) return;
  i.selesai = el.checked;
  simpan();
  render();
};

ACTIONS.tambahItem = (el, data) =>
  ask("Tambah butir", [{ k: "teks", label: "Butir" }], (o) => {
    if (!o.teks) return false;
    const d = S.daftar.find((x) => x.id === data.id);
    if (!d) return false;
    d.item.push({ id: uid(), teks: o.teks, selesai: false });
    simpan();
    render();
  });

ACTIONS.hapusDaftar = async (el, data) => {
  const ok = await konfirmasi("Hapus daftar periksa ini?", "Semua butir di dalamnya ikut dihapus.");
  if (!ok) return;
  S.daftar = S.daftar.filter((d) => d.id !== data.id);
  simpan();
  render();
};

/* ---------- Kotak alat guru ---------- */

let timerId = null;
const mmss = (t) => {
  t = Math.max(0, t);
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
};
const hentikanTimer = () => {
  clearInterval(timerId);
  timerId = null;
  UI.jalan = false;
};

const RING_C = 2 * Math.PI * 52;
const timerOffset = () => {
  const total = UI.timerTotal || 600;
  const sisa = UI.sisa == null ? total : UI.sisa;
  return RING_C * (1 - Math.max(0, Math.min(1, sisa / total)));
};
const updateTimerDom = () => {
  const el = document.getElementById("wkt");
  if (el) el.textContent = mmss(UI.sisa);
  const ring = document.getElementById("ring-fg");
  if (ring) ring.style.strokeDashoffset = String(timerOffset());
};

PAGES.toolkit = () => {
  const sisa = UI.sisa == null ? 600 : UI.sisa;
  const actions = S.kelas.length ? selKelas() : "";
  return (
    head("Kotak alat guru", "Alat bantu cepat saat mengajar", actions) +
    `<div class="tools-grid">
      <section class="panel tool-panel">
        <h2>Timer</h2>
        <div class="timer-wrap">
          <svg class="timer-ring" viewBox="0 0 120 120" aria-hidden="true">
            <circle class="ring-bg" cx="60" cy="60" r="52"></circle>
            <circle class="ring-fg" id="ring-fg" cx="60" cy="60" r="52" stroke-dasharray="${RING_C}" style="stroke-dashoffset:${timerOffset()}"></circle>
          </svg>
          <div class="timer" id="wkt">${mmss(sisa)}</div>
        </div>
        <div class="chip-row center">${[1, 5, 10, 15, 30]
          .map(
            (m) =>
              `<button type="button" class="chip${UI.timerMenit === m ? " on" : ""}" data-act="setTimer" data-menit="${m}" aria-pressed="${
                UI.timerMenit === m
              }">${m} menit</button>`
          )
          .join("")}</div>
        <div class="tool-actions"><button type="button" class="btn" data-act="mulaiTimer">Mulai</button><button type="button" class="btn ghost" data-act="jedaTimer">Jeda</button></div>
      </section>
      <section class="panel tool-panel">
        <h2>Pilih siswa acak</h2>
        <div class="pick-result">${esc(UI.terpilih || "–")}</div>
        <div class="tool-actions"><button type="button" class="btn" data-act="acakSiswa">Pilih siswa</button></div>
        <p class="muted center">Siswa yang sudah terpilih tidak muncul lagi sampai semua kebagian.</p>
      </section>
      <section class="panel tool-panel">
        <h2>Pembagi kelompok</h2>
        <div class="tool-inline"><label for="uk">Siswa per kelompok</label><input id="uk" type="number" min="2" max="10" value="${
          UI.uk || 4
        }"><button type="button" class="btn" data-act="bagiKelompok">Bagi</button></div>
        ${
          UI.kel.length
            ? `<div class="group-list">${UI.kel
                .map((g, i) => `<p><b>Kelompok ${i + 1}</b> ${g.map(esc).join(", ")}</p>`)
                .join("")}</div>`
            : ""
        }
      </section>
      <section class="panel tool-panel">
        <h2>Tautan cepat</h2>
        ${
          S.tautan.length
            ? `<div class="row-list">${S.tautan
                .map(
                  (t) => `<div class="list-row"><a class="link" href="${esc(
                    tautanAman(t.url)
                  )}" target="_blank" rel="noopener">${esc(t.nama)}</a><span class="spacer"></span><button type="button" class="icon-btn icon-danger" data-act="hapusTautan" data-id="${
                    t.id
                  }" aria-label="Hapus tautan ${esc(t.nama)}" title="Hapus">${ic("hapus")}</button></div>`
                )
                .join("")}</div>`
            : '<p class="muted">Simpan tautan yang sering dipakai, misalnya e-rapor, Rapor Pendidikan, atau Google Drive.</p>'
        }
        <div class="tool-foot"><button type="button" class="btn ghost sm" data-act="tambahTautan">${ic(
          "tambah"
        )}Tambah tautan</button></div>
      </section>
    </div>`
  );
};

ACTIONS.setTimer = (el, data) => {
  hentikanTimer();
  const menit = Number(data.menit);
  UI.sisa = menit * 60;
  UI.timerTotal = menit * 60;
  UI.timerMenit = menit;
  render();
};

ACTIONS.mulaiTimer = () => {
  if (UI.jalan) return;
  if (UI.sisa == null) UI.sisa = 600;
  if (UI.sisa <= 0) return;
  UI.jalan = true;
  clearInterval(timerId);
  timerId = setInterval(() => {
    UI.sisa--;
    updateTimerDom();
    if (UI.sisa <= 0) {
      hentikanTimer();
      toast("Waktu habis");
    }
  }, 1000);
};

ACTIONS.jedaTimer = () => {
  hentikanTimer();
};

ACTIONS.acakSiswa = () => {
  const k = kid();
  const sis = S.siswa.filter((s) => s.kelasId === k);
  if (!sis.length) {
    toast(S.kelas.length ? "Kelas ini belum punya siswa" : "Tambahkan kelas terlebih dahulu");
    return;
  }
  UI.sudah = (UI.sudah || []).filter((id) => sis.some((s) => s.id === id));
  let sisa = sis.filter((s) => !UI.sudah.includes(s.id));
  if (!sisa.length) {
    UI.sudah = [];
    sisa = sis;
  }
  const p = sisa[Math.floor(Math.random() * sisa.length)];
  UI.sudah.push(p.id);
  UI.terpilih = p.nama;
  render();
};

ACTIONS.bagiKelompok = () => {
  const input = document.getElementById("uk");
  const n = Math.max(2, Math.min(10, Number(input?.value) || 4));
  UI.uk = n;
  const k = kid();
  const names = S.siswa.filter((s) => s.kelasId === k).map((s) => s.nama);
  if (!names.length) {
    toast(S.kelas.length ? "Kelas ini belum punya siswa" : "Tambahkan kelas terlebih dahulu");
    return;
  }
  for (let i = names.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }
  const groups = [];
  for (let i = 0; i < names.length; i += n) groups.push(names.slice(i, i + n));
  UI.kel = groups;
  render();
};

ACTIONS.tambahTautan = () =>
  ask("Tambah tautan", [
    { k: "nama", label: "Nama tautan", ph: "Contoh: Rapor Pendidikan" },
    { k: "url", label: "Alamat web", ph: "Contoh: raporpendidikan.kemendikdasmen.go.id" },
  ], (o) => {
    if (!o.nama || !o.url) {
      toast("Isi nama dan alamat web");
      return false;
    }
    let url = o.url;
    if (!/^https?:\/\//i.test(url)) url = "https://" + url;
    if (!tautanAman(url)) {
      toast("Alamat web tidak valid");
      return false;
    }
    S.tautan.push({ id: uid(), nama: o.nama, url });
    simpan();
    render();
  });

ACTIONS.hapusTautan = (el, data) => {
  S.tautan = S.tautan.filter((t) => t.id !== data.id);
  simpan();
  render();
};

/* ---------- Laporan ---------- */

const lapData = () => {
  const k = kid();
  const bln = UI.lap || iso(new Date()).slice(0, 7);
  const kk = +S.profil.kktp || 75;
  const keys = Object.keys(S.presensi).filter((x) => x.startsWith(k + "|" + bln));
  const rek = S.siswa
    .filter((s) => s.kelasId === k)
    .map((s) => {
      const c = { H: 0, S: 0, I: 0, A: 0 };
      keys.forEach((x) => {
        const v = S.presensi[x][s.id];
        if (v) c[v]++;
      });
      const total = c.H + c.S + c.I + c.A;
      const v = S.asesmen
        .filter((a) => a.kelasId === s.kelasId)
        .map((a) => a.skor[s.id])
        .filter((x) => x !== undefined);
      const r = v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
      return { s, c, p: total ? Math.round((c.H / total) * 100) : null, r };
    });
  return { k, bln, kk, rek, hariCatat: keys.length };
};

PAGES.laporan = () => {
  if (!S.kelas.length) return butuhKelas("Laporan");
  const L = lapData();
  const summaryClass = "summary-strip summary-laporan";
  const actions = `${selKelas()}<input type="month" aria-label="Bulan laporan" value="${
    L.bln
  }" data-change="pilihBulanLaporan"><button type="button" class="btn ghost" data-act="unduhLaporan">${ic(
    "unduh"
  )}Unduh CSV</button>`;
  const h = head("Laporan", "Rekap presensi bulanan dan ringkasan nilai", actions);
  if (!L.rek.length)
    return (
      h +
      emptyView(
        "laporan",
        "Kelas ini belum punya siswa",
        "Tambahkan siswa di halaman Siswa untuk melihat laporan.",
        '<a class="btn" href="#siswa">Buka halaman Siswa</a>'
      )
    );
  const hadirVals = L.rek.map((x) => x.p).filter((x) => x !== null);
  const rataHadir = hadirVals.length ? Math.round(hadirVals.reduce((a, b) => a + b, 0) / hadirVals.length) : null;
  const nilaiVals = L.rek.map((x) => x.r).filter((x) => x !== null);
  const rataNilai = nilaiVals.length ? nilaiVals.reduce((a, b) => a + b, 0) / nilaiVals.length : null;
  const remedial = L.rek.filter((x) => x.r !== null && x.r < L.kk).length;
  const rows = L.rek
    .map(
      (x) => `<tr>
        <td>${esc(x.s.nama)}</td>
        <td class="num tnum">${x.c.H}</td>
        <td class="num tnum">${x.c.S}</td>
        <td class="num tnum">${x.c.I}</td>
        <td class="num tnum">${x.c.A}</td>
        <td class="num tnum">${x.p === null ? "–" : x.p + "%"}</td>
        <td class="num tnum${x.r !== null && x.r < L.kk ? " text-neg" : ""}">${x.r === null ? "–" : angka(x.r)}</td>
        <td>${x.r === null ? "–" : tag(x.r >= L.kk ? "Tuntas" : "Perlu remedial", x.r >= L.kk ? "good" : "bad")}</td>
      </tr>`
    )
    .join("");
  return (
    h +
    `<div class="${summaryClass}">
      <div class="summary-item"><b>${L.hariCatat}</b><span>Hari tercatat</span></div>
      <div class="summary-item"><b>${rataHadir === null ? "–" : rataHadir + "%"}</b><span>Rata-rata kehadiran</span></div>
      <div class="summary-item"><b>${rataNilai === null ? "–" : angka(rataNilai)}</b><span>Rata-rata nilai</span></div>
      <div class="summary-item"><b>${remedial}</b><span>Perlu remedial</span></div>
    </div>
    <p class="note">Presensi tercatat pada ${L.hariCatat} hari di bulan ini. Nilai rata-rata dihitung dari semua asesmen, KKTP ${L.kk}.</p>
    <div class="table-wrap"><table><thead><tr><th>Nama</th><th class="num">Hadir</th><th class="num">Sakit</th><th class="num">Izin</th><th class="num">Alpa</th><th class="num">Kehadiran</th><th class="num">Rata-rata nilai</th><th>Ketuntasan</th></tr></thead><tbody>${rows}</tbody></table></div>`
  );
};

CHANGES.pilihBulanLaporan = (el) => {
  UI.lap = el.value || undefined;
  render();
};

ACTIONS.unduhLaporan = () => {
  const L = lapData();
  if (!L.rek.length) {
    toast("Belum ada data untuk diunduh");
    return;
  }
  const rows = [
    ["Nama", "Hadir", "Sakit", "Izin", "Alpa", "Kehadiran (%)", "Rata-rata nilai", "Ketuntasan"],
    ...L.rek.map((x) => [
      x.s.nama,
      x.c.H,
      x.c.S,
      x.c.I,
      x.c.A,
      x.p === null ? "" : x.p,
      x.r === null ? "" : x.r.toFixed(1),
      x.r === null ? "" : x.r >= L.kk ? "Tuntas" : "Perlu remedial",
    ]),
  ];
  const text =
    "\ufeff" +
    rows
      .map((r) => r.map((c) => `"${String(c == null ? "" : c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `laporan-${kelasNama(L.k).replace(/\s+/g, "-")}-${L.bln}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast("Laporan diunduh");
};

/* ---------- Catatan ---------- */

PAGES.catatan = () => {
  const tombol = `<button type="button" class="btn" data-act="tambahCatatan">${ic("tambah")}Catatan baru</button>`;
  const h = head("Catatan", "Ide pembelajaran, hasil rapat, dan pengingat", tombol);
  if (!S.catatan.length)
    return (
      h +
      emptyView(
        "catatan",
        "Belum ada catatan",
        "Simpan ide pembelajaran, hasil rapat, atau hal yang perlu diingat.",
        tombol
      )
    );
  return (
    h +
    `<div class="card-grid">${S.catatan
      .slice()
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
      .map(
        (c) => `<article class="panel note-card">
        <div class="module-main">
          <h2>${esc(c.judul)}</h2>
          <p class="muted">${fmt(c.tanggal)}</p>
          <p class="note-body">${esc(c.isi)}</p>
        </div>
        <div class="card-actions"><span class="spacer"></span><button type="button" class="icon-btn icon-danger" data-act="hapusCatatan" data-id="${
          c.id
        }" aria-label="Hapus catatan ${esc(c.judul)}" title="Hapus">${ic("hapus")}</button></div>
      </article>`
      )
      .join("")}</div>`
  );
};

ACTIONS.tambahCatatan = () =>
  ask("Catatan baru", [
    { k: "judul", label: "Judul" },
    { k: "isi", label: "Isi catatan", type: "textarea", rows: 6 },
  ], (o) => {
    if (!o.judul) {
      toast("Isi judul catatan");
      return false;
    }
    S.catatan.push({ id: uid(), judul: o.judul, isi: o.isi, tanggal: iso(new Date()) });
    simpan();
    render();
  });

ACTIONS.hapusCatatan = async (el, data) => {
  const ok = await konfirmasi("Hapus catatan ini?");
  if (!ok) return;
  S.catatan = S.catatan.filter((c) => c.id !== data.id);
  simpan();
  render();
};
