import { esc, uid, HARI, iso, fmt, angka, bilangan, tahunAjaran, inisial, tautanAman, pad } from "./util.js";
import { emptyView, head } from "./ui.js";

export { esc, uid, HARI, iso, fmt, angka, bilangan, tahunAjaran, inisial, tautanAman, pad };

export const kosong = () => ({
  v: 1,
  profil: { nama: "", sekolah: "", tahun: tahunAjaran(), kktp: 75 },
  kelas: [],
  siswa: [],
  jadwal: [],
  tugas: [],
  presensi: {},
  asesmen: [],
  jurnal: [],
  kalender: [],
  penugasan: [],
  modul: [],
  peta: [],
  perilaku: [],
  bantuan: [],
  wali: [],
  perlengkapan: [],
  daftar: [],
  catatan: [],
  tautan: [],
  denah: {},
});

export const baca = (raw) => {
  try {
    const d = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (d && typeof d === "object" && Array.isArray(d.kelas)) return Object.assign(kosong(), d);
  } catch {}
  return null;
};

export const adaIsi = (d) =>
  !!d &&
  (Object.keys(d).some((k) => Array.isArray(d[k]) && d[k].length) ||
    Object.keys(d.presensi || {}).length > 0 ||
    Object.keys(d.denah || {}).length > 0 ||
    !!(d.profil && (d.profil.nama || d.profil.sekolah)));

export let S = kosong();
export function setState(next) {
  S = next;
}

export const UI = {
  kelas: undefined,
  tgl: undefined,
  bln: undefined,
  lap: undefined,
  pilih: null,
  sisa: 600,
  timerTotal: 600,
  timerMenit: 10,
  jalan: false,
  hariFilter: undefined,
  terpilih: "",
  sudah: [],
  uk: 4,
  kel: [],
  entering: true,
  siswaHighlight: null,
  lastPage: null,
};

export const SESSION = { user: null };
export const PAGES = {};
export const ACTIONS = {};
export const CHANGES = {};

export let render = () => {};
export function setRender(fn) {
  render = fn;
}

export const kelasNama = (id) => (S.kelas.find((k) => k.id === id) || {}).nama || "(kelas dihapus)";
export const siswaNama = (id) => (S.siswa.find((s) => s.id === id) || {}).nama || "(siswa dihapus)";
export const kelasWarna = (id) => {
  const index = S.kelas.findIndex((k) => k.id === id);
  return `kc-${(index < 0 ? 0 : index) % 6}`;
};
export const kelasOpts = () => S.kelas.map((k) => [k.id, k.nama]);
export const siswaOpts = () => S.siswa.map((s) => [s.id, `${s.nama} (${kelasNama(s.kelasId)})`]);

export const kid = () => {
  if (!S.kelas.some((k) => k.id === UI.kelas)) UI.kelas = (S.kelas[0] || {}).id;
  return UI.kelas;
};

export const selKelas = () =>
  `<select data-change="pilihKelas" aria-label="Pilih kelas">${S.kelas
    .map((k) => `<option value="${esc(k.id)}"${k.id === kid() ? " selected" : ""}>${esc(k.nama)}</option>`)
    .join("")}</select>`;

export const putar = (daftar, now) => daftar[(daftar.indexOf(now) + 1) % daftar.length];

export const butuhKelas = (title) =>
  head(title) +
  emptyView(
    "kelas",
    "Belum ada kelas",
    "Tambahkan kelas terlebih dahulu untuk mulai mencatat siswa, jadwal, dan nilai.",
    '<a class="btn" href="#kelas">Buka halaman Kelas</a>'
  );

export const butuhSiswa = (title) =>
  head(title) +
  emptyView(
    "siswa",
    "Belum ada siswa",
    "Tambahkan siswa di halaman Siswa terlebih dahulu.",
    '<a class="btn" href="#siswa">Buka halaman Siswa</a>'
  );
