import { uid, iso, pad, tahunAjaran } from "./util.js";
import { kosong } from "./state.js";

export function buatContoh() {
  const S = kosong();
  const hari = (n) => iso(new Date(Date.now() + n * 864e5));
  const bdate = (daysAhead, umur) => {
    const d = new Date(Date.now() + daysAhead * 864e5);
    d.setFullYear(d.getFullYear() - umur);
    return iso(d);
  };

  const k = [
    ["VII A", "Matematika"],
    ["VII B", "Matematika"],
    ["VIII A", "Matematika"],
  ].map((x) => ({ id: uid(), nama: x[0], mapel: x[1] }));

  const nama = [
    ["Ahmad Fauzi", "Bapak Hasan"],
    ["Siti Nurhaliza", "Ibu Aminah"],
    ["Budi Santoso", "Bapak Joko"],
    ["Dewi Lestari", "Ibu Ratna"],
    ["Rizky Pratama", "Bapak Andi"],
    ["Putri Ayu", "Ibu Wulan"],
    ["Agus Setiawan", "Bapak Slamet"],
    ["Nur Aini", "Ibu Halimah"],
    ["Fajar Nugroho", "Bapak Eko"],
    ["Intan Permata", "Ibu Sari"],
  ];

  S.kelas = k;
  S.profil = { nama: "Ibu Rahma", sekolah: "SMP Nusantara Contoh", tahun: tahunAjaran(), kktp: 75 };

  k.forEach((c, ci) =>
    nama.forEach((n, i) => {
      let lahir = `${new Date().getFullYear() - 13}-${pad(((i * 5 + ci * 3) % 12) + 1)}-${pad(
        ((i * 7 + ci) % 27) + 1
      )}`;
      if (ci === 0 && i === 1) lahir = bdate(0, 13);
      if (ci === 0 && i === 4) lahir = bdate(4, 13);
      S.siswa.push({
        id: uid(),
        kelasId: c.id,
        nama: n[0],
        nisn: "00" + (87650000 + ci * 100 + i),
        wali: n[1],
        hp: "0812000" + String(ci * 100 + i).padStart(5, "0"),
        lahir,
      });
    })
  );

  const siswaKelas = (ki) => S.siswa.filter((s) => s.kelasId === k[ki].id);

  [
    [1, "07:30", "08:50", 0],
    [1, "10:30", "11:50", 1],
    [2, "08:50", "10:10", 1],
    [2, "10:30", "11:50", 2],
    [3, "07:30", "08:50", 2],
    [3, "10:30", "11:50", 0],
    [4, "07:30", "08:50", 0],
    [4, "10:30", "11:50", 1],
    [5, "07:30", "08:50", 1],
    [5, "08:50", "10:10", 2],
    [6, "07:30", "08:50", 0],
  ].forEach((j) =>
    S.jadwal.push({
      id: uid(),
      hari: j[0],
      mulai: j[1],
      selesai: j[2],
      kelasId: k[j[3]].id,
      ruang: "Ruang " + (j[3] + 7),
    })
  );

  S.tugas = [
    { id: uid(), judul: "Koreksi kuis bilangan bulat VII A", prioritas: "Tinggi", tenggat: hari(1), selesai: false },
    { id: uid(), judul: "Susun modul ajar Bab 3: Pecahan", prioritas: "Sedang", tenggat: hari(4), selesai: false },
    { id: uid(), judul: "Rekap nilai untuk rapor", prioritas: "Tinggi", tenggat: hari(-1), selesai: false },
    { id: uid(), judul: "Siapkan alat peraga garis bilangan", prioritas: "Rendah", tenggat: "", selesai: false },
    { id: uid(), judul: "Kirim undangan rapat wali murid", prioritas: "Sedang", tenggat: hari(-3), selesai: true },
  ];

  const pola = "HHHHHHHHHHHHHHHHHSHHHHHHHIHHHHHHHHHAHHHHHHHHHHHSHHH";
  for (let d = 0, n = 0; n < 15 && d < 40; d++) {
    const t = new Date(Date.now() - d * 864e5);
    if (t.getDay() === 0) continue;
    n++;
    const tg = iso(t);
    k.forEach((c, ci) => {
      const r = (S.presensi[c.id + "|" + tg] = {});
      siswaKelas(ci).forEach((s, i) => {
        r[s.id] = pola[(i * 7 + n * 3 + ci * 5) % pola.length];
      });
    });
  }

  const skor = [
    [88, 92, 70, 81, 65, 95, 77, 84, 73, 90],
    [85, 90, 74, 78, 62, 93, 80, 88, 70, 86],
    [90, 94, 68, 83, 71, 97, 79, 86, 76, 92],
  ];
  [
    ["Kuis Bilangan Bulat", "Formatif", -20],
    ["Ulangan Bab 1", "Sumatif", -12],
    ["Kuis Pecahan", "Formatif", -3],
  ].forEach((a, ai) =>
    k.forEach((c, ci) => {
      const as = {
        id: uid(),
        kelasId: c.id,
        nama: a[0],
        jenis: a[1],
        tanggal: hari(a[2]),
        skor: {},
      };
      siswaKelas(ci).forEach((s, i) => {
        as.skor[s.id] = Math.min(100, skor[ai][i] + (ci - 1) * 3);
      });
      S.asesmen.push(as);
    })
  );

  S.jurnal = [
    {
      id: uid(),
      tanggal: hari(0),
      kelasId: k[0].id,
      tp: "Siswa mampu membandingkan dan mengurutkan pecahan",
      kegiatan:
        "Apersepsi dengan potongan kue, diskusi kelompok, lalu presentasi hasil kerja tiap kelompok",
      refleksi:
        "Siswa antusias. Dua kelompok masih keliru menyamakan penyebut, perlu latihan tambahan.",
    },
    {
      id: uid(),
      tanggal: hari(-1),
      kelasId: k[1].id,
      tp: "Siswa mampu menyelesaikan operasi hitung bilangan bulat",
      kegiatan: "Pengenalan garis bilangan, latihan berpasangan, dan kuis singkat",
      refleksi:
        "Beberapa siswa masih keliru pada bilangan negatif. Ulangi dengan contoh suhu di pertemuan berikutnya.",
    },
    {
      id: uid(),
      tanggal: hari(-2),
      kelasId: k[2].id,
      tp: "Siswa mampu menentukan pola bilangan",
      kegiatan: "Mengamati pola susunan batu bata, menemukan aturan pola secara mandiri",
      refleksi: "Waktu kurang 10 menit. Kuis dipindah ke pertemuan berikutnya.",
    },
  ];

  S.kalender = [
    { id: uid(), judul: "Rapat dewan guru", tanggal: hari(2) },
    { id: uid(), judul: "Pertemuan wali murid VII A", tanggal: hari(5) },
    { id: uid(), judul: "Penilaian sumatif akhir semester", tanggal: hari(9) },
    { id: uid(), judul: "Batas input nilai rapor", tanggal: hari(16) },
  ];

  S.penugasan = [
    { id: uid(), judul: "Latihan soal bilangan bulat", kelasId: k[0].id, tenggat: hari(-2), terkumpul: 9, dinilai: true },
    { id: uid(), judul: "Proyek pecahan dalam resep masakan", kelasId: k[0].id, tenggat: hari(5), terkumpul: 4, dinilai: false },
    { id: uid(), judul: "Lembar kerja pola bilangan", kelasId: k[2].id, tenggat: hari(2), terkumpul: 7, dinilai: false },
  ];

  S.modul = [
    {
      id: uid(),
      judul: "Operasi Bilangan Bulat",
      mapel: "Matematika",
      fase: "Fase D, Kelas VII",
      jp: "10",
      tp: "Siswa mampu melakukan operasi hitung bilangan bulat dan menerapkannya dalam masalah sehari-hari.",
      pembuka: "Salam, doa, apersepsi dengan konteks suhu ruang penyimpanan, dan penyampaian tujuan pembelajaran.",
      inti: "Eksplorasi garis bilangan, diskusi kelompok, latihan soal bertingkat, dan presentasi hasil kerja.",
      penutup: "Refleksi bersama, kesimpulan, dan tugas rumah singkat.",
      asesmen: "Asesmen formatif melalui kuis tertulis dan observasi diskusi; sumatif di akhir bab.",
      media: "Garis bilangan, kartu bilangan, papan tulis, lembar kerja.",
      tautan: "",
      status: "Siap dipakai",
    },
    {
      id: uid(),
      judul: "Pecahan dan Desimal",
      mapel: "Matematika",
      fase: "Fase D, Kelas VII",
      jp: "12",
      tp: "Siswa mampu membandingkan, mengurutkan, dan mengoperasikan pecahan dan desimal.",
      pembuka: "",
      inti: "",
      penutup: "",
      asesmen: "",
      media: "",
      tautan: "",
      status: "Draf",
    },
  ];

  S.peta = [
    { id: uid(), semester: 1, bab: "Bilangan Bulat", tp: "Operasi hitung bilangan bulat", jp: "10", bulan: "Juli - Agustus", status: "Selesai" },
    { id: uid(), semester: 1, bab: "Bilangan Rasional", tp: "Pecahan dan desimal", jp: "12", bulan: "September", status: "Selesai" },
    { id: uid(), semester: 1, bab: "Rasio dan Proporsi", tp: "Perbandingan senilai dan berbalik nilai", jp: "10", bulan: "Oktober - November", status: "Berjalan" },
    { id: uid(), semester: 2, bab: "Aljabar", tp: "Bentuk aljabar dan operasinya", jp: "14", bulan: "Januari - Februari", status: "Belum" },
  ];

  const s0 = siswaKelas(0);
  const s1 = siswaKelas(1);

  S.perilaku = [
    { id: uid(), siswaId: s0[5].id, tanggal: hari(-1), jenis: "Positif", catatan: "Membantu teman yang kesulitan memahami pecahan.", tindak: "Beri apresiasi di depan kelas" },
    { id: uid(), siswaId: s0[4].id, tanggal: hari(-2), jenis: "Perhatian", catatan: "Tiga kali tidak mengerjakan PR.", tindak: "Bicara empat mata dan hubungi wali" },
    { id: uid(), siswaId: s1[2].id, tanggal: hari(-4), jenis: "Positif", catatan: "Aktif bertanya dan menjawab saat diskusi.", tindak: "" },
  ];

  S.bantuan = [
    { id: uid(), siswaId: s0[4].id, fokus: "Numerasi dasar: perkalian dan pembagian", rencana: "Latihan 10 menit setiap awal pelajaran, tutor sebaya bersama Putri Ayu, pantau tiap Jumat.", status: "Aktif" },
    { id: uid(), siswaId: s0[2].id, fokus: "Konsentrasi di kelas", rencana: "Pindah ke kursi depan, beri tugas bertahap.", status: "Pantau" },
  ];

  S.wali = [
    { id: uid(), siswaId: s0[4].id, tanggal: hari(-2), saluran: "WhatsApp", ringkasan: "Pengingat tugas", tindak: "Wali berjanji mendampingi belajar di rumah" },
    { id: uid(), siswaId: s0[5].id, tanggal: hari(-5), saluran: "WhatsApp", ringkasan: "Apresiasi perkembangan", tindak: "" },
    { id: uid(), siswaId: s1[7].id, tanggal: hari(-8), saluran: "Pertemuan", ringkasan: "Membahas nilai yang menurun setelah sakit", tindak: "Remedial minggu depan" },
  ];

  S.perlengkapan = [
    { id: uid(), nama: "Spidol papan tulis", jumlah: "3 buah", lokasi: "Laci meja guru", status: "Menipis" },
    { id: uid(), nama: "Kertas HVS", jumlah: "2 rim", lokasi: "Lemari kelas", status: "Cukup" },
    { id: uid(), nama: "Penggaris papan", jumlah: "1 buah", lokasi: "Ruang guru", status: "Cukup" },
    { id: uid(), nama: "Kertas karton warna", jumlah: "0", lokasi: "Lemari kelas", status: "Habis" },
  ];

  S.daftar = [
    {
      id: uid(),
      judul: "Persiapan penilaian akhir semester",
      item: ["Kisi-kisi soal", "Naskah soal", "Kunci jawaban", "Daftar hadir peserta", "Berita acara"].map((t, i) => ({
        id: uid(),
        teks: t,
        selesai: i < 2,
      })),
    },
  ];

  S.catatan = [
    { id: uid(), judul: "Ide pembelajaran", isi: "Pakai resep kue untuk mengajarkan pecahan. Minta siswa membawa resep dari rumah.", tanggal: hari(-3) },
    { id: uid(), judul: "Pesan kepala sekolah", isi: "Nilai rapor dikumpulkan paling lambat dua minggu lagi.", tanggal: hari(-1) },
  ];

  S.tautan = [
    { id: uid(), nama: "Rapor Pendidikan", url: "https://raporpendidikan.kemendikdasmen.go.id" },
    { id: uid(), nama: "Platform Merdeka Mengajar", url: "https://guru.kemendikdasmen.go.id" },
  ];

  const denah = (S.denah[k[0].id] = { baris: 4, kolom: 5, kursi: {} });
  s0.forEach((s, i) => {
    denah.kursi[i < 5 ? i : i + 5] = s.id;
  });

  return S;
}
