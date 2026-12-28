export const demoStats = [
  { label: "Total Penduduk", value: "4.286", change: "+2,4%", note: "dibanding bulan lalu", icon: "users", tone: "green" },
  { label: "Kepala Keluarga", value: "1.248", change: "+1,2%", note: "dibanding bulan lalu", icon: "house", tone: "blue" },
  { label: "Pengajuan Surat", value: "38", change: "12 menunggu", note: "perlu ditinjau", icon: "file", tone: "orange" },
  { label: "Pengaduan Aktif", value: "7", change: "3 diproses", note: "perlu tindak lanjut", icon: "message", tone: "purple" },
]as const;

export const populationData = [
  { month: "Jan", laki: 2100, perempuan: 2050 },
  { month: "Feb", laki: 2110, perempuan: 2060 },
  { month: "Mar", laki: 2120, perempuan: 2070 },
  { month: "Apr", laki: 2130, perempuan: 2080 },
  { month: "Mei", laki: 2140, perempuan: 2090 },
  { month: "Jun", laki: 2150, perempuan: 2136 },
];

export const recentRequests = [
  { name: "Budi Santoso", type: "Surat Keterangan Domisili", date: "24 Des 2026", status: "Menunggu RT", initials: "BS" },
  { name: "Siti Aminah", type: "Surat Keterangan Usaha", date: "24 Des 2026", status: "Diproses", initials: "SA" },
  { name: "Rizky Pratama", type: "Surat Pengantar SKCK", date: "23 Des 2026", status: "Menunggu RW", initials: "RP" },
  { name: "Dewi Lestari", type: "Surat Keterangan Umum", date: "23 Des 2026", status: "Selesai", initials: "DL" },
];

export const activityItems = [
  { title: "Pengajuan surat baru", detail: "Surat Keterangan Domisili · RT 02", time: "10 menit lalu", color: "bg-brand-500" },
  { title: "Pengaduan diperbarui", detail: "Perbaikan jalan lingkungan · RW 03", time: "45 menit lalu", color: "bg-amber-500" },
  { title: "Pengumuman diterbitkan", detail: "Jadwal kerja bakti desa", time: "2 jam lalu", color: "bg-sky-500" },
];