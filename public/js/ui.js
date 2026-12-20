import { esc } from "./util.js";

const ICON = {
  beranda: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  jadwal: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  kalender: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 9.5h18"/>',
  tugas: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>',
  kelas: '<path d="m12 3 9 4.5-9 4.5L3 7.5z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/>',
  siswa: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  presensi: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/>',
  leger: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M10 9v11M16 9v11"/>',
  nilai: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5"/><path d="M22 9v6"/>',
  penugasan: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/>',
  denah: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  modul: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  peta: '<path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  jurnal: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  perilaku: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
  bantuan: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="m5.6 5.6 3.6 3.6M14.8 14.8l3.6 3.6M14.8 9.2l3.6-3.6M5.6 18.4l3.6-3.6"/>',
  ultah: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  wali: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  perlengkapan: '<path d="m21 8-9-5-9 5v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  daftar: '<path d="m3 6 2 2 3-3M3 13l2 2 3-3M3 20l2 2 3-3M12 6h9M12 13h9M12 20h9"/>',
  toolkit: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20"/>',
  laporan: '<path d="M3 3v18h18"/><path d="M8 17v-5M13 17V8M18 17v-9"/>',
  catatan: '<path d="M15 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10z"/><path d="M15 21v-6h6"/>',
  pengaturan: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  keluar: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  tambah: '<path d="M12 5v14M5 12h14"/>',
  kurang: '<path d="M5 12h14"/>',
  tutup: '<path d="M18 6 6 18M6 6l12 12"/>',
  hapus: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
  ubah: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  cetak: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 17h12v4H6z"/>',
  unduh: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  kembali: '<path d="m15 18-6-6 6-6"/>',
  lanjut: '<path d="m9 18 6-6-6-6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  cek: '<path d="m4 12 5 5L20 6"/>',
  buku: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  tambahTautan: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  cari: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  panah: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  bintang: '<path d="m12 3 2.2 5.3L20 10.6l-5.8 2.2L12 19l-2.2-6.2L4 10.6l5.8-2.3z"/>',
};

const ICON_FILL = {
  api: '<path d="M12.3 2.2c.7 3 4.7 4.8 4.7 9.3a5 5 0 0 1-10 0c0-1.5.6-2.7 1.5-3.8.2 1.3 1 2.1 2 2.4-.2-3 1.2-5.8 1.8-7.9z"/><path d="M12 14.2c1.2 1.2 1.9 2.1 1.9 3.2a1.9 1.9 0 0 1-3.8 0c0-1.1.7-2 1.9-3.2z" opacity=".65"/>',
  permata: '<path d="M7 3h10l4 6-9 12L3 9z"/><path d="M3 9h18M9 3l3 18 3-18" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.2"/>',
};

export const ic = (name) =>
  `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[name] || ICON.catatan}</svg>`;

export const icFill = (name) =>
  `<svg class="ic ic-fill" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON_FILL[name] || ICON[name] || ""}</svg>`;

export const mascotMark = (cls = "") =>
  `<svg class="mascot-mark ${cls}" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><defs><linearGradient id="mBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cb0ff"/><stop offset="1" stop-color="#1f6fe0"/></linearGradient><linearGradient id="mBelly" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d7ecff"/></linearGradient></defs><path d="M18 20 C13 8 24 10 27 16 Z" fill="#2f7cf6"/><path d="M46 20 C51 8 40 10 37 16 Z" fill="#2f7cf6"/><ellipse cx="32" cy="36" rx="21" ry="22" fill="url(#mBody)"/><ellipse cx="32" cy="42" rx="13" ry="13" fill="url(#mBelly)"/><circle cx="24" cy="31" r="8" fill="#fff"/><circle cx="40" cy="31" r="8" fill="#fff"/><circle cx="25" cy="32" r="3.8" fill="#14335c"/><circle cx="39" cy="32" r="3.8" fill="#14335c"/><circle cx="26.4" cy="30.4" r="1.3" fill="#fff"/><circle cx="40.4" cy="30.4" r="1.3" fill="#fff"/><circle cx="24" cy="31" r="8.6" fill="none" stroke="#ffc531" stroke-width="1.8"/><circle cx="40" cy="31" r="8.6" fill="none" stroke="#ffc531" stroke-width="1.8"/><path d="M32.6 31h-1.2" stroke="#ffc531" stroke-width="1.8" stroke-linecap="round"/><path d="M28.4 37.5 32 42l3.6-4.5c-2 1.2-5.2 1.2-7.2 0 Z" fill="#ff9f1c"/><path d="M13 46 Q32 55 51 46 L49 53 Q32 61 15 53 Z" fill="#ffc531"/><path d="M45 50 l8 9 -6 3 -4-9 Z" fill="#ffb020"/><path d="M11 36 Q3 44 11 52 Q15 45 16 39 Z" fill="#1f6fe0"/><path d="M53 36 Q61 44 53 52 Q49 45 48 39 Z" fill="#1f6fe0"/><path d="M26 58 l-4 4 M26 58 l1 5 M26 58 l4 4" stroke="#ff9f1c" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M38 58 l-4 4 M38 58 l1 5 M38 58 l4 4" stroke="#ff9f1c" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>`;

export const CHALK =
  '<svg class="chalk" viewBox="0 0 120 8" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M2 5.4C20 2.6 38 6.2 58 4.3 78 2.4 99 5.9 118 3.6"/></svg>';

export const head = (title, subtitle = "", actions = "") =>
  `<header class="ph"><div class="ph-title"><h1 class="page-title">${esc(title)}${CHALK}</h1>${
    subtitle ? `<p class="ph-sub">${subtitle}</p>` : ""
  }</div>${actions ? `<div class="pa">${actions}</div>` : ""}</header>`;

export const emptyView = (iconName, title, text, actions = "") =>
  `<div class="empty"><span class="empty-icon">${ic(iconName)}</span><h3>${esc(title)}</h3><p>${text}</p>${
    actions ? `<div class="empty-actions">${actions}</div>` : ""
  }</div>`;

export const tag = (text, kind = "neutral") => `<span class="tag tag-${kind}">${esc(text)}</span>`;

export const tagButton = (text, kind, act, dataset = "", title = "") =>
  `<button type="button" class="tag tag-btn tag-${kind}" data-act="${act}" ${dataset}${
    title ? ` title="${esc(title)}"` : ""
  }>${esc(text)}</button>`;

export const progress = (pct) =>
  `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>`;

let toastTimer = null;
export function toast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("on"), 2600);
}

function prepDialog(d, size) {
  if (d.open) d.close();
  d.className = "dlg" + (size ? ` dlg-${size}` : "");
  d.setAttribute("aria-labelledby", "dlg-title");
}

export function ask(title, fields, onSave, opts = {}) {
  const d = document.getElementById("dlg");
  prepDialog(d, opts.size);
  const ac = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal: ac.signal });
  d.addEventListener("close", () => ac.abort(), { once: true });

  const fieldHtml = (f) => {
    const id = `d_${f.k}`;
    const value = f.value == null ? "" : String(f.value);
    let control;
    if (f.type === "select") {
      control = `<select id="${id}" name="${esc(f.k)}">${f.options
        .map(
          ([val, label]) =>
            `<option value="${esc(val)}"${String(val) === value ? " selected" : ""}>${esc(label)}</option>`
        )
        .join("")}</select>`;
    } else if (f.type === "textarea") {
      control = `<textarea id="${id}" name="${esc(f.k)}" rows="${f.rows || 3}" placeholder="${esc(
        f.ph || ""
      )}">${esc(value)}</textarea>`;
    } else {
      const attrs = [
        `id="${id}"`,
        `name="${esc(f.k)}"`,
        `type="${esc(f.type || "text")}"`,
        `value="${esc(value)}"`,
        `placeholder="${esc(f.ph || "")}"`,
      ];
      if (f.min != null) attrs.push(`min="${esc(f.min)}"`);
      if (f.max != null) attrs.push(`max="${esc(f.max)}"`);
      if (f.step != null) attrs.push(`step="${esc(f.step)}"`);
      if (f.inputmode) attrs.push(`inputmode="${esc(f.inputmode)}"`);
      if (f.autocomplete) attrs.push(`autocomplete="${esc(f.autocomplete)}"`);
      if (f.suggestions) attrs.push(`list="${id}_list"`);
      control = `<input ${attrs.join(" ")}>`;
      if (f.suggestions) control += `<datalist id="${id}_list">${f.suggestions.map((m) => `<option value="${esc(m)}"></option>`).join("")}</datalist>`;
    }
    return `<div class="field"><label for="${id}">${esc(f.label)}</label>${control}${
      f.hint ? `<small class="field-hint">${esc(f.hint)}</small>` : ""
    }</div>`;
  };

  d.innerHTML = `<header class="dlg-head"><h2 id="dlg-title">${esc(title)}</h2><button type="button" class="icon-btn" data-dlg-close aria-label="Tutup">${ic(
    "tutup"
  )}</button></header><form class="dlg-form" novalidate><div class="dlg-body">${fields
    .map(fieldHtml)
    .join("")}<p class="form-error" data-dlg-error role="alert" hidden></p></div><footer class="dlg-foot"><button type="button" class="btn ghost" data-dlg-close>Batal</button><button type="submit" class="btn" data-dlg-submit>${esc(
    opts.submitLabel || "Simpan"
  )}</button></footer></form>`;

  const form = d.querySelector("form");
  const errorEl = d.querySelector("[data-dlg-error]");
  const submitBtn = d.querySelector("[data-dlg-submit]");
  let busy = false;

  const finish = () => {
    ac.abort();
    if (d.open) d.close();
  };

  d.querySelectorAll("[data-dlg-close]").forEach((btn) => on(btn, "click", finish));
  on(d, "click", (e) => {
    if (e.target === d) finish();
  });
  on(form, "submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    const values = {};
    for (const f of fields) {
      const el = form.elements.namedItem(f.k);
      values[f.k] = el ? (f.type === "password" ? el.value : String(el.value).trim()) : "";
    }
    busy = true;
    submitBtn.disabled = true;
    errorEl.hidden = true;
    try {
      const result = await onSave(values);
      if (result !== false) finish();
    } catch (err) {
      errorEl.textContent = err?.message || "Data belum bisa disimpan.";
      errorEl.hidden = false;
    } finally {
      busy = false;
      if (submitBtn.isConnected) submitBtn.disabled = false;
    }
  });

  d.showModal();
  const first = d.querySelector(".dlg-body input, .dlg-body select, .dlg-body textarea");
  if (first) first.focus();
}

export function dialogPilih({ title, html = "", actions = [], size = "" }) {
  const d = document.getElementById("dlg");
  prepDialog(d, size);
  return new Promise((resolve) => {
    const ac = new AbortController();
    const on = (el, type, fn) => el.addEventListener(type, fn, { signal: ac.signal });
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      ac.abort();
      if (d.open) d.close();
      resolve(value);
    };
    d.innerHTML = `<header class="dlg-head"><h2 id="dlg-title">${esc(
      title
    )}</h2><button type="button" class="icon-btn" data-dlg-close aria-label="Tutup">${ic(
      "tutup"
    )}</button></header><div class="dlg-body">${html}</div><footer class="dlg-foot">${actions
      .map(
        (a, i) =>
          `<button type="button" class="btn ${a.kind || "ghost"}" data-dlg-choice="${i}">${esc(a.label)}</button>`
      )
      .join("")}</footer>`;
    d.querySelectorAll("[data-dlg-close]").forEach((b) => on(b, "click", () => finish(null)));
    d.querySelectorAll("[data-dlg-choice]").forEach((b) =>
      on(b, "click", () => finish(actions[Number(b.dataset.dlgChoice)].value))
    );
    on(d, "click", (e) => {
      if (e.target === d) finish(null);
    });
    on(d, "close", () => finish(null));
    d.showModal();
    const primary = d.querySelector(".dlg-foot .btn:last-child");
    if (primary) primary.focus();
  });
}

export function konfirmasi(title, text = "", opts = {}) {
  const label = opts.label || "Hapus";
  return dialogPilih({
    title,
    html: text ? `<p class="dlg-text">${esc(text)}</p>` : "",
    actions: [
      { label: opts.cancelLabel || "Batal", value: false, kind: "ghost" },
      { label, value: true, kind: opts.danger === false ? "primary" : "danger" },
    ],
  }).then((v) => v === true);
}

export const pesan = (title, text) =>
  dialogPilih({
    title,
    html: text ? `<p class="dlg-text">${esc(text)}</p>` : "",
    actions: [{ label: "Mengerti", value: true, kind: "primary" }],
  });
