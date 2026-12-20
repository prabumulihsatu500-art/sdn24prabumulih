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
import { ic, toast } from "./ui.js";

const RING_C = 2 * Math.PI * 50;

function greetingText() {
  const h = new Date().getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
}

function heroScene() {
  return `<div class="hero-scene" aria-hidden="true">
    <svg class="hero-svg" viewBox="0 0 560 340" preserveAspectRatio="xMaxYMax meet" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="heroBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cb0ff"/><stop offset="1" stop-color="#1f6fe0"/></linearGradient>
        <linearGradient id="heroBelly" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d7ecff"/></linearGradient>
      </defs>
      <circle cx="480" cy="62" r="54" fill="#ffe79a" opacity=".32"/>
      <circle cx="480" cy="62" r="30" fill="#ffe27a"/>
      <g transform="translate(44 54)"><g class="cloud c1" fill="#ffffff" opacity=".9">
        <ellipse cx="0" cy="0" rx="30" ry="13"/><ellipse cx="26" cy="-9" rx="24" ry="18"/><ellipse cx="54" cy="2" rx="27" ry="13"/>
      </g></g>
      <g transform="translate(420 92) scale(.8)"><g class="cloud c2" fill="#ffffff" opacity=".82">
        <ellipse cx="0" cy="0" rx="30" ry="13"/><ellipse cx="26" cy="-9" rx="24" ry="18"/><ellipse cx="54" cy="2" rx="27" ry="13"/>
      </g></g>
      <g transform="translate(188 30) scale(.58)"><g class="cloud c3" fill="#ffffff" opacity=".72">
        <ellipse cx="0" cy="0" rx="30" ry="13"/><ellipse cx="26" cy="-9" rx="24" ry="18"/><ellipse cx="54" cy="2" rx="27" ry="13"/>
      </g></g>
      <path d="M0 268 Q140 206 290 248 T560 232 L560 340 L0 340 Z" fill="#b6ecd0"/>
      <path d="M0 292 Q150 248 310 280 T560 268 L560 340 L0 340 Z" fill="#86dcae"/>
      <path d="M0 320 Q170 284 340 306 T560 296 L560 340 L0 340 Z" fill="#64c998"/>

      <g transform="translate(58 192)">
        <rect x="0" y="28" width="96" height="54" rx="5" fill="#fff8ec"/>
        <path d="M-8 30 L48 0 L104 30 Z" fill="#ff8a65"/>
        <path d="M48 0 L48 -26" stroke="#9fb6cc" stroke-width="3" stroke-linecap="round"/>
        <path d="M48 -26 h20 v12 h-20 z" fill="#ef5350"/>
        <rect x="38" y="50" width="20" height="32" rx="4" fill="#ffb74d"/>
        <rect x="10" y="42" width="18" height="15" rx="3" fill="#8fd0ff"/>
        <rect x="68" y="42" width="18" height="15" rx="3" fill="#8fd0ff"/>
        <rect x="42" y="36" width="12" height="10" rx="2" fill="#ffe082"/>
      </g>
      <g>
        <circle cx="184" cy="274" r="17" fill="#4fb583"/>
        <circle cx="202" cy="260" r="22" fill="#4fb583"/>
        <circle cx="223" cy="274" r="16" fill="#4fb583"/>
        <rect x="199" y="282" width="7" height="20" rx="3" fill="#96633f"/>
      </g>
      <g class="twinkle t1" fill="#fff6c9"><path d="M294 92 l4 9 9 4 -9 4 -4 9 -4 -9 -9 -4 9 -4z"/></g>
      <g class="twinkle t2" fill="#ffffff"><path d="M520 128 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z"/></g>
      <g class="twinkle t3" fill="#fff6c9"><path d="M300 196 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3z"/></g>

      <g transform="translate(350 56) scale(1.68)"><g class="mascot-bob">
        <ellipse cx="55" cy="153" rx="46" ry="6" fill="rgba(15,60,100,.16)"/>
        <rect x="22" y="114" width="66" height="10" rx="4" fill="#ffc531"/>
        <rect x="32" y="116" width="18" height="6" rx="2" fill="#fff7dd"/>
        <rect x="28" y="124" width="58" height="10" rx="4" fill="#ff8a65"/>
        <rect x="16" y="134" width="74" height="11" rx="4" fill="#57b8ff"/>
        <path d="M42 104 l-6 9 M42 104 l0 10 M42 104 l6 9" stroke="#ff9f1c" stroke-width="4" stroke-linecap="round" fill="none"/>
        <path d="M68 104 l-6 9 M68 104 l0 10 M68 104 l6 9" stroke="#ff9f1c" stroke-width="4" stroke-linecap="round" fill="none"/>
        <path d="M30 34 Q20 12 39 24 Z" fill="#2f7cf6"/>
        <path d="M80 34 Q90 12 71 24 Z" fill="#2f7cf6"/>
        <ellipse cx="55" cy="66" rx="38" ry="42" fill="url(#heroBody)"/>
        <ellipse cx="55" cy="76" rx="24" ry="26" fill="url(#heroBelly)"/>
        <path d="M20 64 Q0 54 -4 22 Q10 28 24 42 Q18 54 20 64 Z" fill="#2e79ef" class="wing-wave"/>
        <path d="M90 64 Q107 78 101 102 Q86 96 82 80 Z" fill="#2e79ef"/>
        <circle cx="39" cy="54" r="16" fill="#fff"/>
        <circle cx="71" cy="54" r="16" fill="#fff"/>
        <circle cx="41" cy="57" r="7" fill="#14335c"/>
        <circle cx="69" cy="57" r="7" fill="#14335c"/>
        <circle cx="43.5" cy="54.5" r="2.4" fill="#fff"/>
        <circle cx="71.5" cy="54.5" r="2.4" fill="#fff"/>
        <circle cx="39" cy="54" r="17.5" fill="none" stroke="#ffc531" stroke-width="3"/>
        <circle cx="71" cy="54" r="17.5" fill="none" stroke="#ffc531" stroke-width="3"/>
        <path d="M56.5 54h-3" stroke="#ffc531" stroke-width="3" stroke-linecap="round"/>
        <path d="M21.5 53 L13 48 M88.5 53 L97 48" stroke="#ffc531" stroke-width="3" stroke-linecap="round"/>
        <path d="M48 63 L55 73 L62 63 Q55 67 48 63 Z" fill="#ff9f1c"/>
        <ellipse cx="24" cy="68" rx="5.5" ry="3.2" fill="#ff9fb6" opacity=".55"/>
        <ellipse cx="86" cy="68" rx="5.5" ry="3.2" fill="#ff9fb6" opacity=".55"/>
        <path d="M18 82 Q55 98 92 82 L90 95 Q55 112 20 95 Z" fill="#ffc531"/>
        <path d="M82 91 L102 112 L89 120 L75 99 Z" fill="#ffb020"/>
      </g></g>
    </svg>
  </div>`;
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
            <p class="continue-eyebrow">${esc(cur.mapel || "Kelas")} · ${curSiswa.length} siswa</p>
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
        <span class="class-mini-text"><b>${esc(k.nama)}</b><small>${esc(k.mapel || "Kelas")} · ${n} siswa</small></span>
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

  const tasksCard = `<section class="rail-card tasks-card">
      <div class="rail-head"><h2>Tugas menunggu</h2><a class="see-all" href="#tugas">Semua</a></div>
      ${
        tunda.length
          ? `<div class="rank-list">${tunda
              .slice(0, 4)
              .map(
                (t, i) => `<a class="rank-row" href="#tugas">
                  <span class="rank-num rank-${Math.min(i, 3)}">${i + 1}</span>
                  <span class="rank-main"><b>${esc(t.judul)}</b><small>${
                    t.tenggat
                      ? `Tenggat ${fmt(t.tenggat, { day: "numeric", month: "short" })}${t.tenggat < today ? " · terlewat" : ""}`
                      : "Tanpa tenggat"
                  }</small></span>
                  <span class="rank-arrow">${ic("lanjut")}</span>
                </a>`
              )
              .join("")}</div>`
          : `<div class="rail-empty"><p class="muted">Semua tugas sudah selesai.</p><button type="button" class="btn ghost sm" data-act="tambahTugas">${ic(
              "tambah"
            )}Tugas baru</button></div>`
      }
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

  return `<div class="home-grid">
    <div class="home-main">
      <section class="home-hero">
        <div class="hero-copy">
          <p class="hero-date">${tanggal}</p>
          <h1 class="hero-title">${greetingText()},<br><span class="hero-name">${esc(nama)}</span><span class="wave" aria-hidden="true">👋</span></h1>
          <p class="hero-sub">Satu langkah lagi untuk kelas yang lebih tertata.</p>
          <div class="hero-actions">${cta}</div>
        </div>
        <a class="hero-pill" href="#pengaturan">${ic("kalender")}<span>Tahun ajaran ${esc(S.profil.tahun || "-")}</span>${ic("lanjut")}</a>
        ${heroScene()}
      </section>
      ${continueHtml}
      <section class="home-section">
        <div class="section-row"><h2>Pintasan</h2><span class="section-hint">Menu yang sering dipakai</span></div>
        <div class="skills-grid">${skills}</div>
      </section>
      ${
        S.kelas.length
          ? `<section class="home-section">
              <div class="section-row"><h2>Kelas saya</h2><a class="see-all" href="#kelas">Lihat semua ${ic("lanjut")}</a></div>
              <div class="classes-row">${kelasCards}</div>
            </section>`
          : ""
      }
    </div>
    <aside class="home-rail">${goalCard}${tasksCard}${doneCard}</aside>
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
