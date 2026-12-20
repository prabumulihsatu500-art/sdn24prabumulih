export const uid = () => Math.random().toString(36).slice(2, 9);
export const pad = (n) => String(n).padStart(2, "0");
export const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export const iso = (d = new Date()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};

export const fmt = (s, o) =>
  new Date(s + "T00:00:00").toLocaleDateString("id-ID", o || { day: "numeric", month: "long", year: "numeric" });

export const angka = (n) =>
  Number(n).toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const bilangan = (n) => Number(n).toLocaleString("id-ID");

export const tahunAjaran = () => {
  const n = new Date();
  const y = n.getFullYear();
  return n.getMonth() >= 6 ? `${y}/${y + 1}` : `${y - 1}/${y}`;
};

export const esc = (s) =>
  String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);

export const inisial = (text) => {
  const parts = String(text || "G").trim().split(/[\s@._-]+/).filter(Boolean).slice(0, 2);
  return (parts.map((x) => x[0]).join("") || "G").toUpperCase();
};

export const tautanAman = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
