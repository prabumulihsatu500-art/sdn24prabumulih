import { unduhExcel } from "./excel.js";
import {
  S,
  UI,
  iso,
  fmt,
  angka,
  esc,
  uid,
  render,
  PAGES,
  ACTIONS,
  CHANGES,
  kelasNama,
  siswaNama,
  kelasOpts,
  kid,
  selKelas,
  butuhKelas,
  kelasWarna,
} from "./state.js";
import { ic, head, emptyView, progress, toast, ask, konfirmasi } from "./ui.js";
import { simpan } from "./store.js";

/* ---------- Kelas ---------- */

const mapelSD = ["Agama", "PKn", "Bahasa Indonesia", "IPAS", "PJOK", "Seni", "Matematika", "Bahasa Inggris"];

function unikMapel(nama) {
  const hasil = new Map();
  for (const item of nama) {
    const label = item?.trim().replace(/\s+/g, " ");
    if (label && !hasil.has(label.toLowerCase())) hasil.set(label.toLowerCase(), label);
  }
  return [...hasil.values()];
}

function daftarMapel(k) {
  return unikMapel([...(k.daftarMapel || [k.mapel]),
    ...S.asesmen.filter((a) => a.kelasId === k.id).map(mapelAsesmen)]);
}

const isianMapel = (daftar) => ({
  k: "daftar", type: "textarea", rows: 5, label: "Mata pelajaran",
  value: daftar.join("\n"), hint: "Satu per baris atau pisahkan dengan koma. Mapel yang memiliki asesmen tetap muncul.",
});
const bacaMapel = (teks) => unikMapel(teks.split(/[,;\n]/));

ACTIONS.aturMapel = (el, { id }) => {
  const k = S.kelas.find((x) => x.id === id);
  if (!k) return;
  ask("Atur mata pelajaran", [isianMapel(daftarMapel(k))], ({ daftar }) => {
    k.daftarMapel = bacaMapel(daftar);
    simpan();
    render();
  });
};

PAGES.kelas = () => {
  const h = head(
    "Kelas",
    "Satu daftar siswa untuk semua mata pelajaran di kelas.",
    `<button type="button" class="btn" data-act="tambahKelas">${ic("tambah")}Tambah kelas</button>`
  );
  if (!S.kelas.length)
    return (
      h +
      emptyView(
        "kelas",
        "Belum ada kelas",
        "Mulai dengan menambahkan kelas pertama. Anda juga bisa memuat data contoh untuk mencoba semua fitur.",
        `<button type="button" class="btn" data-act="tambahKelas">${ic("tambah")}Tambah kelas</button><button type="button" class="btn ghost" data-act="muatContoh">Muat data contoh</button>`
      )
    );
  return (
    h +
    `<div class="card-grid">${S.kelas
      .map((k) => {
        const jumlah = S.siswa.filter((s) => s.kelasId === k.id).length;
        return `<article class="panel class-card ${kelasWarna(k.id)}">
          <div><h2><span class="class-dot"></span>${esc(k.nama)}</h2><p class="muted">${esc(daftarMapel(k).join(", ") || "Belum ada mapel")} · ${jumlah} siswa</p></div>
          <div class="card-actions" style="flex-wrap:wrap">
            <button type="button" class="btn ghost sm" data-act="aturMapel" data-id="${esc(k.id)}">Atur mapel</button>
            <button type="button" class="btn ghost sm" data-act="bukaSiswa" data-id="${k.id}">Lihat siswa</button>
            <button type="button" class="icon-btn icon-danger" data-act="hapusKelas" data-id="${k.id}" aria-label="Hapus kelas ${esc(k.nama)}" title="Hapus kelas">${ic("hapus")}</button>
          </div>
        </article>`;
      })
      .join("")}</div>`
  );
};

ACTIONS.tambahKelas = () =>
  ask(
    "Tambah kelas",
    [
      { k: "nama", label: "Nama kelas", ph: "Contoh: 3 A" },
      isianMapel(mapelSD),
    ],
    (o) => {
      if (!o.nama) {
        toast("Isi nama kelas");
        return false;
      }
      UI.kelas = uid();
      S.kelas.push({ id: UI.kelas, nama: o.nama, daftarMapel: bacaMapel(o.daftar) });
      simpan();
      render();
    }
  );

ACTIONS.hapusKelas = async (el, data) => {
  const k = S.kelas.find((x) => x.id === data.id);
  if (!k) return;
  const ok = await konfirmasi(
    `Hapus kelas ${k.nama}?`,
    "Siswa, jadwal, presensi, nilai, penugasan, jurnal, dan denah kelas ini ikut dihapus."
  );
  if (!ok) return;
  S.kelas = S.kelas.filter((x) => x.id !== data.id);
  S.siswa = S.siswa.filter((s) => s.kelasId !== data.id);
  S.jadwal = S.jadwal.filter((j) => j.kelasId !== data.id);
  S.asesmen = S.asesmen.filter((a) => a.kelasId !== data.id);
  S.penugasan = S.penugasan.filter((p) => p.kelasId !== data.id);
  S.jurnal = S.jurnal.filter((j) => j.kelasId !== data.id);
  for (const key of Object.keys(S.presensi)) {
    if (key.startsWith(data.id + "|")) delete S.presensi[key];
  }
  delete S.denah[data.id];
  if (UI.kelas === data.id) UI.kelas = undefined;
  simpan();
  render();
  toast("Kelas dihapus");
};

ACTIONS.bukaSiswa = (el, data) => {
  UI.kelas = data.id;
  location.hash = "#siswa";
};

/* ---------- Siswa ---------- */

PAGES.siswa = () => {
  if (!S.kelas.length) return butuhKelas("Siswa");
  const k = kid();
  const sis = S.siswa.filter((s) => s.kelasId === k);
  const actions = `${selKelas()}<button type="button" class="btn ghost" data-act="tempelSiswa">Tempel daftar nama</button><button type="button" class="btn" data-act="tambahSiswa">${ic("tambah")}Tambah siswa</button>`;
  const h = head("Siswa", `${sis.length} siswa di ${esc(kelasNama(k))}`, actions);
  if (!sis.length)
    return (
      h +
      emptyView(
        "siswa",
        "Kelas ini belum punya siswa",
        "Tambahkan satu per satu, atau tempel daftar nama dari Excel atau Word sekaligus.",
        `<button type="button" class="btn" data-act="tambahSiswa">${ic("tambah")}Tambah siswa</button><button type="button" class="btn ghost" data-act="tempelSiswa">Tempel daftar nama</button>`
      )
    );
  return (
    h +
    `<div class="table-wrap"><table><thead><tr><th class="idx">No</th><th>Nama</th><th>NISN</th><th>Wali dan kontak</th><th class="actions-col"><span class="sr-only">Aksi</span></th></tr></thead><tbody>${sis
      .map(
        (s, i) => `<tr class="${UI.siswaHighlight === s.id ? "row-flash" : ""}">
          <td class="idx">${i + 1}</td>
          <td>${esc(s.nama)}</td>
          <td class="tnum">${esc(s.nisn || "–")}</td>
          <td>${esc(s.wali || "–")}${s.hp ? `<span class="cell-sub tnum">${esc(s.hp)}</span>` : ""}</td>
          <td class="row-actions"><button type="button" class="icon-btn" data-act="ubahSiswa" data-id="${s.id}" aria-label="Ubah data ${esc(s.nama)}" title="Ubah data">${ic("ubah")}</button><button type="button" class="icon-btn icon-danger" data-act="hapusSiswa" data-id="${s.id}" aria-label="Hapus ${esc(s.nama)}" title="Hapus">${ic("hapus")}</button></td>
        </tr>`
      )
      .join("")}</tbody></table></div>`
  );
};

const SISWA_FIELDS = [
  { k: "nama", label: "Nama lengkap" },
  { k: "nisn", label: "NISN (opsional)", inputmode: "numeric" },
  { k: "wali", label: "Nama orang tua atau wali (opsional)" },
  { k: "hp", label: "Nomor HP atau WhatsApp wali (opsional)", type: "tel", ph: "08123456789", inputmode: "tel" },
  { k: "lahir", label: "Tanggal lahir (opsional)", type: "date" },
];

ACTIONS.tambahSiswa = () => {
  if (!kid()) {
    toast("Tambahkan kelas terlebih dahulu");
    return;
  }
  ask("Tambah siswa", SISWA_FIELDS, (o) => {
    if (!o.nama) {
      toast("Isi nama siswa");
      return false;
    }
    S.siswa.push({
      id: uid(),
      kelasId: kid(),
      nama: o.nama,
      nisn: o.nisn,
      wali: o.wali,
      hp: o.hp,
      lahir: o.lahir,
    });
    simpan();
    render();
  });
};

ACTIONS.ubahSiswa = (el, data) => {
  const s = S.siswa.find((x) => x.id === data.id);
  if (!s) return;
  ask(
    "Ubah data siswa",
    SISWA_FIELDS.map((f) => ({ ...f, value: s[f.k] })),
    (o) => {
      if (!o.nama) {
        toast("Isi nama siswa");
        return false;
      }
      Object.assign(s, { nama: o.nama, nisn: o.nisn, wali: o.wali, hp: o.hp, lahir: o.lahir });
      simpan();
      render();
    }
  );
};

ACTIONS.tempelSiswa = () => {
  if (!kid()) {
    toast("Tambahkan kelas terlebih dahulu");
    return;
  }
  ask(
    "Tempel daftar nama",
    [
      {
        k: "daftar",
        label: "Satu nama per baris",
        type: "textarea",
        rows: 8,
        ph: "Ahmad Fauzi\nSiti Nurhaliza",
      },
    ],
    (o) => {
      const names = o.daftar
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean);
      if (!names.length) {
        toast("Daftar masih kosong");
        return false;
      }
      names.forEach((nama) => {
        S.siswa.push({ id: uid(), kelasId: kid(), nama, nisn: "", wali: "", hp: "", lahir: "" });
      });
      simpan();
      render();
      toast(`${names.length} siswa ditambahkan`);
    }
  );
};

ACTIONS.hapusSiswa = async (el, data) => {
  const s = S.siswa.find((x) => x.id === data.id);
  if (!s) return;
  const ok = await konfirmasi(`Hapus ${s.nama}?`, "Data presensi dan nilai siswa ini ikut dihapus.");
  if (!ok) return;
  S.siswa = S.siswa.filter((x) => x.id !== data.id);
  for (const rec of Object.values(S.presensi)) delete rec[data.id];
  for (const a of S.asesmen) delete a.skor[data.id];
  for (const d of Object.values(S.denah)) {
    for (const key of Object.keys(d.kursi || {})) {
      if (d.kursi[key] === data.id) delete d.kursi[key];
    }
  }
  if (UI.pilih === data.id) UI.pilih = null;
  simpan();
  render();
  toast("Siswa dihapus");
};

/* ---------- Presensi ---------- */

const STATUS = [
  ["H", "Hadir"],
  ["S", "Sakit"],
  ["I", "Izin"],
  ["A", "Alpa"],
];

PAGES.presensi = () => {
  if (!S.kelas.length) return butuhKelas("Presensi");
  const k = kid();
  const tgl = UI.tgl || iso(new Date());
  const key = k + "|" + tgl;
  const rec = S.presensi[key] || {};
  const sis = S.siswa.filter((s) => s.kelasId === k);
  const hit = { H: 0, S: 0, I: 0, A: 0 };
  sis.forEach((s) => {
    if (rec[s.id]) hit[rec[s.id]]++;
  });
  const belum = sis.length - hit.H - hit.S - hit.I - hit.A;

  const actions = `${selKelas()}<input type="date" aria-label="Tanggal presensi" value="${tgl}" data-change="pilihTanggalPresensi"><button type="button" class="btn ghost" data-act="semuaHadir">Semua hadir</button>`;
  const h = head(
    "Presensi",
    fmt(tgl, { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    actions
  );
  if (!sis.length)
    return (
      h +
      emptyView(
        "presensi",
        "Kelas ini belum punya siswa",
        "Tambahkan siswa di halaman Siswa untuk mulai mencatat presensi.",
        '<a class="btn" href="#siswa">Buka halaman Siswa</a>'
      )
    );

  return (
    h +
    `<div class="summary-strip summary-presensi">${STATUS.map(
      ([code, label]) => `<div class="summary-item"><b>${hit[code]}</b><span>${label}</span></div>`
    ).join("")}<div class="summary-item"><b>${belum}</b><span>Belum dicatat</span></div></div>
    <div class="table-wrap"><table><thead><tr><th class="idx">No</th><th>Nama</th><th>Kehadiran</th></tr></thead><tbody>${sis
      .map(
        (s, i) => `<tr>
          <td class="idx">${i + 1}</td>
          <td>${esc(s.nama)}</td>
          <td><div class="att-group" role="group" aria-label="Kehadiran ${esc(s.nama)}">${STATUS.map(
            ([code, label]) =>
              `<button type="button" class="att-btn att-${code}${rec[s.id] === code ? " on" : ""}" data-act="hadir" data-key="${esc(
                key
              )}" data-sid="${s.id}" data-code="${code}" aria-pressed="${rec[s.id] === code}" aria-label="${label} ${
                esc(s.nama)
              }" title="${label}">${code}</button>`
          ).join("")}</div></td>
        </tr>`
      )
      .join("")}</tbody></table></div>`
  );
};

CHANGES.pilihTanggalPresensi = (el) => {
  UI.tgl = el.value || undefined;
  render();
};

ACTIONS.hadir = (el, data) => {
  const rec = S.presensi[data.key] || (S.presensi[data.key] = {});
  if (rec[data.sid] === data.code) delete rec[data.sid];
  else rec[data.sid] = data.code;
  simpan();
  render();
};

ACTIONS.semuaHadir = () => {
  const k = kid();
  if (!k) return;
  const key = k + "|" + (UI.tgl || iso(new Date()));
  const rec = S.presensi[key] || (S.presensi[key] = {});
  const sis = S.siswa.filter((s) => s.kelasId === k);
  if (!sis.length) {
    toast("Kelas ini belum punya siswa");
    return;
  }
  sis.forEach((s) => {
    rec[s.id] = "H";
  });
  simpan();
  render();
  toast("Semua siswa ditandai hadir");
};

/* ---------- Nilai ---------- */

CHANGES.filterMapel = (el) => {
  UI.filterMapel = el.value;
  render();
};

PAGES.nilai = () => {
  if (!S.kelas.length) return butuhKelas("Nilai");
  const k = kid();
  const sis = S.siswa.filter((s) => s.kelasId === k);
  const daftar = daftarMapel(S.kelas.find((x) => x.id === k));
  if (!daftar.includes(UI.filterMapel)) UI.filterMapel = "";
  const filter = `<select aria-label="Filter mata pelajaran" data-change="filterMapel"><option value="">Semua mapel</option>
    ${daftar.map((m) => `<option${m === UI.filterMapel ? " selected" : ""}>${esc(m)}</option>`).join("")}</select>`;
  const as = S.asesmen.filter((a) => a.kelasId === k && (!UI.filterMapel ||
    mapelAsesmen(a).replace(/\s+/g, " ").toLowerCase() === UI.filterMapel.toLowerCase()));
  const kk = +S.profil.kktp || 75;
  const rataSiswa = (s) => {
    const v = as.map((a) => a.skor[s.id]).filter((x) => x !== undefined);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  };
  const rs = sis.map(rataSiswa).filter((x) => x !== null);
  const rk = rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : null;
  const bawah = rs.filter((x) => x < kk).length;
  const sub = rk === null ? "Belum ada nilai" : `Rata-rata kelas ${angka(rk)} · ${bawah} siswa di bawah KKTP (${kk})`;

  const actions = `${selKelas()}${filter}<button type="button" class="btn" data-act="tambahAsesmen">${ic("tambah")}Tambah asesmen</button>`;
  const h = head("Nilai", sub, actions);
  if (!sis.length)
    return (
      h +
      emptyView(
        "nilai",
        "Kelas ini belum punya siswa",
        "Tambahkan siswa di halaman Siswa untuk mulai mengisi nilai.",
        '<a class="btn" href="#siswa">Buka halaman Siswa</a>'
      )
    );
  if (!as.length)
    return (
      h +
      emptyView(
        "nilai",
        "Belum ada asesmen",
        "Tambahkan asesmen formatif atau sumatif, lalu isi nilai tiap siswa.",
        `<button type="button" class="btn" data-act="tambahAsesmen">${ic("tambah")}Tambah asesmen</button>`
      )
    );

  return (
    h +
    `<div class="table-wrap"><table class="grade-table"><thead><tr><th>Nama</th>${as
      .map(
        (a) => `<th><div class="grade-th"><div><span class="th-title">${esc(a.nama)}</span><span class="th-sub">${esc(
          a.jenis
        )}, ${fmt(a.tanggal, { day: "numeric", month: "short" })}</span><button type="button" class="btn ghost sm" data-act="ubahMapelAsesmen" data-id="${esc(a.id)}" title="Ubah mata pelajaran">${esc(mapelAsesmen(a) || "Pilih mapel")}</button></div><button type="button" class="icon-btn icon-danger th-del" data-act="hapusAsesmen" data-id="${
          a.id
        }" aria-label="Hapus asesmen ${esc(a.nama)}" title="Hapus asesmen">${ic("hapus")}</button></div></th>`
      )
      .join("")}<th class="num">Rata-rata</th></tr></thead><tbody>${sis
      .map((s) => {
        const r = rataSiswa(s);
        return `<tr><td>${esc(s.nama)}</td>${as
          .map((a) => {
            const v = a.skor[s.id];
            return `<td><input class="score-input${v !== undefined && v < kk ? " low" : ""}" type="number" min="0" max="100" step="0.1" inputmode="decimal" aria-label="Nilai ${esc(
              s.nama
            )} untuk ${esc(a.nama)}" value="${v === undefined ? "" : esc(v)}" data-change="ubahSkor" data-aid="${
              a.id
            }" data-sid="${s.id}"></td>`;
          })
          .join("")}<td class="num rata${r !== null && r < kk ? " text-neg" : ""}">${
          r === null ? "–" : angka(r)
        }</td></tr>`;
      })
      .join("")}</tbody></table></div>`
  );
};

ACTIONS.tambahAsesmen = () => {
  if (!kid()) {
    toast("Tambahkan kelas terlebih dahulu");
    return;
  }
  ask(
    "Tambah asesmen",
    [
      { k: "nama", label: "Nama asesmen", ph: "Contoh: Kuis Bilangan Bulat" },
      { k: "mapel", label: "Mata pelajaran", value: UI.filterMapel || "", suggestions: daftarMapel(S.kelas.find((k) => k.id === kid())), ph: "Pilih atau ketik mapel" },
      { k: "jenis", label: "Jenis", type: "select", options: [["Formatif", "Formatif"], ["Sumatif", "Sumatif"]] },
      { k: "tanggal", label: "Tanggal", type: "date", value: iso(new Date()) },
    ],
    (o) => {
      if (!o.nama) {
        toast("Isi nama asesmen");
        return false;
      }
      if (!o.mapel) {
        toast("Pilih mata pelajaran");
        return false;
      }
      if (UI.filterMapel) UI.filterMapel = o.mapel;
      S.asesmen.push({
        mapel: o.mapel,
        id: uid(),
        kelasId: kid(),
        nama: o.nama,
        jenis: o.jenis,
        tanggal: o.tanggal || iso(new Date()),
        skor: {},
      });
      simpan();
      render();
    }
  );
};

CHANGES.ubahSkor = (el, data) => {
  const a = S.asesmen.find((x) => x.id === data.aid);
  if (!a) return;
  const raw = el.value.trim();
  if (raw === "") delete a.skor[data.sid];
  else a.skor[data.sid] = Math.max(0, Math.min(100, Number(raw) || 0));
  simpan();
  render();
};

ACTIONS.hapusAsesmen = async (el, data) => {
  const ok = await konfirmasi("Hapus asesmen ini?", "Semua nilai pada asesmen ini ikut dihapus.");
  if (!ok) return;
  S.asesmen = S.asesmen.filter((a) => a.id !== data.id);
  simpan();
  render();
  toast("Asesmen dihapus");
};

/* ---------- Penugasan ---------- */

PAGES.penugasan = () => {
  if (!S.kelas.length) return butuhKelas("Penugasan");
  const h = head(
    "Penugasan",
    "Tugas siswa dan pengumpulannya",
    `<button type="button" class="btn" data-act="tambahPenugasan">${ic("tambah")}Tambah penugasan</button>`
  );
  if (!S.penugasan.length)
    return (
      h +
      emptyView(
        "penugasan",
        "Belum ada penugasan",
        "Catat tugas atau PR untuk tiap kelas, lalu pantau berapa siswa yang sudah mengumpulkan.",
        `<button type="button" class="btn" data-act="tambahPenugasan">${ic("tambah")}Tambah penugasan</button>`
      )
    );
  const rows = S.penugasan
    .slice()
    .sort((a, b) => (a.tenggat || "9999").localeCompare(b.tenggat || "9999"))
    .map((p) => {
      const tot = S.siswa.filter((s) => s.kelasId === p.kelasId).length;
      const pr = tot ? Math.min(100, Math.round((p.terkumpul / tot) * 100)) : 0;
      return `<tr>
        <td>${esc(p.judul)}</td>
        <td>${esc(kelasNama(p.kelasId))}</td>
        <td class="tnum">${p.tenggat ? fmt(p.tenggat, { day: "numeric", month: "short" }) : "–"}</td>
        <td><div class="collect-cell"><div class="collect-top"><input class="num-input" type="number" min="0" max="${tot}" value="${esc(
          p.terkumpul
        )}" aria-label="Jumlah terkumpul untuk ${esc(
          p.judul
        )}" data-change="ubahTerkumpul" data-id="${p.id}"><span class="muted">dari ${tot}</span></div>${progress(
          pr
        )}</div></td>
        <td><button type="button" class="tag tag-btn tag-${
          p.dinilai ? "good" : "neutral"
        }" data-act="toggleNilaiTugas" data-id="${p.id}">${p.dinilai ? "Sudah dinilai" : "Belum dinilai"}</button></td>
        <td class="row-actions"><button type="button" class="icon-btn icon-danger" data-act="hapusData" data-kol="penugasan" data-id="${
          p.id
        }" data-jenis="penugasan" aria-label="Hapus penugasan ${esc(p.judul)}" title="Hapus">${ic("hapus")}</button></td>
      </tr>`;
    })
    .join("");
  return (
    h +
    `<div class="table-wrap"><table><thead><tr><th>Penugasan</th><th>Kelas</th><th>Tenggat</th><th>Terkumpul</th><th>Penilaian</th><th class="actions-col"><span class="sr-only">Aksi</span></th></tr></thead><tbody>${rows}</tbody></table></div>`
  );
};

ACTIONS.tambahPenugasan = () => {
  if (!S.kelas.length) {
    toast("Tambahkan kelas terlebih dahulu");
    return;
  }
  ask(
    "Tambah penugasan",
    [
      { k: "judul", label: "Judul penugasan", ph: "Contoh: Latihan soal bilangan bulat" },
      { k: "kelasId", label: "Kelas", type: "select", options: kelasOpts() },
      { k: "tenggat", label: "Tenggat", type: "date" },
    ],
    (o) => {
      if (!o.judul) {
        toast("Isi judul penugasan");
        return false;
      }
      S.penugasan.push({
        id: uid(),
        judul: o.judul,
        kelasId: o.kelasId || kid(),
        tenggat: o.tenggat,
        terkumpul: 0,
        dinilai: false,
      });
      simpan();
      render();
    }
  );
};

CHANGES.ubahTerkumpul = (el, data) => {
  const p = S.penugasan.find((x) => x.id === data.id);
  if (!p) return;
  const tot = S.siswa.filter((s) => s.kelasId === p.kelasId).length;
  p.terkumpul = Math.max(0, Math.min(tot, Number(el.value) || 0));
  simpan();
  render();
};

ACTIONS.toggleNilaiTugas = (el, data) => {
  const p = S.penugasan.find((x) => x.id === data.id);
  if (!p) return;
  p.dinilai = !p.dinilai;
  simpan();
  render();
};

ACTIONS.hapusData = async (el, data) => {
  const list = S[data.kol];
  if (!Array.isArray(list)) return;
  const ok = await konfirmasi("Hapus data ini?", data.jenis ? `Data ${data.jenis} ini akan dihapus.` : "Data ini akan dihapus.");
  if (!ok) return;
  S[data.kol] = list.filter((x) => x.id !== data.id);
  simpan();
  render();
  toast("Data dihapus");
};

/* ---------- Denah kursi ---------- */

const denahK = () => {
  const k = kid();
  return S.denah[k] || (S.denah[k] = { baris: 4, kolom: 4, kursi: {} });
};

PAGES.denah = () => {
  if (!S.kelas.length) return butuhKelas("Denah kursi");
  const k = kid();
  const d = denahK();
  const sis = S.siswa.filter((s) => s.kelasId === k);
  const total = d.baris * d.kolom;
  if (UI.pilih && !sis.some((s) => s.id === UI.pilih)) UI.pilih = null;
  const dudukIds = Object.values(d.kursi).filter((id) => sis.some((s) => s.id === id));
  const dudukSet = new Set(dudukIds);
  const tunggu = sis.filter((s) => !dudukSet.has(s.id));

  let cells = "";
  for (let i = 0; i < total; i++) {
    const sid = d.kursi[i];
    const s = sid ? sis.find((x) => x.id === sid) : null;
    const selected = s && UI.pilih === s.id;
    cells += `<button type="button" class="seat${s ? " filled" : ""}${selected ? " selected" : ""}" data-act="tapMeja" data-index="${i}" aria-label="${
      s ? `Kursi ${i + 1}, ${esc(s.nama)}` : `Kursi ${i + 1}, kosong`
    }"${selected ? ' aria-pressed="true"' : ""}><span class="seat-no">${
      i + 1
    }</span>${s ? `<span class="seat-name">${esc(s.nama)}</span>` : '<span class="seat-empty">Kosong</span>'}</button>`;
  }

  const stepper = (field, label) =>
    `<div class="stepper-group"><span class="muted">${label}</span><div class="stepper"><button type="button" class="icon-btn" data-act="ukuranDenah" data-field="${field}" data-delta="-1" aria-label="Kurangi ${label.toLowerCase()}">${ic(
      "kurang"
    )}</button><b>${d[field]}</b><button type="button" class="icon-btn" data-act="ukuranDenah" data-field="${field}" data-delta="1" aria-label="Tambah ${label.toLowerCase()}">${ic(
      "tambah"
    )}</button></div></div>`;

  return (
    head(
      "Denah kursi",
      "Ketuk siswa, lalu ketuk kursi tujuan. Ketuk siswa yang sudah duduk untuk memindahkannya.",
      `${selKelas()}<button type="button" class="btn ghost" data-act="acakDenah">Acak</button><button type="button" class="btn ghost" data-act="kosongkanDenah">Kosongkan</button>`
    ) +
    `<div class="summary-strip">${stepper("baris", "Baris")}${stepper("kolom", "Kolom")}<div class="summary-item"><b>${
      dudukSet.size
    }</b><span>dari ${sis.length} siswa duduk</span></div></div>` +
    (UI.pilih
      ? `<p class="select-note">Terpilih: <b>${esc(siswaNama(UI.pilih))}</b> <button type="button" class="link" data-act="lepasSiswa">Lepas dari kursi</button> <button type="button" class="link" data-act="batalPilih">Batal</button></p>`
      : "") +
    `<div class="board">Papan tulis dan meja guru</div><div class="seat-scroll"><div class="seat-grid ${kelasWarna(k)}" style="--cols:${d.kolom}">${cells}</div></div>` +
    `<section class="panel waiting"><h2>Belum duduk</h2><div class="chip-row">${
      tunggu.length
        ? tunggu
            .map(
              (s) =>
                `<button type="button" class="chip${
                  UI.pilih === s.id ? " on" : ""
                }" data-act="pilihSiswa" data-id="${s.id}" aria-pressed="${UI.pilih === s.id}">${esc(s.nama)}</button>`
            )
            .join("")
        : `<span class="muted">${sis.length ? "Semua siswa sudah mendapat kursi." : "Kelas ini belum punya siswa."}</span>`
    }</div></section>`
  );
};

ACTIONS.pilihSiswa = (el, data) => {
  UI.pilih = UI.pilih === data.id ? null : data.id;
  render();
};

ACTIONS.batalPilih = () => {
  UI.pilih = null;
  render();
};

ACTIONS.tapMeja = (el, data) => {
  const d = denahK();
  const i = Number(data.index);
  const sel = UI.pilih;
  if (sel) {
    const asal = Object.keys(d.kursi).find((x) => d.kursi[x] === sel);
    const tujuan = d.kursi[i];
    if (asal !== undefined) {
      if (tujuan) d.kursi[asal] = tujuan;
      else delete d.kursi[asal];
    }
    d.kursi[i] = sel;
    UI.pilih = null;
    simpan();
  } else if (d.kursi[i]) {
    UI.pilih = d.kursi[i];
  }
  render();
};

ACTIONS.lepasSiswa = () => {
  const d = denahK();
  for (const key of Object.keys(d.kursi)) {
    if (d.kursi[key] === UI.pilih) delete d.kursi[key];
  }
  UI.pilih = null;
  simpan();
  render();
};

ACTIONS.ukuranDenah = (el, data) => {
  const d = denahK();
  d[data.field] = Math.max(1, Math.min(10, d[data.field] + Number(data.delta)));
  const total = d.baris * d.kolom;
  for (const key of Object.keys(d.kursi)) {
    if (+key >= total) delete d.kursi[key];
  }
  simpan();
  render();
};

ACTIONS.kosongkanDenah = async () => {
  const ok = await konfirmasi("Kosongkan denah?", "Semua siswa akan dilepas dari kursinya.", {
    label: "Kosongkan",
    danger: false,
  });
  if (!ok) return;
  denahK().kursi = {};
  UI.pilih = null;
  simpan();
  render();
};

ACTIONS.acakDenah = () => {
  const d = denahK();
  const k = kid();
  const ids = S.siswa.filter((s) => s.kelasId === k).map((s) => s.id);
  const total = d.baris * d.kolom;
  if (!ids.length) {
    toast("Kelas ini belum punya siswa");
    return;
  }
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  d.kursi = {};
  ids.slice(0, total).forEach((id, i) => {
    d.kursi[i] = id;
  });
  if (ids.length > total) toast(`Kursi kurang ${ids.length - total}. Tambah baris atau kolom.`);
  simpan();
  render();
};

/* ---------- Leger ---------- */

function mapelAsesmen(a) {
  return a.mapel?.trim() || S.kelas.find((k) => k.id === a.kelasId)?.mapel?.trim() || "";
}

ACTIONS.ubahMapelAsesmen = (el, { id }) => {
  const a = S.asesmen.find((item) => item.id === id);
  if (!a) return;
  ask("Ubah mata pelajaran", [
    { k: "mapel", label: "Mata pelajaran", value: mapelAsesmen(a), suggestions: daftarMapel(S.kelas.find((k) => k.id === a.kelasId)) },
  ], ({ mapel }) => {
    if (!mapel) {
      toast("Isi mata pelajaran");
      return false;
    }
    a.mapel = mapel;
    if (UI.filterMapel) UI.filterMapel = mapel;
    simpan();
    render();
  });
};

function semester(tanggal) {
  if (!tanggal) return "";
  const genap = Number(tanggal.slice(5, 7)) <= 6;
  const tahun = Number(tanggal.slice(0, 4)) - Number(genap);
  return `${tahun}/${tahun + 1} · ${genap ? "Genap" : "Ganjil"}`;
}

CHANGES.semesterLeger = (el) => {
  UI.semesterLeger = el.value;
  render();
};

function rekapLeger() {
  const k = kid();
  const siswa = S.siswa.filter((s) => s.kelasId === k);
  const semua = S.asesmen.filter((a) => a.kelasId === k);
  const hari = Object.keys(S.presensi).filter((key) => key.startsWith(k + "|"));
  const periode = [...new Set([...semua.map((a) => semester(a.tanggal)), ...hari.map((x) => semester(x.split("|")[1]))])].filter(Boolean).sort().reverse();
  const pilih = UI.semesterLeger || "";
  if (pilih && !periode.includes(pilih)) periode.unshift(pilih);
  const cocok = (tgl) => !pilih || semester(tgl) === pilih;
  const presensi = hari.filter((x) => cocok(x.split("|")[1])).map((key) => S.presensi[key]);
  const grup = new Map();
  const kelas = S.kelas.find((x) => x.id === k);
  for (const nama of unikMapel(kelas.daftarMapel || [kelas.mapel])) {
    grup.set(nama.toLowerCase(), { nama, daftar: [] });
  }
  let belum = 0;
  for (const a of semua.filter((a) => cocok(a.tanggal))) {
    const nama = mapelAsesmen(a).replace(/\s+/g, " ");
    if (!nama) {
      belum++;
      continue;
    }
    const key = nama.toLowerCase();
    if (!grup.has(key)) grup.set(key, { nama, daftar: [] });
    grup.get(key).daftar.push(a);
  }
  const mapel = [...grup.values()];
  const bulat = (n) => Math.round(n * 10) / 10;
  const jumlah = (data) => data.reduce((sum, n) => sum + n, 0);
  const hasil = siswa.map((s) => {
    const nilai = mapel.map(({ daftar }) => {
      const isi = daftar.map((a) => a.skor[s.id]).filter(Number.isFinite);
      return isi.length ? bulat(jumlah(isi) / isi.length) : null;
    });
    const isi = nilai.filter(Number.isFinite);
    const total = isi.length ? bulat(jumlah(isi)) : null;
    const rata = isi.length ? bulat(total / isi.length) : null;
    const absen = ["H", "S", "I", "A"].map((kode) => presensi.filter((p) => p[s.id] === kode).length);
    return { nama: s.nama, nilai, total, rata, absen, lengkap: isi.length > 0 && isi.length === mapel.length };
  });
  const lengkap = hasil.filter((s) => s.lengkap);
  const baris = hasil.map((s) => {
    const peringkat = s.lengkap ? 1 + lengkap.filter((x) => x.rata > s.rata).length : null;
    return [s.nama, ...s.nilai, s.total, s.rata, peringkat, ...s.absen];
  });
  const kolom = ["Nama siswa", ...mapel.map((m) => m.nama), "Jumlah", "Rata-rata", "Peringkat", "Hadir", "Sakit", "Izin", "Alpa"];
  const judul = [S.profil.sekolah, kelasNama(k), pilih || "Semua periode"].filter(Boolean).join(" · ");
  return { periode, pilih, judul, kolom, baris, belum, jumlahMapel: mapel.length };
}

ACTIONS.excelLeger = () => {
  const { judul, kolom, baris } = rekapLeger();
  unduhExcel([["Leger", judul], kolom, ...baris], "Leger-" + judul.replace(/[^a-z0-9]+/gi, "-"));
};
ACTIONS.cetakLeger = () => window.print();

PAGES.leger = () => {
  if (!S.kelas.length) return butuhKelas("Leger");
  const { periode, pilih, judul, kolom, baris, belum, jumlahMapel } = rekapLeger();
  const filter = `<select aria-label="Semester leger" data-change="semesterLeger"><option value="">Semua periode</option>
    ${periode.map((p) => `<option${p === pilih ? " selected" : ""}>${esc(p)}</option>`).join("")}</select>`;
  const tombol = baris.length ? `<button class="btn ghost" data-act="cetakLeger">Cetak / PDF</button>
    <button class="btn" data-act="excelLeger">${ic("unduh")}Excel</button>` : "";
  const h = head("Leger", esc(judul), selKelas() + filter + '<a class="btn ghost" href="#nilai">Buka Nilai</a>' + tombol);
  if (!baris.length) return h + emptyView("leger", "Belum ada siswa", "Tambahkan siswa ke kelas ini terlebih dahulu.");
  const pesan = belum ? `<p class="note">${belum} asesmen belum dihitung. Klik “Pilih mapel” di menu Nilai untuk melengkapinya.</p>` : "";
  const tampil = (n, i) => n === null ? "–" : i === 0 ? esc(n) : i <= jumlahMapel + 2 ? angka(n) : n;
  return h + pesan + `<p class="note">${jumlahMapel ? "Setiap mapel berbobot sama. Nilai kosong (–) diabaikan. Peringkat hanya untuk siswa yang memiliki nilai di semua mapel. Rata-rata yang sama mendapat peringkat yang sama." : "Belum ada nilai per mapel. Lengkapi asesmen di menu Nilai atau periksa semester."}</p>
    <div class="table-wrap leger"><table class="grade-table"><thead><tr>
    ${kolom.map((nama, i) => `<th scope="col" class="${i ? "num" : ""}">${esc(nama)}</th>`).join("")}</tr></thead>
    <tbody>${baris.map((row) => `<tr>${row.map((n, i) => `<td class="${i ? "num" : ""}${i === jumlahMapel + 2 ? " rata" : ""}">${tampil(n, i)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
};
