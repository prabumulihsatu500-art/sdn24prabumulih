import { esc } from "./util.js";

// Arsip ZIP tanpa kompresi untuk berkas XML kecil dalam workbook XLSX.
function zip(files) {
  const encoder = new TextEncoder();
  const u16 = (n) => [n & 255, (n >>> 8) & 255];
  const u32 = (n) => [...u16(n), ...u16(n >>> 16)];
  const parts = [];
  const directory = [];
  let offset = 0;
  for (const [path, xml] of Object.entries(files)) {
    const name = encoder.encode(path);
    const data = encoder.encode(xml);
    let crc = -1;
    for (const byte of data) {
      crc ^= byte;
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    const fields = [...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(33),
      ...u32(~crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)];
    const header = new Uint8Array([...u32(0x04034b50), ...fields, ...name]);
    parts.push(header, data);
    directory.push(...u32(0x02014b50), ...u16(20), ...fields, ...u16(0), ...u16(0),
      ...u16(0), ...u32(0), ...u32(offset), ...name);
    offset += header.length + data.length;
  }
  const count = Object.keys(files).length;
  parts.push(new Uint8Array(directory), new Uint8Array([...u32(0x06054b50), ...u32(0),
    ...u16(count), ...u16(count), ...u32(directory.length), ...u32(offset), ...u16(0)]));
  return new Blob(parts, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

export function unduhExcel(rows, filename) {
  const ns = "http://schemas.openxmlformats.org";
  const sheet = ns + "/spreadsheetml/2006/main";
  const rel = ns + "/officeDocument/2006/relationships";
  const types = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  const relationship = (type, target) => `<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${type}" Target="${target}"/></Relationships>`;
  function cell(value) {
    if (value === null) return "<c/>";
    if (Number.isFinite(value)) return `<c><v>${value}</v></c>`;
    const text = esc(value).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");
    return `<c t="inlineStr"><is><t>${text}</t></is></c>`;
  }
  const data = rows.map((row) => `<row>${row.map(cell).join("")}</row>`).join("");
  const file = zip({
    "[Content_Types].xml": `<Types xmlns="${ns}/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Override PartName="/xl/workbook.xml" ContentType="${types}.sheet.main+xml"/>
      <Override PartName="/xl/worksheets/sheet1.xml" ContentType="${types}.worksheet+xml"/></Types>`,
    "_rels/.rels": relationship("officeDocument", "xl/workbook.xml"),
    "xl/workbook.xml": `<workbook xmlns="${sheet}" xmlns:r="${rel}"><sheets><sheet name="Leger" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": relationship("worksheet", "worksheets/sheet1.xml"),
    "xl/worksheets/sheet1.xml": `<worksheet xmlns="${sheet}"><cols><col min="1" max="1" width="30" customWidth="1"/><col min="2" max="${rows[1].length}" width="18" customWidth="1"/></cols><sheetData>${data}</sheetData></worksheet>`,
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = filename + ".xlsx";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
