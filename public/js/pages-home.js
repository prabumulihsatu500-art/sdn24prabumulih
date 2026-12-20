import {
  S,
  SESSION,
  UI,
  iso,
  fmt,
  bilangan,
  esc,
  render,
  PAGES,
  ACTIONS,
  kelasNama,
  kelasWarna,
} from "./state.js";
import { ic } from "./ui.js";

const RING_C = 2 * Math.PI * 50;

function greetingText() {
  const h = new Date().getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
}

function classThumb() {
  return `<svg viewBox="0 0 160 110" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="ctSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9bd8ff"/><stop offset="1" stop-color="#e6f5ff"/></linearGradient>
    </defs>
    <rect width="160" height="110" fill="url(#ctSky)"/>
    <circle cx="132" cy="24" r="18" fill="#ffe27a" opacity=".4"/>
    <circle cx="132" cy="24" r="11" fill="#ffe27a"/>
    <g fill="#ffffff" opacity=".9"><ellipse cx="30" cy="24" rx="18" ry="8"/><ellipse cx="45" cy="18" rx="14" ry="11"/><ellipse cx="60" cy="25" rx="16" ry="8"/></g>
    <path d="M0 80 Q45 58 90 76 T160 68 L160 110 L0 110 Z" fill="#a9e7c4"/>
    <path d="M0 94 Q50 78 100 92 T160 88 L160 110 L0 110 Z" fill="#6fcf9f"/>
    <g transform="translate(48 44)">
      <rect x="0" y="16" width="64" height="38" rx="4" fill="#fff8ec"/>
      <path d="M-6 18 L32 0 L70 18 Z" fill="#ff8a65"/>
      <rect x="25" y="34" width="14" height="20" rx="3" fill="#ffb74d"/>
      <rect x="7" y="27" width="12" height="10" rx="2" fill="#8fd0ff"/>
      <rect x="45" y="27" width="12" height="10" rx="2" fill="#8fd0ff"/>
      <path d="M32 0 V-14" stroke="#9fb6cc" stroke-width="2"/>
      <path d="M32 -14 h12 v8 h-12 z" fill="#ef5350"/>
    </g>
    <g><circle cx="136" cy="82" r="13" fill="#4fb583"/><circle cx="147" cy="74" r="15" fill="#4fb583"/><rect x="139" y="86" width="5" height="14" rx="2" fill="#96633f"/></g>
  </svg>`;
}

PAGES.beranda = () => {
  const now = new Date();
  const today = iso(now);
  const tanggal = fmt(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const nama = (S.profil.nama || SESSION.user?.name || "Guru").trim();
  const cur = S.kelas.find((k) => k.id === UI.kelas) || S.kelas[0] || null;
  const totalSiswa = S.siswa.length;

  let hadir = 0;
  let tercatat = 0;
  S.kelas.forEach((k) => {
    const rec = S.presensi[k.id + "|" + today] || {};
    S.siswa
      .filter((s) => s.kelasId === k.id)
      .forEach((s) => {
        const v = rec[s.id];
        if (v) {
          tercatat++;
          if (v === "H") hadir++;
        }
      });
  });
  const pctHadir = totalSiswa ? Math.round((hadir / totalSiswa) * 100) : 0;
  const ringOffset = RING_C * (1 - Math.min(1, pctHadir / 100));

  const dayIdx = (now.getDay() + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayIdx);
  const week = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((label, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const ds = iso(d);
    const ada = S.kelas.some((k) => Object.keys(S.presensi[k.id + "|" + ds] || {}).length > 0);
    return { label, date: ds, ada, isToday: ds === today };
  });

  const curSiswa = cur ? S.siswa.filter((s) => s.kelasId === cur.id) : [];
  const curRec = cur ? S.presensi[cur.id + "|" + today] || {} : {};
  const curHadir = curSiswa.filter((s) => curRec[s.id] === "H").length;
  const curTercatat = curSiswa.filter((s) => curRec[s.id]).length;
  const curPct = curSiswa.length ? Math.round((curHadir / curSiswa.length) * 100) : 0;

  const tunda = S.tugas
    .filter((t) => !t.selesai)
    .sort((a, b) => (a.tenggat || "9999").localeCompare(b.tenggat || "9999"));
  const selesai = S.tugas.length - tunda.length;
  const bln = today.slice(0, 7);
  const jumlahJurnal = S.jurnal.filter((j) => j.tanggal.startsWith(bln)).length;

  const cta = cur
    ? `<a class="hero-cta" href="#presensi">${ic("presensi")}Catat presensi ${ic("panah")}</a>`
    : `<a class="hero-cta" href="#kelas">${ic("kelas")}Buat kelas pertama ${ic("panah")}</a>`;

  const continueHtml = cur
    ? `<section class="home-section">
        <div class="section-row"><h2>Kelas aktif</h2><a class="see-all" href="#kelas">Lihat semua ${ic("lanjut")}</a></div>
        <div class="continue-card">
          <div class="continue-thumb">${classThumb()}</div>
          <div class="continue-main">
            <p class="continue-eyebrow">${esc(cur.daftarMapel ? "Wali kelas" : cur.mapel || "Kelas")} · ${curSiswa.length} siswa</p>
            <h3 class="continue-title">${esc(cur.nama)}</h3>
            <div class="continue-progress"><div class="bar"><i style="width:${curPct}%"></i></div><b>${curTercatat ? curPct + "%" : "0%"}</b></div>
            <p class="continue-note">${
              curTercatat === 0 ? "Presensi hari ini belum dicatat" : `${curHadir} dari ${curSiswa.length} siswa hadir hari ini`
            }</p>
          </div>
          <button type="button" class="btn start-btn" data-act="bukaPresensiKelas" data-id="${cur.id}">${ic("presensi")}Mulai</button>
        </div>
      </section>`
    : `<section class="home-section">
        <div class="section-row"><h2>Kelas aktif</h2><a class="see-all" href="#kelas">Lihat semua ${ic("lanjut")}</a></div>
        <div class="continue-card continue-empty">
          <div class="continue-main">
            <h3 class="continue-title">Belum ada kelas</h3>
            <p class="continue-note">Tambahkan kelas pertama, atau muat data contoh untuk mencoba semua fitur.</p>
            <div class="continue-empty-actions">
              <button type="button" class="btn sm" data-act="tambahKelas">${ic("tambah")}Tambah kelas</button>
              <button type="button" class="btn ghost sm" data-act="muatContoh">Muat data contoh</button>
            </div>
          </div>
        </div>
      </section>`;

  const skills = [
    { href: "#presensi", tone: "blue", icon: "presensi", title: "Presensi", sub: `${tercatat}/${totalSiswa || 0} tercatat` },
    { href: "#nilai", tone: "pink", icon: "nilai", title: "Nilai", sub: `${S.asesmen.length} asesmen` },
    { href: "#modul", tone: "green", icon: "modul", title: "Modul ajar", sub: `${S.modul.length} modul` },
    { href: "#jurnal", tone: "orange", icon: "jurnal", title: "Jurnal", sub: `${jumlahJurnal} jurnal` },
  ]
    .map(
      (s) => `<a class="skill-card skill-${s.tone}" href="${s.href}">
        <span class="skill-ic">${ic(s.icon)}</span>
        <span class="skill-text"><b>${s.title}</b><small>${s.sub}</small></span>
        <span class="skill-arrow">${ic("panah")}</span>
      </a>`
    )
    .join("");

  const kelasCards = S.kelas
    .map((k) => {
      const n = S.siswa.filter((s) => s.kelasId === k.id).length;
      return `<button type="button" class="class-mini ${kelasWarna(k.id)}" data-act="bukaSiswa" data-id="${k.id}">
        <span class="class-emblem">${ic("kelas")}</span>
        <span class="class-mini-text"><b>${esc(k.nama)}</b><small>${esc(k.daftarMapel ? "Wali kelas" : k.mapel || "Kelas")} · ${n} siswa</small></span>
        <span class="class-mini-arrow">${ic("lanjut")}</span>
      </button>`;
    })
    .join("");

  const goalCard = `<section class="rail-card goal-card">
      <div class="rail-head"><h2>Kehadiran hari ini</h2><span class="rail-chip">${ic("kalender")}${esc(today.slice(8, 10))}/${esc(today.slice(5, 7))}</span></div>
      <div class="goal-body">
        <div class="goal-ring">
          <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
            <circle class="goal-track" cx="60" cy="60" r="50"></circle>
            <circle class="goal-progress" cx="60" cy="60" r="50" data-ring="${ringOffset}" stroke-dasharray="${RING_C}" style="stroke-dashoffset:${UI.entering ? RING_C : ringOffset}"></circle>
          </svg>
          <div class="goal-center"><b data-count="${hadir}">${bilangan(hadir)}</b><span>/${totalSiswa}</span><small>Hadir</small></div>
        </div>
        <div class="goal-text"><b>${totalSiswa ? (pctHadir >= 90 ? "Mantap!" : pctHadir >= 70 ? "Bagus!" : "Ayo lengkapi") : "Belum ada siswa"}</b><span>${
          totalSiswa ? `${tercatat === 0 ? "Belum ada presensi dicatat hari ini" : `${hadir} dari ${totalSiswa} siswa hadir hari ini`}` : "Tambahkan siswa untuk mulai mencatat"
        }</span></div>
      </div>
      <div class="week-dots">${week
        .map(
          (w) =>
            `<button type="button" class="week-dot${w.ada ? " done" : ""}${w.isToday ? " today" : ""}" data-act="bukaPresensiTanggal" data-tanggal="${w.date}" title="Presensi ${fmt(w.date, {
              weekday: "long",
              day: "numeric",
              month: "short",
            })}" aria-label="Presensi ${w.label}"><span class="dot-circle">${w.ada ? ic("cek") : ""}</span><small>${w.label}</small></button>`
        )
        .join("")}</div>
      <a class="btn ghost sm goal-btn" href="#presensi">${ic("presensi")}Catat presensi</a>
    </section>`;

  const totalTugas = S.tugas.length;
  const donePct = totalTugas ? Math.round((selesai / totalTugas) * 100) : 0;
  const doneCard = `<section class="rail-card done-card">
      <div class="done-icon">${ic("modul")}<span class="done-spark">${ic("bintang")}</span></div>
      <div class="done-body">
        <h3>${totalTugas ? `${selesai} dari ${totalTugas} tugas selesai` : "Belum ada tugas"}</h3>
        <p>${tunda.length ? `${tunda.length} tugas menunggu dikerjakan.` : "Semua tugas sudah beres."}</p>
        <div class="done-progress"><div class="bar"><i style="width:${donePct}%"></i></div><b>${selesai}/${totalTugas}</b></div>
      </div>
    </section>`;

  const schedule = S.jadwal.filter(j => +j.hari === now.getDay()).sort((a,b) => a.mulai.localeCompare(b.mulai));
  const summary = [
    ["kelas", S.kelas.length, "Kelas aktif"],
    ["siswa", totalSiswa, "Total siswa"],
    ["tugas", tunda.length, "Tugas menunggu"],
    ["jurnal", jumlahJurnal, "Jurnal bulan ini"],
  ].map(([key, count, label]) => `<a class="summary-tile" href="#${key}">
    <span>${ic(key)}</span><div><strong data-count="${count}">${bilangan(count)}</strong>${label}</div></a>`).join("");
  return `<div class="planner">
    <section class="welcome">
      <div>
        <span class="date-tag">${ic("kalender")}${tanggal}</span>
        <h1>${greetingText()}, <em>${esc(nama)}</em>!</h1>
        <p>Siapkan pelajaran, catat kegiatan kelas, dan pantau perkembangan siswa.</p>
        <div class="school-tags">
          <a href="#pengaturan">${ic("kelas")}${esc(S.profil.sekolah || "Atur sekolah")}</a>
          <a href="#pengaturan">${ic("kalender")}Tahun ajaran ${esc(S.profil.tahun || "-")}</a>
        </div>
        <div class="welcome-actions">${cta}<button type="button" class="btn ghost" data-act="tambahJurnal">${ic("jurnal")}Tulis jurnal</button></div>
      </div>
      <img alt="" src="/icons/meja-guru.svg" width="460" height="265">
    </section>
    <div class="summary-row">${summary}</div>
    <div class="day-grid">
      <section class="daily">
        <header><h2>${ic("jadwal")}Jadwal hari ini</h2><a href="#jadwal">Lihat jadwal</a></header>
        ${schedule.length ? schedule.map(j => `<a class="period" href="#jadwal">
          <span>${esc(j.mulai)} &ndash; ${esc(j.selesai)}</span>
          <strong>${esc(kelasNama(j.kelasId))}</strong> ${esc(j.ruang || "")}</a>`).join("") :
          `<div class="day-empty">${ic("jadwal")}<strong>Belum ada jam mengajar hari ini</strong>
          <a href="#jadwal">Lihat jadwal mingguan &rarr;</a></div>`}
      </section>
      <section class="daily">
        <header><h2>${ic("tugas")}Tugas menunggu</h2><a href="#tugas">Semua tugas</a></header>
        ${tunda.length ? tunda.slice(0,4).map(t => `<label class="pending">
          <input type="checkbox" data-change="cekTugas" data-id="${esc(t.id)}">
          <span>${esc(t.judul)}<small class="${t.tenggat && t.tenggat < today ? "late" : ""}">${t.tenggat ? "Tenggat " + fmt(t.tenggat, { day:"numeric", month:"long" }) : "Tanpa tenggat"}</small></span>
        </label>`).join("") : `<div class="day-empty">${ic("tugas")}<strong>${totalTugas ? "Semua tugas sudah selesai" : "Belum ada tugas"}</strong>
          <button class="btn ghost sm" data-act="tambahTugas">${ic("tambah")}Tambah tugas</button></div>`}
      </section>
    </div>
    <section class="home-section">
      <div class="section-row"><h2>Akses cepat</h2></div>
      <div class="skills-grid">${skills}</div>
    </section>
    <div class="day-grid">
      <div class="more-classes">${continueHtml}${doneCard}</div>
      ${goalCard}
    </div>
    ${S.kelas.length ? `<section class="home-section">
      <div class="section-row"><h2>Kelas saya</h2><a class="see-all" href="#kelas">Lihat semua ${ic("lanjut")}</a></div>
      <div class="classes-row">${kelasCards}</div>
    </section>` : ""}
  </div>`;
};

ACTIONS.bukaPresensiKelas = (el, data) => {
  UI.kelas = data.id;
  if (location.hash === "#presensi") render();
  else location.hash = "#presensi";
};

ACTIONS.bukaPresensiTanggal = (el, data) => {
  UI.tgl = data.tanggal;
  if (location.hash === "#presensi") render();
  else location.hash = "#presensi";
};
