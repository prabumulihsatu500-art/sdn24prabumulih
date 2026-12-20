import {
  S,
  UI,
  HARI,
  iso,
  fmt,
  pad,
  esc,
  uid,
  render,
  PAGES,
  ACTIONS,
  CHANGES,
  kelasNama,
  kelasOpts,
  butuhKelas,
  tautanAman,
  putar,
  kelasWarna,
} from "./state.js";
import { ic, head, emptyView, tagButton, progress, toast, ask, konfirmasi, dialogPilih } from "./ui.js";
import { simpan } from "./store.js";

/* ---------- Jadwal ---------- */

PAGES.jadwal = () => {
  if (!S.kelas.length) return butuhKelas("Jadwal");
  const tombol = `<button type="button" class="btn" data-act="tambahJadwal">${ic("tambah")}Tambah jam mengajar</button>`;
  const h = head("Jadwal", "Jadwal mengajar mingguan", tombol);
  if (!S.jadwal.length)
    return (
      h +
      emptyView(
        "jadwal",
        "Belum ada jadwal",
        "Tambahkan jam mengajar per hari agar jadwal hari ini muncul di Beranda.",
        tombol
      )
    );

  const filter = UI.hariFilter;
  const tabOptions = [
    [0, "Semua"],
    [1, "Senin"],
    [2, "Selasa"],
    [3, "Rabu"],
    [4, "Kamis"],
    [5, "Jumat"],
    [6, "Sabtu"],
  ];
  const tabs = `<div class="day-tabs" role="tablist" aria-label="Saring hari">${tabOptions
    .map(([value, label]) => {
      const on = value === 0 ? !filter : filter === value;
      return `<button type="button" class="day-tab${on ? " on" : ""}" role="tab" aria-selected="${on}" data-act="filterHari" data-hari="${value}">${label}</button>`;
    })
    .join("")}</div>`;

  const days = [1, 2, 3, 4, 5, 6].filter((d) => !filter || d === filter);
  return (
    h +
    tabs +
    days
      .map((d) => {
        const list = S.jadwal.filter((j) => +j.hari === d).sort((a, b) => a.mulai.localeCompare(b.mulai));
        if (!list.length)
          return filter
            ? `<section class="panel day-panel"><h2>${HARI[d]}</h2><p class="muted">Belum ada jam mengajar pada hari ini.</p></section>`
            : "";
        return `<section class="panel day-panel"><h2>${HARI[d]}</h2><div class="list-rows">${list
          .map(
            (j) => `<div class="list-row"><span class="row-time tnum ${kelasWarna(j.kelasId)}">${esc(
              j.mulai
            )}–${esc(j.selesai)}</span><div class="row-main"><strong>${esc(kelasNama(j.kelasId))}</strong>${
              j.ruang ? `<small>${esc(j.ruang)}</small>` : ""
            }</div><button type="button" class="icon-btn icon-danger" data-act="hapusJadwal" data-id="${
              j.id
            }" aria-label="Hapus jam ${esc(kelasNama(j.kelasId))} ${HARI[d]}" title="Hapus">${ic("hapus")}</button></div>`
          )
          .join("")}</div></section>`;
      })
      .join("")
  );
};

ACTIONS.filterHari = (el, data) => {
  const day = Number(data.hari);
  UI.hariFilter = day ? day : undefined;
  render();
};

ACTIONS.tambahJadwal = () => {
  if (!S.kelas.length) {
    toast("Tambahkan kelas terlebih dahulu");
    return;
  }
  ask(
    "Tambah jam mengajar",
    [
      {
        k: "hari",
        label: "Hari",
        type: "select",
        options: [1, 2, 3, 4, 5, 6].map((d) => [d, HARI[d]]),
      },
      { k: "mulai", label: "Mulai", type: "time", value: "07:30" },
      { k: "selesai", label: "Selesai", type: "time", value: "08:50" },
      { k: "kelasId", label: "Kelas", type: "select", options: kelasOpts() },
      { k: "ruang", label: "Ruang (opsional)" },
    ],
    (o) => {
      if (!o.mulai || !o.selesai) {
        toast("Isi jam mulai dan selesai");
        return false;
      }
      S.jadwal.push({
        id: uid(),
        hari: +o.hari,
        mulai: o.mulai,
        selesai: o.selesai,
        kelasId: o.kelasId,
        ruang: o.ruang,
      });
      simpan();
      render();
    }
  );
};

ACTIONS.hapusJadwal = (el, data) => {
  S.jadwal = S.jadwal.filter((j) => j.id !== data.id);
  simpan();
  render();
};

/* ---------- Kalender ---------- */

const LIBUR = {
  "2026-01-01": "Tahun Baru 2026 Masehi",
  "2026-01-16": "Isra Mikraj",
  "2026-02-16": "Cuti bersama Imlek",
  "2026-02-17": "Tahun Baru Imlek",
  "2026-03-18": "Cuti bersama Nyepi",
  "2026-03-19": "Hari Suci Nyepi",
  "2026-03-20": "Cuti bersama Idul Fitri",
  "2026-03-21": "Idul Fitri 1447 H",
  "2026-03-22": "Idul Fitri 1447 H",
  "2026-03-23": "Cuti bersama Idul Fitri",
  "2026-03-24": "Cuti bersama Idul Fitri",
  "2026-04-03": "Wafat Yesus Kristus",
  "2026-04-05": "Hari Paskah",
  "2026-05-01": "Hari Buruh",
  "2026-05-14": "Kenaikan Yesus Kristus",
  "2026-05-15": "Cuti bersama Kenaikan Yesus Kristus",
  "2026-05-27": "Idul Adha 1447 H",
  "2026-05-28": "Cuti bersama Idul Adha",
  "2026-05-31": "Hari Raya Waisak",
  "2026-06-01": "Hari Lahir Pancasila",
  "2026-06-16": "Tahun Baru Islam 1448 H",
  "2026-08-17": "Hari Kemerdekaan RI",
  "2026-08-25": "Maulid Nabi Muhammad SAW",
  "2026-12-24": "Cuti bersama Natal",
  "2026-12-25": "Hari Raya Natal",
  "2027-01-01": "Tahun Baru 2027 Masehi",
  "2027-01-05": "Isra Mikraj",
  "2027-02-05": "Cuti bersama Imlek",
  "2027-02-06": "Tahun Baru Imlek 2578",
  "2027-03-08": "Hari Suci Nyepi",
  "2027-03-09": "Cuti bersama Idul Fitri",
  "2027-03-10": "Idul Fitri 1448 H",
  "2027-03-11": "Idul Fitri 1448 H",
  "2027-03-12": "Cuti bersama Idul Fitri",
  "2027-03-15": "Cuti bersama Idul Fitri",
  "2027-03-25": "Cuti bersama Wafat Yesus Kristus",
  "2027-03-26": "Wafat Yesus Kristus",
  "2027-03-28": "Hari Paskah",
  "2027-05-01": "Hari Buruh",
  "2027-05-06": "Kenaikan Yesus Kristus",
  "2027-05-17": "Idul Adha 1448 H",
  "2027-05-18": "Cuti bersama Idul Adha",
  "2027-05-19": "Cuti bersama Waisak",
  "2027-05-20": "Hari Raya Waisak",
  "2027-06-01": "Hari Lahir Pancasila",
  "2027-06-06": "Tahun Baru Islam 1449 H",
  "2027-08-15": "Maulid Nabi Muhammad SAW",
  "2027-08-17": "Hari Kemerdekaan RI",
  "2027-12-24": "Cuti bersama Natal",
  "2027-12-25": "Hari Raya Natal",
  "2027-12-26": "Isra Mikraj",
};

PAGES.kalender = () => {
  const acaraWarna = (e) => `ev-${Math.max(0, S.kalender.findIndex((x) => x.id === e.id)) % 5}`;
  const b = UI.bln || iso(new Date()).slice(0, 7);
  const y = +b.slice(0, 4);
  const m = +b.slice(5);
  const hi = iso(new Date());
  const jumlahHari = new Date(y, m, 0).getDate();
  const off = (new Date(y, m - 1, 1).getDay() + 6) % 7;

  let grid = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]
    .map((x) => `<div class="cal-h">${x}</div>`)
    .join("");
  for (let i = 0; i < off; i++) grid += '<div class="cal-c out" aria-hidden="true"></div>';
  for (let d = 1; d <= jumlahHari; d++) {
    const t = `${y}-${pad(m)}-${pad(d)}`;
    const dow = new Date(y, m - 1, d).getDay();
    const lb = LIBUR[t];
    const ev = S.kalender.filter((e) => e.tanggal === t);
    grid += `<button type="button" class="cal-c${t === hi ? " today" : ""}${lb || dow === 0 ? " holiday" : ""}${lb || ev.length ? " has-ev" : ""}" data-act="tambahAcara" data-tanggal="${t}" aria-label="Tambah acara ${fmt(t)}"><span class="cal-n">${d}</span>${
      lb ? `<span class="cal-e holiday">${esc(lb)}</span>` : ""
    }${ev.map((e) => `<span class="cal-e ${acaraWarna(e)}">${esc(e.judul)}</span>`).join("")}</button>`;
  }

  const pref = b + "-";
  const lib = Object.keys(LIBUR)
    .filter((t) => t.startsWith(pref))
    .sort();
  const acara = S.kalender.filter((e) => e.tanggal.startsWith(pref)).sort((a, c) => a.tanggal.localeCompare(c.tanggal));
  const judul = new Date(y, m - 1, 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" });

  const actions = `<button type="button" class="icon-btn" data-act="bulanKalender" data-delta="-1" aria-label="Bulan sebelumnya" title="Bulan sebelumnya">${ic(
    "kembali"
  )}</button><button type="button" class="btn ghost sm" data-act="bulanIni">Bulan ini</button><button type="button" class="icon-btn" data-act="bulanKalender" data-delta="1" aria-label="Bulan berikutnya" title="Bulan berikutnya">${ic(
    "lanjut"
  )}</button><button type="button" class="btn" data-act="tambahAcara">${ic("tambah")}Tambah acara</button>`;

  const agenda = [
    ...lib.map(
      (t) =>
        `<div class="list-row"><span class="row-date tnum">${fmt(t, { day: "numeric", month: "short" })}</span><div class="row-main"><span>${esc(
          LIBUR[t]
        )}</span><small>Libur nasional</small></div></div>`
    ),
    ...acara.map(
      (e) =>
        `<div class="list-row"><span class="row-date tnum"><i class="ev-dot ${acaraWarna(e)}"></i>${fmt(e.tanggal, {
          day: "numeric",
          month: "short",
        })}</span><div class="row-main"><span>${esc(
          e.judul
        )}</span></div><button type="button" class="icon-btn icon-danger" data-act="hapusAcara" data-id="${
          e.id
        }" aria-label="Hapus acara ${esc(e.judul)}" title="Hapus">${ic("hapus")}</button></div>`
    ),
  ].join("");

  return (
    head("Kalender", judul, actions) +
    `<div class="cal-wrap"><div class="cal">${grid}</div></div>
    <p class="note">Ketuk tanggal untuk menambah acara. Libur nasional 2026 dan 2027 mengacu pada SKB 3 Menteri. Tanggal Idul Fitri dan Idul Adha 2027 dapat berubah mengikuti keputusan Menteri Agama. Untuk 2028 dan seterusnya, tambahkan sendiri sebagai acara.</p>
    <section class="panel"><h2>Agenda bulan ini</h2>${
      lib.length || acara.length
        ? `<div class="list-rows">${agenda}</div>`
        : '<p class="muted">Belum ada agenda bulan ini.</p>'
    }</section>`
  );
};

ACTIONS.bulanKalender = (el, data) => {
  const b = UI.bln || iso(new Date()).slice(0, 7);
  const t = new Date(+b.slice(0, 4), +b.slice(5) - 1 + Number(data.delta), 1);
  UI.bln = `${t.getFullYear()}-${pad(t.getMonth() + 1)}`;
  render();
};

ACTIONS.bulanIni = () => {
  UI.bln = undefined;
  render();
};

ACTIONS.tambahAcara = (el, data) =>
  ask(
    "Tambah acara",
    [
      { k: "judul", label: "Acara", ph: "Contoh: Rapat dewan guru" },
      { k: "tanggal", label: "Tanggal", type: "date", value: data.tanggal || iso(new Date()) },
    ],
    (o) => {
      if (!o.judul || !o.tanggal) {
        toast("Isi nama acara dan tanggal");
        return false;
      }
      S.kalender.push({ id: uid(), judul: o.judul, tanggal: o.tanggal });
      simpan();
      render();
    }
  );

ACTIONS.hapusAcara = async (el, data) => {
  const ok = await konfirmasi("Hapus acara ini?");
  if (!ok) return;
  S.kalender = S.kalender.filter((e) => e.id !== data.id);
  simpan();
  render();
};

/* ---------- Tugas ---------- */

PAGES.tugas = () => {
  const tombol = `<button type="button" class="btn" data-act="tambahTugas">${ic("tambah")}Tambah tugas</button>`;
  const h = head("Tugas", "Persiapan, penilaian, dan tindak lanjut", tombol);
  if (!S.tugas.length)
    return (
      h +
      emptyView(
        "tugas",
        "Belum ada tugas",
        "Catat hal yang perlu dikerjakan, misalnya mengoreksi ulangan atau menyusun modul ajar.",
        tombol
      )
    );
  const hi = iso(new Date());
  const urut = S.tugas
    .slice()
    .sort(
      (a, b) =>
        a.selesai - b.selesai ||
        (a.tenggat || "9999").localeCompare(b.tenggat || "9999")
    );
  return (
    h +
    `<section class="panel"><div class="task-list">${urut
      .map((t) => {
        const telat = !t.selesai && t.tenggat && t.tenggat < hi;
        const jenis = t.prioritas === "Tinggi" ? "bad" : t.prioritas === "Sedang" ? "warn" : "good";
        return `<div class="task-item${t.selesai ? " done" : ""}">
          <input type="checkbox" data-change="cekTugas" data-id="${t.id}" aria-label="Tandai ${esc(
            t.judul
          )} selesai" ${t.selesai ? "checked" : ""}>
          <div class="task-main"><span class="task-title">${esc(t.judul)}</span>${
            t.tenggat
              ? `<small class="${telat ? "text-neg" : ""}">Tenggat ${fmt(t.tenggat, {
                  day: "numeric",
                  month: "long",
                })}${telat ? ", terlewat" : ""}</small>`
              : ""
          }</div>
          <span class="tag tag-${jenis}">${esc(t.prioritas)}</span>
          <button type="button" class="icon-btn icon-danger" data-act="hapusTugas" data-id="${
            t.id
          }" aria-label="Hapus ${esc(t.judul)}" title="Hapus">${ic("hapus")}</button>
        </div>`;
      })
      .join("")}</div></section>`
  );
};

ACTIONS.tambahTugas = () =>
  ask(
    "Tambah tugas",
    [
      { k: "judul", label: "Tugas", ph: "Contoh: Koreksi kuis bilangan bulat" },
      {
        k: "prioritas",
        label: "Prioritas",
        type: "select",
        options: [
          ["Tinggi", "Tinggi"],
          ["Sedang", "Sedang"],
          ["Rendah", "Rendah"],
        ],
        value: "Sedang",
      },
      { k: "tenggat", label: "Tenggat (opsional)", type: "date" },
    ],
    (o) => {
      if (!o.judul) {
        toast("Isi nama tugas");
        return false;
      }
      S.tugas.push({ id: uid(), judul: o.judul, prioritas: o.prioritas, tenggat: o.tenggat, selesai: false });
      simpan();
      render();
    }
  );

CHANGES.cekTugas = (el, data) => {
  const t = S.tugas.find((x) => x.id === data.id);
  if (!t) return;
  t.selesai = el.checked;
  simpan();
  render();
};

ACTIONS.hapusTugas = (el, data) => {
  S.tugas = S.tugas.filter((t) => t.id !== data.id);
  simpan();
  render();
};

/* ---------- Modul ajar ---------- */

const MODUL_KOLOM = [
  { k: "judul", label: "Judul modul", ph: "Contoh: Operasi Bilangan Bulat" },
  { k: "mapel", label: "Mata pelajaran", ph: "Matematika" },
  { k: "fase", label: "Fase dan kelas", ph: "Fase D, Kelas VII" },
  { k: "jp", label: "Alokasi waktu (JP)", type: "number", min: 0 },
  { k: "tp", label: "Tujuan pembelajaran", type: "textarea", rows: 3 },
  { k: "pembuka", label: "Kegiatan pembuka", type: "textarea", rows: 3, ph: "Salam, doa, apersepsi, motivasi" },
  { k: "inti", label: "Kegiatan inti", type: "textarea", rows: 5, ph: "Langkah-langkah pembelajaran" },
  { k: "penutup", label: "Kegiatan penutup", type: "textarea", rows: 3, ph: "Refleksi, kesimpulan, tindak lanjut" },
  { k: "asesmen", label: "Asesmen", type: "textarea", rows: 3, ph: "Diagnostik, formatif, sumatif" },
  { k: "media", label: "Media dan sumber belajar", type: "textarea", rows: 2 },
  { k: "tautan", label: "Tautan berkas (opsional)", type: "url", ph: "https://" },
];

const modulIsi = (m) =>
  MODUL_KOLOM.filter((f) => !["judul", "mapel", "fase", "jp"].includes(f.k) && m[f.k])
    .map((f) => {
      if (f.k === "tautan") {
        const u = tautanAman(m.tautan);
        return u
          ? `<div class="detail-block"><h3>Tautan berkas</h3><p><a class="link" href="${esc(
              u
            )}" target="_blank" rel="noopener">${esc(u)}</a></p></div>`
          : "";
      }
      return `<div class="detail-block"><h3>${esc(f.label)}</h3><p>${esc(m[f.k])}</p></div>`;
    })
    .join("");

function cetakModul(m) {
  const w = window.open("", "_blank");
  if (!w) {
    toast("Izinkan jendela baru untuk mencetak");
    return;
  }
  const info = [m.mapel, m.fase].filter(Boolean).join(", ") + (m.jp ? `, ${m.jp} JP` : "");
  const isi = MODUL_KOLOM.filter((f) => !["judul", "mapel", "fase", "jp"].includes(f.k) && m[f.k])
    .map((f) => {
      if (f.k === "tautan") {
        const u = tautanAman(m.tautan);
        return u ? `<h4>Tautan berkas</h4><p>${esc(u)}</p>` : "";
      }
      return `<h4>${esc(f.label)}</h4><p>${esc(m[f.k]).replace(/\n/g, "<br>")}</p>`;
    })
    .join("");
  w.document.write(
    `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${esc(m.judul)}</title><style>body{font-family:Georgia,serif;max-width:720px;margin:40px auto;padding:0 20px;color:#12283c;line-height:1.6}h1{font-size:24px;margin:0 0 4px;font-weight:600}.info{color:#46607a;margin:0 0 24px;font-family:system-ui,sans-serif;font-size:13px}h4{margin:18px 0 4px;font-size:14px;font-family:system-ui,sans-serif;font-weight:600;color:#0369a1}p{margin:0;white-space:normal}</style></head><body><h1>${esc(
      m.judul
    )}</h1><p class="info">${esc(info)}${
      S.profil.nama ? ` · ${esc(S.profil.nama)}` : ""
    }${S.profil.sekolah ? `, ${esc(S.profil.sekolah)}` : ""}</p>${isi}</body></html>`
  );
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 300);
}

PAGES.modul = () => {
  const tombol = `<button type="button" class="btn" data-act="tambahModul">${ic("tambah")}Tambah modul</button>`;
  const h = head("Modul ajar", "Bank modul ajar yang bisa dipakai ulang", tombol);
  if (!S.modul.length)
    return (
      h +
      emptyView(
        "modul",
        "Belum ada modul ajar",
        "Simpan modul ajar Anda: judul, fase, tujuan pembelajaran, langkah kegiatan, dan asesmen.",
        tombol
      )
    );
  return (
    h +
    `<div class="card-grid">${S.modul
      .map(
        (m) => `<article class="panel module-card">
        <div class="module-main">
          <h2>${esc(m.judul)}</h2>
          <p class="muted">${esc([m.mapel, m.fase].filter(Boolean).join(", "))}${
            m.jp ? ` · ${esc(m.jp)} JP` : ""
          }</p>
          ${m.tp ? `<p class="module-tp">${esc(m.tp)}</p>` : ""}
        </div>
        <div class="card-actions">
          <button type="button" class="tag tag-btn tag-${
            m.status === "Draf" ? "neutral" : "good"
          }" data-act="putarModul" data-id="${m.id}" title="Ubah status">${esc(m.status)}</button>
          <span class="spacer"></span>
          <button type="button" class="btn ghost sm" data-act="bukaModul" data-id="${m.id}">Buka</button>
          <button type="button" class="icon-btn icon-danger" data-act="hapusModul" data-id="${
            m.id
          }" aria-label="Hapus modul ${esc(m.judul)}" title="Hapus">${ic("hapus")}</button>
        </div>
      </article>`
      )
      .join("")}</div>`
  );
};

function tambahModul() {
  ask(
    "Tambah modul ajar",
    MODUL_KOLOM,
    (o) => {
      if (!o.judul) {
        toast("Isi judul modul");
        return false;
      }
      S.modul.push({ id: uid(), status: "Draf", ...o });
      simpan();
      render();
    },
    { size: "wide" }
  );
}

function editModul(m) {
  ask(
    "Edit modul ajar",
    MODUL_KOLOM.map((f) => ({ ...f, value: m[f.k] })),
    (o) => {
      if (!o.judul) {
        toast("Isi judul modul");
        return false;
      }
      Object.assign(m, o);
      simpan();
      render();
      toast("Modul tersimpan");
    },
    { size: "wide" }
  );
}

ACTIONS.tambahModul = tambahModul;

ACTIONS.bukaModul = async (el, data) => {
  const m = S.modul.find((x) => x.id === data.id);
  if (!m) return;
  const info = [m.mapel, m.fase].filter(Boolean).join(", ") + (m.jp ? `, ${m.jp} JP` : "");
  const isi = modulIsi(m) || '<p class="dlg-text">Belum ada isi. Tekan Edit untuk melengkapi tujuan, langkah kegiatan, dan asesmen.</p>';
  const choice = await dialogPilih({
    title: m.judul,
    html: `<p class="detail-meta">${esc(info)}</p><div class="detail-list">${isi}</div>`,
    actions: [
      { label: "Tutup", value: "tutup", kind: "ghost" },
      { label: "Cetak", value: "cetak", kind: "ghost" },
      { label: "Edit", value: "edit", kind: "primary" },
    ],
    size: "wide",
  });
  if (choice === "edit") editModul(m);
  else if (choice === "cetak") cetakModul(m);
};

ACTIONS.putarModul = (el, data) => {
  const m = S.modul.find((x) => x.id === data.id);
  if (!m) return;
  m.status = putar(["Draf", "Siap dipakai"], m.status);
  simpan();
  render();
};

ACTIONS.hapusModul = async (el, data) => {
  const m = S.modul.find((x) => x.id === data.id);
  if (!m) return;
  const ok = await konfirmasi(`Hapus modul ${m.judul}?`);
  if (!ok) return;
  S.modul = S.modul.filter((x) => x.id !== data.id);
  simpan();
  render();
};

/* ---------- Peta kurikulum ---------- */

const petaKind = (status) => (status === "Selesai" ? "good" : status === "Berjalan" ? "info" : "neutral");

PAGES.peta = () => {
  const tombol = `<button type="button" class="btn" data-act="tambahPeta">${ic("tambah")}Tambah bab</button>`;
  const h = head("Peta kurikulum", "Alur materi dan tujuan pembelajaran per semester", tombol);
  if (!S.peta.length)
    return (
      h +
      emptyView(
        "peta",
        "Belum ada peta kurikulum",
        "Susun bab atau materi per semester beserta tujuan pembelajaran, alokasi JP, dan bulan pelaksanaan.",
        tombol
      )
    );
  return (
    h +
    [1, 2]
      .map((sm) => {
        const list = S.peta.filter((p) => +p.semester === sm);
        if (!list.length) return "";
        const selesai = list.filter((p) => p.status === "Selesai").length;
        return `<section class="panel section-panel">
          <div class="panel-head">
            <div><h2>Semester ${sm}</h2><p class="muted">${selesai} dari ${list.length} bab selesai</p></div>
            <div class="panel-progress">${progress(Math.round((selesai / list.length) * 100))}</div>
          </div>
          <div class="table-wrap flat"><table><thead><tr><th>Bab atau materi</th><th>Tujuan pembelajaran</th><th class="num">JP</th><th>Bulan</th><th>Status</th><th class="actions-col"><span class="sr-only">Aksi</span></th></tr></thead><tbody>${list
            .map(
              (p) => `<tr><td>${esc(p.bab)}</td><td>${esc(p.tp || "–")}</td><td class="num tnum">${esc(
                p.jp || "–"
              )}</td><td>${esc(p.bulan || "–")}</td><td>${tagButton(
                p.status,
                petaKind(p.status),
                "putarPeta",
                `data-id="${p.id}"`,
                "Ubah status"
              )}</td><td class="row-actions"><button type="button" class="icon-btn icon-danger" data-act="hapusPeta" data-id="${
                p.id
              }" aria-label="Hapus bab ${esc(p.bab)}" title="Hapus">${ic("hapus")}</button></td></tr>`
            )
            .join("")}</tbody></table></div>
        </section>`;
      })
      .join("")
  );
};

ACTIONS.tambahPeta = () =>
  ask(
    "Tambah bab atau materi",
    [
      {
        k: "semester",
        label: "Semester",
        type: "select",
        options: [
          [1, "Semester 1 (ganjil)"],
          [2, "Semester 2 (genap)"],
        ],
      },
      { k: "bab", label: "Bab atau materi", ph: "Contoh: Bilangan Bulat" },
      { k: "tp", label: "Tujuan pembelajaran", type: "textarea", rows: 3 },
      { k: "jp", label: "Alokasi JP", type: "number", min: 0 },
      { k: "bulan", label: "Bulan pelaksanaan", ph: "Contoh: Agustus" },
    ],
    (o) => {
      if (!o.bab) {
        toast("Isi nama bab");
        return false;
      }
      S.peta.push({
        id: uid(),
        semester: +o.semester,
        bab: o.bab,
        tp: o.tp,
        jp: o.jp,
        bulan: o.bulan,
        status: "Belum",
      });
      simpan();
      render();
    }
  );

ACTIONS.putarPeta = (el, data) => {
  const p = S.peta.find((x) => x.id === data.id);
  if (!p) return;
  p.status = putar(["Belum", "Berjalan", "Selesai"], p.status);
  simpan();
  render();
};

ACTIONS.hapusPeta = async (el, data) => {
  const ok = await konfirmasi("Hapus bab ini?");
  if (!ok) return;
  S.peta = S.peta.filter((p) => p.id !== data.id);
  simpan();
  render();
};

/* ---------- Jurnal mengajar ---------- */

PAGES.jurnal = () => {
  const tombol = `<button type="button" class="btn ghost" data-act="cetakHalaman">${ic(
    "cetak"
  )}Cetak</button><button type="button" class="btn" data-act="tambahJurnal">${ic("tambah")}Tulis jurnal</button>`;
  const h = head("Jurnal mengajar", "Catatan harian kegiatan pembelajaran", tombol);
  if (!S.jurnal.length)
    return (
      h +
      emptyView(
        "jurnal",
        "Belum ada jurnal",
        "Tulis jurnal setelah mengajar: tujuan pembelajaran, kegiatan, dan refleksi.",
        `<button type="button" class="btn" data-act="tambahJurnal">${ic("tambah")}Tulis jurnal</button>`
      )
    );
  return (
    h +
    S.jurnal
      .slice()
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
      .map(
        (j) => `<article class="panel journal-card">
        <header class="journal-head"><h2>${esc(kelasNama(j.kelasId))}, ${fmt(j.tanggal)}</h2><button type="button" class="icon-btn icon-danger" data-act="hapusJurnal" data-id="${
          j.id
        }" aria-label="Hapus jurnal ${esc(kelasNama(j.kelasId))} ${fmt(j.tanggal)}" title="Hapus">${ic(
          "hapus"
        )}</button></header>
        <dl class="journal-dl">${
          j.tp ? `<div><dt>Tujuan pembelajaran</dt><dd>${esc(j.tp)}</dd></div>` : ""
        }${j.kegiatan ? `<div><dt>Kegiatan</dt><dd>${esc(j.kegiatan)}</dd></div>` : ""}${
          j.refleksi ? `<div><dt>Refleksi dan tindak lanjut</dt><dd>${esc(j.refleksi)}</dd></div>` : ""
        }</dl>
      </article>`
      )
      .join("")
  );
};

ACTIONS.tambahJurnal = () => {
  if (!S.kelas.length) {
    toast("Tambahkan kelas terlebih dahulu");
    location.hash = "#kelas";
    return;
  }
  ask("Tulis jurnal mengajar", [
    { k: "tanggal", label: "Tanggal", type: "date", value: iso(new Date()) },
    { k: "kelasId", label: "Kelas", type: "select", options: kelasOpts() },
    { k: "tp", label: "Tujuan pembelajaran", type: "textarea", rows: 2 },
    { k: "kegiatan", label: "Kegiatan pembelajaran", type: "textarea", rows: 3 },
    { k: "refleksi", label: "Refleksi dan tindak lanjut", type: "textarea", rows: 3 },
  ], (o) => {
    S.jurnal.push({
      id: uid(),
      tanggal: o.tanggal || iso(new Date()),
      kelasId: o.kelasId || S.kelas[0].id,
      tp: o.tp,
      kegiatan: o.kegiatan,
      refleksi: o.refleksi,
    });
    simpan();
    render();
  });
};

ACTIONS.hapusJurnal = async (el, data) => {
  const ok = await konfirmasi("Hapus jurnal ini?");
  if (!ok) return;
  S.jurnal = S.jurnal.filter((j) => j.id !== data.id);
  simpan();
  render();
};

ACTIONS.cetakHalaman = () => window.print();
