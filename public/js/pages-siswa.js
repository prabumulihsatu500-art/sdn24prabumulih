import {
  S,
  iso,
  fmt,
  esc,
  uid,
  render,
  PAGES,
  ACTIONS,
  kelasNama,
  siswaNama,
  siswaOpts,
  butuhSiswa,
  putar,
} from "./state.js";
import { ic, head, emptyView, tag, tagButton, toast, ask, konfirmasi } from "./ui.js";
import { simpan } from "./store.js";

/* ---------- Perilaku dan karakter ---------- */

PAGES.perilaku = () => {
  if (!S.siswa.length) return butuhSiswa("Perilaku dan karakter");
  const tombol = `<button type="button" class="btn" data-act="tambahPerilaku">${ic("tambah")}Catat perilaku</button>`;
  const h = head("Perilaku dan karakter", "Catatan sikap positif dan hal yang perlu diperhatikan", tombol);
  if (!S.perilaku.length)
    return (
      h +
      emptyView(
        "perilaku",
        "Belum ada catatan",
        "Catat sikap positif maupun hal yang perlu ditindaklanjuti, lengkap dengan tindak lanjutnya.",
        tombol
      )
    );
  const pos = S.perilaku.filter((p) => p.jenis === "Positif").length;
  const rows = S.perilaku
    .slice()
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
    .map(
      (p) => `<tr>
        <td class="tnum">${fmt(p.tanggal, { day: "numeric", month: "short" })}</td>
        <td>${esc(siswaNama(p.siswaId))}</td>
        <td>${tag(p.jenis === "Positif" ? "Positif" : "Perlu perhatian", p.jenis === "Positif" ? "good" : "warn")}</td>
        <td>${esc(p.catatan)}</td>
        <td>${esc(p.tindak || "–")}</td>
        <td class="row-actions"><button type="button" class="icon-btn icon-danger" data-act="hapusPerilaku" data-id="${
          p.id
        }" aria-label="Hapus catatan ${esc(siswaNama(p.siswaId))}" title="Hapus">${ic("hapus")}</button></td>
      </tr>`
    )
    .join("");
  return (
    h +
    `<div class="summary-strip summary-perilaku"><div class="summary-item"><b>${pos}</b><span>Positif</span></div><div class="summary-item"><b>${
      S.perilaku.length - pos
    }</b><span>Perlu perhatian</span></div></div>
    <div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Siswa</th><th>Jenis</th><th>Catatan</th><th>Tindak lanjut</th><th class="actions-col"><span class="sr-only">Aksi</span></th></tr></thead><tbody>${rows}</tbody></table></div>`
  );
};

ACTIONS.tambahPerilaku = () => {
  if (!S.siswa.length) {
    toast("Tambahkan siswa terlebih dahulu");
    return;
  }
  ask("Catat perilaku", [
    { k: "siswaId", label: "Siswa", type: "select", options: siswaOpts() },
    { k: "tanggal", label: "Tanggal", type: "date", value: iso(new Date()) },
    {
      k: "jenis",
      label: "Jenis",
      type: "select",
      options: [
        ["Positif", "Positif"],
        ["Perhatian", "Perlu perhatian"],
      ],
    },
    { k: "catatan", label: "Catatan", type: "textarea", rows: 3 },
    { k: "tindak", label: "Tindak lanjut (opsional)" },
  ], (o) => {
    if (!o.catatan) {
      toast("Isi catatan");
      return false;
    }
    S.perilaku.push({
      id: uid(),
      siswaId: o.siswaId,
      tanggal: o.tanggal || iso(new Date()),
      jenis: o.jenis,
      catatan: o.catatan,
      tindak: o.tindak,
    });
    simpan();
    render();
  });
};

ACTIONS.hapusPerilaku = async (el, data) => {
  const ok = await konfirmasi("Hapus catatan perilaku ini?");
  if (!ok) return;
  S.perilaku = S.perilaku.filter((p) => p.id !== data.id);
  simpan();
  render();
};

/* ---------- Pendampingan ---------- */

PAGES.bantuan = () => {
  if (!S.siswa.length) return butuhSiswa("Pendampingan");
  const tombol = `<button type="button" class="btn" data-act="tambahBantuan">${ic("tambah")}Tambah rencana</button>`;
  const h = head("Pendampingan", "Rencana bantuan bagi siswa yang membutuhkan", tombol);
  if (!S.bantuan.length)
    return (
      h +
      emptyView(
        "bantuan",
        "Belum ada rencana pendampingan",
        "Catat siswa yang perlu didampingi, fokusnya, dan langkah yang akan Anda lakukan.",
        tombol
      )
    );
  const order = ["Aktif", "Pantau", "Selesai"];
  const kind = (s) => (s === "Aktif" ? "accent" : s === "Pantau" ? "warn" : "good");
  return (
    h +
    `<div class="card-grid">${S.bantuan
      .slice()
      .sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status))
      .map(
        (b) => `<article class="panel support-card">
        <div class="module-main">
          <h2>${esc(siswaNama(b.siswaId))}</h2>
          <p class="muted">${esc(b.fokus)}</p>
          ${b.rencana ? `<p class="support-plan">${esc(b.rencana)}</p>` : ""}
        </div>
        <div class="card-actions">
          ${tagButton(b.status, kind(b.status), "putarBantuan", `data-id="${b.id}"`, "Ubah status")}
          <span class="spacer"></span>
          <button type="button" class="icon-btn icon-danger" data-act="hapusBantuan" data-id="${
            b.id
          }" aria-label="Hapus rencana pendampingan ${esc(siswaNama(b.siswaId))}" title="Hapus">${ic("hapus")}</button>
        </div>
      </article>`
      )
      .join("")}</div>`
  );
};

ACTIONS.tambahBantuan = () => {
  if (!S.siswa.length) {
    toast("Tambahkan siswa terlebih dahulu");
    return;
  }
  ask("Tambah rencana pendampingan", [
    { k: "siswaId", label: "Siswa", type: "select", options: siswaOpts() },
    { k: "fokus", label: "Fokus pendampingan", ph: "Contoh: Membaca lancar, literasi numerasi" },
    { k: "rencana", label: "Rencana langkah", type: "textarea", rows: 4 },
  ], (o) => {
    if (!o.fokus) {
      toast("Isi fokus pendampingan");
      return false;
    }
    S.bantuan.push({ id: uid(), siswaId: o.siswaId, fokus: o.fokus, rencana: o.rencana, status: "Aktif" });
    simpan();
    render();
  });
};

ACTIONS.putarBantuan = (el, data) => {
  const b = S.bantuan.find((x) => x.id === data.id);
  if (!b) return;
  b.status = putar(["Aktif", "Pantau", "Selesai"], b.status);
  simpan();
  render();
};

ACTIONS.hapusBantuan = async (el, data) => {
  const ok = await konfirmasi("Hapus rencana pendampingan ini?");
  if (!ok) return;
  S.bantuan = S.bantuan.filter((b) => b.id !== data.id);
  simpan();
  render();
};

/* ---------- Ulang tahun ---------- */

PAGES.ultah = () => {
  if (!S.siswa.length) return butuhSiswa("Ulang tahun");
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const ada = S.siswa
    .filter((s) => s.lahir)
    .map((s) => {
      const lahir = new Date(s.lahir + "T00:00:00");
      let next = new Date(today.getFullYear(), lahir.getMonth(), lahir.getDate());
      if (next < today) next = new Date(today.getFullYear() + 1, lahir.getMonth(), lahir.getDate());
      const sisa = Math.round((next - today) / 864e5);
      return { s, next, sisa, umur: next.getFullYear() - lahir.getFullYear() };
    })
    .sort((a, b) => a.sisa - b.sisa);
  const tanpa = S.siswa.filter((s) => !s.lahir);

  const rows = ada
    .map(
      (x) => `<div class="list-row"><span class="row-date tnum">${x.next.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
      })}</span><div class="row-main"><strong>${esc(x.s.nama)}</strong><small>${esc(
        kelasNama(x.s.kelasId)
      )}, menjadi ${x.umur} tahun</small></div>${
        x.sisa === 0 ? '<span class="tag tag-accent">Hari ini</span>' : `<span class="muted tnum">${x.sisa} hari lagi</span>`
      }</div>`
    )
    .join("");

  return (
    head("Ulang tahun", "Tanggal lahir siswa, diurutkan dari yang terdekat") +
    (ada.length
      ? `<section class="panel"><div class="list-rows">${rows}</div></section>`
      : emptyView("ultah", "Belum ada tanggal lahir", "Isi tanggal lahir siswa di bawah ini atau lewat halaman Siswa.")) +
    (tanpa.length
      ? `<section class="panel"><h2>Tanggal lahir belum diisi</h2><div class="chip-row">${tanpa
          .map(
            (s) =>
              `<button type="button" class="chip" data-act="isiLahir" data-id="${s.id}">${esc(s.nama)}</button>`
          )
          .join("")}</div></section>`
      : "")
  );
};

ACTIONS.isiLahir = (el, data) => {
  const s = S.siswa.find((x) => x.id === data.id);
  if (!s) return;
  ask(`Tanggal lahir ${s.nama}`, [{ k: "lahir", label: "Tanggal lahir", type: "date", value: s.lahir || "" }], (o) => {
    if (!o.lahir) {
      toast("Pilih tanggal");
      return false;
    }
    s.lahir = o.lahir;
    simpan();
    render();
  });
};

/* ---------- Komunikasi wali ---------- */

const WA = {
  "Pemberitahuan ketidakhadiran":
    "Selamat pagi, Bapak/Ibu{wali}. Kami menginformasikan bahwa {nama} tidak hadir di sekolah hari ini. Mohon konfirmasi alasannya. Terima kasih. {guru}",
  "Apresiasi perkembangan":
    "Selamat siang, Bapak/Ibu{wali}. Kami ingin menyampaikan bahwa {nama} menunjukkan perkembangan yang baik di kelas. Terima kasih atas dukungan Bapak/Ibu. {guru}",
  "Undangan pertemuan":
    "Selamat siang, Bapak/Ibu{wali}. Kami mengundang Bapak/Ibu untuk berdiskusi mengenai perkembangan {nama} di sekolah. Mohon informasi waktu yang sesuai. Terima kasih. {guru}",
  "Pengingat tugas":
    "Selamat siang, Bapak/Ibu{wali}. Kami mengingatkan bahwa {nama} masih memiliki tugas yang belum dikumpulkan. Mohon bantuan Bapak/Ibu untuk mendampingi. Terima kasih. {guru}",
};

PAGES.wali = () => {
  if (!S.siswa.length) return butuhSiswa("Komunikasi wali");
  const actions = `<button type="button" class="btn ghost" data-act="tambahWali">Catat komunikasi</button><button type="button" class="btn" data-act="kirimWA">${ic(
    "wali"
  )}Kirim WhatsApp</button>`;
  const h = head("Komunikasi wali", "Riwayat komunikasi dengan orang tua dan wali", actions);
  if (!S.wali.length)
    return (
      h +
      emptyView(
        "wali",
        "Belum ada catatan komunikasi",
        "Kirim pesan WhatsApp dari templat, atau catat percakapan telepon dan pertemuan. Isi nomor HP wali lewat halaman Siswa.",
        actions
      )
    );
  const rows = S.wali
    .slice()
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
    .map(
      (w) => `<tr>
        <td class="tnum">${fmt(w.tanggal, { day: "numeric", month: "short" })}</td>
        <td>${esc(siswaNama(w.siswaId))}</td>
        <td>${esc(w.saluran)}</td>
        <td>${esc(w.ringkasan)}</td>
        <td>${esc(w.tindak || "–")}</td>
        <td class="row-actions"><button type="button" class="icon-btn icon-danger" data-act="hapusWali" data-id="${
          w.id
        }" aria-label="Hapus catatan komunikasi ${esc(siswaNama(w.siswaId))}" title="Hapus">${ic("hapus")}</button></td>
      </tr>`
    )
    .join("");
  return (
    h +
    `<div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Siswa</th><th>Saluran</th><th>Ringkasan</th><th>Tindak lanjut</th><th class="actions-col"><span class="sr-only">Aksi</span></th></tr></thead><tbody>${rows}</tbody></table></div>`
  );
};

ACTIONS.tambahWali = () => {
  if (!S.siswa.length) {
    toast("Tambahkan siswa terlebih dahulu");
    return;
  }
  ask("Catat komunikasi", [
    { k: "siswaId", label: "Siswa", type: "select", options: siswaOpts() },
    { k: "tanggal", label: "Tanggal", type: "date", value: iso(new Date()) },
    {
      k: "saluran",
      label: "Saluran",
      type: "select",
      options: ["WhatsApp", "Telepon", "Pertemuan", "Surat"].map((x) => [x, x]),
    },
    { k: "ringkasan", label: "Ringkasan percakapan", type: "textarea", rows: 3 },
    { k: "tindak", label: "Tindak lanjut (opsional)" },
  ], (o) => {
    if (!o.ringkasan) {
      toast("Isi ringkasan");
      return false;
    }
    S.wali.push({
      id: uid(),
      siswaId: o.siswaId,
      tanggal: o.tanggal || iso(new Date()),
      saluran: o.saluran,
      ringkasan: o.ringkasan,
      tindak: o.tindak,
    });
    simpan();
    render();
  });
};

ACTIONS.kirimWA = () => {
  if (!S.siswa.length) {
    toast("Tambahkan siswa terlebih dahulu");
    return;
  }
  ask("Kirim pesan WhatsApp ke wali", [
    { k: "siswaId", label: "Siswa", type: "select", options: siswaOpts() },
    { k: "tpl", label: "Pesan", type: "select", options: Object.keys(WA).map((x) => [x, x]) },
  ], (o) => {
    const s = S.siswa.find((x) => x.id === o.siswaId);
    if (!s) return false;
    let hp = (s.hp || "").replace(/\D/g, "");
    if (!hp) {
      toast("Isi nomor HP wali di halaman Siswa dulu");
      return false;
    }
    if (hp[0] === "0") hp = "62" + hp.slice(1);
    const teks = WA[o.tpl]
      .replace("{wali}", s.wali ? " " + s.wali : "")
      .replace("{nama}", s.nama)
      .replace("{guru}", S.profil.nama || "");
    window.open(`https://wa.me/${hp}?text=${encodeURIComponent(teks)}`, "_blank", "noopener");
    S.wali.push({
      id: uid(),
      siswaId: s.id,
      tanggal: iso(new Date()),
      saluran: "WhatsApp",
      ringkasan: o.tpl,
      tindak: "",
    });
    simpan();
    render();
    toast("WhatsApp dibuka");
  });
};

ACTIONS.hapusWali = async (el, data) => {
  const ok = await konfirmasi("Hapus catatan komunikasi ini?");
  if (!ok) return;
  S.wali = S.wali.filter((w) => w.id !== data.id);
  simpan();
  render();
};
